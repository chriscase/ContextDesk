//! #790: shipping ingest/package/query paths preserve typed source severity.
//! No original-record recovery is involved: assertions use persisted event data.

use cd_core::log_analysis::{
    export_corpus_zip, import_corpus_zip_path, ingest_path,
    query::{query_events, EventQuery, ExplorerEvent},
    LogCorpus,
};
use serde_json::json;

fn events(corpus: &LogCorpus, levels: Vec<String>) -> Vec<ExplorerEvent> {
    query_events(
        corpus,
        &EventQuery {
            levels,
            limit: 20,
            sort_by_time: false,
            ..Default::default()
        },
    )
    .expect("query persisted events")
    .events
}

fn assert_severity(corpus: &LogCorpus) {
    let all = events(corpus, vec![]);
    assert_eq!(all.len(), 3);

    let debug = events(corpus, vec!["debug".into()]);
    assert_eq!(debug.len(), 1);
    assert_eq!(debug[0].severity.severity_text.as_deref(), Some("DEBUG5"));
    assert_eq!(debug[0].severity.source_severity, Some(json!("DEBUG5")));
    assert_eq!(debug[0].severity.severity_number, Some(5));
    assert_eq!(debug[0].severity.provenance, "source_declared");
    assert!(!debug[0].severity.severity_inferred);

    let errors = events(corpus, vec!["error".into()]);
    assert_eq!(errors.len(), 1);
    assert_eq!(errors[0].severity.source_severity, Some(json!(50)));
    assert_eq!(errors[0].severity.severity_text, None);
    assert_eq!(errors[0].severity.severity_number, Some(17));
    assert_eq!(errors[0].severity.provenance, "schema_mapped");
    assert!(!errors[0].severity.severity_inferred);

    // The same numeric scalar without Pino schema evidence is not an error.
    let unknown = events(corpus, vec!["unknown".into()]);
    assert_eq!(unknown.len(), 1);
    assert_eq!(unknown[0].severity.source_severity, Some(json!(50)));
    assert_eq!(unknown[0].severity.severity_number, None);
    assert_eq!(unknown[0].severity.provenance, "ambiguous");
    assert!(all.iter().all(|event| event.severity.is_valid()));
}

#[test]
fn typed_severity_survives_ingest_package_import_reopen_and_level_filters() {
    let temp = tempfile::tempdir().expect("fixture directory");
    let source = temp.path().join("synthetic.jsonl");
    let source_bytes = concat!(
        "{\"time\":1700000000000,\"level\":\"DEBUG5\",\"message\":\"synthetic verbose event\"}\n",
        "{\"time\":1700000001000,\"level\":50,\"pid\":42,\"hostname\":\"fixture\",\"msg\":\"synthetic error event\"}\n",
        "{\"time\":1700000002000,\"level\":50,\"message\":\"synthetic unknown scale\"}\n"
    );
    std::fs::write(&source, source_bytes).expect("write source");
    let cache = temp.path().join("source-cache");
    let report =
        ingest_path(&cache, &source, "severity fixture", None, "none").expect("production ingest");
    assert_eq!(report.stats.lines, 3);
    let corpus = LogCorpus::open(&cache, &report.corpus_id).expect("open ingested corpus");
    assert_severity(&corpus);
    let before = events(&corpus, vec![]);
    drop(corpus);

    let package = temp.path().join("severity.cdlog.zip");
    export_corpus_zip(&cache, &report.corpus_id, &package).expect("production package export");
    let destination = temp.path().join("import-cache");
    let imported =
        import_corpus_zip_path(&destination, &package).expect("production package import");
    let imported_corpus =
        LogCorpus::open(&destination, &imported.corpus_id).expect("open imported package");
    assert_severity(&imported_corpus);
    drop(imported_corpus);
    let reopened =
        LogCorpus::open(&destination, &imported.corpus_id).expect("reopen imported package");
    assert_severity(&reopened);
    let after = events(&reopened, vec![]);
    for (original, roundtripped) in before.iter().zip(after.iter()) {
        assert_eq!(original.seq, roundtripped.seq);
        assert_eq!(original.level, roundtripped.level);
        assert_eq!(original.severity, roundtripped.severity);
    }
    assert_eq!(
        std::fs::read_to_string(source).expect("read unchanged input"),
        source_bytes
    );
}

#[test]
fn pre_evidence_event_does_not_invent_a_source_from_its_stored_level() {
    let event: cd_core::log_analysis::LogEvent = serde_json::from_value(json!({
        "seq": 0, "ts": 0, "level": "error", "template_id": 1, "params": [],
        "message": "synthetic legacy event", "source": "fixture.jsonl"
    }))
    .expect("deserialize old row");
    assert_eq!(event.level, "error");
    assert_eq!(event.severity.provenance, "legacy_normalized");
    assert_eq!(event.severity, Default::default());
}

#[test]
fn conflicts_survive_package_reopen_and_filter_like_absent_severity() {
    let temp = tempfile::tempdir().expect("fixture directory");
    let source = temp.path().join("conflicts.jsonl");
    let rows = [
        json!({"time":1700000000000_i64,"severityNumber":17,"severityText":"Info","message":"a"}),
        json!({"time":1700000001000_i64,"level":"WARN","lvl":"Error","message":"b"}),
        json!({"time":1700000002000_i64,"severityNumber":9,"level":"ERROR","message":"c"}),
        json!({"time":1700000003000_i64,"message":"no severity"}),
        json!({"time":1700000004000_i64,"level":"ERROR","severity":"error","message":"fatal error"}),
        json!({"time":1700000005000_i64,"level":"WARN","severity":"warning","message":"fatal error"}),
        json!({"time":1700000006000_i64,"severityNumber":0,"level":"ERROR","message":"fatal error"}),
    ];
    let lines = rows.map(|row| row.to_string()).join("\n");
    std::fs::write(&source, format!("{lines}\n")).expect("write source");
    let cache = temp.path().join("source-cache");
    let report = ingest_path(&cache, &source, "conflicts", None, "none").expect("ingest");
    let corpus = LogCorpus::open(&cache, &report.corpus_id).expect("open corpus");
    let before = events(&corpus, vec![]);
    assert_eq!(before.len(), 7);
    let expected = [
        (json!(17), "Info"),
        (json!("WARN"), "Error"),
        (json!(9), "ERROR"),
    ];
    for (event, (primary, text)) in before.iter().zip(expected) {
        assert_eq!(event.severity.provenance, "source_conflict");
        assert_eq!(event.severity.source_severity, Some(primary));
        assert_eq!(event.severity.severity_text.as_deref(), Some(text));
        assert_eq!(event.severity.severity_number, None);
        assert!(!event.severity.severity_inferred);
    }
    assert_eq!(before[3].severity.provenance, "absent");
    for event in &before[4..] {
        assert_eq!(event.level, "unknown");
        assert_eq!(event.severity.provenance, "ambiguous");
        assert_eq!(event.severity.severity_number, None);
        assert_eq!(event.severity.source_severity, None);
        assert_eq!(event.severity.severity_text, None);
        assert!(!event.severity.severity_inferred);
        assert!(event.severity.is_valid());
    }
    drop(corpus);

    let package = temp.path().join("conflicts.cdlog.zip");
    export_corpus_zip(&cache, &report.corpus_id, &package).expect("export");
    let destination = temp.path().join("import-cache");
    let imported = import_corpus_zip_path(&destination, &package).expect("import");
    let open = || LogCorpus::open(&destination, &imported.corpus_id).expect("open import");
    drop(open());
    let reopened = open();
    let known = vec!["info".into(), "warn".into(), "error".into(), "fatal".into()];
    assert!(events(&reopened, known).is_empty());
    let unknown = events(&reopened, vec!["unknown".into()]);
    assert_eq!(unknown.len(), before.len());
    for (prior, after) in before.iter().zip(unknown) {
        assert_eq!(after.seq, prior.seq);
        assert_eq!(after.level, "unknown");
        assert_eq!(after.severity, prior.severity);
    }
}
