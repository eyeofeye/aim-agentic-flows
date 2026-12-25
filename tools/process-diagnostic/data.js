/* ==========================================================================
   IRIS AIM Tool 2 — Structured Template Definitions & Sample Data
   Aligned 1-to-1 with /home/box/architecture/iris-aim-process-diagnostic/templates/
   Positioning: AIM (AI for Manufacturing) solution focus — NO PMU-B tie-in
   Data notice: ALL sample values are generic placeholders for demonstration only.
   ========================================================================== */

window.IRIS_DIAGNOSTIC_DATA = (function () {
  var ROUTES = [
    { id: "t01-intake", code: "T01", title: "Pre-Visit Intake", titleTh: "แบบสอบถามก่อนลงหน้างาน" },
    { id: "t02-runbook", code: "T02", title: "Site Visit Runbook", titleTh: "แผนและเช็กลิสต์การลงพื้นที่ 1–2 วัน" },
    { id: "t03-process-loss", code: "T03", title: "Process & Loss Map", titleTh: "ผังกระบวนการผลิตและจุดสูญเสีย" },
    { id: "t04-equipment-data", code: "T04", title: "Equipment & Data", titleTh: "ทะเบียนเครื่องจักร อุปกรณ์ และข้อมูล" },
    { id: "t05-ceo-report", code: "T05", title: "CEO-Ready Report", titleTh: "รายงานสรุปผลวินิจฉัยสำหรับผู้บริหาร" }
  ];

  var SAMPLE_META = {
    company: "บริษัท ตัวอย่างอาหารและอุปโภค จำกัด (Placeholder)",
    juristicId: "0-0000-00000-00-0 (ตัวอย่าง)",
    plant: "โรงงานตัวอย่าง ก (Sample Plant A)",
    plantId: "PLT-DEMO-01",
    province: "สมุทรปราการ (ตัวอย่าง)",
    industry: "อาหารและสินค้าอุปโภคบริโภค (A4 Consumer Goods)",
    processType: "mixed",
    revenueBand: "gt500",
    inHouse: "yes",
    linesAndShifts: "4 ไลน์ผลิต · เดินเครื่อง 6 วัน/สัปดาห์ · 2 กะ/วัน (16 ชม.)",
    certifications: "ISO 9001, GMP / HACCP (ตัวอย่าง)",
    shutdowns: "หยุดซ่อมบำรุงประจำปี 3 วัน ช่วงเมษายน 2027 (ตัวอย่าง)",
    lineName: "ไลน์บรรจุอัตโนมัติ L-02 (Filling & Packing)",
    lineId: "LINE-02",
    visitDates: "10–11 ก.พ. 2027 (ตัวอย่าง 2 วัน)",
    packetVersion: "v0.1 Draft (Internal Review)",
    contactRole: "ผู้จัดการโรงงาน (Plant Manager)",
    contactPhone: "02-000-0000 / plant-contact@example.invalid",
    dateReturned: "2027-02-03",
    ndaStatus: "signed",
    ndaDate: "2027-01-29",
    optionDate1: "2027-02-10 ถึง 2027-02-11",
    optionDate2: "2027-02-17 ถึง 2027-02-18"
  };

  /* ---------------- T01: Pre-Visit Intake ---------------- */
  var T01_DATA_PREP = [
    { id: "4.1", label: "งบกำไรขาดทุน (P&L) ล่าสุด 1 ปี หรือสัดส่วนต้นทุนต่อรายได้ (%)", code: "D13", exists: "Y", where: "ERP / รายงานฝ่ายบัญชี (Export)", period: "12 เดือนล่าสุด", owner: "Finance / Costing", share: "view" },
    { id: "4.2", label: "ต้นทุนมาตรฐานต่อวัตถุดิบ / SKU (Standard cost)", code: "D13-02", exists: "Y", where: "ERP Costing → XLSX", period: "ปีปัจจุบัน", owner: "Finance / Costing", share: "pre" },
    { id: "4.3", label: "บันทึกผลผลิตแยกตามใบสั่งผลิต แบทช์ หรือกะ", code: "D06-01, 07, 19", exists: "Y", where: "Excel สรุปกะ (คีย์จากใบกระดาษ)", period: "12 เดือนล่าสุด", owner: "Production Supervisor", share: "pre" },
    { id: "4.4", label: "บันทึกของเสีย งานแก้ และของคัดทิ้ง พร้อมสาเหตุ", code: "D06-08", exists: "Partial", where: "ใบรายงานกะ / Excel", period: "6 เดือนล่าสุด", owner: "QA Lead", share: "pre" },
    { id: "4.5", label: "บันทึกเวลาเครื่องหยุด (Downtime) พร้อมรหัสสาเหตุ", code: "D06-11", exists: "Partial", where: "Logbook หน้าเครื่อง + Excel", period: "6 เดือนล่าสุด", owner: "Production / Maint.", share: "site" },
    { id: "4.6", label: "การใช้วัตถุดิบ/บรรจุภัณฑ์จริง เทียบ BOM/สูตรมาตรฐาน", code: "D06-05", exists: "Partial", where: "ERP เบิกจ่าย vs ยอดผลิต", period: "12 เดือนล่าสุด", owner: "Warehouse / Prod.", share: "site" },
    { id: "4.7", label: "BOM / สูตรผลิต (แจ้งเฉพาะว่ามีและรูปแบบไฟล์ ห้ามส่งสูตร)", code: "D02-05, 06", exists: "Y", where: "ERP (Confidential)", period: "ปัจจุบัน", owner: "R&D / Production", share: "na" },
    { id: "4.8", label: "ผลตรวจคุณภาพ (QC), ใบ NCR และข้อร้องเรียนลูกค้า", code: "D08-05, 10, 13", exists: "Y", where: "Excel QC Log + PDF", period: "12 เดือนล่าสุด", owner: "QA Lead", share: "site" },
    { id: "4.9", label: "ใบสั่งงานซ่อมบำรุง / ประวัติเครื่องเสีย (CMMS / Log)", code: "D09-05, 08", exists: "Partial", where: "Excel + LINE กลุ่มซ่อมบำรุง", period: "9 เดือนล่าสุด", owner: "Maintenance Lead", share: "site" },
    { id: "4.10", label: "บิลค่าไฟฟ้า และข้อมูล Sub-meter รายไลน์/เครื่อง (ถ้ามี)", code: "D10-04, 03", exists: "Partial", where: "PDF บิลไฟฟ้า (ไม่มี Sub-meter)", period: "12 เดือนล่าสุด", owner: "Facility / Maint.", share: "pre" },
    { id: "4.11", label: "ยอดสต็อกคงคลังปลายงวด (กรณีปัญหาเกี่ยวกับสต็อก)", code: "D11-02", exists: "Y", where: "WMS / ERP Export", period: "12 เดือนล่าสุด", owner: "Warehouse Lead", share: "site" },
    { id: "4.12", label: "ค่าขนส่งและเที่ยววิ่ง (กรณีปัญหาเกี่ยวกับขนส่ง)", code: "D12-07", exists: "N", where: "ไม่ใช้ในขอบเขตไลน์ L-02", period: "-", owner: "Logistics Lead", share: "na" }
  ];

  var T01_SYSTEMS = [
    { name: "ERP (บริบทเท่านั้น — ส่งออกไฟล์ด้วยมือตามกฎ R1)", used: "Y", product: "ตัวอย่าง ERP v12", onLine: "ใช้ระดับสั่งผลิต/ต้นทุน", owner: "IT / Finance" },
    { name: "MES / ระบบรายงานผลผลิต", used: "N", product: "-", onLine: "ไม่มี", owner: "-" },
    { name: "SCADA / HMI", used: "Y", product: "HMI หน้าเครื่องรายจุด (Stand-alone)", onLine: "เครื่องบรรจุ, ซีล, ติดฉลาก", owner: "Maintenance / OT" },
    { name: "PLC (ยี่ห้อ/รุ่น)", used: "Y", product: "ตัวอย่าง PLC ตระกูล A & B", onLine: "4 เครื่องหลัก", owner: "Maintenance Lead" },
    { name: "Historian", used: "N", product: "-", onLine: "ไม่มีการเก็บ Time-series", owner: "-" },
    { name: "LIMS / ระบบ QC", used: "N", product: "-", onLine: "บันทึกใน Excel", owner: "QA Lead" },
    { name: "CMMS / ระบบซ่อมบำรุง", used: "N", product: "ใช้ Excel + กลุ่มแชต", onLine: "บันทึกย้อนหลังรายวัน", owner: "Maintenance Lead" },
    { name: "WMS / ระบบคลังสินค้า", used: "Partial", product: "โมดูลคลังใน ERP", onLine: "คลังวัตถุดิบ/FG", owner: "Warehouse Lead" },
    { name: "มิเตอร์พลังงาน / BMS", used: "Partial", product: "Main MDB มิเตอร์เดียวทั้งอาคาร", onLine: "ไม่แยกมิเตอร์รายไลน์", owner: "Facility" },
    { name: "Excel Workbooks (ไฟล์หลัก)", used: "Y", product: "Shift Report, OEE, QC, Scrap", onLine: "ใช้งานทุกกะ", owner: "Prod. Supervisor" },
    { name: "แบบฟอร์มกระดาษ / Logbook", used: "Y", product: "ใบจด Downtime, ใบเช็กน้ำหนัก", onLine: "หน้าเครื่อง S2–S5", owner: "Operator / Sup." }
  ];

  var T01_ATTENDEES = [
    { role: "Plant Sponsor (ผู้บริหารเจ้าของโครงการ)", when: "Day 1 เปิดงาน · Day 2 ปิดงาน", duration: "2 × 45 นาที", sampleName: "ผู้แทนผู้บริหาร (บทบาทสมมติ)" },
    { role: "Plant Manager (อาจเป็นคนเดียวกับ Sponsor)", when: "Day 1 เปิดงาน & คุยโครงสร้างต้นทุน", duration: "1.5 ชม.", sampleName: "ผู้จัดการโรงงาน" },
    { role: "Production Supervisor (หัวหน้าไลน์ L-02)", when: "Day 1 เดินไลน์ & เก็บ Loss · Day 2 Decision map", duration: "เกือบทั้งวัน Day 1 · 1 ชม. Day 2", sampleName: "หัวหน้ากะผลิต L-02" },
    { role: "QA Lead", when: "Day 1 เก็บ Loss · Day 2 สัมภาษณ์", duration: "1 ชม. + 45 นาที", sampleName: "หัวหน้าควบคุมคุณภาพ" },
    { role: "Maintenance Lead", when: "Day 2 สัมภาษณ์ & เดินตรวจเครื่อง", duration: "1 ชม.", sampleName: "หัวหน้าซ่อมบำรุง" },
    { role: "IT / OT Lead", when: "Day 2 ระบบ, PLC/HMI, เครือข่าย R1/R2", duration: "2 ชม.", sampleName: "ผู้ดูแลระบบ IT/OT" },
    { role: "Finance / Costing Contact", when: "Day 1 ข้อมูลประเมินมูลค่าความสูญเสีย", duration: "1 ชม.", sampleName: "ผู้รับผิดชอบบัญชีต้นทุน" },
    { role: "Data Owners (ผู้ถือไฟล์ข้อมูล §4)", when: "Day 2 ตรวจสอบความพร้อมข้อมูล D01–D19", duration: "1 ชม.", sampleName: "ผู้รับผิดชอบไฟล์ผลิต/คลัง" },
    { role: "Key User (ผู้ใช้งานระบบในอนาคต)", when: "Day 2 ทำ Decision-point mapping", duration: "1 ชม.", sampleName: "วิศวกรกระบวนการ/วางแผน" },
    { role: "Test-Result Certifier (ผู้รับรองผลทดสอบ — ถ้ามี)", when: "Day 2 ปิดงาน", duration: "45 นาที", sampleName: "ผู้จัดการฝ่ายเทคนิค" },
    { role: "Safety Escort (ผู้นำทางความปลอดภัย)", when: "ตลอดทั้ง 2 วัน", duration: "ตลอดเวลาในพื้นที่ผลิต", sampleName: "เจ้าหน้าที่ จป.วิชาชีพ" }
  ];

  var T01_DOCS = [
    { id: "9.1", name: "แผนผังกระบวนการผลิต (Process Flow) หรือ Layout ไลน์", code: "D01-08, 11", avail: "Y", copy: "view" },
    { id: "9.2", name: "รายการเครื่องจักรในไลน์ที่ประเมิน", code: "D01-05", avail: "Y", copy: "copy" },
    { id: "9.3", name: "ตัวอย่างใบรายงานผลผลิตประจำกะ (ใบเปล่า + กรอกแล้ว 1 ใบ)", code: "D06-19", avail: "Y", copy: "copy" },
    { id: "9.4", name: "รายการรหัสสาเหตุ Downtime / Scrap (Reason-code list)", code: "D18-02", avail: "Partial", copy: "copy" },
    { id: "9.5", name: "รายการประเภทข้อบกพร่อง (Defect catalog)", code: "D08-15", avail: "Y", copy: "copy" },
    { id: "9.6", name: "รายการ Tag / Sensor (ถ้ามี)", code: "D07-01", avail: "N", copy: "na" },
    { id: "9.7", name: "รายการมิเตอร์พลังงาน (ถ้ามี)", code: "D10-01", avail: "Partial", copy: "view" },
    { id: "9.8", name: "นิยาม KPI ที่ใช้อยู่ (เช่น OEE, Yield, FPY)", code: "D19-08", avail: "Partial", copy: "copy" },
    { id: "9.9", name: "SOP / Work Instruction หลักประจำไลน์", code: "D17-03, 04", avail: "Y", copy: "view" },
    { id: "9.10", name: "ตารางผู้รับผิดชอบไลน์ (Supervisor / Engineer / Maint. / Data)", code: "D01-10", avail: "Y", copy: "copy" }
  ];

  /* ---------------- T02: Site Visit Runbook ---------------- */
  var T02_TEAM = [
    { role: "Diagnostic Lead", sampleName: "หัวหน้าทีมวินิจฉัย IRIS", owns: "P0, P4; เปิด-ปิดงาน, Go/No-Go, Read-only card, Data request log", days: "ทั้ง 2 วัน" },
    { role: "Process / IE Analyst (วิศวกรกระบวนการจริง)", sampleName: "วิศวกร IE / กระบวนการ IRIS", owns: "T03; เดินไลน์, จับ Loss, Baseline, มูลค่า; ลงนาม Gate G1", days: "ทั้ง 2 วัน" },
    { role: "Data / OT Analyst", sampleName: "ทีม AI & OT IRIS", owns: "T04; ตรวจระบบ L0, D01–D19, R1/R2, PDPA", days: "ทั้ง 2 วัน (ช่วยเดินไลน์ Day 1)" },
    { role: "Note-taker", sampleName: "ผู้ช่วยบันทึก (อาจเป็น Lead)", owns: "บันทึกสัมภาษณ์, ทะเบียนภาพถ่าย, รายชื่อผู้เข้าประชุม, Debrief", days: "ทั้ง 2 วัน" }
  ];

  var T02_P0_GATE = [
    { id: "1", text: "ได้รับการอนุมัติติดต่อโรงงานจากผู้มีอำนาจของ IRIS", hardGate: true, checked: true },
    { id: "2", text: "ลงนามข้อตกลงรักษาความลับ (NDA) เรียบร้อยแล้ว", hardGate: true, checked: true },
    { id: "3", text: "ได้รับแบบฟอร์ม T01 กลับคืน และยืนยันไลน์ที่ตรวจ (T01 §2)", hardGate: false, checked: true },
    { id: "3a", text: "กรณีมีผล Lab 1 แล้ว: รับบัตรความพร้อมและนำข้อมูลมา pre-fill ใน T01/T03/T04 (ถามเฉพาะช่องว่าง)", hardGate: false, checked: true },
    { id: "4", text: "นัดหมาย Plant Sponsor (เปิด/ปิด), Prod. Sup., IT/OT และ Finance เรียบร้อย", hardGate: true, checked: true },
    { id: "5", text: "ทราบกฎความปลอดภัย PPE/GMP และเตรียมอุปกรณ์ป้องกันส่วนบุคคลของทีม IRIS ครบ", hardGate: true, checked: true },
    { id: "6", text: "บันทึกสิทธิ์การถ่ายภาพเรียบร้อยแล้ว (T01 §7.8)", hardGate: false, checked: true },
    { id: "7", text: "มีข้อมูลผลผลิตและ Loss อย่างน้อย 1 ชุดสำหรับช่วง Baseline (หรือติดธงความเสี่ยง K2)", hardGate: false, checked: true },
    { id: "8", text: "Pre-fill ตาราง KPI ใน T03, รายชื่อระบบใน T04 §B และแถวอุตสาหกรรม A1–A4", hardGate: false, checked: true },
    { id: "9", text: "พิมพ์ชุดแบบฟอร์มสำรอง (T03/T04 อย่างละ 2 ชุด), Read-only card และใบลงทะเบียน", hardGate: false, checked: true }
  ];

  var T02_DAY1 = [
    { time: "08:00–08:30", activity: "ลงทะเบียน อบรมความปลอดภัย สวม PPE ยืนยัน NDA และสิทธิ์ถ่ายภาพ", lead: "Diagnostic Lead", plant: "Safety Escort", ref: "T02 §5", out: "ผ่านเช็กลิสต์ขาเข้า" },
    { time: "08:30–09:15", activity: "เปิดงาน: วัตถุประสงค์ ขอบเขต (1 ไลน์) วาระ อ่าน Read-only Card (§2) ยืนยันปัญหาหลัก", lead: "Diagnostic Lead", plant: "Sponsor, PM, Sup.", ref: "T02 §2", out: "ยืนยันขอบเขต" },
    { time: "09:15–10:00", activity: "โครงสร้างต้นทุน & ปัญหาหลัก: หมวดต้นทุน P&L และสัดส่วนต่อรายได้", lead: "Process/IE", plant: "PM, Finance", ref: "T03 §F.1", out: "ตารางโครงสร้างต้นทุน" },
    { time: "10:00–12:00", activity: "Line Walk 1: เดินตามลำดับการไหลของวัสดุ ตั้งแต่ต้นจนจบทีละสถานี", lead: "Process/IE", plant: "Sup., Escort", ref: "T03 §A", out: "ตารางสถานี S1–Sn" },
    { time: "12:00–13:00", activity: "พักกลางวัน · ประชุมสั้นทีม IRIS (10 นาที)", lead: "—", plant: "—", ref: "—", out: "—" },
    { time: "13:00–14:30", activity: "เก็บข้อมูล Loss: Downtime, Speed, Scrap, Rework, วัตถุดิบเกินเกณฑ์ + ดูใบรายงานจริง", lead: "Process/IE", plant: "Sup., QA Lead", ref: "T03 §C", out: "ร่างรายการ Loss + EQ" },
    { time: "14:30–15:15", activity: "กำหนดตัวเลือก KPI และมูลค่าต่อหน่วย (Unit cost)", lead: "Process/IE", plant: "Finance, Sup.", ref: "T03 §E, §F", out: "ร่างตาราง KPI Baseline" },
    { time: "15:15–16:15", activity: "Line Walk 2: เจาะจุดคอขวด สุ่มจับเวลาด้วยการสังเกต + ดูช่วงเปลี่ยนกะ", lead: "Process/IE + Data/OT", plant: "Sup.", ref: "T03 §A, §B", out: "สมมติฐานคอขวด" },
    { time: "16:15–16:45", activity: "IRIS Internal Debrief: สรุปสิ่งที่เห็น ทวนประเด็นขัดแย้ง ปรับแผน Day 2", lead: "Diagnostic Lead", plant: "—", ref: "T02 §7", out: "บันทึก Debrief" },
    { time: "16:45–17:00", activity: "เช็กอินสั้นกับผู้ประสานงานโรงงาน: ยืนยันผู้เข้าร่วมและข้อมูลสำหรับ Day 2", lead: "Diagnostic Lead", plant: "Plant contact", ref: "—", out: "ยืนยันแผน Day 2" }
  ];

  var T02_DAY2 = [
    { time: "08:00–08:15", activity: "ลงทะเบียนเข้าพื้นที่และตรวจความปลอดภัย", lead: "Diagnostic Lead", plant: "Safety Escort", ref: "T02 §5", out: "—" },
    { time: "08:15–10:15", activity: "Systems Walk-through (L0): เจ้าหน้าที่เปิดให้ดู PLC/HMI/SCADA, Excel, กระดาษ (ไม่เชื่อมต่อ)", lead: "Data/OT", plant: "IT/OT Lead", ref: "T04 §A, §B, §F", out: "ทะเบียนเครื่อง/ระบบ" },
    { time: "10:15–11:15", activity: "Data Availability (L2): ตรวจ D01–D19, ตัวอย่างรหัสเครื่อง, Reason-code, R1/R2", lead: "Data/OT", plant: "Data Owners, IT/OT", ref: "T04 §C–§E, §G", out: "ตารางพร้อมข้อมูล + R1/R2" },
    { time: "11:15–12:00", activity: "สัมภาษณ์ Maintenance: เครื่องหยุดบ่อย การบันทึก PM/CMMS และเซนเซอร์ที่มี", lead: "Process/IE", plant: "Maint. Lead", ref: "T03 §C, T04 §A", out: "หลักฐานเครื่องหยุด" },
    { time: "12:00–13:00", activity: "พักกลางวัน", lead: "—", plant: "—", ref: "—", out: "—" },
    { time: "13:00–14:00", activity: "ทำแผนผังการตัดสินใจของคนหน้างาน (Human Decision Points)", lead: "Process/IE", plant: "Sup., Key User", ref: "T03 §D", out: "ตาราง DP01–DPn" },
    { time: "14:00–14:45", activity: "สัมภาษณ์ QA และตรวจจุดที่อาจมีข้อมูลส่วนบุคคล (PDPA)", lead: "Process/IE + Data/OT", plant: "QA Lead", ref: "T03 §C, T04 §H", out: "หลักฐาน QC + PDPA" },
    { time: "14:45–15:30", activity: "IRIS Internal Synthesis: จัดลำดับ Loss, สถานะ Baseline, ช่องว่าง G1b และรายการขอข้อมูล", lead: "Diagnostic Lead", plant: "—", ref: "T03 §G", out: "ประเด็นปิดงาน" },
    { time: "15:30–16:30", activity: "ปิดงาน (Close-out): นำเสนอข้อค้นพบเบื้องต้น (ไม่สัญญา % ประหยัด) + ตกลงรายการข้อมูลที่ต้องส่งเพิ่ม", lead: "Diagnostic Lead", plant: "Sponsor, PM, Sup.", ref: "Data request log", out: "ข้อตกลงรายการ & กำหนดส่ง" },
    { time: "16:30–17:00", activity: "Exit Checklist: ทบทวนภาพถ่ายร่วมกัน (ลบรูปที่ไม่ผ่านหน้างาน), คืนบัตร/PPE", lead: "Lead + Note-taker", plant: "Contact, Escort", ref: "T02 §8", out: "เช็กลิสต์ปิดงานครบ" }
  ];

  var T02_COMPACT_1DAY = [
    { time: "08:00–09:00", activity: "ลงทะเบียน ความปลอดภัย เปิดงาน ยืนยันขอบเขต และอ่าน Read-only Card (§2)", lead: "Diagnostic Lead", plant: "Sponsor, PM, Sup.", ref: "T02 §2, §5", out: "ยืนยันขอบเขต" },
    { time: "09:00–10:30", activity: "Line Walk รวดเดียวจบ + สุ่มจับเวลาจุดคอขวด (เฉพาะไลน์ ≤8 สถานี 1 กะ)", lead: "Process/IE", plant: "Sup., Escort", ref: "T03 §A, §B", out: "ตารางสถานี & คอขวด" },
    { time: "10:30–12:00", activity: "เก็บข้อมูล Loss หลัก + ตรวจใบรายงานกะ & ต้นทุนต่อหน่วย", lead: "Process/IE", plant: "Sup., QA, Finance", ref: "T03 §C, §F", out: "ร่าง Loss & มูลค่า" },
    { time: "12:00–13:00", activity: "พักกลางวัน · ประชุมสั้นทีม IRIS", lead: "—", plant: "—", ref: "—", out: "—" },
    { time: "13:00–14:30", activity: "Systems & Data Walk-through (L0/L2, D01–D19 หลัก, R1/R2)", lead: "Data/OT", plant: "IT/OT, Data Owners", ref: "T04 §A–§E, §G", out: "ทะเบียนระบบ & ช่องว่าง" },
    { time: "14:30–15:30", activity: "Human Decision Points + เช็ก PDPA และ Maintenance สรุป", lead: "Process/IE + Data/OT", plant: "Sup., Maint., Key User", ref: "T03 §D, T04 §H", out: "ตารางตัดสินใจ" },
    { time: "15:30–16:30", activity: "ปิดงาน: ข้อค้นพบเบื้องต้น รายการขอข้อมูลเพิ่ม และนัดทบทวน Gate G1", lead: "Diagnostic Lead", plant: "Sponsor, PM", ref: "Data request log", out: "ข้อตกลงติดตามผล" },
    { time: "16:30–17:00", activity: "Exit Checklist + ทบทวนภาพถ่าย + คืนบัตร/PPE (คาดว่ามี follow-up มากกว่าแบบ 2 วัน)", lead: "Lead + Note-taker", plant: "Contact, Escort", ref: "T02 §8", out: "ปิดงานหน้างาน" }
  ];

  var T02_ARRIVAL = [
    { id: "1", label: "ลงทะเบียนที่ป้อม/จุดต้อนรับ และรับบัตรผู้มาติดต่อ", d1: true, d2: true },
    { id: "2", label: "ผ่านการอบรมความปลอดภัย สวม PPE และปฏิบัติตามกฎสุขอนามัย (GMP)", d1: true, d2: true },
    { id: "3", label: "มี Safety Escort เดินประกบตลอดเวลา", d1: true, d2: true },
    { id: "4", label: "ยืนยันสถานะ NDA เรียบร้อยแล้ว", d1: true, d2: false, d2na: true },
    { id: "5", label: "ยืนยันพื้นที่อนุญาตถ่ายภาพกับ Escort ซ้ำก่อนเข้าไลน์", d1: true, d2: true },
    { id: "6", label: "อุปกรณ์ทีม IRIS ใช้ Guest Wi-Fi เท่านั้น ห้ามเสียบ USB/สายต่อเครื่องจักร", d1: true, d2: true },
    { id: "7", label: "ทราบเขตหวงห้าม (Restricted areas) เรียบร้อย", d1: true, d2: true }
  ];

  var T02_INTERVIEWS = [
    {
      role: "Plant Manager / Sponsor",
      duration: "30–60 นาที",
      target: "T03 §E, §F · T05 §8",
      prompts: [
        "ต้นทุนหรือความสูญเสีย 3 อันดับแรกที่กังวลที่สุดในไลน์นี้คืออะไร ประมาณเท่าไรต่อปี?",
        "ติดตามผลไลน์อย่างไร (KPI ไหน ถี่แค่ไหน ใครดู)?",
        "ตัวชี้วัดใดจะทำให้บอร์ดเชื่อว่าโครงการ AI สำเร็จ?",
        "โครงการปรับปรุงที่ผ่านมาเคยลองอะไร และผลเป็นอย่างไร?",
        "ใครจะเป็น Sponsor, ผู้รับรองผลทดสอบ และ Key User หลัก?",
        "เวลาที่ประหยัดได้ (ไม่ลดคน) จะนำไปใช้ทำกิจกรรมมูลค่าสูงใด?"
      ]
    },
    {
      role: "Production Supervisor",
      duration: "45–60 นาที",
      target: "T03 §A–§D",
      prompts: [
        "เล่าลำดับการทำงานจริงใน 1 กะ ตั้งแต่เริ่มเดินเครื่องจนส่งมอบกะ",
        "จุดไหนของไลน์ที่งานมักรอ/คิวสะสมมากที่สุด และเพราะอะไร?",
        "เปลี่ยนรุ่น (Changeover) บ่อยแค่ไหน ใช้เวลานานเท่าไร และเสียอะไรบ้าง?",
        "บันทึกเครื่องหยุดอย่างไร (ใครจด จดเมื่อไร รหัสสาเหตุอะไร หมวด 'อื่นๆ' เยอะไหม)?",
        "นับของเสีย/งานแก้ที่สถานีไหน และรู้เมื่อไรว่าใช้วัตถุดิบเกินมาตรฐาน?",
        "อะไรจดบนกระดาษแล้วค่อยคีย์ทีหลัง ช้ากี่ชั่วโมง/กี่วัน?"
      ]
    },
    {
      role: "QA Lead",
      duration: "45 นาที",
      target: "T03 §C, §D · T04 D08/D16",
      prompts: [
        "ข้อบกพร่อง (Defect) ที่พบบ่อยที่สุดคืออะไร และพบที่สถานีไหน?",
        "แผนการตรวจ (Inspection plan) ตรวจอะไร ที่ไหน ถี่แค่ไหน ใช้วิธีอะไร?",
        "ใครตัดสินใจ Hold / Release / Rework ล็อตที่มีปัญหา?",
        "บันทึก NCR และข้อร้องเรียนลูกค้าไว้อย่างไร?",
        "สามารถสืบย้อนล็อตสำเร็จรูปกลับไปยังล็อตวัตถุดิบและค่าตั้งเครื่องได้ไหม?",
        "โรงงานอาหาร: จุด CCP อยู่ที่ไหนและบันทึกอย่างไร?"
      ]
    },
    {
      role: "Maintenance Lead",
      duration: "45–60 นาที",
      target: "T03 §C · T04 §A, D09",
      prompts: [
        "เครื่องจักรใดหยุดบ่อยที่สุด และเสียจากอาการอะไร?",
        "บันทึก Breakdown ที่ไหน (CMMS, สมุดบันทึก, แชต LINE)?",
        "มีรายการรหัสความเสียหาย (Failure-code list) หรือไม่?",
        "แผน PM ทำได้ตามตารางแค่ไหน?",
        "มีการตรวจสภาพ (Vibration, อุณหภูมิ, กระแสไฟฟ้า) หรือยัง?",
        "เวลาซ่อมเฉลี่ยเท่าไร และเครื่องหยุด 1 ชม. กระทบต้นทุนแค่ไหน?"
      ]
    },
    {
      role: "IT / OT Lead",
      duration: "60 นาที",
      target: "T04 §A, §B, §E, §F, §H",
      prompts: [
        "ระบบใดเก็บข้อมูลไลน์บ้าง และใครเป็นผู้ดูแล (ภายใน/Vendor)?",
        "เครือข่าย Office IT แยกจาก Production OT หรือไม่? มี Remote access หรือเปล่า?",
        "ปัจจุบันส่งออกข้อมูลได้วิธีใด (รายงาน, CSV จาก HMI, Manual export)?",
        "อนาคตอาจอ่านแบบ Read-only (เช่น OPC UA read role) ได้หรือไม่ (บันทึกไว้เท่านั้น)?",
        "ข้อมูลใดอยู่เฉพาะใน ERP และ Export มือได้หรือไม่ (กฎ R1)?",
        "นโยบาย Cloud / ข้อมูลนอกประเทศไทย / นาฬิกาเครื่องซิงก์ (พ.ศ. vs ค.ศ.)?"
      ]
    },
    {
      role: "Finance / Costing (ถ้ามี)",
      duration: "30–45 นาที",
      target: "T03 §F",
      prompts: [
        "แชร์โครงสร้างต้นทุนเป็น % ของรายได้ได้หรือไม่?",
        "กำหนดและอัปเดต Standard cost บ่อยแค่ไหน?",
        "คิดมูลค่าของเสียจากค่าวัตถุดิบอย่างเดียว หรือรวมค่าแปรรูปด้วย?",
        "มีตัวเลขต้นทุนเครื่องหยุดต่อชั่วโมง หรือ Margin ต่อหน่วยหรือไม่?",
        "โครงสร้างค่าไฟฟ้า (TOU / Demand charge) และอัตราต้นทุนถือครองสต็อก?"
      ]
    }
  ];

  var T02_EXIT = [
    { id: "1", text: "ทบทวนภาพถ่ายทั้งหมดร่วมกับผู้ประสานงานโรงงาน และลบรูปที่ไม่อนุญาตหน้างานทันที", checked: true },
    { id: "2", text: "กรอก Data Receipt Log ครบทุกไฟล์ที่ได้รับ (แหล่งที่มา เจ้าของ ระดับชั้นความลับ PDPA Y/N)", checked: true },
    { id: "3", text: "ยืนยันว่าไม่ได้คัดลอกสูตรผลิต/Formulation โดยไม่มีความยินยอมเป็นลายลักษณ์อักษร", checked: true },
    { id: "4", text: "ตกลง Data Request Log ร่วมกัน (รายการ บทบาทเจ้าของ กำหนดส่ง ช่องทางรับส่ง)", checked: true },
    { id: "5", text: "กรอก T03 §A–§E และ T04 §A–§I ครบ หรือระบุช่องว่างเป็น 'unknown / to follow'", checked: true },
    { id: "6", text: "กรอกแถว R1 (T04 §D) และ R2 (T04 §E) ครบถ้วน", checked: true },
    { id: "7", text: "เสนอนัดประชุมทบทวนผล Gate G1 (ภายใน 10 วันทำการหลังเยี่ยมโรงงาน)", checked: true },
    { id: "8", text: "คืนบัตรผู้มาติดต่อ/PPE และเซ็นชื่อออกกับ Escort", checked: true },
    { id: "9", text: "แยกเก็บใบลงทะเบียนผู้เข้าร่วมออกจากไฟล์ข้อค้นพบ (PDPA)", checked: true }
  ];

  /* ---------------- T03: Process & Loss Map ---------------- */
  var T03_STATIONS = [
    { seq: "1", name: "จ่ายขวด/บรรจุภัณฑ์เปล่า (Depalletizer)", eqId: "L02-DEP-01", func: "ป้อนขวดเข้าสายลำเลียง", nomRate: "120 ขวด/นาที", obsCycle: "0.52 วิ/ขวด", crew: "1", wip: "12 ถาด", records: "ใบรับเข้า (กระดาษ)", checks: "ตรวจสภาพขวดด้วยตา", losses: "ขวดล้มติดราง", photo: "P-01" },
    { seq: "2", name: "ล้าง/เป่าสะอาด (Rinser)", eqId: "L02-RIN-01", func: "ล้างด้วยอากาศกรอง", nomRate: "120 ขวด/นาที", obsCycle: "0.52 วิ/ขวด", crew: "0 (ร่วม S1)", wip: "40 ขวด", records: "ไม่มีบันทึกอัตโนมัติ", checks: "เกจแรงดันลม (รายกะ)", losses: "微 Micro-stop เล็กน้อย", photo: "P-02" },
    { seq: "3", name: "เครื่องบรรจุหลัก (Rotary Filler)", eqId: "L02-FIL-01", func: "บรรจุของเหลว 500 มล.", nomRate: "110 ขวด/นาที", obsCycle: "0.68 วิ/ขวด", crew: "1", wip: "คิวแน่น 85 ขวด", records: "HMI count (ไม่ export) + ใบกะ", checks: "สุ่มชั่งน้ำหนักทุก 30 นาที", losses: "คอขวด · น้ำหนักเกิน/ล้น · หยุดบ่อย", photo: "P-03" },
    { seq: "4", name: "ปิดฝาและตรวจซีล (Capper & Seal)", eqId: "L02-CAP-01", func: "ขันฝาเกลียว + เช็กระดับ", nomRate: "120 ขวด/นาที", obsCycle: "0.55 วิ/ขวด", crew: "1", wip: "ขาดช่วง (Starved)", records: "Reject counter บนหน้าจอ", checks: "Torque check ทุก 1 ชม.", losses: "ฝาเบี้ยว/คัดทิ้ง", photo: "P-04" },
    { seq: "5", name: "ติดฉลากและพิมพ์วันที่ (Labeler/Inkjet)", eqId: "L02-LBL-01", func: "ติดฉลาก + พิมพ์ Lot/EXP", nomRate: "125 ขวด/นาที", obsCycle: "0.50 วิ/ขวด", crew: "1", wip: "25 ขวด", records: "Excel QC Lot check", checks: "ตรวจข้อความ Lot/EXP", losses: "เปลี่ยนม้วนฉลากช้า · พิมพ์เอียง", photo: "P-05" },
    { seq: "6", name: "บรรจุกล่องและห่อฟิล์ม (Case Packer)", eqId: "L02-PCK-01", func: "เรียงลงกล่อง 12 ขวด + ซีล", nomRate: "12 กล่อง/นาที", obsCycle: "5.2 วิ/กล่อง", crew: "2", wip: "18 กล่อง", records: "ERP รับ FG (หลังจบกะ)", checks: "ตรวจบาร์โค้ดและน้ำหนักกล่อง", losses: "รอขวดจาก S3 · กล่องติด", photo: "P-06" }
  ];

  // Clean minor typo in station 2 loss text immediately
  T03_STATIONS[1].losses = "Micro-stop เล็กน้อย";

  var T03_LOSSES = [
    { id: "L01", cat: "Downtime (เครื่องหยุด)", station: "S3", desc: "หัวบรรจุอุดตัน/ซีลวาล์วรั่วและรอปรับตั้ง", reason: "ไม่มีรหัสละเอียด (จด 'อื่นๆ' ~38%)", freq: "9 ครั้ง/สัปดาห์", mag: "32", unit: "นาที/ครั้ง", period: "6 เดือน", source: "Logbook + Excel (D06-11)", eq: "R", toldBy: "Prod. Sup.", photo: "P-03" },
    { id: "L02", cat: "Speed loss / Micro-stops", station: "S3–S4", desc: "ขวดติดราง/ฝาป้อนสะดุด 1–3 นาทีไม่จดบันทึก", reason: "No code", freq: "ประมาณ 15–20 ครั้ง/กะ", mag: "18", unit: "นาที/กะ", period: "สังเกต Day 1", source: "สังเกตหน้างาน (D06-13)", eq: "E", toldBy: "Operator / Obs.", photo: "P-04" },
    { id: "L03", cat: "Scrap / waste (ของเสีย)", station: "S3, S4", desc: "บรรจุล้น/ฝาเบี้ยว/ฉลากเสียต้องคัดทิ้ง", reason: "DEF-CAP / DEF-FILL", freq: "ทุกกะ", mag: "1.8", unit: "% ของผลิต", period: "6 เดือน", source: "QC Scrap Log (D06-08)", eq: "R", toldBy: "QA Lead", photo: "P-04" },
    { id: "L04", cat: "Rework (งานแก้)", station: "S5", desc: "ฉลากย่นหรือพิมพ์วันที่เลือนต้องลอกติดใหม่", reason: "RWK-LBL", freq: "3–4 ล็อต/สัปดาห์", mag: "240", unit: "ขวด/ครั้ง", period: "6 เดือน", source: "Excel QC (D06-08)", eq: "R", toldBy: "QA Lead", photo: "P-05" },
    { id: "L05", cat: "Over-standard material (ใช้วัตถุดิบเกินเกณฑ์)", station: "S3", desc: "ตั้งค่าน้ำหนักเผื่อเกิน (Overfill) เพื่อกันต่ำกว่าเกณฑ์", reason: "No code", freq: "ต่อเนื่อง", mag: "6.5", unit: "กรัม/ขวด (avg)", period: "สุ่มชั่ง Day 1", source: "ใบเช็กน้ำหนัก (D06-05 vs D02-05)", eq: "R", toldBy: "QA / Sup.", photo: "P-03" },
    { id: "L06", cat: "Energy (พลังงาน)", station: "ทั้งไลน์", desc: "ไม่มี Sub-meter รายไลน์ ใช้สัดส่วนค่าไฟรวมอาคาร", reason: "No sub-meter", freq: "ต่อเนื่อง", mag: "—", unit: "kWh", period: "12 เดือน", source: "บิลไฟฟ้ารวม (D10-04)", eq: "E", toldBy: "Facility", photo: "—" },
    { id: "L07", cat: "Inventory (สต็อก)", station: "คลัง", desc: "ไม่ได้อยู่ในปัญหาหลักที่เลือกในรอบนี้", reason: "n/a", freq: "—", mag: "—", unit: "THB", period: "—", source: "D11-02", eq: "E", toldBy: "—", photo: "—" },
    { id: "L08", cat: "Logistics (ขนส่ง)", station: "ขนส่ง", desc: "อยู่นอกขอบเขตไลน์ L-02", reason: "n/a", freq: "—", mag: "—", unit: "THB", period: "—", source: "D12-07", eq: "E", toldBy: "—", photo: "—" },
    { id: "L09", cat: "Working time (เวลาแรงงาน — คนเท่าเดิม)", station: "S5–S6", desc: "ชั่วโมงทำงานแก้ฉลากและเปลี่ยนรุ่นนาน (ไม่มีการลดคน)", reason: "Changeover / Rework", freq: "รายสัปดาห์", mag: "14", unit: "ชม./สัปดาห์", period: "ประมาณการ", source: "สัมภาษณ์ Sup. (D06-02)", eq: "E", toldBy: "Prod. Sup.", photo: "P-06" },
    { id: "L10", cat: "Quality defects (อื่นๆ)", station: "S4", desc: "รอยขูดขีดบนขวดหลังผ่านราง", reason: "DEF-SCR", freq: "สุ่มตรวจกะ", mag: "0.4", unit: "%", period: "6 เดือน", source: "QC Log (D08-10)", eq: "R", toldBy: "QA Lead", photo: "—" }
  ];

  var T03_DECISIONS = [
    { id: "DP01", decision: "จัดลำดับ SKU และเวลาเปลี่ยนรุ่นประจำกะ", station: "ทั้งไลน์", who: "Prod. Supervisor", trigger: "ก่อนเริ่มกะ / วัตถุดิบขาด", info: "แผนรายสัปดาห์ Excel + สอบถามคลัง", recorded: "ไวท์บอร์ด + Excel", timeAvail: "15–30 นาที", freq: "วันละ 2 ครั้ง", consequence: "เปลี่ยนรุ่นซ้ำ เสียเวลาเดินไลน์", support: "Excel + ประสบการณ์", limitOwner: "Planning Lead" },
    { id: "DP02", decision: "ปรับค่าตั้งหัวบรรจุ (Fill weight/Speed) เมื่อน้ำหนักแกว่ง", station: "S3", who: "Operator / Sup.", trigger: "สุ่มชั่งพบต่ำกว่า/เกินเกณฑ์", info: "ผลชั่งสุ่ม 30 นาที + ค่าบน HMI", recorded: "กระดาษเช็กน้ำหนัก", timeAvail: "5–10 นาที", freq: "3–5 ครั้ง/กะ", consequence: "Overfill เปลืองวัตถุดิบ หรือ Underfill ต้องกัก", support: "ประสบการณ์ช่าง", limitOwner: "Process Engineer" },
    { id: "DP03", decision: "สั่งหยุดไลน์และเรียกทีมซ่อมบำรุง", station: "S3–S4", who: "Prod. Supervisor", trigger: "หยุด >10 นาที หรือซีลเสียติดกัน", info: "ดูอาการหน้าเครื่อง", recorded: "LINE กลุ่ม + Logbook", timeAvail: "ทันที", freq: "2–3 ครั้ง/สัปดาห์", consequence: "Downtime บานปลาย / เสียผลผลิต", support: "ประสบการณ์", limitOwner: "Maint. Lead" },
    { id: "DP04", decision: "กัก/ปล่อย/สั่งแก้ล็อต (Hold / Release / Rework)", station: "S4–S6", who: "QA Lead", trigger: "พบ Defect เกิน AQL", info: "ผลสุ่ม QC + ประวัติการผลิตกะ", recorded: "ใบ NCR (กระดาษ/PDF)", timeAvail: "1–4 ชม.", freq: "1–2 ครั้ง/สัปดาห์", consequence: "ของเสียหลุดไปลูกค้า หรือสต็อกค้าง", support: "SOP + Excel", limitOwner: "QA Manager" }
  ];

  var T03_KPIS = [
    { name: "Good output per hour (ผลผลิตดีต่อชั่วโมง)", def: "ขวดผ่าน QC / ชม. เดินจริง (D06-07)", unit: "ขวด/ชม.", period: "6 เดือนล่าสุด", value: "5,420", source: "ExcelShift (D06-07)", eq: "R", owner: "Prod. Sup.", status: "proposed" },
    { name: "Defect rate / First-pass yield (FPY)", def: "1 − (Scrap + Rework) / Total input", unit: "%", period: "6 เดือนล่าสุด", value: "2.3% / 97.7%", source: "QC Log (D06-08, D08-20)", eq: "R", owner: "QA Lead", status: "proposed" },
    { name: "Unplanned downtime (เวลาหยุดนอกแผน)", def: "รวมชั่วโมงหยุดเสีย/ขัดข้อง (D06-11)", unit: "ชม./เดือน", period: "6 เดือนล่าสุด", value: "38.5", source: "Logbook + Excel", eq: "R", owner: "Maint. Lead", status: "to_measure" },
    { name: "Material use vs standard (Overfill)", def: "(น้ำหนักจริง − มาตรฐาน) / มาตรฐาน", unit: "%", period: "สุ่มชั่ง 1 กะ", value: "+1.3%", source: "ใบเช็กน้ำหนัก (D06-05)", eq: "E", owner: "QA / Process", status: "to_measure" },
    { name: "OEE (ทางเลือก — ใช้นิยามร่วม)", def: "Availability × Performance × Quality", unit: "%", period: "6 เดือนล่าสุด", value: "66.4%", source: "Excel รายเดือน (D06-15)", eq: "R", owner: "Plant Mgr.", status: "proposed" },
    { name: "kWh per good unit (พลังงานต่อหน่วยดี)", def: "ไม่สามารถแยกเฉพาะไลน์ L-02 ได้", unit: "kWh/หน่วย", period: "—", value: "รอติด Sub-meter", source: "บิลไฟฟ้ารวม (D10-04)", eq: "E", owner: "Facility", status: "to_measure" },
    { name: "Stock holding cost (ต้นทุนถือครองสต็อก)", def: "ไม่ใช้เป็น KPI หลักของไลน์ L-02", unit: "THB/งวด", period: "—", value: "n/a", source: "D11-02", eq: "E", owner: "Warehouse", status: "proposed" }
  ];

  var T03_COST_STRUCTURE = [
    { key: "revenue", label: "รายได้รวม (Revenue)", val: "420,000,000", pct: 100, period: "FY2025 (ตัวอย่าง)", src: "P&L ประมาณการ", eq: "R", color: "#14113A" },
    { key: "raw", label: "วัตถุดิบและบรรจุภัณฑ์ (Raw material)", val: "239,400,000", pct: 57, period: "FY2025 (ตัวอย่าง)", src: "P&L", eq: "R", color: "#14113A" },
    { key: "labor", label: "ค่าแรงทางตรง (Direct labour)", val: "46,200,000", pct: 11, period: "FY2025 (ตัวอย่าง)", src: "P&L", eq: "R", color: "#4B3DFF" },
    { key: "energy", label: "ค่าพลังงาน (Energy)", val: "25,200,000", pct: 6, period: "FY2025 (ตัวอย่าง)", src: "บิลไฟฟ้า+แก๊ส", eq: "R", color: "#2F2FE4" },
    { key: "maint", label: "ค่าซ่อมบำรุง (Maintenance)", val: "16,800,000", pct: 4, period: "FY2025 (ตัวอย่าง)", src: "P&L", eq: "R", color: "#6D63FF" },
    { key: "otherProd", label: "ต้นทุนการผลิตอื่น (Other prod. cost)", val: "29,400,000", pct: 7, period: "FY2025 (ตัวอย่าง)", src: "P&L", eq: "E", color: "#8B89B5" },
    { key: "otherExp", label: "ค่าใช้จ่ายอื่นๆ (SG&A / Other)", val: "33,600,000", pct: 8, period: "FY2025 (ตัวอย่าง)", src: "P&L", eq: "R", color: "#B9B7CC" },
    { key: "profit", label: "กำไรจากการดำเนินงาน (Operating profit)", val: "29,400,000", pct: 7, period: "FY2025 (ตัวอย่าง)", src: "คำนวณจาก P&L", eq: "R", color: "#15803D" }
  ];

  var T03_UNIT_VALUES = [
    { input: "ต้นทุนวัตถุดิบ/บรรจุภัณฑ์มาตรฐาน", val: "12.50", unit: "THB / ขวด", src: "D13-02 (Standard cost)", date: "ม.ค. 2027", eq: "R" },
    { input: "ต้นทุนเวลาเครื่องหยุด / Margin สูญเสีย", val: "8,500", unit: "THB / ชม.", src: "D13-10 (ประมาณการ)", date: "ก.พ. 2027", eq: "E" },
    { input: "อัตราค่าไฟฟ้าเฉลี่ย (TOU / Demand)", val: "4.35", unit: "THB / kWh", src: "D10-04 (บิลล่าสุด)", date: "ม.ค. 2027", eq: "M" },
    { input: "มูลค่ากู้คืน / กำจัดของเสีย", val: "-0.80", unit: "THB / กก.", src: "D13-13 (ค่ากำจัด)", date: "ก.พ. 2027", eq: "E" },
    { input: "อัตราต้นทุนถือครองสต็อก", val: "14.0", unit: "% / ปี", src: "D13-08 (Finance)", date: "ก.พ. 2027", eq: "E" },
    { input: "อัตราค่าแรงเฉลี่ย (ประเมินเวลาทำงาน)", val: "95", unit: "THB / ชม.", src: "D13-06 (Aggregated)", date: "ก.พ. 2027", eq: "R" },
    { input: "ค่าขนส่งเฉลี่ย", val: "n/a", unit: "THB / เที่ยว", src: "D12-07 (นอกขอบเขต)", date: "-", eq: "E" }
  ];

  var T03_VALUATION = [
    { lossId: "L01", label: "Downtime เครื่องบรรจุ (S3)", qty: "462 ชม./ปี (38.5×12)", unitVal: "8,500 THB/ชม.", annualVal: "≈ 3,927,000 THB*", numVal: 3927000, eq: "E", confirm: true },
    { lossId: "L05", label: "Overfill วัตถุดิบเกินมาตรฐาน (S3)", qty: "≈ 160,000 ขวดเทียบเท่า", unitVal: "12.50 THB/ขวด", annualVal: "≈ 2,000,000 THB*", numVal: 2000000, eq: "E", confirm: true },
    { lossId: "L03", label: "Scrap / ของเสียคัดทิ้ง (S3–S4)", qty: "≈ 128,000 ขวด/ปี", unitVal: "12.50 THB/ขวด", annualVal: "≈ 1,600,000 THB*", numVal: 1600000, eq: "R", confirm: true },
    { lossId: "L02", label: "Micro-stops / Speed loss (S3–S4)", qty: "≈ 156 ชม./ปี (ประมาณการ)", unitVal: "8,500 THB/ชม.", annualVal: "≈ 1,326,000 THB*", numVal: 1326000, eq: "E", confirm: true },
    { lossId: "L04", label: "Rework ลอกติดฉลากใหม่ (S5)", qty: "≈ 43,000 ขวด/ปี", unitVal: "3.20 THB/ขวด (ค่าฉลาก+แรง)", annualVal: "≈ 137,600 THB*", numVal: 137600, eq: "R", confirm: false }
  ];

  /* ---------------- T04: Equipment & Data Inventory ---------------- */
  var T04_MACHINES = [
    { seq: "1", idAlias: "L02-DEP-01 (Depal)", cls: "Handling", model: "Brand-X DP200", plc: "PLC ตระกูล A (Compact)", hmi: "HMI 7\u2033", signals: "สถานะ Run/Stop, Alarm", sensors: "Photo-eye ปกติ / ไม่มี counter อัปโหลด", hist: "ไม่เก็บ", proto: "EtherNet/IP", exp: "ไม่มี (ดูหน้าจอ)", admin: "Maint.", ro: "unknown", note: "ต้องตรวจรุ่น FW รอบถัดไป" },
    { seq: "2", idAlias: "L02-RIN-01 (Rinser)", cls: "Cleaning", model: "Brand-X RN120", plc: "PLC ตระกูล A", hmi: "ใช้ร่วม S1", signals: "แรงดันลม, สถานะ", sensors: "Pressure switch (ไม่มี analog log)", hist: "ไม่เก็บ", proto: "Modbus RTU", exp: "ไม่มี", admin: "Maint.", ro: "unknown", note: "พิจารณาเซนเซอร์เพิ่มภายหลัง" },
    { seq: "3", idAlias: "L02-FIL-01 (Filler)", cls: "Filling", model: "Brand-Y RF36", plc: "PLC ตระกูล B (S7-class)", hmi: "HMI 12\u2033 Touchscreen", signals: "ความเร็ว, นับขวด, อุณหภูมิ, Alarm code", sensors: "มี Flow/Temp · ขาด Inline checkweigher", hist: "FIFO 7 วันใน HMI", proto: "PROFINET / OPC UA?", exp: "CSV manual USB (ไม่สม่ำเสมอ)", admin: "Vendor + Maint.", ro: "Y", note: "ตรวจความสามารถ OPC UA read-only รอบ G2" },
    { seq: "4", idAlias: "L02-CAP-01 (Capper)", cls: "Capping", model: "Brand-Y CP12", plc: "PLC ตระกูล B", hmi: "HMI 10\u2033", signals: "Reject count, Torque fault", sensors: "ไม่มีบันทึกแรงบิดรายหัว", hist: "ไม่เก็บ", proto: "PROFINET", exp: "จดลงใบกะ", admin: "Maint.", ro: "unknown", note: "ควรติด Torque/vision เสริมถ้าจำเป็น" },
    { seq: "5", idAlias: "L02-LBL-01 (Labeler)", cls: "Labeling", model: "Brand-Z LB150", plc: "PLC ตระกูล C", hmi: "HMI 7\u2033 + Inkjet panel", signals: "ความเร็ว, Count, สถานะ", sensors: "ไม่มีกล้องตรวจฉลาก/วันที่", hist: "ไม่เก็บ", proto: "Proprietary / Serial", exp: "จดลงใบกะ", admin: "Vendor", ro: "N", note: "Vendor ล็อกรหัส — อาจต้องใช้ external sensor" },
    { seq: "6", idAlias: "L02-PCK-01 (Packer)", cls: "Packing", model: "Brand-Z PK12", plc: "PLC ตระกูล C", hmi: "HMI 10\u2033", signals: "นับกล่อง, Alarm", sensors: "Checkweigher ปลายไลน์ (แสดงผลอย่างเดียว)", hist: "ไม่เก็บ", proto: "Modbus TCP", exp: "ไม่มี", admin: "Maint.", ro: "unknown", note: "เช็กพอร์ต Modbus read-only gateway" }
  ];

  var T04_SYSTEMS = [
    { name: "ERP — ดู §D (กฎ R1)", product: "ตัวอย่าง ERP v12", owner: "IT / Finance", users: "บัญชี, วางแผน, คลัง", codes: "D02, D03, D04, D11, D13", hist: "60", expToday: "XLSX รายเดือน (Export มือ)", roFuture: "นอกขอบเขต (Manual export เท่านั้น — R1)", note: "ห้ามขอ API/DB credentials" },
    { name: "MES / รายงานผลผลิต", product: "ไม่มี", owner: "—", users: "—", codes: "D06-xx", hist: "0", expToday: "ไม่มี", roFuture: "n/a", note: "ใช้ Excel แทน" },
    { name: "SCADA / HMI", product: "Stand-alone HMI รายเครื่อง", owner: "Maintenance", users: "Operator", codes: "D06-10, D07-xx", hist: "0.2 (7 วัน)", expToday: "ไม่มี (S3 USB CSV บางครั้ง)", roFuture: "Read-only OPC UA / Gateway (บันทึกเท่านั้น)", note: "ไม่มี Historian กลาง" },
    { name: "Historian", product: "ไม่มี", owner: "—", users: "—", codes: "D07-02, 03", hist: "0", expToday: "ไม่มี", roFuture: "ต้องประเมินรอบ G2", note: "ช่องว่างข้อมูลหลัก" },
    { name: "LIMS / QC", product: "ไม่มี (ใช้ Excel)", owner: "QA Lead", users: "QC Inspector", codes: "D08-xx", hist: "12", expToday: "XLSX รายเดือน", roFuture: "File drop / Upload (อ่านอย่างเดียว)", note: "บันทึกหลังตรวจจริง 2–4 ชม." },
    { name: "CMMS / ซ่อมบำรุง", product: "ไม่มี (Excel + แชต)", owner: "Maint. Lead", users: "ช่างซ่อมบำรุง", codes: "D09-xx", hist: "9", expToday: "XLSX (ไม่ครบทุกเคส)", roFuture: "File drop (Excel)", note: "แชต LINE ไม่นำเข้าระบบ (PDPA)" },
    { name: "WMS / สต็อก", product: "โมดูลคลังใน ERP", owner: "Warehouse", users: "จนท.คลัง", codes: "D11-xx", hist: "36", expToday: "XLSX รายสัปดาห์", roFuture: "Manual export (R1)", note: "—" },
    { name: "มิเตอร์พลังงาน / BMS", product: "Main MDB เดียว", owner: "Facility", users: "วิศวกรอาคาร", codes: "D10-xx", hist: "12", expToday: "PDF บิลไฟฟ้า", roFuture: "ต้องติด Sub-meter เพิ่มถ้าเน้นพลังงาน", note: "ยังไม่แยก L-02" },
    { name: "Excel Workbooks", product: "Shift Report, OEE, Scrap", owner: "Prod. Sup.", users: "Sup., Admin", codes: "D06, D08, D09", hist: "12", expToday: "แชร์โฟลเดอร์ออฟฟิศ", roFuture: "Scheduled file drop (ผ่านผู้ดูแล)", note: "รูปแบบไฟล์เปลี่ยนบางเดือน" },
    { name: "แบบฟอร์มกระดาษ", product: "Downtime / Weight check", owner: "Operator", users: "Operator, Sup.", codes: "D17-16", hist: "6", expToday: "สแกน/คีย์มือเข้า Excel", roFuture: "n/a (ต้องปรับรูปแบบบันทึก)", note: "ล่าช้า ~1 กะ" },
    { name: "ช่องทางไม่เป็นทางการ (LINE)", product: "กลุ่มแจ้งซ่อม/ส่งกะ", owner: "Sup. / Maint.", users: "ทีมปฏิบัติการ", codes: "D17-17", hist: "—", expToday: "ไม่รวบรวม", roFuture: "ไม่เก็บ (PDPA risk)", note: "บันทึกเพียงว่ามีใช้งานอยู่" }
  ];

  var T04_DOMAINS = [
    { code: "D01", name: "โครงสร้างองค์กรและโรงงาน", items: "D01-02, 04, 05", mvp: true, exists: "Y", where: "Layout PDF / Excel", hist: "12+", fmt: "PDF, XLSX", owner: "Eng. Lead", gap: "รหัสเครื่องไม่ตรงกันระหว่างแผนก" },
    { code: "D02", name: "ข้อมูลสินค้าและวัสดุ (Master)", items: "D02-01, 02, 05, 06, 11", mvp: true, exists: "Partial", where: "ERP (Confidential)", hist: "36+", fmt: "XLSX", owner: "R&D / Plan", gap: "เก็บเฉพาะการมีอยู่ของสูตร ห้ามนำสูตรออก" },
    { code: "D03", name: "ซัพพลายเออร์และล็อตวัตถุดิบ", items: "D03-08, 09", mvp: false, exists: "Partial", where: "ERP + PDF COA", hist: "12", fmt: "PDF scan", owner: "QA / Purchasing", gap: "ไม่เชื่อมกับล็อตผลิตอัตโนมัติ" },
    { code: "D04", name: "ลูกค้าและคำสั่งซื้อ", items: "D04-04, 07", mvp: false, exists: "Y", where: "ERP", hist: "36", fmt: "XLSX", owner: "Sales", gap: "Export มือ (R1)" },
    { code: "D05", name: "แผนการผลิตและจัดตาราง", items: "D05-01, 04, 05", mvp: false, exists: "Y", where: "Excel รายสัปดาห์", hist: "12", fmt: "XLSX", owner: "Planning", gap: "แผนแก้บ่อย ไม่มี version log" },
    { code: "D06", name: "บันทึกการผลิตจริง (Execution)", items: "D06-01,03,04,05,07,08,10,11,19", mvp: true, exists: "Partial", where: "กระดาษ → Excel", hist: "6", fmt: "XLSX, Paper", owner: "Prod. Sup.", gap: "คีย์ช้า 1 กะ · ขาด D06-10/13 ระดับนาที" },
    { code: "D07", name: "ข้อมูลอนุกรมเวลา (Time-series)", items: "D07-01, 03, 04", mvp: true, exists: "N", where: "ไม่มี Historian", hist: "0", fmt: "Screen only", owner: "IT/OT", gap: "ขาด Time-series & Tag list ทั้งไลน์" },
    { code: "D08", name: "คุณภาพ (Quality / QC)", items: "D08-05, 06, 10, 13, 15", mvp: true, exists: "Y", where: "Excel QC + PDF", hist: "12", fmt: "XLSX, PDF", owner: "QA Lead", gap: "เชื่อมย้อนล็อตวัตถุดิบยาก" },
    { code: "D09", name: "ซ่อมบำรุง (Maintenance)", items: "D09-05, 07, 08", mvp: true, exists: "Partial", where: "Excel + LINE", hist: "9", fmt: "XLSX", owner: "Maint. Lead", gap: "ไม่มี Failure-code มาตรฐาน" },
    { code: "D10", name: "พลังงานและสาธารณูปโภค", items: "D10-01, 03, 04", mvp: true, exists: "Partial", where: "บิล PDF รวมอาคาร", hist: "12", fmt: "PDF", owner: "Facility", gap: "ไม่มี Sub-meter แยกไลน์ L-02" },
    { code: "D11", name: "สต็อกและคลังสินค้า", items: "D11-02", mvp: true, exists: "Y", where: "ERP WMS", hist: "36", fmt: "XLSX", owner: "Warehouse", gap: "Export มือ (R1)" },
    { code: "D12", name: "โลจิสติกส์และขนส่ง", items: "D12-05, 07", mvp: false, exists: "na", where: "นอกขอบเขต", hist: "-", fmt: "-", owner: "Logistics", gap: "ไม่ใช้ในขอบเขต L-02" },
    { code: "D13", name: "ต้นทุนและการเงิน", items: "D13-02, 10", mvp: true, exists: "Partial", where: "ERP Costing", hist: "24", fmt: "XLSX", owner: "Finance", gap: "D13-10 ยังไม่มีค่าชัดเจน ต้องประเมิน" },
    { code: "D14", name: "HR และกะทำงาน (ยอดรวมเท่านั้น)", items: "D14-06", mvp: false, exists: "Y", where: "Excel กะ (Aggregated)", hist: "12", fmt: "XLSX", owner: "HR / Sup.", gap: "PDPA: ไม่เก็บรายชื่อบุคคล (D14-01/03/08-10)" },
    { code: "D15", name: "EHS และสิ่งแวดล้อม", items: "D15-06, 07", mvp: false, exists: "Partial", where: "แฟ้ม จป.", hist: "12", fmt: "Paper/PDF", owner: "Safety", gap: "—" },
    { code: "D16", name: "ความปลอดภัยอาหาร (เฉพาะอาหาร)", items: "D16-03, 04", mvp: true, exists: "Y", where: "Log CCP กระดาษ/PDF", hist: "12", fmt: "Paper/PDF", owner: "QA Lead", gap: "เป็นกระดาษ ไม่ดิจิทัล" },
    { code: "D17", name: "เอกสารและความรู้ (SOP/Log)", items: "D17-01,03,04,05,09,10,11,16", mvp: true, exists: "Partial", where: "Share folder + กระดาษ", hist: "12", fmt: "PDF, Paper", owner: "DCC / Sup.", gap: "ไม่เก็บ D17-17 (LINE chat)" },
    { code: "D18", name: "ข้อมูลอ้างอิงหลัก (Ref. Data)", items: "D18-01,02,04,05,08,09", mvp: true, exists: "Partial", where: "Excel", hist: "6", fmt: "XLSX", owner: "Prod. Sup.", gap: "Reason-code ไม่ครบ ('อื่นๆ' 38%)" },
    { code: "D19", name: "ธรรมาภิบาลข้อมูล (Governance)", items: "D19-01,02,04,06,08,09,10", mvp: true, exists: "N", where: "ยังไม่มีมาตรฐานกลาง", hist: "0", fmt: "-", owner: "IT / Eng.", gap: "ต้องสร้าง Cross-ref & KPI dict รอบโครงการ" }
  ];

  var T04_ADDONS = [
    { code: "A1", name: "โลหะ (Metal)", items: "A1-02, A1-11, A1-15", exists: "na", where: "ไม่ตรงอุตสาหกรรม", hist: "-", fmt: "-", owner: "-", gap: "-" },
    { code: "A2", name: "น้ำตาล (Sugar)", items: "A2-03, A2-04, A2-12", exists: "na", where: "ไม่ตรงอุตสาหกรรม", hist: "-", fmt: "-", owner: "-", gap: "ไม่เก็บ A2-01 (PDPA)" },
    { code: "A3", name: "บะหมี่กึ่งสำเร็จรูป (Instant noodles)", items: "A3-04, A3-11, A3-13", exists: "na", where: "ไม่ตรงอุตสาหกรรม", hist: "-", fmt: "-", owner: "-", gap: "-" },
    { code: "A4", name: "สินค้าอุปโภคบริโภค (Consumer goods)", items: "A4-03, A4-05, A4-09", exists: "Partial", where: "Excel บรรจุ/Lot", hist: "6", fmt: "XLSX", owner: "Prod. Sup.", gap: "ไม่เก็บ A4-19 (PDPA)" }
  ];

  var T04_IDS = [
    { seq: "1", machine: "Depalletizer (S1)", plc: "DEP1_", hmi: "DEP-01", cmms: "M-L2-01", erp: "FA-2041", op: "เครื่องเรียงขวด", ok: "N" },
    { seq: "3", machine: "Rotary Filler (S3)", plc: "FLR_M01", hmi: "FILLER-2", cmms: "M-L2-03", erp: "FA-2043", op: "เครื่องเติมหัวหมุน", ok: "N" },
    { seq: "4", machine: "Capper (S4)", plc: "CAP_02", hmi: "CAP-2A", cmms: "M-L2-04", erp: "FA-2044", op: "เครื่องปิดฝา", ok: "Partial" },
    { seq: "5", machine: "Labeler (S5)", plc: "LBL150", hmi: "LABELER", cmms: "M-L2-05", erp: "FA-2045", op: "เครื่องติดฉลาก", ok: "Partial" }
  ];

  /* ---------------- T05: CEO-Ready Diagnostic Report ---------------- */
  var T05_FINDINGS = [
    { text: "คอขวดหลักอยู่ที่เครื่องบรรจุหลัก S3 (L02-FIL-01) พบคิวสะสมก่อนเครื่องและสถานี S4–S6 รอชิ้นงานต่อเนื่อง", source: "T03 §A, §B (Obs. Day 1)" },
    { text: "ความสูญเสียใหญ่ที่สุด 2 อันดับแรก (ประมาณการเบื้องต้น) คือ Unplanned Downtime ที่ S3 (~38.5 ชม./เดือน) และการบรรจุเกินเกณฑ์/Overfill (+1.3%) — ต้องยืนยันด้วยการวัดจริงก่อนตั้งเป้าโครงการ", source: "T03 §C, §F.3 (R/E)" },
    { text: "ยังไม่มี Historian หรือ Time-series จาก PLC (D07 = ไม่มี) และไม่มี Sub-meter พลังงานแยกไลน์ L-02 (D10 = บางส่วน)", source: "T04 §A, §C (Day 2)" },
    { text: "คุณภาพข้อมูลตั้งต้นมีช่องว่างด้านรหัสสาเหตุเครื่องหยุด (~38% ลงเป็น 'อื่นๆ') และรหัสเครื่องจักรไม่ตรงกันระหว่าง PLC/HMI/CMMS/ERP", source: "T04 §G (G1b check)" },
    { text: "ข้อมูลต้นทุน/คลังที่จำเป็นอยู่ใน ERP ซึ่งสามารถส่งออกไฟล์ด้วยมือ (Manual export) ได้รายเดือน ตามกฎ R1 ไม่ต้องเชื่อมต่อ ERP", source: "T04 §D (IT/OT + Finance)" }
  ];

  var T05_CANDIDATES = [
    { rank: "1", loss: "Downtime เครื่องบรรจุ (S3)", name: "04 IRIS Uptime Intelligence", why: "วิเคราะห์สาเหตุเครื่องหยุด ตรวจจับความผิดปกติ และช่วยวางแผนบำรุงรักษา", domains: "D06-10/11, D07, D09", blocker: "ขาด Historian / Reason-code 'อื่นๆ' 38%", active: true },
    { rank: "2", loss: "Overfill + Scrap/Rework (S3–S4)", name: "02 IRIS Plant Copilot / 03 Yield Intelligence", why: "หาสาเหตุวัตถุดิบเกินเกณฑ์และของเสีย แนะนำค่าตั้งเครื่องที่เหมาะสม", domains: "D06-05/08, D07, D08", blocker: "ขาดข้อมูลตั้งค่าจริงรายชั่วโมง & Checkweigher", active: true },
    { rank: "—", loss: "พลังงานต่อหน่วย (ไม่ชัดเพราะไม่มีมิเตอร์)", name: "05 IRIS Energy Optimizer", why: "ประเมินการสูญเสียพลังงานเทียบกำลังผลิต", domains: "D10-03, D06-07", blocker: "ไม่มี Sub-meter แยกไลน์ L-02 (ข้ามรอบแรก)", active: false },
    { rank: "—", loss: "สต็อก / ขนส่ง (นอกขอบเขต L-02)", name: "01 IRIS PlanFlow", why: "วางแผนผลิต สต็อก และขนส่งจากคาดการณ์ความต้องการ", domains: "D04, D05, D11, D12", blocker: "ไม่ใช่ปัญหาหลักที่โรงงานเลือกในรอบนี้", active: false }
  ];

  var T05_HANDOFF = [
    { group: "E1", label: "Problem and loss", content: "รายการ Loss จัดลำดับความสำคัญ สัดส่วนต้นทุน และความเชื่อมโยงกระบวนการหลัก", ptr: "T05 §3 · T03 §C, §F", status: "full" },
    { group: "E2", label: "Baseline", content: "ตาราง KPI Baseline พร้อม EQ และผลสถานะ Gate G1", ptr: "T05 §4, §10", status: "partial" },
    { group: "E3", label: "Data availability", content: "ตาราง D01–D19 ความครอบคลุม MVP และผลตรวจ G1b", ptr: "T05 §5 · T04 §C, §G", status: "full" },
    { group: "E4", label: "Systems & connectivity", content: "ทะเบียน L0 ความเป็นไปได้ Read-only และเงื่อนไขเครือข่าย R2", ptr: "T04 §A, §B, §E", status: "full" },
    { group: "E5", label: "People and roles", content: "Sponsor, ผู้รับรองผลทดสอบ, Key Users และเจ้าของข้อมูล (บทบาทเท่านั้น)", ptr: "T01 §8", status: "full" },
    { group: "E6", label: "Constraints", content: "R1, R2, Read-only, PDPA, ความปลอดภัย, ช่องว่างฮาร์ดแวร์, แรงงาน", ptr: "T05 §6", status: "full" },
    { group: "E7", label: "Existing readiness", content: "ผลประเมินความพร้อมเดิมหรือผลบัตร Lab 1 (ถ้ามี) และข้อจำกัด", ptr: "T01 §3 · T05 Compare", status: "full" }
  ];

  var T05_OPEN_ITEMS = [
    { item: "ส่งออกไฟล์ CSV จาก HMI เครื่อง S3 (ย้อนหลัง 7 วัน) เพื่อตรวจความสมบูรณ์ของ Timestamp", owner: "IT / OT Lead", due: "2027-02-18", status: "รอดำเนินการ" },
    { item: "ยืนยันต้นทุนเครื่องหยุดต่อชั่วโมง (D13-10) จากฝ่ายบัญชีต้นทุน", owner: "Finance / Costing", due: "2027-02-20", status: "รอดำเนินการ" },
    { item: "เริ่มแยกบันทึกสาเหตุ Downtime แทนหมวด 'อื่นๆ' เป็นเวลา 2 สัปดาห์เพื่อตั้ง Baseline ที่แม่นขึ้น", owner: "Prod. Supervisor", due: "2027-02-25", status: "กำลังเตรียม" },
    { item: "กำหนดรหัสกลาง (Mapping table) สำหรับเครื่องหลัก 6 เครื่องบนไลน์ L-02", owner: "Eng. + Maint.", due: "2027-02-28", status: "รอดำเนินการ" }
  ];

  return {
    ROUTES: ROUTES,
    SAMPLE_META: SAMPLE_META,
    T01_DATA_PREP: T01_DATA_PREP,
    T01_SYSTEMS: T01_SYSTEMS,
    T01_ATTENDEES: T01_ATTENDEES,
    T01_DOCS: T01_DOCS,
    T02_TEAM: T02_TEAM,
    T02_P0_GATE: T02_P0_GATE,
    T02_DAY1: T02_DAY1,
    T02_DAY2: T02_DAY2,
    T02_COMPACT_1DAY: T02_COMPACT_1DAY,
    T02_ARRIVAL: T02_ARRIVAL,
    T02_INTERVIEWS: T02_INTERVIEWS,
    T02_EXIT: T02_EXIT,
    T03_STATIONS: T03_STATIONS,
    T03_LOSSES: T03_LOSSES,
    T03_DECISIONS: T03_DECISIONS,
    T03_KPIS: T03_KPIS,
    T03_COST_STRUCTURE: T03_COST_STRUCTURE,
    T03_UNIT_VALUES: T03_UNIT_VALUES,
    T03_VALUATION: T03_VALUATION,
    T04_MACHINES: T04_MACHINES,
    T04_SYSTEMS: T04_SYSTEMS,
    T04_DOMAINS: T04_DOMAINS,
    T04_ADDONS: T04_ADDONS,
    T04_IDS: T04_IDS,
    T05_FINDINGS: T05_FINDINGS,
    T05_CANDIDATES: T05_CANDIDATES,
    T05_HANDOFF: T05_HANDOFF,
    T05_OPEN_ITEMS: T05_OPEN_ITEMS
  };
})();
