/* =========================================================================
   IRIS AIM Tool 1 — AI Readiness for Factory Card
   app.js — deterministic scoring engine, state sync, preset switcher,
   optional grant (PMU-B) toggle, Input View + A4 Card rendering, print,
   hash routing (#input / #card). Vanilla JS, no dependencies, file:// safe.
   ========================================================================= */
(function () {
  'use strict';

  const D = window.AIM_DATA;
  if (!D) { return; }
  const T = D.thresholds;

  /* ---------------------------------------------------------------- utils */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (v) => String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const icon = (id, cls) => `<svg class="ic ${cls || ''}" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`;
  const round1 = (n) => Math.round(n * 10) / 10;
  const fmtPct = (n) => (n == null ? '—' : n.toFixed(1) + '%');
  const dimById = (id) => D.dimensions.find((d) => d.id === id);
  const levelOf = (score) => (score == null ? D.notAssessed : D.levels[score]);
  const TH_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function fmtDateTh(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '—';
    return `${parseInt(m[3], 10)} ${TH_MONTHS[parseInt(m[2], 10) - 1]} ${parseInt(m[1], 10) + 543}`;
  }
  const RADAR_LABELS = {
    dim_problem_value: 'ปัญหา/มูลค่า', dim_data: 'ข้อมูล', dim_systems: 'ระบบ',
    dim_people: 'บุคลากร', dim_leadership: 'ผู้บริหาร', dim_process_equipment: 'กระบวนการ/เครื่อง'
  };
  const STATUS_ICON = { clear: 'i-check', triggered: 'i-x', unknown: 'i-question', not_applicable: 'i-info' };

  /* ---------------------------------------------------------------- state */
  let state = null;
  let uidSeq = 0;
  let lastSummaryHTML = '';
  let grantEnabled = false; // view-level mode; persists across preset switches, OFF by default

  function loadPreset(id) {
    const p = D.presets.find((x) => x.id === id) || D.presets[0];
    const s = JSON.parse(JSON.stringify(p));
    state = {
      presetId: p.id,
      modified: false,
      profile: s.profile,
      scores: s.scores,
      evidence: s.evidence || {},
      gaps: s.gaps || {},
      dq: s.dq,
      caps: s.caps,
      grant: { ref_status: s.grant.ref_status, ref_note: s.grant.ref_note },
      lab2_check_items: s.lab2_check_items || [],
      lab2_outcome: s.lab2_outcome || null,
      remediation: s.remediation.map((r) => Object.assign({ uid: ++uidSeq }, r))
    };
    D.dimensions.forEach((d) => {
      if (state.scores[d.id] === undefined) state.scores[d.id] = null;
      if (!Array.isArray(state.evidence[d.id])) state.evidence[d.id] = [];
      if (typeof state.gaps[d.id] !== 'string') state.gaps[d.id] = '';
    });
  }

  function markModified() {
    if (!state.modified) {
      state.modified = true;
      $$('[data-modified]').forEach((el) => { el.hidden = false; });
    }
  }

  /* ------------------------------------------------------- scoring engine (v0.2) */
  function scoreTierFor(pct) {
    if (pct >= T.dark_green_min_pct) return 'dark_green';
    if (pct >= T.light_green_min_pct) return 'light_green';
    if (pct >= T.yellow_min_pct) return 'yellow';
    return 'red';
  }
  function pctOf(sum, maxW) { return round1((sum / maxW) * 100); }
  function programContext() { return grantEnabled ? 'pmu_b' : 'aim'; }

  function compute(st) {
    const ctx = programContext();
    const dims = D.dimensions.map((d) => Object.assign({}, d, { score: st.scores[d.id] }));
    const assessed = dims.filter((d) => d.score !== null);
    const unassessed = dims.filter((d) => d.score === null);
    const sum = assessed.reduce((a, d) => a + d.score * d.weight, 0);
    const totalW = dims.reduce((a, d) => a + d.weight, 0);
    const maxW = totalW * T.max_score;
    const zeroDims = assessed.filter((d) => d.score === 0);
    const belowFloor = assessed.filter((d) => d.score < T.dimension_floor);

    /* Step 0: Applicability by program_context (aim default vs pmu_b) */
    const dqStatus = {};
    D.disqualifiers.forEach((q) => {
      if (q.applies_in === 'pmu_b_only' && ctx !== 'pmu_b') dqStatus[q.id] = 'not_applicable';
      else if (q.auto) dqStatus[q.id] = zeroDims.length ? 'triggered' : 'clear';
      else dqStatus[q.id] = st.dq[q.id] || 'clear';
    });
    const capStatus = {};
    D.caps.forEach((c) => {
      if (c.applies_in === 'pmu_b_only' && ctx !== 'pmu_b') capStatus[c.id] = 'not_applicable';
      else if (c.auto) capStatus[c.id] = belowFloor.length ? 'triggered' : 'clear';
      else capStatus[c.id] = st.caps[c.id] || 'clear';
    });

    const activeDQ = D.disqualifiers.filter((q) => dqStatus[q.id] !== 'not_applicable');
    const dqNA = D.disqualifiers.filter((q) => dqStatus[q.id] === 'not_applicable');
    const dqTriggered = activeDQ.filter((q) => dqStatus[q.id] === 'triggered');
    const dqUnknown = activeDQ.filter((q) => dqStatus[q.id] === 'unknown');

    const activeCaps = D.caps.filter((c) => capStatus[c.id] !== 'not_applicable');
    const capNA = D.caps.filter((c) => capStatus[c.id] === 'not_applicable');
    const capTriggered = activeCaps.filter((c) => capStatus[c.id] === 'triggered');
    const capUnknown = activeCaps.filter((c) => capStatus[c.id] === 'unknown');

    const complete = unassessed.length === 0;
    let weightedMean = null, pct = null, scoreTier = null, range = null;
    if (complete) {
      weightedMean = sum / totalW;
      pct = pctOf(sum, maxW);
      scoreTier = scoreTierFor(pct);
    } else {
      const unW = unassessed.reduce((a, d) => a + d.weight, 0);
      range = { min: pctOf(sum, maxW), max: pctOf(sum + unW * T.max_score, maxW) };
    }

    /* Evaluation order (Architecture v0.2 §9):
       1) Any applicable DQ triggered → red (forced_red)
       2) Else any unassessed dim or unknown applicable DQ → provisional (incomplete)
       3) Else compute score_tier from score_pct
       4) If score_tier === dark_green AND any applicable cap triggered/unknown → light_green (capped_to_light_green) */
    let tier, gate, applied = [];
    if (dqTriggered.length) {
      tier = 'red'; gate = 'forced_red'; applied = dqTriggered.map((q) => q.id);
    } else if (!complete || dqUnknown.length) {
      tier = 'provisional'; gate = 'incomplete';
      applied = dqUnknown.map((q) => q.id);
    } else {
      tier = scoreTier; gate = 'none';
      if (scoreTier === 'dark_green' && (capTriggered.length || capUnknown.length)) {
        tier = 'light_green'; gate = 'capped_to_light_green';
        applied = capTriggered.concat(capUnknown).map((c) => c.id);
      }
    }

    return {
      programContext: ctx,
      dims, assessed, unassessed, sum, maxW, totalW, weightedMean, pct, scoreTier, range,
      dqStatus, capStatus, activeDQ, dqNA, dqTriggered, dqUnknown,
      activeCaps, capNA, capTriggered, capUnknown,
      zeroDims, belowFloor, complete, tier, gate, applied
    };
  }

  /* --------------------------------------------------- narrative helpers */
  const tierShort = (t) => (t ? D.tiers[t].short_th : '—');
  function capText(c, r) {
    if (c.id === 'cap_dimension_below_2' && r.belowFloor.length) {
      return 'มิติ' + r.belowFloor.map((d) => `${d.short_th}ได้ ${d.score}`).join(', ');
    }
    return c.th + (r.capStatus[c.id] === 'unknown' ? ' (ยังไม่ทราบ)' : '');
  }

  function reasonFor(r) {
    const pct = fmtPct(r.pct);
    switch (r.gate) {
      case 'forced_red':
        return {
          th: `ติดเงื่อนไขตัดสิทธิ์: ${r.dqTriggered.map((q) => q.id === 'dq_dimension_scored_0' ? 'มิติ' + r.zeroDims.map((d) => d.short_th).join(', ') + 'ได้ 0' : q.th).join(' และ ')} จึงยังไม่แนะนำให้เดินหน้าในตอนนี้`,
          en: `Disqualifier triggered: ${r.dqTriggered.map((q) => q.en).join('; ')}.`
        };
      case 'incomplete': {
        const th = [], en = [];
        if (r.unassessed.length) {
          th.push(`ยังไม่ประเมินมิติ${r.unassessed.map((d) => d.short_th).join(', ')}`);
          en.push(`${r.unassessed.length} dimension(s) not assessed`);
        }
        if (r.dqUnknown.length) {
          th.push(`ยังไม่ทราบ “${r.dqUnknown.map((q) => q.th).join('”, “')}”`);
          en.push(`${r.dqUnknown.length} disqualifier(s) unknown`);
        }
        return { th: `ข้อมูลยังไม่ครบ — ${th.join(' และ')} ผลนี้จึงเป็นผลเบื้องต้นและยังเป็นเขียวไม่ได้`, en: `Incomplete — ${en.join('; ')}; cannot be Green yet.` };
      }
      case 'capped_to_light_green': {
        const caps = r.capTriggered.concat(r.capUnknown);
        return {
          th: `คะแนนรวม ${pct} อยู่ในเกณฑ์เขียวเข้ม แต่จำกัดไว้ที่เขียวอ่อนเพราะ${caps.map((c) => capText(c, r)).join(' และ')}`,
          en: `Composite ${pct} is in the Dark Green range, but limited to Light Green by ${caps.length} cap(s).`
        };
      }
      default:
        if (r.tier === 'dark_green') return { th: `คะแนนรวม ${pct} ถึงเกณฑ์ ≥ 87.5% ทุกมิติไม่ต่ำกว่า ${T.dimension_floor} และผ่านเงื่อนไขทุกข้อ`, en: `Composite ${pct} ≥ 87.5%, all dimensions ≥ ${T.dimension_floor}, all applicable gates and caps clear.` };
        if (r.tier === 'light_green') return { th: `คะแนนรวม ${pct} อยู่ในช่วง 75.0–87.4% ผ่านเงื่อนไขตัดสิทธิ์ทุกข้อ มีช่องว่างเล็กน้อยที่ระบุไว้ให้ Lab 2 ตรวจสอบ`, en: `Composite ${pct} in 75.0–87.4%, ready with minor gaps listed for Lab 2.` };
        if (r.tier === 'yellow') return { th: `คะแนนรวม ${pct} อยู่ในช่วง 50.0–74.9% ควรเตรียมความพร้อมตามจุดช่องว่างก่อนแล้วประเมินซ้ำ`, en: `Composite ${pct} in 50.0–74.9%; prepare priority gaps before considering Lab 2.` };
        return { th: `คะแนนรวม ${pct} ต่ำกว่าเกณฑ์ 50.0% ยังมีช่องว่างมากเกินไปในตอนนี้`, en: `Composite ${pct} is below 50.0%; too many gaps for now.` };
    }
  }

  function pointsToReach(r, minPct) {
    for (let k = 0; k <= r.maxW; k++) { if (pctOf(r.sum + k, r.maxW) >= minPct) return k; }
    return null;
  }

  function recheckFor(r) {
    if (r.tier === 'red') {
      if (r.dqTriggered.length) return `ตรวจซ้ำเมื่อ: ${r.dqTriggered.map((q) => q.th).join(', ')} ได้รับการแก้ไขแล้ว — ทีม IRIS ยินดีพูดคุยต่อโดยไม่มีข้อผูกมัด`;
      return `ตรวจซ้ำเมื่อคะแนนรวมถึง ≥ 50.0% (ต้องเพิ่มอีก ${pointsToReach(r, T.yellow_min_pct)} คะแนน) — ไม่มีข้อผูกมัด`;
    }
    if (r.tier === 'provisional') {
      const items = r.unassessed.map((d) => 'คะแนนมิติ' + d.short_th).concat(r.dqUnknown.map((q) => q.th));
      const rng = r.range ? ` ช่วงคะแนนที่เป็นไปได้ ${fmtPct(r.range.min)}–${fmtPct(r.range.max)}` : '';
      return `เมื่อได้ข้อมูล: ${items.join(', ')} ผลจะคำนวณใหม่ทันที${rng}`;
    }
    if (r.tier === 'light_green' && r.gate === 'capped_to_light_green') {
      const gapDim = r.dims.find((d) => d.id === 'dim_people' && d.score !== null && d.score < T.pilot_target)
        || r.dims.filter((d) => d.score !== null && d.score < T.pilot_target)[0];
      if (gapDim) {
        const raised = r.dims.reduce((a, d) => a + (d.id === gapDim.id ? T.pilot_target : d.score) * d.weight, 0);
        const p2 = pctOf(raised, r.maxW);
        return `ประเมิน ${gapDim.id} ซ้ำเมื่อดำเนินการเสร็จ ถ้าได้ ≥ ${T.pilot_target} และเงื่อนไขจำกัดผ่านทั้งหมด คะแนนรวมจะเป็น ${fmtPct(p2)} (${tierShort(scoreTierFor(p2))})`;
      }
      return `ประเมินซ้ำเมื่อเงื่อนไขจำกัดผ่านครบ — คะแนนรวมปัจจุบัน ${fmtPct(r.pct)} อยู่ในเกณฑ์เขียวเข้มแล้ว`;
    }
    if (r.tier === 'yellow') return `ต้องได้คะแนนรวม ≥ 75.0% (เพิ่มอีก ${pointsToReach(r, T.light_green_min_pct)} คะแนน) เพื่อเข้าสู่เกณฑ์เขียวอ่อน`;
    if (r.tier === 'light_green') return `ยกระดับเป็นเขียวเข้มได้เมื่อคะแนนรวม ≥ 87.5% (เพิ่มอีก ${pointsToReach(r, T.dark_green_min_pct)} คะแนน) และเงื่อนไขจำกัดผ่านทั้งหมด`;
    return 'รักษาระดับความพร้อม — ยืนยันตัวเลขฐานและสภาพหน้างานระหว่าง Lab 2';
  }

  function splitHighlights(r) {
    const withNote = (d) => (state.gaps[d.id] || '').trim().length > 0;
    let gaps = r.dims.filter((d) => d.score === null || d.score < T.pilot_target || (d.score < T.max_score && withNote(d)));
    gaps.sort((a, b) => {
      const sa = a.score === null ? -1 : a.score, sb = b.score === null ? -1 : b.score;
      if (sa !== sb) return sa - sb;
      return (withNote(b) ? 1 : 0) - (withNote(a) ? 1 : 0);
    });
    gaps = gaps.slice(0, 3);
    const gapIds = gaps.map((d) => d.id);
    const strengths = r.dims.filter((d) => d.score !== null && d.score >= T.pilot_target && gapIds.indexOf(d.id) < 0)
      .sort((a, b) => b.score - a.score).slice(0, 3);
    return { gaps, strengths };
  }

  function targetLabel(id) {
    const d = dimById(id); if (d) return { th: 'มิติ' + d.short_th, en: d.short_en };
    const q = D.disqualifiers.find((x) => x.id === id); if (q) return { th: q.th, en: 'Disqualifier' };
    const c = D.caps.find((x) => x.id === id); if (c) return { th: c.th, en: 'Cap' };
    return { th: '—', en: '' };
  }

  function evidenceWarning(dimId) {
    const sc = state.scores[dimId], ev = state.evidence[dimId] || [];
    if (sc === null) return '';
    if (!ev.length) return 'ต้องมีหลักฐานอย่างน้อย 1 รายการสำหรับคะแนนนี้ (Evidence rule A16)';
    if (sc >= 3 && ev.every((e) => e === 'interview')) return 'คะแนน 3–4 ต้องมีหลักฐานที่ไม่ใช่การสัมภาษณ์อย่างน้อย 1 รายการ (A16)';
    return '';
  }

  /* =================================================== INPUT VIEW render */
  function fillSelect(sel, items, labelFn) {
    sel.innerHTML = items.map((i) => `<option value="${esc(i.id)}">${esc(labelFn(i))}</option>`).join('');
  }

  function statusSeg(kind, item, current, labelledBy) {
    const name = `${kind}-${item.id}`;
    return `<fieldset class="seg seg--status">
      <legend class="sr-only">สถานะ: ${esc(item.th)}</legend>
      ${['clear', 'triggered', 'unknown'].map((s) => {
        const id = `${name}-${s}`;
        return `<input class="seg__input" type="radio" id="${id}" name="${name}" value="${s}" data-kind="${kind}" data-id="${item.id}" ${current === s ? 'checked' : ''} aria-describedby="${labelledBy}">
        <label class="seg__btn seg__btn--${s}" for="${id}">${icon(STATUS_ICON[s])}<span>${D.statuses[s].th}</span><span class="seg__en">${D.statuses[s].en}</span></label>`;
      }).join('')}
    </fieldset>`;
  }

  function checkRow(kind, item, current) {
    const lid = `lbl-${item.id}`;
    const isAuto = !!item.auto;
    const right = isAuto
      ? `<div class="auto-status" data-auto="${item.id}"></div>`
      : statusSeg(kind, item, current, lid);
    return `<div class="check-row" data-row="${item.id}" data-status="${esc(current || 'clear')}">
      <div class="check-row__text" id="${lid}">
        <span class="check-row__title">${esc(item.th)}</span>
        <span class="check-row__en">${esc(item.en)}</span>
        <span class="check-row__hint">${isAuto ? icon('i-auto') : ''}${esc(item.hint)} · <span class="muted">${esc(item.source)}</span></span>
      </div>
      ${right}
    </div>`;
  }

  function renderChecklists() {
    const generalDQs = D.disqualifiers.filter((q) => q.applies_in === 'all');
    const pmuDQs = D.disqualifiers.filter((q) => q.applies_in === 'pmu_b_only');
    const generalCaps = D.caps.filter((c) => c.applies_in === 'all');
    const pmuCaps = D.caps.filter((c) => c.applies_in === 'pmu_b_only');

    $('#dq-list').innerHTML = generalDQs.map((q) => checkRow('dq', q, state.dq[q.id])).join('')
      + (!grantEnabled ? `<div class="na-group"><span class="na-pill">ไม่บังคับใช้ · N/A (pmu_b only)</span><span>${pmuDQs.length} เงื่อนไข PMU-B (R1 ERP, R2 cloud, คุณสมบัติ บพค.) ซ่อนอยู่เมื่อ <code>program_context = aim</code> — เปิดสวิตช์ด้านบนหากต้องการใช้โหมด pmu_b</span></div>` : '');
    $('#cap-list').innerHTML = generalCaps.map((c) => checkRow('cap', c, state.caps[c.id])).join('')
      + (!grantEnabled ? `<div class="na-group"><span class="na-pill">ไม่บังคับใช้ · N/A (pmu_b only)</span><span>${pmuCaps.length} เงื่อนไขจำกัด PMU-B (ยืนยันการร่วมลงทุน) ซ่อนอยู่เมื่อ <code>program_context = aim</code></span></div>` : '');

    $('#grant-dq-host').innerHTML = `<div class="check-list">${pmuDQs.map((q) => checkRow('dq', q, state.dq[q.id])).join('')}${pmuCaps.map((c) => checkRow('cap', c, state.caps[c.id])).join('')}</div>`;
  }

  function renderDims() {
    $('#dim-list').innerHTML = D.dimensions.map((d, idx) => {
      const sc = state.scores[d.id];
      const opts = D.levels.concat([D.notAssessed]).map((lv) => {
        const v = lv.value === null ? 'na' : String(lv.value);
        const id = `score-${d.id}-${v}`;
        const checked = (sc === null && v === 'na') || (sc !== null && String(sc) === v);
        return `<input class="seg__input" type="radio" id="${id}" name="score-${d.id}" value="${v}" data-kind="score" data-id="${d.id}" ${checked ? 'checked' : ''}>
          <label class="seg__btn seg__btn--score${v === 'na' ? ' seg__btn--na' : ''}" for="${id}" data-lv="${v}">
            <span class="seg__num">${v === 'na' ? '–' : v}</span><span class="seg__lvl">${v === 'na' ? 'ยังไม่ประเมิน' : esc(lv.th)}</span>
          </label>`;
      }).join('');
      const chips = D.evidenceTypes.map((e) => {
        const id = `ev-${d.id}-${e.id}`;
        const on = state.evidence[d.id].indexOf(e.id) >= 0;
        return `<input class="chip__input" type="checkbox" id="${id}" data-kind="evidence" data-id="${d.id}" value="${e.id}" ${on ? 'checked' : ''}>
          <label class="chip" for="${id}">${icon('i-check', 'chip__tick')}${esc(e.th)}<span class="chip__en">${esc(e.en)}</span></label>`;
      }).join('');
      const all = d.anchors.map((a, i) => `<li data-anchor-lv="${i}"><b>${i} · ${esc(D.levels[i].th)}</b> ${esc(a.th)}<span class="anchors-all__en">${esc(a.en)}</span></li>`).join('');
      return `<article class="dim" id="dim-${d.id}" aria-labelledby="dim-t-${d.id}">
        <header class="dim__head">
          <span class="dim__idx" aria-hidden="true">${idx + 1}</span>
          <div class="dim__titles">
            <h3 class="dim__title" id="dim-t-${d.id}">${esc(d.th)}</h3>
            <p class="dim__en">${esc(d.en)} · <code>${d.id}</code></p>
          </div>
          <span class="level-badge" data-level-badge></span>
        </header>
        <fieldset class="seg seg--score">
          <legend class="sr-only">คะแนนมิติ ${esc(d.th)} (0–4)</legend>
          ${opts}
        </fieldset>
        <div class="anchor" data-anchor aria-live="off"></div>
        <div class="dim__meta">
          <fieldset class="chips">
            <legend>ประเภทหลักฐาน <span class="muted">Evidence type</span></legend>
            <div class="chips__row">${chips}</div>
          </fieldset>
          <div class="field">
            <label for="gap-${d.id}">จุดต้องพัฒนา (ถ้ามี) <span class="muted">Gap note</span></label>
            <input id="gap-${d.id}" type="text" maxlength="140" data-gap="${d.id}" value="${esc(state.gaps[d.id])}" autocomplete="off">
          </div>
        </div>
        <p class="dim__warn" data-warn hidden></p>
        <details class="anchors-all">
          <summary>ดูเกณฑ์ทั้งหมด 0–4 <span class="muted">All anchors</span></summary>
          <ol>${all}</ol>
        </details>
      </article>`;
    }).join('');
    D.dimensions.forEach((d) => updateDimCard(d.id));
  }

  function updateDimCard(dimId) {
    const card = $(`#dim-${dimId}`); if (!card) return;
    const d = dimById(dimId), sc = state.scores[dimId], lv = levelOf(sc);
    card.dataset.score = sc === null ? 'na' : String(sc);
    const badge = $('[data-level-badge]', card);
    badge.className = `level-badge lv-${sc === null ? 'na' : sc}`;
    badge.textContent = sc === null ? `– · ${lv.th}` : `${sc}/4 · ${lv.th}`;
    const anchor = $('[data-anchor]', card);
    if (sc === null) {
      anchor.innerHTML = `<p class="anchor__th">${icon('i-tier-p')} ยังไม่ได้ประเมิน — ผลรวมจะเป็น “รอข้อมูลเพิ่มเติม (ผลเบื้องต้น)” จนกว่าจะให้คะแนน</p><p class="anchor__en">Not assessed — card stays Provisional until scored.</p>`;
    } else {
      const a = d.anchors[sc];
      anchor.innerHTML = `<p class="anchor__lv">เกณฑ์ระดับ ${sc} · ${esc(lv.th)} <span class="muted">${esc(lv.en)}</span></p><p class="anchor__th">${esc(a.th)}</p><p class="anchor__en">${esc(a.en)}</p>`;
    }
    $$('[data-anchor-lv]', card).forEach((li) => li.classList.toggle('is-current', String(sc) === li.dataset.anchorLv));
    const warn = $('[data-warn]', card), msg = evidenceWarning(dimId);
    warn.hidden = !msg;
    warn.innerHTML = msg ? `${icon('i-tier-y')}<span>${esc(msg)}</span>` : '';
  }

  function updateAutoRows(r) {
    const map = {
      dq_dimension_scored_0: { status: r.dqStatus.dq_dimension_scored_0, detail: r.zeroDims.length ? 'มิติ' + r.zeroDims.map((d) => d.short_th).join(', ') + ' = 0' : 'ไม่มีมิติที่ได้ 0' },
      cap_dimension_below_2: { status: r.capStatus.cap_dimension_below_2, detail: r.belowFloor.length ? r.belowFloor.map((d) => `${d.short_th} = ${d.score}`).join(', ') : 'ทุกมิติที่ประเมินแล้ว ≥ 2' }
    };
    Object.keys(map).forEach((id) => {
      const el = $(`[data-auto="${id}"]`); if (!el) return;
      const m = map[id];
      el.closest('.check-row').dataset.status = m.status;
      el.innerHTML = `<span class="status-chip status-chip--${m.status}">${icon(STATUS_ICON[m.status])}${D.statuses[m.status].th} <span class="seg__en">${D.statuses[m.status].en}</span></span>
        <span class="auto-status__detail">${icon('i-auto')}คำนวณอัตโนมัติ · ${esc(m.detail)}</span>`;
    });
  }

  function ownerOptions(cur) {
    return D.owners.map((o) => `<option value="${o.id}" ${o.id === cur ? 'selected' : ''}>${esc(o.th)}</option>`).join('');
  }
  function targetOptions(cur) {
    const grp = (label, items) => `<optgroup label="${esc(label)}">${items.map((i) => `<option value="${i.id}" ${i.id === cur ? 'selected' : ''}>${esc(i.lbl)}</option>`).join('')}</optgroup>`;
    return grp('มิติ / Dimensions', D.dimensions.map((d) => ({ id: d.id, lbl: d.short_th + ' · ' + d.short_en })))
      + grp('เงื่อนไขตัดสิทธิ์ / Disqualifiers', D.disqualifiers.filter((q) => q.group === 'core').map((q) => ({ id: q.id, lbl: q.th })))
      + grp('เงื่อนไขจำกัด / Caps', D.caps.map((c) => ({ id: c.id, lbl: c.th })));
  }

  function renderRemediation() {
    const host = $('#rem-list');
    if (!state.remediation.length) {
      host.innerHTML = `<p class="empty">ยังไม่มีรายการ — กด “เพิ่มรายการ” หรือ “สร้างจากจุดต้องพัฒนา” <span class="muted">No actions yet</span></p>`;
      return;
    }
    host.innerHTML = state.remediation.map((r, i) => {
      const u = r.uid;
      return `<div class="rem-row${i >= 3 ? ' rem-row--overflow' : ''}" data-uid="${u}">
        <span class="rem-row__no" aria-hidden="true">${i + 1}</span>
        <div class="field rem-row__target">
          <label for="rem-target-${u}">เชื่อมกับ <span class="muted">Linked to</span></label>
          <select id="rem-target-${u}" data-rem="target" data-uid="${u}">${targetOptions(r.target)}</select>
        </div>
        <div class="field rem-row__action">
          <label for="rem-th-${u}">การดำเนินการ <span class="muted">Action</span></label>
          <input id="rem-th-${u}" type="text" maxlength="160" data-rem="th" data-uid="${u}" value="${esc(r.th)}" autocomplete="off">
        </div>
        <div class="field rem-row__owner">
          <label for="rem-owner-${u}">ผู้รับผิดชอบ <span class="muted">Owner</span></label>
          <select id="rem-owner-${u}" data-rem="owner" data-uid="${u}">${ownerOptions(r.owner)}</select>
        </div>
        <div class="field rem-row__weeks">
          <label for="rem-weeks-${u}">ภายใน (สัปดาห์)</label>
          <input id="rem-weeks-${u}" type="number" inputmode="numeric" min="1" max="26" data-rem="weeks" data-uid="${u}" value="${r.weeks == null ? '' : esc(r.weeks)}">
        </div>
        <button type="button" class="icon-btn" data-rem-del="${u}" aria-label="ลบรายการที่ ${i + 1}">${icon('i-trash')}</button>
      </div>`;
    }).join('') + (state.remediation.length > 3 ? `<p class="note note--muted">${icon('i-info')}การ์ด A4 แสดง 3 รายการแรก — รายการที่ ${4}–${state.remediation.length} เก็บไว้ในข้อมูลการประเมิน</p>` : '');
  }

  function renderProfile() {
    $$('[data-profile]').forEach((el) => { el.value = state.profile[el.dataset.profile] || ''; });
    $$('[data-grant]').forEach((el) => { el.value = state.grant[el.dataset.grant] || ''; });
  }

  function renderGrant() {
    const sw = $('#grant-switch');
    sw.setAttribute('aria-checked', grantEnabled ? 'true' : 'false');
    $('[data-switch-label]', sw).textContent = grantEnabled ? 'เปิด · On' : 'ปิด · Off';
    $('#grant-body').hidden = !grantEnabled;
    $('.panel--grant').classList.toggle('is-on', grantEnabled);
  }

  function renderInputs() {
    renderProfile();
    renderGrant();
    renderChecklists();
    renderDims();
    renderRemediation();
    $$('[data-modified]').forEach((el) => { el.hidden = !state.modified; });
  }

  function renderPresetButtons() {
    const html = D.presets.map((p) => {
      const t = D.tiers[p.expect];
      return `<button type="button" class="preset-btn" data-preset="${p.id}" data-tier="${p.expect}" aria-pressed="${p.id === state.presetId ? 'true' : 'false'}">
        ${icon(t.icon, 'preset-btn__ic')}<span>${esc(p.label_th)}</span></button>`;
    }).join('');
    $$('[data-preset-host]').forEach((h) => { h.innerHTML = html; });
  }
  function syncPresetButtons() {
    $$('[data-preset]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.preset === state.presetId ? 'true' : 'false'));
    $$('[data-modified]').forEach((el) => { el.hidden = !state.modified; });
  }

  /* ------------------------------------------------------ live summary */
  function miniBars(r) {
    return r.dims.map((d) => {
      const w = d.score === null ? 0 : (d.score / 4) * 100;
      return `<li class="mbar" data-lv="${d.score === null ? 'na' : d.score}">
        <span class="mbar__lbl">${esc(d.short_th)}</span>
        <span class="mbar__track"><span class="mbar__fill" style="width:${w}%"></span><span class="mbar__floor" aria-hidden="true"></span></span>
        <span class="mbar__val">${d.score === null ? '–' : d.score}</span>
      </li>`;
    }).join('');
  }

  function renderSummary(r) {
    const t = D.tiers[r.tier];
    const reason = reasonFor(r);
    const flags = r.dqTriggered.map((q) => ({ k: 'dq', s: 'triggered', th: q.th }))
      .concat(r.dqUnknown.map((q) => ({ k: 'dq', s: 'unknown', th: q.th })))
      .concat(r.capTriggered.map((c) => ({ k: 'cap', s: 'triggered', th: capText(c, r) })))
      .concat(r.capUnknown.map((c) => ({ k: 'cap', s: 'unknown', th: c.th })));
    const scoreHtml = r.pct !== null
      ? `<span class="sum-score__big">${r.pct.toFixed(1)}<small>%</small></span>`
      : `<span class="sum-score__big sum-score__big--range">${r.range.min.toFixed(1)}–${r.range.max.toFixed(1)}<small>%</small></span>`;
    const summaryHTML = `
      <div class="sum-tier" data-tier="${r.tier}">
        ${icon(t.icon, 'sum-tier__ic')}
        <div><span class="sum-tier__th">${esc(t.th)}</span><span class="sum-tier__en">${esc(t.en)}</span></div>
      </div>
      <div class="sum-score">
        ${scoreHtml}
        <span class="sum-score__cap">${r.pct !== null ? 'score_pct' : 'range_if_incomplete (ช่วงที่เป็นไปได้)'}</span>
      </div>
      <dl class="sum-stats">
        <div><dt>คะแนนรวม <span class="muted">Sum</span></dt><dd>${r.sum}/${r.complete ? r.maxW : (r.assessed.length * 4) + ' <span class="muted">(ประเมินแล้ว)</span>'}</dd></div>
        <div><dt>ค่าเฉลี่ยถ่วงน้ำหนัก <span class="muted">Weighted mean</span></dt><dd>${r.weightedMean === null ? '—' : r.weightedMean.toFixed(2)}</dd></div>
        <div><dt>score_tier (ดิบ)</dt><dd>${r.scoreTier ? esc(tierShort(r.scoreTier)) : '—'}</dd></div>
        <div><dt>program_context</dt><dd><code>${esc(r.programContext)}</code></dd></div>
        <div><dt>ผลเงื่อนไข <span class="muted">Gate</span></dt><dd>${esc(D.gateResults[r.gate].th)}</dd></div>
        <div><dt>ประเมินแล้ว <span class="muted">Assessed</span></dt><dd>${r.assessed.length}/${r.dims.length} มิติ</dd></div>
      </dl>
      <div class="sum-flags">
        <h3 class="sum-h">เงื่อนไขที่มีผล <span class="muted">Active gates &amp; caps</span></h3>
        ${flags.length ? `<ul>${flags.map((f) => `<li class="flag flag--${f.s}">${icon(STATUS_ICON[f.s])}<span><b>${f.k === 'dq' ? 'DQ' : 'Cap'}</b> ${esc(f.th)} <span class="muted">· ${D.statuses[f.s].th}</span></span></li>`).join('')}</ul>`
          : `<p class="flag flag--clear">${icon('i-shield')}<span>ผ่านทุกเงื่อนไข · All clear</span></p>`}
      </div>
      <ul class="mbars" aria-label="คะแนนรายมิติ">${miniBars(r)}</ul>
      <p class="sum-reason">${esc(reason.th)}</p>
      ${r.tier === 'provisional' ? `<p class="note note--muted">${icon('i-info')}ปิดการปรับผลโดยผู้ทบทวน (override disabled) สำหรับผลเบื้องต้น</p>` : ''}
    `;
    // Only touch the aria-live region when its content really changed (avoids re-announcing on every keystroke)
    if (summaryHTML !== lastSummaryHTML) { $('#summary').innerHTML = summaryHTML; lastSummaryHTML = summaryHTML; }
    $('#mini-bar').innerHTML = `
      <span class="mini-bar__tier" data-tier="${r.tier}">${icon(t.icon)}${esc(t.short_th)}</span>
      <span class="mini-bar__pct">${r.pct !== null ? fmtPct(r.pct) : fmtPct(r.range.min) + '–' + fmtPct(r.range.max)}</span>
      <span class="mini-bar__gate">${esc(D.gateResults[r.gate].th)}</span>
      <a class="btn btn--primary btn--sm" href="#card">${icon('i-card')}ดูการ์ด A4</a>`;
  }

  /* ======================================================= A4 CARD render */
  function radarSVG(r) {
    const W = 390, H = 258, cx = 195, cy = 128, R = 76, n = r.dims.length;
    const pt = (i, v) => {
      const a = (-90 + (360 / n) * i) * Math.PI / 180;
      return [cx + Math.cos(a) * R * (v / 4), cy + Math.sin(a) * R * (v / 4)];
    };
    const poly = (vals) => vals.map((v, i) => pt(i, v).map((x) => x.toFixed(1)).join(',')).join(' ');
    let rings = '';
    for (let k = 1; k <= 4; k++) rings += `<polygon points="${poly(Array(n).fill(k))}" class="rd-ring${k === 4 ? ' rd-ring--outer' : ''}"/>`;
    let axes = '';
    for (let i = 0; i < n; i++) { const [x, y] = pt(i, 4); axes += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="rd-axis"/>`; }
    const vals = r.dims.map((d) => (d.score === null ? 0 : d.score));
    let nodes = '', labels = '';
    r.dims.forEach((d, i) => {
      const [x, y] = pt(i, vals[i]);
      nodes += d.score === null
        ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" class="rd-node rd-node--na"/>`
        : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" class="rd-node"/>`;
      const a = (-90 + (360 / n) * i) * Math.PI / 180;
      const lx = cx + Math.cos(a) * (R + 12), ly = cy + Math.sin(a) * (R + 12);
      const c = Math.cos(a), s = Math.sin(a);
      const anchor = Math.abs(c) < 0.2 ? 'middle' : (c > 0 ? 'start' : 'end');
      const dy = s < -0.5 ? -14 : (s > 0.5 ? 13 : -2);
      labels += `<text x="${lx.toFixed(1)}" y="${(ly + dy).toFixed(1)}" text-anchor="${anchor}" class="rd-lbl">${esc(RADAR_LABELS[d.id])}<tspan x="${lx.toFixed(1)}" dy="12" class="rd-val">${d.score === null ? '–' : d.score}/4</tspan></text>`;
    });
    return `<svg class="radar" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="rd-title rd-desc">
      <title id="rd-title">แผนภาพเรดาร์ 6 มิติ</title>
      <desc id="rd-desc">${esc(r.dims.map((d) => `${d.short_th} ${d.score === null ? 'ยังไม่ประเมิน' : d.score + ' จาก 4'}`).join(', '))}</desc>
      ${rings}${axes}
      <polygon points="${poly(Array(n).fill(T.pilot_target))}" class="rd-target"/>
      <polygon points="${poly(Array(n).fill(T.dimension_floor))}" class="rd-floor"/>
      <polygon points="${poly(vals)}" class="rd-data"/>
      ${nodes}${labels}
    </svg>`;
  }

  function barsHTML(r) {
    return `<ul class="c-bars">${r.dims.map((d) => {
      const lv = levelOf(d.score);
      const w = d.score === null ? 0 : (d.score / 4) * 100;
      return `<li class="c-bar" data-lv="${d.score === null ? 'na' : d.score}">
        <span class="c-bar__lbl"><b>${esc(d.short_th)}</b><span>${esc(d.short_en)}</span></span>
        <span class="c-bar__track" aria-hidden="true">
          <span class="c-bar__fill" style="width:${w}%"></span>
          <span class="c-bar__tick" style="left:25%"></span><span class="c-bar__tick" style="left:75%"></span>
          <span class="c-bar__floor" style="left:50%"></span>
        </span>
        <span class="c-bar__val">${d.score === null ? '–' : d.score}<small>/4</small></span>
        <span class="c-lv lv-${d.score === null ? 'na' : d.score}">${esc(lv.th)}</span>
      </li>`;
    }).join('')}</ul>`;
  }

  function journeyHTML(r) {
    const ns = D.nextSteps[r.tier];
    const lab2 = ns.lab2;
    const stage3 = lab2.state === 'go' ? { state: 'next', th: 'เป้าหมายถัดไป' } : { state: 'later', th: 'ภายหลัง' };
    const steps = [
      { j: D.journey[0], state: 'here', th: 'คุณอยู่ที่นี่' },
      { j: D.journey[1], state: lab2.state, th: lab2.th },
      { j: D.journey[2], state: stage3.state, th: stage3.th }
    ];
    return `<ol class="c-journey">${steps.map((s, i) => `
      <li class="c-step c-step--${s.state}">
        <span class="c-step__state">${esc(s.th)}</span>
        <span class="c-step__title">${esc(s.j.title)} <span>· ${esc(s.j.date_th)}</span></span>
        <span class="c-step__desc">${esc(s.j.th)}</span>
        <span class="c-step__fee">${esc(s.j.fee_th)}</span>
        ${i < steps.length - 1 ? `<span class="c-step__arrow" aria-hidden="true">${icon('i-arrow-right')}</span>` : ''}
      </li>`).join('')}</ol>`;
  }

  function renderCard(r) {
    const p = state.profile, t = D.tiers[r.tier], ns = D.nextSteps[r.tier];
    const sol = D.solutions.find((s) => s.id === p.candidate_solution) || D.solutions[5];
    const method = D.intakeMethods.find((m) => m.id === p.intake_method);
    const code = (p.plant_code || 'XX').toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'XX';
    const cardId = `EXAMPLE-RC-${code}-${(p.assessment_date || '').replace(/-/g, '') || 'YYYYMMDD'}-v1`;
    const reason = reasonFor(r);
    const hl = splitHighlights(r);
    const capped = r.gate === 'capped_to_light_green';
    const dqTotal = r.activeDQ.length;
    const dqClear = r.activeDQ.filter((q) => r.dqStatus[q.id] === 'clear').length;
    const capTotal = r.activeCaps.length;
    const capClear = r.activeCaps.filter((c) => r.capStatus[c.id] === 'clear').length;
    const naCount = r.dqNA.length + r.capNA.length;
    const flagItems = r.dqTriggered.map((q) => ({ s: 'triggered', k: 'DQ', th: q.th }))
      .concat(r.dqUnknown.map((q) => ({ s: 'unknown', k: 'DQ', th: q.th })))
      .concat(r.capTriggered.map((c) => ({ s: 'triggered', k: 'Cap', th: capText(c, r) })))
      .concat(r.capUnknown.map((c) => ({ s: 'unknown', k: 'Cap', th: c.th })));
    const flagsShown = flagItems.slice(0, 4);
    const rem = state.remediation.slice(0, 3);

    const scoreBlock = r.pct !== null
      ? `<span class="c-score">${r.pct.toFixed(1)}<small>%</small></span>
         <span class="c-score__sub">${r.sum}/${r.maxW} คะแนน · เฉลี่ย ${r.weightedMean.toFixed(2)}/4</span>`
      : `<span class="c-score c-score--range">${r.range.min.toFixed(1)}–${r.range.max.toFixed(1)}<small>%</small></span>
         <span class="c-score__sub">ช่วงที่เป็นไปได้ · ประเมินแล้ว ${r.assessed.length}/${r.dims.length} มิติ</span>`;

    const strip = D.fourTiers.map((id) => {
      const tt = D.tiers[id], on = id === r.tier;
      const rule = { dark_green: '≥ 87.5%', light_green: '75.0–87.4% / จำกัด', yellow: '50.0–74.9%', red: '< 50% / ตัดสิทธิ์' }[id];
      return `<li class="c-strip__item${on ? ' is-active' : ''}" data-tier="${id}"${on ? ' aria-current="true"' : ''}>
        ${icon(tt.icon)}<span class="c-strip__th">${esc(tt.short_th)}</span><span class="c-strip__rule">${rule}</span>
      </li>`;
    }).join('') + `<li class="c-strip__item c-strip__item--state${r.tier === 'provisional' ? ' is-active' : ''}" data-tier="provisional"${r.tier === 'provisional' ? ' aria-current="true"' : ''}>
        ${icon(D.tiers.provisional.icon)}<span class="c-strip__th">ผลเบื้องต้น</span><span class="c-strip__rule">สถานะไม่ครบ</span>
      </li>`;

    const strengthsHTML = hl.strengths.length
      ? hl.strengths.map((d) => `<li>${icon('i-star', 'c-li__ic c-li__ic--star')}<span class="c-li__body"><b>${esc(d.short_th)}</b> <span class="c-lv lv-${d.score}">${d.score}/4 ${esc(levelOf(d.score).th)}</span><span class="c-li__en">${esc(d.en)}</span></span></li>`).join('')
      : `<li class="c-empty">ยังไม่มีมิติที่ถึงระดับพร้อมนำร่อง (≥ 3)</li>`;
    const gapsHTML = hl.gaps.length
      ? hl.gaps.map((d) => {
        const note = (state.gaps[d.id] || '').trim();
        const tag = d.score === null ? 'รอประเมิน' : d.score < T.dimension_floor ? 'เร่งด่วน' : d.score < T.pilot_target ? 'ต้องพัฒนา' : 'ยกระดับ';
        return `<li>${icon('i-target', 'c-li__ic c-li__ic--gap')}<span class="c-li__body"><b>${esc(d.short_th)}</b> <span class="c-lv lv-${d.score === null ? 'na' : d.score}">${d.score === null ? '–' : d.score + '/4'} ${tag}</span>${note ? `<span class="c-li__note">${esc(note)}</span>` : `<span class="c-li__en">${esc(d.en)}</span>`}</span></li>`;
      }).join('')
      : `<li class="c-empty">ไม่มีจุดต้องพัฒนาเร่งด่วน</li>`;

    const pmuStatus = r.dqStatus.dq_pmu_ineligible || 'unknown';
    const refStatus = D.readinessRefStatuses.find((s) => s.id === state.grant.ref_status);
    const filledBy = D.filledByOptions.find((f) => f.id === p.filled_by);

    $('#a4').dataset.tier = r.tier;
    $('#a4').innerHTML = `
      <header class="c-head">
        <div class="c-head__brand">
          <span class="c-wordmark">IRIS</span>
          <span class="c-head__tool">AIM · Tool 1</span>
        </div>
        <div class="c-head__title">
          <h2>การ์ดความพร้อม AI ของโรงงาน (Lab 1)</h2>
          <p>AI Readiness for Factory Card (Lab 1) · program_context: <b>${esc(r.programContext)}</b></p>
        </div>
        <div class="c-head__meta">
          <span class="c-sample">ข้อมูลตัวอย่าง / Sample data</span>
          <span class="c-meta-line">${esc(cardId)}</span>
          <span class="c-meta-line">ฉบับที่ 1 · ${esc(fmtDateTh(p.assessment_date))} · schema v${D.schemaVersion}</span>
        </div>
      </header>

      <div class="c-plant">
        <dl class="c-plant__grid">
          <div><dt>โรงงาน</dt><dd>${esc(p.plant_name || '—')} <span class="c-dim">(${esc(code)})</span></dd></div>
          <div><dt>อุตสาหกรรม</dt><dd>${esc(p.industry || '—')}</dd></div>
          <div><dt>สายการผลิตเป้าหมาย</dt><dd>${esc(p.target_line || '—')}</dd></div>
          <div><dt>โซลูชันที่พิจารณา</dt><dd>${esc(sol.code)} ${esc(sol.name)}</dd></div>
        </dl>
        <p class="c-plant__problem"><b>โจทย์:</b> ${esc(p.problem_th || '—')}</p>
      </div>

      <div class="c-body">
        <section class="c-verdict" data-tier="${r.tier}" aria-label="ผลความพร้อม">
          <div class="c-verdict__main">
            <span class="c-verdict__icon">${icon(t.icon)}</span>
            <div class="c-verdict__text">
              <span class="c-pill">ผลความพร้อม · Readiness result</span>
              <h3 class="c-verdict__th">${esc(t.th)}</h3>
              <p class="c-verdict__en">${esc(t.en)}</p>
              <p class="c-verdict__reason">${esc(reason.th)}</p>
            </div>
            <div class="c-verdict__score">
              ${scoreBlock}
              ${capped ? `<span class="c-raw">คะแนนดิบ: <b>${esc(tierShort(r.scoreTier))}</b> → จำกัดไว้ที่ <b>เขียวอ่อน</b></span>` : ''}
              ${r.gate === 'forced_red' && r.pct !== null && r.scoreTier !== 'red' ? `<span class="c-raw">คะแนนดิบ: <b>${esc(tierShort(r.scoreTier))}</b> → บังคับเป็น <b>แดง</b></span>` : ''}
            </div>
          </div>
          <ol class="c-strip" aria-label="ระดับความพร้อม 4 ระดับ และสถานะผลเบื้องต้น">${strip}</ol>
          <p class="c-lab1-note">${icon('i-info')}<span>${esc(D.lab1Note.th)}</span></p>
        </section>

        <div class="c-grid">
          <section class="c-box c-dims" aria-labelledby="c-h-dims">
            <h4 class="c-h" id="c-h-dims">คะแนนรายมิติ <span>Dimension scores (0–4)</span></h4>
            ${radarSVG(r)}
            <p class="c-legend"><span class="lg lg--data"></span>โรงงานนี้ <span class="lg lg--target"></span>พร้อมนำร่อง = 3 <span class="lg lg--floor"></span>ขั้นต่ำ = 2</p>
            ${barsHTML(r)}
          </section>
          <div class="c-side">
            <section class="c-box" aria-labelledby="c-h-str">
              <h4 class="c-h" id="c-h-str">จุดแข็ง <span>Top strengths</span></h4>
              <ul class="c-list">${strengthsHTML}</ul>
            </section>
            <section class="c-box" aria-labelledby="c-h-gap">
              <h4 class="c-h" id="c-h-gap">จุดที่ต้องพัฒนา <span>Priority gaps</span></h4>
              <ul class="c-list">${gapsHTML}</ul>
            </section>
            <section class="c-box" aria-labelledby="c-h-flags">
              <h4 class="c-h" id="c-h-flags">เงื่อนไขตัดสิทธิ์และเงื่อนไขจำกัด <span>Gate &amp; cap checks</span></h4>
              <div class="c-pills">
                <span class="c-sumpill ${dqClear === dqTotal ? 'is-ok' : 'is-bad'}">${icon(dqClear === dqTotal ? 'i-shield' : 'i-flag')}<span><b>ตัดสิทธิ์ ${dqClear}/${dqTotal} ผ่าน</b><small>Disqualifiers</small></span></span>
                <span class="c-sumpill ${capClear === D.caps.length ? 'is-ok' : 'is-bad'}">${icon(capClear === D.caps.length ? 'i-shield' : 'i-flag')}<span><b>จำกัด ${capClear}/${capTotal} ผ่าน</b><small>Caps</small></span></span>
              </div>
              ${flagsShown.length ? `<ul class="c-flags">${flagsShown.map((f) => `<li class="c-flag c-flag--${f.s}">${icon(STATUS_ICON[f.s])}<span><b>${f.k}</b> ${esc(f.th)} · ${D.statuses[f.s].th}</span></li>`).join('')}${flagItems.length > 4 ? `<li class="c-flag c-flag--more">+${flagItems.length - 4} รายการ</li>` : ''}</ul>`
                : `<p class="c-flag c-flag--clear">${icon('i-check')}<span>ไม่มีเงื่อนไขที่ติด — ผ่านทุกข้อที่บังคับใช้</span></p>`}
              ${naCount ? `<p class="c-flag c-flag--na"><span>N/A (pmu_b only): ${naCount} ข้อ ไม่บังคับใช้ในโหมด aim</span></p>` : ''}
            </section>
          </div>
        </div>

        <section class="c-next" aria-labelledby="c-h-next">
          <h4 class="c-h" id="c-h-next">เส้นทางถัดไป <span>Recommended next step · IRIS AIM journey</span></h4>
          ${journeyHTML(r)}
          <div class="c-rec" data-tier="${r.tier}">
            <span class="c-rec__ic">${icon(t.icon)}</span>
            <div>
              <p class="c-rec__th">${esc(ns.th)}</p>
              <p class="c-rec__en">${esc(ns.en)}</p>
              <p class="c-rec__detail">${esc(ns.detail_th)}</p>
              <p class="c-rec__recheck"><b>เงื่อนไขประเมินซ้ำ:</b> ${esc(recheckFor(r))}</p>
              ${state.lab2_check_items && state.lab2_check_items.length ? `<p class="c-rec__checks"><b>รายการให้ Lab 2 ตรวจสอบ (${state.lab2_check_items.length}):</b> ${esc(state.lab2_check_items.map((x) => x.check_th.replace(/^ตัวอย่าง:\s*/, '')).slice(0, 2).join(' · '))}${state.lab2_check_items.length > 2 ? ` (+อีก ${state.lab2_check_items.length - 2})` : ''}</p>` : ''}
            </div>
          </div>
        </section>

        <section class="c-rem" aria-labelledby="c-h-rem">
          <h4 class="c-h" id="c-h-rem">แผนดำเนินการ / ข้อเฝ้าระวัง <span>Remediation &amp; watch-outs</span></h4>
          ${rem.length ? `<table class="c-table">
            <thead><tr><th scope="col">#</th><th scope="col">การดำเนินการ</th><th scope="col">เชื่อมกับ</th><th scope="col">ผู้รับผิดชอบ</th><th scope="col" class="num">ภายใน</th></tr></thead>
            <tbody>${rem.map((x, i) => {
              const tl = targetLabel(x.target), ow = D.owners.find((o) => o.id === x.owner);
              return `<tr><td class="num">${i + 1}</td><td>${esc(x.th || '—')}</td><td>${esc(tl.th)}</td><td>${esc(ow ? ow.th : '—')}</td><td class="num">${x.weeks ? esc(x.weeks) + ' สัปดาห์' : '—'}</td></tr>`;
            }).join('')}</tbody></table>${state.remediation.length > 3 ? `<p class="c-more">+${state.remediation.length - 3} รายการเพิ่มเติมในบันทึกการประเมิน</p>` : ''}`
            : `<p class="c-empty">ไม่มีรายการที่ต้องดำเนินการ</p>`}
        </section>

        ${r.programContext === 'pmu_b' ? `<section class="c-pmu" aria-labelledby="c-h-pmu">
          <h4 class="c-h" id="c-h-pmu">บริบท PMU-B (pmu_b เท่านั้น) <span>Call §6.3 readiness &amp; limitations summary</span></h4>
          <div class="c-pmu__row">
            <span class="c-flag c-flag--${pmuStatus}">${icon(STATUS_ICON[pmuStatus])}<span><b>คุณสมบัติ บพค. (ข้อ 4, 5.1)</b> · ${D.statuses[pmuStatus].th}</span></span>
            <span class="c-pmu__ref"><b>ผลประเมินความพร้อม (ข้อ 6.3):</b> ${esc(refStatus ? refStatus.th : '—')}${state.grant.ref_note ? ' — ' + esc(state.grant.ref_note) : ''}</span>
          </div>
          <p class="c-pmu__disc">ร่างข้อมูลสำหรับข้อเสนอโครงการ ส่วน 2.2 ไม่ใช่ผลประเมินตามประกาศข้อ 6.3</p>
        </section>` : ''}
      </div>

      <footer class="c-foot">
        <div class="c-foot__brand"><span class="c-wordmark c-wordmark--sm">IRIS</span><span>แบรนด์ PROVISIONAL</span></div>
        <div class="c-foot__disc">
          <p>การคัดกรองเบื้องต้นภายใน IRIS · ไม่ใช่การรับประกันผลลัพธ์ทางการเงิน · ข้อมูลตัวอย่าง (Sample data)</p>
          <p>schema v0.2.0 (aim default; เกณฑ์เขียวเข้ม ≥ 87.5%, เขียวอ่อน 75.0–87.4%, เหลือง 50.0–74.9%, แดง &lt; 50.0%) · ราคา Lab 2 / Stage 3 โดยประมาณ</p>
        </div>
        <dl class="c-foot__meta">
          <div><dt>ผู้ประเมิน</dt><dd>${esc(p.assessor_ref || '—')}</dd></div>
          <div><dt>ผู้ทบทวน</dt><dd>${esc(p.reviewer_ref || 'ยังไม่ทบทวน')}</dd></div>
          <div><dt>วิธี</dt><dd>${esc(method ? method.th : '—')}</dd></div>
          <div><dt>ผู้กรอก</dt><dd>${esc(filledBy ? filledBy.th : '—')}</dd></div>
        </dl>
      </footer>`;

    const ind = $('#grant-indicator');
    ind.className = 'grant-indicator' + (grantEnabled ? ' is-on' : '');
    ind.innerHTML = grantEnabled
      ? `${icon('i-info')}program_context: pmu_b`
      : `${icon('i-info')}program_context: aim (ค่าเริ่มต้น)`;
  }

  /* -------------------------------------------------------- A4 scaling */
  const A4_W = 794, A4_H = 1123;
  function fitCard() {
    const stage = $('#a4-stage'), scaler = $('#a4-scaler'), card = $('#a4');
    if (!stage || stage.offsetParent === null) return;
    const cs = getComputedStyle(stage);
    const avail = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const s = Math.min(1, avail / A4_W);
    card.style.transform = s < 1 ? `scale(${s})` : '';
    scaler.style.width = `${Math.floor(A4_W * s)}px`;
    scaler.style.height = `${Math.ceil(A4_H * s)}px`;
  }

  /* -------------------------------------------------------- update loop */
  function update() {
    const r = compute(state);
    updateAutoRows(r);
    renderSummary(r);
    renderCard(r);
    syncPresetButtons();
    fitCard();
  }

  /* ---------------------------------------------------------- routing */
  function route(focus) {
    const view = location.hash === '#card' ? 'card' : 'input';
    $$('[data-view-panel]').forEach((el) => { el.hidden = el.dataset.viewPanel !== view; });
    $$('.tab').forEach((a) => {
      if (a.dataset.view === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.body.dataset.view = view;
    fitCard();
    if (focus) {
      const h = view === 'card' ? $('#h-card') : $('#h-input');
      window.scrollTo(0, 0);
      if (h) h.focus({ preventScroll: true });
    }
  }

  /* ---------------------------------------------------------- events */
  function onChange(e) {
    const el = e.target;
    const kind = el.dataset.kind;
    if (kind === 'score') {
      state.scores[el.dataset.id] = el.value === 'na' ? null : parseInt(el.value, 10);
      updateDimCard(el.dataset.id);
    } else if (kind === 'dq') {
      state.dq[el.dataset.id] = el.value;
      const row = el.closest('.check-row'); if (row) row.dataset.status = el.value;
    } else if (kind === 'cap') {
      state.caps[el.dataset.id] = el.value;
      const row = el.closest('.check-row'); if (row) row.dataset.status = el.value;
    } else if (kind === 'evidence') {
      const list = state.evidence[el.dataset.id];
      const i = list.indexOf(el.value);
      if (el.checked && i < 0) list.push(el.value);
      if (!el.checked && i >= 0) list.splice(i, 1);
      updateDimCard(el.dataset.id);
    } else if (el.matches('select[data-profile], input[type="date"][data-profile]')) {
      state.profile[el.dataset.profile] = el.value;
    } else if (el.matches('select[data-grant]')) {
      state.grant[el.dataset.grant] = el.value;
    } else if (el.matches('select[data-rem]')) {
      const item = state.remediation.find((x) => String(x.uid) === el.dataset.uid);
      if (item) item[el.dataset.rem] = el.value;
    } else {
      return;
    }
    markModified();
    update();
  }

  function onInput(e) {
    const el = e.target;
    if (el.dataset.profile !== undefined && el.tagName !== 'SELECT') {
      state.profile[el.dataset.profile] = el.value;
    } else if (el.dataset.gap !== undefined) {
      state.gaps[el.dataset.gap] = el.value;
    } else if (el.dataset.grant !== undefined && el.tagName !== 'SELECT') {
      state.grant[el.dataset.grant] = el.value;
    } else if (el.dataset.rem !== undefined && el.tagName !== 'SELECT') {
      const item = state.remediation.find((x) => String(x.uid) === el.dataset.uid);
      if (!item) return;
      if (el.dataset.rem === 'weeks') {
        const n = parseInt(el.value, 10);
        item.weeks = Number.isFinite(n) ? Math.max(1, Math.min(26, n)) : null;
      } else {
        item[el.dataset.rem] = el.value;
      }
    } else {
      return;
    }
    markModified();
    update();
  }

  function onClick(e) {
    const presetBtn = e.target.closest('[data-preset]');
    if (presetBtn) {
      loadPreset(presetBtn.dataset.preset);
      renderInputs();
      update();
      return;
    }
    if (e.target.closest('#grant-switch')) {
      grantEnabled = !grantEnabled;
      renderGrant();
      renderChecklists();
      update();
      return;
    }
    const del = e.target.closest('[data-rem-del]');
    if (del) {
      const uid = del.dataset.remDel;
      const idx = state.remediation.findIndex((x) => String(x.uid) === uid);
      if (idx >= 0) state.remediation.splice(idx, 1);
      markModified();
      renderRemediation();
      update();
      const next = $$('#rem-list [data-rem-del]')[Math.min(idx, state.remediation.length - 1)];
      (next || $('#rem-add')).focus();
      return;
    }
    if (e.target.closest('#rem-add')) {
      const r = { uid: ++uidSeq, target: D.dimensions[0].id, th: '', owner: 'plant', weeks: 2 };
      state.remediation.push(r);
      markModified();
      renderRemediation();
      update();
      const inp = $(`#rem-th-${r.uid}`); if (inp) inp.focus();
      return;
    }
    if (e.target.closest('#rem-from-gaps')) {
      const r = compute(state);
      const targeted = state.remediation.map((x) => x.target);
      const { gaps } = splitHighlights(r);
      let added = 0;
      gaps.forEach((d) => {
        if (targeted.indexOf(d.id) >= 0) return;
        const note = (state.gaps[d.id] || '').trim();
        const next = d.score === null ? null : Math.min(4, Math.max(T.pilot_target, d.score + 1));
        state.remediation.push({
          uid: ++uidSeq, target: d.id, owner: 'plant_and_iris', weeks: 4,
          th: d.score === null ? `เก็บหลักฐานและประเมินมิติ${d.short_th}` : (note ? `แก้ไข: ${note.replace(/^ตัวอย่าง:\s*/, '')}` : `ยกระดับมิติ${d.short_th}ให้ถึงระดับ ${next}`)
        });
        added++;
      });
      r.dqUnknown.forEach((q) => {
        if (targeted.indexOf(q.id) >= 0) return;
        state.remediation.push({ uid: ++uidSeq, target: q.id, owner: 'plant_and_iris', weeks: 2, th: `ยืนยันสถานะ: ${q.th}` });
        added++;
      });
      if (added) markModified();
      renderRemediation();
      update();
      return;
    }
    if (e.target.closest('#print-btn')) {
      window.print();
    }
  }

  /* ------------------------------------------------------------ init */
  function init() {
    fillSelect($('#f-candidate_solution'), D.solutions, (s) => (s.code === '—' ? s.name : `${s.code} ${s.name}`));
    fillSelect($('#f-intake_method'), D.intakeMethods, (m) => `${m.th} · ${m.en}`);
    fillSelect($('#f-filled_by'), D.filledByOptions, (f) => `${f.th} · ${f.en}`);
    fillSelect($('#f-ref_status'), D.readinessRefStatuses, (s) => s.th);

    loadPreset('dark_green');
    renderPresetButtons();
    renderInputs();
    update();
    route(false);

    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    document.addEventListener('click', onClick);
    window.addEventListener('hashchange', () => route(true));
    let raf = 0;
    window.addEventListener('resize', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fitCard); });
    window.addEventListener('afterprint', fitCard);

    // Expose deterministic engine for QA / review scripts (read-only)
    window.AIM_APP = { schemaVersion: D.schemaVersion, programContext, compute: () => compute(state), state: () => JSON.parse(JSON.stringify(state)), grantEnabled: () => grantEnabled };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
