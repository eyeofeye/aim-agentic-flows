//! Rust port of `src/build_anim.py`: builds the IRIS AIM solution animation pages
//! (navy theme, electric theme, TV mode) from `src/data/*.json` and `src/templates/`.
//! Output is byte-identical to the Python reference builder.

use serde_json::{json, Map, Value};
use std::fs;
use std::path::{Path, PathBuf};

pub const W: i64 = 1680;
pub const H: i64 = 960;
const TOP: f64 = 188.0;
const BOT: f64 = 744.0;

pub const LINKS_ROOT: &str = "<a class=\"lk\" href=\"tv.html\">▶ TV mode (all 5 in a loop)</a><a class=\"lk\" href=\"electric/index.html\">Electric theme</a>";
pub const LINKS_ELEC: &str = "<a class=\"lk\" href=\"../tv.html\">▶ TV mode (all 5 in a loop)</a><a class=\"lk\" href=\"../index.html\">Navy theme</a>";
pub const TOOLS_ROOT: &str = "<div class=\"k\" style=\"margin-top:32px\">IRIS AIM · TOOLS</div><p class=\"s\">Static planning tools for factory AI readiness and process diagnostics.</p><div class=\"links\"><a class=\"lk\" href=\"./tools/readiness-card/\">Tool 1: AI Readiness for Factory Card</a><a class=\"lk\" href=\"./tools/process-diagnostic/\">Tool 2: Process Diagnostic Plan</a></div>";
pub const TOOLS_ELEC: &str = "";

/// Python `int(math.floor(v + 0.5))`.
pub fn rnd(v: f64) -> i64 {
    (v + 0.5).floor() as i64
}

/// Python `short(s, n)`: cut to n-1 characters at the last space and add an ellipsis.
pub fn short(s: &str, n: usize) -> String {
    if s.chars().count() <= n {
        return s.to_string();
    }
    let head: String = s.chars().take(n - 1).collect();
    let cut = match head.rfind(' ') {
        Some(i) => &head[..i],
        None => &head[..],
    };
    format!("{}…", cut)
}

/// Replace every `{{key}}` in order, like the Python `fill`.
pub fn fill(t: &str, kv: &[(&str, &str)]) -> String {
    let mut out = t.to_string();
    for (k, v) in kv {
        out = out.replace(&format!("{{{{{}}}}}", k), v);
    }
    out
}

/// Standard base64 with padding (same as Python `base64.b64encode`).
pub fn base64(data: &[u8]) -> String {
    const A: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(data.len().div_ceil(3) * 4);
    for c in data.chunks(3) {
        let n = (c[0] as u32) << 16 | (*c.get(1).unwrap_or(&0) as u32) << 8 | *c.get(2).unwrap_or(&0) as u32;
        out.push(A[(n >> 18) as usize & 63] as char);
        out.push(A[(n >> 12) as usize & 63] as char);
        out.push(if c.len() > 1 { A[(n >> 6) as usize & 63] as char } else { '=' });
        out.push(if c.len() > 2 { A[n as usize & 63] as char } else { '=' });
    }
    out
}

pub fn dumps(v: &Value) -> String {
    serde_json::to_string(v).expect("json")
}

fn s(v: &Value) -> &str {
    v.as_str().expect("string")
}

pub fn file_name(sol: &Value) -> String {
    format!("AIM_Agentic_{}_{}.html", s(&sol["no"]), s(&sol["name"]).replace(' ', "_"))
}

fn node(id: String, kind: &str, t: &str, d: String) -> Map<String, Value> {
    let mut m = Map::new();
    m.insert("id".into(), json!(id));
    m.insert("kind".into(), json!(kind));
    m.insert("t".into(), json!(t));
    m.insert("d".into(), json!(d));
    m
}

/// Python `column`: spread nodes evenly between TOP and BOT and add x, y, w, h.
fn column(nodes: &mut [Map<String, Value>], x: i64, w: i64, gap: f64) {
    let n = nodes.len() as f64;
    let h = 86.0_f64.min((BOT - TOP - gap * (n - 1.0)) / n);
    let total = n * h + gap * (n - 1.0);
    let mut y = TOP + (BOT - TOP - total) / 2.0;
    for nd in nodes.iter_mut() {
        nd.insert("x".into(), json!(x));
        nd.insert("y".into(), json!(rnd(y)));
        nd.insert("w".into(), json!(w));
        nd.insert("h".into(), json!(rnd(h)));
        y += h + gap;
    }
}

fn tier_label(t: &str) -> &'static str {
    match t {
        "1" => "Analyse",
        "2" => "Explain",
        "3" => "Recommend",
        _ => panic!("unknown tier {t}"),
    }
}

pub fn build_config(sol: &Value, sc: &Value, pal: &Value) -> Result<Value, String> {
    let arr = |k: &str| sol[k].as_array().expect("array").clone();
    let mut src: Vec<_> = arr("sources").iter().enumerate()
        .map(|(i, x)| node(format!("s{i}"), "ot", s(&x[0]), short(&format!("{} · {}", s(&x[1]), s(&x[2])), 78))).collect();
    let mut edg: Vec<_> = arr("edge").iter().enumerate()
        .map(|(i, x)| node(format!("e{i}"), "edge", s(&x[0]), short(s(&x[1]), 84))).collect();
    let ie = &sol["ingest_extra"];
    let mut plat = vec![
        node("ing".into(), "data", "Ingest API", "mTLS from edge, idempotent upserts, raw landing".into()),
        node("dq".into(), "agent0", "Data-quality agent", "Completeness, duplicates, units; odd values to a person".into()),
        node("ssot".into(), "data", &format!("SSOT · {}", s(&ie[0])), short(&format!("{} · RLS per factory", s(&ie[1])), 76)),
        node("reg".into(), "loop", "Model registry + learning loop", "Outcome on every row; retrain needs sign-off".into()),
    ];
    let mut ag = vec![node("orch".into(), "orch", "AIM orchestrator", "Runs the job, calls agents in order, logs every step".into())];
    for (i, a) in arr("ai").iter().enumerate() {
        let tier = s(&a[0]);
        let mut m = Map::new();
        m.insert("id".into(), json!(format!("a{i}")));
        m.insert("kind".into(), json!("agent"));
        m.insert("tier".into(), json!(tier));
        m.insert("tl".into(), json!(tier_label(tier)));
        m.insert("gate".into(), a[3].clone());
        m.insert("t".into(), a[1].clone());
        m.insert("d".into(), json!(short(s(&a[2]), 74)));
        ag.push(m);
    }
    let mut guard = vec![
        node("lim".into(), "guard", "Limits guard", short(&format!("Signed by PE: {}", s(&sol["limits"])), 80)),
        node("llm".into(), "llm", "LLM gateway", "Masks confidential + personal fields; Bedrock or local Typhoon".into()),
        node("pe".into(), "pe", "Process engineer", "Signs the limits table".into()),
        node("ie".into(), "ie", "IE expert", "Validates models, losses and routines".into()),
    ];
    let (o, wb) = (&sc["owner"], &sc["wb"]);
    let mut act = vec![node("owner".into(), "owner", s(&o[0]), s(&o[1]).into())];
    for (i, x) in arr("apps").iter().enumerate() {
        act.push(node(format!("p{i}"), "app", s(&x[0]), s(&x[1]).into()));
    }
    let machine = sol["machine_write"].as_bool().expect("bool");
    act.push(node("wb".into(), if machine { "machine" } else { "wb" }, s(&wb[0]), s(&wb[1]).into()));
    column(&mut src, 28, 236, 10.0);
    column(&mut edg, 290, 214, 10.0);
    column(&mut plat, 530, 214, 10.0);
    column(&mut ag, 770, 262, 8.0);
    column(&mut guard, 1058, 214, 10.0);
    column(&mut act, 1298, 354, 8.0);
    let nodes: Vec<Map<String, Value>> = [src, edg, plat, ag, guard, act].concat();
    let ids: Vec<&str> = nodes.iter().map(|n| n["id"].as_str().unwrap()).collect();
    for st in sc["steps"].as_array().expect("steps") {
        for f in st["flows"].as_array().expect("flows") {
            let (a, b) = (s(&f[0]), s(&f[1]));
            if !ids.contains(&a) || !ids.contains(&b) {
                return Err(format!("unknown node in {}: {}>{}", s(&sol["id"]), a, b));
            }
        }
    }
    let zones = json!([["FACTORY · SOURCES", "read-only", 28, 236, "ot"], ["FACTORY · CONNECT / EDGE", "outbound only", 290, 214, "edge"],
        ["CLOUD · INGEST + SSOT", "Supabase per factory", 530, 214, "data"], ["CLOUD · AI AGENTS", "FastAPI workers", 770, 262, "agent"],
        ["GUARDRAILS", "limits, LLM, experts", 1058, 214, "guard"], ["PEOPLE + ACTION", "human decides", 1298, 354, "app"]]);
    let gates: Vec<Value> = arr("gates").iter().map(|g| {
        let mut m = Map::new();
        m.insert("k".into(), g[0].clone());
        m.insert("v".into(), g[1].clone());
        Value::Object(m)
    }).collect();
    let mut p = Map::new();
    p.insert("hex".into(), pal["hex"].clone());
    p.insert("tier".into(), pal["tier"].clone());
    let mut c = Map::new();
    for k in ["id", "no", "name", "pillar", "one"] {
        c.insert(k.into(), sol[k].clone());
    }
    c.insert("run".into(), sc["run"].clone());
    c.insert("machine".into(), sol["machine_write"].clone());
    c.insert("writeback".into(), sol["writeback"].clone());
    c.insert("cadence".into(), sol["cadence"].clone());
    c.insert("data".into(), sol["data_class"].clone());
    c.insert("nodes".into(), Value::Array(nodes.into_iter().map(Value::Object).collect()));
    c.insert("zones".into(), zones);
    c.insert("steps".into(), sc["steps"].clone());
    c.insert("gates".into(), Value::Array(gates));
    c.insert("pal".into(), Value::Object(p));
    c.insert("W".into(), json!(W));
    c.insert("H".into(), json!(H));
    Ok(Value::Object(c))
}

pub struct Builder {
    pub src: PathBuf,
    data: Value,
    themes: Value,
}

impl Builder {
    pub fn new(src: &Path) -> Result<Self, String> {
        let rd = |p: &str| -> Result<Value, String> {
            let t = fs::read_to_string(src.join(p)).map_err(|e| format!("{p}: {e}"))?;
            serde_json::from_str(&t).map_err(|e| format!("{p}: {e}"))
        };
        Ok(Builder { src: src.to_path_buf(), data: rd("data/solutions.json")?, themes: rd("data/themes.json")? })
    }

    fn tpl(&self, name: &str) -> String {
        fs::read_to_string(self.src.join("templates").join(name)).unwrap_or_else(|e| panic!("{name}: {e}"))
    }

    fn write(path: &Path, body: &str) {
        fs::write(path, body).unwrap_or_else(|e| panic!("{}: {e}", path.display()));
    }

    pub fn render_theme(&self, theme: &str, out: &Path, links: &str, tools: &str) -> Result<(), String> {
        let pal = &self.themes[theme];
        let css_file = s(&pal["css_file"]);
        let theme_css = if css_file.is_empty() { String::new() } else { self.tpl(css_file) };
        let (css, page) = (self.tpl("base.css"), self.tpl("page.html"));
        let glue = fs::read_to_string(self.src.join("wasm/aim_engine.js")).map_err(|e| format!("wasm glue: {e}"))?;
        let b64 = base64(&fs::read(self.src.join("wasm/aim_engine_bg.wasm")).map_err(|e| format!("wasm: {e}"))?);
        fs::create_dir_all(out).map_err(|e| e.to_string())?;
        let mut cards = String::new();
        for sol in self.data["SOL"].as_array().expect("SOL") {
            let id = s(&sol["id"]);
            let cfg = build_config(sol, &self.data["SCEN"][id], pal)?;
            let machine = sol["machine_write"].as_bool().unwrap();
            let mcol = if machine { s(&pal["hex"]["machine"]) } else { s(&pal["hex"]["edge"]) };
            let cfg_s = dumps(&cfg).replace("</", "<\\/");
            let html = fill(&page, &[("name", s(&sol["name"])), ("head", s(&pal["head"])), ("css", &css), ("theme_css", &theme_css),
                ("cfg", &cfg_s), ("mcol", mcol), ("mnote", if machine { " · hold bin" } else { "" }),
                ("wasm_glue", &glue), ("wasm_b64", &b64)]);
            Self::write(&out.join(file_name(sol)), &html);
            cards.push_str(&format!(
                "<a class=\"card\" href=\"{}\"><img src=\"preview/{}.png\" alt=\"\"><div class=\"c\"><span class=\"p\">{} · {}</span><br><b>{}</b><div>{}</div><div style=\"margin-top:8px;color:#3ee0b8\">▶ Open animation</div></div></a>",
                file_name(sol), id, s(&sol["no"]), s(&sol["pillar"]).to_uppercase(), s(&sol["name"]), s(&sol["one"])));
        }
        Self::write(&out.join("index.html"), &fill(&self.tpl("index.html"), &[("cards", &cards), ("links", links), ("tools", tools)]));
        Ok(())
    }

    pub fn render_tv(&self, out: &Path) {
        let mut sols = Vec::new();
        for sol in self.data["SOL"].as_array().unwrap() {
            let sc = &self.data["SCEN"][s(&sol["id"])];
            let steps = sc["steps"].as_array().unwrap();
            let ms: i64 = steps.iter().map(|st| st["dur"].as_i64().unwrap()).sum();
            let mut m = Map::new();
            for k in ["id", "no", "name", "pillar", "one"] {
                m.insert(k.into(), sol[k].clone());
            }
            m.insert("owner".into(), sc["owner"][0].clone());
            m.insert("owner_what".into(), sc["owner"][1].clone());
            m.insert("cadence".into(), sol["cadence"].clone());
            m.insert("writeback".into(), sol["writeback"].clone());
            m.insert("machine".into(), sol["machine_write"].clone());
            m.insert("steps".into(), json!(steps.len()));
            m.insert("ms".into(), json!(ms));
            m.insert("file".into(), json!(format!("electric/{}", file_name(sol))));
            sols.push(Value::Object(m));
        }
        let body = fill(&self.tpl("tv.html"), &[("head", s(&self.themes["electric"]["head"])), ("sols", &dumps(&Value::Array(sols)))]);
        Self::write(&out.join("tv.html"), &body);
    }

    pub fn build_all(&self, out: &Path) -> Result<(), String> {
        self.render_theme("navy", out, LINKS_ROOT, TOOLS_ROOT)?;
        self.render_theme("electric", &out.join("electric"), LINKS_ELEC, TOOLS_ELEC)?;
        self.render_tv(out);
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rounding_matches_python_floor_half() {
        assert_eq!(rnd(2.5), 3);
        assert_eq!(rnd(3.49), 3);
    }
    #[test]
    fn base64_matches_python() {
        assert_eq!(base64(b""), "");
        assert_eq!(base64(b"f"), "Zg==");
        assert_eq!(base64(b"fo"), "Zm8=");
        assert_eq!(base64(b"foo"), "Zm9v");
        assert_eq!(base64(&[0xff, 0xfe, 0x00, 0x10]), "//4AEA==");
    }
    #[test]
    fn short_cuts_at_last_space() {
        assert_eq!(short("abc def ghi", 8), "abc…");
        assert_eq!(short("abc def ghi", 9), "abc def…");
        assert_eq!(short("short", 10), "short");
        assert_eq!(short("abcdefghij", 5), "abcd…");
    }
}
