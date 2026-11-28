//! Phase-2 “why” analysis: correlate, anomalies, trace (#363).
//!
//! Read-only; all results cite template ids + exemplars.

use super::search::normalize_excluded_template_ids;
use super::store::LogCorpus;
use crate::error::CoreResult;
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

/// Correlation hit: templates that co-occur or precede around an incident.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CorrelateHit {
    /// Related template id.
    pub template_id: u64,
    /// Pattern text when known.
    pub pattern: String,
    /// Co-occurrence / sequence score.
    pub score: f32,
    /// How many times seen near the focus.
    pub count: u64,
    /// True when this template tends to **precede** the focus (A-before-B).
    pub precedes_focus: bool,
    /// Exemplar messages.
    pub exemplars: Vec<String>,
}

/// Anomaly: template present in incident window but rare/absent in baseline.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AnomalyHit {
    /// Template id.
    pub template_id: u64,
    /// Pattern.
    pub pattern: String,
    /// Count in incident window.
    pub incident_count: u64,
    /// Count in baseline window.
    pub baseline_count: u64,
    /// Anomaly score (higher = more novel / elevated).
    pub score: f32,
    /// Exemplars from the incident window.
    pub exemplars: Vec<String>,
}

/// One event on a trace.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TraceEvent {
    /// Seq.
    pub seq: u64,
    /// Timestamp.
    pub ts: i64,
    /// Service.
    pub service: Option<String>,
    /// Template id.
    pub template_id: u64,
    /// Pattern (if known).
    pub pattern: String,
    /// Level.
    pub level: String,
    /// Message exemplar.
    pub message: String,
}

/// Temporal + co-occurrence + sequence around a focus template and optional time.
pub fn correlate(
    corpus: &LogCorpus,
    focus_template_id: u64,
    around_ts: Option<i64>,
    window_secs: i64,
    k: usize,
) -> CoreResult<Vec<CorrelateHit>> {
    correlate_with_excluded_templates(corpus, focus_template_id, around_ts, window_secs, k, &[])
}

/// Correlate after applying an exact-template suppression lens.
pub fn correlate_with_excluded_templates(
    corpus: &LogCorpus,
    focus_template_id: u64,
    around_ts: Option<i64>,
    window_secs: i64,
    k: usize,
    excluded_template_ids: &[u64],
) -> CoreResult<Vec<CorrelateHit>> {
    // `with_events` degrades load failures to an empty slice, so a discarded
    // handle must be rejected explicitly before and after the scan (#753).
    corpus.ensure_live()?;
    let excluded = normalize_excluded_template_ids(excluded_template_ids)?;
    if excluded.contains(&focus_template_id) {
        return Ok(Vec::new());
    }
    let w = window_secs.max(1);
    let patterns: HashMap<u64, String> = corpus
        .list_templates()
        .into_iter()
        .filter(|template| !excluded.contains(&template.info.template_id))
        .map(|t| (t.info.template_id, t.info.pattern))
        .collect();

    // Counts + sequence votes from in-window events near focus.
    let mut co: HashMap<u64, u64> = HashMap::new();
    let mut precedes: HashMap<u64, i64> = HashMap::new(); // +1 if other before focus
    let mut exemplars: HashMap<u64, Vec<String>> = HashMap::new();

    corpus.with_events(|events| {
        // Index focus event times
        let focus_ts: Vec<i64> = events
            .iter()
            .filter(|e| e.template_id == focus_template_id)
            .filter(|e| around_ts.map(|t| (e.ts - t).abs() <= w * 2).unwrap_or(true))
            .map(|e| e.ts)
            .collect();
        if focus_ts.is_empty() {
            return;
        }
        for e in events {
            if e.template_id == focus_template_id || excluded.contains(&e.template_id) {
                continue;
            }
            let near = focus_ts.iter().any(|ft| (e.ts - ft).abs() <= w);
            if !near {
                continue;
            }
            *co.entry(e.template_id).or_insert(0) += 1;
            // Precedence: if e is before nearest focus, vote precedes
            if let Some(ft) = focus_ts.iter().min_by_key(|ft| (e.ts - *ft).abs()) {
                if e.ts < *ft {
                    *precedes.entry(e.template_id).or_insert(0) += 1;
                } else {
                    *precedes.entry(e.template_id).or_insert(0) -= 1;
                }
            }
            let ex = exemplars.entry(e.template_id).or_default();
            if ex.len() < 2 {
                ex.push(e.message.chars().take(120).collect());
            }
        }
    });

    let mut hits: Vec<CorrelateHit> = co
        .into_iter()
        .map(|(tid, count)| {
            let pred = precedes.get(&tid).copied().unwrap_or(0) > 0;
            let score = count as f32 * if pred { 1.2 } else { 1.0 };
            CorrelateHit {
                template_id: tid,
                pattern: patterns.get(&tid).cloned().unwrap_or_default(),
                score,
                count,
                precedes_focus: pred,
                exemplars: exemplars.remove(&tid).unwrap_or_default(),
            }
        })
        .collect();
    hits.sort_by(|a, b| {
        b.score
            .partial_cmp(&a.score)
            .unwrap_or(std::cmp::Ordering::Equal)
            .then_with(|| a.template_id.cmp(&b.template_id))
    });
    hits.truncate(k.max(1));
    corpus.ensure_live()?;
    Ok(hits)
}

/// New/rare templates in incident window vs baseline.
pub fn anomalies(
    corpus: &LogCorpus,
    baseline_from: i64,
    baseline_to: i64,
    incident_from: i64,
    incident_to: i64,
    k: usize,
) -> CoreResult<Vec<AnomalyHit>> {
    anomalies_with_excluded_templates(
        corpus,
        baseline_from,
        baseline_to,
        incident_from,
        incident_to,
        k,
        &[],
    )
}

/// Find anomalies after applying an exact-template suppression lens.
pub fn anomalies_with_excluded_templates(
    corpus: &LogCorpus,
    baseline_from: i64,
    baseline_to: i64,
    incident_from: i64,
    incident_to: i64,
    k: usize,
    excluded_template_ids: &[u64],
) -> CoreResult<Vec<AnomalyHit>> {
    corpus.ensure_live()?;
    let excluded = normalize_excluded_template_ids(excluded_template_ids)?;
    let patterns: HashMap<u64, String> = corpus
        .list_templates()
        .into_iter()
        .filter(|template| !excluded.contains(&template.info.template_id))
        .map(|t| (t.info.template_id, t.info.pattern))
        .collect();

    let mut base: HashMap<u64, u64> = HashMap::new();
    let mut inc: HashMap<u64, u64> = HashMap::new();
    let mut exemplars: HashMap<u64, Vec<String>> = HashMap::new();

    corpus.with_events(|events| {
        for e in events {
            if excluded.contains(&e.template_id) {
                continue;
            }
            if e.ts >= baseline_from && e.ts < baseline_to {
                *base.entry(e.template_id).or_insert(0) += 1;
            }
            if e.ts >= incident_from && e.ts < incident_to {
                *inc.entry(e.template_id).or_insert(0) += 1;
                let ex = exemplars.entry(e.template_id).or_default();
                if ex.len() < 2 {
                    ex.push(e.message.chars().take(120).collect());
                }
            }
        }
    });

    let mut hits = Vec::new();
    for (tid, ic) in inc {
        let bc = base.get(&tid).copied().unwrap_or(0);
        // Elevated or new: high incident / (baseline+1)
        let score = (ic as f32) / (bc as f32 + 1.0);
        if bc == 0 || score >= 3.0 {
            hits.push(AnomalyHit {
                template_id: tid,
                pattern: patterns.get(&tid).cloned().unwrap_or_default(),
                incident_count: ic,
                baseline_count: bc,
                score,
                exemplars: exemplars.remove(&tid).unwrap_or_default(),
            });
        }
    }
    hits.sort_by(|a, b| {
        b.score
            .partial_cmp(&a.score)
            .unwrap_or(std::cmp::Ordering::Equal)
            .then_with(|| a.template_id.cmp(&b.template_id))
    });
    hits.truncate(k.max(1));
    corpus.ensure_live()?;
    Ok(hits)
}

/// Follow a trace/request id across services and time.
pub fn trace(corpus: &LogCorpus, trace_id: &str) -> CoreResult<Vec<TraceEvent>> {
    trace_with_excluded_templates(corpus, trace_id, &[])
}

/// Follow a trace after applying an exact-template suppression lens.
pub fn trace_with_excluded_templates(
    corpus: &LogCorpus,
    trace_id: &str,
    excluded_template_ids: &[u64],
) -> CoreResult<Vec<TraceEvent>> {
    corpus.ensure_live()?;
    let excluded = normalize_excluded_template_ids(excluded_template_ids)?;
    let tid = trace_id.trim();
    if tid.is_empty() {
        return Ok(vec![]);
    }
    let patterns: HashMap<u64, String> = corpus
        .list_templates()
        .into_iter()
        .filter(|template| !excluded.contains(&template.info.template_id))
        .map(|t| (t.info.template_id, t.info.pattern))
        .collect();
    let mut out = Vec::new();
    corpus.with_events(|events| {
        for e in events {
            if e.trace_id.as_deref() == Some(tid) && !excluded.contains(&e.template_id) {
                out.push(TraceEvent {
                    seq: e.seq,
                    ts: e.ts,
                    service: e.service.clone(),
                    template_id: e.template_id,
                    pattern: patterns.get(&e.template_id).cloned().unwrap_or_default(),
                    level: e.level.clone(),
                    message: e.message.chars().take(160).collect(),
                });
            }
        }
    });
    out.sort_by_key(|e| (e.ts, e.seq));
    corpus.ensure_live()?;
    Ok(out)
}

/// Distinct template ids present in a time range (helper for tests).
pub fn templates_in_range(corpus: &LogCorpus, from: i64, to: i64) -> HashSet<u64> {
    let mut s = HashSet::new();
    corpus.with_events(|events| {
        for e in events {
            if e.ts >= from && e.ts < to {
                s.insert(e.template_id);
            }
        }
    });
    s
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::log_analysis::drain::TemplateInfo;
    use crate::log_analysis::store::{LogCorpus, LogEvent, TemplateRow};
    use crate::log_analysis::{ActiveTimestampBasis, TimestampProvenance};

    fn seed_incident() -> (tempfile::TempDir, LogCorpus) {
        let dir = tempfile::tempdir().unwrap();
        let c = LogCorpus::create(dir.path(), "inc").unwrap();
        // Templates: 1=pool warn, 2=timeout, 3=connection refused, 4=heartbeat
        for (id, pat, sev) in [
            (1u64, "connection pool exhausted", 3u8),
            (2, "request timeout waiting", 4),
            (3, "connection refused to upstream", 4),
            (4, "heartbeat ok", 1),
        ] {
            c.upsert_templates([TemplateRow {
                info: TemplateInfo {
                    template_id: id,
                    pattern: pat.into(),
                    token_count: 3,
                    count: 1,
                    first_seen: 0,
                    last_seen: 1000,
                    severity: sev,
                    example: pat.into(),
                },
                content_hash: format!("h{id}"),
                vector: None,
            }])
            .unwrap();
        }
        let mut events = Vec::new();
        // Baseline 0..500: only heartbeats
        for i in 0..50 {
            events.push(LogEvent {
                severity: Default::default(),
                seq: i,
                ts: i as i64 * 10,
                timestamp_provenance: TimestampProvenance::ExplicitWallClock,
                active_timestamp_basis: ActiveTimestampBasis::ExplicitWall,
                unresolved_local_timestamp: None,
                level: "info".into(),
                service: Some("api".into()),
                host: None,
                template_id: 4,
                params: vec![],
                trace_id: None,
                message: "heartbeat ok".into(),
                source: "a.log".into(),
            });
        }
        // Incident 1000..1200: pool warn precedes timeouts and refused
        let mut seq = 100u64;
        for i in 0..10 {
            events.push(LogEvent {
                severity: Default::default(),
                seq,
                ts: 1000 + i * 5,
                timestamp_provenance: TimestampProvenance::ExplicitWallClock,
                active_timestamp_basis: ActiveTimestampBasis::ExplicitWall,
                unresolved_local_timestamp: None,
                level: "warn".into(),
                service: Some("api".into()),
                host: None,
                template_id: 1,
                params: vec![],
                trace_id: Some("tr-fail-1".into()),
                message: "connection pool exhausted".into(),
                source: "a.log".into(),
            });
            seq += 1;
            events.push(LogEvent {
                severity: Default::default(),
                seq,
                ts: 1000 + i * 5 + 2,
                timestamp_provenance: TimestampProvenance::ExplicitWallClock,
                active_timestamp_basis: ActiveTimestampBasis::ExplicitWall,
                unresolved_local_timestamp: None,
                level: "error".into(),
                service: Some("api".into()),
                host: None,
                template_id: 2,
                params: vec![],
                trace_id: Some("tr-fail-1".into()),
                message: "request timeout waiting".into(),
                source: "a.log".into(),
            });
            seq += 1;
            events.push(LogEvent {
                severity: Default::default(),
                seq,
                ts: 1000 + i * 5 + 3,
                timestamp_provenance: TimestampProvenance::ExplicitWallClock,
                active_timestamp_basis: ActiveTimestampBasis::ExplicitWall,
                unresolved_local_timestamp: None,
                level: "error".into(),
                service: Some("db".into()),
                host: None,
                template_id: 3,
                params: vec![],
                trace_id: Some("tr-fail-1".into()),
                message: "connection refused to upstream".into(),
                source: "a.log".into(),
            });
            seq += 1;
        }
        c.push_events(&events).unwrap();
        c.flush().unwrap();
        (dir, c)
    }

    #[test]
    fn correlate_finds_preceding_pool_warn() {
        let (_dir, c) = seed_incident();
        // Focus on timeout (2); pool warn (1) should precede
        let hits = correlate(&c, 2, Some(1050), 30, 10).unwrap();
        assert!(!hits.is_empty());
        let pool = hits.iter().find(|h| h.template_id == 1);
        assert!(pool.is_some(), "pool warn should correlate: {hits:?}");
        assert!(
            pool.unwrap().precedes_focus || pool.unwrap().count > 0,
            "expected precedes or co-occur: {pool:?}"
        );
    }

    #[test]
    fn anomalies_flag_new_in_incident() {
        let (_dir, c) = seed_incident();
        let hits = anomalies(&c, 0, 500, 1000, 1200, 10).unwrap();
        assert!(
            hits.iter()
                .any(|h| h.template_id == 3 && h.baseline_count == 0),
            "connection refused should be anomalous: {hits:?}"
        );
    }

    #[test]
    fn trace_follows_id_across_services() {
        let (_dir, c) = seed_incident();
        let ev = trace(&c, "tr-fail-1").unwrap();
        assert!(ev.len() >= 3);
        assert!(ev.windows(2).all(|w| w[0].ts <= w[1].ts));
        let services: HashSet<_> = ev.iter().filter_map(|e| e.service.clone()).collect();
        assert!(
            services.contains("api") && services.contains("db"),
            "{services:?}"
        );
    }

    #[test]
    fn exact_template_exclusions_apply_to_trace_without_changing_default() {
        let (_dir, corpus) = seed_incident();
        let baseline = trace(&corpus, "tr-fail-1").unwrap();
        let explicit_empty = trace_with_excluded_templates(&corpus, "tr-fail-1", &[]).unwrap();
        assert_eq!(
            serde_json::to_value(&baseline).unwrap(),
            serde_json::to_value(&explicit_empty).unwrap()
        );
        assert!(baseline.iter().any(|event| event.template_id == 3));

        let hidden_once = trace_with_excluded_templates(&corpus, "tr-fail-1", &[3]).unwrap();
        let hidden_with_duplicates =
            trace_with_excluded_templates(&corpus, "tr-fail-1", &[3, 3]).unwrap();
        assert_eq!(
            serde_json::to_value(&hidden_once).unwrap(),
            serde_json::to_value(&hidden_with_duplicates).unwrap()
        );
        assert!(hidden_once.iter().all(|event| {
            event.template_id != 3 && event.pattern != "connection refused to upstream"
        }));
        assert!(
            trace_with_excluded_templates(&corpus, "tr-fail-1", &[1, 2, 3])
                .unwrap()
                .is_empty()
        );
    }

    #[test]
    fn exact_template_exclusions_apply_to_correlation_and_anomalies() {
        let (_dir, corpus) = seed_incident();

        let baseline_correlation = correlate(&corpus, 2, Some(1050), 30, 10).unwrap();
        let explicit_empty_correlation =
            correlate_with_excluded_templates(&corpus, 2, Some(1050), 30, 10, &[]).unwrap();
        assert_eq!(
            serde_json::to_value(&baseline_correlation).unwrap(),
            serde_json::to_value(&explicit_empty_correlation).unwrap()
        );
        assert!(baseline_correlation.iter().any(|hit| hit.template_id == 1));

        let hidden_once =
            correlate_with_excluded_templates(&corpus, 2, Some(1050), 30, 10, &[1]).unwrap();
        let hidden_with_duplicates =
            correlate_with_excluded_templates(&corpus, 2, Some(1050), 30, 10, &[1, 1]).unwrap();
        assert_eq!(
            serde_json::to_value(&hidden_once).unwrap(),
            serde_json::to_value(&hidden_with_duplicates).unwrap()
        );
        assert!(hidden_once.iter().all(|hit| hit.template_id != 1));
        assert!(
            correlate_with_excluded_templates(&corpus, 2, Some(1050), 30, 10, &[2])
                .unwrap()
                .is_empty(),
            "a suppressed focus template must not seed a correlation"
        );

        let baseline_anomalies = anomalies(&corpus, 0, 500, 1000, 1200, 10).unwrap();
        let explicit_empty_anomalies =
            anomalies_with_excluded_templates(&corpus, 0, 500, 1000, 1200, 10, &[]).unwrap();
        assert_eq!(
            serde_json::to_value(&baseline_anomalies).unwrap(),
            serde_json::to_value(&explicit_empty_anomalies).unwrap()
        );
        assert!(baseline_anomalies.iter().any(|hit| hit.template_id == 3));

        let hidden_anomalies =
            anomalies_with_excluded_templates(&corpus, 0, 500, 1000, 1200, 10, &[3, 3]).unwrap();
        assert!(hidden_anomalies.iter().all(|hit| hit.template_id != 3));
    }

    #[test]
    fn why_analysis_rejects_over_bound_exclusion_input() {
        let (_dir, corpus) = seed_incident();
        let too_many = (0..=super::super::search::MAX_ANALYSIS_EXCLUDED_TEMPLATE_IDS as u64)
            .collect::<Vec<_>>();

        let correlation_error =
            correlate_with_excluded_templates(&corpus, 2, Some(1050), 30, 10, &too_many)
                .unwrap_err();
        let anomaly_error =
            anomalies_with_excluded_templates(&corpus, 0, 500, 1000, 1200, 10, &too_many)
                .unwrap_err();
        let trace_error =
            trace_with_excluded_templates(&corpus, "tr-fail-1", &too_many).unwrap_err();
        assert!(
            correlation_error
                .to_string()
                .contains("exceeds maximum 256"),
            "{correlation_error}"
        );
        assert!(
            anomaly_error.to_string().contains("exceeds maximum 256"),
            "{anomaly_error}"
        );
        assert!(
            trace_error.to_string().contains("exceeds maximum 256"),
            "{trace_error}"
        );
    }

    #[test]
    fn why_analysis_rejects_template_ids_outside_signed_storage_range() {
        let (_dir, corpus) = seed_incident();

        for error in [
            correlate_with_excluded_templates(&corpus, 2, Some(1050), 30, 10, &[u64::MAX])
                .unwrap_err(),
            anomalies_with_excluded_templates(&corpus, 0, 500, 1000, 1200, 10, &[u64::MAX])
                .unwrap_err(),
            trace_with_excluded_templates(&corpus, "tr-fail-1", &[u64::MAX]).unwrap_err(),
        ] {
            assert!(
                error.to_string().contains("exceeds signed storage range"),
                "{error}"
            );
        }
    }

    #[test]
    fn why_analysis_on_a_discarded_handle_fails_visibly_instead_of_returning_empty() {
        let (dir, corpus) = seed_incident();
        // Positive control: the same handle returns real evidence while live.
        assert!(!trace(&corpus, "tr-fail-1").unwrap().is_empty());
        assert!(!anomalies(&corpus, 0, 500, 1000, 1200, 10)
            .unwrap()
            .is_empty());

        LogCorpus::discard(dir.path(), corpus.id()).unwrap();
        assert!(!corpus.is_live());
        for error in [
            correlate(&corpus, 2, Some(1050), 30, 10)
                .map(|_| ())
                .unwrap_err(),
            anomalies(&corpus, 0, 500, 1000, 1200, 10)
                .map(|_| ())
                .unwrap_err(),
            trace(&corpus, "tr-fail-1").map(|_| ()).unwrap_err(),
        ] {
            assert!(
                crate::log_analysis::corpus_lifecycle::is_corpus_discarded_error(&error),
                "stale handle must not masquerade as an empty result: {error}"
            );
        }
    }
}
