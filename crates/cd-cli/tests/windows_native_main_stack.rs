//! Private, separately admitted #1253 qualification. Exercise the real Cargo
//! executable's main stack, never the test executor's stack. No live provider.
#![cfg(windows)]

#[path = "helpers/app_config.rs"]
mod app_config;

use cd_core::config::AppConfig;
use cd_core::providers::{ProviderCapabilities, ProviderConfig, ProviderKind, ProviderProfile};
use cd_test_gateway::{MockGateway, Response, Step};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::env;
use std::fs::{self, File};
use std::io;
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tokio::time::{sleep, timeout};
use wiremock::matchers::{method, path};
use wiremock::{Mock, MockServer, Request, ResponseTemplate};

const HEAD: &str = "9e469aa112bc210b94d8c5ae40e107d9bfab1c86";
const ADMISSION: &str = "CONTEXTDESK_1253_ADMISSION";
const CLI: &str = env!("CARGO_BIN_EXE_contextdesk");
const HELPER: &str = concat!(
    env!("CARGO_MANIFEST_DIR"),
    "/tests/helpers/windows_console_cancel.py"
);
const CHAT: &str = "Reply with exactly STACK_CHAT_OK";
const PRODUCT: &str = "Reply with exactly this token and nothing else: GWDX_GENERATION_ECHO_MARKER";
const DIRECT: &str = "ContextDesk synthetic qualification probe. Reply with exactly: QUALIFY_OK_V1";
const CREATE_NEW_CONSOLE: u32 = 0x10;
const POLL: Duration = Duration::from_millis(25);

struct Build {
    python: PathBuf,
    profile: &'static str,
    sha: String,
}

impl Build {
    fn inspect() -> Self {
        assert_eq!(
            env::var(ADMISSION).as_deref(),
            Ok(HEAD),
            "private Windows approval required"
        );
        assert_eq!(env::consts::ARCH, "x86_64");
        for key in [
            "RUST_MIN_STACK",
            "LINK",
            "_LINK_",
            "CARGO_TARGET_X86_64_PC_WINDOWS_MSVC_RUSTFLAGS",
            "CARGO_TARGET_X86_64_PC_WINDOWS_GNU_RUSTFLAGS",
        ] {
            assert!(env::var_os(key).is_none(), "unexpected {key}");
        }
        for key in ["RUSTFLAGS", "CARGO_ENCODED_RUSTFLAGS"] {
            if let Some(value) = env::var_os(key) {
                assert!(
                    matches!(
                        value.to_str(),
                        Some("" | "-D warnings" | "-D\u{1f}warnings")
                    ),
                    "unexpected {key}"
                );
            }
        }
        let python = env::split_paths(&env::var_os("PATH").unwrap())
            .filter(|p| p.is_absolute())
            .map(|p| p.join("python.exe"))
            .find(|p| p.is_file())
            .expect("installed x64 Python");
        let mut sha = Sha256::new();
        io::copy(&mut File::open(CLI).unwrap(), &mut sha).unwrap();
        let profile = if cfg!(debug_assertions) {
            "debug"
        } else {
            "release"
        };
        Self {
            python,
            profile,
            sha: format!("{:x}", sha.finalize()),
        }
    }
}

// The orchestrator is the sole owner of a kill-on-close job. Its death also
// contains descendants on assertion failures, including a wedged signal helper.
struct Owner(Child);
impl Drop for Owner {
    fn drop(&mut self) {
        if !matches!(self.0.try_wait(), Ok(Some(_))) {
            let _ = self.0.kill();
            let stop = std::time::Instant::now() + Duration::from_secs(3);
            while std::time::Instant::now() < stop {
                if matches!(self.0.try_wait(), Ok(Some(_))) {
                    return;
                }
                std::thread::sleep(POLL);
            }
            eprintln!("HOLD: orchestrator reap unconfirmed");
        }
    }
}

fn read_json(path: &Path) -> Value {
    serde_json::from_slice(&fs::read(path).unwrap()).unwrap()
}

fn entries(path: &Path) -> Vec<PathBuf> {
    if !path.try_exists().unwrap() {
        return vec![];
    }
    fs::read_dir(path)
        .unwrap()
        .map(|entry| entry.unwrap().path())
        .collect()
}

fn sessions(root: &Path) -> Vec<PathBuf> {
    entries(&root.join("data/sessions"))
        .into_iter()
        .filter(|p| p.metadata().unwrap().is_file())
        .collect()
}

struct Output {
    code: u64,
    out: String,
    err: String,
}

impl Output {
    fn lines(&self) -> Vec<Value> {
        self.out
            .lines()
            .map(|s| serde_json::from_str(s).expect("JSONL line"))
            .collect()
    }
}

async fn launch(root: &Path, case: &str, build: &Build) -> Output {
    let home = root.join("home");
    fs::create_dir(&home).unwrap();
    let windows = PathBuf::from(env::var_os("SystemRoot").unwrap());
    let mut cmd = Command::new(&build.python);
    cmd.args([
        "-I",
        "-S",
        "-B",
        HELPER,
        "case",
        case,
        CLI,
        build.profile,
        &build.sha,
    ])
    .current_dir(root)
    .env_clear()
    .env("SystemRoot", &windows)
    .env("WINDIR", &windows)
    .env("PATH", windows.join("System32"))
    .env(ADMISSION, HEAD)
    .env("NO_COLOR", "1")
    .stdin(Stdio::null())
    .stdout(Stdio::null())
    .stderr(Stdio::inherit())
    .creation_flags(CREATE_NEW_CONSOLE);
    for key in [
        "HOME",
        "USERPROFILE",
        "APPDATA",
        "LOCALAPPDATA",
        "TEMP",
        "TMP",
    ] {
        cmd.env(key, &home);
    }
    // A late start still returns an Owner to the abandoned task, so its
    // guard will contain the job even if this wait has already failed.
    let mut owner = timeout(
        Duration::from_secs(8),
        tokio::task::spawn_blocking(move || {
            Owner(cmd.spawn().expect("start private orchestrator"))
        }),
    )
    .await
    .expect("orchestrator launch deadline")
    .expect("orchestrator launch task");
    let status = timeout(Duration::from_secs(60), async {
        loop {
            if let Some(status) = owner.0.try_wait().unwrap() {
                break status;
            }
            sleep(POLL).await;
        }
    })
    .await
    .expect("owner watchdog expired, forced cleanup is a failure");
    assert!(status.success(), "{case} helper failed: {status}");
    let receipt = read_json(&root.join("receipt.json"));
    eprintln!("windows-stack: {receipt}");
    assert_eq!(receipt["case"], case);
    assert_eq!(receipt["image"]["sha256"], build.sha);
    assert_eq!(receipt["image"]["reserve"], 1_048_576);
    assert_eq!(receipt["children_left"], 0);
    let delivery = match case {
        "probe-refuse" => "refused-extra",
        "probe-receive" => "CTRL_C_EVENT",
        _ if case.contains("-cancel") => "CTRL_C_EVENT",
        _ => "none",
    };
    assert_eq!(receipt["delivery"], delivery);
    let code = receipt["exit"].as_u64().unwrap();
    assert!(
        matches!(code, 0 | 8 | 130),
        "{case}: unexpected exit or exception {code:#x}"
    );
    Output {
        code,
        out: fs::read_to_string(root.join("out")).unwrap(),
        err: fs::read_to_string(root.join("err")).unwrap(),
    }
}

fn config(root: &Path, url: &str, case: &str) {
    let port = url
        .strip_prefix("http://127.0.0.1:")
        .expect("loopback only");
    assert_ne!(port.parse::<u16>().unwrap(), 0);
    let profile = if case.starts_with("gateway-") {
        // gateway_diagnose.rs::openai_profile_with_ref, without a secret ref.
        ProviderProfile {
            id: "gwdx-openai".into(),
            label: "gateway diagnose openai-compatible".into(),
            kind: ProviderKind::OpenAiCompatible,
            base_url: format!("{url}/v1"),
            api_key_ref: None,
            chat_model: "matrix-model".into(),
            embedding_model: None,
            embedding_base_url: None,
            capabilities: ProviderCapabilities::chat_remote(),
            local_only: false,
            deadline_preference: Default::default(),
        }
    } else {
        let mut p = ProviderProfile::ollama_local();
        p.kind = ProviderKind::OpenAiCompatible;
        p.base_url = url.to_owned();
        p.chat_model = "test-model".into();
        p.local_only = true;
        p.api_key_ref = None;
        p.capabilities.embeddings = false;
        if case.starts_with("chat-") {
            p.capabilities.tools = false;
        }
        p
    };
    app_config::plant_app_config(
        &root.join("data/config.json"),
        &AppConfig {
            providers: ProviderConfig {
                active_id: Some(profile.id.clone()),
                profiles: vec![profile],
            },
            ..AppConfig::default()
        },
    );
}

fn user_message(body: &Value) -> &str {
    body["messages"]
        .as_array()
        .unwrap()
        .iter()
        .rev()
        .find(|m| m["role"] == "user")
        .unwrap()["content"]
        .as_str()
        .unwrap()
}

fn inflight(root: &Path, case: &str) {
    let tmp = root.join("pending");
    fs::write(&tmp, case).unwrap();
    fs::rename(tmp, root.join("inflight")).unwrap();
}

fn sse(answer: &str) -> String {
    let delta = json!({"choices":[{"index":0,"delta":{"content":answer}}]});
    let stop = json!({"choices":[{"index":0,"delta":{},"finish_reason":"stop"}]});
    format!("data: {delta}\n\ndata: {stop}\n\ndata: [DONE]\n\n")
}

// Exact synthetic bodies and streaming adapter from doctor_readiness.rs,
// grounded_two_turn_body and grounded_two_turn_response at 9e469aa1.
fn grounded_two_turn_body(call_index: usize) -> Value {
    match call_index {
        0 => json!({
            "choices": [{
                "finish_reason": "tool_calls",
                "message": {
                    "role": "assistant",
                    "content": null,
                    "tool_calls": [{
                        "type": "function",
                        "function": {
                            "name": "search_logs",
                            "arguments": {"query": "SYNTH_DOCTOR_READINESS_CHECK", "semantic": false, "k": 5}
                        }
                    }]
                }
            }]
        }),
        1 => json!({
            "choices": [{
                "finish_reason": "stop",
                "message": {
                    "role": "assistant",
                    "content": "The readiness probe fired with correlation doctor-1 (seq=1 source=\"synthetic/doctor-readiness-check.log\")."
                }
            }]
        }),
        2 => json!({
            "choices": [{
                "finish_reason": "tool_calls",
                "message": {
                    "role": "assistant",
                    "content": null,
                    "tool_calls": [{
                        "id": "second-search",
                        "type": "function",
                        "function": {
                            "name": "search_logs",
                            "arguments": {"query": "doctor-1", "semantic": false, "k": 5}
                        }
                    }]
                }
            }]
        }),
        _ => json!({
            "choices": [{
                "finish_reason": "stop",
                "message": {
                    "role": "assistant",
                    "content": "The correlation id was doctor-1 (seq=1 source=\"synthetic/doctor-readiness-check.log\")."
                }
            }]
        }),
    }
}

fn grounded_two_turn_response(call_index: usize, request: &Request) -> ResponseTemplate {
    let body = grounded_two_turn_body(call_index);
    let request_body: Value = serde_json::from_slice(&request.body).unwrap_or_default();
    if request_body["stream"] != true {
        return ResponseTemplate::new(200)
            .insert_header("content-type", "application/json")
            .set_body_json(body);
    }
    let choice = &body["choices"][0];
    let message = &choice["message"];
    let delta = if let Some(calls) = message["tool_calls"].as_array() {
        let calls = calls
            .iter()
            .enumerate()
            .map(|(index, call)| {
                let mut call = call.clone();
                call["index"] = json!(index);
                if !call["function"]["arguments"].is_string() {
                    call["function"]["arguments"] =
                        json!(serde_json::to_string(&call["function"]["arguments"]).unwrap());
                }
                call
            })
            .collect::<Vec<_>>();
        json!({"tool_calls": calls})
    } else {
        json!({"content": message["content"]})
    };
    let chunk = json!({"choices": [{"index": 0, "delta": delta}]});
    let stop = json!({
        "choices": [{"index": 0, "delta": {}, "finish_reason": choice["finish_reason"]}]
    });
    ResponseTemplate::new(200)
        .insert_header("content-type", "text/event-stream")
        .set_body_raw(
            format!("data: {chunk}\n\ndata: {stop}\n\ndata: [DONE]\n\n"),
            "text/event-stream",
        )
}

fn terminal<'a>(lines: &'a [Value], expected: &str) -> &'a Value {
    let count = lines
        .iter()
        .filter(|line| {
            matches!(
                line["type"].as_str(),
                Some("done" | "verdict" | "interrupted" | "cancelled")
            )
        })
        .count();
    assert_eq!(count, 1, "exactly one terminal");
    let last = lines.last().unwrap();
    assert_eq!(last["type"], expected);
    eprintln!("terminal={expected}");
    last
}

fn check_chat(case: &str, result: &Output) {
    if case == "chat-cancel" {
        assert_eq!(result.code, 130);
        assert!(result.err.contains("cancelling") && result.err.contains("cancelled"));
        assert!(!result.err.contains("done ·") && !result.err.contains("done |"));
        assert!(!result.out.contains("STACK_CHAT_OK"));
        eprintln!("terminal=cancelled");
        return;
    }
    let lines = result.lines();
    let done = terminal(&lines, "done");
    if case == "chat-ok" {
        assert_eq!(result.code, 0);
        assert_eq!(done["ok"], true);
        assert_eq!(done["final_text"], "STACK_CHAT_OK");
    } else {
        assert_eq!(result.code, 8);
        assert_eq!(done["ok"], false);
        assert_eq!(done["final_text"], "");
        assert!(lines
            .iter()
            .any(|l| l["type"] == "error" && l["code"] == "budget_time"));
    }
}

fn check_doctor(case: &str, result: &Output) {
    let lines = result.lines();
    if case.contains("-cancel") {
        assert_eq!(result.code, 130);
        let end = terminal(&lines, "interrupted");
        assert_eq!(end["cleanup_status"], "pass");
        assert!(end["cleanup_detail"].as_str().unwrap().contains("removed"));
        return;
    }
    let check = |id: &str| {
        let mut found = lines
            .iter()
            .filter(|l| l["type"] == "check" && l["id"] == id);
        let value = found.next().unwrap_or_else(|| panic!("missing {id}"));
        assert!(found.next().is_none(), "duplicate {id}");
        value
    };
    let ready = case == "doctor-ok";
    assert_eq!(result.code, if ready { 0 } else { 8 });
    assert_eq!(terminal(&lines, "verdict")["ready"], ready);
    assert_eq!(check("cleanup")["status"], "pass");
    if ready {
        assert_eq!(lines.iter().filter(|l| l["type"] == "check").count(), 8);
        for id in [
            "config",
            "writable_state",
            "native_tool_calling",
            "grounding",
            "tracing",
            "session_continuity",
            "cleanup",
            "provider_connectivity",
        ] {
            assert_eq!(check(id)["status"], "pass", "{id}");
        }
    } else {
        let (id, text) = if case.ends_with("-second") {
            assert_eq!(check("native_tool_calling")["status"], "pass");
            ("session_continuity", "second turn timed out")
        } else {
            ("native_tool_calling", "timed out")
        };
        assert_eq!(check(id)["status"], "fail");
        assert!(check(id)["message"].as_str().unwrap().contains(text));
    }
}

#[derive(Default, Debug)]
struct Counts {
    calls: usize,
    turn_one_saved: bool,
    direct: usize,
    direct_streams: usize,
    product: usize,
}

fn verify_first_turn(root: &Path) {
    let files = sessions(root);
    assert_eq!(files.len(), 1);
    let saved: cd_core::sessions::Session =
        serde_json::from_slice(&fs::read(&files[0]).unwrap()).unwrap();
    assert_eq!(
        files[0].file_name().unwrap().to_str().unwrap(),
        format!("{}.json", saved.id)
    );
    assert!(!saved.messages.is_empty());
}

fn chat_or_doctor(
    root: &Path,
    case: &str,
    count: &mut Counts,
    request: &Request,
) -> ResponseTemplate {
    let index = count.calls;
    count.calls += 1;
    let body: Value = serde_json::from_slice(&request.body).unwrap();
    assert_eq!(body["model"], "test-model");
    let reply = if case.starts_with("chat-") {
        assert_eq!(user_message(&body), CHAT);
        assert_eq!(index, 0);
        if body["stream"] == true {
            ResponseTemplate::new(200).set_body_raw(sse("STACK_CHAT_OK"), "text/event-stream")
        } else {
            ResponseTemplate::new(200).set_body_json(json!({"choices":[{
                "finish_reason":"stop","message":{"role":"assistant","content":"STACK_CHAT_OK"}
            }]}))
        }
    } else {
        if index == 0 || index == 2 {
            let expected = if index == 0 {
                "Search the logs for SYNTH_DOCTOR_READINESS_CHECK"
            } else {
                "Search the linked logs again for SYNTH_DOCTOR_READINESS_CHECK"
            };
            assert!(body["messages"]
                .as_array()
                .unwrap()
                .iter()
                .any(|m| m["role"] == "user"
                    && m["content"].as_str().is_some_and(|s| s.contains(expected))));
            if index == 2 {
                verify_first_turn(root);
                count.turn_one_saved = true;
            }
        }
        grounded_two_turn_response(index, request)
    };
    let gate = if case.ends_with("-second") { 2 } else { 0 };
    if !case.ends_with("-ok") && index == gate {
        let pending = reply.set_delay(Duration::from_secs(20));
        inflight(root, case);
        return pending;
    }
    reply
}

// A finite delay keeps the exact request outstanding past the interruption
// grace or timeout. Do not leave unbounded Step::Stall tasks on the runtime.
async fn drained(counts: Arc<Mutex<Counts>>) -> Counts {
    timeout(Duration::from_secs(25), async {
        while Arc::strong_count(&counts) != 1 {
            sleep(POLL).await;
        }
    })
    .await
    .expect("mock route still active");
    Arc::try_unwrap(counts).unwrap().into_inner().unwrap()
}

async fn wire_case(root: &Path, case: &'static str, build: &Build) {
    let counts = Arc::new(Mutex::new(Counts::default()));
    let state = counts.clone();
    let dir = root.to_path_buf();
    // Dedicated listener. Drop tears down this server instead of pooling it.
    let server = MockServer::builder().start().await;
    Mock::given(method("POST"))
        .and(path("/v1/chat/completions"))
        .respond_with(move |req: &Request| {
            chat_or_doctor(&dir, case, &mut state.lock().unwrap(), req)
        })
        .mount(&server)
        .await;
    config(root, &server.uri(), case);
    let result = launch(root, case, build).await;
    drop(server);
    let count = drained(counts).await;
    eprintln!("phase={case} requests={count:?}");
    let expected = if case == "doctor-ok" {
        4
    } else if case.ends_with("-second") {
        3
    } else {
        1
    };
    assert_eq!(count.calls, expected);
    assert_eq!(count.turn_one_saved, expected >= 3);
    if case.starts_with("chat-") {
        check_chat(case, &result);
    } else {
        check_doctor(case, &result);
    }
}

// The direct BasicGeneration probe and the heap-pinned product turn have
// distinct literal questions. Neither an earlier probe nor a substring in a
// system prompt, trace, or tool response is proof of the product turn.
fn gateway_step(root: &Path, case: &str, count: &mut Counts, body: &Value) -> Step {
    count.calls += 1;
    assert_eq!(body["model"], "matrix-model");
    let question = user_message(body);
    let answer = match question {
        DIRECT => {
            // Streaming and cancellation capability probes reuse this prompt.
            if body["stream"] == true {
                count.direct_streams += 1;
            } else {
                count.direct += 1;
            }
            "QUALIFY_OK_V1"
        }
        PRODUCT => {
            assert_eq!(count.direct, 1, "missing direct generation");
            count.product += 1;
            assert_eq!(count.product, 1, "duplicate product request");
            "GWDX_GENERATION_ECHO_MARKER"
        }
        _ => "a plain mock answer with no tool calls",
    };
    let response = if body["stream"] == true {
        Response::sse_ok(sse(answer))
    } else {
        Response::json_ok(&json!({
            "id":"chatcmpl-gwdx", "model":"matrix-model",
            "choices":[{"index":0,"finish_reason":"stop","message":{"role":"assistant","content":answer}}]
        }))
    };
    if question == PRODUCT && case != "gateway-ok" {
        let pending = response.with_header_delay(Duration::from_secs(20));
        inflight(root, case);
        return Step::respond(pending);
    }
    Step::respond(response)
}

fn gateway_artifact(root: &Path, url: &str) -> Value {
    let runs = entries(&root.join("data/cache/gateway-diagnostics"));
    assert_eq!(runs.len(), 1);
    let run = &runs[0];
    assert!(!run.join("private").try_exists().unwrap());
    let bytes = fs::read(run.join("report.json")).unwrap();
    let manifest = read_json(&run.join("manifest.json"));
    let report: Value = serde_json::from_slice(&bytes).unwrap();
    assert_eq!(manifest["schema_version"], 1);
    assert_eq!(manifest["run_id"], report["run_id"]);
    assert_eq!(manifest["files"].as_array().unwrap().len(), 1);
    let entry = &manifest["files"][0];
    assert_eq!(entry["name"], "report.json");
    assert_eq!(entry["sha256"], format!("{:x}", Sha256::digest(&bytes)));
    assert_eq!(entry["bytes"], bytes.len());
    assert_eq!(
        report["artifact_dir"],
        run.file_name().unwrap().to_str().unwrap()
    );
    assert_eq!(report["private_capture_written"], false);
    assert_eq!(report["credentials_read"], false);
    let text = std::str::from_utf8(&bytes).unwrap();
    assert!(!text.contains(url) && !text.contains("matrix-model"));
    let cleanup = &report["cleanup"];
    assert!(cleanup["failures"].as_array().unwrap().is_empty());
    for kind in ["sessions", "corpora"] {
        let created = cleanup[format!("{kind}_created")].as_u64().unwrap();
        let removed = cleanup[format!("{kind}_removed")].as_u64().unwrap();
        assert_eq!(created, removed, "{kind} leaked");
        eprintln!("gateway {kind} created={created} removed={removed}");
    }
    report
}

fn check_gateway(case: &str, result: &Output, report: &Value) {
    let lines = result.lines();
    assert_eq!(lines[0]["type"], "plan");
    let cases = report["cases"].as_array().unwrap();
    let mut generation = cases
        .iter()
        .filter(|c| c["case_id"] == "ordinary_generation");
    let ordinary = generation.next().unwrap();
    assert!(generation.next().is_none());
    assert_eq!(ordinary["direct"]["executed"], true);
    assert_eq!(ordinary["direct"]["passed"], true);
    let product = &ordinary["product"];
    assert_eq!(product["executed"], true);
    assert_eq!(product["passed"], case == "gateway-ok");
    assert_eq!(report["deadline_exceeded"], case == "gateway-timeout");
    assert_eq!(report["cancelled"], case == "gateway-cancel");
    if case == "gateway-cancel" {
        assert_eq!(result.code, 130);
        assert_eq!(terminal(&lines, "cancelled")["cleanup_ok"], true);
        return;
    }
    let end = terminal(&lines, "verdict");
    for key in [
        "run_id",
        "cases",
        "verdicts",
        "cleanup",
        "deadline_exceeded",
        "cancelled",
    ] {
        assert_eq!(end[key], report[key], "{key}");
    }
    let v = &report["verdicts"];
    if case == "gateway-timeout" {
        assert_eq!(result.code, 8);
        assert_eq!(report["deadline_secs"], 5);
        assert!(product["detail"].as_str().unwrap().contains("timed out"));
        assert_eq!(v["product_workflow_compatible"], false);
    } else {
        // The canned non-generation cases need not claim compatibility.
        let failed = !v["gateway_model_compatible"].as_bool().unwrap()
            || !v["product_workflow_compatible"].as_bool().unwrap()
            || v["answers_useful_status"] == "fail";
        assert_eq!(result.code, if failed { 8 } else { 0 });
    }
}

async fn gateway_case(root: &Path, case: &'static str, build: &Build) {
    let counts = Arc::new(Mutex::new(Counts::default()));
    let state = counts.clone();
    let dir = root.to_path_buf();
    let gateway = MockGateway::start_routed(move |req| {
        let mut count = state.lock().unwrap();
        assert_eq!(req.method, "POST");
        assert_eq!(req.path, "/v1/chat/completions");
        gateway_step(&dir, case, &mut count, &req.json_body().unwrap())
    })
    .await;
    let url = gateway.base_url().to_owned();
    config(root, &url, case);
    let result = launch(root, case, build).await;
    let total = gateway.requests().len();
    drop(gateway);
    let count = drained(counts).await;
    eprintln!("phase={case} requests={count:?}");
    assert_eq!(count.calls, total);
    assert_eq!((count.direct, count.product), (1, 1));
    check_gateway(case, &result, &gateway_artifact(root, &url));
}

#[tokio::test]
async fn windows_native_main_stack() {
    let build = Build::inspect();
    // Both canaries must finish in their own jobs before the first CLI launch.
    for case in ["probe-refuse", "probe-receive"] {
        let dir = tempfile::tempdir().unwrap();
        assert_eq!(launch(dir.path(), case, &build).await.code, 0);
        dir.close().unwrap();
    }
    for case in [
        "chat-ok",
        "chat-timeout",
        "chat-cancel",
        "doctor-ok",
        "doctor-timeout-first",
        "doctor-timeout-second",
        "doctor-cancel-first",
        "doctor-cancel-second",
        "gateway-timeout",
        "gateway-cancel",
        "gateway-ok",
    ] {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path();
        timeout(Duration::from_secs(100), async {
            if case.starts_with("gateway-") {
                gateway_case(root, case, &build).await;
            } else {
                wire_case(root, case, &build).await;
            }
        })
        .await
        .unwrap_or_else(|_| panic!("{case}: case deadline including mock start and drain"));
        if !case.ends_with("-ok") {
            assert_eq!(fs::read_to_string(root.join("inflight")).unwrap(), case);
        }
        let corpora = entries(&root.join("data/cache/log_corpora")).len();
        let saved = sessions(root).len();
        eprintln!("phase={case} remaining_corpora={corpora} session_files={saved}");
        assert_eq!(corpora, 0);
        // Chat normally saves an ordinary session inside the disposable home.
        // Doctor and diagnose must remove their own synthetic sessions.
        if !case.starts_with("chat-") {
            assert_eq!(saved, 0, "{case} left synthetic session files");
            assert!(entries(&root.join("data/sessions/.meta")).is_empty());
        }
        let deleted = root.to_path_buf();
        dir.close().unwrap();
        assert!(!deleted.try_exists().unwrap());
    }
}
