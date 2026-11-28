"use strict";

const STATE = {
  longTerm: null,
  winter: null,
  act1Step: 1,
  act2Step: 1,
  act2Mode: "jalons",
  act3Step: 1,
  sim2DailyStats: null,
  deckOpen: false,
  deckIndex: 0,
  deckSlides: [],
};

const fmtNum = (val, digits = 1) =>
  val === null || val === undefined || Number.isNaN(val)
    ? "N/D"
    : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: digits }).format(val);

const fmtSigned = (val, unit = "", digits = 2) => {
  if (val === null || val === undefined || Number.isNaN(val)) return "N/D";
  const sign = val > 0 ? "+" : "−";
  return `${sign}${fmtNum(Math.abs(val), digits)}${unit}`;
};

async function fetchJson(url) {
  const resp = await fetch(url, { cache: "no-store" });
  if (!resp.ok) throw new Error(`HTTP ${resp.status} (${url})`);
  return resp.json();
}

function showError(msg) {
  const el = document.getElementById("load-error");
  el.textContent = msg;
  el.hidden = false;
}

/* ==================== CALCULS DIRECTS DEPUIS HOVMÖLLER SIM2 ==================== */

function computeSim2Continuity(hov) {
  const startIdx = hov.marker_commercial_start_idx; // 12-19
  const endIdx = hov.marker_commercial_end_idx;     // 03-31 (inclusive -> 103 jours)
  const days = hov.days.slice(startIdx, endIdx + 1);
  const noelStart = days.indexOf("12-20");
  const noelEnd = days.indexOf("01-04");
  const fevStart = days.indexOf("02-07");
  const fevEnd = days.indexOf("02-28");

  const maxStreak = (arr, threshold) => {
    let best = 0;
    let cur = 0;
    for (const v of arr) {
      if (v !== null && v >= threshold) {
        cur += 1;
        if (cur > best) best = cur;
      } else {
        cur = 0;
      }
    }
    return best;
  };

  const rows = hov.hydro_years.map((hy, idx) => {
    const slice = hov.values[idx].slice(startIdx, endIdx + 1);
    const d1 = slice.filter((v) => v !== null && v >= 1).length;
    const d5 = slice.filter((v) => v !== null && v >= 5).length;
    const noelSlice = slice.slice(noelStart, noelEnd + 1);
    const fevSlice = slice.slice(fevStart, fevEnd + 1);
    const noelPct = (100 * noelSlice.filter((v) => v !== null && v >= 1).length) / noelSlice.length;
    const fevPct = (100 * fevSlice.filter((v) => v !== null && v >= 1).length) / fevSlice.length;
    return {
      hydroYear: hy,
      season: hov.years[idx],
      slice,
      daysGe1: d1,
      daysGe5: d5,
      streakGe1: maxStreak(slice, 1),
      streakGe5: maxStreak(slice, 5),
      noelPct,
      fevPct,
    };
  });

  const avgOf = (list, fn) => list.reduce((acc, x) => acc + fn(x), 0) / Math.max(1, list.length);
  const decades = [1960, 1970, 1980, 1990, 2000, 2010, 2020].map((dec) => {
    const sub = rows.filter((r) => Math.floor(r.hydroYear / 10) * 10 === dec);
    return {
      label: dec === 2020 ? "2020–26" : `${dec}s`,
      n: sub.length,
      streakGe1: avgOf(sub, (r) => r.streakGe1),
      streakGe5: avgOf(sub, (r) => r.streakGe5),
      noelPct: avgOf(sub, (r) => r.noelPct),
      fevPct: avgOf(sub, (r) => r.fevPct),
    };
  });

  return { days, noelStart, noelEnd, fevStart, fevEnd, rows, decades };
}

/* ==================== ACTE I : DOUBLE PANNEAU 0 °C & NEIGE (1959–2026) ==================== */

function renderAct1(targetContainer = document.getElementById("viz-act-1"), step = STATE.act1Step, readoutEl = document.getElementById("readout-1")) {
  const container = targetContainer;
  const ann = STATE.longTerm.annual.filter((r) => r.hydro_year >= 1959);

  // Layout strict en 2 panneaux séparés (zéro chevauchement possible)
  const W = 760;
  const H = 436;
  const padL = 56;
  const padR = 16;
  const bw = (W - padL - padR) / ann.length;

  // Panneau 1 (Haut) : Température moyenne hivernale (+2,5 °C à -4,8 °C)
  // y=34 (+2.5 °C) .. y=84 (0 °C) .. y=180 (-4.8 °C) -> 20 px par °C
  const tTop = 34;
  const tZeroY = 84;
  const tBot = 180;
  const pxPerDeg = 20;

  // Séparateur généreux entre y=188 et y=236
  const sepY = 200;

  // Panneau 2 (Bas) : Jours enneigés SIM2 (0 à 100 j, barres montantes vers le haut)
  const sTop = 240;
  const sBot = 398;
  const sH = sBot - sTop; // 158 px

  const isHighlighted = (yr) => {
    if (step === 1) return yr >= 1961 && yr <= 1990;
    if (step === 2) return true;
    return yr >= 2017 && yr <= 2026;
  };

  // Bandes de focus propres sur les deux panneaux
  let focusBand = "";
  let badgeSvg = "";
  if (step === 1) {
    const x0 = padL + (1961 - 1959) * bw;
    const x1 = padL + (1991 - 1959) * bw;
    focusBand = `
      <rect x="${x0.toFixed(1)}" y="${tTop}" width="${(x1 - x0).toFixed(1)}" height="${(tBot - tTop).toFixed(1)}" fill="#edf5fc" rx="4"/>
      <rect x="${x0.toFixed(1)}" y="${sTop}" width="${(x1 - x0).toFixed(1)}" height="${sH.toFixed(1)}" fill="#edf5fc" rx="4"/>`;
    badgeSvg = `
      <rect x="${(x0 + 6).toFixed(1)}" y="${tTop + 5}" width="252" height="20" fill="#ffffff" stroke="#b4c7dc" rx="4"/>
      <text x="${(x0 + 14).toFixed(1)}" y="${tTop + 18.5}" font-size="10.5" font-weight="700" fill="#16487a">Normale 1961–1990 : −1,50 °C · 40,5 j ≥ 1 cm</text>`;
  } else if (step === 2) {
    const x0 = padL;
    const x1 = W - padR;
    const yStart = tZeroY + 1.75 * pxPerDeg;
    const yEnd = tZeroY - 0.35 * pxPerDeg;
    badgeSvg = `
      <line x1="${x0}" y1="${yStart.toFixed(1)}" x2="${x1}" y2="${yEnd.toFixed(1)}" stroke="#081b33" stroke-width="1.8" stroke-dasharray="6,4" opacity="0.78"/>
      <rect x="${(W - padR - 252).toFixed(1)}" y="${tTop + 5}" width="248" height="20" fill="#ffffff" stroke="#b4c7dc" rx="4"/>
      <text x="${(W - padR - 12).toFixed(1)}" y="${tTop + 18.5}" font-size="10.5" font-weight="700" text-anchor="end" fill="#081b33">Tendance : +0,32 °C / décennie (p = 0,0001)</text>`;
  } else if (step === 3) {
    const x0 = padL + (2017 - 1959) * bw;
    const x1 = W - padR;
    focusBand = `
      <rect x="${x0.toFixed(1)}" y="${tTop}" width="${(x1 - x0).toFixed(1)}" height="${(tBot - tTop).toFixed(1)}" fill="#f9efe9" rx="4"/>
      <rect x="${x0.toFixed(1)}" y="${sTop}" width="${(x1 - x0).toFixed(1)}" height="${sH.toFixed(1)}" fill="#f9efe9" rx="4"/>`;
    badgeSvg = `
      <rect x="${(W - padR - 256).toFixed(1)}" y="${tBot - 25}" width="252" height="20" fill="#ffffff" stroke="#dfc1b0" rx="4"/>
      <text x="${(W - padR - 12).toFixed(1)}" y="${tBot - 11.5}" font-size="10.5" font-weight="700" text-anchor="end" fill="#9c4b27">2017–2026 : +0,69 °C (8 hivers / 10 &gt; 0 °C)</text>`;
  }

  let bars = "";
  ann.forEach((r, i) => {
    const yr = r.hydro_year;
    const tm = r.station_tm_comm_mean_c ?? 0;
    const d1 = r.sim2_comm_days_ge1 ?? 0;
    const d5 = r.sim2_comm_days_ge5 ?? 0;
    const fp = r.station_frost_precip_ratio_pct;
    const x = padL + i * bw;
    const w = Math.max(2.4, bw - 2);
    const active = isHighlighted(yr);
    const op = active ? 1 : 0.22;

    const isWarm = tm > 0;
    const hT = Math.max(2.5, Math.min(isWarm ? tZeroY - tTop - 2 : tBot - tZeroY - 2, Math.abs(tm) * pxPerDeg));
    const yT = isWarm ? tZeroY - hT : tZeroY;
    const colT = isWarm
      ? (tm > 1.0 ? "#9c4b27" : "#c67d58")
      : (tm < -2.0 ? "#0f3057" : "#2b7cc3");

    const h1 = (Math.min(100, d1) / 100) * sH;
    const h5 = (Math.min(100, d5) / 100) * sH;
    const y1 = sBot - h1;
    const y5 = sBot - h5;

    bars += `
      <g class="act1-bar svg-dim" style="opacity:${op};cursor:pointer"
         data-x="${(x + w / 2).toFixed(1)}" data-season="${r.season}" data-tm="${tm}" data-d1="${d1}" data-d5="${d5}" data-fp="${fp ?? ""}">
        <rect x="${x.toFixed(1)}" y="${tTop}" width="${bw.toFixed(1)}" height="${(sBot - tTop).toFixed(1)}" fill="transparent"/>
        <rect x="${x.toFixed(1)}" y="${yT.toFixed(1)}" width="${w.toFixed(1)}" height="${hT.toFixed(1)}" fill="${colT}" rx="1"/>
        <rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${w.toFixed(1)}" height="${h1.toFixed(1)}" fill="#8ec1e6" rx="1"/>
        <rect x="${x.toFixed(1)}" y="${y5.toFixed(1)}" width="${w.toFixed(1)}" height="${h5.toFixed(1)}" fill="#16487a" rx="1"/>
      </g>`;
  });

  const ticks = [1960, 1970, 1980, 1990, 2000, 2010, 2020, 2026].map((yr) => {
    const x = padL + (yr - 1959) * bw + bw / 2;
    return `
      <line x1="${x.toFixed(1)}" y1="${sBot}" x2="${x.toFixed(1)}" y2="${sBot + 5}" stroke="#8da6c2"/>
      <text x="${x.toFixed(1)}" y="${sBot + 20}" font-size="11" font-family="ui-monospace, monospace" text-anchor="middle" fill="#465e78">${yr}</text>`;
  }).join("");

  const yNorm40 = sBot - (40.5 / 100) * sH;

  container.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Double frise température hivernale et jours enneigés 1959-2026">
      ${focusBand}

      <!-- Panneau 1 : Titre & grille Température -->
      <text x="${padL}" y="20" font-size="11" font-weight="700" letter-spacing="0.03em" fill="#0f3057">1. TEMPÉRATURE MOYENNE HIVERNALE · STATION MONT AIGOUAL (1 567 m)</text>
      <line x1="${padL}" y1="${tZeroY - 40}" x2="${W - padR}" y2="${tZeroY - 40}" stroke="#e5edf5"/>
      <line x1="${padL}" y1="${tZeroY + 40}" x2="${W - padR}" y2="${tZeroY + 40}" stroke="#e5edf5"/>
      <line x1="${padL}" y1="${tZeroY + 80}" x2="${W - padR}" y2="${tZeroY + 80}" stroke="#e5edf5"/>
      <line x1="${padL}" y1="${tZeroY}" x2="${W - padR}" y2="${tZeroY}" stroke="#0b1f3a" stroke-width="1.4" stroke-dasharray="4,3"/>

      <text x="${padL - 8}" y="${tZeroY - 36}" font-size="10.5" font-family="ui-monospace, monospace" text-anchor="end" fill="#9c4b27">+2 °C</text>
      <text x="${padL - 8}" y="${tZeroY + 4}" font-size="11" font-weight="700" font-family="ui-monospace, monospace" text-anchor="end" fill="#0b1f3a">0 °C</text>
      <text x="${padL - 8}" y="${tZeroY + 44}" font-size="10.5" font-family="ui-monospace, monospace" text-anchor="end" fill="#16487a">−2 °C</text>
      <text x="${padL - 8}" y="${tZeroY + 84}" font-size="10.5" font-family="ui-monospace, monospace" text-anchor="end" fill="#0f3057">−4 °C</text>

      <!-- Séparateur net entre les deux panneaux -->
      <line x1="${padL}" y1="${sepY}" x2="${W - padR}" y2="${sepY}" stroke="#d5e0ec" stroke-width="1"/>

      <!-- Panneau 2 : Titre & grille Jours enneigés (barres montantes) -->
      <text x="${padL}" y="${sTop - 14}" font-size="11" font-weight="700" letter-spacing="0.03em" fill="#0f3057">2. JOURS ENNEIGÉS SUR LA SAISON (19 DÉC. – 31 MARS) · SIM2 MAILLE 8 km</text>
      <line x1="${padL}" y1="${sTop}" x2="${W - padR}" y2="${sTop}" stroke="#e5edf5"/>
      <line x1="${padL}" y1="${(sTop + sH / 2).toFixed(1)}" x2="${W - padR}" y2="${(sTop + sH / 2).toFixed(1)}" stroke="#e5edf5"/>
      <line x1="${padL}" y1="${yNorm40.toFixed(1)}" x2="${W - padR}" y2="${yNorm40.toFixed(1)}" stroke="#5a8ab5" stroke-width="1" stroke-dasharray="3,3" opacity="0.7"/>
      <text x="${W - padR - 4}" y="${(yNorm40 - 4).toFixed(1)}" font-size="9.5" font-family="ui-monospace, monospace" text-anchor="end" fill="#5a8ab5">Norm. 61–90 : 40,5 j</text>
      <line x1="${padL}" y1="${sBot}" x2="${W - padR}" y2="${sBot}" stroke="#8da6c2" stroke-width="1.2"/>

      <text x="${padL - 8}" y="${sTop + 4}" font-size="10.5" font-family="ui-monospace, monospace" text-anchor="end" fill="#16487a">100 j</text>
      <text x="${padL - 8}" y="${(sTop + sH / 2 + 4).toFixed(1)}" font-size="10.5" font-family="ui-monospace, monospace" text-anchor="end" fill="#16487a">50 j</text>
      <text x="${padL - 8}" y="${sBot + 4}" font-size="10.5" font-family="ui-monospace, monospace" text-anchor="end" fill="#5a718c">0 j</text>

      <!-- Guide vertical de survol -->
      <line class="act1-guide" x1="0" y1="${tTop}" x2="0" y2="${sBot}" stroke="#081b33" stroke-width="1" stroke-dasharray="2,2" opacity="0"/>

      ${bars}
      ${badgeSvg}
      ${ticks}
    </svg>`;

  const readout = readoutEl;
  const guide = container.querySelector(".act1-guide");
  container.querySelectorAll(".act1-bar").forEach((el) => {
    el.addEventListener("mouseenter", () => {
      if (guide) {
        guide.setAttribute("x1", el.dataset.x);
        guide.setAttribute("x2", el.dataset.x);
        guide.setAttribute("opacity", "0.55");
      }
      if (!readout) return;
      const tm = Number(el.dataset.tm);
      const fp = el.dataset.fp ? ` · ${fmtNum(Number(el.dataset.fp), 0)} % pluie/gel` : "";
      readout.textContent = `${el.dataset.season} · TM ${fmtSigned(tm, " °C", 2)} · ${el.dataset.d1} j ≥ 1 cm (${el.dataset.d5} j ≥ 5 cm)${fp}`;
    });
  });
  container.querySelector("svg")?.addEventListener("mouseleave", () => {
    if (guide) guide.setAttribute("opacity", "0");
  });
}

/* ==================== ACTE II : CODE-BARRES & CONTINUITÉ ==================== */

function renderAct2(targetContainer = document.getElementById("viz-act-2"), step = STATE.act2Step, mode = STATE.act2Mode, titleEl = document.getElementById("title-2")) {
  const container = targetContainer;
  const stats = STATE.sim2DailyStats;

  const W = 740;
  const H = 370;

  if (step === 3 && mode === "jalons") {
    // Vue continuité décennale + fiabilité vacances (ultra claire)
    titleEl.textContent = "Durée moyenne du plus long épisode continu (≥ 1 cm) & fiabilité des vacances par décennie";
    const padL = 56;
    const padR = 24;
    const topY = 44;
    const chartH = 195;
    const decs = stats.decades;
    const colW = (W - padL - padR) / decs.length;

    let barsSvg = "";
    decs.forEach((d, i) => {
      const xCenter = padL + i * colW + colW / 2;
      const bw = 34;
      const h1 = (d.streakGe1 / 30) * chartH;
      const h5 = (d.streakGe5 / 30) * chartH;
      const is2020 = d.label.startsWith("2020");
      const fill1 = is2020 ? "#c67d58" : "#8ec1e6";
      const fill5 = is2020 ? "#9c4b27" : "#16487a";

      barsSvg += `
        <g>
          <rect x="${(xCenter - bw / 2).toFixed(1)}" y="${(topY + chartH - h1).toFixed(1)}" width="${bw}" height="${h1.toFixed(1)}" fill="${fill1}" rx="3"/>
          <rect x="${(xCenter - bw / 2).toFixed(1)}" y="${(topY + chartH - h5).toFixed(1)}" width="${bw}" height="${h5.toFixed(1)}" fill="${fill5}" rx="3"/>
          <text x="${xCenter.toFixed(1)}" y="${(topY + chartH - h1 - 7).toFixed(1)}" font-size="11.5" font-weight="700" font-family="ui-monospace, monospace" text-anchor="middle" fill="${is2020 ? "#9c4b27" : "#0b1f3a"}">${fmtNum(d.streakGe1, 1)} j</text>
          <text x="${xCenter.toFixed(1)}" y="${(topY + chartH + 18).toFixed(1)}" font-size="11" font-family="ui-monospace, monospace" font-weight="${is2020 ? "700" : "500"}" text-anchor="middle" fill="${is2020 ? "#9c4b27" : "#243b55"}">${d.label}</text>
          <!-- Mini indicateurs vacances en bas -->
          <text x="${xCenter.toFixed(1)}" y="${(topY + chartH + 46).toFixed(1)}" font-size="10" font-family="ui-monospace, monospace" text-anchor="middle" fill="#16487a">${fmtNum(d.noelPct, 0)} %</text>
          <text x="${xCenter.toFixed(1)}" y="${(topY + chartH + 64).toFixed(1)}" font-size="10" font-family="ui-monospace, monospace" text-anchor="middle" fill="${is2020 ? "#9c4b27" : "#1d639e"}">${fmtNum(d.fevPct, 0)} %</text>
        </g>`;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Durée moyenne de la plus longue séquence continue enneigée par décennie">
        <line x1="${padL}" y1="${topY + chartH}" x2="${W - padR}" y2="${topY + chartH}" stroke="#b4c7dc" stroke-width="1.2"/>
        <line x1="${padL}" y1="${topY + chartH - (20 / 30) * chartH}" x2="${W - padR}" y2="${topY + chartH - (20 / 30) * chartH}" stroke="#e5edf5" stroke-dasharray="3,3"/>
        <line x1="${padL}" y1="${topY + chartH - (10 / 30) * chartH}" x2="${W - padR}" y2="${topY + chartH - (10 / 30) * chartH}" stroke="#e5edf5" stroke-dasharray="3,3"/>

        <text x="${padL - 8}" y="${topY + chartH - (20 / 30) * chartH + 4}" font-size="10" font-family="ui-monospace, monospace" text-anchor="end" fill="#5a718c">20 j</text>
        <text x="${padL - 8}" y="${topY + chartH - (10 / 30) * chartH + 4}" font-size="10" font-family="ui-monospace, monospace" text-anchor="end" fill="#5a718c">10 j</text>
        <text x="${padL - 8}" y="${topY + chartH + 4}" font-size="10" font-family="ui-monospace, monospace" text-anchor="end" fill="#5a718c">0 j</text>

        <text x="${padL}" y="22" font-size="10.5" font-weight="600" fill="#5a718c">PLUS LONGUE SÉQUENCE CONSÉCUTIVE ENNEIGÉE (19 DÉC. – 31 MARS · BLEU CLAIR ≥ 1 cm, FONCÉ ≥ 5 cm)</text>

        <line x1="${padL}" y1="${topY + chartH + 30}" x2="${W - padR}" y2="${topY + chartH + 30}" stroke="#e5edf5"/>
        <text x="${padL - 6}" y="${topY + chartH + 46}" font-size="10" font-weight="600" text-anchor="end" fill="#5a718c">Noël</text>
        <text x="${padL - 6}" y="${topY + chartH + 64}" font-size="10" font-weight="600" text-anchor="end" fill="#5a718c">Février</text>
        <text x="${padL}" y="${H - 12}" font-size="10" fill="#5a718c">Part moyenne de jours enneigés (≥ 1 cm) durant les vacances scolaires (Noël : 20 déc.–4 janv. · Février : 7–28 fév.)</text>

        ${barsSvg}
      </svg>`;
    return;
  }

  // Vue Code-barres quotidien (103 jours)
  let selectedRows = [];
  if (mode === "jalons") {
    titleEl.textContent = step === 2
      ? "Code-barres quotidien (103 jours) · Focus Vacances de Noël et de Février"
      : "Code-barres quotidien (19 déc. → 31 mars) · 5 hivers jalons";
    const targets = [
      { hy: 1971, tag: "Réf. historique" },
      { hy: 1981, tag: "Médiane 61–90" },
      { hy: 1995, tag: "Médiane 91–20" },
      { hy: 2024, tag: "Hiver +1,96 °C" },
      { hy: 2026, tag: "Dernier hiver" },
    ];
    selectedRows = targets
      .map((t) => {
        const found = stats.rows.find((r) => r.hydroYear === t.hy);
        return found ? { ...found, tag: t.tag } : null;
      })
      .filter(Boolean);
  } else if (mode === "2020s") {
    titleEl.textContent = "Code-barres quotidien (103 jours) · Tous les hivers 2020–2026";
    selectedRows = stats.rows.filter((r) => r.hydroYear >= 2020).map((r) => ({ ...r, tag: `Séquence max ${r.streakGe1} j` }));
  } else if (mode === "1970s") {
    titleEl.textContent = "Code-barres quotidien (103 jours) · Décennie 1970–1979";
    selectedRows = stats.rows.filter((r) => r.hydroYear >= 1970 && r.hydroYear <= 1979).map((r) => ({ ...r, tag: `Max ${r.streakGe1} j` }));
  } else {
    titleEl.textContent = "Code-barres quotidien (103 jours) · Décennie 1980–1989";
    selectedRows = stats.rows.filter((r) => r.hydroYear >= 1980 && r.hydroYear <= 1989).map((r) => ({ ...r, tag: `Max ${r.streakGe1} j` }));
  }

  const padL = 178;
  const padR = 16;
  const topY = 44;
  const usableH = H - topY - 40;
  const rowH = Math.min(54, usableH / selectedRows.length);
  const barH = Math.max(14, rowH - 14);
  const cellW = (W - padL - padR) / 103;

  const xNoel = padL + stats.noelStart * cellW;
  const wNoel = (stats.noelEnd - stats.noelStart + 1) * cellW;
  const xFev = padL + stats.fevStart * cellW;
  const wFev = (stats.fevEnd - stats.fevStart + 1) * cellW;

  const showVacances = step === 2 || mode !== "jalons";

  let rowsSvg = "";
  selectedRows.forEach((row, rIdx) => {
    const y = topY + rIdx * rowH;
    const small = selectedRows.length > 6;
    rowsSvg += `
      <text x="0" y="${(y + barH * 0.52).toFixed(1)}" font-size="${small ? 10.5 : 12}" font-weight="600" fill="#0b1f3a">${row.season}</text>
      <text x="0" y="${(y + barH * 0.52 + (small ? 11 : 14)).toFixed(1)}" font-size="${small ? 9 : 10}" font-family="ui-monospace, monospace" fill="#5a718c">${row.daysGe1} j · ${row.tag}</text>`;

    for (let i = 0; i < row.slice.length; i++) {
      const v = row.slice[i];
      const x = padL + i * cellW;
      let fill = "#edf5fc";
      if (v !== null && v >= 5) fill = "#16487a";
      else if (v !== null && v >= 1) fill = "#8ec1e6";

      const inHol = (i >= stats.noelStart && i <= stats.noelEnd) || (i >= stats.fevStart && i <= stats.fevEnd);
      const cellOp = step === 2 && !inHol ? 0.32 : 1;
      rowsSvg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1.8, cellW - 0.8).toFixed(1)}" height="${barH.toFixed(1)}" fill="${fill}" opacity="${cellOp}" rx="1"/>`;
    }
  });

  const holOverlay = showVacances
    ? `
      <rect x="${xNoel.toFixed(1)}" y="${topY - 8}" width="${wNoel.toFixed(1)}" height="${(rowH * selectedRows.length + 6).toFixed(1)}" fill="none" stroke="#1d639e" stroke-width="1.5" stroke-dasharray="4,3" rx="3"/>
      <text x="${(xNoel + wNoel / 2).toFixed(1)}" y="${topY - 14}" font-size="10.5" font-weight="700" text-anchor="middle" fill="#16487a">Noël (40 % → 16 %)</text>
      <rect x="${xFev.toFixed(1)}" y="${topY - 8}" width="${wFev.toFixed(1)}" height="${(rowH * selectedRows.length + 6).toFixed(1)}" fill="none" stroke="#1d639e" stroke-width="1.5" stroke-dasharray="4,3" rx="3"/>
      <text x="${(xFev + wFev / 2).toFixed(1)}" y="${topY - 14}" font-size="10.5" font-weight="700" text-anchor="middle" fill="#16487a">Février (44 % → 12 %)</text>`
    : "";

  const idxJan1 = stats.days.indexOf("01-01");
  const idxFeb1 = stats.days.indexOf("02-01");
  const idxMar1 = stats.days.indexOf("03-01");

  container.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Code-barres quotidien de présence de neige sur 103 jours">
      ${rowsSvg}
      ${holOverlay}
      <text x="${padL}" y="${H - 12}" font-size="10" font-family="ui-monospace, monospace" fill="#5a718c">19 déc.</text>
      <text x="${(padL + idxJan1 * cellW).toFixed(1)}" y="${H - 12}" font-size="10" font-family="ui-monospace, monospace" fill="#5a718c">1er janv.</text>
      <text x="${(padL + idxFeb1 * cellW).toFixed(1)}" y="${H - 12}" font-size="10" font-family="ui-monospace, monospace" fill="#5a718c">1er fév.</text>
      <text x="${(padL + idxMar1 * cellW).toFixed(1)}" y="${H - 12}" font-size="10" font-family="ui-monospace, monospace" fill="#5a718c">1er mars</text>
      <text x="${W - padR}" y="${H - 12}" font-size="10" font-family="ui-monospace, monospace" text-anchor="end" fill="#5a718c">31 mars</text>
    </svg>`;
}

/* ==================== ACTE III : COUPE 1 200 / 1 500 m + PROFIL 2025–2026 ==================== */

function renderAct3(targetContainer = document.getElementById("viz-act-3"), step = STATE.act3Step, readoutEl = document.getElementById("readout-3")) {
  const container = targetContainer;
  const daily = STATE.winter.daily.filter((d) => d.date >= "2025-11-25" && d.date <= "2026-03-31");

  const W = 740;
  const H = 370;

  // Haut : Coupe topographique (y: 12..145) | Bas : Profil quotidien (y: 175..344)
  const cX0 = 48;
  const cW = W - cX0 - 16;
  const cY0 = 182;
  const cH = 154;
  const maxCm = 55;
  const xOf = (i) => cX0 + (i / (daily.length - 1)) * cW;
  const yOf = (cm) => cY0 + cH - (Math.min(maxCm, cm ?? 0) / maxCm) * cH;

  let area15 = `M ${xOf(0).toFixed(1)} ${yOf(0).toFixed(1)} `;
  let line15 = "";
  let area12 = `M ${xOf(0).toFixed(1)} ${yOf(0).toFixed(1)} `;
  let line12 = "";

  daily.forEach((d, i) => {
    const x = xOf(i).toFixed(1);
    const y15 = yOf(d.nivo_1500_cm).toFixed(1);
    const y12 = yOf(d.nivo_1200_cm).toFixed(1);
    area15 += `L ${x} ${y15} `;
    area12 += `L ${x} ${y12} `;
    line15 += `${i === 0 ? "M" : "L"} ${x} ${y15} `;
    line12 += `${i === 0 ? "M" : "L"} ${x} ${y12} `;
  });
  area15 += `L ${xOf(daily.length - 1).toFixed(1)} ${yOf(0).toFixed(1)} Z`;
  area12 += `L ${xOf(daily.length - 1).toFixed(1)} ${yOf(0).toFixed(1)} Z`;

  const idxOfDate = (iso) => daily.findIndex((d) => d.date === iso);
  const y20 = yOf(20);

  // Zones d'attention selon l'étape
  let stepOverlay = "";
  if (step === 1) {
    const iNoel = idxOfDate("2025-12-23");
    const iPic = idxOfDate("2026-02-05");
    stepOverlay = `
      <circle cx="${xOf(iNoel).toFixed(1)}" cy="${yOf(38).toFixed(1)}" r="4.5" fill="#081b33"/>
      <text x="${xOf(iNoel).toFixed(1)}" y="${(yOf(38) - 10).toFixed(1)}" font-size="10.5" font-weight="600" text-anchor="middle" fill="#081b33">23 déc. : +38 cm</text>
      <circle cx="${xOf(iPic).toFixed(1)}" cy="${yOf(49).toFixed(1)}" r="4.5" fill="#081b33"/>
      <text x="${xOf(iPic).toFixed(1)}" y="${(yOf(49) - 10).toFixed(1)}" font-size="10.5" font-weight="600" text-anchor="middle" fill="#081b33">5 fév. : pic 49 cm (1 500 m)</text>`;
  } else if (step === 2) {
    const iA = idxOfDate("2026-02-05");
    const iB = idxOfDate("2026-02-18");
    stepOverlay = `
      <rect x="${xOf(iA).toFixed(1)}" y="${cY0}" width="${(xOf(iB) - xOf(iA)).toFixed(1)}" height="${cH}" fill="#16487a" opacity="0.09"/>
      <text x="${((xOf(iA) + xOf(iB)) / 2).toFixed(1)}" y="${cY0 + 14}" font-size="10.5" font-weight="700" text-anchor="middle" fill="#0f3057">5–18 fév. : 22–49 cm en haut · 0 cm en bas</text>`;
  } else if (step === 3) {
    const iMelt1 = idxOfDate("2025-12-07");
    const iMelt2 = idxOfDate("2026-01-15");
    const iMelt3 = idxOfDate("2026-02-24");
    const iMar = idxOfDate("2026-03-01");
    stepOverlay = `
      <rect x="${xOf(iMar).toFixed(1)}" y="${cY0}" width="${(W - 16 - xOf(iMar)).toFixed(1)}" height="${cH}" fill="#a65c37" opacity="0.08"/>
      <text x="${((xOf(iMar) + W - 16) / 2).toFixed(1)}" y="${cY0 + 20}" font-size="10.5" font-weight="600" text-anchor="middle" fill="#a65c37">Mars : 0 cm</text>
      <circle cx="${xOf(iMelt1).toFixed(1)}" cy="${yOf(0).toFixed(1)}" r="4" fill="#a65c37"/>
      <circle cx="${xOf(iMelt2).toFixed(1)}" cy="${yOf(0).toFixed(1)}" r="4" fill="#a65c37"/>
      <line x1="${xOf(iMelt3).toFixed(1)}" y1="${cY0 + 18}" x2="${xOf(iMelt3).toFixed(1)}" y2="${cY0 + cH}" stroke="#a65c37" stroke-width="1.3" stroke-dasharray="3,2"/>
      <text x="${(xOf(iMelt3) - 4).toFixed(1)}" y="${cY0 + 14}" font-size="10" font-weight="600" text-anchor="end" fill="#a65c37">24 fév. : +12,4 °C</text>`;
  }

  // Points satellites FSCOG pistes (mappés sur l'axe 0..55 cm pour lisibilité : 100 % -> 50 cm)
  const satDots = daily
    .map((d, i) => {
      if (d.sat_pistes_fscog_pct === null || d.sat_pistes_fscog_pct === undefined) return "";
      const x = xOf(i).toFixed(1);
      const y = yOf((d.sat_pistes_fscog_pct / 100) * 50).toFixed(1);
      const showLbl = step === 3 && (d.date === "2025-12-29" || d.date === "2026-03-19" || d.date === "2026-03-29");
      const lbl = showLbl
        ? `<text x="${x}" y="${(Number(y) - 8).toFixed(1)}" font-size="9.5" font-family="ui-monospace, monospace" font-weight="600" text-anchor="middle" fill="#081b33">Sat ${fmtNum(d.sat_pistes_fscog_pct, 0)}%</text>`
        : "";
      return `<circle cx="${x}" cy="${y}" r="3.8" fill="#081b33" stroke="#ffffff" stroke-width="1.3"/>${lbl}`;
    })
    .join("");

  // Zones invisibles de survol
  const hoverStrips = daily
    .map((d, i) => {
      const x = xOf(i) - cW / daily.length / 2;
      const w = cW / daily.length + 0.5;
      return `<rect class="act3-hit" x="${x.toFixed(1)}" y="${cY0}" width="${w.toFixed(1)}" height="${cH}" fill="transparent"
        data-date="${d.date}" data-n15="${d.nivo_1500_cm}" data-n12="${d.nivo_1200_cm}" data-tx="${d.tx}" data-rr="${d.rr}"/>`;
    })
    .join("");

  const xTicks = [
    ["2025-12-01", "1er déc."],
    ["2025-12-19", "19 déc."],
    ["2026-01-15", "15 janv."],
    ["2026-02-05", "5 fév."],
    ["2026-03-01", "1er mars"],
    ["2026-03-31", "31 mars"],
  ].map(([iso, lbl]) => {
    const idx = idxOfDate(iso);
    if (idx < 0) return "";
    const x = xOf(idx).toFixed(1);
    return `<text x="${x}" y="${H - 8}" font-size="10" font-family="ui-monospace, monospace" text-anchor="middle" fill="#5a718c">${lbl}</text>`;
  }).join("");

  // Coupe topographique stylisée en haut (x: 48..724, y: 12..148)
  const isoLineOp = step === 2 ? 1 : 0.45;
  const coupeSvg = `
    <g>
      <!-- Profil montagne simplifié 1 200 m -> 1 567 m -->
      <polygon points="48,140 245,112 435,64 585,26 724,140" fill="#edf5fc" stroke="#b4c7dc" stroke-width="1.2"/>
      <!-- Zone crêtes enneigées (> 1 400 m) -->
      <polygon points="396,74 435,64 585,26 644,74" fill="#16487a" opacity="${step === 2 ? 0.28 : 0.18}"/>
      <!-- Ligne isotherme 0 °C -->
      <line x1="48" y1="74" x2="724" y2="74" stroke="#a65c37" stroke-width="1.3" stroke-dasharray="5,4" opacity="${isoLineOp}"/>
      <text x="56" y="68" font-size="10" font-weight="600" fill="#a65c37" opacity="${isoLineOp}">Limite pluie-neige moyenne (isotherme 0 °C ≈ 1 400–1 500 m)</text>

      <!-- Repère 1 200 m -->
      <circle cx="145" cy="126" r="4.5" fill="#7ca7cc" stroke="#ffffff" stroke-width="1.5"/>
      <text x="158" y="122" font-size="11" font-weight="700" fill="#0b1f3a">Pied des téléskis · 1 200 m</text>
      <text x="158" y="136" font-size="10" font-family="ui-monospace, monospace" fill="#a65c37">2 jours ≥ 20 cm · 16 j ≥ 5 cm (max 21 cm)</text>

      <!-- Repère 1 500–1 567 m -->
      <circle cx="585" cy="26" r="4.5" fill="#16487a" stroke="#ffffff" stroke-width="1.5"/>
      <text x="572" y="22" font-size="11" font-weight="700" text-anchor="end" fill="#0b1f3a">Crêtes &amp; Sommet · 1 500 – 1 567 m</text>
      <text x="572" y="37" font-size="10" font-family="ui-monospace, monospace" text-anchor="end" fill="#16487a">45 jours ≥ 20 cm · 58 j ≥ 5 cm (max 49 cm)</text>
    </g>`;

  container.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Coupe altitudinale 1200m vs 1500m et profil quotidien 2025-2026">
      ${coupeSvg}

      <!-- Séparateur -->
      <text x="${cX0}" y="${cY0 - 10}" font-size="10" font-weight="600" fill="#5a718c">HAUTEUR DE NEIGE QUOTIDIENNE · HIVER 2025–2026 (MODÈLE MASSIF 60 CÉVENNES)</text>

      <!-- Grille profil -->
      <line x1="${cX0}" y1="${cY0 + cH}" x2="${W - 16}" y2="${cY0 + cH}" stroke="#b4c7dc" stroke-width="1.1"/>
      <line x1="${cX0}" y1="${yOf(40).toFixed(1)}" x2="${W - 16}" y2="${yOf(40).toFixed(1)}" stroke="#e5edf5"/>
      <line x1="${cX0}" y1="${y20.toFixed(1)}" x2="${W - 16}" y2="${y20.toFixed(1)}" stroke="#1d639e" stroke-width="1.2" stroke-dasharray="4,3"/>

      <text x="${cX0 - 8}" y="${(yOf(40) + 4).toFixed(1)}" font-size="10" font-family="ui-monospace, monospace" text-anchor="end" fill="#5a718c">40 cm</text>
      <text x="${cX0 - 8}" y="${(y20 + 4).toFixed(1)}" font-size="10" font-weight="700" font-family="ui-monospace, monospace" text-anchor="end" fill="#1d639e">20 cm</text>
      <text x="${cX0 - 8}" y="${(cY0 + cH + 4).toFixed(1)}" font-size="10" font-family="ui-monospace, monospace" text-anchor="end" fill="#5a718c">0 cm</text>

      <!-- Courbes 1 500 m vs 1 200 m -->
      <path d="${area15}" fill="#16487a" opacity="0.16"/>
      <path d="${line15}" fill="none" stroke="#16487a" stroke-width="2.2"/>
      <path d="${area12}" fill="#7ca7cc" opacity="0.35"/>
      <path d="${line12}" fill="none" stroke="#5a8ab5" stroke-width="1.6"/>

      ${stepOverlay}
      ${satDots}
      ${xTicks}
      ${hoverStrips}
    </svg>`;

  const readout = readoutEl;
  container.querySelectorAll(".act3-hit").forEach((el) => {
    el.addEventListener("mouseenter", () => {
      if (!readout) return;
      readout.textContent = `${el.dataset.date} · 1 500 m : ${fmtNum(Number(el.dataset.n15), 0)} cm · 1 200 m : ${fmtNum(Number(el.dataset.n12), 0)} cm · TX ${fmtSigned(Number(el.dataset.tx), " °C", 1)} · RR ${fmtNum(Number(el.dataset.rr), 1)} mm`;
    });
  });
}

/* ==================== SCROLLYTELLING & INTERACTIONS ==================== */

function setActiveStep(act, step) {
  const actNum = Number(act);
  const stepNum = Number(step);

  document.querySelectorAll(`.step-card[data-act="${actNum}"]`).forEach((card) => {
    card.classList.toggle("is-active", Number(card.dataset.step) === stepNum);
  });

  if (actNum === 1 && STATE.act1Step !== stepNum) {
    STATE.act1Step = stepNum;
    renderAct1();
  } else if (actNum === 2 && STATE.act2Step !== stepNum) {
    STATE.act2Step = stepNum;
    renderAct2();
  } else if (actNum === 3 && STATE.act3Step !== stepNum) {
    STATE.act3Step = stepNum;
    renderAct3();
  }
}

function initScrollObservers() {
  const stepObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const { act, step } = entry.target.dataset;
          setActiveStep(act, step);
        }
      });
    },
    { rootMargin: "-32% 0px -46% 0px", threshold: 0.1 }
  );

  document.querySelectorAll(".step-card").forEach((card) => {
    stepObserver.observe(card);
    card.addEventListener("click", () => {
      setActiveStep(card.dataset.act, card.dataset.step);
    });
  });

  // Surbrillance de l'acte actif dans la barre haute
  const actObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          document.querySelectorAll(".act-pill").forEach((a) => {
            a.classList.toggle("active", a.dataset.nav === id);
          });
        }
      });
    },
    { rootMargin: "-25% 0px -60% 0px", threshold: 0 }
  );

  document.querySelectorAll(".act-section").forEach((sec) => actObserver.observe(sec));

  // Barre de progression fine en haut de page
  const bar = document.getElementById("scroll-progress");
  const updateProgress = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
    bar.style.width = `${pct.toFixed(1)}%`;
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();
}

/* ==================== MODE DIAPO PLEIN ÉCRAN (VIDÉOPROJECTEUR) ==================== */

function buildDeckSlides() {
  const slides = [{ kind: "hero", kicker: "OUVERTURE" }];
  const actLegends = {
    1: {
      title: "Double frise (1959–2026) · Température au sommet (haut) & Jours enneigés SIM2 (bas)",
      legend: `
        <div class="legend-row">
          <span class="legend-chip"><span class="swatch" style="background:#2b7cc3"></span>TM &lt; 0 °C (1 567 m)</span>
          <span class="legend-chip"><span class="swatch" style="background:#9c4b27"></span>TM &gt; 0 °C</span>
          <span class="legend-chip"><span class="swatch" style="background:#8ec1e6"></span>SIM2 ≥ 1 cm</span>
          <span class="legend-chip"><span class="swatch" style="background:#16487a"></span>SIM2 ≥ 5 cm</span>
        </div>
        <span>Station 30339001 · SIM2 8 km</span>`,
    },
    2: {
      title: "Calendrier quotidien (19 déc. – 31 mars) & continuité du manteau",
      legend: `
        <div class="legend-row">
          <span class="legend-chip"><span class="swatch" style="background:#edf5fc;border:1px solid #cbd5e1"></span>0 cm</span>
          <span class="legend-chip"><span class="swatch" style="background:#8ec1e6"></span>1–4 cm</span>
          <span class="legend-chip"><span class="swatch" style="background:#16487a"></span>≥ 5 cm</span>
          <span class="legend-chip"><span class="swatch-line" style="border-top:2px dashed #1d639e"></span>Vacances Noël / Février</span>
        </div>
        <span>Matrice quotidienne SIM2 8 km</span>`,
    },
    3: {
      title: "Coupe du domaine (1 200 – 1 567 m) & profil quotidien 2025–2026",
      legend: `
        <div class="legend-row">
          <span class="legend-chip"><span class="swatch" style="background:#16487a"></span>Crêtes 1 500 m</span>
          <span class="legend-chip"><span class="swatch" style="background:#7ca7cc"></span>Bas pistes 1 200 m</span>
          <span class="legend-chip"><span class="swatch-line" style="border-top:2px dashed #1d639e"></span>Seuil ski 20 cm</span>
          <span class="legend-chip"><span class="swatch" style="background:#081b33;border-radius:50%"></span>Satellite FSCOG (%)</span>
        </div>
        <span>Modèle Massif 60 · CDSE HR-S&amp;I 20 m</span>`,
    },
  };

  document.querySelectorAll(".step-card").forEach((card) => {
    const act = Number(card.dataset.act);
    const step = Number(card.dataset.step);
    const kicker = card.querySelector(".step-kicker")?.textContent || `Acte ${act}`;
    const heading = card.querySelector("h3")?.innerHTML || "";
    const paragraphs = Array.from(card.querySelectorAll("p:not(.step-kicker)")).map((p) => p.innerHTML);
    slides.push({
      kind: "act",
      act,
      step,
      kicker: `ACTE ${act === 1 ? "I" : act === 2 ? "II" : "III"} · ${step}/3`,
      subKicker: kicker,
      heading,
      paragraphs,
      vizMeta: actLegends[act],
    });
  });

  slides.push({ kind: "method", kicker: "MÉTHODOLOGIE" });
  return slides;
}

function renderDeckSlide(index) {
  const total = STATE.deckSlides.length;
  STATE.deckIndex = Math.max(0, Math.min(index, total - 1));
  const slide = STATE.deckSlides[STATE.deckIndex];

  const stage = document.getElementById("deck-stage");
  document.getElementById("deck-kicker").textContent = slide.kicker;
  document.getElementById("deck-counter").textContent =
    `${String(STATE.deckIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  document.getElementById("deck-progress-fill").style.width = `${((STATE.deckIndex + 1) / total) * 100}%`;

  document.getElementById("deck-prev").disabled = STATE.deckIndex === 0;
  document.getElementById("deck-next").disabled = STATE.deckIndex === total - 1;

  document.querySelectorAll("#deck-dots .deck-dot").forEach((dot, i) => {
    dot.classList.toggle("active", i === STATE.deckIndex);
  });

  // Réinitialise l'animation douce
  stage.style.animation = "none";
  void stage.offsetWidth;
  stage.style.animation = "";

  if (slide.kind === "hero") {
    stage.innerHTML = `
      <div class="deck-slide-hero">
        <p class="deck-eyebrow">Station Alti Aigoual (Prat Peyrot · 1 200 – 1 567 m) · 1958–2026</p>
        <h1>Une montagne qui reçoit toujours l'eau, mais qui perd le froid</h1>
        <p class="deck-lead">
          Observation séculaire du Mont Aigoual (<code>30339001</code>), réanalyse continue <code>SIM2</code>,
          modèle nivologique Massif 60 Cévennes et imagerie satellite Copernicus <code>FSC 20 m</code> sur la fenêtre
          skiable <strong>19 décembre – 31 mars</strong>.
        </p>
        <div class="deck-hero-kpis">
          <div>
            <div class="deck-kpi-val">−1,50 → +0,69 °C</div>
            <div class="deck-kpi-lbl">Température moyenne hivernale au sommet (1961–90 vs 2017–26)</div>
          </div>
          <div>
            <div class="deck-kpi-val">24 j → 12 j</div>
            <div class="deck-kpi-lbl">Plus longue séquence continue enneigée (SIM2 ≥ 1 cm, 61–90 vs 2020s)</div>
          </div>
          <div>
            <div class="deck-kpi-val">45 j vs 2 j</div>
            <div class="deck-kpi-lbl">Jours skiables ≥ 20 cm en 2025–26 : crêtes 1 500 m vs bas 1 200 m</div>
          </div>
        </div>
      </div>`;
    return;
  }

  if (slide.kind === "method") {
    const items = Array.from(document.querySelectorAll(".method-item")).map((el) => ({
      h: el.querySelector("h3")?.innerHTML || "",
      p: el.querySelector("p")?.innerHTML || "",
    }));
    stage.innerHTML = `
      <div class="deck-slide-method">
        <h2>Transparence des sources &amp; limites méthodologiques</h2>
        <div class="deck-method-grid">
          ${items.map((it) => `<div class="deck-method-card"><h3>${it.h}</h3><p>${it.p}</p></div>`).join("")}
        </div>
      </div>`;
    return;
  }

  // Diapo Acte I, II ou III
  stage.innerHTML = `
    <div class="deck-slide-split">
      <div class="deck-copy">
        <p class="deck-copy-act">${slide.subKicker}</p>
        <h2>${slide.heading}</h2>
        ${slide.paragraphs.map((html) => `<p>${html}</p>`).join("")}
      </div>
      <div class="deck-viz-panel">
        <div class="deck-viz-head">
          <span class="deck-viz-title" id="deck-viz-title">${slide.vizMeta.title}</span>
          <span class="deck-viz-readout" id="deck-viz-readout"></span>
        </div>
        <div class="deck-viz-canvas" id="deck-viz-canvas"></div>
        <div class="deck-viz-foot">${slide.vizMeta.legend}</div>
      </div>
    </div>`;

  const canvasEl = document.getElementById("deck-viz-canvas");
  const titleEl = document.getElementById("deck-viz-title");
  const readoutEl = document.getElementById("deck-viz-readout");

  if (slide.act === 1) {
    renderAct1(canvasEl, slide.step, readoutEl);
  } else if (slide.act === 2) {
    renderAct2(canvasEl, slide.step, "jalons", titleEl);
  } else if (slide.act === 3) {
    renderAct3(canvasEl, slide.step, readoutEl);
  }
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

function openDeck(startIndex = 0) {
  STATE.deckOpen = true;
  document.body.classList.add("deck-open");
  const overlay = document.getElementById("deck-overlay");
  overlay.hidden = false;
  renderDeckSlide(startIndex);
  document.documentElement.requestFullscreen?.().catch(() => {});
}

function closeDeck() {
  STATE.deckOpen = false;
  document.body.classList.remove("deck-open");
  document.getElementById("deck-overlay").hidden = true;
  if (document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  }
}

function initDeckControls() {
  STATE.deckSlides = buildDeckSlides();
  const dotsEl = document.getElementById("deck-dots");
  dotsEl.innerHTML = STATE.deckSlides
    .map((s, i) => `<button type="button" class="deck-dot" data-idx="${i}" title="${s.kicker}" aria-label="Aller à la diapositive ${i + 1}"></button>`)
    .join("");

  dotsEl.querySelectorAll(".deck-dot").forEach((btn) => {
    btn.addEventListener("click", () => renderDeckSlide(Number(btn.dataset.idx)));
  });

  document.getElementById("btn-start-deck").addEventListener("click", () => openDeck(0));
  document.getElementById("deck-prev").addEventListener("click", () => renderDeckSlide(STATE.deckIndex - 1));
  document.getElementById("deck-next").addEventListener("click", () => renderDeckSlide(STATE.deckIndex + 1));
  document.getElementById("deck-fs").addEventListener("click", toggleFullscreen);
  document.getElementById("deck-exit").addEventListener("click", closeDeck);

  window.addEventListener("keydown", (e) => {
    if (!STATE.deckOpen) {
      if ((e.key === "p" || e.key === "P") && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (document.activeElement?.tagName || "").toLowerCase();
        if (tag !== "input" && tag !== "select" && tag !== "textarea") {
          e.preventDefault();
          openDeck(0);
        }
      }
      return;
    }

    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " " || e.key === "Enter") {
      e.preventDefault();
      renderDeckSlide(STATE.deckIndex + 1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp" || e.key === "Backspace") {
      e.preventDefault();
      renderDeckSlide(STATE.deckIndex - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      renderDeckSlide(0);
    } else if (e.key === "End") {
      e.preventDefault();
      renderDeckSlide(STATE.deckSlides.length - 1);
    } else if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeDeck();
    }
  });
}

async function bootstrap() {
  try {
    const [lt, winter] = await Promise.all([
      fetchJson("data/long_term.json"),
      fetchJson("data/winter_2025_2026.json"),
    ]);
    STATE.longTerm = lt;
    STATE.winter = winter;
    STATE.sim2DailyStats = computeSim2Continuity(lt.hovmoller.sim2_aigoual);

    document.getElementById("decade-select").addEventListener("change", (e) => {
      STATE.act2Mode = e.target.value;
      renderAct2();
    });

    renderAct1();
    renderAct2();
    renderAct3();
    initScrollObservers();
    initDeckControls();

    const params = new URLSearchParams(window.location.search);
    if (params.get("deck") === "1") {
      openDeck(0);
    }
  } catch (err) {
    showError(
      `Impossible de charger les données locales (${err.message}). ` +
      "Lancez un serveur HTTP depuis poc/Esperou/ (ex. python -m http.server 8000 --directory web)."
    );
  }
}

document.addEventListener("DOMContentLoaded", bootstrap);
