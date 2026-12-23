//! Schema-gated severity mappings. Numeric direction is never inferred from a
//! generic `level` field. Scale references: OTel logs data model, MongoDB log
//! message schema, Pino default levels, and Microsoft's Winmeta event levels.

use super::severity::{declared, missing, text_level};
use super::LogSeverityEvidence;
use serde_json::{Map, Value};

type Evidence = (String, LogSeverityEvidence);

fn band(number: u8) -> &'static str {
    match number {
        1..=4 => "trace",
        5..=8 => "debug",
        9..=12 => "info",
        13..=16 => "warn",
        17..=20 => "error",
        21..=24 => "fatal",
        _ => "unknown",
    }
}

fn text(value: &Value) -> Evidence {
    let Some(s) = value.as_str() else {
        return declared(value, "unknown", None, "ambiguous");
    };
    text_level(s)
}

// Keep the schema-primary scalar (OTel number, or the first alias in key
// priority order), never a guessed band. A second number cannot fit in the
// text slot; do not stringify it or lose the primary's type to make it fit.
fn conflict(primary: &Value, other: &Value) -> Evidence {
    let evidence = LogSeverityEvidence {
        severity_text: other
            .as_str()
            .or_else(|| primary.as_str())
            .map(str::to_owned),
        source_severity: Some(primary.clone()),
        provenance: "source_conflict".into(),
        ..Default::default()
    };
    if evidence.is_valid() {
        ("unknown".into(), evidence)
    } else {
        missing("invalid")
    }
}

fn same_band(left: Option<u8>, right: Option<u8>) -> bool {
    left.zip(right).is_some_and(|(a, b)| band(a) == band(b))
}

fn text_number(value: &Value) -> Option<u8> {
    value
        .as_str()
        .and_then(|label| text_level(label).1.severity_number)
}

fn otel_number(value: &Value) -> Option<u8> {
    value.as_u64().filter(|n| *n <= 24).map(|n| n as u8)
}

// Raw equality still permits a direct declaration. Distinct aliases that
// agree in band stay unclassified, unless another declaration disagrees.
struct Aliases<'a> {
    fields: &'a Map<String, Value>,
    has_distinct_aliases: bool,
}

impl<'a> Aliases<'a> {
    fn read(
        &mut self,
        keys: &[&str],
        number: impl Fn(&Value) -> Option<u8>,
    ) -> Result<Option<&'a Value>, (&'a Value, &'a Value)> {
        let mut values = keys.iter().filter_map(|key| self.fields.get(*key));
        let Some(mut primary) = values.next() else {
            return Ok(None);
        };
        for other in values {
            if other == primary {
                continue;
            }
            self.has_distinct_aliases = true;
            // A null, boolean or container cannot disagree with the primary.
            // Stay unclassified, but keep looking for a later declaration.
            if !other.is_string() && !other.is_number() {
                continue;
            }
            match (number(primary), number(other)) {
                // Only OTel number aliases can map to zero. Compare a
                // specified number, when present, against any text.
                (Some(0), Some(_)) => primary = other,
                (Some(_), Some(0)) => {}
                (left, right) if same_band(left, right) => {}
                _ => return Err((primary, other)),
            }
        }
        Ok(Some(primary))
    }
}

fn otel(aliases: &mut Aliases<'_>) -> Option<Evidence> {
    let label = aliases.read(&["severityText", "severity_text"], text_number);
    let number = match aliases.read(&["severityNumber", "severity_number"], otel_number) {
        Ok(n) => n,
        Err((primary, other)) => {
            let label = label.unwrap_or_else(|(first, _)| Some(first));
            return Some(conflict(primary, label.unwrap_or(other)));
        }
    };
    let label = match label {
        Ok(label) => label,
        Err((first, other)) => {
            return Some(match number {
                Some(n) => conflict(n, first),
                None => conflict(first, other),
            });
        }
    };
    let Some(number) = number else {
        return label.map(text);
    };
    let Some(n) = otel_number(number) else {
        return Some(missing("invalid"));
    };
    let mut result = declared(number, band(n), Some(n), "schema_mapped");
    if let Some(label) = label {
        if !label.is_string() {
            return Some(missing("invalid"));
        }
        let label_evidence = text(label);
        if label_evidence.1.source_severity.is_none() {
            return Some(missing("invalid"));
        }
        if n != 0
            && label_evidence
                .1
                .severity_number
                .is_some_and(|v| band(v) != band(n))
        {
            return Some(conflict(number, label));
        }
        result.1.severity_text = label_evidence.1.severity_text;
    }
    Some(result)
}

fn windows(obj: &Map<String, Value>) -> Option<Evidence> {
    let system = obj.get("Event").and_then(|v| v.get("System"));
    let winlog = obj.get("winlog");
    let value = if let Some(system) =
        system.filter(|v| v.get("Provider").is_some() && v.get("EventID").is_some())
    {
        system.get("Level")
    } else if let Some(winlog) = winlog.filter(|v| {
        v.get("provider_name").and_then(Value::as_str).is_some() && v.get("event_id").is_some()
    }) {
        winlog.get("level")
    } else {
        None
    }?;
    let mapped = match value.as_u64() {
        Some(0) => 0,
        Some(1) => 21,
        Some(2) => 17,
        Some(3) => 13,
        Some(4) => 9,
        Some(5) => 5,
        _ => return Some(declared(value, "unknown", None, "ambiguous")),
    };
    Some(declared(value, band(mapped), Some(mapped), "schema_mapped"))
}

fn mongo(obj: &Map<String, Value>) -> Option<Evidence> {
    if obj.get("c").and_then(Value::as_str).is_none()
        || obj.get("id").and_then(Value::as_u64).is_none()
        || obj.get("ctx").and_then(Value::as_str).is_none()
    {
        return None;
    }
    let value = obj.get("s")?;
    let number = match value.as_str() {
        Some("F") => Some(21),
        Some("E") => Some(17),
        Some("W") => Some(13),
        Some("I") => Some(9),
        Some("D" | "D1" | "D2" | "D3" | "D4" | "D5") => Some(5),
        _ => None,
    };
    Some(declared(
        value,
        band(number.unwrap_or(0)),
        number,
        "schema_mapped",
    ))
}

// Distinct schemas keep their old no-band result even if they agree.
// Only disagreement is a conflict. An explicit schema wins the scalar
// slot over a generic field; two OTel fields stay together if both exist.
fn cross_schema(primary: Evidence, other: Evidence, primary_is_otel: bool) -> Evidence {
    let (_, first) = primary;
    let (_, second) = other;
    if first.provenance == "source_conflict" {
        return ("unknown".into(), first);
    }
    let (Some(a), Some(b)) = (&first.source_severity, &second.source_severity) else {
        return missing("invalid");
    };
    // OTel zero is unspecified. Explicit text can still disagree with
    // another schema, but it never replaces the stored number.
    let agrees = if primary_is_otel && first.severity_number == Some(0) {
        first.severity_text.as_deref().is_none_or(|label| {
            b.as_str() == Some(label)
                || same_band(text_level(label).1.severity_number, second.severity_number)
        })
    } else {
        same_band(first.severity_number, second.severity_number)
    };
    if second.provenance != "source_conflict" && (a == b || agrees) {
        return missing("ambiguous");
    }
    let mut result = conflict(a, b);
    if a.is_number() && first.severity_text.is_some() {
        result.1.severity_text = first.severity_text;
    } else if second.provenance == "source_conflict" && a == b {
        result.1.severity_text = second.severity_text;
    }
    result
}

/// Extract source evidence only when field structure establishes its scale.
pub(super) fn json_evidence(obj: &Map<String, Value>) -> Option<Evidence> {
    let mut aliases = Aliases {
        fields: obj,
        has_distinct_aliases: false,
    };
    let otel = otel(&mut aliases);
    let primary_is_otel = otel.is_some();
    let mut specialized = [otel, windows(obj), mongo(obj)].into_iter().flatten();
    // Documented PostgreSQL jsonlog field has authority over a generic alias.
    let mut secondary = || {
        obj.get("error_severity")
            .map(text)
            .or_else(|| generic(&mut aliases))
    };
    let result = if let Some(first) = specialized.next() {
        if let Some(other) = specialized.next().or_else(secondary) {
            return Some(cross_schema(first, other, primary_is_otel));
        }
        first
    } else {
        secondary()?
    };
    // Do not erase a conflict or an invalid declaration.
    if aliases.has_distinct_aliases
        && !matches!(result.1.provenance.as_str(), "source_conflict" | "invalid")
    {
        return Some(missing("ambiguous"));
    }
    Some(result)
}

fn generic(aliases: &mut Aliases<'_>) -> Option<Evidence> {
    let obj = aliases.fields;
    let value = match aliases.read(&["level", "severity", "lvl"], |v| {
        text_number(v).or_else(|| pino_number(obj, v))
    }) {
        Ok(v) => v?,
        Err((primary, other)) => return Some(conflict(primary, other)),
    };
    if value.is_string() {
        return Some(text(value));
    }
    if let Some(n) = pino_number(obj, value) {
        return Some(declared(value, band(n), Some(n), "schema_mapped"));
    }
    Some(declared(value, "unknown", None, "ambiguous"))
}

fn pino_number(obj: &Map<String, Value>, value: &Value) -> Option<u8> {
    let n = value.as_u64()?;
    let pino = obj.get("pid").and_then(Value::as_u64).is_some()
        && obj.get("hostname").and_then(Value::as_str).is_some()
        && obj.get("time").is_some_and(Value::is_number)
        && obj.get("msg").and_then(Value::as_str).is_some()
        && obj.get("level") == Some(value);
    if !pino {
        return None;
    }
    match n {
        10 => Some(1),
        20 => Some(5),
        30 => Some(9),
        40 => Some(13),
        50 => Some(17),
        60 => Some(21),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    fn evidence(v: Value) -> Evidence {
        json_evidence(v.as_object().expect("object fixture")).expect("severity fixture")
    }
    #[test]
    fn numeric_scales_require_structural_evidence_and_preserve_scalar() {
        assert_eq!(evidence(json!({"level":50})).0, "unknown");
        let pino = evidence(json!({"level":50,"pid":1,"hostname":"fixture","time":1,"msg":"test"}));
        assert_eq!(pino.0, "error");
        assert_eq!(pino.1.source_severity, Some(json!(50)));
        let windows = evidence(json!({"Event":{"System":{"Provider":{},"EventID":1,"Level":2}}}));
        assert_eq!(windows.1.severity_number, Some(17));
        assert_eq!(windows.1.source_severity, Some(json!(2)));
        assert_eq!(
            evidence(json!({"Event":{"System":{"Provider":{},"EventID":1,"Level":0}}}))
                .1
                .severity_number,
            Some(0)
        );
    }
    #[test]
    fn otel_both_fields_are_preserved_and_conflicts_fail_closed() {
        let result = evidence(json!({"severityNumber":18,"severityText":"ERROR"}));
        assert_eq!(result.1.severity_number, Some(18));
        assert_eq!(result.1.severity_text.as_deref(), Some("ERROR"));
        for v in [
            json!({"severityNumber":25}),
            json!({"severityNumber":17,"severityText":2}),
            json!({"severityNumber":17,"severityText":null}),
            json!({"severityNumber":17,"severityText":true}),
            json!({"severityNumber":17,"severityText":"INFO"}),
            json!({"severityNumber":17,"severity_number":9}),
            json!({"level":"ERROR","severity":"INFO"}),
        ] {
            assert_eq!(evidence(v).0, "unknown");
        }
    }

    #[test]
    fn agreeing_aliases_stay_unknown_without_claiming_a_conflict() {
        for input in [
            json!({"level":"ERROR","severity":"error"}),
            json!({"level":"WARN","severity":"warning"}),
            json!({"severity":"Warn","lvl":"WARNING"}),
            json!({"level":"ERROR","severity":"error","lvl":"Err"}),
            json!({"severityNumber":17,"level":"ERROR","severity":"Err"}),
            json!({"level":"INFO","severity":"NOTICE"}),
            json!({"severityText":"WARN","severity_text":"warning"}),
            json!({"severityNumber":17,"severity_number":18}),
            json!({"severityNumber":17,"severityText":"ERROR","severity_text":"Err"}),
            json!({"level":50,"pid":1,"hostname":"fixture","time":1,"msg":"test","severity":"error"}),
        ] {
            assert_eq!(evidence(input.clone()), missing("ambiguous"), "{input}");
        }
    }

    #[test]
    fn a_null_boolean_or_container_cannot_contradict_an_alias() {
        for other in [
            json!(null),
            json!(true),
            json!(false),
            json!({"level":"INFO"}),
            json!(["INFO"]),
        ] {
            for input in [
                json!({"level":"ERROR","severity":other}),
                json!({"severityText":"ERROR","severity_text":other}),
                json!({"severityNumber":17,"severity_number":other}),
                json!({"level":"ERROR","severity":other,"lvl":"error"}),
                json!({"level":17,"severity":other}),
                json!({"level":"custom","severity":other}),
            ] {
                assert_eq!(evidence(input.clone()), missing("ambiguous"), "{input}");
            }
            let later = json!({"level":"ERROR","severity":other,"lvl":"INFO"});
            let (level, ev) = evidence(later.clone());
            assert_eq!(level, "unknown", "{later}");
            assert_eq!(ev.provenance, "source_conflict", "{later}");
            assert_eq!(ev.source_severity, Some(json!("ERROR")));
            assert_eq!(ev.severity_text.as_deref(), Some("INFO"));
            assert_eq!(ev.severity_number, None);
            assert!(!ev.severity_inferred);
            assert!(ev.is_valid());
        }
    }

    #[test]
    fn unspecified_otel_number_cannot_contradict_a_level() {
        for input in [
            json!({"severityNumber":0,"level":"ERROR"}),
            json!({"severity_number":0,"severity":"warning"}),
            json!({"severityNumber":0,"severityText":"ERR","level":"error"}),
            json!({"severityNumber":0,"severityText":"custom","level":"custom"}),
            json!({"severityNumber":0,"severity_number":17}),
            json!({"severityNumber":17,"severity_number":0}),
        ] {
            assert_eq!(evidence(input.clone()), missing("ambiguous"), "{input}");
        }
        // One OTel schema still retains its exact zero and text.
        let (level, ev) = evidence(json!({"severityNumber":0,"severityText":"Error"}));
        assert_eq!(level, "unknown");
        assert_eq!(ev.provenance, "schema_mapped");
        assert_eq!(ev.severity_number, Some(0));
        assert_eq!(ev.source_severity, Some(json!(0)));
        assert_eq!(ev.severity_text.as_deref(), Some("Error"));
        assert!(!ev.severity_inferred);
    }

    #[test]
    fn conflicts_keep_primary_scalar_and_declared_text_without_a_band() {
        for (input, primary, label) in [
            (
                json!({"level":"ERROR","severity":"error","lvl":"Info"}),
                json!("ERROR"),
                Some("Info"),
            ),
            (
                json!({"severityNumber":0,"severityText":"INFO","level":"ERROR"}),
                json!(0),
                Some("INFO"),
            ),
            (
                json!({"severityNumber":17,"severityText":"INFO","severity_text":"info"}),
                json!(17),
                Some("INFO"),
            ),
            (
                json!({"severityNumber":17,"severityText":"InFo"}),
                json!(17),
                Some("InFo"),
            ),
            (
                json!({"severity":"INFO","level":"ERR"}),
                json!("ERR"),
                Some("INFO"),
            ),
            (json!({"level":50,"lvl":"Trace"}), json!(50), Some("Trace")),
            (
                json!({"level":0,"severity":"ERROR"}),
                json!(0),
                Some("ERROR"),
            ),
            (
                json!({"winlog":{"provider_name":"fixture","event_id":1,"level":0},"level":"INFO"}),
                json!(0),
                Some("INFO"),
            ),
            (
                json!({"severityNumber":0,"severity_number":17,"severityText":"Info"}),
                json!(17),
                Some("Info"),
            ),
            (
                json!({"winlog":{"provider_name":"fixture","event_id":1,"level":2},"level":"Warn"}),
                json!(2),
                Some("Warn"),
            ),
            (
                json!({"s":"D2","c":"TEST","id":1,"ctx":"thread","level":"Fatal"}),
                json!("D2"),
                Some("Fatal"),
            ),
            (
                json!({"severityNumber":17,"severity_number":9}),
                json!(17),
                None,
            ),
            (
                json!({"severityText":"warn","severity_text":"Err"}),
                json!("warn"),
                Some("Err"),
            ),
        ] {
            let (level, ev) = evidence(input);
            assert_eq!(level, "unknown");
            assert_eq!(ev.provenance, "source_conflict");
            assert_eq!(ev.source_severity, Some(primary));
            assert_eq!(ev.severity_text.as_deref(), label);
            assert_eq!(ev.severity_number, None);
            assert!(!ev.severity_inferred);
            assert!(ev.is_valid());
        }
    }

    #[test]
    fn conflicts_enforce_bounds_and_do_not_change_agreement() {
        for input in [
            json!({"level":"ERROR","severity":"bad=value"}),
            json!({"level":"ERROR","severity":" error"}),
            json!({"level":9_007_199_254_740_992_i64,"lvl":"WARN"}),
            json!({"level":{"payload":1},"severity":"INFO"}),
        ] {
            assert_eq!(evidence(input), missing("invalid"));
        }
        assert_eq!(
            evidence(json!({"level":"INFO","severity":"INFO"})),
            text(&json!("INFO"))
        );
        assert_eq!(
            evidence(json!({"severityNumber":18,"level":"ERROR"})),
            missing("ambiguous")
        );
        let (_, mut ev) = evidence(json!({"severityNumber":9,"level":"ERROR"}));
        assert_eq!(ev.provenance, "source_conflict");
        ev.severity_number = Some(9);
        assert!(!ev.is_valid());
        ev.severity_number = None;
        ev.severity_inferred = true;
        assert!(!ev.is_valid());
        ev.severity_inferred = false;
        ev.source_severity = None;
        assert!(!ev.is_valid());
    }

    #[test]
    fn mongo_and_postgres_keep_source_vocabulary() {
        for value in ["D1", "D2", "D3", "D4", "D5"] {
            let result = evidence(json!({"s":value,"c":"NETWORK","id":1,"ctx":"thread"}));
            assert_eq!(result.0, "debug");
            assert_eq!(result.1.severity_text.as_deref(), Some(value));
        }
        let pg = evidence(json!({"error_severity":"NOTICE"}));
        assert_eq!(pg.0, "notice");
        assert_eq!(pg.1.severity_text.as_deref(), Some("NOTICE"));
        assert!(json_evidence(json!({"s":"E"}).as_object().expect("object")).is_none());
    }
    #[test]
    fn malformed_or_payload_values_cannot_become_evidence() {
        for v in [
            json!({"level":{"secret":"value"}}),
            json!({"severityText":"password=private"}),
            json!({"level":["ERROR"]}),
        ] {
            let result = evidence(v);
            assert_eq!(result.0, "unknown");
            assert!(result.1.source_severity.is_none());
        }
        assert!(json_evidence(
            json!({"status":500,"outcome":"error"})
                .as_object()
                .expect("object")
        )
        .is_none());
    }
}
