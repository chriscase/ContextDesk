pub mod bench_compare;
pub mod capabilities;
pub mod chat;
pub mod collab_log_time;
pub mod collab_triage_run;
pub mod config_cmd;
pub mod confluence_cmd;
pub mod context;
pub mod corpus;
pub mod doctor;
pub mod eval;
pub mod exception_episodes;
pub mod explore;
pub mod gateway;
pub mod gateway_ledger;
pub mod import;
pub mod logging_assessment;
pub mod models;
pub mod normalize;
pub mod normalized;
pub mod retrieval_diagnose;
pub mod retrieval_reanalyze;
pub mod retrieval_status;
pub mod session;
pub mod timezone;
pub mod triage;
pub mod triage_policy;

// Heap-pin composite turns to protect the Windows CLI's 1 MiB main-thread stack.
#[inline]
fn pin_workflow<F: std::future::Future>(future: F) -> std::pin::Pin<Box<F>> {
    Box::pin(future)
}
