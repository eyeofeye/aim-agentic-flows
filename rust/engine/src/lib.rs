//! IRIS AIM solution animation engine, written in Rust and compiled to WebAssembly.
//!
//! The page holds the HTML skeleton and a `<script type="application/json" id="cfg">` block
//! (built by the Rust page builder). This engine reads the config and does everything else:
//! builds the nodes and wires, runs the step timeline, moves the data particles, types the
//! agent log, shows the human-gate card, keeps the counters, handles the controls and keys,
//! and in TV mode (`?embed=1`) reports each step to the parent window.

use serde::Deserialize;
use std::cell::RefCell;
use std::collections::{HashMap, HashSet};
use std::rc::Rc;
use wasm_bindgen::prelude::*;
use wasm_bindgen::JsCast;
use web_sys::{Document, Element, HtmlElement, SvgGeometryElement, Window};

const NS: &str = "http://www.w3.org/2000/svg";
const LOGMAX: usize = 7;
const PART_MS: f64 = 1150.0;
const EMIT_MS: f64 = 520.0;
const STAGGER_MS: f64 = 120.0;
const LOG_FIRST_MS: f64 = 250.0;
const LOG_GAP_MS: f64 = 1050.0;
const GATE_SHOW_MS: f64 = 300.0;
const GATE_PICK_MS: f64 = 2600.0;
const TYPE_MS: f64 = 14.0;

#[derive(Deserialize, Clone)]
struct Node {
    id: String,
    kind: String,
    t: String,
    d: String,
    x: f64,
    y: f64,
    w: f64,
    h: f64,
    #[serde(default)]
    tier: Option<String>,
    #[serde(default)]
    tl: Option<String>,
    #[serde(default)]
    gate: Option<String>,
}

#[derive(Deserialize, Clone)]
struct Gate {
    who: String,
    ask: String,
    opts: Vec<String>,
    pick: usize,
    note: String,
}

#[derive(Deserialize, Clone)]
struct Step {
    clock: String,
    title: String,
    cap: String,
    flows: Vec<(String, String)>,
    act: Vec<String>,
    log: Vec<(String, String)>,
    gate: Option<Gate>,
    dur: f64,
}

#[derive(Deserialize, Clone)]
struct Pal {
    hex: HashMap<String, String>,
    tier: HashMap<String, String>,
}

#[derive(Deserialize, Clone)]
#[allow(non_snake_case)]
struct Cfg {
    id: String,
    no: String,
    name: String,
    pillar: String,
    one: String,
    run: String,
    writeback: String,
    cadence: String,
    nodes: Vec<Node>,
    zones: Vec<(String, String, f64, f64, String)>,
    steps: Vec<Step>,
    pal: Pal,
    W: f64,
    H: f64,
}

struct Wire {
    from_kind: String,
    path: SvgGeometryElement,
}

struct Part {
    c: Element,
    path: SvgGeometryElement,
    len: f64,
    t0: f64,
    d: f64,
}

struct LogLine {
    start: f64,
    who: String,
    msg: String,
    el: Option<Element>,
    typed: usize,
}

struct App {
    cfg: Cfg,
    win: Window,
    doc: Document,
    stage: HtmlElement,
    gp: Element,
    node_ix: HashMap<String, usize>,
    wires: HashMap<String, Wire>,
    parts: Vec<Part>,
    cur: Option<usize>,
    elapsed: f64,
    last_frame: f64,
    playing: bool,
    speed: f64,
    embed: bool,
    fit_h: f64,
    seen: HashSet<String>,
    seen_agents: HashSet<String>,
    decisions: u32,
    mwrites: u32,
    spawned: Vec<u32>,
    lines: Vec<LogLine>,
    gate_shown: bool,
    gate_picked: bool,
    done_marked: bool,
}

thread_local! {
    static APP: RefCell<Option<App>> = const { RefCell::new(None) };
}

fn esc(s: &str) -> String {
    s.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;")
}

fn col_var(kind: &str) -> &'static str {
    match kind {
        "ot" => "var(--ot)",
        "edge" | "wb" => "var(--edge)",
        "data" => "var(--data)",
        "agent0" | "orch" | "agent" => "var(--ai)",
        "loop" => "var(--loop)",
        "guard" | "pe" => "var(--pe)",
        "llm" => "var(--llm)",
        "ie" => "var(--ie)",
        "owner" | "app" => "var(--app)",
        "machine" => "var(--red)",
        _ => "var(--data)",
    }
}

fn is_agent(kind: &str) -> bool {
    matches!(kind, "agent" | "agent0" | "orch")
}

fn past(o: &str) -> String {
    if o.ends_with('e') { format!("{o}d") } else { format!("{o}ed") }
}

fn now(win: &Window) -> f64 {
    win.performance().map(|p| p.now()).unwrap_or(0.0)
}

impl App {
    fn hex(&self, k: &str) -> String {
        self.cfg.pal.hex.get(k).cloned().unwrap_or_else(|| "#ffffff".into())
    }
    fn by_id(&self, id: &str) -> HtmlElement {
        self.doc.get_element_by_id(id).unwrap_or_else(|| panic!("#{id}")).dyn_into::<HtmlElement>().unwrap()
    }
    fn node(&self, id: &str) -> &Node {
        &self.cfg.nodes[self.node_ix[id]]
    }
    fn node_el(&self, id: &str) -> HtmlElement {
        self.by_id(&format!("n_{id}"))
    }
    fn status_el(&self, id: &str) -> Option<Element> {
        self.node_el(id).query_selector(".status").ok().flatten()
    }

    fn who_color(&self, w: &str) -> String {
        let w = w.to_lowercase();
        let k = if w.contains("limits") { "pe" }
            else if w.contains("llm") { "llm" }
            else if w.contains("ie expert") { "ie" }
            else if ["orchestrator", "agent", "copilot", "solver"].iter().any(|x| w.contains(x)) { "agent" }
            else if w.contains("registry") { "loop" }
            else if ["edge", "connector", "sensor", "intake", "drop"].iter().any(|x| w.contains(x)) { "edge" }
            else if w.contains("hold bin") { "machine" }
            else if w.contains("audit") || w.contains("export") { "data" }
            else { "app" };
        self.hex(k)
    }

    /// Same curve rules as the original page: forward, same column, or backward.
    fn path_for(&self, a: &str, b: &str) -> String {
        let (an, bn) = (self.node(a), self.node(b));
        if (an.x - bn.x).abs() < 5.0 {
            let y1 = an.y + an.h / 2.0;
            let y2 = bn.y + bn.h / 2.0;
            if an.x > 1200.0 {
                let x = an.x;
                let k = 40.0 + (y2 - y1).abs() * 0.12;
                return format!("M{x},{y1} C{},{y1} {},{y2} {x},{y2}", x - k, x - k);
            }
            let x = an.x + an.w;
            let k = 48.0 + (y2 - y1).abs() * 0.12;
            return format!("M{x},{y1} C{},{y1} {},{y2} {x},{y2}", x + k, x + k);
        }
        if bn.x > an.x {
            let (x1, y1, x2, y2) = (an.x + an.w, an.y + an.h / 2.0, bn.x, bn.y + bn.h / 2.0);
            let m = (x1 + x2) / 2.0;
            return format!("M{x1},{y1} C{m},{y1} {m},{y2} {x2},{y2}");
        }
        let (x1, y1, x2, y2) = (an.x + an.w / 2.0, an.y + an.h, bn.x + bn.w / 2.0, bn.y + bn.h);
        if y1 < self.cfg.H - 260.0 && y2 < self.cfg.H - 260.0 {
            let (x1b, y1b, x2b, y2b) = (an.x, an.y + an.h / 2.0, bn.x + bn.w, bn.y + bn.h / 2.0);
            let m = (x1b + x2b) / 2.0;
            return format!("M{x1b},{y1b} C{m},{y1b} {m},{y2b} {x2b},{y2b}");
        }
        let low = y1.max(y2) + 60.0;
        format!("M{x1},{y1} C{x1},{low} {x2},{low} {x2},{y2}")
    }

    fn build(&mut self) {
        let c = self.cfg.clone();
        self.by_id("kicker").set_text_content(Some(&format!("{} · {}", c.no, c.pillar.to_uppercase())));
        self.by_id("title").set_inner_html(&format!("{}<span id=\"clock\"></span>", esc(&c.name)));
        self.by_id("one").set_text_content(Some(&c.one));
        // zones
        let mut html = String::new();
        for (a, b, x, w, k) in &c.zones {
            html.push_str(&format!("<div class=\"zoneframe\" style=\"left:{}px;width:{}px\"></div>", x - 8.0, w + 16.0));
            html.push_str(&format!("<div class=\"zone\" style=\"left:{x}px;color:{}\">{}<span>{}</span></div>", self.hex(k), esc(a), esc(b)));
        }
        // nodes
        for n in &c.nodes {
            let mut b = String::new();
            if let (Some(t), Some(tl)) = (&n.tier, &n.tl) {
                let tc = c.pal.tier.get(t).cloned().unwrap_or_default();
                b.push_str(&format!("<span class=\"bd\" style=\"--b:{tc}\">T{t} {}</span>", esc(tl)));
            }
            match n.gate.as_deref() {
                Some("PE") => b.push_str(&format!("<span class=\"bd\" style=\"--b:{}\">PE</span>", self.hex("pe"))),
                Some("IE") => b.push_str(&format!("<span class=\"bd\" style=\"--b:{}\">IE</span>", self.hex("ie"))),
                _ => {}
            }
            html.push_str(&format!(
                "<div class=\"node {}\" id=\"n_{}\" style=\"left:{}px;top:{}px;width:{}px;height:{}px;--c:{}\"><div class=\"pulse\"></div><div class=\"badges\">{b}</div><div class=\"t\">{}</div><div class=\"d\">{}</div><div class=\"status\"></div></div>",
                n.kind, n.id, n.x, n.y, n.w, n.h, col_var(&n.kind), esc(&n.t), esc(&n.d)));
        }
        self.stage.insert_adjacent_html("beforeend", &html).unwrap();
        // wires
        let svg = self.doc.get_element_by_id("wires").unwrap();
        svg.set_attribute("width", &c.W.to_string()).unwrap();
        svg.set_attribute("height", &c.H.to_string()).unwrap();
        let gw = self.doc.create_element_ns(Some(NS), "g").unwrap();
        let gp = self.doc.create_element_ns(Some(NS), "g").unwrap();
        svg.append_child(&gw).unwrap();
        svg.append_child(&gp).unwrap();
        for st in &c.steps {
            for (a, b) in &st.flows {
                let key = format!("{a}>{b}");
                if self.wires.contains_key(&key) { continue; }
                let p = self.doc.create_element_ns(Some(NS), "path").unwrap();
                let fk = self.node(a).kind.clone();
                p.set_attribute("d", &self.path_for(a, b)).unwrap();
                p.set_attribute("fill", "none").unwrap();
                p.set_attribute("stroke", &self.hex(&fk)).unwrap();
                p.set_attribute("stroke-width", "1.4").unwrap();
                p.set_attribute("stroke-opacity", ".16").unwrap();
                p.set_attribute("stroke-dasharray", "4 5").unwrap();
                gw.append_child(&p).unwrap();
                self.wires.insert(key, Wire { from_kind: fk, path: p.dyn_into().unwrap() });
            }
        }
        self.gp = gp;
        // dots
        let mut dots = String::new();
        for (i, s) in c.steps.iter().enumerate() {
            dots.push_str(&format!("<div class=\"dot\" data-i=\"{i}\" title=\"{}\"></div>", esc(&s.title)));
        }
        self.by_id("dots").set_inner_html(&dots);
        self.by_id("rules").set_inner_html(&format!("<em>Write-back:</em> {}<br><em>Cadence:</em> {}", esc(&c.writeback), esc(&c.cadence)));
    }

    fn kpis(&self) {
        let src = self.seen.iter().filter(|i| i.starts_with('s') && i[1..].chars().all(|c| c.is_ascii_digit()) && i.len() > 1).count();
        let total = self.cfg.nodes.iter().filter(|n| n.kind == "ot").count();
        self.by_id("k1").set_text_content(Some(&format!("{src} / {total}")));
        self.by_id("k2").set_text_content(Some(&self.seen_agents.len().to_string()));
        self.by_id("k3").set_text_content(Some(&self.decisions.to_string()));
        self.by_id("k4").set_text_content(Some(&self.mwrites.to_string()));
    }

    fn trim_log(&self) {
        let log = self.by_id("log");
        while log.child_element_count() as usize > LOGMAX {
            if let Some(f) = log.first_element_child() { f.remove(); }
        }
    }

    fn old_line(&self, clock: &str, who: &str, msg: &str) {
        let log = self.by_id("log");
        let ln = self.doc.create_element("div").unwrap();
        ln.set_class_name("ln old");
        ln.set_inner_html(&format!("<span class=\"ts\">[{}]</span> <span class=\"who\" style=\"color:{}\">{}</span> {}",
            esc(clock), self.who_color(who), esc(who), esc(msg)));
        log.append_child(&ln).unwrap();
        self.trim_log();
    }

    fn clear_step(&mut self) {
        let on = self.stage.query_selector_all(".node.on").unwrap();
        for i in 0..on.length() {
            let el: Element = on.item(i).unwrap().dyn_into().unwrap();
            el.class_list().remove_1("on").unwrap();
            el.class_list().add_1("seen").unwrap();
        }
        for w in self.wires.values() {
            w.path.set_attribute("stroke-opacity", ".16").unwrap();
            w.path.set_attribute("stroke-width", "1.4").unwrap();
            w.path.set_attribute("stroke-dasharray", "4 5").unwrap();
        }
        self.by_id("gate").class_list().remove_1("show").unwrap();
        // finish any half-typed line
        for l in &self.lines {
            if let Some(el) = &l.el {
                if let Ok(Some(m)) = el.query_selector(".m") { m.set_text_content(Some(&l.msg)); }
                if let Ok(Some(c)) = el.query_selector(".cursor") { c.remove(); }
            }
        }
        self.lines.clear();
    }

    fn reset_all(&mut self) {
        self.seen.clear();
        self.seen_agents.clear();
        self.decisions = 0;
        self.mwrites = 0;
        self.by_id("log").set_inner_html("");
        let all = self.stage.query_selector_all(".node").unwrap();
        for i in 0..all.length() {
            let el: Element = all.item(i).unwrap().dyn_into().unwrap();
            el.class_list().remove_2("on", "seen").unwrap();
            if let Ok(Some(s)) = el.query_selector(".status") { s.set_text_content(Some("")); }
        }
        self.kpis();
    }

    fn go(&mut self, i: usize) {
        self.clear_step();
        let back = match self.cur { Some(c) => i < c || (i == 0 && c == 0), None => false };
        if back {
            self.reset_all();
            for j in 0..i { self.apply(j, true); }
        }
        self.cur = Some(i);
        self.apply(i, false);
    }

    fn apply(&mut self, i: usize, silent: bool) {
        let st = self.cfg.steps[i].clone();
        let mut on: Vec<String> = st.act.clone();
        for (a, b) in &st.flows {
            if !on.contains(a) { on.push(a.clone()); }
            if !on.contains(b) { on.push(b.clone()); }
        }
        for id in &on {
            let el = self.node_el(id);
            let kind = self.node(id).kind.clone();
            self.seen.insert(id.clone());
            if is_agent(&kind) { self.seen_agents.insert(id.clone()); }
            el.class_list().add_1(if silent { "seen" } else { "on" }).unwrap();
            if let Some(s) = self.status_el(id) {
                if is_agent(&kind) { s.set_text_content(Some(if silent { "✓ done" } else { "● working" })); }
                if kind == "machine" { s.set_text_content(Some("reject sent")); }
            }
        }
        if st.gate.is_some() { self.decisions += 1; }
        if st.flows.iter().any(|(_, b)| self.node(b).kind == "machine") { self.mwrites += 1; }
        self.kpis();
        if silent {
            for (w, m) in &st.log { self.old_line(&st.clock, w, m); }
            if let Some(g) = &st.gate {
                self.old_line(&st.clock, &g.who, &format!("Decision: {} · {}", past(&g.opts[g.pick]), g.ask));
            }
            return;
        }
        let dots = self.by_id("dots").children();
        for j in 0..dots.length() {
            let d = dots.item(j).unwrap();
            d.set_class_name(if j < i as u32 { "dot done" } else if j == i as u32 { "dot cur" } else { "dot" });
        }
        self.by_id("stepno").set_text_content(Some(&format!("STEP {} / {} · {}", i + 1, self.cfg.steps.len(), self.cfg.run.to_uppercase())));
        self.by_id("steptitle").set_text_content(Some(&st.title));
        self.by_id("stepcap").set_text_content(Some(&st.cap));
        if let Some(c) = self.doc.get_element_by_id("clock") { c.set_text_content(Some(&st.clock)); }
        for (a, b) in &st.flows {
            let w = &self.wires[&format!("{a}>{b}")];
            w.path.set_attribute("stroke-opacity", ".75").unwrap();
            w.path.set_attribute("stroke-width", "2.2").unwrap();
            w.path.set_attribute("stroke-dasharray", "none").unwrap();
        }
        self.elapsed = 0.0;
        self.spawned = vec![0; st.flows.len()];
        self.lines = st.log.iter().enumerate().map(|(j, (w, m))| LogLine {
            start: LOG_FIRST_MS + j as f64 * LOG_GAP_MS, who: w.clone(), msg: m.clone(), el: None, typed: 0 }).collect();
        if let Some(g) = &st.gate {
            self.lines.push(LogLine { start: GATE_PICK_MS, who: g.who.clone(),
                msg: format!("Decision: {} · {}", past(&g.opts[g.pick]), g.ask), el: None, typed: 0 });
            self.lines.sort_by(|a, b| a.start.partial_cmp(&b.start).unwrap());
            self.prepare_gate(&st, g);
        }
        self.gate_shown = false;
        self.gate_picked = false;
        self.done_marked = false;
        self.report(i);
    }

    fn prepare_gate(&self, st: &Step, g: &Gate) {
        let o = self.node("owner").clone();
        let gate = self.by_id("gate");
        let style = gate.style();
        style.set_property("left", &format!("{}px", o.x - 370.0)).unwrap();
        style.set_property("top", &format!("{}px", (o.y - 20.0).max(140.0))).unwrap();
        let opts: String = g.opts.iter().enumerate().map(|(j, x)| format!("<div class=\"opt\" data-j=\"{j}\">{}</div>", esc(x))).collect();
        gate.set_inner_html(&format!(
            "<div class=\"k\">HUMAN GATE · {}</div><div class=\"q\">{}</div><div class=\"n\">{}</div><div class=\"opts\">{opts}</div><div class=\"stamp\">✓ {} by {} · {} · logged</div>",
            esc(&g.who.to_uppercase()), esc(&g.ask), esc(&g.note), esc(&past(&g.opts[g.pick])), esc(&g.who), esc(&st.clock)));
    }

    fn report(&self, i: usize) {
        if !self.embed { return; }
        let st = &self.cfg.steps[i];
        let k: Vec<String> = ["k1", "k2", "k3", "k4"].iter().map(|k| self.by_id(k).text_content().unwrap_or_default()).collect();
        let gate = st.gate.as_ref().map(|g| serde_json::json!({"who": g.who, "ask": g.ask, "opts": g.opts, "pick": g.pick, "note": g.note}));
        let msg = serde_json::json!({"aim": 1, "id": self.cfg.id, "step": i, "n": self.cfg.steps.len(), "clock": st.clock,
            "title": st.title, "cap": st.cap, "log": st.log, "gate": gate, "k": k});
        self.post(&msg);
    }

    fn post(&self, msg: &serde_json::Value) {
        if let Ok(Some(p)) = self.win.parent() {
            if let Ok(v) = js_sys::JSON::parse(&msg.to_string()) { let _ = p.post_message(&v, "*"); }
        }
    }

    fn spawn(&mut self, key: &str, t: f64) {
        let w = &self.wires[key];
        let c = self.doc.create_element_ns(Some(NS), "circle").unwrap();
        c.set_attribute("r", "4.2").unwrap();
        c.set_attribute("fill", &self.hex(&w.from_kind)).unwrap();
        c.set_attribute("filter", "url(#glow)").unwrap();
        self.gp.append_child(&c).unwrap();
        let len = w.path.get_total_length() as f64;
        self.parts.push(Part { c, path: w.path.clone(), len, t0: t, d: PART_MS / self.speed });
    }

    fn next(&mut self) {
        let n = self.cfg.steps.len();
        let c = self.cur.unwrap_or(0);
        if self.embed && c + 1 >= n {
            self.post(&serde_json::json!({"aim": 1, "id": self.cfg.id, "done": 1}));
            self.playing = false;
            return;
        }
        self.go((c + 1) % n);
    }

    fn prev(&mut self) {
        let c = self.cur.unwrap_or(0);
        self.go(c.saturating_sub(1));
    }

    fn toggle_play(&mut self) {
        self.playing = !self.playing;
        self.by_id("bPlay").set_text_content(Some(if self.playing { "❚❚ Pause" } else { "▶ Play" }));
        if self.playing {
            if let Some(c) = self.cur {
                let dur = self.cfg.steps[c].dur;
                if self.elapsed >= dur { self.elapsed = dur - 600.0; }
            }
        }
    }

    fn cycle_speed(&mut self) {
        self.speed = if self.speed == 1.0 { 2.0 } else if self.speed == 2.0 { 0.5 } else { 1.0 };
        self.by_id("bSpd").set_text_content(Some(&format!("{}×", self.speed)));
    }

    fn fit(&self) {
        let iw = self.win.inner_width().ok().and_then(|v| v.as_f64()).unwrap_or(self.cfg.W);
        let ih = self.win.inner_height().ok().and_then(|v| v.as_f64()).unwrap_or(self.cfg.H);
        let s = (iw / self.cfg.W).min(ih / self.fit_h);
        self.stage.style().set_property("transform", &format!("scale({s})")).unwrap();
    }

    /// One animation frame: advance the step clock, fire due events, move particles.
    fn frame(&mut self, t: f64) {
        let dt = (t - self.last_frame).clamp(0.0, 100.0);
        self.last_frame = t;
        let Some(i) = self.cur else { return };
        let st = self.cfg.steps[i].clone();
        self.elapsed += dt * self.speed;
        let e = self.elapsed;
        // particles: one wave every EMIT_MS, flows staggered
        for (j, (a, b)) in st.flows.iter().enumerate() {
            let off = j as f64 * STAGGER_MS;
            if e < off { continue; }
            let due = ((e - off) / EMIT_MS).floor() as u32 + 1;
            while self.spawned[j] < due {
                self.spawned[j] += 1;
                self.spawn(&format!("{a}>{b}"), t);
            }
        }
        // log lines appear and type out
        let log = self.by_id("log");
        for k in 0..self.lines.len() {
            if e < self.lines[k].start { continue; }
            if self.lines[k].el.is_none() {
                let ch = log.children();
                for q in 0..ch.length() { ch.item(q).unwrap().class_list().add_1("old").unwrap(); }
                let ln = self.doc.create_element("div").unwrap();
                ln.set_class_name("ln");
                ln.set_inner_html(&format!("<span class=\"ts\">[{}]</span> <span class=\"who\" style=\"color:{}\">{}</span> <span class=\"m\"></span><span class=\"cursor\"></span>",
                    esc(&st.clock), self.who_color(&self.lines[k].who), esc(&self.lines[k].who)));
                log.append_child(&ln).unwrap();
                self.trim_log();
                self.lines[k].el = Some(ln);
            }
            let total = self.lines[k].msg.chars().count();
            if self.lines[k].typed < total {
                let n = ((((e - self.lines[k].start) / TYPE_MS).floor() as usize) * 3).min(total);
                if n != self.lines[k].typed {
                    self.lines[k].typed = n;
                    let el = self.lines[k].el.clone().unwrap();
                    let part: String = self.lines[k].msg.chars().take(n).collect();
                    if let Ok(Some(m)) = el.query_selector(".m") { m.set_text_content(Some(&part)); }
                    if n >= total { if let Ok(Some(c)) = el.query_selector(".cursor") { c.remove(); } }
                }
            }
        }
        // human gate card
        if st.gate.is_some() {
            if !self.gate_shown && e >= GATE_SHOW_MS {
                self.gate_shown = true;
                self.by_id("gate").class_list().add_1("show").unwrap();
            }
            if !self.gate_picked && e >= GATE_PICK_MS {
                self.gate_picked = true;
                let g = st.gate.as_ref().unwrap();
                let gate = self.by_id("gate");
                if let Ok(Some(o)) = gate.query_selector(&format!(".opt[data-j=\"{}\"]", g.pick)) { o.class_list().add_1("pick").unwrap(); }
                if let Ok(Some(s)) = gate.query_selector(".stamp") { s.class_list().add_1("show").unwrap(); }
            }
        }
        // agents finish just before the step ends
        if !self.done_marked && e >= st.dur - 700.0 {
            self.done_marked = true;
            let mut ids: Vec<String> = st.act.clone();
            for (a, b) in &st.flows { ids.push(a.clone()); ids.push(b.clone()); }
            for id in ids {
                if is_agent(&self.node(&id).kind) {
                    if let Some(s) = self.status_el(&id) { s.set_text_content(Some("✓ done")); }
                }
            }
        }
        // move particles
        let mut keep = Vec::with_capacity(self.parts.len());
        for p in self.parts.drain(..) {
            let u = (t - p.t0) / p.d;
            if u >= 1.0 { p.c.remove(); continue; }
            let ease = if u < 0.5 { 2.0 * u * u } else { 1.0 - (-2.0 * u + 2.0).powi(2) / 2.0 };
            if let Ok(pt) = p.path.get_point_at_length((ease * p.len) as f32) {
                p.c.set_attribute("cx", &pt.x().to_string()).unwrap();
                p.c.set_attribute("cy", &pt.y().to_string()).unwrap();
            }
            p.c.set_attribute("opacity", &(if u > 0.9 { (1.0 - u) * 10.0 } else { 1.0 }).to_string()).unwrap();
            keep.push(p);
        }
        self.parts = keep;
        if self.playing && e >= st.dur { self.next(); }
    }
}

fn with_app(f: impl FnOnce(&mut App)) {
    APP.with(|a| { if let Some(app) = a.borrow_mut().as_mut() { f(app) } });
}

fn on(target: &web_sys::EventTarget, ev: &str, f: impl FnMut(web_sys::Event) + 'static) {
    let c = Closure::<dyn FnMut(web_sys::Event)>::new(f);
    target.add_event_listener_with_callback(ev, c.as_ref().unchecked_ref()).unwrap();
    c.forget();
}

#[wasm_bindgen(start)]
pub fn start() -> Result<(), JsValue> {
    let win = web_sys::window().ok_or("no window")?;
    let doc = win.document().ok_or("no document")?;
    let raw = doc.get_element_by_id("cfg").ok_or("no #cfg")?.text_content().unwrap_or_default();
    let cfg: Cfg = serde_json::from_str(&raw).map_err(|e| JsValue::from_str(&format!("config: {e}")))?;
    let stage: HtmlElement = doc.get_element_by_id("stage").ok_or("no #stage")?.dyn_into()?;
    let params = web_sys::UrlSearchParams::new_with_str(&win.location().search()?)?;
    let embed = params.has("embed");
    if embed { doc.body().unwrap().class_list().add_1("embed")?; }
    let node_ix = cfg.nodes.iter().enumerate().map(|(i, n)| (n.id.clone(), i)).collect();
    let fit_h = if embed { 620.0 } else { cfg.H };
    let gp = doc.create_element("div")?;
    let mut app = App { cfg, win: win.clone(), doc: doc.clone(), stage, gp, node_ix, wires: HashMap::new(), parts: Vec::new(),
        cur: None, elapsed: 0.0, last_frame: now(&win), playing: true, speed: 1.0, embed, fit_h, seen: HashSet::new(),
        seen_agents: HashSet::new(), decisions: 0, mwrites: 0, spawned: Vec::new(), lines: Vec::new(),
        gate_shown: false, gate_picked: false, done_marked: false };
    app.build();
    app.fit();
    let step_q = params.get("step").and_then(|s| s.parse::<usize>().ok());
    match step_q {
        Some(n) if n < app.cfg.steps.len() => {
            app.playing = false;
            app.by_id("bPlay").set_text_content(Some("▶ Play"));
            for j in 0..n { app.apply(j, true); }
            app.cur = Some(n);
            app.apply(n, false);
        }
        _ => { app.kpis(); app.go(0); }
    }
    APP.with(|a| *a.borrow_mut() = Some(app));

    // controls
    let el = |id: &str| -> web_sys::EventTarget { doc.get_element_by_id(id).unwrap().into() };
    on(&el("bPlay"), "click", |_| with_app(|a| a.toggle_play()));
    on(&el("bNext"), "click", |_| with_app(|a| a.next()));
    on(&el("bPrev"), "click", |_| with_app(|a| a.prev()));
    on(&el("bSpd"), "click", |_| with_app(|a| a.cycle_speed()));
    on(&el("dots"), "click", |e| {
        if let Some(t) = e.target().and_then(|t| t.dyn_into::<Element>().ok()) {
            if let Some(i) = t.get_attribute("data-i").and_then(|s| s.parse::<usize>().ok()) { with_app(|a| a.go(i)); }
        }
    });
    on(&doc.clone().into(), "keydown", |e| {
        let k: web_sys::KeyboardEvent = e.dyn_into().unwrap();
        match k.key().as_str() {
            " " => { k.prevent_default(); with_app(|a| a.toggle_play()) }
            "ArrowRight" => with_app(|a| a.next()),
            "ArrowLeft" => with_app(|a| a.prev()),
            _ => {}
        }
    });
    on(&win.clone().into(), "resize", |_| with_app(|a| a.fit()));

    // animation loop
    let f: Rc<RefCell<Option<Closure<dyn FnMut(f64)>>>> = Rc::new(RefCell::new(None));
    let g = f.clone();
    let w2 = win.clone();
    *g.borrow_mut() = Some(Closure::new(move |t: f64| {
        with_app(|a| a.frame(t));
        w2.request_animation_frame(f.borrow().as_ref().unwrap().as_ref().unchecked_ref()).unwrap();
    }));
    win.request_animation_frame(g.borrow().as_ref().unwrap().as_ref().unchecked_ref())?;
    Ok(())
}
