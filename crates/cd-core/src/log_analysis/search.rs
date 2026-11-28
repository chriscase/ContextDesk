//! Hybrid log search (#360).

use super::query::{classify_active_timestamp_basis, TimeQuality};
use super::store::{LogCorpus, LogEvent};
#[cfg(test)]
use super::{ActiveTimestampBasis, TimestampProvenance};
use crate::embed::EmbedBackend;
use crate::error::{CoreError, CoreResult};
use crate::memory::embed_blocking;
use crate::rerank::{
    cap_rerank_document, rerank_blocking, validate_rerank_scores, RerankBackend,
    RERANK_DEFAULT_TIMEOUT_MS, RERANK_MAX_DOCUMENTS,
};
use chrono::{DateTime, SecondsFormat, Utc};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeSet, HashSet};

const MAX_EXEMPLARS_PER_TEMPLATE: usize = 3;
const MAX_EXEMPLAR_MESSAGE_CHARS: usize = 320;
/// Maximum suppression predicates accepted by one analysis/search request.
pub const MAX_ANALYSIS_EXCLUDED_TEMPLATE_IDS: usize = 256;

pub(super) fn normalize_excluded_template_ids(
    excluded_template_ids: &[u64],
) -> CoreResult<BTreeSet<u64>> {
    if excluded_template_ids.len() > MAX_ANALYSIS_EXCLUDED_TEMPLATE_IDS {
        return Err(CoreError::Message(format!(
            "excluded template count {} exceeds maximum {}",
            excluded_template_ids.len(),
            MAX_ANALYSIS_EXCLUDED_TEMPLATE_IDS
        )));
    }
    if let Some(template_id) = excluded_template_ids
        .iter()
        .copied()
        .find(|template_id| *template_id > i64::MAX as u64)
    {
        return Err(CoreError::Message(format!(
            "excluded template id {template_id} exceeds signed storage range {}",
            i64::MAX
        )));
    }
    Ok(excluded_template_ids.iter().copied().collect())
}

#[derive(Debug)]
struct RankedExemplar {
    exact_phrase: bool,
    keyword_score: f32,
    text: String,
    identity: SearchEvidenceIdentity,
}

fn exemplar_rank_is_better(candidate: &RankedExemplar, current: &RankedExemplar) -> bool {
    (candidate.exact_phrase && !current.exact_phrase)
        || (candidate.exact_phrase == current.exact_phrase
            && candidate.keyword_score > current.keyword_score)
}

fn bounded_message_excerpt(message: &str, query: Option<&str>) -> String {
    let message_chars = message.chars().count();
    if message_chars <= MAX_EXEMPLAR_MESSAGE_CHARS {
        return message.replace('\n', "\\n").replace('\r', "\\r");
    }

    let message_ascii_lower = message.to_ascii_lowercase();
    let query = query.map(str::trim).filter(|query| !query.is_empty());
    let match_byte = query
        .and_then(|query| message_ascii_lower.find(&query.to_ascii_lowercase()))
        .or_else(|| {
            query.and_then(|query| {
                query
                    .split(|c: char| !c.is_alphanumeric())
                    .filter(|token| token.len() > 2)
                    .find_map(|token| message_ascii_lower.find(&token.to_ascii_lowercase()))
            })
        });
    let match_char = match_byte
        .map(|byte| {
            message
                .char_indices()
                .take_while(|(index, _)| *index < byte)
                .count()
        })
        .unwrap_or(0);
    if match_char > MAX_EXEMPLAR_MESSAGE_CHARS / 2 {
        let prefix_len = MAX_EXEMPLAR_MESSAGE_CHARS / 3;
        let context_len = MAX_EXEMPLAR_MESSAGE_CHARS - prefix_len;
        let context_start = match_char.saturating_sub(context_len / 3);
        let prefix: String = message.chars().take(prefix_len).collect();
        let context: String = message
            .chars()
            .skip(context_start)
            .take(context_len)
            .collect();
        return format!(
            "{} … {}{}",
            prefix.replace('\n', "\\n").replace('\r', "\\r"),
            context.replace('\n', "\\n").replace('\r', "\\r"),
            if context_start + context.chars().count() < message_chars {
                "…"
            } else {
                ""
            }
        );
    }
    let start = match_char.saturating_sub(MAX_EXEMPLAR_MESSAGE_CHARS / 3);
    let excerpt: String = message
        .chars()
        .skip(start)
        .take(MAX_EXEMPLAR_MESSAGE_CHARS)
        .collect();
    let has_prefix = start > 0;
    let has_suffix = start + excerpt.chars().count() < message_chars;
    format!(
        "{}{}{}",
        if has_prefix { "…" } else { "" },
        excerpt.replace('\n', "\\n").replace('\r', "\\r"),
        if has_suffix { "…" } else { "" }
    )
}

fn format_event_exemplar(event: &LogEvent, query: Option<&str>) -> String {
    let (timestamp, time_quality) =
        match classify_active_timestamp_basis(event.active_timestamp_basis) {
            TimeQuality::Wall => (
                DateTime::<Utc>::from_timestamp(event.ts, 0)
                    .map(|time| time.to_rfc3339_opts(SecondsFormat::Secs, true))
                    .unwrap_or_else(|| format!("unix:{}", event.ts)),
                "wall",
            ),
            TimeQuality::Mixed | TimeQuality::OrderOnly => {
                (format!("order:{}", event.ts), "order_only")
            }
        };
    format!(
        "seq={} source={} timestamp={} time_quality={} message={}",
        event.seq,
        event.source,
        timestamp,
        time_quality,
        bounded_message_excerpt(&event.message, query)
    )
}

/// Query for `search_logs`.
#[derive(Debug, Clone, Default)]
pub struct SearchLogsQuery {
    /// Free-text / semantic query.
    pub query: Option<String>,
    /// Inclusive start unix secs.
    pub time_from: Option<i64>,
    /// Exclusive end unix secs.
    pub time_to: Option<i64>,
    /// Level filter (exact normalized).
    pub level: Option<String>,
    /// Service filter.
    pub service: Option<String>,
    /// Trace id filter.
    pub trace_id: Option<String>,
    /// Prefer semantic ranking when embed present.
    pub semantic: bool,
    /// Max results.
    pub k: usize,
    /// Optional bounded candidate pool used before reranking. When absent,
    /// the final result budget is also the candidate budget. The host clamps
    /// this to the final budget within 1..=100 so model-originated requests cannot
    /// create unbounded retrieval work.
    pub candidate_k: Option<usize>,
}

/// Maximum number of template candidates that may enter reranking.
pub const MAX_SEARCH_CANDIDATE_K: usize = 100;

/// One search hit with citeable template id.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchHit {
    /// Template id.
    pub template_id: u64,
    /// Template pattern.
    pub pattern: String,
    /// Hybrid score.
    pub score: f32,
    /// Semantic component.
    pub semantic_score: f32,
    /// Keyword/FTS component.
    pub keyword_score: f32,
    /// Match count for template.
    pub count: u64,
    /// Severity.
    pub severity: u8,
    /// Example redacted messages.
    pub exemplars: Vec<String>,
    /// Trusted identities for the exact exemplar rows. Never inferred from
    /// query text, rendered output, or message payload.
    #[serde(default)]
    pub evidence: Vec<SearchEvidenceIdentity>,
    /// Relevance score from the optional reranker, when that stage completed
    /// with a valid score for this hit. This is query relevance only, never a
    /// causal or confidence score.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub rerank_score: Option<f32>,
}

/// Structured identity for one actual event row returned by log search.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct SearchEvidenceIdentity {
    /// Stable corpus event sequence.
    pub seq: u64,
    /// Source provenance stored separately from the event payload.
    pub source: String,
    /// Optional bounded model-visible source reference.
    ///
    /// Deterministic broad triage uses this only when an exact source identity
    /// is too large for its bounded brief. Validation maps the reference back
    /// to `source`; ordinary search identities leave it unset.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub citation_source: Option<String>,
    /// Trusted template identifier assigned during ingest.
    pub template_id: u64,
}

#[derive(Debug)]
struct SearchExemplar {
    text: String,
    identity: SearchEvidenceIdentity,
}

fn search_exemplar(event: &LogEvent, query: Option<&str>) -> SearchExemplar {
    SearchExemplar {
        text: format_event_exemplar(event, query),
        identity: SearchEvidenceIdentity {
            seq: event.seq,
            source: event.source.clone(),
            citation_source: None,
            template_id: event.template_id,
        },
    }
}

/// Hybrid search: structured filter first, then semantic ∪ FTS over templates.
pub fn search_logs(
    corpus: &LogCorpus,
    q: &SearchLogsQuery,
    embed: Option<&dyn EmbedBackend>,
) -> CoreResult<Vec<SearchHit>> {
    search_logs_with_excluded_templates(corpus, q, embed, &[])
}

/// Hybrid search after applying an exact-template suppression lens.
pub fn search_logs_with_excluded_templates(
    corpus: &LogCorpus,
    q: &SearchLogsQuery,
    embed: Option<&dyn EmbedBackend>,
    excluded_template_ids: &[u64],
) -> CoreResult<Vec<SearchHit>> {
    search_logs_with_excluded_templates_and_rerank(
        corpus,
        q,
        embed,
        excluded_template_ids,
        None,
        RERANK_DEFAULT_TIMEOUT_MS,
    )
}

/// Hybrid log search with an optional bounded reranking stage.
///
/// Reranking only reorders the already-selected template hits. It never
/// removes candidates, changes their trusted evidence identities, or turns a
/// failed/invalid provider response into a success. A missing or invalid
/// score vector leaves the exact pre-rerank order intact.
pub fn search_logs_with_excluded_templates_and_rerank(
    corpus: &LogCorpus,
    q: &SearchLogsQuery,
    embed: Option<&dyn EmbedBackend>,
    excluded_template_ids: &[u64],
    rerank: Option<&dyn RerankBackend>,
    rerank_timeout_ms: u64,
) -> CoreResult<Vec<SearchHit>> {
    search_logs_with_excluded_templates_and_timeouts(
        corpus,
        q,
        embed,
        excluded_template_ids,
        rerank,
        5_000,
        rerank_timeout_ms,
    )
}

/// Hybrid log search with caller-owned embedding and reranking transport
/// ceilings. The legacy entry point retains its standalone 5-second embedding
/// default; turn-owned hosts pass their effective whole-turn budget here.
///
/// Fenced by the corpus lifecycle (#753): a handle invalidated by a discard
/// fails before the search, and hits computed while a discard began are
/// rejected instead of being returned as evidence.
pub fn search_logs_with_excluded_templates_and_timeouts(
    corpus: &LogCorpus,
    q: &SearchLogsQuery,
    embed: Option<&dyn EmbedBackend>,
    excluded_template_ids: &[u64],
    rerank: Option<&dyn RerankBackend>,
    embed_timeout_ms: u64,
    rerank_timeout_ms: u64,
) -> CoreResult<Vec<SearchHit>> {
    corpus.ensure_live()?;
    let hits = search_logs_live_handle(
        corpus,
        q,
        embed,
        excluded_template_ids,
        rerank,
        embed_timeout_ms,
        rerank_timeout_ms,
    )?;
    corpus.ensure_live()?;
    Ok(hits)
}

fn search_logs_live_handle(
    corpus: &LogCorpus,
    q: &SearchLogsQuery,
    embed: Option<&dyn EmbedBackend>,
    excluded_template_ids: &[u64],
    rerank: Option<&dyn RerankBackend>,
    embed_timeout_ms: u64,
    rerank_timeout_ms: u64,
) -> CoreResult<Vec<SearchHit>> {
    let excluded = normalize_excluded_template_ids(excluded_template_ids)?;
    // A configured model does not make a keyword-only corpus semantic. Require
    // an explicit semantic request, one measured non-zero dimension count, an
    // exact stored/query model binding, AND a bound typed embedding space
    // (legacy corpora and any drifting identity field fail closed). Query-vector
    // dimensions are checked again below before cosine search.
    let embedding_status = corpus.embedding_status();
    let embed = embed.filter(|backend| {
        q.semantic
            && embedding_status.embedded_templates > 0
            && embedding_status.embedded_dims.is_some_and(|dims| dims > 0)
            && embedding_status.model_id.as_deref() == Some(backend.identity().as_str())
            && crate::embedding_space::evaluate_space_binding(
                embedding_status.space.as_ref(),
                &backend.space(),
            )
            .is_bound()
    });
    let k = q.k.clamp(1, MAX_SEARCH_CANDIDATE_K);
    let candidate_k = q.candidate_k.unwrap_or(k).clamp(k, MAX_SEARCH_CANDIDATE_K);
    // Structured filter → allowed template ids + exemplar messages
    let mut allowed: HashSet<u64> = HashSet::new();
    let mut representative_exemplars: std::collections::HashMap<u64, Vec<SearchExemplar>> =
        std::collections::HashMap::new();
    let mut matching_exemplars: std::collections::HashMap<u64, Vec<RankedExemplar>> =
        std::collections::HashMap::new();
    let mut fts_scores: std::collections::HashMap<u64, f32> = std::collections::HashMap::new();
    let query_l = q.query.as_deref().unwrap_or("").to_lowercase();
    let tokens: Vec<&str> = query_l
        .split(|c: char| !c.is_alphanumeric())
        .filter(|t| t.len() > 2)
        .collect();

    let persisted_events = corpus.load_all_events()?;
    {
        for e in &persisted_events {
            if excluded.contains(&e.template_id) {
                continue;
            }
            if let Some(from) = q.time_from {
                if e.ts < from {
                    continue;
                }
            }
            if let Some(to) = q.time_to {
                if e.ts >= to {
                    continue;
                }
            }
            if let Some(ref lvl) = q.level {
                if !e.level.eq_ignore_ascii_case(lvl) {
                    continue;
                }
            }
            if let Some(ref svc) = q.service {
                if e.service.as_deref() != Some(svc.as_str()) {
                    continue;
                }
            }
            if let Some(ref tid) = q.trace_id {
                if e.trace_id.as_deref() != Some(tid.as_str()) {
                    continue;
                }
            }
            allowed.insert(e.template_id);
            let representatives = representative_exemplars.entry(e.template_id).or_default();
            if representatives.len() < MAX_EXEMPLARS_PER_TEMPLATE {
                representatives.push(search_exemplar(e, q.query.as_deref()));
            }
            // FTS-ish keyword score on message
            if !tokens.is_empty() {
                let msg_l = e.message.to_lowercase();
                let mut hit = 0usize;
                for t in &tokens {
                    if msg_l.contains(t) {
                        hit += 1;
                    }
                }
                if hit > 0 {
                    let s = hit as f32 / tokens.len() as f32;
                    let e_s = fts_scores.entry(e.template_id).or_insert(0.0);
                    *e_s = (*e_s).max(s);
                    let exact_phrase = !query_l.is_empty() && msg_l.contains(&query_l);
                    let ranked = RankedExemplar {
                        exact_phrase,
                        keyword_score: s,
                        text: format_event_exemplar(e, q.query.as_deref()),
                        identity: SearchEvidenceIdentity {
                            seq: e.seq,
                            source: e.source.clone(),
                            citation_source: None,
                            template_id: e.template_id,
                        },
                    };
                    let matches = matching_exemplars.entry(e.template_id).or_default();
                    if matches.len() < MAX_EXEMPLARS_PER_TEMPLATE {
                        matches.push(ranked);
                    } else if let Some((worst_index, _)) =
                        matches.iter().enumerate().min_by(|(_, left), (_, right)| {
                            left.exact_phrase.cmp(&right.exact_phrase).then_with(|| {
                                left.keyword_score
                                    .partial_cmp(&right.keyword_score)
                                    .unwrap_or(std::cmp::Ordering::Equal)
                            })
                        })
                    {
                        if exemplar_rank_is_better(&ranked, &matches[worst_index]) {
                            matches[worst_index] = ranked;
                        }
                    }
                }
            }
        }
    }

    // Also score templates by pattern FTS
    for row in corpus.list_templates() {
        if excluded.contains(&row.info.template_id) {
            continue;
        }
        if !allowed.is_empty() && !allowed.contains(&row.info.template_id) {
            // if structured filter empty of constraints, allow all via pattern
        }
        if tokens.is_empty() {
            continue;
        }
        let pat_l = row.info.pattern.to_lowercase();
        let mut hit = 0usize;
        for t in &tokens {
            if pat_l.contains(t) {
                hit += 1;
            }
        }
        if hit > 0 {
            let s = hit as f32 / tokens.len() as f32;
            let e_s = fts_scores.entry(row.info.template_id).or_insert(0.0);
            *e_s = (*e_s).max(s);
            allowed.insert(row.info.template_id);
        }
    }

    // When no structured constraints, allow all templates for semantic
    let no_struct = q.time_from.is_none()
        && q.time_to.is_none()
        && q.level.is_none()
        && q.service.is_none()
        && q.trace_id.is_none();
    if no_struct {
        for row in corpus.list_templates() {
            if !excluded.contains(&row.info.template_id) {
                allowed.insert(row.info.template_id);
            }
        }
    }

    let mut sem_scores: std::collections::HashMap<u64, f32> = std::collections::HashMap::new();
    if q.semantic {
        if let (Some(backend), Some(query)) = (embed, q.query.as_deref()) {
            if let Some(qvec) = embed_blocking(backend, query, embed_timeout_ms.max(1)) {
                if embedding_status.embedded_dims == u32::try_from(qvec.len()).ok() {
                    let ranked = corpus.search_templates(
                        &qvec,
                        candidate_k.saturating_mul(3).max(candidate_k),
                        Some(&allowed),
                    )?;
                    for (tid, s) in ranked {
                        sem_scores.insert(tid, s);
                    }
                }
            }
        }
    }

    // Union candidate ids
    let mut ids: HashSet<u64> = HashSet::new();
    ids.extend(fts_scores.keys().copied());
    ids.extend(sem_scores.keys().copied());
    if ids.is_empty() {
        ids = allowed;
    } else {
        ids.retain(|id| allowed.contains(id) || allowed.is_empty());
    }
    ids.retain(|id| !excluded.contains(id));

    let templates: std::collections::HashMap<_, _> = corpus
        .list_templates()
        .into_iter()
        .filter(|row| !excluded.contains(&row.info.template_id))
        .map(|r| (r.info.template_id, r))
        .collect();

    let mut hits = Vec::new();
    for tid in ids {
        let Some(row) = templates.get(&tid) else {
            continue;
        };
        let kw = fts_scores.get(&tid).copied().unwrap_or(0.0);
        let sem = sem_scores.get(&tid).copied().unwrap_or(0.0);
        let score = 0.45 * kw + 0.45 * sem + 0.10 * (row.info.severity as f32 / 5.0);
        let mut selected = matching_exemplars
            .remove(&tid)
            .map(|mut matches| {
                matches.sort_by(|left, right| {
                    right.exact_phrase.cmp(&left.exact_phrase).then_with(|| {
                        right
                            .keyword_score
                            .partial_cmp(&left.keyword_score)
                            .unwrap_or(std::cmp::Ordering::Equal)
                    })
                });
                matches
                    .into_iter()
                    .map(|exemplar| SearchExemplar {
                        text: exemplar.text,
                        identity: exemplar.identity,
                    })
                    .collect::<Vec<_>>()
            })
            .unwrap_or_default();
        if selected.is_empty() {
            selected = representative_exemplars.remove(&tid).unwrap_or_default();
        }
        let (exemplars, evidence): (Vec<_>, Vec<_>) = selected
            .into_iter()
            .map(|exemplar| (exemplar.text, exemplar.identity))
            .unzip();

        // A structured filter is authoritative over event membership. A
        // template admitted by pattern text alone must not survive when no
        // event in that template satisfied the filter: its corpus-wide count
        // would otherwise look like a grounded match while there is no
        // citeable identity to support it. Keep the search result fail-closed
        // at the retrieval boundary rather than making the agent discover the
        // contradiction later.
        if !no_struct && evidence.is_empty() {
            continue;
        }
        hits.push(SearchHit {
            template_id: tid,
            pattern: row.info.pattern.clone(),
            score,
            semantic_score: sem,
            keyword_score: kw,
            count: row.info.count,
            severity: row.info.severity,
            exemplars,
            evidence,
            rerank_score: None,
        });
    }
    hits.sort_by(|a, b| {
        b.score
            .partial_cmp(&a.score)
            .unwrap_or(std::cmp::Ordering::Equal)
            .then_with(|| a.template_id.cmp(&b.template_id))
    });
    hits.truncate(candidate_k);

    // Rerank only the bounded prefix, after deterministic keyword/semantic
    // retrieval has established the candidate set. The provider receives
    // capped, rendered template text; trusted evidence stays host-owned.
    if let (Some(backend), Some(query)) = (rerank, q.query.as_deref()) {
        let count = hits.len().min(RERANK_MAX_DOCUMENTS);
        if count > 0 && !query.trim().is_empty() {
            let documents = hits[..count]
                .iter()
                .map(|hit| {
                    let exemplar = hit.exemplars.first().map(String::as_str).unwrap_or("");
                    cap_rerank_document(&format!(
                        "template={} pattern={} exemplar={}",
                        hit.template_id, hit.pattern, exemplar
                    ))
                })
                .collect::<Vec<_>>();
            if let Some(scores) =
                rerank_blocking(backend, query, &documents, rerank_timeout_ms.max(1))
            {
                if validate_rerank_scores(&scores, count).is_ok() {
                    for (hit, score) in hits[..count].iter_mut().zip(scores) {
                        hit.rerank_score = Some(score);
                    }
                    hits[..count].sort_by(|left, right| {
                        right
                            .rerank_score
                            .unwrap_or(f32::NEG_INFINITY)
                            .total_cmp(&left.rerank_score.unwrap_or(f32::NEG_INFINITY))
                    });
                }
            }
        }
    }
    // The final answer budget applies after the wider candidate pool has had
    // a chance to be reranked. `sort_by` is stable, so equal rerank scores
    // retain the deterministic pre-rerank order.
    hits.truncate(k);
    Ok(hits)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::embed::ConceptEmbedBackend;
    use crate::log_analysis::drain::TemplateInfo;
    use crate::log_analysis::ingest::ingest_path;
    use crate::log_analysis::store::{template_content_hash, TemplateRow};
    use std::io::Write;

    struct RankedSemanticEmbed {
        calls: std::sync::atomic::AtomicU64,
    }

    impl RankedSemanticEmbed {
        fn new() -> Self {
            Self {
                calls: std::sync::atomic::AtomicU64::new(0),
            }
        }
    }

    #[async_trait::async_trait]
    impl EmbedBackend for RankedSemanticEmbed {
        async fn embed(&self, texts: &[String]) -> CoreResult<Vec<Vec<f32>>> {
            self.calls.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
            Ok(texts
                .iter()
                .map(|text| {
                    let text = text.to_ascii_lowercase();
                    if text.contains("semantic-query") || text.contains("decisive") {
                        vec![1.0, 0.0]
                    } else {
                        vec![0.0, 1.0]
                    }
                })
                .collect())
        }

        fn identity(&self) -> String {
            "ranked-semantic-embed (deterministic synthetic; tests only, not a capability)".into()
        }
    }

    #[test]
    fn semantic_false_never_calls_the_embedding_backend() {
        let dir = tempfile::tempdir().unwrap();
        let logs = dir.path().join("events.log");
        std::fs::write(&logs, "level=info msg=early routine noise\n").unwrap();
        let backend = RankedSemanticEmbed::new();
        let report = ingest_path(
            dir.path(),
            &logs,
            "semantic-off",
            Some(&backend),
            "legacy-label",
        )
        .unwrap();
        backend.calls.store(0, std::sync::atomic::Ordering::SeqCst);
        let corpus = LogCorpus::open(dir.path(), &report.corpus_id).unwrap();

        let hits = search_logs(
            &corpus,
            &SearchLogsQuery {
                query: Some("routine".into()),
                semantic: false,
                k: 5,
                ..Default::default()
            },
            Some(&backend),
        )
        .unwrap();

        assert!(!hits.is_empty());
        assert_eq!(
            backend.calls.load(std::sync::atomic::Ordering::SeqCst),
            0,
            "a query string alone must not activate semantic egress/work"
        );
    }

    #[test]
    fn search_logs_respects_k_and_does_not_scale_with_unrelated_corpus_size() {
        // Production search must not load/scan every event for an auxiliary dump.
        // Detail/identity volume is bounded by k (and exemplars), not total corpus size.
        let dir = tempfile::tempdir().unwrap();
        let logs = dir.path().join("logs");
        std::fs::create_dir_all(&logs).unwrap();
        let mut f = std::fs::File::create(logs.join("app.log")).unwrap();
        // Unrelated noise: large corpus of non-matching lines.
        for i in 0..5_000 {
            writeln!(
                f,
                r#"{{"level":"info","message":"heartbeat ok pulse-{i}"}}"#
            )
            .unwrap();
        }
        // Few matching targets.
        for i in 0..20 {
            writeln!(
                f,
                r#"{{"level":"error","message":"connection refused upstream-{i}"}}"#
            )
            .unwrap();
        }
        let report = ingest_path(dir.path(), &logs, "k-bound", None, "none").unwrap();
        let corpus = LogCorpus::open(dir.path(), &report.corpus_id).unwrap();
        let hits = search_logs(
            &corpus,
            &SearchLogsQuery {
                query: Some("connection refused".into()),
                semantic: false,
                k: 3,
                ..Default::default()
            },
            None,
        )
        .unwrap();
        assert!(hits.len() <= 3, "k must cap hits, got {}", hits.len());
        let identity_count: usize = hits.iter().map(|h| h.evidence.len()).sum();
        // Exemplars per template are small (≤3); must not approach the 5k noise events.
        assert!(
            identity_count <= 3 * MAX_EXEMPLARS_PER_TEMPLATE,
            "identities must stay within exemplar bounds, got {identity_count}"
        );
        // Detail-like join of exemplars stays tiny vs corpus size.
        let detail_chars: usize = hits
            .iter()
            .flat_map(|h| h.exemplars.iter())
            .map(|e| e.chars().count())
            .sum();
        assert!(
            detail_chars < 20_000,
            "bounded search detail must not scale with noise corpus, detail_chars={detail_chars}"
        );
        assert!(
            !hits
                .iter()
                .any(|h| h.pattern.to_lowercase().contains("heartbeat")),
            "unrelated corpus templates must not enter matching hits"
        );
    }

    /// The exact boundary behind a "1 result, zero citeable evidence" search.
    ///
    /// The structured filter above (time/level/service/trace) is applied to
    /// **events**; the template-pattern keyword loop then admits a template on
    /// pattern text alone. A template whose pattern matches the query is
    /// therefore returned as a hit even when *every one of its events* was
    /// excluded by the structured filter — with `count` carrying the
    /// corpus-wide occurrence total, and `evidence` empty because no event
    /// survived to supply an identity.
    ///
    /// This is the host-side condition that a grounded turn cannot recover
    /// from: `result_count > 0` while `evidence.is_empty()`. The agent loop's
    /// evidence gate (`agent.rs`, `log_result_count > 0 && !log_evidence
    /// .is_empty()`) correctly refuses it, so this test pins the shape rather
    /// than blessing it — the hit must never be allowed to carry a fabricated
    /// identity to satisfy the gate.
    #[test]
    fn a_pattern_matched_template_can_outlive_its_time_filtered_events_with_no_evidence() {
        let dir = tempfile::tempdir().unwrap();
        let logs = dir.path().join("logs");
        std::fs::create_dir_all(&logs).unwrap();
        let mut f = std::fs::File::create(logs.join("svc.log")).unwrap();
        for i in 0..4 {
            // Wall-clock timestamps far outside the window queried below.
            writeln!(
                f,
                r#"{{"timestamp":"2027-01-15T08:0{i}:00Z","level":"error","message":"payment reconciliation stalled for shard {i}"}}"#
            )
            .unwrap();
        }
        drop(f);
        let report = ingest_path(dir.path(), &logs, "s", None, "c").unwrap();
        let corpus = LogCorpus::open(dir.path(), &report.corpus_id).unwrap();

        let unfiltered = search_logs(
            &corpus,
            &SearchLogsQuery {
                query: Some("payment reconciliation stalled".into()),
                semantic: false,
                k: 8,
                ..Default::default()
            },
            None,
        )
        .unwrap();
        let grounded = unfiltered
            .first()
            .expect("unfiltered search must return the matching template");
        assert!(
            !grounded.evidence.is_empty(),
            "without a structured filter the same query must carry citeable identities"
        );

        // Same query, but a structured time window that excludes every event.
        // 0..604_800 is the epoch-relative week a model can synthesize when it
        // fills in every optional parameter instead of omitting them.
        let filtered = search_logs(
            &corpus,
            &SearchLogsQuery {
                query: Some("payment reconciliation stalled".into()),
                semantic: false,
                k: 8,
                time_from: Some(0),
                time_to: Some(604_800),
                ..Default::default()
            },
            None,
        )
        .unwrap();

        assert!(
            filtered.is_empty(),
            "a pattern-only template with no event surviving the structured \
             filter must be excluded at the retrieval boundary: {filtered:?}"
        );
    }

    #[test]
    fn search_logs_module_has_no_dense_identity_dump_api() {
        // Guard against reintroducing production full-corpus auxiliary dumps.
        // Strip this test body so self-referential strings do not false-positive.
        let src = include_str!("search.rs");
        let prod = src
            .split("mod tests {")
            .next()
            .expect("production half of search.rs");
        assert!(
            !prod.contains("fn dense_identity"),
            "no dense_identity* production API"
        );
        assert!(
            !prod.contains("DENSE_IDENTITY_BUDGET"),
            "no dense identity budget constant"
        );
        assert!(
            !prod.contains("identity_rows:"),
            "search must not append synthetic identity_rows dumps"
        );
        // tool_host must not call a dense dump helper either
        let host = include_str!("../tool_host.rs");
        assert!(
            !host.contains("dense_identity") && !host.contains("identity_rows:"),
            "ToolHost search_logs must not append dense identity dumps"
        );
    }

    #[test]
    fn paraphrase_search_logs_semantic() {
        let dir = tempfile::tempdir().unwrap();
        let logs = dir.path().join("logs");
        std::fs::create_dir_all(&logs).unwrap();
        let mut f = std::fs::File::create(logs.join("e.log")).unwrap();
        for i in 0..100 {
            writeln!(
                f,
                r#"{{"level":"error","message":"connection refused to upstream host-{i}"}}"#
            )
            .unwrap();
            writeln!(
                f,
                r#"{{"level":"info","message":"user login succeeded session {i}"}}"#
            )
            .unwrap();
        }
        let backend = ConceptEmbedBackend::new(64);
        let report = ingest_path(dir.path(), &logs, "s", Some(&backend), "c").unwrap();
        let corpus = LogCorpus::open(dir.path(), &report.corpus_id).unwrap();
        let hits = search_logs(
            &corpus,
            &SearchLogsQuery {
                query: Some("upstream unavailable socket closed".into()),
                semantic: true,
                k: 5,
                ..Default::default()
            },
            Some(&backend),
        )
        .unwrap();
        assert!(!hits.is_empty(), "paraphrase search returned no hits");
        // Must surface the connection-refused template (not merely any score>0).
        let refused = hits.iter().find(|h| {
            let p = h.pattern.to_lowercase();
            (p.contains("connection") && p.contains("refused"))
                || p.contains("econnrefused")
                || p.contains("upstream unavailable")
        });
        let hit = refused.unwrap_or_else(|| {
            panic!(
                "paraphrase must surface connection-refused template; hits={:?}",
                hits.iter()
                    .map(|h| (&h.pattern, h.semantic_score, h.score))
                    .collect::<Vec<_>>()
            )
        });
        assert!(
            hit.semantic_score > 0.0,
            "connection-refused hit must have semantic_score>0: {hit:?}"
        );
        // Login decoy must not outrank the refused cluster on semantic.
        if let Some(login) = hits
            .iter()
            .find(|h| h.pattern.to_lowercase().contains("login"))
        {
            assert!(
                hit.semantic_score >= login.semantic_score,
                "refused sem={} should beat login sem={}; hits={:?}",
                hit.semantic_score,
                login.semantic_score,
                hits.iter()
                    .map(|h| (&h.pattern, h.semantic_score))
                    .collect::<Vec<_>>()
            );
        }
        // Top hybrid hit should also be the refused template (semantic weight high).
        assert!(
            hits[0].template_id == hit.template_id
                || hits[0].pattern.to_lowercase().contains("refused")
                || hits[0].pattern.to_lowercase().contains("connection"),
            "top hit should be connection-refused cluster: {:?}",
            hits[0]
        );
    }

    #[test]
    fn configured_backend_does_not_claim_semantic_scores_for_keyword_only_corpus() {
        let dir = tempfile::tempdir().unwrap();
        let log = dir.path().join("app.log");
        std::fs::write(&log, "level=error message=connection refused\n").unwrap();
        let report = ingest_path(dir.path(), &log, "keyword", None, "none").unwrap();
        let corpus = LogCorpus::open(dir.path(), &report.corpus_id).unwrap();
        let backend = ConceptEmbedBackend::new(64);
        let hits = search_logs(
            &corpus,
            &SearchLogsQuery {
                query: Some("connection".into()),
                semantic: true,
                k: 5,
                ..Default::default()
            },
            Some(&backend),
        )
        .unwrap();
        assert!(!hits.is_empty());
        assert!(hits.iter().all(|hit| hit.semantic_score == 0.0));
        assert_eq!(
            corpus.embedding_status().state,
            super::super::store::EmbeddingState::KeywordOnly
        );
    }

    struct PreferRerank;

    #[async_trait::async_trait]
    impl RerankBackend for PreferRerank {
        async fn rerank(&self, _query: &str, documents: &[String]) -> CoreResult<Vec<f32>> {
            Ok(documents
                .iter()
                .map(|document| {
                    if document.contains("preferred") {
                        1.0
                    } else {
                        0.0
                    }
                })
                .collect())
        }

        fn identity(&self) -> String {
            "synthetic-prefer-rerank (tests only)".into()
        }
    }

    struct InvalidRerank;

    #[async_trait::async_trait]
    impl RerankBackend for InvalidRerank {
        async fn rerank(&self, _query: &str, _documents: &[String]) -> CoreResult<Vec<f32>> {
            Ok(vec![f32::NAN])
        }

        fn identity(&self) -> String {
            "synthetic-invalid-rerank (tests only)".into()
        }
    }

    struct EqualRerank;

    #[async_trait::async_trait]
    impl RerankBackend for EqualRerank {
        async fn rerank(&self, _query: &str, documents: &[String]) -> CoreResult<Vec<f32>> {
            Ok(vec![1.0; documents.len()])
        }

        fn identity(&self) -> String {
            "synthetic-equal-rerank (tests only)".into()
        }
    }

    #[test]
    fn wider_candidate_pool_allows_reranker_to_promote_k_plus_one() {
        let dir = tempfile::tempdir().unwrap();
        let log = dir.path().join("wider-pool.log");
        std::fs::write(
            &log,
            "level=error message=secondary marker\nlevel=error message=preferred marker\n",
        )
        .unwrap();
        let report = ingest_path(dir.path(), &log, "wider-pool", None, "none").unwrap();
        let corpus = LogCorpus::open(dir.path(), &report.corpus_id).unwrap();
        let query = SearchLogsQuery {
            query: Some("marker".into()),
            semantic: false,
            k: 1,
            candidate_k: Some(2),
            ..Default::default()
        };
        let hits = search_logs_with_excluded_templates_and_rerank(
            &corpus,
            &query,
            None,
            &[],
            Some(&PreferRerank),
            1_000,
        )
        .unwrap();
        assert_eq!(hits.len(), 1);
        assert!(hits[0].pattern.contains("preferred"), "{hits:?}");
    }

    #[test]
    fn equal_rerank_scores_preserve_pre_rerank_order() {
        let dir = tempfile::tempdir().unwrap();
        let log = dir.path().join("equal-rerank.log");
        std::fs::write(
            &log,
            "level=error message=alpha marker\nlevel=error message=beta marker\n",
        )
        .unwrap();
        let report = ingest_path(dir.path(), &log, "equal-rerank", None, "none").unwrap();
        let corpus = LogCorpus::open(dir.path(), &report.corpus_id).unwrap();
        let query = SearchLogsQuery {
            query: Some("marker".into()),
            semantic: false,
            k: 2,
            candidate_k: Some(2),
            ..Default::default()
        };
        let baseline = search_logs(&corpus, &query, None).unwrap();
        let reranked = search_logs_with_excluded_templates_and_rerank(
            &corpus,
            &query,
            None,
            &[],
            Some(&EqualRerank),
            1_000,
        )
        .unwrap();
        assert_eq!(
            reranked
                .iter()
                .map(|hit| hit.template_id)
                .collect::<Vec<_>>(),
            baseline
                .iter()
                .map(|hit| hit.template_id)
                .collect::<Vec<_>>()
        );
    }

    #[test]
    fn rerank_reorders_existing_hits_without_changing_evidence_or_count() {
        let dir = tempfile::tempdir().unwrap();
        let log = dir.path().join("rerank.log");
        std::fs::write(
            &log,
            "level=error message=secondary marker\nlevel=error message=preferred marker\n",
        )
        .unwrap();
        let report = ingest_path(dir.path(), &log, "rerank", None, "none").unwrap();
        let corpus = LogCorpus::open(dir.path(), &report.corpus_id).unwrap();
        let query = SearchLogsQuery {
            query: Some("marker".into()),
            semantic: false,
            k: 10,
            ..Default::default()
        };
        let baseline = search_logs(&corpus, &query, None).unwrap();
        let reranked = search_logs_with_excluded_templates_and_rerank(
            &corpus,
            &query,
            None,
            &[],
            Some(&PreferRerank),
            1_000,
        )
        .unwrap();

        assert_eq!(reranked.len(), baseline.len());
        assert!(!reranked.is_empty());
        assert!(reranked.iter().all(|hit| hit.rerank_score.is_some()));
        assert!(reranked[0].pattern.contains("preferred"));

        let mut baseline_evidence = baseline
            .iter()
            .map(|hit| (hit.template_id, hit.evidence.clone()))
            .collect::<Vec<_>>();
        let mut reranked_evidence = reranked
            .iter()
            .map(|hit| (hit.template_id, hit.evidence.clone()))
            .collect::<Vec<_>>();
        baseline_evidence.sort_by_key(|(id, _)| *id);
        reranked_evidence.sort_by_key(|(id, _)| *id);
        assert_eq!(reranked_evidence, baseline_evidence);
    }

    #[test]
    fn invalid_rerank_keeps_the_deterministic_pre_rerank_order() {
        let dir = tempfile::tempdir().unwrap();
        let log = dir.path().join("invalid-rerank.log");
        std::fs::write(
            &log,
            "level=error message=alpha marker\nlevel=error message=beta marker\n",
        )
        .unwrap();
        let report = ingest_path(dir.path(), &log, "invalid-rerank", None, "none").unwrap();
        let corpus = LogCorpus::open(dir.path(), &report.corpus_id).unwrap();
        let query = SearchLogsQuery {
            query: Some("marker".into()),
            semantic: false,
            k: 10,
            ..Default::default()
        };
        let baseline = search_logs(&corpus, &query, None).unwrap();
        let degraded = search_logs_with_excluded_templates_and_rerank(
            &corpus,
            &query,
            None,
            &[],
            Some(&InvalidRerank),
            1_000,
        )
        .unwrap();
        assert_eq!(
            degraded
                .iter()
                .map(|hit| hit.template_id)
                .collect::<Vec<_>>(),
            baseline
                .iter()
                .map(|hit| hit.template_id)
                .collect::<Vec<_>>()
        );
        assert!(degraded.iter().all(|hit| hit.rerank_score.is_none()));
    }

    #[test]
    fn rare_keyword_uses_the_matching_event_identity_not_an_early_template_exemplar() {
        let dir = tempfile::tempdir().unwrap();
        let corpus = LogCorpus::create(dir.path(), "deep fixture").unwrap();
        let template_id = 7;
        corpus
            .upsert_templates([TemplateRow {
                info: TemplateInfo {
                    template_id,
                    pattern: "event_id=<*> LONG_JSON_SENTINEL payload=<*>".into(),
                    token_count: 3,
                    count: 4,
                    first_seen: 1_735_900_000,
                    last_seen: 1_735_936_041,
                    severity: 2,
                    example: "event_id=behavior-100 LONG_JSON_SENTINEL payload=early".into(),
                },
                content_hash: template_content_hash("event_id=<*> LONG_JSON_SENTINEL payload=<*>"),
                vector: None,
            }])
            .unwrap();
        let events = [
            (
                1,
                1_735_900_000,
                "behavior-100",
                "api/early.log",
                "ordinary",
            ),
            (
                2,
                1_735_900_010,
                "behavior-200",
                "api/early.log",
                "ordinary",
            ),
            (
                3,
                1_735_900_020,
                "behavior-300",
                "api/early.log",
                "ordinary",
            ),
            (
                71_366,
                1_735_936_041,
                "behavior-80000",
                "edge/access.jsonl",
                "FIND_RARE_DEEP",
            ),
        ]
        .map(|(seq, ts, event_id, source, marker)| LogEvent {
            severity: Default::default(),
            seq,
            ts,
            timestamp_provenance: TimestampProvenance::ExplicitWallClock,
            active_timestamp_basis: ActiveTimestampBasis::ExplicitWall,
            unresolved_local_timestamp: None,
            level: "info".into(),
            service: Some("checkout-api".into()),
            host: None,
            template_id,
            params: vec![],
            trace_id: None,
            message: format!(
                "event_id={event_id} LONG_JSON_SENTINEL payload={} marker={marker}",
                "x".repeat(600)
            ),
            source: source.into(),
        });
        corpus.push_events(&events).unwrap();

        let hits = search_logs(
            &corpus,
            &SearchLogsQuery {
                query: Some("FIND_RARE_DEEP".into()),
                semantic: false,
                k: 8,
                ..Default::default()
            },
            None,
        )
        .unwrap();

        assert_eq!(hits.len(), 1);
        let evidence = hits[0].exemplars.join("\n");
        assert!(evidence.contains("seq=71366"), "{evidence}");
        assert!(evidence.contains("source=edge/access.jsonl"), "{evidence}");
        assert!(
            evidence.contains("timestamp=2025-01-03T20:27:21Z"),
            "{evidence}"
        );
        assert!(evidence.contains("event_id=behavior-80000"), "{evidence}");
        assert!(evidence.contains("FIND_RARE_DEEP"), "{evidence}");
        assert!(!evidence.contains("behavior-100"), "{evidence}");
    }

    fn suppression_search_fixture() -> (tempfile::TempDir, LogCorpus) {
        let dir = tempfile::tempdir().unwrap();
        let corpus = LogCorpus::create(dir.path(), "suppression search").unwrap();
        corpus
            .upsert_templates([
                TemplateRow {
                    info: TemplateInfo {
                        template_id: 7,
                        pattern: "routine health check".into(),
                        token_count: 3,
                        count: 2,
                        first_seen: 100,
                        last_seen: 101,
                        severity: 1,
                        example: "routine health check".into(),
                    },
                    content_hash: template_content_hash("routine health check"),
                    vector: None,
                },
                TemplateRow {
                    info: TemplateInfo {
                        template_id: 8,
                        pattern: "database connection failed".into(),
                        token_count: 3,
                        count: 1,
                        first_seen: 102,
                        last_seen: 102,
                        severity: 4,
                        example: "database connection failed".into(),
                    },
                    content_hash: template_content_hash("database connection failed"),
                    vector: None,
                },
            ])
            .unwrap();
        corpus
            .push_events(&[
                LogEvent {
                    severity: Default::default(),
                    seq: 1,
                    ts: 100,
                    timestamp_provenance: TimestampProvenance::OrderOnly,
                    active_timestamp_basis: ActiveTimestampBasis::OrderOnly,
                    unresolved_local_timestamp: None,
                    level: "info".into(),
                    service: Some("api".into()),
                    host: None,
                    template_id: 7,
                    params: vec![],
                    trace_id: None,
                    message: "routine health check".into(),
                    source: "api.log".into(),
                },
                LogEvent {
                    severity: Default::default(),
                    seq: 2,
                    ts: 101,
                    timestamp_provenance: TimestampProvenance::OrderOnly,
                    active_timestamp_basis: ActiveTimestampBasis::OrderOnly,
                    unresolved_local_timestamp: None,
                    level: "info".into(),
                    service: Some("api".into()),
                    host: None,
                    template_id: 7,
                    params: vec![],
                    trace_id: None,
                    message: "routine health check".into(),
                    source: "api.log".into(),
                },
                LogEvent {
                    severity: Default::default(),
                    seq: 3,
                    ts: 102,
                    timestamp_provenance: TimestampProvenance::OrderOnly,
                    active_timestamp_basis: ActiveTimestampBasis::OrderOnly,
                    unresolved_local_timestamp: None,
                    level: "error".into(),
                    service: Some("db".into()),
                    host: None,
                    template_id: 8,
                    params: vec![],
                    trace_id: None,
                    message: "database connection failed".into(),
                    source: "db.log".into(),
                },
            ])
            .unwrap();
        (dir, corpus)
    }

    #[test]
    fn exact_template_exclusions_remove_search_candidates_and_evidence() {
        let (_dir, corpus) = suppression_search_fixture();
        let baseline = search_logs(
            &corpus,
            &SearchLogsQuery {
                k: 10,
                ..Default::default()
            },
            None,
        )
        .unwrap();
        assert_eq!(
            baseline
                .iter()
                .map(|hit| hit.template_id)
                .collect::<BTreeSet<_>>(),
            BTreeSet::from([7, 8])
        );

        let query = SearchLogsQuery {
            k: 10,
            ..Default::default()
        };
        let hidden_once = search_logs_with_excluded_templates(&corpus, &query, None, &[7]).unwrap();
        let hidden_with_duplicates =
            search_logs_with_excluded_templates(&corpus, &query, None, &[7, 7]).unwrap();

        assert_eq!(
            hidden_once
                .iter()
                .map(|hit| hit.template_id)
                .collect::<Vec<_>>(),
            vec![8]
        );
        assert_eq!(
            hidden_with_duplicates
                .iter()
                .map(|hit| hit.template_id)
                .collect::<Vec<_>>(),
            vec![8]
        );
        assert!(hidden_once
            .iter()
            .flat_map(|hit| &hit.evidence)
            .all(|identity| identity.template_id != 7));
    }

    #[test]
    fn empty_search_exclusions_preserve_default_behavior() {
        let (_dir, corpus) = suppression_search_fixture();
        let default_query = SearchLogsQuery {
            query: Some("database".into()),
            k: 10,
            ..Default::default()
        };
        let default_hits = search_logs(&corpus, &default_query, None).unwrap();
        let explicit_hits =
            search_logs_with_excluded_templates(&corpus, &default_query, None, &[]).unwrap();
        assert_eq!(
            serde_json::to_value(default_hits).unwrap(),
            serde_json::to_value(explicit_hits).unwrap()
        );
    }

    #[test]
    fn search_rejects_over_bound_exclusion_input() {
        let (_dir, corpus) = suppression_search_fixture();
        let error = search_logs_with_excluded_templates(
            &corpus,
            &SearchLogsQuery {
                k: 10,
                ..Default::default()
            },
            None,
            &(0..=MAX_ANALYSIS_EXCLUDED_TEMPLATE_IDS as u64).collect::<Vec<_>>(),
        )
        .unwrap_err();

        assert!(error.to_string().contains("exceeds maximum 256"), "{error}");
    }

    #[test]
    fn search_rejects_template_ids_outside_signed_storage_range() {
        let (_dir, corpus) = suppression_search_fixture();
        let error = search_logs_with_excluded_templates(
            &corpus,
            &SearchLogsQuery {
                k: 10,
                ..Default::default()
            },
            None,
            &[u64::MAX],
        )
        .unwrap_err();

        assert!(
            error.to_string().contains("exceeds signed storage range"),
            "{error}"
        );
    }

    #[test]
    fn search_on_a_discarded_handle_fails_closed_instead_of_returning_evidence() {
        let (dir, corpus) = suppression_search_fixture();
        let query = SearchLogsQuery {
            query: Some("database".into()),
            k: 10,
            ..Default::default()
        };
        // Positive control: the live handle returns hits.
        assert!(!search_logs(&corpus, &query, None).unwrap().is_empty());

        LogCorpus::discard(dir.path(), corpus.id()).unwrap();
        let error = search_logs(&corpus, &query, None).unwrap_err();
        assert!(
            crate::log_analysis::corpus_lifecycle::is_corpus_discarded_error(&error),
            "{error}"
        );
    }
}
