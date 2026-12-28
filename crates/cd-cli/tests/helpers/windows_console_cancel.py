"""Private Windows companion of windows_native_main_stack.rs. CPython x64 only.

No PID or command-line passthrough. The only signal path is a child of this
case's owner, given the inherited handle of a live child in a fresh console.
"""

import ctypes as ct
from ctypes import wintypes as wt
import hashlib
import json
import os
from pathlib import Path
import signal
import struct
import subprocess as sp
import sys
import time

HEAD = "9e469aa112bc210b94d8c5ae40e107d9bfab1c86"
PROBES = ("probe-refuse", "probe-receive")
CHAT = "Reply with exactly STACK_CHAT_OK"
CASES = {
    "chat-ok": ["--jsonl", "chat", CHAT],
    "chat-timeout": ["--jsonl", "chat", "--deadline", "2s", CHAT],
    "chat-cancel": ["chat", CHAT],
    "doctor-ok": ["--jsonl", "doctor", "--timeout", "10"],
    "doctor-timeout-first": ["--jsonl", "doctor", "--timeout", "2"],
    "doctor-timeout-second": ["--jsonl", "doctor", "--timeout", "2"],
    "doctor-cancel-first": ["--jsonl", "doctor", "--timeout", "30"],
    "doctor-cancel-second": ["--jsonl", "doctor", "--timeout", "30"],
    "gateway-ok": ["--jsonl", "gateway", "diagnose", "--yes", "--timeout", "30"],
    "gateway-timeout": ["--jsonl", "gateway", "diagnose", "--yes", "--timeout", "5"],
    "gateway-cancel": ["--jsonl", "gateway", "diagnose", "--yes", "--timeout", "30"],
}
SCRIPT = [sys.executable, "-I", "-S", "-B", str(Path(__file__).resolve())]
ROOT = Path.cwd()
MARKER = ROOT / "inflight"
RELEASE = ROOT / "release"
ACK = ROOT / "received"
MAX_LOG = 4 * 1024 * 1024


def require(condition, reason):
    if not condition:
        raise RuntimeError(reason)


def pe_record(header):
    """Validate the DOS, NT, COFF and PE32+ fields used by this test."""
    require(len(header) >= 64 and header[:2] == b"MZ", "bad DOS header")
    nt = struct.unpack_from("<I", header, 60)[0]
    opt = nt + 24
    require(64 <= nt and opt <= len(header), "bad e_lfanew")
    require(header[nt:nt + 4] == b"PE\0\0", "bad NT signature")
    machine, sections = struct.unpack_from("<HH", header, nt + 4)
    size, flags = struct.unpack_from("<HH", header, nt + 20)
    require(machine == 0x8664 and 1 <= sections <= 96, "expected AMD64 image")
    require(flags & 2 and not flags & 0x2000, "expected executable, not DLL")
    require(size >= 112 and opt + size + sections * 40 <= len(header), "short PE header")
    require(struct.unpack_from("<H", header, opt)[0] == 0x20B, "expected PE32+")
    directories = struct.unpack_from("<I", header, opt + 108)[0]
    require(112 + 8 * directories <= size, "truncated data directories")
    require(struct.unpack_from("<H", header, opt + 68)[0] == 3, "expected console")
    reserve, commit = struct.unpack_from("<QQ", header, opt + 72)
    require(reserve == 1048576 and 0 < commit <= reserve, "unexpected stack")
    return dict(machine=machine, subsystem=3, reserve=reserve, commit=commit)


def image_record(exe, profile, expected):
    require(exe.is_absolute() and exe.name == "contextdesk.exe", "unexpected CLI")
    require(profile in ("debug", "release") and exe.parent.name == profile, "profile")
    digest = hashlib.sha256()
    with exe.open("rb") as stream:
        header = stream.read(65536)
        record = pe_record(header)
        digest.update(header)
        for block in iter(lambda: stream.read(1048576), b""):
            digest.update(block)
    require(digest.hexdigest() == expected, "Cargo binary changed")
    return dict(record, path=str(exe), sha256=expected, profile=profile)


def signal_allowed(members, target, helper):
    return (target > 0 and helper > 0 and target != helper and len(members) == 2
            and set(members) == {target, helper})


def until(deadline, ready):
    while time.monotonic() < deadline:
        if ready():
            return
        time.sleep(0.02)
    raise TimeoutError("fixture deadline expired")


def api(name, *args, result=wt.BOOL):
    fn = getattr(ct.WinDLL("kernel32", use_last_error=True), name)
    fn.argtypes = args
    fn.restype = result
    return fn


def checked(result):
    if not result:
        raise ct.WinError(ct.get_last_error())
    return result


def owned_job():
    # x64 JOBOBJECT_EXTENDED_LIMIT_INFORMATION, BasicLimitInformation first.
    # The sole, non-inheritable job handle lives until this orchestrator exits.
    # A parent-side watchdog killing this orchestrator also closes the job.
    class Limits(ct.Structure):
        _fields_ = [("times", ct.c_int64 * 2), ("flags", wt.DWORD),
                    ("minimum", ct.c_size_t), ("maximum", ct.c_size_t),
                    ("limit", wt.DWORD), ("affinity", ct.c_size_t),
                    ("priority", wt.DWORD), ("scheduling", wt.DWORD),
                    ("io_counters", ct.c_uint64 * 6), ("memory", ct.c_size_t * 4)]

    require(console_members() == [os.getpid()], "orchestrator requires a private console")
    require(ct.sizeof(Limits) == 144, "unexpected job layout")
    job = checked(api("CreateJobObjectW", wt.LPVOID, wt.LPCWSTR, result=wt.HANDLE)(None, None))
    limits = Limits()
    limits.flags = 0x2000  # JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE, no breakaway
    checked(api("SetInformationJobObject", wt.HANDLE, wt.INT, wt.LPVOID, wt.DWORD)(
        job, 9, ct.byref(limits), ct.sizeof(limits)))
    current = api("GetCurrentProcess", result=wt.HANDLE)()
    checked(api("AssignProcessToJobObject", wt.HANDLE, wt.HANDLE)(job, current))
    checked(api("SetConsoleCtrlHandler", wt.LPVOID, wt.BOOL)(None, False))
    return job


def active_processes(job):
    # JOBOBJECT_BASIC_ACCOUNTING_INFORMATION.ActiveProcesses, after four
    # LARGE_INTEGERs, TotalPageFaultCount and TotalProcesses.
    info = (ct.c_uint64 * 6)()
    checked(api("QueryInformationJobObject", wt.HANDLE, wt.INT, wt.LPVOID,
                wt.DWORD, wt.LPVOID)(job, 1, ct.byref(info), ct.sizeof(info), None))
    return struct.unpack_from("<I", bytes(info), 40)[0]


def target_id(handle):
    pid = checked(api("GetProcessId", wt.HANDLE, result=wt.DWORD)(handle))
    wait = api("WaitForSingleObject", wt.HANDLE, wt.DWORD, result=wt.DWORD)
    require(wait(handle, 0) == 258, "target is not live")
    return pid


def console_members():
    pids = (wt.DWORD * 8)()
    count = checked(api("GetConsoleProcessList", ct.POINTER(wt.DWORD), wt.DWORD,
                        result=wt.DWORD)(pids, len(pids)))
    require(count <= len(pids), "console membership truncated")
    return list(pids[:count])


def check_marker(case):
    require(MARKER.read_text("ascii") == case, "wrong in-flight phase")
    require(not RELEASE.exists() and not ACK.exists(), "phase already finished")


def verify_private_job(expected):
    # A NULL job here addresses the immediate job of this process. The test
    # creates a nested job with no breakaway, even on a hosted runner.
    # JOBOBJECT_BASIC_PROCESS_ID_LIST has two DWORDs before the x64 PID array.
    data = (ct.c_size_t * 9)()
    checked(api("QueryInformationJobObject", wt.HANDLE, wt.INT, wt.LPVOID,
                wt.DWORD, wt.LPVOID)(None, 3, ct.byref(data), ct.sizeof(data), None))
    assigned, listed = struct.unpack_from("<II", bytes(data))
    require(assigned == listed == len(expected) and set(data[1:1 + listed]) == expected,
            "not the dedicated case job")


def signal_child():
    # Only private IPC from the owner, never a PID supplied by a test caller.
    require(not sys.stdin.isatty(), "missing owner pipe")
    case, handle, owner, cutoff = json.loads(sys.stdin.buffer.readline(512))
    require(owner == os.getppid() and time.monotonic() < cutoff, "stale owner")
    require(case in PROBES or (case in CASES and "-cancel" in case), "not cancellable")
    check_marker(case)
    pid, me = target_id(handle), os.getpid()
    require(len({pid, me, owner}) == 3, "unexpected PID reuse")
    owned = {pid, me, owner}
    if case == "probe-refuse":
        extra = int((ROOT / "extra").read_text("ascii"))
        require(extra > 0 and extra not in owned, "invalid extra PID")
        owned.add(extra)
    verify_private_job(owned)
    require(console_members() == [me], "helper did not start alone")
    detach = api("FreeConsole")
    checked(detach())
    checked(api("AttachConsole", wt.DWORD)(pid))
    try:
        checked(api("SetConsoleCtrlHandler", wt.LPVOID, wt.BOOL)(None, True))
        members = console_members()
        allowed = signal_allowed(members, pid, me)
        if case == "probe-refuse":
            require(not allowed and len(members) == 3 and len(set(members)) == 3
                    and set(members) == {pid, me, extra}, "negative control inconclusive")
            require(target_id(handle) == pid, "negative target changed")
            return  # This probe can never reach the event API.
        require(allowed, "unexpected console member")
        send = api("GenerateConsoleCtrlEvent", wt.DWORD, wt.DWORD)
        check_marker(case)
        verify_private_job(owned)
        require(target_id(handle) == pid and time.monotonic() < cutoff, "late or dead target")
        require(signal_allowed(console_members(), pid, me), "console changed")
        require(time.monotonic() < cutoff, "signal deadline")
        checked(send(0, 0))  # CTRL_C_EVENT once, inside the verified private console
    finally:
        checked(detach())


def reap_on_failure(process):
    if process.poll() is None:
        process.kill()
        process.wait(timeout=2)
        raise RuntimeError("forced cleanup of owned child")


def probe(case):
    # The extra process inherits only this probe's console. No signal is
    # permitted in the negative case, including if the extra exits early.
    verify_private_job({os.getppid(), os.getpid()})
    require(console_members() == [os.getpid()], "probe requires a fresh console")
    received = False

    def on_interrupt(_signum, _frame):
        nonlocal received
        received = True

    signal.signal(signal.SIGINT, on_interrupt)
    extra = None
    try:
        if case == "probe-refuse":
            extra = sp.Popen(SCRIPT + ["extra"], stdin=sp.DEVNULL, close_fds=True)
            until(time.monotonic() + 4, lambda: (ROOT / "extra").exists())
            require(extra.poll() is None, "extra exited")
        pending = ROOT / "pending"
        pending.write_text(case, encoding="ascii")
        pending.rename(MARKER)
        if extra is None:
            until(time.monotonic() + 12, lambda: received)
            ACK.write_text("SIGINT", encoding="ascii")
        else:
            until(time.monotonic() + 12, RELEASE.exists)
            require(extra.wait(timeout=3) == 0 and not received, "negative probe signalled")
    finally:
        if extra is not None:
            reap_on_failure(extra)


def deliver(process, case, job, deadline):
    check_marker(case)
    require(process.poll() is None, "early exit")
    handle = int(process._handle)  # CPython keeps the original process object open.
    member = wt.BOOL()
    checked(api("IsProcessInJob", wt.HANDLE, wt.HANDLE, ct.POINTER(wt.BOOL))(
        handle, job, ct.byref(member)))
    require(member.value and target_id(handle) == process.pid, "wrong job or process")
    require(active_processes(job) == (3 if case == "probe-refuse" else 2), "extra child")
    startup = sp.STARTUPINFO()
    startup.lpAttributeList = {"handle_list": [handle]}
    cutoff = min(time.monotonic() + 4, deadline)
    helper = None
    try:
        os.set_handle_inheritable(handle, True)
        try:
            helper = sp.Popen(SCRIPT + ["deliver"], creationflags=sp.CREATE_NEW_CONSOLE,
                              stdin=sp.PIPE, stdout=sp.DEVNULL, close_fds=True,
                              startupinfo=startup)
        finally:
            os.set_handle_inheritable(handle, False)
        ticket = json.dumps([case, handle, os.getpid(), cutoff]) + "\n"
        helper.communicate(ticket.encode("ascii"), timeout=max(0, cutoff - time.monotonic()))
        require(helper.returncode == 0, "console check or delivery failed")
    finally:
        if helper is not None:
            reap_on_failure(helper)
    if case == "probe-refuse":
        RELEASE.touch(exist_ok=False)
        return "refused-extra"
    return "CTRL_C_EVENT"


def run_case(case, image):
    job = owned_job()
    if case in PROBES:
        command = SCRIPT + [case]
    else:
        data = ROOT / "data"
        command = [image["path"], "--data-dir", str(data),
                   "--app-config", str(data / "config.json"), *CASES[case]]
    env = dict(os.environ)
    if case not in PROBES:
        del env["CONTEXTDESK_1253_ADMISSION"]
    require(not MARKER.exists() and not RELEASE.exists() and not ACK.exists(), "stale case")
    start = time.monotonic()
    deadline = start + (15 if "timeout" in case else 42)
    delivery = "none"
    with (ROOT / "out").open("xb") as out, (ROOT / "err").open("xb") as err:
        child = sp.Popen(command, creationflags=sp.CREATE_NEW_CONSOLE, close_fds=True, env=env,
                         stdin=sp.DEVNULL, stdout=out, stderr=err)
        try:
            def exited():
                for stream in (out, err):
                    require(os.fstat(stream.fileno()).st_size <= MAX_LOG, "oversized output")
                return child.poll() is not None

            if case in PROBES or "-cancel" in case:
                def ready():
                    if exited():
                        raise RuntimeError(f"{case} exited before gate: {child.returncode:#x}")
                    return MARKER.exists()

                until(min(start + 12, deadline), ready)
                delivery = deliver(child, case, job, deadline)
                deadline = min(deadline, time.monotonic() + 10)
            until(deadline, exited)
            code = child.wait(timeout=1)
            require(time.monotonic() < deadline, "late process exit")
            if case == "probe-receive":
                require(ACK.read_text("ascii") == "SIGINT", "missing real Ctrl+C acknowledgement")
        finally:
            reap_on_failure(child)
    until(time.monotonic() + 2, lambda: active_processes(job) == 1)
    return dict(image=image, case=case, delivery=delivery, exit=code, children_left=0,
                elapsed_ms=int(1000 * (time.monotonic() - start)))


def main():
    require(sys.platform == "win32" and ct.sizeof(ct.c_void_p) == 8
            and sys.implementation.name == "cpython" and sys.version_info >= (3, 10)
            and sys.flags.isolated, "Windows CPython x64 3.10+")
    require(os.environ.get("CONTEXTDESK_1253_ADMISSION") == HEAD, "private admission required")
    mode, *args = sys.argv[1:]
    if mode == "deliver" and not args:
        signal_child()
    elif mode == "extra" and not args:
        pending = ROOT / "extra-pending"
        pending.write_text(str(os.getpid()), encoding="ascii")
        pending.rename(ROOT / "extra")
        until(time.monotonic() + 16, RELEASE.exists)
    elif mode in PROBES and not args:
        probe(mode)
    else:
        require(mode == "case", "unknown mode")
        case, exe, profile, digest = args
        require(case in PROBES or case in CASES, "unknown case")
        image = image_record(Path(exe), profile, digest)
        receipt = run_case(case, image)
        (ROOT / "receipt.json").write_text(json.dumps(receipt), encoding="ascii")


if __name__ == "__main__":
    main()
