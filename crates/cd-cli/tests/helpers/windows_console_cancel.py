"""One negative Python startup probe in a fresh private Windows console.

No event sender, positive canary or product executable is included.
"""

import ctypes as ct
from ctypes import wintypes as wt
import json
import os
from pathlib import Path
import signal
import struct
import subprocess as sp
import sys
import time

HEAD = "9e469aa112bc210b94d8c5ae40e107d9bfab1c86"
CASE = "probe-refuse"
SCRIPT = [sys.executable, "-I", "-S", "-B", str(Path(__file__).resolve())]
ROOT = Path.cwd()
MARKER = ROOT / "inflight"
RELEASE = ROOT / "release"
ACK = ROOT / "received"
MAX_LOG = 4 * 1024 * 1024


def require(condition, reason):
    if not condition:
        raise RuntimeError(reason)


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
    require(name in {
        "CreateJobObjectW", "SetInformationJobObject", "GetCurrentProcess",
        "AssignProcessToJobObject", "SetConsoleCtrlHandler", "QueryInformationJobObject",
        "GetProcessId", "WaitForSingleObject", "GetConsoleProcessList",
        "FreeConsole", "AttachConsole", "IsProcessInJob",
    }, "unsupported API")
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


def observe_refusal():
    require(not sys.stdin.isatty(), "missing owner pipe")
    case, handle, owner, cutoff = json.loads(sys.stdin.buffer.readline(512))
    require(case == CASE and owner == os.getppid() and time.monotonic() < cutoff, "bad ticket")
    check_marker(case)
    pid, me = target_id(handle), os.getpid()
    extra = int((ROOT / "extra").read_text("ascii"))
    owned = {pid, me, owner, extra}
    require(len(owned) == 4 and min(owned) > 0, "invalid case membership")
    verify_private_job(owned)
    require(console_members() == [me], "helper did not start alone")
    detach = api("FreeConsole")
    checked(detach())
    checked(api("AttachConsole", wt.DWORD)(pid))
    try:
        checked(api("SetConsoleCtrlHandler", wt.LPVOID, wt.BOOL)(None, True))
        for _ in range(2):
            check_marker(case)
            verify_private_job(owned)
            require(target_id(handle) == pid and time.monotonic() < cutoff, "stale target")
            members = console_members()
            require(not signal_allowed(members, pid, me) and len(members) == 3
                    and set(members) == {pid, me, extra}, "negative control inconclusive")
    finally:
        checked(detach())
    (ROOT / "refused").touch(exist_ok=False)


def reap_on_failure(process):
    if process.poll() is None:
        process.kill()
        process.wait(timeout=2)
        raise RuntimeError("forced cleanup of owned child")


def probe():
    # The extra process inherits only this probe's console. No signal is
    # permitted in the negative case, including if the extra exits early.
    verify_private_job({os.getppid(), os.getpid()})
    require(console_members() == [os.getpid()], "probe requires a fresh console")
    received = False

    def on_interrupt(_signum, _frame):
        nonlocal received
        received = True

    signal.signal(signal.SIGINT, on_interrupt)
    extra = sp.Popen(SCRIPT + ["extra"], stdin=sp.DEVNULL, close_fds=True)
    try:
        until(time.monotonic() + 4, lambda: (ROOT / "extra").exists())
        require(extra.poll() is None, "extra exited")
        pending = ROOT / "pending"
        pending.write_text(CASE, encoding="ascii")
        pending.rename(MARKER)
        until(time.monotonic() + 12, RELEASE.exists)
        require(extra.wait(timeout=3) == 0 and not received, "unexpected interruption")
    finally:
        reap_on_failure(extra)


def inspect_console(process, job, deadline):
    case = CASE
    check_marker(case)
    require(process.poll() is None, "early exit")
    handle = int(process._handle)  # CPython keeps the original process object open.
    member = wt.BOOL()
    checked(api("IsProcessInJob", wt.HANDLE, wt.HANDLE, ct.POINTER(wt.BOOL))(
        handle, job, ct.byref(member)))
    require(member.value and target_id(handle) == process.pid, "wrong job or process")
    require(active_processes(job) == 3, "extra child")
    startup = sp.STARTUPINFO()
    startup.lpAttributeList = {"handle_list": [handle]}
    cutoff = min(time.monotonic() + 4, deadline)
    helper = None
    try:
        os.set_handle_inheritable(handle, True)
        try:
            helper = sp.Popen(SCRIPT + ["observe"], creationflags=sp.CREATE_NEW_CONSOLE,
                              stdin=sp.PIPE, stdout=sp.DEVNULL, close_fds=True,
                              startupinfo=startup)
        finally:
            os.set_handle_inheritable(handle, False)
        ticket = json.dumps([case, handle, os.getpid(), cutoff]) + "\n"
        helper.communicate(ticket.encode("ascii"), timeout=max(0, cutoff - time.monotonic()))
        require(helper.returncode == 0, "console check failed")
    finally:
        if helper is not None:
            reap_on_failure(helper)
    require((ROOT / "refused").is_file(), "missing refusal proof")
    require(process.poll() is None and target_id(handle) == process.pid, "early probe exit")
    RELEASE.touch(exist_ok=False)


def run_owner():
    job = owned_job()
    require(not any(p.exists() for p in (MARKER, RELEASE, ACK, ROOT / "refused",
                                         ROOT / "extra", ROOT / "result")), "stale fixture")
    start = time.monotonic()
    deadline = start + 30
    failure = None
    with (ROOT / "out").open("xb") as out, (ROOT / "err").open("xb") as err:
        child = sp.Popen(SCRIPT + [CASE], creationflags=sp.CREATE_NEW_CONSOLE,
                         stdin=sp.DEVNULL, stdout=out, stderr=err, close_fds=True)
        try:
            def exited():
                for stream in (out, err):
                    require(os.fstat(stream.fileno()).st_size <= MAX_LOG, "oversized output")
                return child.poll() is not None

            def ready():
                nonlocal failure
                if exited():
                    detail = refusal_exit_detail()
                    failure = f"probe-refuse exited before gate: {child.returncode:#x}{detail}"
                    raise RuntimeError("negative probe exited before readiness")
                return MARKER.exists()

            until(start + 12, ready)
            inspect_console(child, job, deadline)
            deadline = min(deadline, time.monotonic() + 10)
            until(deadline, exited)
            require(child.wait(timeout=1) == 0 and time.monotonic() < deadline, "probe failed")
        finally:
            try:
                reap_on_failure(child)
            finally:
                until(time.monotonic() + 2, lambda: active_processes(job) == 1)
            if failure is not None:
                (ROOT / "result").write_text(failure + " children_left=0", encoding="ascii")
    (ROOT / "result").write_text("refused-extra children_left=0", encoding="ascii")


def refusal_exit_detail():
    # Only after poll() proved that the negative probe exited. Its stderr
    # is private. Keep the exception summary in the owner's final line.
    import re

    try:
        with (ROOT / "err").open("rb") as log:
            size = log.seek(0, os.SEEK_END)
            log.seek(max(0, size - 4096))
            tail = log.read(4096)
        marker = "present" if MARKER.exists() else "absent"
    except OSError:
        return " [probe diagnostic unavailable]"

    # Do not forward paths, messages, arbitrary exception names or log text.
    frames = re.findall(
        rb'(?m)^  File "(?:[^"\r\n]*[\\/])?windows_console_cancel\.py", line ([1-9][0-9]{0,3}), in ',
        tail,
    )
    errors = re.findall(
        rb"(?m)^(RuntimeError|OSError|PermissionError|FileNotFoundError|TimeoutError|"
        rb"ValueError|TypeError|AttributeError|ImportError|ModuleNotFoundError):"
        rb"(?: \[WinError ([0-9]{1,10})\])?",
        tail,
    )
    kind, code = errors[-1] if errors else (b"unknown", b"")
    lines = b",".join(frames[-4:]) or b"unknown"
    return (f" [marker_after_exit={marker} helper_lines={lines.decode('ascii')}"
            f" error={kind.decode('ascii')} winerror={code.decode('ascii') or 'unknown'}]")


def main():
    require(sys.platform == "win32" and ct.sizeof(ct.c_void_p) == 8
            and sys.implementation.name == "cpython" and sys.version_info[:3] == (3, 12, 10)
            and sys.flags.isolated, "unexpected interpreter")
    require(os.environ.get("CONTEXTDESK_REFUSAL_ONLY") == HEAD, "admission required")
    mode, = sys.argv[1:]
    if mode == "owner":
        run_owner()
    elif mode == CASE:
        probe()
    elif mode == "observe":
        observe_refusal()
    elif mode == "extra":
        pending = ROOT / "extra-pending"
        pending.write_text(str(os.getpid()), encoding="ascii")
        pending.rename(ROOT / "extra")
        until(time.monotonic() + 16, RELEASE.exists)
    else:
        raise RuntimeError("unknown role")


if __name__ == "__main__":
    main()
