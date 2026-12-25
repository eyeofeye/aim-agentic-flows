/* =========================================================================
   IRIS AIM Tool 1 (Lab 1) — AI Readiness for Factory Card
   data.js — aligned to Architecture v0.2 (schema_version 0.2.0):
   verbatim TH/EN anchors (§7), disqualifiers & caps with applies_in (§10),
   4-tier thresholds + Provisional state (§9), program_context (aim | pmu_b),
   lab1_note, lab2_check_items, lab2_outcome, and 5 demo presets.
   ข้อมูลตัวอย่าง / Sample data only — no real companies, no guaranteed savings.
   ========================================================================= */
(function () {
  'use strict';

  var LEVELS = [
    { value: 0, token: 'level.0', th: 'ไม่มี', en: 'None' },
    { value: 1, token: 'level.1', th: 'เริ่มต้น', en: 'Initial' },
    { value: 2, token: 'level.2', th: 'บางส่วน', en: 'Partial' },
    { value: 3, token: 'level.3', th: 'พร้อมนำร่อง', en: 'Pilot-ready' },
    { value: 4, token: 'level.4', th: 'แข็งแรง', en: 'Established' }
  ];
  var NOT_ASSESSED = { value: null, token: 'level.not_assessed', th: 'ยังไม่ได้ประเมิน', en: 'Not assessed' };

  var DIMENSIONS = [
    {
      id: 'dim_problem_value', weight: 1,
      th: 'ความชัดเจนของปัญหาและมูลค่า (ข้อมูลฐาน)', en: 'Problem & value clarity / baseline',
      short_th: 'ปัญหาและมูลค่า', short_en: 'Problem & value',
      anchors: [
        { th: 'ยังไม่ได้ระบุปัญหาการผลิตของสายการผลิตเป้าหมาย', en: 'No production problem stated for the target line.' },
        { th: 'ระบุปัญหาแบบกว้าง ๆ ยังไม่เชื่อมกับรายการต้นทุน และยังไม่ใช้ข้อมูลประกอบ', en: 'Problem stated in general terms; not linked to a cost line; no records used.' },
        { th: 'เชื่อมปัญหากับรายการต้นทุน (เช่น วัตถุดิบ พลังงาน เวลาหยุดเครื่อง) ประเมินความสูญเสียคร่าว ๆ ยังไม่ได้ใช้บันทึกการผลิต', en: 'Problem linked to a cost line (e.g. raw material, energy, downtime); loss estimated roughly, not from production records.' },
        { th: 'คำนวณมูลค่าความสูญเสียเป็นบาทต่อปีจากงบกำไรขาดทุน บันทึกการผลิต และต้นทุนมาตรฐาน สำหรับ 1 สายการผลิตและ 1 โซลูชัน พร้อมกำหนดตัวชี้วัด', en: 'Loss valued in baht/year from P&L, production records and standard cost for one line and one candidate solution; KPI defined.' },
        { th: 'เหมือนระดับ 3 และตกลงตัวเลขฐานกับฝ่ายการเงินของโรงงานแล้ว พร้อมแสดงสัดส่วนต้นทุนต่อยอดขาย', en: 'As level 3, plus baseline figures agreed with plant finance and cost-to-sales importance shown.' }
      ]
    },
    {
      id: 'dim_data', weight: 1,
      th: 'ความพร้อมและคุณภาพของข้อมูล', en: 'Data availability & quality',
      short_th: 'ข้อมูล', short_en: 'Data',
      anchors: [
        { th: 'ไม่มีบันทึกผลผลิต ความสูญเสีย หรือค่าการผลิตของสายเป้าหมาย ทั้งดิจิทัลและกระดาษ และไม่มีทางเก็บเพิ่มได้จริงในช่วงโครงการ', en: 'No digital or paper records of output, loss or process for the target line, and no practical way to capture them during the program.' },
        { th: 'มีเพียงกระดาษ ความรู้ในตัวคน หรือ Excel กระจัดกระจาย รายการข้อมูลขั้นต่ำ Phase 1 ของโดเมนหลักส่วนใหญ่ยังไม่มี และไม่มีรหัสอ้างอิงร่วม', en: "Paper, tacit or scattered Excel only; most Phase 1 minimum items for the solution's primary SSOT domains missing; no shared IDs." },
        { th: "มีรายการข้อมูลขั้นต่ำ Phase 1 ของโดเมนหลักเป็นส่วนใหญ่ (ดิจิทัลหรือกระดาษ) แต่รหัสสาย เครื่อง SKU ล็อต หรือเวลายังไม่ครบ หรือรหัสสาเหตุมักว่าง/เป็น 'อื่น ๆ'", en: "Most Phase 1 minimum items for the primary domains exist (digital or paper) but keys (line, equipment, SKU, lot, time) are incomplete or reason codes often blank/'other'." },
        { th: 'ข้อมูลขั้นต่ำ Phase 1 ของโดเมนหลักเป็นดิจิทัลหรือส่งออกได้ รหัสบังคับเกือบครบ มีประวัติประมาณ 12 เดือน และได้รับตัวอย่างข้อมูลแล้ว', en: 'Phase 1 minimum items for the primary domains are digital or exportable, mandatory keys mostly present, about 12 months of history, sample extract received.' },
        { th: 'เหมือนระดับ 3 และมีรายการอ้างอิง (D18) ทะเบียนแหล่งข้อมูลและตารางจับคู่รหัส (D19) ระบุว่าค่ามาจากเครื่องหรือบันทึกด้วยมือ และตรวจกฎคุณภาพข้อมูลแล้ว', en: 'As level 3, plus reference lists (D18) and source registry/ID crosswalk (D19) exist, values flagged machine vs manual, quality rules already checked.' }
      ]
    },
    {
      id: 'dim_systems', weight: 1,
      th: 'ระบบ การเชื่อมต่อ และโครงสร้างพื้นฐาน', en: 'Systems, connectivity & infrastructure',
      short_th: 'ระบบและการเชื่อมต่อ', short_en: 'Systems',
      anchors: [
        { th: 'สายการผลิตเป้าหมายไม่มีระบบดิจิทัล และเชื่อมต่อเครือข่ายไม่ได้', en: 'No digital system on the target line and no network access possible.' },
        { th: 'ใช้คอมพิวเตอร์แยกเครื่องหรือ Excel เครื่องจักรไม่ได้ต่อเครือข่าย ไม่มี historian, MES หรือ SCADA และอินเทอร์เน็ตไม่เสถียร', en: 'Standalone PCs or Excel; machines not networked; no historian, MES or SCADA; internet access unreliable.' },
        { th: 'มีบางระบบ (เช่น PLC, ERP ด้านบัญชี) แต่ดึงข้อมูลได้ด้วยการส่งออกด้วยมือเท่านั้น และยังไม่ชัดเรื่องเครือข่ายหรือนโยบายไอทีในการส่งข้อมูลให้ IRIS', en: 'Some systems exist (e.g. PLCs, ERP for finance) but data leaves only by manual export; network path or IT policy for sharing data with IRIS unclear.' },
        { th: 'อ่านข้อมูลสายการผลิตแบบอ่านอย่างเดียวหรือส่งออกได้สม่ำเสมอผ่านการเชื่อมต่อเดิมหรือ gateway ขนาดเล็ก ไอทีอนุญาตให้ส่งข้อมูลงานนำร่องให้ IRIS (pmu_b: เก็บบน IRIS cloud ก่อน UAT และไม่เชื่อม ERP)', en: 'Line data can be read (read-only) or exported regularly via existing connection or small gateway; IT allows sharing pilot data with IRIS (pmu_b: on IRIS cloud before UAT, with no ERP link).' },
        { th: 'เหมือนระดับ 3 และมีอินเทอร์เฟซอ่านอย่างเดียวจาก historian/MES/SCADA มีผู้ติดต่อด้านความปลอดภัยไอที/โอทีที่ระบุชื่อ และทดสอบส่งข้อมูลแล้ว', en: 'As level 3, plus historian/MES/SCADA read-only interface, named IT/OT security contact and a tested data transfer.' }
      ]
    },
    {
      id: 'dim_people', weight: 1,
      th: 'บุคลากร ทักษะ และผู้ใช้งานหลัก', en: 'People, skills & key users',
      short_th: 'บุคลากร', short_en: 'People',
      anchors: [
        { th: 'โรงงานจัดพนักงานให้งานนำร่องไม่ได้เลย', en: 'Plant cannot assign any staff to the pilot.' },
        { th: 'พนักงานสนใจ แต่ยังไม่ระบุชื่อผู้ใช้งานหลักหรือผู้ที่จะเป็น AI Power User และยังไม่จัดเวลาให้', en: 'Staff interest stated, but no key user or AI Power User candidate named and no time allocated.' },
        { th: 'ระบุชื่อผู้ที่จะเป็นผู้ใช้งานหลักแล้ว แต่ยังไม่จัดเวลา หรือยังขาดทักษะข้อมูลพื้นฐาน (เช่น Excel)', en: 'Key user candidates named, but time not allocated or basic data skills (e.g. Excel) missing.' },
        { th: 'มีผู้ใช้งานหลัก (ผู้ที่จะเป็น AI Power User) ที่ระบุชื่อ จัดเวลาแล้ว และมีทักษะข้อมูลพื้นฐาน พร้อมผู้รับรองผลทดสอบที่ระบุชื่อ', en: 'Named key users (AI Power User candidates) with time allocated and basic data skills; named person to sign off test results.' },
        { th: 'เหมือนระดับ 3 และมีบุคลากรด้านข้อมูล/ไอทีภายใน มีประสบการณ์โครงการปรับปรุง และยอมรับแผนฝึกอบรมแล้ว', en: 'As level 3, plus an internal data/IT person and prior improvement-project experience; training plan accepted.' }
      ]
    },
    {
      id: 'dim_leadership', weight: 1,
      th: 'ผู้บริหารสนับสนุนและองค์กร', en: 'Leadership, sponsorship & organisation',
      short_th: 'ผู้บริหาร', short_en: 'Leadership',
      anchors: [
        { th: 'ไม่มีผู้บริหารสนับสนุนโครงการ', en: 'No executive sponsor.' },
        { th: 'ระบุผู้บริหารสนับสนุนแล้ว แต่ยังไม่มีส่วนร่วมหรือไม่มีอำนาจตัดสินใจ', en: 'Sponsor named but not engaged or without decision authority.' },
        { th: 'ผู้บริหารมีส่วนร่วม หารือความสำคัญของโครงการและทรัพยากรแล้ว แต่ยังไม่ยืนยัน', en: 'Sponsor engaged; project priority and resources discussed but not committed.' },
        { th: 'ผู้บริหารที่มีอำนาจตัดสินใจยืนยันสนับสนุน ตกลงโจทย์และตัวชี้วัดความสำเร็จแล้ว และพร้อมจัดเวลาคนและงบประมาณให้โครงการปรับปรุงหากผลคุ้มค่า (pmu_b: แจ้งความพร้อมร่วมลงทุนตามสัดส่วนในประกาศ)', en: "Sponsor with decision authority committed; target problem and success KPI agreed; willing to allocate staff time and budget to an improvement project if the case is proven (pmu_b: co-investment at the call's ratio stated)." },
        { th: 'เหมือนระดับ 3 และตกลงรอบทบทวนงานโดยผู้บริหารแล้ว พร้อมแต่งตั้งเจ้าของโครงการภายใน (pmu_b: กำหนดเงินร่วมลงทุนพร้อมใส่ใน LOI และยอมรับการติดตามผล 2 ปีหลังเริ่มใช้งาน)', en: 'As level 3, plus a regular management review of the work agreed and an internal project owner appointed (pmu_b: co-investment split ready for the LOI, 2-year post-go-live monitoring accepted).' }
      ]
    },
    {
      id: 'dim_process_equipment', weight: 1,
      th: 'ความพร้อมของกระบวนการและเครื่องจักร / ข้อจำกัดในการดำเนินงาน', en: 'Process & equipment readiness / delivery constraints',
      short_th: 'กระบวนการ/เครื่องจักร', short_en: 'Process & equipment',
      anchors: [
        { th: 'สายการผลิตเป้าหมายไม่ได้เดินเครื่องหรือใช้งานไม่ได้ (กำลังสร้างใหม่ ย้าย หรือหยุดผลิต) หรืองานต้องเขียนค่าเข้าระบบควบคุมอัตโนมัติ หรือมีข้อจำกัดด้านความปลอดภัยที่ยังแก้ไม่ได้ (pmu_b: หรือต้องเชื่อม ERP หรือต้องเก็บข้อมูลในโรงงานเท่านั้นก่อน UAT)', en: 'Target line not running or not usable (being rebuilt, relocated or shut down), or the work needs automatic writes to control systems, or has an unresolved safety constraint (pmu_b: or needs an ERP link or local-only data before UAT).' },
        { th: 'กระบวนการไม่นิ่งหรือไม่มีเอกสาร (ไม่มีค่าตั้งมาตรฐาน ไม่บันทึกการหยุดเครื่องและการเปลี่ยนรุ่น) เครื่องจักรหลักส่วนใหญ่ทำงานด้วยมือ ไม่มีสัญญาณเครื่องหรือมิเตอร์ และโรงงานรับการเข้าดูหน้างานไม่ได้', en: 'Process unstable or undocumented (no standard settings, stops and changeovers not recorded); key equipment mostly manual with no machine signals or meters; plant cannot host an on-site visit to the line.' },
        { th: 'กระบวนการมีค่าตั้งมาตรฐานบางส่วน (เช่น สูตรการผลิตหรือวิธีปฏิบัติงาน) แต่ผันแปรตามกะหรือผู้ปฏิบัติงาน เครื่องจักรหลักมีอุปกรณ์วัดบางส่วน (เช่น PLC หรือมิเตอร์) เข้าดูหน้างานได้แต่ยังไม่ชัดเรื่องการเข้าสายการผลิตหรือช่วงทดสอบ', en: 'Process runs with some standard settings (e.g. recipes or work instructions) but varies by shift or operator; key equipment partly instrumented (some PLCs or meters); an on-site visit is possible but line access or test window unclear.' },
        { th: 'กระบวนการนิ่ง มีค่าตั้งมาตรฐานเป็นเอกสาร และบันทึกการหยุดเครื่องและการเปลี่ยนรุ่น เครื่องจักรหลักมี PLC เซนเซอร์ หรือมิเตอร์ที่อ่านสัญญาณได้ ยอมรับให้ AI แนะนำโดยคนอนุมัติการปรับเปลี่ยน และเข้าดูหน้างานและหาช่วงทดสอบได้ในหลักการ', en: 'Process stable with documented standard settings and recorded stops and changeovers; key equipment has PLCs, sensors or meters whose signals can be read; advisory AI with human approval of changes accepted; on-site visit and test window possible in principle.' },
        { th: 'เหมือนระดับ 3 และมีบันทึกการบำรุงรักษาหรือสภาพเครื่องจักรหลัก ติดตามสมรรถนะกระบวนการ (เช่น OEE ผลได้) เป็นประจำ และมีเจ้าของกระบวนการที่ระบุชื่อเป็นผู้อนุมัติการปรับค่าตั้ง', en: 'As level 3, plus maintenance or condition records for key equipment, process performance (e.g. OEE, yield) tracked routinely, and a named process owner who approves setting changes.' }
      ]
    }
  ];

  var EVIDENCE_TYPES = [
    { id: 'document', th: 'เอกสาร', en: 'Document' },
    { id: 'data_sample', th: 'ตัวอย่างข้อมูล', en: 'Data sample' },
    { id: 'system_screenshot', th: 'ภาพหน้าจอระบบ', en: 'System screenshot' },
    { id: 'site_observation', th: 'สังเกตหน้างาน', en: 'Site observation' },
    { id: 'interview', th: 'สัมภาษณ์', en: 'Interview' },
    { id: 'self_assessment', th: 'ประเมินตนเอง', en: 'Self-assessment' }
  ];

  var INTAKE_METHODS = [
    { id: 'lab1_workshop', th: 'เวิร์กช็อป Lab 1', en: 'Lab 1 workshop' },
    { id: 'site_visit', th: 'เยี่ยมชมหน้างาน', en: 'Site visit' },
    { id: 'remote_interview', th: 'สัมภาษณ์ทางไกล', en: 'Remote interview' },
    { id: 'document_review', th: 'ทบทวนเอกสาร', en: 'Document review' },
    { id: 'mixed', th: 'ผสมผสาน', en: 'Mixed' }
  ];

  var FILLED_BY_OPTIONS = [
    { id: 'plant_with_iris_facilitator', th: 'โรงงานร่วมกับวิทยากร IRIS', en: 'Plant with IRIS facilitator' },
    { id: 'iris_facilitator', th: 'วิทยากร IRIS', en: 'IRIS facilitator' },
    { id: 'iris_consultant', th: 'ที่ปรึกษา IRIS', en: 'IRIS consultant' }
  ];

  var SOLUTIONS = [
    { id: '01_planflow', code: '01', name: 'PlanFlow' },
    { id: '02_plant_copilot', code: '02', name: 'Plant Copilot' },
    { id: '03_yield_intelligence', code: '03', name: 'Yield Intelligence' },
    { id: '04_uptime_intelligence', code: '04', name: 'Uptime Intelligence' },
    { id: '05_energy_optimizer', code: '05', name: 'Energy Optimizer' },
    { id: 'undecided', code: '—', name: 'ยังไม่ระบุ / Undecided' }
  ];

  var STATUSES = {
    clear: { th: 'ผ่าน', en: 'Clear' },
    triggered: { th: 'ติดเงื่อนไข', en: 'Triggered' },
    unknown: { th: 'ยังไม่ทราบ', en: 'Unknown' },
    not_applicable: { th: 'ไม่บังคับใช้', en: 'N/A (PMU-B)' }
  };

  /* Fixed v0.2 §10.1 order: general (applies_in: 'all') first, then PMU-B-only ('pmu_b_only') */
  var DISQUALIFIERS = [
    { id: 'dq_no_usable_data', applies_in: 'all', th: 'ไม่มีข้อมูลที่ใช้ได้หรือเก็บเพิ่มได้', en: 'No usable digital or capturable data', hint: 'ไม่มีบันทึกการผลิตทั้งดิจิทัล/กระดาษ และเก็บเพิ่มไม่ได้', source: 'Assumption A7; SSOT catalog §3.7' },
    { id: 'dq_no_executive_sponsor', applies_in: 'all', th: 'ไม่มีผู้บริหารสนับสนุนโครงการ', en: 'No executive sponsor', hint: 'ไม่มีผู้บริหารที่มีอำนาจตัดสินใจรับเป็นเจ้าของโครงการ', source: 'Deck p.4; Assumption A7' },
    { id: 'dq_control_write_required', applies_in: 'all', th: 'งานนำร่องต้องเขียนค่าเข้า PLC/ระบบควบคุม', en: 'Pilot requires writes to PLC/control systems', hint: 'AI ต้องสั่งงานเครื่องจักรโดยตรง (ไม่ใช่แบบแนะนำ)', source: 'Assumption A7; deck p.9' },
    { id: 'dq_unresolved_safety_constraint', applies_in: 'all', th: 'มีข้อจำกัดด้านความปลอดภัยที่ยังแก้ไม่ได้', en: 'Unresolved safety constraint', hint: 'มีความเสี่ยงด้านความปลอดภัยที่ยังไม่มีมาตรการควบคุมที่ตกลงกัน', source: 'Assumption A7; deck p.9, p.12' },
    { id: 'dq_dimension_scored_0', applies_in: 'all', auto: true, th: 'มีมิติที่ได้คะแนน 0', en: 'A dimension scored 0', hint: 'คำนวณอัตโนมัติจากคะแนนรายมิติ', source: 'Assumption A25 (design.md §10)' },
    { id: 'dq_erp_integration_required', applies_in: 'pmu_b_only', th: 'งานนำร่องต้องเชื่อม SAP/ERP ระหว่างโครงการ', en: 'Pilot requires SAP/ERP integration during the program', hint: 'ใช้เฉพาะ program_context = pmu_b (R1)', source: 'R1 (Pakorngrid, 4 Dec 2026); pmu_b only' },
    { id: 'dq_refuses_iris_cloud_pre_uat', applies_in: 'pmu_b_only', th: 'โรงงานไม่ยอมให้เก็บข้อมูลบน IRIS cloud ก่อน UAT', en: 'Plant refuses data on IRIS cloud before UAT', hint: 'ใช้เฉพาะ program_context = pmu_b (R2)', source: 'R2 (Pakorngrid, 4 Dec 2026); pmu_b only' },
    { id: 'dq_pmu_ineligible', applies_in: 'pmu_b_only', th: 'ไม่ผ่านคุณสมบัติตามประกาศ บพค. ข้อ 4 และ 5.1', en: 'Fails PMU-B eligibility (call §4, §5.1)', hint: 'ใช้เฉพาะ program_context = pmu_b', source: 'Call §4, §5.1 (requirements A04–A09); pmu_b only' }
  ];

  /* Fixed v0.2 §10.2 order: cap limits dark_green -> light_green only */
  var CAPS = [
    { id: 'cap_dimension_below_2', applies_in: 'all', auto: true, th: 'มีมิติที่ได้คะแนนต่ำกว่า 2', en: 'A dimension scored below 2', hint: 'คำนวณอัตโนมัติจากคะแนนรายมิติ (เกณฑ์ขั้นต่ำ = 2)', source: 'Assumption (design.md §10)' },
    { id: 'cap_baseline_not_quantified', applies_in: 'all', th: 'ยังไม่ได้คำนวณมูลค่าความสูญเสียเป็นบาท', en: 'Baseline loss not quantified in baht', hint: 'ยังไม่มีตัวเลขความสูญเสียบาท/ปีของสายเป้าหมาย', source: 'Deck p.5–6; Assumption A15' },
    { id: 'cap_signoff_or_key_user_missing', applies_in: 'all', th: 'ยังไม่มีผู้รับรองผลทดสอบหรือผู้ใช้งานหลัก', en: 'No named test sign-off person or key user', hint: 'ยังไม่ระบุชื่อผู้ใช้งานหลัก หรือผู้รับรองผลทดสอบ', source: 'Deck p.4' },
    { id: 'cap_co_investment_unconfirmed', applies_in: 'pmu_b_only', th: 'ยังไม่ยืนยันการร่วมลงทุน', en: 'Co-investment not confirmed', hint: 'ใช้เฉพาะ program_context = pmu_b (อัตราส่วนตามประกาศ)', source: 'Deck p.4; call §7.2; pmu_b only' }
  ];

  var THRESHOLDS = {
    thresholds_version: '0.2',
    dark_green_min_pct: 87.5,
    light_green_min_pct: 75.0,
    yellow_min_pct: 50.0,
    dimension_floor: 2,
    pilot_target: 3,
    max_score: 4
  };

  /* 4 tiers + provisional assessment state (not a 5th tier per design.md §13.4) */
  var TIERS = {
    dark_green: {
      id: 'dark_green', token: 'tier.dark_green', icon: 'i-tier-dg',
      short_th: 'เขียวเข้ม', short_en: 'Dark Green',
      meaning_th: 'พร้อมมาก เดินหน้าได้เต็มที่', meaning_en: 'Ready to move forward strongly',
      th: 'เขียวเข้ม — พร้อมมาก เดินหน้าได้เต็มที่', en: 'Dark Green — Ready to move forward strongly'
    },
    light_green: {
      id: 'light_green', token: 'tier.light_green', icon: 'i-tier-lg',
      short_th: 'เขียวอ่อน', short_en: 'Light Green',
      meaning_th: 'พร้อม มีช่องว่างเล็กน้อย', meaning_en: 'Ready, with minor gaps',
      th: 'เขียวอ่อน — พร้อม มีช่องว่างเล็กน้อย', en: 'Light Green — Ready, with minor gaps'
    },
    yellow: {
      id: 'yellow', token: 'tier.yellow', icon: 'i-tier-y',
      short_th: 'เหลือง', short_en: 'Yellow',
      meaning_th: 'มีช่องว่างบางส่วน ควรเตรียมก่อน', meaning_en: 'Some gaps; prepare first',
      th: 'เหลือง — มีช่องว่างบางส่วน ควรเตรียมก่อน', en: 'Yellow — Some gaps; prepare first'
    },
    red: {
      id: 'red', token: 'tier.red', icon: 'i-tier-r',
      short_th: 'แดง', short_en: 'Red',
      meaning_th: 'ยังมีช่องว่างมากเกินไป', meaning_en: 'Too many gaps for now',
      th: 'แดง — ยังมีช่องว่างมากเกินไป', en: 'Red — Too many gaps for now'
    },
    provisional: {
      id: 'provisional', token: 'tier.provisional', icon: 'i-tier-p',
      short_th: 'ผลเบื้องต้น', short_en: 'Provisional',
      meaning_th: 'ประเมินยังไม่ครบ', meaning_en: 'Assessment incomplete',
      th: 'ผลเบื้องต้น — ประเมินยังไม่ครบ', en: 'Provisional — Assessment incomplete'
    }
  };
  var FOUR_TIERS = ['dark_green', 'light_green', 'yellow', 'red'];

  var GATE_RESULTS = {
    none: { th: 'ไม่มีเงื่อนไขมีผล', en: 'No gate applied' },
    forced_red: { th: 'บังคับเป็นแดง (ติดเงื่อนไขตัดสิทธิ์)', en: 'Forced red' },
    incomplete: { th: 'ข้อมูลไม่ครบ (ผลเบื้องต้น)', en: 'Incomplete' },
    capped_to_light_green: { th: 'จำกัดไว้ที่เขียวอ่อน', en: 'Capped to Light Green' }
  };

  var LAB1_NOTE = {
    th: 'ผล Lab 1 เป็นผลเบื้องต้นจากเวิร์กช็อป 1 วัน ผลวินิจฉัยหน้างาน (Lab 2) อาจต่างออกไป โรงงานเลือกหยุดหลัง Lab 1 ได้โดยไม่มีข้อผูกมัด',
    en: 'Lab 1 result is indicative, from a 1-day workshop. An on-site Lab 2 diagnostic may find differently. The plant may stop after Lab 1 with no obligation.'
  };

  /* v0.2 §9 Lab 2 next_step codes & labels */
  var NEXT_STEPS = {
    dark_green: {
      code: 'recommend_lab2',
      th: 'แนะนำ Lab 2 (วินิจฉัยหน้างาน) หากโรงงานต้องการไปต่อ',
      en: 'Lab 2 on-site diagnostic recommended, if the plant wishes to continue',
      detail_th: 'นัดทีมวิศวกรกระบวนการ + ทีม AI เข้าวินิจฉัยหน้างาน 1–2 วัน เพื่อยืนยันข้อมูลฐานและจัดทำรายงานระดับผู้บริหาร (CEO-ready report)',
      handover: ['card_payload', 'evidence_register', 'target_line_and_problem', 'baseline_loss_estimate', 'data_domain_inventory', 'lab2_check_items'],
      lab2: { state: 'go', th: 'แนะนำ · พร้อมทำ' }
    },
    light_green: {
      code: 'recommend_lab2_with_gaps',
      th: 'แนะนำ Lab 2 โดยให้ตรวจช่องว่างที่ระบุ หากโรงงานต้องการ',
      en: 'Lab 2 recommended with listed gaps to check, if the plant wishes',
      detail_th: 'สามารถเข้าวินิจฉัยหน้างาน (Lab 2) ได้เลยโดยไม่ต้องประเมินซ้ำ โดยให้ทีมหน้างานตรวจสอบรายการช่องว่างที่ระบุไว้ตั้งแต่วันแรก',
      handover: ['card_payload', 'evidence_register', 'target_line_and_problem', 'baseline_loss_estimate', 'data_domain_inventory', 'dimension_gaps', 'remediation_actions', 'lab2_check_items'],
      lab2: { state: 'go', th: 'แนะนำ · ตรวจช่องว่าง' }
    },
    yellow: {
      code: 'prepare_then_lab2',
      th: 'เตรียมความพร้อมก่อน แล้วค่อยพิจารณา Lab 2',
      en: 'Prepare first, then consider Lab 2',
      detail_th: 'ดำเนินการตามรายการเตรียมความพร้อมด้านล่างแล้วประเมินซ้ำ ไม่เร่งเสนอ Lab 2 จนกว่าจะพร้อม (หากโรงงานต้องการเข้าก่อนจะระบุช่องว่างให้ชัดเจน)',
      handover: ['card_payload', 'dimension_gaps', 'remediation_actions'],
      lab2: { state: 'wait', th: 'เตรียมก่อนพิจารณา' }
    },
    red: {
      code: 'not_recommended_now',
      th: 'ยังไม่แนะนำ Lab 2 ในตอนนี้',
      en: 'Lab 2 not recommended for now',
      detail_th: 'ยังไม่แนะนำให้ใช้จ่ายกับ Lab 2 ในตอนนี้เพื่อไม่ให้เสียเวลาและค่าใช้จ่ายโดยไม่ได้ผลลัพธ์ สามารถรักษาความสัมพันธ์และประเมินซ้ำได้เมื่อพร้อม',
      handover: ['card_payload', 'not_recommended_reason'],
      lab2: { state: 'hold', th: 'ยังไม่แนะนำ' }
    },
    provisional: {
      code: 'complete_assessment',
      th: 'ประเมินให้ครบ',
      en: 'Complete the assessment',
      detail_th: 'สถานะนี้ไม่ใช่การตัดสินและไม่ใช่ระดับที่ 5 ยังไม่ส่งต่อไป Lab 2 และปิดการปรับผลโดยผู้ทบทวน (override disabled) จนกว่าข้อมูลจะครบ',
      handover: [],
      lab2: { state: 'wait', th: 'รอข้อมูลครบ' }
    }
  };

  var JOURNEY = [
    { id: 'lab1', title: 'Lab 1', th: 'AI for Manufacturing · 1 วัน (ฟรี)', date_th: '22 ม.ค. 2570', fee_th: 'ไม่มีค่าใช้จ่าย' },
    { id: 'lab2', title: 'Lab 2', th: 'วินิจฉัยหน้างาน 1–2 วัน + รายงานผู้บริหาร', date_th: 'หลัง Lab 1', fee_th: '~฿100,000/วัน (ยังไม่สรุปราคา)' },
    { id: 'stage3', title: 'Stage 3', th: 'โครงการนำร่อง AI', date_th: 'ตามแผนร่วม', fee_th: '฿1M–3M (โดยประมาณ)' }
  ];

  var OWNERS = [
    { id: 'plant', th: 'โรงงาน', en: 'Plant' },
    { id: 'iris', th: 'IRIS', en: 'IRIS' },
    { id: 'plant_and_iris', th: 'โรงงาน + IRIS', en: 'Plant + IRIS' }
  ];

  var READINESS_REF_STATUSES = [
    { id: 'none', th: 'ยังไม่มีผลประเมินความพร้อมเดิม' },
    { id: 'i4_checkup_planned', th: 'วางแผนทำ Thailand i4.0 CheckUp' },
    { id: 'i4_checkup_done', th: 'มีผล Thailand i4.0 CheckUp แล้ว' },
    { id: 'other_assessment', th: 'มีผลประเมินอื่น (ระบุในหมายเหตุ)' }
  ];

  function allClear(list) {
    var o = {};
    list.forEach(function (x) { if (!x.auto) o[x.id] = 'clear'; });
    return o;
  }
  function withStatus(base, overrides) {
    var o = {};
    Object.keys(base).forEach(function (k) { o[k] = base[k]; });
    Object.keys(overrides || {}).forEach(function (k) { o[k] = overrides[k]; });
    return o;
  }
  var DQ_CLEAR = allClear(DISQUALIFIERS);
  var CAP_CLEAR = allClear(CAPS);

  var PRESETS = [
    {
      id: 'dark_green', label_th: 'ตัวอย่าง: เขียวเข้ม', label_en: 'Dark Green', expect: 'dark_green',
      profile: {
        plant_name: 'โรงงานตัวอย่าง B', plant_code: 'EX-PLB', industry: 'ชิ้นส่วนโลหะขึ้นรูป (ตัวอย่าง)',
        target_line: 'สายปั๊ม 1', problem_th: 'ตัวอย่าง: ของเสียจากงานปั๊มขึ้นรูปสูงกว่าเป้าหมายของโรงงาน',
        candidate_solution: '03_yield_intelligence', assessment_date: '2027-01-22',
        intake_method: 'lab1_workshop', filled_by: 'plant_with_iris_facilitator',
        event_ref: 'EXAMPLE – Lab 1, 22 Jan 2027',
        assessor_ref: 'EXAMPLE-IRIS-FACILITATOR-01', reviewer_ref: 'EXAMPLE-IRIS-REVIEWER-02'
      },
      scores: { dim_problem_value: 4, dim_data: 4, dim_systems: 3, dim_people: 3, dim_leadership: 4, dim_process_equipment: 3 },
      evidence: {
        dim_problem_value: ['document', 'self_assessment'], dim_data: ['data_sample', 'document'],
        dim_systems: ['site_observation'], dim_people: ['document', 'interview'],
        dim_leadership: ['document'], dim_process_equipment: ['document', 'site_observation']
      },
      gaps: {
        dim_systems: 'ตัวอย่าง: ยังไม่ได้ทดสอบส่งข้อมูลจริงให้ทีม IRIS',
        dim_people: 'ตัวอย่าง: ยังไม่มีบุคลากรด้านข้อมูล/ไอทีภายใน',
        dim_process_equipment: 'ตัวอย่าง: ยังไม่มีบันทึกสภาพเครื่องจักรหลักแบบดิจิทัล'
      },
      dq: withStatus(DQ_CLEAR, {}), caps: withStatus(CAP_CLEAR, {}),
      grant: { ref_status: 'i4_checkup_planned', ref_note: 'ตัวอย่าง: โรงงานวางแผนทำ i4.0 CheckUp' },
      lab2_outcome: null,
      lab2_check_items: [
        { target_ref: 'dim_process_equipment', check_th: 'ตัวอย่าง: ยืนยันสภาพเครื่องปั๊มและบันทึกการบำรุงรักษาในสาย 1' },
        { target_ref: 'dim_systems', check_th: 'ตัวอย่าง: ทดสอบดึงข้อมูลตัวอย่างแบบอ่านอย่างเดียวจากหน้างาน' }
      ],
      remediation: [
        { target: 'dim_systems', th: 'ตัวอย่าง: ทดสอบส่งข้อมูลตัวอย่างสายปั๊ม 1 ก่อนวัน Lab 2', owner: 'plant_and_iris', weeks: 2 },
        { target: 'dim_process_equipment', th: 'ตัวอย่าง: รวบรวมบันทึกสภาพเครื่องจักรและระบุเจ้าของกระบวนการ', owner: 'plant', weeks: 4 }
      ]
    },
    {
      /* Exact parity with /home/box/architecture/iris-aim-readiness-card/data/example-card.json (v0.2.0) */
      id: 'light_green', label_th: 'ตัวอย่าง: เขียวอ่อน (จำกัดสิทธิ์)', label_en: 'Light Green — capped', expect: 'light_green',
      profile: {
        plant_name: 'โรงงานตัวอย่าง A', plant_code: 'EX-PLA', industry: 'ชิ้นส่วนยานยนต์ (ตัวอย่าง)',
        target_line: 'สายปั๊มขึ้นรูป 2', problem_th: 'ตัวอย่าง: ของเสียและงานแก้ไขในสายปั๊มขึ้นรูป 2 สูง',
        candidate_solution: '03_yield_intelligence', assessment_date: '2027-01-22',
        intake_method: 'lab1_workshop', filled_by: 'plant_with_iris_facilitator',
        event_ref: 'EXAMPLE – Lab 1, 22 Jan 2027',
        assessor_ref: 'EXAMPLE-IRIS-FACILITATOR-01', reviewer_ref: 'EXAMPLE-IRIS-REVIEWER-02'
      },
      scores: { dim_problem_value: 4, dim_data: 3, dim_systems: 4, dim_people: 2, dim_leadership: 4, dim_process_equipment: 4 },
      evidence: {
        dim_problem_value: ['document'], dim_data: ['data_sample'], dim_systems: ['system_screenshot'],
        dim_people: ['self_assessment', 'interview'], dim_leadership: ['document'], dim_process_equipment: ['document']
      },
      gaps: {
        dim_data: 'ตัวอย่าง: บันทึกของเสียบางส่วนยังไม่ผูกกับเลขล็อต',
        dim_people: 'ตัวอย่าง: ระบุชื่อผู้ใช้งานหลักแล้ว แต่ยังไม่จัดเวลาและยังไม่ระบุผู้รับรองผลทดสอบ'
      },
      dq: withStatus(DQ_CLEAR, {}),
      caps: withStatus(CAP_CLEAR, { cap_signoff_or_key_user_missing: 'triggered' }),
      grant: { ref_status: 'i4_checkup_planned', ref_note: 'ตัวอย่าง: โรงงานวางแผนทำ Thailand i4.0 CheckUp' },
      lab2_outcome: null,
      lab2_check_items: [
        { target_ref: 'dim_process_equipment', check_th: 'ตัวอย่าง: ดูสภาพเครื่องปั๊มและความนิ่งของกระบวนการในสาย 2 ที่หน้างาน (Lab 1 ใช้เอกสารเท่านั้น)' },
        { target_ref: 'dim_systems', check_th: 'ตัวอย่าง: ยืนยันว่าส่งออกข้อมูลแบบอ่านอย่างเดียวจาก SCADA ได้จริงที่หน้างาน' },
        { target_ref: 'cap_signoff_or_key_user_missing', check_th: 'ตัวอย่าง: ตรวจว่ามีผู้รับรองผลทดสอบและจัดเวลาให้ผู้ใช้งานหลักแล้ว (RA1)' }
      ],
      remediation: [
        { target: 'dim_people', th: 'ตัวอย่าง: ระบุชื่อผู้รับรองผลทดสอบของสาย 2 และยืนยันเวลาของผู้ใช้งานหลักเป็นลายลักษณ์อักษร', owner: 'plant', weeks: 2 },
        { target: 'dim_data', th: 'ตัวอย่าง: ตกลงวิธีผูกบันทึกของเสียกับเลขล็อตสำหรับสาย 2', owner: 'plant_and_iris', weeks: 4 }
      ]
    },
    {
      id: 'yellow', label_th: 'ตัวอย่าง: เหลือง', label_en: 'Yellow', expect: 'yellow',
      profile: {
        plant_name: 'โรงงานตัวอย่าง C', plant_code: 'EX-PLC', industry: 'บรรจุภัณฑ์อาหาร (ตัวอย่าง)',
        target_line: 'สายบรรจุอัตโนมัติ 2', problem_th: 'ตัวอย่าง: เครื่องหยุดบ่อยและการเปลี่ยนรุ่นบรรจุใช้เวลานาน',
        candidate_solution: '02_plant_copilot', assessment_date: '2027-01-22',
        intake_method: 'lab1_workshop', filled_by: 'plant_with_iris_facilitator',
        event_ref: 'EXAMPLE – Lab 1, 22 Jan 2027',
        assessor_ref: 'EXAMPLE-IRIS-FACILITATOR-03', reviewer_ref: 'EXAMPLE-IRIS-REVIEWER-02'
      },
      scores: { dim_problem_value: 3, dim_data: 2, dim_systems: 2, dim_people: 2, dim_leadership: 3, dim_process_equipment: 3 },
      evidence: {
        dim_problem_value: ['document'], dim_data: ['self_assessment', 'interview'],
        dim_systems: ['interview'], dim_people: ['self_assessment'],
        dim_leadership: ['interview'], dim_process_equipment: ['document']
      },
      gaps: {
        dim_data: 'ตัวอย่าง: รหัสสายและรหัสสาเหตุการหยุดเครื่องยังว่างบ่อย',
        dim_systems: 'ตัวอย่าง: ส่งออกข้อมูลด้วยมือเท่านั้น ยังไม่ชัดแนวทางส่งให้ IRIS',
        dim_people: 'ตัวอย่าง: ระบุชื่อผู้ใช้งานหลักแล้วแต่ยังไม่จัดเวลาทำงาน'
      },
      dq: withStatus(DQ_CLEAR, {}),
      caps: withStatus(CAP_CLEAR, { cap_signoff_or_key_user_missing: 'triggered' }),
      grant: { ref_status: 'none', ref_note: '' },
      lab2_outcome: null,
      lab2_check_items: [],
      remediation: [
        { target: 'dim_data', th: 'ตัวอย่าง: กำหนดรหัสสาเหตุการหยุดเครื่องมาตรฐานและทดลองบันทึกครบ 4 สัปดาห์', owner: 'plant', weeks: 4 },
        { target: 'dim_systems', th: 'ตัวอย่าง: หารือฝ่ายไอทีเรื่องช่องทางส่งออกข้อมูลประจำให้ IRIS', owner: 'plant_and_iris', weeks: 3 },
        { target: 'dim_people', th: 'ตัวอย่าง: จัดเวลาให้ผู้ใช้งานหลักและแต่งตั้งผู้รับรองผลทดสอบ', owner: 'plant', weeks: 2 }
      ]
    },
    {
      id: 'red', label_th: 'ตัวอย่าง: แดง', label_en: 'Red', expect: 'red',
      profile: {
        plant_name: 'โรงงานตัวอย่าง D', plant_code: 'EX-PLD', industry: 'อาหารแช่แข็ง (ตัวอย่าง)',
        target_line: 'สายไลน์ผลิต 3', problem_th: 'ตัวอย่าง: เครื่องจักรหยุดโดยไม่ได้วางแผนบ่อย',
        candidate_solution: '04_uptime_intelligence', assessment_date: '2027-01-22',
        intake_method: 'remote_interview', filled_by: 'iris_consultant',
        event_ref: 'EXAMPLE – Lab 1, 22 Jan 2027',
        assessor_ref: 'EXAMPLE-IRIS-CONSULTANT-04', reviewer_ref: 'EXAMPLE-IRIS-REVIEWER-02'
      },
      scores: { dim_problem_value: 2, dim_data: 1, dim_systems: 2, dim_people: 2, dim_leadership: 0, dim_process_equipment: 2 },
      evidence: {
        dim_problem_value: ['interview'], dim_data: ['interview'], dim_systems: ['interview'],
        dim_people: ['interview'], dim_leadership: ['interview'], dim_process_equipment: ['interview']
      },
      gaps: {
        dim_leadership: 'ตัวอย่าง: ยังไม่มีผู้บริหารรับเป็นผู้สนับสนุนโครงการ',
        dim_data: 'ตัวอย่าง: บันทึกเวลาหยุดเครื่องเป็นกระดาษและไม่มีรหัสสาเหตุ'
      },
      dq: withStatus(DQ_CLEAR, { dq_no_executive_sponsor: 'triggered' }),
      caps: withStatus(CAP_CLEAR, {}),
      grant: { ref_status: 'none', ref_note: '' },
      lab2_outcome: null,
      lab2_check_items: [],
      remediation: [
        { target: 'dq_no_executive_sponsor', th: 'ตัวอย่าง: ติดต่อกลับเมื่อโรงงานมีผู้บริหารพร้อมสนับสนุน (ไม่มีข้อผูกมัด)', owner: 'iris', weeks: 12 },
        { target: 'dim_data', th: 'ตัวอย่าง: เริ่มบันทึกเวลาหยุดเครื่องพร้อมรหัสสาเหตุใน Excel', owner: 'plant', weeks: 8 }
      ]
    },
    {
      id: 'provisional', label_th: 'ตัวอย่าง: ผลเบื้องต้น', label_en: 'Provisional', expect: 'provisional',
      profile: {
        plant_name: 'โรงงานตัวอย่าง E', plant_code: 'EX-PLE', industry: 'เคมีภัณฑ์อุตสาหกรรม (ตัวอย่าง)',
        target_line: 'สายผสม 1', problem_th: 'ตัวอย่าง: การใช้พลังงานต่อตันผลิตภัณฑ์สูงกว่าเป้าหมาย',
        candidate_solution: '05_energy_optimizer', assessment_date: '2027-01-22',
        intake_method: 'lab1_workshop', filled_by: 'plant_with_iris_facilitator',
        event_ref: 'EXAMPLE – Lab 1, 22 Jan 2027',
        assessor_ref: 'EXAMPLE-IRIS-FACILITATOR-05', reviewer_ref: ''
      },
      scores: { dim_problem_value: 3, dim_data: 3, dim_systems: 3, dim_people: null, dim_leadership: 3, dim_process_equipment: 3 },
      evidence: {
        dim_problem_value: ['document'], dim_data: ['data_sample'], dim_systems: ['system_screenshot'],
        dim_people: [], dim_leadership: ['interview', 'document'], dim_process_equipment: ['document']
      },
      gaps: {
        dim_people: 'ตัวอย่าง: รอยืนยันชื่อผู้ใช้งานหลักและเวลาที่จัดให้'
      },
      /* Uses general DQ 'dq_unresolved_safety_constraint' so Provisional works in AIM mode too */
      dq: withStatus(DQ_CLEAR, { dq_unresolved_safety_constraint: 'unknown' }),
      caps: withStatus(CAP_CLEAR, {}),
      grant: { ref_status: 'none', ref_note: '' },
      lab2_outcome: null,
      lab2_check_items: [],
      remediation: [
        { target: 'dim_people', th: 'ตัวอย่าง: ยืนยันชื่อผู้ใช้งานหลักและผู้รับรองผลทดสอบ เพื่อประเมินมิติบุคลากร', owner: 'plant', weeks: 2 },
        { target: 'dq_unresolved_safety_constraint', th: 'ตัวอย่าง: ให้วิศวกรความปลอดภัยยืนยันขอบเขตการทำงานที่ปลอดภัยของสายผสม 1', owner: 'plant_and_iris', weeks: 2 }
      ]
    }
  ];

  window.AIM_DATA = {
    schemaVersion: '0.2.0',
    levels: LEVELS,
    notAssessed: NOT_ASSESSED,
    dimensions: DIMENSIONS,
    evidenceTypes: EVIDENCE_TYPES,
    intakeMethods: INTAKE_METHODS,
    filledByOptions: FILLED_BY_OPTIONS,
    solutions: SOLUTIONS,
    statuses: STATUSES,
    disqualifiers: DISQUALIFIERS,
    caps: CAPS,
    thresholds: THRESHOLDS,
    tiers: TIERS,
    fourTiers: FOUR_TIERS,
    gateResults: GATE_RESULTS,
    lab1Note: LAB1_NOTE,
    nextSteps: NEXT_STEPS,
    journey: JOURNEY,
    owners: OWNERS,
    readinessRefStatuses: READINESS_REF_STATUSES,
    presets: PRESETS
  };
})();
