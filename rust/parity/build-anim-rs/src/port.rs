//! The Rust port of `build_anim.py`, delegating to the `aim-anim-builder` crate.
#![forbid(unsafe_code)]
use aim_anim_builder as b;
use serde_json::Value;

fn py_str(v: &Value) -> Result<String, String> {
    Ok(match v {
        Value::String(s) => s.clone(),
        Value::Bool(true) => "True".into(),
        Value::Bool(false) => "False".into(),
        Value::Null => "None".into(),
        Value::Number(n) => {
            if let Some(i) = n.as_i64() { i.to_string() } else {
                let f = n.as_f64().unwrap();
                if f.fract() == 0.0 && f.abs() < 1e16 { format!("{:.1}", f) } else { format!("{}", f) }
            }
        }
        _ => return Err("TypeError: unsupported value".into()),
    })
}

pub fn rnd(v: f64) -> Result<Value, String> {
    if !v.is_finite() { return Err("ValueError/OverflowError: cannot convert to integer".into()); }
    Ok(Value::from(b::rnd(v)))
}

pub fn tpl(name: Value) -> Result<Value, String> {
    let n = name.as_str().ok_or("TypeError: name must be str")?;
    let p = std::path::Path::new(concat!(env!("CARGO_MANIFEST_DIR"), "/../../templates")).join(n);
    std::fs::read_to_string(&p).map(Value::from).map_err(|e| format!("FileNotFoundError: {e}"))
}

pub fn dumps(o: Value) -> Result<Value, String> {
    Ok(Value::from(b::dumps(&o)))
}

pub fn short(s: Value, n: f64) -> Result<Value, String> {
    let s = py_str(&s)?;
    if n.fract() != 0.0 || !n.is_finite() { return Err("TypeError: slice indices must be integers".into()); }
    let len = s.chars().count() as i64;
    let n = n as i64;
    if len <= n { return Ok(Value::from(s)); }
    // Python s[:n-1] with negative stop counts from the end
    let stop = n - 1;
    let stop = if stop < 0 { (len + stop).max(0) } else { stop.min(len) } as usize;
    let head: String = s.chars().take(stop).collect();
    let cut = match head.rfind(' ') { Some(i) => &head[..i], None => &head[..] };
    Ok(Value::from(format!("{}…", cut)))
}

pub fn file_name(s: Value) -> Result<Value, String> {
    match (s.get("no").and_then(Value::as_str), s.get("name").and_then(Value::as_str)) {
        (Some(_), Some(_)) => Ok(Value::from(b::file_name(&s))),
        _ => Err("KeyError/TypeError".into()),
    }
}

pub fn build_config(s: Value, sc: Value, pal: Value) -> Result<Value, String> {
    if !s.is_object() || !sc.is_object() || !pal.is_object() || s.get("sources").is_none() { return Err("TypeError/KeyError".into()); }
    std::panic::catch_unwind(|| b::build_config(&s, &sc, &pal)).map_err(|_| "TypeError/KeyError".to_string())?
}
