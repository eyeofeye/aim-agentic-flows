#!/usr/bin/env python3
"""Reference builder (Python) for the IRIS AIM solution animations.

Reads data/solutions.json + data/themes.json + templates/, writes:
  OUT/index.html + OUT/AIM_Agentic_*.html          (navy theme)
  OUT/electric/index.html + OUT/electric/*.html    (electric theme, Factory Energy AI look)
  OUT/tv.html                                      (TV mode: all 5 solutions in a loop)
The Rust builder in ../rust/ must produce byte-identical output.
"""
import base64, json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 1680, 960
TOP, BOT = 188, 744
TIER = {"1": "Analyse", "2": "Explain", "3": "Recommend"}

def rnd(v):
    return int(math.floor(v + 0.5))

def tpl(name):
    with open(os.path.join(HERE, "templates", name), encoding="utf-8") as f:
        return f.read()

def fill(t, **kw):
    for k, v in kw.items():
        t = t.replace("{{" + k + "}}", v)
    return t

def dumps(o):
    return json.dumps(o, ensure_ascii=False, separators=(",", ":"))

def short(s, n):
    s = str(s)
    if len(s) <= n:
        return s
    return s[:n - 1].rsplit(" ", 1)[0] + "…"

def column(nodes, x, w, gap=10):
    n = len(nodes)
    h = min(86.0, (BOT - TOP - gap * (n - 1)) / n)
    total = n * h + gap * (n - 1)
    y = TOP + (BOT - TOP - total) / 2
    for nd in nodes:
        nd.update(x=x, y=rnd(y), w=w, h=rnd(h))
        y += h + gap

def file_name(s):
    return "AIM_Agentic_%s_%s.html" % (s["no"], s["name"].replace(" ", "_"))

def build_config(s, sc, pal):
    src = [dict(id="s%d" % i, kind="ot", t=x[0], d=short("%s · %s" % (x[1], x[2]), 78)) for i, x in enumerate(s["sources"])]
    edg = [dict(id="e%d" % i, kind="edge", t=x[0], d=short(x[1], 84)) for i, x in enumerate(s["edge"])]
    plat = [dict(id="ing", kind="data", t="Ingest API", d="mTLS from edge, idempotent upserts, raw landing"),
            dict(id="dq", kind="agent0", t="Data-quality agent", d="Completeness, duplicates, units; odd values to a person"),
            dict(id="ssot", kind="data", t="SSOT · " + s["ingest_extra"][0], d=short(s["ingest_extra"][1] + " · RLS per factory", 76)),
            dict(id="reg", kind="loop", t="Model registry + learning loop", d="Outcome on every row; retrain needs sign-off")]
    ag = [dict(id="orch", kind="orch", t="AIM orchestrator", d="Runs the job, calls agents in order, logs every step")]
    for i, (tier, n, m, g) in enumerate(s["ai"]):
        ag.append(dict(id="a%d" % i, kind="agent", tier=tier, tl=TIER[tier], gate=g, t=n, d=short(m, 74)))
    guard = [dict(id="lim", kind="guard", t="Limits guard", d=short("Signed by PE: " + s["limits"], 80)),
             dict(id="llm", kind="llm", t="LLM gateway", d="Masks confidential + personal fields; Bedrock or local Typhoon"),
             dict(id="pe", kind="pe", t="Process engineer", d="Signs the limits table"),
             dict(id="ie", kind="ie", t="IE expert", d="Validates models, losses and routines")]
    o, wb = sc["owner"], sc["wb"]
    act = [dict(id="owner", kind="owner", t=o[0], d=o[1])]
    act += [dict(id="p%d" % i, kind="app", t=x[0], d=x[1]) for i, x in enumerate(s["apps"])]
    act.append(dict(id="wb", kind="machine" if s["machine_write"] else "wb", t=wb[0], d=wb[1]))
    column(src, 28, 236); column(edg, 290, 214); column(plat, 530, 214)
    column(ag, 770, 262, gap=8); column(guard, 1058, 214); column(act, 1298, 354, gap=8)
    nodes = src + edg + plat + ag + guard + act
    zones = [["FACTORY · SOURCES", "read-only", 28, 236, "ot"], ["FACTORY · CONNECT / EDGE", "outbound only", 290, 214, "edge"],
             ["CLOUD · INGEST + SSOT", "Supabase per factory", 530, 214, "data"], ["CLOUD · AI AGENTS", "FastAPI workers", 770, 262, "agent"],
             ["GUARDRAILS", "limits, LLM, experts", 1058, 214, "guard"], ["PEOPLE + ACTION", "human decides", 1298, 354, "app"]]
    ids = {n["id"] for n in nodes}
    for st in sc["steps"]:
        for a, b in st["flows"]:
            if a not in ids or b not in ids:
                raise ValueError("unknown node in %s: %s>%s" % (s["id"], a, b))
    return dict(id=s["id"], no=s["no"], name=s["name"], pillar=s["pillar"], one=s["one"], run=sc["run"],
                machine=s["machine_write"], writeback=s["writeback"], cadence=s["cadence"], data=s["data_class"],
                nodes=nodes, zones=zones, steps=sc["steps"], gates=[dict(k=g[0], v=g[1]) for g in s["gates"]],
                pal=dict(hex=pal["hex"], tier=pal["tier"]), W=W, H=H)

def render_theme(data, themes, theme, out, links, tools=""):
    pal = themes[theme]
    theme_css = tpl(pal["css_file"]) if pal["css_file"] else ""
    css, page = tpl("base.css"), tpl("page.html")
    with open(os.path.join(HERE, "wasm", "aim_engine.js"), encoding="utf-8") as f:
        glue = f.read()
    with open(os.path.join(HERE, "wasm", "aim_engine_bg.wasm"), "rb") as f:
        b64 = base64.b64encode(f.read()).decode("ascii")
    os.makedirs(out, exist_ok=True)
    cards = []
    for s in data["SOL"]:
        cfg = build_config(s, data["SCEN"][s["id"]], pal)
        html = fill(page, name=s["name"], head=pal["head"], css=css, theme_css=theme_css, cfg=dumps(cfg).replace("</", "<\\/"),
                    mcol=pal["hex"]["machine"] if s["machine_write"] else pal["hex"]["edge"],
                    mnote=" · hold bin" if s["machine_write"] else "", wasm_glue=glue, wasm_b64=b64)
        with open(os.path.join(out, file_name(s)), "w", encoding="utf-8") as f:
            f.write(html)
        cards.append('<a class="card" href="%s"><img src="preview/%s.png" alt=""><div class="c"><span class="p">%s · %s</span><br><b>%s</b><div>%s</div>'
                     '<div style="margin-top:8px;color:#3ee0b8">▶ Open animation</div></div></a>'
                     % (file_name(s), s["id"], s["no"], s["pillar"].upper(), s["name"], s["one"]))
    with open(os.path.join(out, "index.html"), "w", encoding="utf-8") as f:
        f.write(fill(tpl("index.html"), cards="".join(cards), links=links, tools=tools))

def render_tv(data, themes, out):
    sols = []
    for s in data["SOL"]:
        sc = data["SCEN"][s["id"]]
        sols.append(dict(id=s["id"], no=s["no"], name=s["name"], pillar=s["pillar"], one=s["one"],
                         owner=sc["owner"][0], owner_what=sc["owner"][1], cadence=s["cadence"], writeback=s["writeback"],
                         machine=s["machine_write"], steps=len(sc["steps"]), ms=sum(st["dur"] for st in sc["steps"]),
                         file="electric/" + file_name(s)))
    with open(os.path.join(out, "tv.html"), "w", encoding="utf-8") as f:
        f.write(fill(tpl("tv.html"), head=themes["electric"]["head"], sols=dumps(sols)))

LINKS_ROOT = '<a class="lk" href="tv.html">▶ TV mode (all 5 in a loop)</a><a class="lk" href="electric/index.html">Electric theme</a>'
LINKS_ELEC = '<a class="lk" href="../tv.html">▶ TV mode (all 5 in a loop)</a><a class="lk" href="../index.html">Navy theme</a>'
TOOLS_ROOT = ('<div class="k" style="margin-top:32px">IRIS AIM · TOOLS</div>'
              '<p class="s">Static planning tools for factory AI readiness and process diagnostics.</p>'
              '<div class="links">'
              '<a class="lk" href="./tools/readiness-card/">Tool 1: AI Readiness for Factory Card</a>'
              '<a class="lk" href="./tools/process-diagnostic/">Tool 2: Process Diagnostic Plan</a>'
              '</div>')
TOOLS_ELEC = ""

def main(out):
    with open(os.path.join(HERE, "data", "solutions.json"), encoding="utf-8") as f:
        data = json.load(f)
    with open(os.path.join(HERE, "data", "themes.json"), encoding="utf-8") as f:
        themes = json.load(f)
    render_theme(data, themes, "navy", out, LINKS_ROOT, TOOLS_ROOT)
    render_theme(data, themes, "electric", os.path.join(out, "electric"), LINKS_ELEC, TOOLS_ELEC)
    render_tv(data, themes, out)
    print("built", out)

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, ".."))
