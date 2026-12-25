/* ==========================================================================
   IRIS AIM Tool 2 — Process Diagnostic Plan & CEO-Ready Report
   Vanilla JS (no dependencies, opens cleanly from file://)
   ========================================================================== */
(function () {
  "use strict";

  var D = window.IRIS_DIAGNOSTIC_DATA || {};
  var ROUTES = D.ROUTES || [];
  var STORE_KEY = "iris_aim_t2_state_v01";

  var state = loadState();

  function defaultState() {
    return {
      route: "t01-intake",
      mode: "sample", // "sample" | "blank"
      t02Variant: "2day", // "2day" | "1day"
      t02Gate: {},
      t05Verdict: "conditional", // "go" | "conditional" | "defer" | "stop"
      t05Lab1Tier: "light_green", // "dark_green" | "light_green" | "yellow" | "red" | "none"
      fields: {},
      t04Status: {}, // domain code -> Y/Partial/N/na override
      extraStations: 0,
      extraLosses: 0,
      extraMachines: 0
    };
  }

  function loadState() {
    var base = defaultState();
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          for (var k in base) {
            if (Object.prototype.hasOwnProperty.call(parsed, k)) base[k] = parsed[k];
          }
        }
      }
    } catch (_e) { /* localStorage disabled on file:// */ }
    return base;
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (_e) { /* ignore */ }
  }

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isSample() { return state.mode === "sample"; }

  function val(key, sampleVal) {
    if (Object.prototype.hasOwnProperty.call(state.fields, key)) return state.fields[key];
    return isSample() ? (sampleVal == null ? "" : String(sampleVal)) : "";
  }

  function eqBadge(code) {
    var c = (code || "E").toUpperCase();
    var map = {
      M: { cls: "badge--eq-M", txt: "M · Measured" },
      R: { cls: "badge--eq-R", txt: "R · Recorded" },
      E: { cls: "badge--eq-E", txt: "E · Estimated" }
    };
    var info = map[c] || map.E;
    return '<span class="badge ' + info.cls + '">' + info.txt + "</span>";
  }

  function eqLegendBar() {
    return (
      '<div class="eq-legend" role="note" aria-label="คำอธิบายระดับคุณภาพหลักฐาน">' +
        '<strong>Evidence Quality (EQ):</strong>' +
        '<span class="eq-legend-item">' + eqBadge("M") + " วัดตรงจากเครื่องจักร/เซนเซอร์</span>" +
        '<span class="eq-legend-item">' + eqBadge("R") + " บันทึกจากเอกสาร/ระบบโรงงาน</span>" +
        '<span class="eq-legend-item">' + eqBadge("E") + " ประมาณการ/สัมภาษณ์หน้างาน</span>" +
      "</div>"
    );
  }

  function inputHtml(key, sampleVal, opts) {
    opts = opts || {};
    var v = val(key, sampleVal);
    var cls = "input" + (opts.compact ? " input--compact" : "") + (opts.cls ? " " + opts.cls : "");
    var ph = opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : "";
    var lbl = opts.aria ? ' aria-label="' + esc(opts.aria) + '"' : "";
    var id = opts.id ? ' id="' + esc(opts.id) + '"' : "";
    return '<input type="' + (opts.type || "text") + '"' + id + ' class="' + cls + '" data-field="' + esc(key) + '" value="' + esc(v) + '"' + ph + lbl + ">";
  }

  function textareaHtml(key, sampleVal, opts) {
    opts = opts || {};
    var v = val(key, sampleVal);
    var cls = "textarea has-print-mirror" + (opts.compact ? " textarea--compact" : "");
    var rows = opts.rows || 2;
    var ph = opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : "";
    var lbl = opts.aria ? ' aria-label="' + esc(opts.aria) + '"' : "";
    var mirror = '<div class="print-val" data-mirror="' + esc(key) + '">' + esc(v || " ") + "</div>";
    return '<textarea class="' + cls + '" rows="' + rows + '" data-field="' + esc(key) + '"' + ph + lbl + ">" + esc(v) + "</textarea>" + mirror;
  }

  function selectHtml(key, options, sampleVal, opts) {
    opts = opts || {};
    var cur = val(key, sampleVal);
    var cls = "select" + (opts.compact ? " select--compact" : "") + (opts.cls ? " " + opts.cls : "");
    var lbl = opts.aria ? ' aria-label="' + esc(opts.aria) + '"' : "";
    var extra = opts.extraAttr ? " " + opts.extraAttr : "";
    var out = '<select class="' + cls + '" data-field="' + esc(key) + '"' + lbl + extra + ">";
    if (!cur && opts.blankFirst !== false) {
      out += '<option value="" selected>— เลือก —</option>';
    }
    for (var i = 0; i < options.length; i++) {
      var o = typeof options[i] === "string" ? { value: options[i], label: options[i] } : options[i];
      out += '<option value="' + esc(o.value) + '"' + (cur === o.value ? " selected" : "") + ">" + esc(o.label) + "</option>";
    }
    return out + "</select>";
  }

  function checkboxHtml(key, defaultChecked, opts) {
    opts = opts || {};
    var checked = Object.prototype.hasOwnProperty.call(state.fields, key)
      ? !!state.fields[key]
      : (isSample() ? !!defaultChecked : false);
    var lbl = opts.aria ? ' aria-label="' + esc(opts.aria) + '"' : "";
    var extra = opts.extraAttr ? " " + opts.extraAttr : "";
    return '<input type="checkbox" data-check="' + esc(key) + '"' + (checked ? " checked" : "") + lbl + extra + ">";
  }

  function fieldWrap(label, control, fullWidth) {
    var style = fullWidth ? ' style="grid-column:1 / -1;"' : "";
    return '<label class="field"' + style + '><span class="field-label">' + esc(label) + "</span>" + control + "</label>";
  }

  function docHeader(code, kicker, titleTh, titleEn, metaRows) {
    var stampCls = isSample() ? "doc-stamp--sample" : "doc-stamp--blank";
    var stampTxt = isSample() ? "ข้อมูลตัวอย่าง / Sample data" : "ฟอร์มเปล่าสำหรับกรอก / Blank template";
    var metaHtml = (metaRows || []).map(function (r) {
      return '<div class="doc-stamp">' + esc(r) + "</div>";
    }).join("");
    return (
      '<header class="doc-header">' +
        '<div class="doc-header-main">' +
          '<div class="doc-kicker">' + esc(kicker) + "</div>" +
          '<h1 class="doc-title">' + esc(titleTh) + "</h1>" +
          '<div class="doc-title-en">' + esc(code + " · " + titleEn) + "</div>" +
        "</div>" +
        '<div class="doc-header-meta">' +
          '<div class="doc-stamp ' + stampCls + '">' + stampTxt + "</div>" +
          metaHtml +
        "</div>" +
      "</header>"
    );
  }

  function sectionHead(num, title, sub, rightHtml) {
    return (
      '<div class="section-head">' +
        "<div>" +
          '<h2 class="section-title"><span class="section-num">' + esc(num) + "</span>" + esc(title) + "</h2>" +
          (sub ? '<p class="section-sub">' + esc(sub) + "</p>" : "") +
        "</div>" +
        (rightHtml ? "<div>" + rightHtml + "</div>" : "") +
      "</div>"
    );
  }

  function showToast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.hidden = true; }, 2200);
  }

  function autoGrow(el) {
    if (!el || el.tagName !== "TEXTAREA") return;
    el.style.height = "auto";
    el.style.height = Math.max(34, el.scrollHeight + 2) + "px";
  }

  function syncAllMirrors() {
    var areas = document.querySelectorAll("textarea[data-field]");
    for (var i = 0; i < areas.length; i++) {
      var ta = areas[i];
      autoGrow(ta);
      var key = ta.getAttribute("data-field");
      var m = document.querySelector('.print-val[data-mirror="' + CSS.escape(key) + '"]');
      if (m) m.textContent = ta.value || " ";
    }
  }

  /* ========================================================================
     TEMPLATE 01 — Pre-Visit Intake
     ======================================================================== */
  function renderT01() {
    var M = D.SAMPLE_META || {};
    var dataPrepRows = (D.T01_DATA_PREP || []).map(function (r) {
      return (
        "<tr>" +
          '<td class="col-code">' + esc(r.id) + "</td>" +
          "<td><strong>" + esc(r.label) + '</strong><br><small style="color:var(--iris-text-muted)">SSOT: ' + esc(r.code) + "</small></td>" +
          "<td>" + selectHtml("t01_dp_ex_" + r.id, [{ value: "Y", label: "มี (Y)" }, { value: "Partial", label: "บางส่วน" }, { value: "N", label: "ไม่มี (N)" }], r.exists, { compact: true, aria: r.label + " สถานะ" }) + "</td>" +
          "<td>" + inputHtml("t01_dp_wh_" + r.id, r.where, { compact: true, ph: "ระบบ/โฟลเดอร์", aria: "ที่เก็บ " + r.id }) + "</td>" +
          "<td>" + inputHtml("t01_dp_pd_" + r.id, r.period, { compact: true, ph: "เช่น 12 เดือน", aria: "ช่วงเวลา " + r.id }) + "</td>" +
          "<td>" + inputHtml("t01_dp_ow_" + r.id, r.owner, { compact: true, ph: "บทบาทผู้ดูแล", aria: "ผู้ดูแล " + r.id }) + "</td>" +
          "<td>" + selectHtml("t01_dp_sh_" + r.id, [{ value: "pre", label: "ส่งก่อนมา" }, { value: "view", label: "ดูหน้างาน" }, { value: "na", label: "ยังไม่พร้อม" }], r.share, { compact: true, aria: "การแบ่งปัน " + r.id }) + "</td>" +
        "</tr>"
      );
    }).join("");

    var sysRows = (D.T01_SYSTEMS || []).map(function (r, idx) {
      return (
        "<tr>" +
          "<td><strong>" + esc(r.name) + "</strong></td>" +
          '<td class="col-center">' + selectHtml("t01_sys_u_" + idx, [{ value: "Y", label: "ใช้" }, { value: "N", label: "ไม่ใช้" }, { value: "Partial", label: "บางส่วน" }], r.used, { compact: true, aria: r.name + " การใช้งาน" }) + "</td>" +
          "<td>" + inputHtml("t01_sys_p_" + idx, r.product, { compact: true, ph: "ชื่อระบบ/รุ่น", aria: r.name + " รุ่น" }) + "</td>" +
          "<td>" + inputHtml("t01_sys_l_" + idx, r.onLine, { compact: true, ph: "ระดับการใช้บนไลน์", aria: r.name + " บนไลน์" }) + "</td>" +
          "<td>" + inputHtml("t01_sys_o_" + idx, r.owner, { compact: true, ph: "ฝ่าย/บทบาท", aria: r.name + " ผู้ดูแล" }) + "</td>" +
        "</tr>"
      );
    }).join("");

    var attRows = (D.T01_ATTENDEES || []).map(function (r, idx) {
      return (
        "<tr>" +
          "<td><strong>" + esc(r.role) + "</strong></td>" +
          "<td>" + esc(r.when) + "</td>" +
          '<td class="col-center">' + esc(r.duration) + "</td>" +
          "<td>" + inputHtml("t01_att_" + idx, r.sampleName, { compact: true, ph: "ชื่อย่อ/บทบาท (ไม่ต้องส่งรายชื่อส่วนตัว)", aria: r.role }) + "</td>" +
        "</tr>"
      );
    }).join("");

    var docRows = (D.T01_DOCS || []).map(function (r) {
      return (
        "<tr>" +
          '<td class="col-code">' + esc(r.id) + "</td>" +
          "<td><strong>" + esc(r.name) + '</strong> <small style="color:var(--iris-text-muted)">(' + esc(r.code) + ")</small></td>" +
          "<td>" + selectHtml("t01_doc_av_" + r.id, [{ value: "Y", label: "มี" }, { value: "Partial", label: "บางส่วน" }, { value: "N", label: "ไม่มี" }], r.avail, { compact: true, aria: r.name + " มีหรือไม่" }) + "</td>" +
          "<td>" + selectHtml("t01_doc_cp_" + r.id, [{ value: "copy", label: "ส่งสำเนาได้" }, { value: "view", label: "ดูหน้างานอย่างเดียว" }, { value: "na", label: "ไม่สะดวก" }], r.copy, { compact: true, aria: r.name + " เงื่อนไข" }) + "</td>" +
        "</tr>"
      );
    }).join("");

    return (
      docHeader("T01", "AIM LAB 2 · PRE-VISIT INTAKE", "แบบสอบถามเตรียมข้อมูลก่อนลงหน้างาน", "Pre-Visit Intake Form", [
        "เวอร์ชัน: v0.1 Draft",
        "สำหรับผู้ประสานงานโรงงาน"
      ]) +

      '<div class="callout callout--warn">' +
        "<strong>หมายเหตุ PDPA และการรักษาความลับ:</strong> กรุณาระบุเฉพาะ <strong>บทบาท/ตำแหน่งงาน</strong> ไม่ต้องส่งรายชื่อพนักงานทั้งหมดหรือข้อมูลส่วนบุคคลที่มีความอ่อนไหว และไม่ต้องส่งรหัสผ่าน/API key ระบบใด ๆ " +
        "(สำหรับ ERP ใช้การส่งออกไฟล์ด้วยมือเท่านั้นตามกฎ <strong>R1</strong>)" +
      "</div>" +

      '<div class="meta-grid meta-grid--4">' +
        fieldWrap("สถานะ NDA", selectHtml("t01_nda_status", [{ value: "signed", label: "ลงนามแล้ว (Signed)" }, { value: "pending", label: "รอดำเนินการ (Pending)" }, { value: "na", label: "ยังไม่เริ่ม" }], M.ndaStatus, { compact: true })) +
        fieldWrap("วันที่ลงนาม NDA", inputHtml("t01_nda_date", M.ndaDate, { type: "date", compact: true })) +
        fieldWrap("วันลงพื้นที่ (ตัวเลือกที่ 1)", inputHtml("t01_opt1", M.optionDate1, { compact: true, ph: "เช่น 10–11 ก.พ. 2027" })) +
        fieldWrap("วันลงพื้นที่ (ตัวเลือกที่ 2)", inputHtml("t01_opt2", M.optionDate2, { compact: true, ph: "วันสำรอง" })) +
      "</div>" +

      '<section class="section-block">' +
        sectionHead("§1", "ภาพรวมโรงงาน (Plant Overview)", "ข้อมูลบริบทพื้นฐานของสถานประกอบการและกำลังการผลิต") +
        '<div class="field-grid">' +
          fieldWrap("ชื่อบริษัท (Placeholder ได้)", inputHtml("t01_company", M.company, { ph: "ชื่อบริษัท / โรงงาน" })) +
          fieldWrap("เลขนิติบุคคล (ถ้าต้องการระบุ)", inputHtml("t01_juristic", M.juristicId, { ph: "0-0000-00000-00-0" })) +
          fieldWrap("ชื่อโรงงาน / รหัสไซต์", inputHtml("t01_plant", M.plant, { ph: "เช่น Plant A (PLT-01)" })) +
          fieldWrap("จังหวัดที่ตั้ง", inputHtml("t01_province", M.province, { ph: "เช่น สมุทรปราการ" })) +
          fieldWrap("กลุ่มอุตสาหกรรม (A1–A4)", selectHtml("t01_industry", [
            { value: "อาหารและสินค้าอุปโภคบริโภค (A4 Consumer Goods)", label: "A4 — อาหารและสินค้าอุปโภคบริโภค" },
            { value: "โลหะ/ชิ้นส่วน (A1 Metal)", label: "A1 — โลหะและชิ้นส่วน" },
            { value: "พลาสติก/บรรจุภัณฑ์ (A2 Plastics)", label: "A2 — พลาสติกและบรรจุภัณฑ์" },
            { value: "เคมี/สี/ยา (A3 Process/Chem)", label: "A3 — กระบวนการต่อเนื่อง/เคมี" }
          ], M.industry)) +
          fieldWrap("ประเภทกระบวนการผลิต", selectHtml("t01_ptype", [{ value: "discrete", label: "Discrete (ประกอบเป็นชิ้น)" }, { value: "batch", label: "Batch (เป็นรุ่น)" }, { value: "continuous", label: "Continuous (ต่อเนื่อง)" }, { value: "mixed", label: "Mixed (ผสมผสาน)" }], M.processType)) +
          fieldWrap("ช่วงรายได้ต่อปี (โดยประมาณ)", selectHtml("t01_rev", [{ value: "lt100", label: "น้อยกว่า 100 ล้านบาท" }, { value: "100_500", label: "100–500 ล้านบาท" }, { value: "gt500", label: "มากกว่า 500 ล้านบาท" }], M.revenueBand)) +
          fieldWrap("ผลิตเองในโรงงาน (In-house)", selectHtml("t01_inhouse", [{ value: "yes", label: "ใช่ — มีไลน์ผลิตเอง" }, { value: "partial", label: "บางส่วน (มีจ้างผลิต)" }], M.inHouse)) +
          fieldWrap("จำนวนไลน์และกะทำงาน", inputHtml("t01_lines", M.linesAndShifts, { ph: "เช่น 4 ไลน์ · 2 กะ/วัน" })) +
          fieldWrap("มาตรฐาน/ใบรับรองที่มี", inputHtml("t01_certs", M.certifications, { ph: "ISO 9001, GMP, HACCP..." })) +
          fieldWrap("แผนหยุดซ่อมบำรุงล่วงหน้า", inputHtml("t01_shutdown", M.shutdowns, { ph: "เดือน/จำนวนวัน" }), true) +
        "</div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§2", "ขอบเขตไลน์และปัญหาหลัก (Line Scope & Pain Points)", "เลือก 1 ไลน์ผลิตหลักที่จะใช้ตรวจวินิจฉัยหน้างาน") +
        '<div class="field-grid">' +
          fieldWrap("ชื่อไลน์ผลิตเป้าหมาย", inputHtml("t01_line_name", M.lineName, { ph: "เช่น ไลน์บรรจุ L-02" })) +
          fieldWrap("รหัสไลน์ (Line ID)", inputHtml("t01_line_id", M.lineId, { ph: "LINE-02" })) +
          fieldWrap("กลุ่ม SKU / กำลังผลิตมาตรฐาน", inputHtml("t01_sku", "เครื่องดื่ม/ของเหลวขวด 250–500 มล. · 18 SKU · Nominal 120 ขวด/นาที", { ph: "SKU และอัตราผลิต" })) +
          fieldWrap("จำนวนสถานีและพนักงานต่อกะ", inputHtml("t01_crew", "6 สถานีหลัก (S1–S6) · 8 คน/กะ", { ph: "จำนวนสถานี / คนต่อกะ" })) +
          fieldWrap("ปัญหาหลัก 2 อันดับแรกที่ต้องการแก้", textareaHtml("t01_pains", "1) เครื่องบรรจุหลัก (S3) หยุดบ่อยโดยสาเหตุถูกจดเป็น 'อื่นๆ' สูงถึง ~38%\n2) ปริมาณของเสียและ Overfill รอบเปลี่ยนรุ่น SKU สูงกว่าเกณฑ์เป้าหมาย", { rows: 2 }), true) +
          fieldWrap("คอขวดที่คาดไว้ (Suspected Bottleneck) และ KPI ที่ติดตามอยู่", textareaHtml("t01_bottleneck", "คาดว่าเป็นสถานี S3 (Rotary Filler) · ปัจจุบันติดตาม OEE รายเดือนบน Excel, ยอดผลิตดี/ชม., ของเสียรายกะ และแจ้งซ่อมผ่านกลุ่มแชต", { rows: 2 }), true) +
        "</div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§3", "ผลประเมินความพร้อมเดิม (ถ้ามี)", "เชื่อมโยงกับ Lab 1 AI Readiness Card หรือเครื่องมือประเมินอื่น") +
        '<div class="meta-grid meta-grid--3">' +
          fieldWrap("เคยผ่าน Lab 1 AI Readiness Card หรือไม่", selectHtml("t01_has_lab1", [{ value: "yes", label: "ใช่ — มีผลจาก Lab 1" }, { value: "no", label: "ยังไม่มี" }, { value: "other", label: "ใช้เครื่องมืออื่น (เช่น i4.0 CheckUp)" }], "yes", { compact: true })) +
          fieldWrap("ระดับสีจาก Lab 1 (ถ้ามี)", selectHtml("t01_lab1_tier", [{ value: "dark_green", label: "Dark Green (เขียวเข้ม)" }, { value: "light_green", label: "Light Green (เขียวอ่อน)" }, { value: "yellow", label: "Yellow (เหลือง)" }, { value: "red", label: "Red (แดง)" }, { value: "na", label: "ไม่มีผล" }], "light_green", { compact: true })) +
          fieldWrap("หมายเหตุผลประเมินเดิม", inputHtml("t01_lab1_note", "จุดแข็ง: มีข้อมูล Excel ย้อนหลัง 12 เดือน · ช่องว่าง: ขาด Historian", { compact: true, ph: "สรุปสั้น ๆ" })) +
        "</div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§4", "รายการข้อมูลที่ควรเตรียม (Data to Prepare)", "12 รายการหลักเพื่อใช้คำนวณต้นทุนความสูญเสียและความพร้อมข้อมูล") +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th class="col-code">ข้อ</th><th>รายการข้อมูล</th><th style="width:110px">สถานะ</th><th>ที่เก็บ / ระบบ</th><th style="width:115px">ช่วงเวลา</th><th>ผู้ดูแล (บทบาท)</th><th style="width:120px">การแบ่งปัน</th></tr></thead>' +
          "<tbody>" + dataPrepRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§5", "ภาพรวมระบบดิจิทัลและเอกสาร (Systems Overview)", "บริบท L0 ของโรงงาน — กฎ R1: ERP ใช้การส่งออกไฟล์ด้วยมือเท่านั้น") +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>ประเภทระบบ</th><th class="col-center" style="width:92px">ใช้งาน</th><th>ชื่อระบบ / รุ่น</th><th>ระดับใช้งานบนไลน์</th><th>ผู้ดูแล (ฝ่าย)</th></tr></thead>' +
          "<tbody>" + sysRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§6", "ความพร้อมด้าน IT / เครือข่าย และความปลอดภัย (Rule R2)", "ไม่ขอเปิดพอร์ตเข้าโรงงานโดยพลการ — สำรวจเพื่อวางแผน Architecture รอบถัดไป") +
        '<div class="field-grid">' +
          fieldWrap("การแยกเครือข่าย IT / OT", selectHtml("t01_itot", [{ value: "partial", label: "แยกบางส่วน (VLAN/Switch)" }, { value: "strict", label: "แยกเด็ดขาด (Air-gapped OT)" }, { value: "flat", label: "วงเดียวกัน / ยังไม่ชัด" }], "partial")) +
          fieldWrap("นโยบาย Cloud / ถิ่นที่ตั้งข้อมูล (Data Residency)", selectHtml("t01_cloud", [{ value: "th", label: "อนุญาต Cloud ในประเทศไทยเท่านั้น" }, { value: "local", label: "ต้องติดตั้ง On-Premise / Local หลัง UAT" }, { value: "global", label: "อนุญาต Cloud มาตรฐาน (Region APAC)" }], "th")) +
          fieldWrap("ความพร้อมใช้ IRIS Cloud ช่วง Pre-UAT (ทดสอบ)", selectHtml("t01_preuat", [{ value: "yes", label: "ยินดีใช้ข้อมูลส่งออกบน IRIS Cloud (Pre-UAT)" }, { value: "cond", label: "มีเงื่อนไข (ต้องไม่ระบุชื่อลูกค้า/สูตร)" }, { value: "no", label: "ไม่สะดวก" }], "cond")) +
          fieldWrap("ช่องทางส่งไฟล์ที่ฝ่าย IT อนุญาต", inputHtml("t01_transfer", "Secure folder / Encrypted ZIP ผ่านผู้ประสานงาน IT (ห้ามเสียบ USB ไม่ตรวจไวรัส)", { ph: "เช่น SFTP, Shared Drive" })) +
        "</div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§7", "ความปลอดภัย หน้างาน และสิทธิ์ถ่ายภาพ (Safety, PPE & Photo Rules)") +
        '<div class="field-grid">' +
          fieldWrap("อุปกรณ์ PPE & กฎสุขอนามัย (GMP/HACCP)", inputHtml("t01_ppe", "หมวกคลุมผม, เสื้อกาวน์, รองเท้านิรภัย, ห้ามใส่เครื่องประดับในโซนบรรจุ", { ph: "รายการ PPE ที่ต้องเตรียม" })) +
          fieldWrap("ข้อกำหนดการถ่ายภาพบนไลน์", selectHtml("t01_photo_rule", [{ value: "review", label: "ถ่ายได้เฉพาะเครื่องจักร/ไลน์ และให้ตรวจลบรูปก่อนกลับ" }, { value: "escort", label: "ต้องให้เจ้าหน้าที่ถ่ายให้ตามจุดที่ระบุ" }, { value: "no", label: "ห้ามถ่ายภาพ (ใช้การสเก็ตช์เท่านั้น)" }], "review")) +
          fieldWrap("พื้นที่หวงห้าม / ต้องมี Escort ตลอดเวลา", inputHtml("t01_restricted", "ห้องผสมสูตรลับ (งดเข้า/ไม่เก็บสูตร) และตู้ไฟฟ้าแรงสูง HV", { ph: "ระบุพื้นที่จำกัด" }), true) +
        "</div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§8", "ผู้เข้าร่วมสัมภาษณ์ที่ขอความร่วมมือ (Requested Attendees)", "ระบุเฉพาะบทบาทและช่วงเวลาที่ต้องการ") +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>บทบาท</th><th>ช่วงเวลา</th><th class="col-center" style="width:100px">ระยะเวลา</th><th style="width:240px">ผู้แทน (ชื่อย่อ/บทบาท)</th></tr></thead>' +
          "<tbody>" + attRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§9", "เอกสารอ้างอิงที่ขอตรวจดู (Requested Documents)", "10 รายการหลัก — ส่งสำเนาหรือขอดูหน้างานตามความเหมาะสม") +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th class="col-code">ข้อ</th><th>เอกสาร</th><th style="width:110px">สถานะ</th><th style="width:165px">เงื่อนไข</th></tr></thead>' +
          "<tbody>" + docRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§10", "การประสานงานหน้างานและการส่งแบบฟอร์ม (Logistics & Sign-off)") +
        '<div class="field-grid">' +
          fieldWrap("บทบาทผู้ประสานงานหลักของโรงงาน", inputHtml("t01_contact_role", M.contactRole, { ph: "เช่น Plant Manager" })) +
          fieldWrap("ช่องทางติดต่อ (Placeholder ได้)", inputHtml("t01_contact_phone", M.contactPhone, { ph: "โทร / อีเมล" })) +
          fieldWrap("ห้องประชุม / จุดลงทะเบียน / ที่จอดรถ", inputHtml("t01_logistics", "อาคารสำนักงานชั้น 2 ห้อง Meeting B · ลงทะเบียนป้อม รปภ. ประตู 1 ก่อน 07:50 น.", { ph: "จุดนัดพบ" })) +
          fieldWrap("วันที่ส่งคืนแบบฟอร์ม", inputHtml("t01_date_ret", M.dateReturned, { type: "date" })) +
        "</div>" +
      "</section>"
    );
  }

  /* ========================================================================
     TEMPLATE 02 — Site Visit Runbook (1–2 Days)
     ======================================================================== */
  function computeGateStatus() {
    var items = D.T02_P0_GATE || [];
    var hardFail = false;
    var anyUnchecked = false;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var key = "t02_gate_" + it.id;
      var checked = Object.prototype.hasOwnProperty.call(state.fields, key)
        ? !!state.fields[key]
        : (isSample() ? !!it.checked : false);
      if (!checked) {
        anyUnchecked = true;
        if (it.hardGate) hardFail = true;
      }
    }
    if (hardFail) return { cls: "gate-status-bar--nogo", label: "NO-GO — พบเกณฑ์บังคับ (Hard Gate #1, 2, 4, 5) ยังไม่ผ่าน ห้ามออกเดินทางลงพื้นที่" };
    if (anyUnchecked) return { cls: "gate-status-bar--hold", label: "HOLD / CHECK — เกณฑ์บังคับผ่านครบ แต่ยังมีรายการรองรอตรวจสอบก่อนวันเดินทาง" };
    return { cls: "gate-status-bar--go", label: "GO — ผ่าน P0 Pre-Visit Gate ครบทุกรายการ พร้อมลงพื้นที่หน้างาน" };
  }

  function renderT02() {
    var M = D.SAMPLE_META || {};
    var is1Day = state.t02Variant === "1day";
    var gate = computeGateStatus();

    var teamRows = (D.T02_TEAM || []).map(function (r, idx) {
      return (
        "<tr>" +
          "<td><strong>" + esc(r.role) + "</strong></td>" +
          "<td>" + inputHtml("t02_team_" + idx, r.sampleName, { compact: true, ph: "ชื่อ/รหัสผู้รับผิดชอบ", aria: r.role }) + "</td>" +
          "<td>" + esc(r.owns) + "</td>" +
          '<td class="col-center">' + esc(r.days) + "</td>" +
        "</tr>"
      );
    }).join("");

    var gateRows = (D.T02_P0_GATE || []).map(function (r) {
      return (
        '<tr class="' + (r.hardGate ? "row-gate" : "") + '">' +
          '<td class="col-code">' + esc(r.id) + "</td>" +
          '<td class="col-center"><div class="cell-checkbox">' + checkboxHtml("t02_gate_" + r.id, r.checked, { aria: "Gate " + r.id, extraAttr: 'data-gate-refresh="1"' }) + "</div></td>" +
          "<td>" + esc(r.text) + (r.hardGate ? ' <span class="badge badge--nogo">Hard Gate</span>' : "") + "</td>" +
          '<td style="width:180px">' + inputHtml("t02_gate_note_" + r.id, r.checked ? "ตรวจสอบแล้ว (T−2)" : "", { compact: true, ph: "หลักฐาน/หมายเหตุ", aria: "หมายเหตุข้อ " + r.id }) + "</td>" +
        "</tr>"
      );
    }).join("");

    function schedRows(list, prefix) {
      return (list || []).map(function (r, idx) {
        return (
          "<tr>" +
            '<td class="col-code" style="white-space:nowrap">' + esc(r.time) + "</td>" +
            "<td>" + esc(r.activity) + "</td>" +
            "<td>" + esc(r.lead) + "</td>" +
            "<td>" + esc(r.plant) + "</td>" +
            '<td class="col-center">' + esc(r.ref) + "</td>" +
            "<td>" + inputHtml(prefix + "_out_" + idx, r.out, { compact: true, ph: "ผลลัพธ์/ไฟล์", aria: "ผลลัพธ์ " + r.time }) + "</td>" +
          "</tr>"
        );
      }).join("");
    }

    var arrivalRows = (D.T02_ARRIVAL || []).map(function (r) {
      return (
        "<tr>" +
          '<td class="col-code">' + esc(r.id) + "</td>" +
          "<td>" + esc(r.label) + "</td>" +
          '<td class="col-center"><div class="cell-checkbox">' + checkboxHtml("t02_arr_d1_" + r.id, r.d1, { aria: "Day 1 " + r.label }) + "</div></td>" +
          (!is1Day ? '<td class="col-center"><div class="cell-checkbox">' + checkboxHtml("t02_arr_d2_" + r.id, r.d2, { aria: "Day 2 " + r.label }) + "</div></td>" : "") +
        "</tr>"
      );
    }).join("");

    var interviewCards = (D.T02_INTERVIEWS || []).map(function (c, idx) {
      var prompts = (c.prompts || []).map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("");
      return (
        '<div class="interview-card">' +
          '<div class="interview-card-head">' +
            "<h4>" + esc(c.role) + "</h4>" +
            '<span class="badge badge--neutral">' + esc(c.duration) + "</span>" +
          "</div>" +
          '<div style="font-size:0.72rem;color:var(--iris-text-muted)">อ้างอิงบันทึก: ' + esc(c.target) + "</div>" +
          "<ol>" + prompts + "</ol>" +
          textareaHtml("t02_int_" + idx, idx === 0 ? "ผู้บริหารระบุ Downtime S3 และ Overfill เป็น Top 2 · เน้นโครงการที่ไม่ลดคนแต่เพิ่มผลผลิตดีต่อกะ" : "", { compact: true, rows: 2, ph: "บันทึกประเด็นสำคัญหน้างาน...", aria: "บันทึกสัมภาษณ์ " + c.role }) +
        "</div>"
      );
    }).join("");

    var exitRows = (D.T02_EXIT || []).map(function (r) {
      return (
        "<tr>" +
          '<td class="col-code">' + esc(r.id) + "</td>" +
          '<td class="col-center"><div class="cell-checkbox">' + checkboxHtml("t02_exit_" + r.id, r.checked, { aria: "Exit " + r.id }) + "</div></td>" +
          "<td>" + esc(r.text) + "</td>" +
        "</tr>"
      );
    }).join("");

    return (
      docHeader("T02", "AIM LAB 2 · FIELD RUNBOOK", "แผนและเช็กลิสต์การลงพื้นที่หน้างาน", "Site Visit Runbook (1–2 Days)", [
        "รูปแบบ: " + (is1Day ? "1-Day Compact" : "2-Day Standard"),
        "Read-Only On-Site Protocol"
      ]) +

      '<div class="variant-bar">' +
        '<div><strong>เลือกรูปแบบการลงพื้นที่ (Visit Variant):</strong> <span style="font-size:0.8rem;color:var(--iris-text-muted)">สลับดูตาราง 2 วันมาตรฐาน หรือ 1 วันแบบกระชับ</span></div>' +
        '<div class="segmented-toggle" role="group" aria-label="สลับรูปแบบตารางลงพื้นที่">' +
          '<button type="button" class="seg-btn' + (!is1Day ? " is-active" : "") + '" data-variant="2day" aria-pressed="' + (!is1Day) + '">2-Day Standard</button>' +
          '<button type="button" class="seg-btn' + (is1Day ? " is-active" : "") + '" data-variant="1day" aria-pressed="' + is1Day + '">1-Day Compact</button>' +
        "</div>" +
      "</div>" +

      '<div class="meta-grid meta-grid--4">' +
        fieldWrap("โรงงาน / รหัสไซต์", inputHtml("t02_plant", M.plant + " (" + M.plantId + ")", { compact: true })) +
        fieldWrap("ไลน์ผลิตเป้าหมาย", inputHtml("t02_line", M.lineName, { compact: true })) +
        fieldWrap("วันที่ลงพื้นที่", inputHtml("t02_dates", is1Day ? "10 ก.พ. 2027 (1 วัน)" : M.visitDates, { compact: true })) +
        fieldWrap("สถานะ T01 Pre-Visit", selectHtml("t02_t01", [{ value: "received", label: "ได้รับแล้ว" }, { value: "partial", label: "บางส่วน" }, { value: "pending", label: "รอส่ง" }], "received", { compact: true })) +
      "</div>" +

      '<section class="section-block">' +
        sectionHead("§0", "บทบาททีมวินิจฉัย IRIS (Field Team Roles)") +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th style="width:180px">บทบาท</th><th style="width:200px">ผู้รับผิดชอบ</th><th>ความรับผิดชอบหลัก</th><th class="col-center" style="width:100px">จำนวนวัน</th></tr></thead>' +
          "<tbody>" + teamRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§1", "P0 Pre-Visit Go / No-Go Checklist (T−2 วันทำการ)", "ข้อ 1, 2, 4, 5 เป็น Hard Gate — หากไม่ผ่านข้อใดข้อหนึ่งต้องเลื่อนการลงพื้นที่") +
        '<div id="t02-gate-banner" class="gate-status-bar ' + gate.cls + '" role="status">' + esc(gate.label) + "</div>" +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th class="col-code">#</th><th class="col-center" style="width:56px">ผ่าน</th><th>เกณฑ์ตรวจสอบก่อนออกเดินทาง</th><th>หลักฐาน / หมายเหตุ</th></tr></thead>' +
          "<tbody>" + gateRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§2", "Read-Only Conduct Card (อ่านออกเสียงตอนเปิดงาน)") +
        '<div class="callout callout--conduct">' +
          "<h3>กติกาเหล็กหน้างาน — สังเกตและบันทึกเท่านั้น (Zero Connection)</h3>" +
          "<ol>" +
            "<li><strong>ไม่เชื่อมต่อ</strong> เข้า PLC, SCADA, HMI, Historian, MES, ERP หรือเครือข่าย OT ของโรงงานทุกกรณี</li>" +
            "<li><strong>ไม่ปรับค่า</strong> Setpoint, พารามิเตอร์เครื่องจักร หรือโปรแกรมควบคุมใด ๆ แม้จะได้รับคำเชิญชวน</li>" +
            "<li><strong>ไม่ขอรหัสผ่าน</strong> Admin, Vendor password หรือ API / DB credentials ของระบบโรงงาน</li>" +
            "<li><strong>ไม่เสียบ USB / อุปกรณ์ส่วนตัว</strong> เข้าเครื่องจักรหรือคอมพิวเตอร์หน้าไลน์โดยเด็ดขาด</li>" +
            "<li><strong>ถ่ายภาพเฉพาะที่ได้รับอนุญาต</strong> และเปิดทบทวนเพื่อลบรูปต้องห้ามร่วมกับผู้ประสานงานก่อนออกจากโรงงาน</li>" +
            "<li><strong>ไม่บันทึกข้อมูลส่วนบุคคลที่ไม่จำเป็น</strong> เช่น ชื่อ-สกุลพนักงานจำนวนมาก หรือแชต LINE ภายใน (PDPA)</li>" +
          "</ol>" +
        "</div>" +
      "</section>" +

      (is1Day ? (
        '<section class="section-block">' +
          sectionHead("§3", "ตารางเวลาลงพื้นที่แบบกระชับ (1-Day Compact Schedule)") +
          '<div class="table-wrap"><table class="data-table">' +
            '<thead><tr><th>เวลา</th><th>กิจกรรม</th><th>ผู้รับผิดชอบ IRIS</th><th>ฝ่ายโรงงาน</th><th class="col-center">อ้างอิง</th><th>ผลลัพธ์จริง</th></tr></thead>' +
            "<tbody>" + schedRows(D.T02_COMPACT_1DAY, "t02_1d") + "</tbody>" +
          "</table></div>" +
        "</section>"
      ) : (
        '<section class="section-block">' +
          sectionHead("§3", "ตารางเวลา Day 1 — เดินไลน์และเก็บภาพรวม (08:00–17:00)") +
          '<div class="table-wrap"><table class="data-table">' +
            '<thead><tr><th>เวลา</th><th>กิจกรรม</th><th>ผู้รับผิดชอบ IRIS</th><th>ฝ่ายโรงงาน</th><th class="col-center">อ้างอิง</th><th>ผลลัพธ์จริง</th></tr></thead>' +
            "<tbody>" + schedRows(D.T02_DAY1, "t02_d1") + "</tbody>" +
          "</table></div>" +
        "</section>" +
        '<section class="section-block page-break-before">' +
          sectionHead("§4", "ตารางเวลา Day 2 — ตรวจระบบข้อมูลและสรุปเบื้องต้น (08:00–17:00)") +
          '<div class="table-wrap"><table class="data-table">' +
            '<thead><tr><th>เวลา</th><th>กิจกรรม</th><th>ผู้รับผิดชอบ IRIS</th><th>ฝ่ายโรงงาน</th><th class="col-center">อ้างอิง</th><th>ผลลัพธ์จริง</th></tr></thead>' +
            "<tbody>" + schedRows(D.T02_DAY2, "t02_d2") + "</tbody>" +
          "</table></div>" +
        "</section>"
      )) +

      '<section class="section-block">' +
        sectionHead("§5", "เช็กลิสต์การเข้าพื้นที่ประจำวัน (Arrival Checks)") +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th class="col-code">#</th><th>รายการตรวจสอบ</th><th class="col-center" style="width:80px">Day 1</th>' + (!is1Day ? '<th class="col-center" style="width:80px">Day 2</th>' : '') + '</tr></thead>' +
          "<tbody>" + arrivalRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§6", "แนวคำถามสัมภาษณ์แยกตามบทบาท (Interview Prompts)") +
        '<div class="interview-grid">' + interviewCards + "</div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§7", "บันทึกสรุปภายในประจำวัน (Daily Debrief — 30 นาที)") +
        '<div class="field-grid">' +
          fieldWrap("สรุป Day 1: ข้อค้นพบ / ข้อมูลที่ยังขาด / ความเสี่ยง", textareaHtml("t02_debrief1", "พบว่า S3 เป็นคอขวดชัดเจน · ข้อมูล DownTime ใน Excel บันทึก 'อื่นๆ' 38% · ต้องตรวจไฟล์ CSV จาก HMI ของ S3 ใน Day 2", { rows: 3 })) +
          fieldWrap("สรุป Day 2: ความพร้อมเข้า Gate G1 / ขั้นตอนถัดไป", textareaHtml("t02_debrief2", "ตรวจครบ 6 เครื่องจักรและ 11 ระบบ · ยืนยันไม่มี Historian · เสนอปิดช่องว่าง Reason-code และขอส่งออก CSV 7 วันก่อนทำ T05 ร่างจริง", { rows: 3 })) +
        "</div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§8", "เช็กลิสต์ก่อนออกจากโรงงาน (Exit Checklist)") +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th class="col-code">#</th><th class="col-center" style="width:60px">เสร็จ</th><th>รายการตรวจสอบก่อนเดินทางกลับ</th></tr></thead>' +
          "<tbody>" + exitRows + "</tbody>" +
        "</table></div>" +
      "</section>"
    );
  }

  /* ========================================================================
     TEMPLATE 03 — Process & Loss Map Worksheet
     ======================================================================== */
  function processFlowSvg() {
    var nodes = [
      { code: "S1", label: "Depal", sub: "120/นาที", bn: false },
      { code: "S2", label: "Rinser", sub: "120/นาที", bn: false },
      { code: "S3", label: "Filler ★", sub: "คอขวดหลัก", bn: true },
      { code: "S4", label: "Capper", sub: "รอชิ้นงาน", bn: false },
      { code: "S5", label: "Labeler", sub: "Rework", bn: false },
      { code: "S6", label: "Packer", sub: "จบไลน์", bn: false }
    ];
    var x0 = 18, w = 122, h = 66, gap = 22;
    var rects = nodes.map(function (n, i) {
      var x = x0 + i * (w + gap);
      var fill = n.bn ? "#FEF3C7" : "#FFFFFF";
      var stroke = n.bn ? "#D97706" : "#14113A";
      var sw = n.bn ? 2.5 : 1.5;
      var arrow = i < nodes.length - 1
        ? '<line x1="' + (x + w) + '" y1="62" x2="' + (x + w + gap - 4) + '" y2="62" stroke="#4B3DFF" stroke-width="2" marker-end="url(#pfArr)"/>'
        : "";
      return (
        '<g>' +
          '<rect x="' + x + '" y="29" width="' + w + '" height="' + h + '" rx="8" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>' +
          '<text x="' + (x + w / 2) + '" y="50" text-anchor="middle" font-size="11" font-weight="700" fill="' + (n.bn ? "#92400E" : "#4B3DFF") + '">' + n.code + "</text>" +
          '<text x="' + (x + w / 2) + '" y="68" text-anchor="middle" font-size="13" font-weight="700" fill="#14113A">' + n.label + "</text>" +
          '<text x="' + (x + w / 2) + '" y="84" text-anchor="middle" font-size="10.5" fill="#54526B">' + n.sub + "</text>" +
        "</g>" + arrow
      );
    }).join("");

    // Rework loop S5 -> S4/S5 and Scrap exit from S3/S4
    return (
      '<svg viewBox="0 0 880 156" role="img" aria-label="แผนผังกระบวนการผลิต S1 ถึง S6 แสดงคอขวด S3 จุดของเสีย และวง Rework">' +
        '<defs>' +
          '<marker id="pfArr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#4B3DFF"/></marker>' +
          '<marker id="pfWarn" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#DC2626"/></marker>' +
          '<marker id="pfRw" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#D97706"/></marker>' +
        "</defs>" +
        '<rect x="2" y="2" width="876" height="152" rx="10" fill="#F8F8FC" stroke="#E2E1EE"/>' +
        '<text x="18" y="19" font-size="10.5" font-weight="700" fill="#54526B">ทิศทางการไหลของชิ้นงาน (ตัวอย่าง L-02) · ★ = คอขวดที่ต้องยืนยัน</text>' +
        rects +
        '<line x1="367" y1="95" x2="367" y2="128" stroke="#DC2626" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#pfWarn)"/>' +
        '<text x="367" y="143" text-anchor="middle" font-size="10.5" font-weight="600" fill="#991B1B">Scrap / Overfill (L03, L05)</text>' +
        '<path d="M655 95 L655 122 L511 122 L511 97" fill="none" stroke="#D97706" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#pfRw)"/>' +
        '<text x="583" y="138" text-anchor="middle" font-size="10.5" font-weight="600" fill="#92400E">Rework loop (ลอกติดฉลากใหม่ L04)</text>' +
      "</svg>"
    );
  }

  function costStackedSvg() {
    var items = (D.T03_COST_STRUCTURE || []).filter(function (x) { return x.key !== "revenue"; });
    var x = 0;
    var bars = items.map(function (it) {
      var w = (it.pct / 100) * 840;
      var seg = '<rect x="' + x + '" y="18" width="' + Math.max(2, w - 1) + '" height="34" fill="' + it.color + '"/>';
      var lbl = it.pct >= 6
        ? '<text x="' + (x + w / 2) + '" y="39" text-anchor="middle" font-size="10.5" font-weight="700" fill="#FFFFFF">' + it.pct + "%</text>"
        : "";
      x += w;
      return seg + lbl;
    }).join("");
    var legend = items.map(function (it, i) {
      var lx = (i % 4) * 212;
      var ly = 72 + Math.floor(i / 4) * 20;
      return (
        '<rect x="' + lx + '" y="' + (ly - 9) + '" width="10" height="10" rx="2" fill="' + it.color + '"/>' +
        '<text x="' + (lx + 15) + '" y="' + ly + '" font-size="10.5" fill="#101116">' + esc(it.label.split("(")[0].trim()) + " " + it.pct + "%</text>"
      );
    }).join("");
    return (
      '<svg viewBox="0 0 840 102" role="img" aria-label="สัดส่วนโครงสร้างต้นทุนและกำไรต่อรายได้ 100% (ตัวอย่าง)">' +
        '<text x="0" y="12" font-size="10.5" font-weight="700" fill="#54526B">สัดส่วนต่อรายได้รวม 100% (FY2025 Placeholder — ข้อมูลตัวอย่าง)</text>' +
        bars + legend +
      "</svg>"
    );
  }

  function renderT03() {
    var M = D.SAMPLE_META || {};
    var stations = (D.T03_STATIONS || []).slice();
    for (var es = 0; es < state.extraStations; es++) {
      stations.push({ seq: String(stations.length + 1), name: "", eqId: "", func: "", nomRate: "", obsCycle: "", crew: "", wip: "", records: "", checks: "", losses: "", photo: "" });
    }
    var stRows = stations.map(function (s, i) {
      return (
        "<tr>" +
          '<td class="col-code">' + inputHtml("t03_st_seq_" + i, s.seq, { compact: true, aria: "Seq " + (i + 1) }) + "</td>" +
          "<td>" + inputHtml("t03_st_nm_" + i, s.name, { compact: true, ph: "ชื่อสถานี" }) + "<br>" + inputHtml("t03_st_eq_" + i, s.eqId, { compact: true, ph: "Equipment ID" }) + "</td>" +
          "<td>" + inputHtml("t03_st_fn_" + i, s.func, { compact: true, ph: "หน้าที่" }) + "</td>" +
          "<td>" + inputHtml("t03_st_nr_" + i, s.nomRate, { compact: true, ph: "Nominal rate" }) + "<br>" + inputHtml("t03_st_oc_" + i, s.obsCycle, { compact: true, ph: "Obs. cycle" }) + "</td>" +
          "<td>" + inputHtml("t03_st_cr_" + i, s.crew, { compact: true, ph: "คน" }) + "<br>" + inputHtml("t03_st_wp_" + i, s.wip, { compact: true, ph: "WIP" }) + "</td>" +
          "<td>" + inputHtml("t03_st_rc_" + i, s.records, { compact: true, ph: "บันทึก" }) + "<br>" + inputHtml("t03_st_ck_" + i, s.checks, { compact: true, ph: "การตรวจ" }) + "</td>" +
          "<td>" + inputHtml("t03_st_ls_" + i, s.losses, { compact: true, ph: "Loss ที่เห็น" }) + "</td>" +
          '<td class="col-center">' + inputHtml("t03_st_ph_" + i, s.photo, { compact: true, ph: "P-xx" }) + "</td>" +
        "</tr>"
      );
    }).join("");

    var losses = (D.T03_LOSSES || []).slice();
    for (var el = 0; el < state.extraLosses; el++) {
      losses.push({ id: "L" + (losses.length + 1), cat: "Other", station: "", desc: "", reason: "", freq: "", mag: "", unit: "", period: "", source: "", eq: "E", toldBy: "", photo: "" });
    }
    var lossRows = losses.map(function (l, i) {
      return (
        "<tr>" +
          '<td class="col-code">' + esc(l.id) + "</td>" +
          "<td><strong>" + esc(l.cat) + '</strong><br><small style="color:var(--iris-text-muted)">สถานี: ' + esc(l.station || "—") + "</small></td>" +
          "<td>" + textareaHtml("t03_ls_d_" + i, l.desc, { compact: true, rows: 2, ph: "รายละเอียดความสูญเสีย" }) + "</td>" +
          "<td>" + inputHtml("t03_ls_r_" + i, l.reason, { compact: true, ph: "สาเหตุที่บันทึก" }) + "</td>" +
          "<td>" + inputHtml("t03_ls_f_" + i, l.freq, { compact: true, ph: "ความถี่" }) + "<br>" + inputHtml("t03_ls_m_" + i, l.mag + (l.unit ? " " + l.unit : ""), { compact: true, ph: "ขนาด/หน่วย" }) + "</td>" +
          "<td>" + inputHtml("t03_ls_s_" + i, l.source, { compact: true, ph: "แหล่งข้อมูล" }) + "</td>" +
          '<td class="col-center">' + eqBadge(l.eq) + "<br>" + selectHtml("t03_ls_eq_" + i, [{ value: "M", label: "M" }, { value: "R", label: "R" }, { value: "E", label: "E" }], l.eq, { compact: true, aria: "EQ " + l.id }) + "</td>" +
        "</tr>"
      );
    }).join("");

    var dpRows = (D.T03_DECISIONS || []).map(function (d, i) {
      return (
        "<tr>" +
          '<td class="col-code">' + esc(d.id) + "</td>" +
          "<td><strong>" + esc(d.decision) + "</strong></td>" +
          "<td>" + esc(d.who) + '<br><small style="color:var(--iris-text-muted)">' + esc(d.station) + "</small></td>" +
          "<td>" + inputHtml("t03_dp_in_" + i, d.info, { compact: true }) + "</td>" +
          "<td>" + esc(d.timeAvail) + " / " + esc(d.freq) + "</td>" +
          "<td>" + inputHtml("t03_dp_ow_" + i, d.limitOwner, { compact: true }) + "</td>" +
        "</tr>"
      );
    }).join("");

    var kpiRows = (D.T03_KPIS || []).map(function (k, i) {
      return (
        "<tr>" +
          "<td><strong>" + esc(k.name) + '</strong><br><small style="color:var(--iris-text-muted)">' + esc(k.def) + "</small></td>" +
          "<td>" + inputHtml("t03_kp_v_" + i, k.value, { compact: true }) + "</td>" +
          '<td class="col-center">' + esc(k.unit) + "</td>" +
          "<td>" + esc(k.period) + "</td>" +
          "<td>" + esc(k.source) + "</td>" +
          '<td class="col-center">' + eqBadge(k.eq) + "</td>" +
          "<td>" + esc(k.owner) + "</td>" +
        "</tr>"
      );
    }).join("");

    var costRows = (D.T03_COST_STRUCTURE || []).map(function (c, i) {
      return (
        "<tr>" +
          "<td>" + esc(c.label) + "</td>" +
          '<td class="col-right">' + inputHtml("t03_cs_v_" + i, c.val, { compact: true, cls: "col-right" }) + "</td>" +
          '<td class="col-right">' + esc(c.pct) + "%</td>" +
          "<td>" + esc(c.src) + "</td>" +
          '<td class="col-center">' + eqBadge(c.eq) + "</td>" +
        "</tr>"
      );
    }).join("");

    var unitRows = (D.T03_UNIT_VALUES || []).map(function (u, i) {
      return (
        "<tr>" +
          "<td>" + esc(u.input) + "</td>" +
          '<td class="col-right">' + inputHtml("t03_uv_v_" + i, u.val, { compact: true, cls: "col-right" }) + "</td>" +
          "<td>" + esc(u.unit) + "</td>" +
          "<td>" + esc(u.src) + "</td>" +
          '<td class="col-center">' + eqBadge(u.eq) + "</td>" +
        "</tr>"
      );
    }).join("");

    var valSum = (D.T03_VALUATION || []).reduce(function (acc, r) { return acc + (r.numVal || 0); }, 0);
    var valRows = (D.T03_VALUATION || []).map(function (v) {
      return (
        "<tr>" +
          '<td class="col-code">' + esc(v.lossId) + "</td>" +
          "<td><strong>" + esc(v.label) + "</strong></td>" +
          "<td>" + esc(v.qty) + "</td>" +
          "<td>" + esc(v.unitVal) + "</td>" +
          '<td class="col-right"><strong>' + esc(isSample() ? v.annualVal : "—") + "</strong></td>" +
          '<td class="col-center">' + eqBadge(v.eq) + "</td>" +
          '<td class="col-center">' + (v.confirm ? '<span class="badge badge--partial">ต้องยืนยัน</span>' : '<span class="badge badge--ok">บันทึกแล้ว</span>') + "</td>" +
        "</tr>"
      );
    }).join("");

    return (
      docHeader("T03", "AIM LAB 2 · PROCESS & LOSS MAP", "ผังกระบวนการผลิตและจุดสูญเสีย", "Process & Loss Map Worksheet", [
        "Plant: " + M.plantId + " · Line: " + M.lineId,
        "ห้ามสมมติ % ลดต้นทุน"
      ]) +

      eqLegendBar() +

      '<div class="meta-grid meta-grid--4">' +
        fieldWrap("Plant ID", inputHtml("t03_pid", M.plantId, { compact: true })) +
        fieldWrap("Line ID", inputHtml("t03_lid", M.lineId, { compact: true })) +
        fieldWrap("วันที่สำรวจ", inputHtml("t03_date", M.visitDates, { compact: true })) +
        fieldWrap("ผู้บันทึก (บทบาท)", inputHtml("t03_by", "Process / IE Analyst (IRIS)", { compact: true })) +
      "</div>" +

      '<section class="section-block">' +
        sectionHead("§A", "ผังสถานีการผลิต (Station-by-Station Process Flow)", "บันทึกความเร็วหน้างานจริง เทียบ Nominal rate และจุดเกิด Loss",
          '<button type="button" class="btn btn-secondary btn-sm print-hidden" id="btn-add-station">+ เพิ่มสถานี</button>') +
        '<div class="diagram-box">' +
          '<div class="diagram-title"><span>Inline Process Flow Diagram (SVG)</span><span class="badge badge--neutral">Representative Layout</span></div>' +
          processFlowSvg() +
          '<div class="diagram-caption">* แผนผังจำลองตามลำดับสถานี S1–S6 ของไลน์ L-02 (ข้อมูลตัวอย่าง) — ตำแหน่งคอขวดจริงต้องยืนยันด้วยข้อมูลจับเวลา</div>' +
        "</div>" +
        '<div class="table-wrap" style="margin-top:12px"><table class="data-table">' +
          '<thead><tr><th class="col-code">Seq</th><th>สถานี / Equipment ID</th><th>หน้าที่</th><th>Nominal / Obs.</th><th style="width:92px">คน / WIP</th><th>บันทึก / ตรวจ</th><th>Loss ที่พบ</th><th class="col-center" style="width:66px">รูป</th></tr></thead>' +
          "<tbody>" + stRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§B", "สมมติฐานคอขวด (Bottleneck Hypothesis)") +
        '<div class="meta-grid meta-grid--3">' +
          fieldWrap("สถานีที่คาดว่าเป็นคอขวด", inputHtml("t03_bn_st", "S3 — Rotary Filler (L02-FIL-01)", { compact: true })) +
          fieldWrap("ระดับความเชื่อมั่น", selectHtml("t03_bn_conf", [{ value: "high", label: "High (สูง)" }, { value: "medium", label: "Medium (ปานกลาง)" }, { value: "low", label: "Low (ต่ำ)" }], "high", { compact: true })) +
          fieldWrap("ข้อมูลที่ต้องใช้วัดยืนยัน", inputHtml("t03_bn_need", "Cycle time รายขวดจาก S3 + Timestamp คิวหน้าเครื่อง 7 วัน", { compact: true })) +
        "</div>" +
        '<div style="font-size:0.82rem;margin-top:6px">' +
          "<strong>หลักฐานที่สังเกตได้หน้างาน:</strong> " +
          '<label class="check-inline">' + checkboxHtml("t03_bn_ev1", true) + " คิว WIP สะสมก่อนเครื่อง</label>" +
          '<label class="check-inline">' + checkboxHtml("t03_bn_ev2", true) + " สถานีถัดไป (S4–S6) รอชิ้นงาน</label>" +
          '<label class="check-inline">' + checkboxHtml("t03_bn_ev3", true) + " เวลาเปลี่ยนรุ่น/Downtime สูงสุด</label>" +
          '<label class="check-inline">' + checkboxHtml("t03_bn_ev4", false) + " ผลวัดจาก Historian/เซนเซอร์</label>" +
        "</div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§C", "ตารางบันทึกความสูญเสีย (Loss Capture L01–L10)", "ครอบคลุม 10 หมวดความสูญเสียหลัก พร้อมระดับคุณภาพหลักฐาน EQ",
          '<button type="button" class="btn btn-secondary btn-sm print-hidden" id="btn-add-loss">+ เพิ่มรายการ Loss</button>') +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th class="col-code">ID</th><th>หมวด / สถานี</th><th>รายละเอียด</th><th>สาเหตุที่บันทึก</th><th>ความถี่ / ขนาด</th><th>แหล่งข้อมูล</th><th class="col-center" style="width:92px">EQ</th></tr></thead>' +
          "<tbody>" + lossRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§D", "จุดตัดสินใจของมนุษย์ (Human-in-the-Loop Decision Points)") +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th class="col-code">ID</th><th>การตัดสินใจ</th><th>ผู้ตัดสินใจ</th><th>ข้อมูลที่ใช้</th><th>เวลา / ความถี่</th><th>ผู้กำหนดขอบเขต</th></tr></thead>' +
          "<tbody>" + dpRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§E", "ฐานตัวชี้วัดตั้งต้น (KPI Baseline Table)") +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>KPI / นิยาม</th><th style="width:120px">ค่าปัจจุบัน</th><th class="col-center">หน่วย</th><th>ช่วงเวลา</th><th>แหล่งข้อมูล</th><th class="col-center">EQ</th><th>ผู้ดูแล</th></tr></thead>' +
          "<tbody>" + kpiRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§F", "มูลค่าความสูญเสียเบื้องต้น (Loss Valuation Inputs)", "F.1 โครงสร้างต้นทุน · F.2 ต้นทุนต่อหน่วย · F.3 ประมาณการมูลค่าความสูญเสียต่อปี (ไม่สมมติ % ลด)") +
        '<div class="diagram-box">' + costStackedSvg() + "</div>" +
        '<div class="field-grid" style="margin-top:12px">' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>F.1 หมวดต้นทุน</th><th class="col-right">บาท/ปี</th><th class="col-right">% รายได้</th><th>ที่มา</th><th class="col-center">EQ</th></tr></thead><tbody>' + costRows + "</tbody></table></div>" +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>F.2 ปัจจัยต่อหน่วย</th><th class="col-right">ค่า</th><th>หน่วย</th><th>ที่มา</th><th class="col-center">EQ</th></tr></thead><tbody>' + unitRows + "</tbody></table></div>" +
        "</div>" +
        '<h3 style="font-size:0.9rem;color:var(--iris-navy);margin:16px 0 8px">F.3 ตารางคำนวณมูลค่าความสูญเสียต่อปี (Annual Loss Exposure — ไม่ใช่คำมั่นการประหยัด)</h3>' +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th class="col-code">Loss</th><th>รายการ</th><th>ปริมาณ/ปี</th><th>ต้นทุนต่อหน่วย</th><th class="col-right">มูลค่าประมาณ/ปี</th><th class="col-center">EQ</th><th class="col-center">สถานะ</th></tr></thead>' +
          "<tbody>" + valRows +
            '<tr class="row-highlight"><td colspan="4"><strong>รวมมูลค่าความสูญเสียที่ระบุได้ (Illustrative exposure — ต้องยืนยันด้วยการวัดจริง)</strong></td><td class="col-right"><strong>' + (isSample() ? "≈ " + valSum.toLocaleString("en-US") + " THB*" : "—") + '</strong></td><td colspan="2" class="col-center"><span class="badge badge--eq-E">No savings % assumed</span></td></tr>' +
          "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§G", "สรุปความพร้อมเข้าสู่ Gate G1 (Readiness Snapshot)") +
        '<div class="field-grid">' +
          '<label class="check-inline">' + checkboxHtml("t03_g1_1", true) + " ยืนยันรายการ Loss Top 3 พร้อมแหล่งอ้างอิงแล้ว</label>" +
          '<label class="check-inline">' + checkboxHtml("t03_g1_2", true) + " มีฐาน KPI ตั้งต้น (อย่างน้อยระดับ R หรือ E พร้อมแผนวัดจริง)</label>" +
          '<label class="check-inline">' + checkboxHtml("t03_g1_3", false) + " ข้อมูล Downtime reason-code แยกสาเหตุละเอียดครบ (>85%)</label>" +
          '<label class="check-inline">' + checkboxHtml("t03_g1_4", true) + " ฝ่ายการเงินรับทราบสมมติฐานต้นทุนต่อหน่วย (รอตรวจยืนยัน)</label>" +
        "</div>" +
      "</section>"
    );
  }

  /* ========================================================================
     TEMPLATE 04 — Equipment & Data Inventory
     ======================================================================== */
  function computeMvpStats() {
    var doms = D.T04_DOMAINS || [];
    var mvp = doms.filter(function (d) { return d.mvp; });
    var y = 0, p = 0, n = 0;
    mvp.forEach(function (d) {
      var st = state.t04Status[d.code] !== undefined ? state.t04Status[d.code] : (isSample() ? d.exists : "");
      if (st === "Y") y++;
      else if (st === "Partial") p++;
      else if (st === "N") n++;
    });
    return { total: mvp.length, y: y, p: p, n: n };
  }

  function renderT04() {
    var M = D.SAMPLE_META || {};
    var stats = computeMvpStats();
    var yPct = stats.total ? (stats.y / stats.total) * 100 : 0;
    var pPct = stats.total ? (stats.p / stats.total) * 100 : 0;
    var nPct = stats.total ? (stats.n / stats.total) * 100 : 0;

    var machines = (D.T04_MACHINES || []).slice();
    for (var em = 0; em < state.extraMachines; em++) {
      machines.push({ seq: String(machines.length + 1), idAlias: "", cls: "", model: "", plc: "", hmi: "", signals: "", sensors: "", hist: "", proto: "", exp: "", admin: "", ro: "unknown", note: "" });
    }
    var mRows = machines.map(function (m, i) {
      return (
        "<tr>" +
          '<td class="col-code">' + esc(m.seq) + "</td>" +
          "<td>" + inputHtml("t04_mc_id_" + i, m.idAlias, { compact: true, ph: "L02-xxx" }) + "<br>" + inputHtml("t04_mc_md_" + i, m.model, { compact: true, ph: "ยี่ห้อ/รุ่น" }) + "</td>" +
          "<td>" + inputHtml("t04_mc_pl_" + i, m.plc, { compact: true, ph: "PLC" }) + "<br>" + inputHtml("t04_mc_hm_" + i, m.hmi, { compact: true, ph: "HMI" }) + "</td>" +
          "<td>" + inputHtml("t04_mc_sg_" + i, m.signals, { compact: true, ph: "สัญญาณที่มี" }) + "<br>" + inputHtml("t04_mc_sn_" + i, m.sensors, { compact: true, ph: "เซนเซอร์/ช่องว่าง" }) + "</td>" +
          "<td>" + inputHtml("t04_mc_hi_" + i, m.hist, { compact: true, ph: "เก็บย้อนหลัง" }) + "<br>" + inputHtml("t04_mc_pr_" + i, m.proto, { compact: true, ph: "Protocol" }) + "</td>" +
          "<td>" + selectHtml("t04_mc_ro_" + i, [{ value: "Y", label: "ได้ (Y)" }, { value: "N", label: "ไม่ได้ (N)" }, { value: "unknown", label: "ยังไม่ทราบ" }], m.ro, { compact: true }) + "</td>" +
          "<td>" + inputHtml("t04_mc_nt_" + i, m.note, { compact: true, ph: "หมายเหตุ" }) + "</td>" +
        "</tr>"
      );
    }).join("");

    var sRows = (D.T04_SYSTEMS || []).map(function (s, i) {
      return (
        "<tr>" +
          "<td><strong>" + esc(s.name) + "</strong></td>" +
          "<td>" + inputHtml("t04_sy_p_" + i, s.product, { compact: true }) + "</td>" +
          "<td>" + esc(s.owner) + "</td>" +
          '<td class="col-code">' + esc(s.codes) + "</td>" +
          '<td class="col-center">' + esc(s.hist) + "</td>" +
          "<td>" + esc(s.expToday) + "</td>" +
          "<td>" + esc(s.roFuture) + "</td>" +
        "</tr>"
      );
    }).join("");

    var domRows = (D.T04_DOMAINS || []).map(function (d) {
      var cur = state.t04Status[d.code] !== undefined ? state.t04Status[d.code] : (isSample() ? d.exists : "");
      return (
        "<tr>" +
          '<td class="col-code">' + esc(d.code) + "</td>" +
          "<td><strong>" + esc(d.name) + "</strong>" + (d.mvp ? ' <span class="badge badge--mvp">MVP</span>' : "") + '<br><small style="color:var(--iris-text-muted)">' + esc(d.items) + "</small></td>" +
          '<td style="width:104px">' + selectHtml("t04_dm_st_" + d.code, [{ value: "Y", label: "มี (Y)" }, { value: "Partial", label: "บางส่วน" }, { value: "N", label: "ไม่มี (N)" }, { value: "na", label: "n/a" }], cur, { compact: true, extraAttr: 'data-mvp-code="' + esc(d.code) + '"' }) + "</td>" +
          "<td>" + inputHtml("t04_dm_wh_" + d.code, d.where, { compact: true }) + "</td>" +
          '<td class="col-center">' + inputHtml("t04_dm_hi_" + d.code, d.hist, { compact: true }) + "</td>" +
          "<td>" + esc(d.fmt) + "</td>" +
          "<td>" + esc(d.owner) + "</td>" +
          "<td>" + inputHtml("t04_dm_gp_" + d.code, d.gap, { compact: true }) + "</td>" +
        "</tr>"
      );
    }).join("");

    var addonRows = (D.T04_ADDONS || []).map(function (a) {
      return (
        "<tr>" +
          '<td class="col-code">' + esc(a.code) + "</td>" +
          "<td><strong>" + esc(a.name) + '</strong><br><small style="color:var(--iris-text-muted)">' + esc(a.items) + "</small></td>" +
          '<td class="col-center">' + (a.exists === "Partial" ? '<span class="badge badge--partial">Partial</span>' : '<span class="badge badge--neutral">n/a</span>') + "</td>" +
          "<td>" + esc(a.where) + "</td>" +
          "<td>" + esc(a.gap) + "</td>" +
        "</tr>"
      );
    }).join("");

    var idRows = (D.T04_IDS || []).map(function (r) {
      return (
        "<tr>" +
          '<td class="col-code">' + esc(r.seq) + "</td>" +
          "<td><strong>" + esc(r.machine) + "</strong></td>" +
          "<td><code>" + esc(r.plc) + "</code></td>" +
          "<td><code>" + esc(r.hmi) + "</code></td>" +
          "<td><code>" + esc(r.cmms) + "</code></td>" +
          "<td><code>" + esc(r.erp) + "</code></td>" +
          "<td>" + esc(r.op) + "</td>" +
          '<td class="col-center">' + (r.ok === "Y" ? '<span class="badge badge--ok">ตรงกัน</span>' : '<span class="badge badge--miss">ไม่ตรงกัน</span>') + "</td>" +
        "</tr>"
      );
    }).join("");

    return (
      docHeader("T04", "AIM LAB 2 · EQUIPMENT & DATA INVENTORY", "ทะเบียนเครื่องจักร อุปกรณ์ และข้อมูล", "Equipment & Data Inventory (Read-Only)", [
        "L0/L1/L2 ≠ ISA-95",
        "ไม่ได้ทดสอบเชื่อมต่อระบบจริง"
      ]) +

      '<div class="callout">' +
        "<strong>คำอธิบายชั้นสถาปัตยกรรม IRIS (ไม่ปนกับ ISA-95):</strong> " +
        "<strong>L0</strong> = ระบบโรงงานเดิม (ERP, SCADA, Excel, กระดาษ) · " +
        "<strong>L1</strong> = ตัวรับข้อมูลอ่านอย่างเดียว (Read-only connectors / file drop) · " +
        "<strong>L2</strong> = Single Source of Truth (SSOT) · เอกสารนี้บันทึกความเป็นไปได้เท่านั้น <strong>ไม่ได้ทดสอบเชื่อมต่อใด ๆ หน้างาน</strong>" +
      "</div>" +

      '<div class="kpi-strip" id="t04-mvp-strip">' +
        '<div class="kpi-card"><div class="kpi-card-label">MVP Domains พร้อม (Y)</div><div class="kpi-card-value" id="mvp-y">' + stats.y + " / " + stats.total + '</div><div class="kpi-card-sub">พร้อมนำเข้าวิเคราะห์ได้</div></div>' +
        '<div class="kpi-card"><div class="kpi-card-label">มีบางส่วน (Partial)</div><div class="kpi-card-value" id="mvp-p">' + stats.p + '</div><div class="kpi-card-sub">ต้องทำความสะอาด/เติมข้อมูล</div></div>' +
        '<div class="kpi-card"><div class="kpi-card-label">ยังไม่มี (N)</div><div class="kpi-card-value" id="mvp-n">' + stats.n + '</div><div class="kpi-card-sub">ต้องติดเซนเซอร์/เริ่มเก็บ</div></div>' +
        '<div class="kpi-card"><div class="kpi-card-label">อัตราความครบ MVP</div><div class="kpi-card-value" id="mvp-pct">' + (stats.total ? Math.round(((stats.y + stats.p * 0.5) / stats.total) * 100) : 0) + '%</div>' +
          '<div class="progress-track" aria-label="สัดส่วนความพร้อม MVP"><div class="progress-seg--y" id="mvp-bar-y" style="width:' + yPct + '%"></div><div class="progress-seg--p" id="mvp-bar-p" style="width:' + pPct + '%"></div><div class="progress-seg--n" id="mvp-bar-n" style="width:' + nPct + '%"></div></div>' +
        "</div>" +
      "</div>" +

      '<section class="section-block">' +
        sectionHead("§A", "ทะเบียนเครื่องจักร คอนโทรลเลอร์ และเซนเซอร์ (L0 Machines)", "บันทึกจากการสังเกตและสอบถามหน้างานเท่านั้น",
          '<button type="button" class="btn btn-secondary btn-sm print-hidden" id="btn-add-machine">+ เพิ่มเครื่องจักร</button>') +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th class="col-code">#</th><th>รหัส / รุ่น</th><th>PLC / HMI</th><th>สัญญาณ / เซนเซอร์</th><th>History / Protocol</th><th style="width:104px">Read-only?</th><th>หมายเหตุ</th></tr></thead>' +
          "<tbody>" + mRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§B", "ทะเบียนระบบสารสนเทศและเอกสาร (L0 Systems Inventory)") +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>ระบบ</th><th>ชื่อ/รุ่น</th><th>ผู้ดูแล</th><th class="col-code">SSOT</th><th class="col-center">เดือน</th><th>Export ปัจจุบัน</th><th>แนวทาง Read-only อนาคต</th></tr></thead>' +
          "<tbody>" + sRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§C", "ตารางความพร้อมข้อมูล SSOT (D01–D19) & Industry Add-ons (A1–A4)", "ปรับสถานะ Y / Partial / N เพื่ออัปเดตตัวนับ MVP Coverage ด้านบนแบบเรียลไทม์") +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th class="col-code">รหัส</th><th>Domain / รายการ</th><th>สถานะ</th><th>ที่เก็บ</th><th class="col-center">เดือน</th><th>รูปแบบ</th><th>ผู้ดูแล</th><th>ช่องว่างข้อมูล</th></tr></thead>' +
          "<tbody>" + domRows + "</tbody>" +
        "</table></div>" +
        '<h3 style="font-size:0.88rem;color:var(--iris-navy);margin:14px 0 8px">Industry Add-on Rows (A1–A4)</h3>' +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th class="col-code">รหัส</th><th>กลุ่มอุตสาหกรรม</th><th class="col-center">สถานะ</th><th>ที่เก็บ</th><th>หมายเหตุ / ช่องว่าง</th></tr></thead>' +
          "<tbody>" + addonRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§D–E", "กฎกำกับโครงการด้าน ERP และ Hosting (R1 & R2)") +
        '<div class="governance-grid">' +
          '<div class="gov-card gov-card--r1">' +
            '<h4>Rule R1 — ERP Context (Manual Export Only)</h4>' +
            '<p>ห้ามเชื่อมต่อ API หรือฐานข้อมูล ERP โดยตรงในระยะแรก ใช้การส่งออกไฟล์ XLSX/CSV ด้วยมือจากผู้ดูแลโรงงานเท่านั้น</p>' +
            '<span class="badge badge--partial">Status: Manual Export Only</span>' +
          "</div>" +
          '<div class="gov-card gov-card--r2">' +
            '<h4>Rule R2 — Outbound Network & Hosting Preference</h4>' +
            '<p><strong>Pre-UAT:</strong> ทดสอบด้วยข้อมูลส่งออกบน IRIS Cloud (region ไทย/ตามนโยบาย) · <strong>Post-UAT:</strong> ประเมิน Local On-Prem หรือ Cloud ตามความต้องการของโรงงาน</p>' +
            selectHtml("t04_r2_post", [{ value: "local", label: "Post-UAT: Local / On-Premise" }, { value: "th_cloud", label: "Post-UAT: Cloud ในประเทศไทย" }, { value: "tbd", label: "ยังไม่ตัดสินใจ (รอ G2)" }], "th_cloud", { compact: true }) +
          "</div>" +
        "</div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§F", "ข้อกำหนดด้าน IT/OT Security & MOC") +
        '<div class="field-grid">' +
          fieldWrap("การแยกเครือข่าย IT / OT & Firewall", inputHtml("t04_sec_net", "มี Switch แยกชั้น แต่ยังต้องทำ Firewall rule list ก่อนติด Gateway (รอบ G2)")) +
          fieldWrap("นโยบาย Remote Access / USB / Time Sync", inputHtml("t04_sec_pol", "ห้าม USB ส่วนตัว · นาฬิกา PLC ไม่ตรงกับ Server ~4 นาที (ต้อง Sync NTP)")) +
        "</div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§G", "ความสอดคล้องของรหัสอ้างอิงและมาตรฐานบันทึก (G1b Identifiers)") +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th class="col-code">#</th><th>เครื่องจักร</th><th>PLC Tag</th><th>HMI</th><th>CMMS</th><th>ERP Asset</th><th>ชื่อเรียกหน้างาน</th><th class="col-center">ตรงกัน?</th></tr></thead>' +
          "<tbody>" + idRows + "</tbody>" +
        "</table></div>" +
      "</section>" +

      '<section class="section-block">' +
        sectionHead("§H–I", "การตรวจสอบ PDPA และข้อจำกัดอื่น ๆ หน้างาน") +
        '<div class="field-grid">' +
          fieldWrap("§H ยืนยัน PDPA Capture Check", textareaHtml("t04_pdpa", "ไม่มีการเก็บรายชื่อพนักงานระดับบุคคล เลขบัตรประชาชน ภาพใบหน้า หรือประวัติแชต LINE ในชุดข้อมูลนี้", { rows: 2 })) +
          fieldWrap("§I ข้อจำกัดอื่น (ฮาร์ดแวร์ / แรงงาน / ฤดูกาล / กำลัง IT)", textareaHtml("t04_other", "ขาด Historian กลางและ Inline Checkweigher · นโยบายโรงงานไม่ลดพนักงาน · ทีม IT โรงงานมี 2 คน ดูแลทั้ง ERP และเครือข่าย", { rows: 2 })) +
        "</div>" +
      "</section>"
    );
  }

  /* ========================================================================
     TEMPLATE 05 — CEO-Ready Diagnostic Report
     ======================================================================== */
  var LAB1_TIERS = {
    dark_green: { label: "Dark Green (เขียวเข้ม)", sub: "≥ 87.5% · พร้อมเดินหน้าโครงการเต็มรูปแบบ", cls: "tier-pill--dark-green", badgeCls: "badge--ok" },
    light_green: { label: "Light Green (เขียวอ่อน)", sub: "75.0–87.4% · พร้อมเริ่มแบบมีเงื่อนไขปิดช่องว่าง", cls: "tier-pill--light-green", badgeCls: "badge--ok" },
    yellow: { label: "Yellow (เหลือง)", sub: "50.0–74.9% · ควรเตรียมข้อมูลพื้นฐานก่อน", cls: "tier-pill--yellow", badgeCls: "badge--partial" },
    red: { label: "Red (แดง)", sub: "< 50.0% · ยังไม่แนะนำให้ลงทุน AI ระยะนี้", cls: "tier-pill--red", badgeCls: "badge--miss" },
    none: { label: "ไม่มีผล Lab 1", sub: "เข้าตรวจหน้างานโดยตรง", cls: "tier-pill--none", badgeCls: "badge--neutral" }
  };

  function lossRankedSvg() {
    var items = (D.T03_VALUATION || []).slice().sort(function (a, b) { return (b.numVal || 0) - (a.numVal || 0); });
    var max = items.length ? (items[0].numVal || 1) : 1;
    var rowH = 34;
    var h = 38 + items.length * rowH + 12;
    var bars = items.map(function (it, i) {
      var y = 32 + i * rowH;
      var bw = Math.max(8, Math.round(((it.numVal || 0) / max) * 360));
      var fill = i === 0 ? "#14113A" : (i === 1 ? "#4B3DFF" : "#6B63E6");
      return (
        '<text x="0" y="' + (y + 15) + '" font-size="11.5" font-weight="600" fill="#101116">' + esc(it.lossId + " · " + it.label.split("(")[0].trim()) + "</text>" +
        '<rect x="275" y="' + (y + 3) + '" width="360" height="18" rx="4" fill="#ECECF4"/>' +
        '<rect x="275" y="' + (y + 3) + '" width="' + bw + '" height="18" rx="4" fill="' + fill + '"/>' +
        '<text x="646" y="' + (y + 16) + '" font-size="11" font-weight="700" fill="#14113A">' + esc(isSample() ? it.annualVal : "—") + "</text>" +
        '<text x="780" y="' + (y + 16) + '" font-size="10" fill="#54526B">[' + esc(it.eq) + "]</text>"
      );
    }).join("");
    return (
      '<svg viewBox="0 0 820 ' + h + '" role="img" aria-label="กราฟแท่งจัดลำดับมูลค่าความสูญเสียเบื้องต้น (ประมาณการ ไม่ใช่คำมั่นผลประหยัด)">' +
        '<text x="0" y="16" font-size="10.5" font-weight="700" fill="#54526B">มูลค่าความสูญเสียเบื้องต้นต่อปี (Illustrative Exposure — ไม่ใช่ % ประหยัดที่รับประกัน)</text>' +
        bars +
      "</svg>"
    );
  }

  function renderT05() {
    var M = D.SAMPLE_META || {};
    var stats = computeMvpStats();
    var mvpPct = stats.total ? Math.round(((stats.y + stats.p * 0.5) / stats.total) * 100) : 0;
    var yPct = stats.total ? (stats.y / stats.total) * 100 : 0;
    var pPct = stats.total ? (stats.p / stats.total) * 100 : 0;
    var nPct = stats.total ? (stats.n / stats.total) * 100 : 0;

    var verdicts = [
      { id: "go", title: "GO — เดินหน้า Stage 3", sub: "ข้อมูลและความพร้อมผ่านเกณฑ์หลัก" },
      { id: "conditional", title: "GO with Conditions", sub: "เดินหน้าได้หลังปิดช่องว่างสำคัญ" },
      { id: "defer", title: "Defer & Remediate", sub: "เลื่อนเพื่อเตรียมข้อมูล/เซนเซอร์ก่อน" },
      { id: "stop", title: "STOP — ยังไม่แนะนำ", sub: "ความคุ้มค่าหรือความพร้อมไม่เพียงพอ" }
    ];
    var verdictBtns = verdicts.map(function (v) {
      var sel = state.t05Verdict === v.id;
      return '<button type="button" class="verdict-btn' + (sel ? " is-selected" : "") + '" data-verdict="' + v.id + '" aria-pressed="' + sel + '"><strong>' + esc(v.title) + "</strong><small>" + esc(v.sub) + "</small></button>";
    }).join("");

    var tierButtons = ["dark_green", "light_green", "yellow", "red", "none"].map(function (t) {
      var info = LAB1_TIERS[t];
      var sel = state.t05Lab1Tier === t;
      return '<button type="button" class="tier-pill ' + info.cls + (sel ? " is-selected" : "") + '" data-lab1-tier="' + t + '" aria-pressed="' + sel + '"><span class="swatch"></span>' + esc(info.label.split(" (")[0]) + "</button>";
    }).join("");
    var curTier = LAB1_TIERS[state.t05Lab1Tier] || LAB1_TIERS.light_green;

    var findingsHtml = (D.T05_FINDINGS || []).map(function (f, i) {
      return (
        '<div class="finding-item">' +
          '<div class="finding-idx">' + (i + 1) + "</div>" +
          "<div>" + textareaHtml("t05_fn_" + i, f.text, { compact: true, rows: 2 }) + "</div>" +
          '<div class="finding-meta">' + eqBadge(i === 0 ? "M" : (i % 2 === 0 ? "R" : "E")) + '<span class="badge badge--neutral finding-src">' + esc(f.source) + '</span></div>' +
        "</div>"
      );
    }).join("");

    var lossValRows = (D.T03_VALUATION || []).map(function (v) {
      return (
        "<tr>" +
          '<td class="col-code">' + esc(v.lossId) + "</td>" +
          "<td><strong>" + esc(v.label) + "</strong></td>" +
          "<td>" + esc(v.qty) + "</td>" +
          '<td class="col-right"><strong>' + esc(isSample() ? v.annualVal : "—") + "</strong></td>" +
          '<td class="col-center">' + eqBadge(v.eq) + "</td>" +
        "</tr>"
      );
    }).join("");

    var kpiFrozenRows = (D.T03_KPIS || []).slice(0, 5).map(function (k) {
      return (
        "<tr>" +
          "<td><strong>" + esc(k.name) + "</strong></td>" +
          '<td class="col-right">' + esc(isSample() ? k.value : "—") + " " + esc(k.unit) + "</td>" +
          "<td>" + esc(k.source) + "</td>" +
          '<td class="col-center">' + eqBadge(k.eq) + "</td>" +
          '<td class="col-center">' + (k.status === "frozen" ? '<span class="badge badge--ok">Frozen</span>' : '<span class="badge badge--partial">Proposed</span>') + "</td>" +
        "</tr>"
      );
    }).join("");

    var candRows = (D.T05_CANDIDATES || []).map(function (c) {
      return (
        '<tr' + (!c.active ? ' style="opacity:0.72"' : "") + ">" +
          '<td class="col-center"><strong>' + esc(c.rank) + "</strong></td>" +
          "<td><strong>" + esc(c.name) + '</strong><br><small style="color:var(--iris-text-muted)">ตอบโจทย์: ' + esc(c.loss) + "</small></td>" +
          "<td>" + esc(c.why) + "</td>" +
          '<td class="col-code">' + esc(c.domains) + "</td>" +
          "<td>" + esc(c.blocker) + "</td>" +
        "</tr>"
      );
    }).join("");

    var handoffRows = (D.T05_HANDOFF || []).map(function (h) {
      return (
        "<tr>" +
          '<td class="col-code">' + esc(h.group) + "</td>" +
          "<td><strong>" + esc(h.label) + "</strong></td>" +
          "<td>" + esc(h.content) + "</td>" +
          '<td class="col-code">' + esc(h.ptr) + "</td>" +
          '<td class="col-center">' + (h.status === "full" ? '<span class="badge badge--ok">ครบ (Full)</span>' : '<span class="badge badge--partial">บางส่วน</span>') + "</td>" +
        "</tr>"
      );
    }).join("");

    var openRows = (D.T05_OPEN_ITEMS || []).map(function (o, i) {
      return (
        "<tr>" +
          '<td class="col-code">' + (i + 1) + "</td>" +
          "<td>" + esc(o.item) + "</td>" +
          "<td>" + esc(o.owner) + "</td>" +
          '<td class="col-center">' + esc(o.due) + "</td>" +
          '<td class="col-center"><span class="badge badge--partial">' + esc(o.status) + "</span></td>" +
        "</tr>"
      );
    }).join("");

    return (
      '<div class="exec-cover">' +
        '<div class="exec-cover-top">' +
          "<div>" +
            '<div><span class="iris-wordmark iris-wordmark--light iris-wordmark--sm">IRIS</span></div>' +
            '<div class="exec-kicker">AIM LAB 2 · CEO-READY DIAGNOSTIC REPORT (T05)</div>' +
            '<h1 class="exec-title">รายงานสรุปผลวินิจฉัยกระบวนการผลิต</h1>' +
            '<p class="exec-subtitle">On-Site Process &amp; Data Readiness Diagnostic — สำหรับผู้บริหารโรงงาน (Executive Summary)</p>' +
          "</div>" +
          '<div class="exec-cover-badges">' +
            '<span class="exec-stamp ' + (isSample() ? "exec-stamp--sample" : "") + '">' + (isSample() ? "ข้อมูลตัวอย่าง / Sample data" : "ฟอร์มเปล่า / Blank template") + "</span>" +
            '<span class="exec-stamp">v0.1 Internal Draft</span>' +
            '<span class="exec-stamp">AIM Solution Focus</span>' +
          "</div>" +
        "</div>" +
        '<div class="exec-cover-meta">' +
          '<div class="exec-meta-item"><label>บริษัท / โรงงาน</label>' + inputHtml("t05_meta_co", M.company, { compact: true }) + "</div>" +
          '<div class="exec-meta-item"><label>ไลน์ผลิตที่วินิจฉัย</label>' + inputHtml("t05_meta_ln", M.lineName, { compact: true }) + "</div>" +
          '<div class="exec-meta-item"><label>วันที่ลงพื้นที่หน้างาน</label>' + inputHtml("t05_meta_dt", M.visitDates, { compact: true }) + "</div>" +
          '<div class="exec-meta-item"><label>รหัสเอกสาร / ทีม</label>' + inputHtml("t05_meta_id", M.plantId + " · IE + AI Team", { compact: true }) + "</div>" +
        "</div>" +
      "</div>" +

      '<div class="exec-body">' +
        '<div class="release-gate">' +
          "<div><strong>Release Gate Notice:</strong> เอกสารฉบับนี้เป็น <strong>ร่างภายใน (Internal Draft)</strong> รอการตรวจสอบและอนุมัติจาก Pakorngrid ก่อนส่งต่อให้ผู้บริหารโรงงาน</div>" +
          '<span class="badge badge--paused">Pending Approval</span>' +
        "</div>" +

        '<div class="verdict-card">' +
          '<div class="verdict-head">' +
            "<h3>ข้อเสนอแนะผู้บริหารสำหรับ Stage 3 (Executive Verdict &amp; Go / No-Go)</h3>" +
            '<span class="badge badge--neutral">คลิกเพื่อเปลี่ยนสถานะ</span>' +
          "</div>" +
          '<div class="verdict-options">' + verdictBtns + "</div>" +
          textareaHtml("t05_verdict_note", "แนะนำ Go with Conditions: ปิดช่องว่าง 3 ข้อ (ส่งออก CSV จาก HMI ของ S3, ปรับรหัส Downtime ให้ละเอียดแทน 'อื่นๆ', และกำหนดมาตรฐานรหัสเครื่องจักร) ก่อนเปิดโครงการ Stage 3 เต็มรูปแบบ เพื่อลดความเสี่ยงด้านข้อมูล", { rows: 2 }) +
          '<div class="verdict-commercial-note">' +
            "<span>ค่าบริการ Lab 2 (โดยประมาณ/ยังไม่สรุปราคา): <strong>~฿100,000/วัน</strong> (1–2 วัน)</span>" +
            "<span>กรอบโครงการ Stage 3 อ้างอิง: <strong>฿1M–3M</strong> (ไม่รับประกัน ROI/สัดส่วนลดต้นทุน)</span>" +
          "</div>" +
        "</div>" +

        '<div class="compare-card">' +
          '<div class="compare-card-header">' +
            "<h3>ผลเทียบกับ Lab 1 AI Readiness Card (ถ้ามี) — Lab 1 vs. On-Site Diagnostic</h3>" +
            '<span class="badge badge--neutral">ผลหน้างานอาจต่างจาก Lab 1</span>' +
          "</div>" +
          '<div class="compare-grid">' +
            '<div class="compare-col">' +
              '<div class="compare-label">ก่อนลงพื้นที่ · ผลจาก Lab 1 (4 Tiers)</div>' +
              '<div class="tier-picker" role="group" aria-label="เลือกระดับสีจาก Lab 1">' + tierButtons + "</div>" +
              '<div style="font-size:0.8rem;color:var(--iris-text)"><strong>' + esc(curTier.label) + "</strong><br>" + '<span style="color:var(--iris-text-muted)">' + esc(curTier.sub) + "</span></div>" +
            "</div>" +
            '<div class="compare-arrow" aria-hidden="true">→</div>' +
            '<div class="compare-col">' +
              '<div class="compare-label">หลังลงพื้นที่จริง · On-Site &amp; Gate G1</div>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">' +
                '<span class="badge badge--partial">G1: Conditional Pass</span>' +
                '<span class="badge badge--mvp">MVP ' + mvpPct + "%</span>" +
                eqBadge("R") +
              "</div>" +
              '<div style="font-size:0.8rem;color:var(--iris-text)">ยืนยันคอขวด S3 ชัดเจน แต่พบช่องว่างสำคัญคือ <strong>ไม่มี Historian กลาง</strong> และ <strong>Reason-code ไม่ละเอียด</strong> ทำให้ข้อมูลยังไม่พร้อมเริ่มโมเดลพยากรณ์ทันที</div>' +
            "</div>" +
          "</div>" +
          '<div class="compare-note">' +
            fieldWrap("ทำไมผลหน้างานอาจต่างจาก Lab 1 (Variance Note)", textareaHtml("t05_variance", "Lab 1 ประเมินจากการสัมภาษณ์และแบบฟอร์มเบื้องต้น (มองเห็นว่ามี Excel ย้อนหลัง 12 เดือน) แต่เมื่อตรวจเครื่องจักรจริงหน้างานพบว่าบันทึก Downtime รวมสาเหตุไว้ในหมวด 'อื่นๆ' ถึง ~38% และ HMI ของ S3 เก็บข้อมูลได้เพียง 7 วัน FIFO จึงปรับคำแนะนำเป็น Go with Conditions พร้อมแผนปิดช่องว่างก่อนเข้าสู่ Stage 3", { compact: true, rows: 2 })) +
          "</div>" +
        "</div>" +

        '<section class="section-block">' +
          sectionHead("§2", "ข้อค้นพบสำคัญพร้อมแหล่งอ้างอิง (Key Findings)") +
          '<div class="findings-list">' + findingsHtml + "</div>" +
        "</section>" +

        '<section class="section-block page-break-before">' +
          sectionHead("§3", "ลำดับความสำคัญของความสูญเสีย (Prioritised Loss List)", "แสดงมูลค่าเบื้องต้นเพื่อจัดลำดับการลงทุน — ห้ามตีความเป็นคำมั่นผลประหยัด") +
          '<div class="diagram-box">' + lossRankedSvg() + "</div>" +
          '<div class="table-wrap" style="margin-top:12px"><table class="data-table">' +
            '<thead><tr><th class="col-code">Loss</th><th>รายการความสูญเสีย</th><th>ปริมาณอ้างอิง/ปี</th><th class="col-right">มูลค่าประมาณ/ปี</th><th class="col-center">EQ</th></tr></thead>' +
            "<tbody>" + lossValRows + "</tbody>" +
          "</table></div>" +
        "</section>" +

        '<section class="section-block">' +
          sectionHead("§4", "สถานะฐานตัวชี้วัดตั้งต้นสำหรับ Gate G1 (Baseline KPIs)") +
          '<div class="table-wrap"><table class="data-table">' +
            '<thead><tr><th>KPI</th><th class="col-right">ค่าตั้งต้น</th><th>แหล่งข้อมูล</th><th class="col-center">EQ</th><th class="col-center">สถานะ</th></tr></thead>' +
            "<tbody>" + kpiFrozenRows + "</tbody>" +
          "</table></div>" +
        "</section>" +

        '<section class="section-block">' +
          sectionHead("§5", "ภาพรวมความพร้อมข้อมูลและเครื่องจักร (G1b Snapshot)") +
          '<div class="kpi-strip kpi-strip--5">' +
            '<div class="kpi-card"><div class="kpi-card-label">MVP Coverage</div><div class="kpi-card-value">' + mvpPct + '%</div><div class="progress-track"><div class="progress-seg--y" style="width:' + yPct + '%"></div><div class="progress-seg--p" style="width:' + pPct + '%"></div><div class="progress-seg--n" style="width:' + nPct + '%"></div></div></div>' +
            '<div class="kpi-card"><div class="kpi-card-label">ประวัติข้อมูล</div><div class="kpi-card-value">7 วัน–12 ด.</div><div class="kpi-card-sub">HMI 7 วัน / Excel 12 ด.</div></div>' +
            '<div class="kpi-card"><div class="kpi-card-label">รหัสเครื่องจักร</div><div class="kpi-card-value">ไม่ตรงกัน</div><div class="kpi-card-sub">PLC / CMMS / ERP แยกชื่อ</div></div>' +
            '<div class="kpi-card"><div class="kpi-card-label">Loss-code Tree</div><div class="kpi-card-value">~38% อื่นๆ</div><div class="kpi-card-sub">ต้องแยกสาเหตุ S3</div></div>' +
            '<div class="kpi-card"><div class="kpi-card-label">เซนเซอร์สำคัญ</div><div class="kpi-card-value">ขาด 2 จุด</div><div class="kpi-card-sub">Checkweigher &amp; Sub-meter</div></div>' +
          "</div>" +
        "</section>" +

        '<section class="section-block">' +
          sectionHead("§6", "สรุปข้อจำกัดโครงการ (Constraints Summary)") +
          '<div class="meta-grid meta-grid--4">' +
            '<div class="kpi-card"><div class="kpi-card-label">Rule R1 (ERP)</div><div class="kpi-card-sub" style="color:var(--iris-text)">ส่งออกไฟล์ด้วยมือเท่านั้น ไม่ขอ API/DB</div></div>' +
            '<div class="kpi-card"><div class="kpi-card-label">Rule R2 (Hosting)</div><div class="kpi-card-sub" style="color:var(--iris-text)">Pre-UAT: IRIS Cloud · Post-UAT: พิจารณา TH/Local</div></div>' +
            '<div class="kpi-card"><div class="kpi-card-label">Read-Only &amp; IT/OT</div><div class="kpi-card-sub" style="color:var(--iris-text)">ไม่เชื่อมต่อควบคุมเครื่องจักร · Sync NTP</div></div>' +
            '<div class="kpi-card"><div class="kpi-card-label">PDPA &amp; แรงงาน</div><div class="kpi-card-sub" style="color:var(--iris-text)">ไม่เก็บข้อมูลส่วนบุคคล · ไม่ลดจำนวนคน</div></div>' +
          "</div>" +
        "</section>" +

        '<section class="section-block">' +
          sectionHead("§7", "แนวทาง AI ที่ควรคัดกรองต่อในรอบถัดไป (Candidate AIM Use Cases)", "ใช้เพื่อจัดลำดับคัดกรองเท่านั้น — ยังไม่มีการออกแบบหน้าจอหรือระบบ", '<span class="badge badge--paused">Tool 3 Paused — Screening Only</span>') +
          '<div class="table-wrap"><table class="data-table">' +
            '<thead><tr><th class="col-center" style="width:60px">อันดับ</th><th>ชุดโซลูชัน (Screening)</th><th>เหตุผลทางธุรกิจ</th><th class="col-code">SSOT</th><th>เงื่อนไข/อุปสรรค</th></tr></thead>' +
            "<tbody>" + candRows + "</tbody>" +
          "</table></div>" +
        "</section>" +

        '<section class="section-block">' +
          sectionHead("§8", "ชุดหลักฐานส่งต่อให้ Tool 1 (Evidence Set E1–E7)") +
          '<div class="table-wrap"><table class="data-table">' +
            '<thead><tr><th class="col-code">กลุ่ม</th><th>หัวข้อหลักฐาน</th><th>รายละเอียดที่ส่งต่อ</th><th class="col-code">อ้างอิง</th><th class="col-center">สถานะ</th></tr></thead>' +
            "<tbody>" + handoffRows + "</tbody>" +
          "</table></div>" +
        "</section>" +

        '<section class="section-block">' +
          sectionHead("§9", "รายการค้างและข้อมูลที่ต้องขอเพิ่มเติม (Open Items &amp; Data Requests)") +
          '<div class="table-wrap"><table class="data-table">' +
            '<thead><tr><th class="col-code">#</th><th>รายการที่ต้องดำเนินการ</th><th>ผู้รับผิดชอบ</th><th class="col-center">กำหนดส่ง</th><th class="col-center">สถานะ</th></tr></thead>' +
            "<tbody>" + openRows + "</tbody>" +
          "</table></div>" +
        "</section>" +

        '<section class="section-block">' +
          sectionHead("§10", "การลงนามรับทราบรายงาน (Sign-off Block)") +
          '<div class="signoff-grid">' +
            signoffBox("IE / Process Expert (IRIS)", "ยืนยันความถูกต้องของข้อสังเกตกระบวนการและสมมติฐานคอขวดหน้างาน", "t05_sg1") +
            signoffBox("Plant Sponsor (ผู้บริหารโรงงาน)", "รับทราบผลวินิจฉัย ช่องว่างข้อมูล และรายการค้างสำหรับรอบถัดไป", "t05_sg2") +
            signoffBox("IRIS Release Approval (Pakorngrid)", "อนุมัติให้นำส่งรายงานฉบับนี้ให้แก่ผู้บริหารโรงงานภายนอก", "t05_sg3") +
            signoffBox("Tool 1 Owner (AI Readiness Card)", "รับชุดหลักฐาน E1–E7 เพื่อนำไปทบทวน/ปรับปรุงผลประเมิน", "t05_sg4") +
          "</div>" +
        "</section>" +
      "</div>"
    );
  }

  function signoffBox(role, stmt, key) {
    return (
      '<div class="signoff-box">' +
        '<div class="signoff-role">' + esc(role) + "</div>" +
        '<p class="signoff-statement">' + esc(stmt) + "</p>" +
        '<div class="signoff-line">' +
          inputHtml(key + "_name", "", { compact: true, ph: "ลงนาม / ชื่อ-ตำแหน่ง" }) +
          inputHtml(key + "_date", "", { compact: true, type: "date", aria: "วันที่ลงนาม " + role }) +
        "</div>" +
      "</div>"
    );
  }

  /* ========================================================================
     Render & Event Wiring
     ======================================================================== */
  var RENDERERS = {
    "t01-intake": renderT01,
    "t02-runbook": renderT02,
    "t03-process-loss": renderT03,
    "t04-equipment-data": renderT04,
    "t05-ceo-report": renderT05
  };

  function resolveRouteFromHash() {
    var h = (window.location.hash || "").replace(/^#/, "");
    for (var i = 0; i < ROUTES.length; i++) {
      if (ROUTES[i].id === h) return h;
    }
    return state.route && RENDERERS[state.route] ? state.route : "t01-intake";
  }

  function updateChrome() {
    var routeObj = ROUTES[0];
    for (var i = 0; i < ROUTES.length; i++) {
      if (ROUTES[i].id === state.route) routeObj = ROUTES[i];
    }
    document.body.classList.toggle("mode-sample", isSample());
    document.body.classList.toggle("mode-blank", !isSample());

    var navItems = document.querySelectorAll(".sidebar-nav .nav-item");
    for (var j = 0; j < navItems.length; j++) {
      var active = navItems[j].getAttribute("data-route") === state.route;
      navItems[j].classList.toggle("is-active", active);
      if (active) navItems[j].setAttribute("aria-current", "page");
      else navItems[j].removeAttribute("aria-current");
    }

    var tc = document.getElementById("toolbar-doc-code");
    var tt = document.getElementById("toolbar-doc-title");
    var pd = document.getElementById("print-doc-label");
    var pm = document.getElementById("print-mode-label");
    var mb = document.getElementById("data-mode-badge");
    var mt = document.getElementById("data-mode-badge-text");
    var bs = document.getElementById("btn-mode-sample");
    var bb = document.getElementById("btn-mode-blank");

    if (tc) tc.textContent = routeObj.code;
    if (tt) tt.textContent = routeObj.title;
    if (pd) pd.textContent = "AIM Lab 2 · " + routeObj.code + " " + routeObj.title;
    if (pm) pm.textContent = isSample() ? "ข้อมูลตัวอย่าง / Sample data" : "ฟอร์มเปล่าสำหรับกรอก / Blank template";
    if (mb) {
      mb.classList.toggle("mode-badge--sample", isSample());
      mb.classList.toggle("mode-badge--blank", !isSample());
    }
    if (mt) mt.textContent = isSample() ? "ข้อมูลตัวอย่าง / Sample data" : "ฟอร์มเปล่าสำหรับกรอก / Blank template";
    if (bs) { bs.classList.toggle("is-active", isSample()); bs.setAttribute("aria-pressed", String(isSample())); }
    if (bb) { bb.classList.toggle("is-active", !isSample()); bb.setAttribute("aria-pressed", String(!isSample())); }
    document.title = "IRIS AIM Tool 2 — " + routeObj.code + " " + routeObj.title;
  }

  function render() {
    updateChrome();
    var root = document.getElementById("sheet-root");
    if (!root) return;
    root.classList.toggle("sheet--executive", state.route === "t05-ceo-report");
    root.innerHTML = (RENDERERS[state.route] || renderT01)();
    syncAllMirrors();
  }

  function navigate(routeId) {
    if (!RENDERERS[routeId]) return;
    state.route = routeId;
    saveState();
    if (window.location.hash !== "#" + routeId) {
      window.location.hash = "#" + routeId;
    }
    render();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function updateMvpCounters() {
    var stats = computeMvpStats();
    var yEl = document.getElementById("mvp-y");
    var pEl = document.getElementById("mvp-p");
    var nEl = document.getElementById("mvp-n");
    var pctEl = document.getElementById("mvp-pct");
    if (yEl) yEl.textContent = stats.y + " / " + stats.total;
    if (pEl) pEl.textContent = String(stats.p);
    if (nEl) nEl.textContent = String(stats.n);
    if (pctEl) pctEl.textContent = (stats.total ? Math.round(((stats.y + stats.p * 0.5) / stats.total) * 100) : 0) + "%";
    var by = document.getElementById("mvp-bar-y");
    var bp = document.getElementById("mvp-bar-p");
    var bn = document.getElementById("mvp-bar-n");
    if (by) by.style.width = (stats.total ? (stats.y / stats.total) * 100 : 0) + "%";
    if (bp) bp.style.width = (stats.total ? (stats.p / stats.total) * 100 : 0) + "%";
    if (bn) bn.style.width = (stats.total ? (stats.n / stats.total) * 100 : 0) + "%";
  }

  function init() {
    state.route = resolveRouteFromHash();

    document.addEventListener("input", function (e) {
      var t = e.target;
      var key = t.getAttribute && t.getAttribute("data-field");
      if (!key) return;
      state.fields[key] = t.value;
      saveState();
      if (t.tagName === "TEXTAREA") {
        autoGrow(t);
        var m = document.querySelector('.print-val[data-mirror="' + CSS.escape(key) + '"]');
        if (m) m.textContent = t.value || " ";
      }
    });

    document.addEventListener("change", function (e) {
      var t = e.target;
      if (t.hasAttribute && t.hasAttribute("data-check")) {
        state.fields[t.getAttribute("data-check")] = !!t.checked;
        saveState();
        if (t.hasAttribute("data-gate-refresh")) {
          var g = computeGateStatus();
          var gb = document.getElementById("t02-gate-banner");
          if (gb) {
            gb.className = "gate-status-bar " + g.cls;
            gb.textContent = g.label;
          }
        }
        return;
      }
      if (t.hasAttribute && t.hasAttribute("data-mvp-code")) {
        var code = t.getAttribute("data-mvp-code");
        state.t04Status[code] = t.value;
        saveState();
        updateMvpCounters();
        return;
      }
      if (t.hasAttribute && t.hasAttribute("data-field")) {
        state.fields[t.getAttribute("data-field")] = t.value;
        saveState();
      }
    });

    document.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("button, a.nav-item") : null;
      if (!btn) return;
      if (btn.classList.contains("nav-item")) {
        var r = btn.getAttribute("data-route");
        if (r) { e.preventDefault(); navigate(r); }
        return;
      }
      if (btn.id === "btn-mode-sample") {
        state.mode = "sample"; state.fields = {}; state.t04Status = {};
        saveState(); render(); showToast("แสดงข้อมูลตัวอย่างเรียบร้อย");
        return;
      }
      if (btn.id === "btn-mode-blank") {
        state.mode = "blank"; state.fields = {}; state.t04Status = {};
        saveState(); render(); showToast("เคลียร์เป็นฟอร์มเปล่าพร้อมพิมพ์ A4");
        return;
      }
      if (btn.id === "btn-print") {
        syncAllMirrors();
        window.print();
        return;
      }
      if (btn.hasAttribute("data-variant")) {
        state.t02Variant = btn.getAttribute("data-variant");
        saveState(); render();
        return;
      }
      if (btn.hasAttribute("data-verdict")) {
        state.t05Verdict = btn.getAttribute("data-verdict");
        saveState(); render();
        return;
      }
      if (btn.hasAttribute("data-lab1-tier")) {
        state.t05Lab1Tier = btn.getAttribute("data-lab1-tier");
        saveState(); render();
        return;
      }
      if (btn.id === "btn-add-station") { state.extraStations++; saveState(); render(); showToast("เพิ่มแถวสถานีใหม่แล้ว"); return; }
      if (btn.id === "btn-add-loss") { state.extraLosses++; saveState(); render(); showToast("เพิ่มรายการ Loss ใหม่แล้ว"); return; }
      if (btn.id === "btn-add-machine") { state.extraMachines++; saveState(); render(); showToast("เพิ่มแถวเครื่องจักรใหม่แล้ว"); return; }
    });

    window.addEventListener("hashchange", function () {
      var next = resolveRouteFromHash();
      if (next !== state.route) { state.route = next; render(); window.scrollTo({ top: 0, behavior: "auto" }); }
    });

    window.addEventListener("beforeprint", syncAllMirrors);

    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
