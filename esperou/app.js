/* global maplibregl, echarts */
"use strict";

const STATE = {
  longTerm: null,
  winter: null,
  pistes: null,
  ltView: "commercial",
  hovSource: "sim2_aigoual",
  basemap: "ign-plan",
  satFrames: [],
  satIndex: 0,
  currentOverlayUrl: null,
  playTimer: null,
  map: null,
  mapReady: false,
  charts: {},
};

const fmtNum = (val, digits = 1) =>
  val === null || val === undefined || Number.isNaN(val)
    ? "N/D"
    : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: digits }).format(val);

const fmtSigned = (val, unit = "", digits = 1) => {
  if (val === null || val === undefined || Number.isNaN(val)) return "N/D";
  const sign = val > 0 ? "+" : "";
  return `${sign}${fmtNum(val, digits)}${unit}`;
};

function showLoadError(message) {
  const el = document.getElementById("load-error");
  el.textContent = message;
  el.hidden = false;
}

async function fetchJson(url) {
  const resp = await fetch(url, { cache: "no-store" });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status}`);
  }
  return resp.json();
}

function initTabs() {
  const buttons = document.querySelectorAll(".tab-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      document.querySelectorAll(".tab-panel").forEach((panel) => {
        panel.classList.toggle("active", panel.id === `tab-${target}`);
      });

      if (target === "winter-2025-2026") {
        ensureMap();
        setTimeout(() => {
          STATE.map?.resize();
          STATE.charts.winterDaily?.resize();
        }, 60);
      } else {
        setTimeout(() => {
          STATE.charts.longTerm?.resize();
          STATE.charts.hovmoller?.resize();
        }, 60);
      }
    });
  });
}

function renderHeaderMeta() {
  const container = document.getElementById("header-meta");
  const m = STATE.longTerm.metadata;
  const badges = [
    `Station ${m.station_id} (${m.station_name})`,
    `SIM2 8 km (1958–2026) + Massif 60 Cévennes (2022–2026)`,
    `CDSE HR-S&I FSC 20 m`,
  ];
  container.innerHTML = badges.map((b) => `<span class="badge">${b}</span>`).join("");
}

/* ==================== ONGLET 1 : LONGUE DURÉE ==================== */

function renderLongTermKpis() {
  const t = STATE.longTerm.trends;
  const n = STATE.longTerm.normals;
  const tSim = t.sim2_comm_days_ge1_1959_2026;
  const nSim = n.sim2_comm_days_ge1;
  const tNeig = t.station_neig_seculaire_1897_2023;
  const tTm = t.station_tm_comm_mean_1959_2026;

  const cards = [
    {
      label: "Tendance SIM2 Aigoual (19 déc.–31 mars, ≥ 1 cm)",
      value: fmtSigned(tSim.theil_sen_per_decade, " j/déc."),
      cls: (tSim.theil_sen_per_decade ?? 0) < 0 ? "neg" : "pos",
      detail: `Theil-Sen 1959–2026 · Mann-Kendall p = ${fmtNum(tSim.mann_kendall_p, 4)}`,
    },
    {
      label: "Normale SIM2 1961–1990 → 1991–2020",
      value: `${fmtNum(nSim["1961_1990"].mean, 1)} → ${fmtNum(nSim["1991_2020"].mean, 1)} j`,
      cls: (nSim.delta_mean ?? 0) < 0 ? "neg" : "pos",
      detail: `Écart : ${fmtSigned(nSim.delta_mean, " j")} sur la fenêtre 19 déc.–31 mars (maille 8 km)`,
    },
    {
      label: "Station NEIG séculaire (1897–2023)",
      value: fmtSigned(tNeig.theil_sen_per_decade, " j/déc."),
      cls: (tNeig.theil_sen_per_decade ?? 0) < 0 ? "neg" : "pos",
      detail: `Pré-automatisation (n=${tNeig.n}) · p = ${fmtNum(tNeig.mann_kendall_p, 4)}`,
    },
    {
      label: "Température moyenne hivernale (TM, 1959–2026)",
      value: fmtSigned(tTm.theil_sen_per_decade, " °C/déc.", 2),
      cls: (tTm.theil_sen_per_decade ?? 0) > 0 ? "neg" : "pos",
      detail: `Station 30339001 (19 déc.–31 mars) · p = ${fmtNum(tTm.mann_kendall_p, 4)}`,
    },
  ];

  document.getElementById("lt-kpis").innerHTML = cards
    .map(
      (c) => `
      <div class="kpi-card">
        <div class="kpi-label">${c.label}</div>
        <div class="kpi-value ${c.cls}">${c.value}</div>
        <div class="kpi-detail">${c.detail}</div>
      </div>`
    )
    .join("");
}

function renderLongTermChart() {
  const dom = document.getElementById("chart-long-term");
  if (!STATE.charts.longTerm) {
    STATE.charts.longTerm = echarts.init(dom);
  }
  const annual = STATE.longTerm.annual;
  const seasons = annual.map((r) => r.season);
  const breakIdx = seasons.indexOf("2023-2024");
  const stopDepthIdx = seasons.indexOf("2018-2019");

  let series = [];
  let yAxes = [{ type: "value", name: "Jours" }];

  if (STATE.ltView === "commercial") {
    series = [
      {
        name: "SIM2 maille Aigoual ≥ 1 cm (1959–2026)",
        type: "line",
        data: annual.map((r) => r.sim2_comm_days_ge1),
        smooth: false,
        symbol: "none",
        lineStyle: { width: 2.4, color: "#0284c7" },
        areaStyle: { color: "rgba(2, 132, 199, 0.10)" },
      },
      {
        name: "SIM2 maille Aigoual ≥ 5 cm (1959–2026)",
        type: "line",
        data: annual.map((r) => r.sim2_comm_days_ge5),
        symbol: "none",
        lineStyle: { width: 1.9, color: "#1d4ed8" },
      },
      {
        name: "Modèle Cévennes 1 500 m ≥ 5 cm (2023–2026)",
        type: "scatter",
        data: annual.map((r) => r.nivo_1500_comm_days_ge5),
        symbol: "diamond",
        symbolSize: 10,
        itemStyle: { color: "#0d9488" },
      },
      {
        name: "Station NEIG (chutes, pré-2024)",
        type: "line",
        data: annual.map((r) => (r.post_automation ? null : r.station_neig_comm_days)),
        symbol: "none",
        lineStyle: { width: 1.4, color: "#64748b" },
      },
      {
        name: "Station NEIG (capteur auto ≥ 2024, Q=9)",
        type: "scatter",
        data: annual.map((r) => (r.post_automation ? r.station_neig_comm_days : null)),
        symbolSize: 8,
        itemStyle: { color: "#d97706" },
      },
      {
        name: "Station NEIGETOTX ≥ 5 cm (obs. jusqu'à 2019)",
        type: "scatter",
        data: annual.map((r) => r.station_neigetotx_comm_days_ge5),
        symbolSize: 5,
        itemStyle: { color: "#7c3aed" },
      },
    ];
  } else if (STATE.ltView === "annual") {
    yAxes = [
      { type: "value", name: "Hauteur max (cm) / PRENEI" },
      { type: "value", name: "Jours NEIG / an" },
    ];
    series = [
      {
        name: "Hauteur max SIM2 maille 8 km (cm)",
        type: "bar",
        data: annual.map((r) => r.sim2_max_cm),
        itemStyle: { color: "rgba(2, 132, 199, 0.55)" },
      },
      {
        name: "Hauteur max station NEIGETOTX (cm, ≤ 2019)",
        type: "scatter",
        data: annual.map((r) => r.station_neigetotx_max_cm),
        symbolSize: 5,
        itemStyle: { color: "#7c3aed" },
      },
      {
        name: "Hauteur max modèle 1 500 m (cm, 2023–2026)",
        type: "scatter",
        data: annual.map((r) => r.nivo_1500_max_cm),
        symbol: "diamond",
        symbolSize: 9,
        itemStyle: { color: "#0d9488" },
      },
      {
        name: "Jours de chutes NEIG / an (station)",
        type: "line",
        yAxisIndex: 1,
        data: annual.map((r) => (r.post_automation ? null : r.station_neig_days)),
        symbol: "none",
        lineStyle: { width: 1.5, color: "#475569" },
      },
    ];
  } else {
    yAxes = [
      { type: "value", name: "Jours / %" },
      { type: "value", name: "Précipitations (mm)" },
    ];
    series = [
      {
        name: "Jours de gel TN ≤ 0 °C (19 déc.–31 mars)",
        type: "line",
        data: annual.map((r) => r.station_frost_tn_comm_days),
        symbol: "none",
        lineStyle: { width: 2, color: "#2563eb" },
      },
      {
        name: "Jours TM ≤ 0 °C (19 déc.–31 mars)",
        type: "line",
        data: annual.map((r) => r.station_frost_tm_comm_days),
        symbol: "none",
        lineStyle: { width: 2, color: "#0284c7" },
      },
      {
        name: "Part des jours pluvieux avec TM ≤ 0 °C (%)",
        type: "line",
        data: annual.map((r) => r.station_frost_precip_ratio_pct),
        symbol: "none",
        lineStyle: { width: 1.8, type: "dashed", color: "#dc2626" },
      },
      {
        name: "Cumul RR 19 déc.–31 mars (mm)",
        type: "bar",
        yAxisIndex: 1,
        data: annual.map((r) => r.station_rr_comm_mm),
        itemStyle: { color: "rgba(148, 163, 184, 0.35)" },
      },
    ];
  }

  // Marqueur vertical rupture automatisation 2023-2024
  if (series.length > 0 && breakIdx >= 0) {
    series[0].markLine = {
      silent: true,
      symbol: "none",
      lineStyle: { color: "#d97706", type: "dashed", width: 1.5 },
      label: { formatter: "{b}", fontSize: 11, color: "#92400e" },
      data: [
        { xAxis: breakIdx, name: "Automatisation 31/12/2023" },
        ...(stopDepthIdx >= 0 ? [{ xAxis: stopDepthIdx, name: "Arrêt NEIGETOTX (2019)" }] : []),
      ],
    };
  }

  STATE.charts.longTerm.setOption(
    {
      tooltip: { trigger: "axis" },
      legend: { type: "scroll", bottom: 34 },
      grid: { top: 36, left: 54, right: 56, bottom: 92 },
      xAxis: { type: "category", data: seasons },
      yAxis: yAxes,
      dataZoom: [
        { type: "inside", startValue: Math.max(0, seasons.indexOf("1958-1959")) },
        { type: "slider", bottom: 6, height: 20, startValue: Math.max(0, seasons.indexOf("1958-1959")) },
      ],
      series,
    },
    true
  );
}

function renderHovmoller() {
  const dom = document.getElementById("chart-hovmoller");
  if (!STATE.charts.hovmoller) {
    STATE.charts.hovmoller = echarts.init(dom);
  }
  const hov = STATE.longTerm.hovmoller[STATE.hovSource];
  const dataPoints = [];
  for (let y = 0; y < hov.values.length; y++) {
    const row = hov.values[y];
    for (let x = 0; x < row.length; x++) {
      const v = row[x];
      if (v !== null && v !== undefined) {
        dataPoints.push([x, y, v]);
      }
    }
  }

  STATE.charts.hovmoller.setOption(
    {
      backgroundColor: "#e2e8f0",
      tooltip: {
        position: "top",
        formatter: (p) => {
          const [x, y, v] = p.value;
          return `<strong>${hov.years[y]}</strong> · ${hov.days[x]}<br/>Hauteur de neige : <strong>${fmtNum(v, 0)} cm</strong>`;
        },
      },
      grid: { top: 28, left: 82, right: 26, bottom: 68 },
      xAxis: {
        type: "category",
        data: hov.days,
        axisLabel: {
          interval: (idx, val) => val.endsWith("-01") || val === "12-19" || val === "03-31",
          fontSize: 11,
        },
        splitArea: { show: false },
      },
      yAxis: {
        type: "category",
        data: hov.years,
        axisLabel: { fontSize: 10 },
      },
      visualMap: {
        type: "piecewise",
        orient: "horizontal",
        left: "center",
        bottom: 6,
        pieces: [
          { max: 0.9, label: "0 cm", color: "#f8fafc" },
          { min: 1, max: 4.9, label: "1–4 cm", color: "#e0f2fe" },
          { min: 5, max: 19.9, label: "5–19 cm", color: "#7dd3fc" },
          { min: 20, max: 49.9, label: "20–49 cm", color: "#0284c7" },
          { min: 50, max: 99.9, label: "50–99 cm", color: "#1d4ed8" },
          { min: 100, label: "≥ 100 cm", color: "#1e1b4b" },
        ],
      },
      series: [
        {
          name: "Hauteur de neige (cm)",
          type: "heatmap",
          data: dataPoints,
          progressive: 4000,
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { color: "#dc2626", width: 2, type: "dashed" },
            label: { formatter: "{b}", color: "#991b1b", fontWeight: "bold", fontSize: 11 },
            data: [
              { xAxis: hov.marker_commercial_start_idx, name: "19 déc." },
              { xAxis: hov.marker_commercial_end_idx, name: "31 mars" },
            ],
          },
        },
      ],
    },
    true
  );
}

function renderNormalsTable() {
  const n = STATE.longTerm.normals;
  const t = STATE.longTerm.trends;
  const rows = [
    { label: "SIM2 maille Aigoual — Jours ≥ 1 cm (19 déc.–31 mars)", norm: n.sim2_comm_days_ge1, trend: t.sim2_comm_days_ge1_1959_2026, unit: " j" },
    { label: "SIM2 maille Aigoual — Jours ≥ 5 cm (19 déc.–31 mars)", norm: n.sim2_comm_days_ge5, trend: t.sim2_comm_days_ge5_1959_2026, unit: " j" },
    { label: "SIM2 maille Aigoual — Hauteur max annuelle", norm: n.sim2_max_cm, trend: t.sim2_max_cm_1959_2026, unit: " cm" },
    { label: "SIM2 maille Aigoual — Précipitations neigeuses (PRENEI)", norm: n.sim2_prenei_mm, trend: t.sim2_prenei_mm_1959_2026, unit: " mm" },
    { label: "Station NEIG — Jours chutes / an (pré-2024)", norm: n.station_neig_days, trend: t.station_neig_1959_2023, unit: " j" },
    { label: "Station TM moyenne (19 déc.–31 mars)", norm: n.station_tm_comm_mean_c, trend: t.station_tm_comm_mean_1959_2026, unit: " °C" },
    { label: "Station jours TM ≤ 0 °C (19 déc.–31 mars)", norm: n.station_frost_tm_comm_days, trend: t.station_frost_tm_comm_1959_2026, unit: " j" },
    { label: "Part jours pluvieux avec TM ≤ 0 °C (nov.–avr.)", norm: n.station_frost_precip_ratio_pct, trend: t.station_frost_precip_ratio_1959_2026, unit: " %" },
  ];

  const tbody = document.querySelector("#table-normals tbody");
  tbody.innerHTML = rows
    .map((r) => {
      const pTxt =
        r.trend.mann_kendall_p === null
          ? "N/D"
          : `${fmtNum(r.trend.mann_kendall_p, 4)}${r.trend.significant_005 ? " *" : ""}`;
      return `
        <tr>
          <td><strong>${r.label}</strong></td>
          <td>${fmtNum(r.norm["1961_1990"].mean, 1)}${r.unit}</td>
          <td>${fmtNum(r.norm["1991_2020"].mean, 1)}${r.unit}</td>
          <td>${fmtSigned(r.norm.delta_mean, r.unit, 1)}</td>
          <td>${fmtSigned(r.trend.theil_sen_per_decade, r.unit, 2)}</td>
          <td>${pTxt}</td>
        </tr>`;
    })
    .join("");
}

/* ==================== ONGLET 2 : ZOOM HIVER 2025–2026 ==================== */

function renderWinterKpis() {
  const k = STATE.winter.kpis;
  const posSim = STATE.winter.positioning_vs_history.sim2_comm_days_ge1 || {};
  const cards = [
    {
      label: "1re neige (≥ 5 cm) → Fonte finale (1 500 m)",
      value: `${k.first_significant_snow_1500m || "N/D"} → ${k.last_significant_snow_1500m || "N/D"}`,
      cls: "pos",
      detail: `Hauteur max simulée : ${fmtNum(k.nivo_1500_max_cm, 0)} cm (1 500 m) · ${fmtNum(k.nivo_1200_max_cm, 0)} cm (1 200 m)`,
    },
    {
      label: "Fenêtre 19 déc. – 31 mars (Massif 60, 1 500 m)",
      value: `${k.comm_days_ge5_1500m} j (≥ 5 cm) · ${k.comm_days_ge20_1500m} j (≥ 20 cm)`,
      cls: "pos",
      detail: `À 1 200 m : ${k.comm_days_ge5_1200m} j (≥ 5 cm) · ${k.comm_days_ge20_1200m} j (≥ 20 cm)`,
    },
    {
      label: "Positionnement SIM2 vs 1958–2025",
      value: `Centile ${fmtNum(posSim.percentile_vs_1959_2025, 0)} / 100`,
      cls: (posSim.anomaly_vs_1991_2020 ?? 0) < 0 ? "neg" : "pos",
      detail: `Rang ${posSim.rank_desc_over_68 ?? "N/D"}/68 · Écart norm. 91–20 : ${fmtSigned(posSim.anomaly_vs_1991_2020, " j")}`,
    },
    {
      label: "Imagerie CDSE HR-S&I FSC 20 m",
      value: `${k.satellite_overlays_count} cartes claires`,
      cls: "pos",
      detail: `${k.satellite_total_dates} passages Nov–Avr · ${k.satellite_commercial_clear_dates} dates exploitables sur 19 déc.–31 mars`,
    },
  ];
  document.getElementById("w-kpis").innerHTML = cards
    .map(
      (c) => `
      <div class="kpi-card">
        <div class="kpi-label">${c.label}</div>
        <div class="kpi-value ${c.cls}" style="font-size:1.25rem">${c.value}</div>
        <div class="kpi-detail">${c.detail}</div>
      </div>`
    )
    .join("");
}

function resolveAssetUrl(relPath) {
  return new URL(relPath, window.location.href).href;
}

function bboxToImageCoordinates(bbox) {
  const [w, s, e, n] = bbox;
  return [
    [w, n],
    [e, n],
    [e, s],
    [w, s],
  ];
}

function buildMapStyle(basemap) {
  let tiles = [
    "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}",
  ];
  let attribution = "© IGN — Plan IGN v2";
  if (basemap === "ign-ortho") {
    tiles = [
      "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/jpeg&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}",
    ];
    attribution = "© IGN — Orthophotos";
  } else if (basemap === "opentopo") {
    tiles = ["https://tile.opentopomap.org/{z}/{x}/{y}.png"];
    attribution = "© OpenTopoMap (CC-BY-SA) · © OpenStreetMap";
  }

  const sources = {
    basemap: { type: "raster", tiles, tileSize: 256, attribution },
  };
  const layers = [{ id: "basemap-layer", type: "raster", source: "basemap" }];

  const frame = STATE.satFrames[STATE.satIndex];
  const bbox = STATE.winter?.metadata?.bbox;
  if (frame && bbox) {
    const absUrl = resolveAssetUrl(frame.overlay_url);
    STATE.currentOverlayUrl = absUrl;
    sources["fsc-overlay"] = {
      type: "image",
      url: absUrl,
      coordinates: bboxToImageCoordinates(bbox),
    };
    layers.push({
      id: "fsc-overlay-layer",
      type: "raster",
      source: "fsc-overlay",
      paint: {
        "raster-opacity": 0.85,
        "raster-resampling": "nearest",
        "raster-fade-duration": 0,
      },
    });
  }

  if (STATE.pistes) {
    sources["pistes-osm"] = { type: "geojson", data: STATE.pistes };
    layers.push(
      {
        id: "pistes-downhill-casing",
        type: "line",
        source: "pistes-osm",
        filter: ["==", ["get", "category"], "downhill"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-width": 5,
          "line-color": "#ffffff",
          "line-opacity": 0.9,
        },
      },
      {
        id: "pistes-downhill",
        type: "line",
        source: "pistes-osm",
        filter: ["==", ["get", "category"], "downhill"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-width": 3,
          "line-color": [
            "match",
            ["get", "difficulty"],
            "novice", "#16a34a",
            "easy", "#2563eb",
            "intermediate", "#dc2626",
            "advanced", "#111827",
            "#dc2626",
          ],
        },
      },
      {
        id: "pistes-lifts-casing",
        type: "line",
        source: "pistes-osm",
        filter: ["==", ["get", "category"], "aerialway"],
        paint: {
          "line-width": 4,
          "line-color": "#ffffff",
          "line-opacity": 0.85,
        },
      },
      {
        id: "pistes-lifts",
        type: "line",
        source: "pistes-osm",
        filter: ["==", ["get", "category"], "aerialway"],
        paint: {
          "line-width": 2.2,
          "line-color": "#0f172a",
          "line-dasharray": [3, 2],
        },
      }
    );
  }

  return { version: 8, sources, layers };
}

function syncMapOverlayImage() {
  if (!STATE.map || !STATE.satFrames.length || !STATE.winter?.metadata?.bbox) return;
  const frame = STATE.satFrames[STATE.satIndex];
  const absUrl = resolveAssetUrl(frame.overlay_url);
  if (STATE.currentOverlayUrl === absUrl) return;

  const src = STATE.map.getSource("fsc-overlay");
  if (!src) return;
  const coords = bboxToImageCoordinates(STATE.winter.metadata.bbox);
  if (typeof src.updateImage === "function") {
    src.updateImage({ url: absUrl, coordinates: coords });
    STATE.currentOverlayUrl = absUrl;
  }
}

function ensureMap() {
  if (STATE.map || !STATE.winter) return;
  STATE.map = new maplibregl.Map({
    container: "map",
    style: buildMapStyle(STATE.basemap),
    center: [3.552, 44.119],
    zoom: 13.5,
  });
  STATE.map.addControl(new maplibregl.NavigationControl(), "top-left");
  STATE.map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");

  const markReady = () => {
    STATE.mapReady = true;
    syncMapOverlayImage();
  };
  STATE.map.on("style.load", markReady);
  STATE.map.on("load", markReady);
  if (STATE.map.isStyleLoaded()) {
    markReady();
  }
}

function updateSatelliteFrame(idx) {
  if (!STATE.satFrames.length) return;
  STATE.satIndex = Math.max(0, Math.min(idx, STATE.satFrames.length - 1));
  const frame = STATE.satFrames[STATE.satIndex];
  const slider = document.getElementById("sat-slider");
  slider.value = String(STATE.satIndex);
  document.getElementById("sat-date-label").textContent = frame.date;

  const p = frame.pistes_30m;
  const b = frame.bbox_zone;
  document.getElementById("sat-metrics").innerHTML = `
    <span>Pistes OSM (30 m) — FSCOG au sol : <strong>${fmtNum(p.fscog_mean_pct, 1)} %</strong> (≥50 % neige : ${fmtNum(p.fscog_ge50_pct, 0)} %)</span>
    <span>FSCTOC (canopée) : <strong>${fmtNum(p.fsctoc_mean_pct, 1)} %</strong></span>
    <span>Zone élargie bbox : <strong>${fmtNum(b.fscog_mean_pct, 1)} %</strong></span>
    <span>Nuages / masquage pistes : <strong>${fmtNum(p.cloud_masked_pct, 1)} %</strong></span>
    ${frame.in_commercial_window ? '<span class="badge" style="background:#0284c7;color:#fff">Fenêtre 19 déc.–31 mars</span>' : ""}
  `;

  if (STATE.map && (STATE.mapReady || STATE.map.isStyleLoaded())) {
    syncMapOverlayImage();
  }
}

function renderWinterDailyChart() {
  const dom = document.getElementById("chart-winter-daily");
  if (!STATE.charts.winterDaily) {
    STATE.charts.winterDaily = echarts.init(dom);
  }
  const daily = STATE.winter.daily;
  const dates = daily.map((d) => d.date);

  STATE.charts.winterDaily.setOption({
    tooltip: { trigger: "axis" },
    legend: { type: "scroll", bottom: 6 },
    grid: { top: 34, left: 52, right: 58, bottom: 56 },
    xAxis: { type: "category", data: dates },
    yAxis: [
      { type: "value", name: "Neige (cm) / Sat (%)" },
      { type: "value", name: "Temp (°C) / RR (mm)" },
    ],
    series: [
      {
        name: "Hauteur neige 1 500 m (cm)",
        type: "line",
        data: daily.map((d) => d.nivo_1500_cm),
        symbol: "none",
        lineStyle: { width: 2.5, color: "#0284c7" },
        areaStyle: { color: "rgba(2, 132, 199, 0.16)" },
        markArea: {
          silent: true,
          itemStyle: { color: "rgba(148, 163, 184, 0.16)" },
          label: { position: "insideTop", color: "#334155", fontSize: 11 },
          data: [[{ xAxis: "2025-12-19", name: "Fenêtre station (19 déc.–31 mars)" }, { xAxis: "2026-03-31" }]],
        },
      },
      {
        name: "Hauteur neige 1 200 m (cm)",
        type: "line",
        data: daily.map((d) => d.nivo_1200_cm),
        symbol: "none",
        lineStyle: { width: 1.8, type: "dashed", color: "#0d9488" },
      },
      {
        name: "Satellite pistes FSCOG (%)",
        type: "scatter",
        data: daily.map((d) => d.sat_pistes_fscog_pct),
        symbolSize: 9,
        itemStyle: { color: "#7c3aed", borderColor: "#fff", borderWidth: 1.5 },
      },
      {
        name: "Précipitations RR (mm)",
        type: "bar",
        yAxisIndex: 1,
        data: daily.map((d) => d.rr),
        itemStyle: { color: "rgba(59, 130, 246, 0.35)" },
      },
      {
        name: "TX station (°C)",
        type: "line",
        yAxisIndex: 1,
        data: daily.map((d) => d.tx),
        symbol: "none",
        lineStyle: { width: 1.2, color: "#ea580c" },
      },
      {
        name: "TN station (°C)",
        type: "line",
        yAxisIndex: 1,
        data: daily.map((d) => d.tn),
        symbol: "none",
        lineStyle: { width: 1.2, color: "#1d4ed8" },
      },
    ],
  });
}

function renderPositioningAndEpisodes() {
  const pos = STATE.winter.positioning_vs_history;
  const tbody = document.querySelector("#table-positioning tbody");
  tbody.innerHTML = Object.values(pos)
    .map(
      (item) => `
      <tr>
        <td><strong>${item.label}</strong></td>
        <td><strong>${fmtNum(item.value_2025_2026, 1)}</strong></td>
        <td>P${fmtNum(item.percentile_vs_1959_2025, 0)} (${item.rank_desc_over_68 ?? "N/D"}/68)</td>
        <td>${fmtNum(item.normal_1991_2020, 1)}</td>
        <td>${fmtNum(item.mean_2016_2025, 1)}</td>
      </tr>`
    )
    .join("");

  const box = document.getElementById("episodes-list");
  const merged = [
    ...STATE.winter.snow_episodes.map((e) => ({ kind: "snow", date: e.start_date, data: e })),
    ...STATE.winter.thaw_episodes.map((e) => ({ kind: "thaw", date: e.start_date, data: e })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  if (!merged.length) {
    box.innerHTML = "<p class='card-sub'>Aucun épisode majeur détecté selon les seuils retenus.</p>";
    return;
  }

  box.innerHTML = merged
    .map((ev) => {
      const d = ev.data;
      if (ev.kind === "snow") {
        return `
          <div class="episode-item">
            <div class="episode-title">❄ Épisode neigeux : ${d.start_date} → ${d.end_date} (+${fmtNum(d.snow_gain_1500m_cm, 0)} cm à 1 500 m)</div>
            <div class="episode-meta">Pic au sol : ${fmtNum(d.peak_depth_1500m_cm, 0)} cm · RR station : ${fmtNum(d.rr_sum_mm, 1)} mm · TN min : ${fmtNum(d.tn_min_c, 1)} °C</div>
          </div>`;
      }
      return `
        <div class="episode-item thaw">
          <div class="episode-title">💧 Redoux / lessivage : ${d.start_date} → ${d.end_date} (−${fmtNum(d.snow_loss_1500m_cm, 0)} cm à 1 500 m)</div>
          <div class="episode-meta">Manteau ${fmtNum(d.depth_before_cm, 0)} → ${fmtNum(d.depth_after_cm, 0)} cm · RR : ${fmtNum(d.rr_sum_mm, 1)} mm · TX max : ${fmtNum(d.tx_max_c, 1)} °C · Écoulement : ${fmtNum(d.ecoulement_1500m_mm, 0)} mm</div>
        </div>`;
    })
    .join("");
}

function initControls() {
  document.querySelectorAll("#lt-view-switch .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      STATE.ltView = btn.dataset.view;
      document.querySelectorAll("#lt-view-switch .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderLongTermChart();
    });
  });

  document.querySelectorAll("#hov-source-switch .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      STATE.hovSource = btn.dataset.hov;
      document.querySelectorAll("#hov-source-switch .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderHovmoller();
    });
  });

  document.querySelectorAll("#basemap-switch .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      STATE.basemap = btn.dataset.base;
      document.querySelectorAll("#basemap-switch .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      if (STATE.map) {
        STATE.mapReady = false;
        STATE.map.setStyle(buildMapStyle(STATE.basemap));
      }
    });
  });

  const slider = document.getElementById("sat-slider");
  slider.addEventListener("input", () => updateSatelliteFrame(Number(slider.value)));
  document.getElementById("btn-prev-date").addEventListener("click", () => updateSatelliteFrame(STATE.satIndex - 1));
  document.getElementById("btn-next-date").addEventListener("click", () => updateSatelliteFrame(STATE.satIndex + 1));

  const playBtn = document.getElementById("btn-play");
  playBtn.addEventListener("click", () => {
    if (STATE.playTimer) {
      clearInterval(STATE.playTimer);
      STATE.playTimer = null;
      playBtn.textContent = "▶";
    } else {
      playBtn.textContent = "⏸";
      STATE.playTimer = setInterval(() => {
        const next = (STATE.satIndex + 1) % STATE.satFrames.length;
        updateSatelliteFrame(next);
      }, 1100);
    }
  });

  window.addEventListener("resize", () => {
    Object.values(STATE.charts).forEach((ch) => ch?.resize());
    STATE.map?.resize();
  });
}

async function bootstrap() {
  initTabs();
  initControls();
  try {
    const [longTerm, winter, pistes] = await Promise.all([
      fetchJson("data/long_term.json"),
      fetchJson("data/winter_2025_2026.json"),
      fetchJson("data/pistes.geojson"),
    ]);
    STATE.longTerm = longTerm;
    STATE.winter = winter;
    STATE.pistes = pistes;
    STATE.satFrames = winter.satellite_dates.filter((r) => Boolean(r.overlay_url));

    // Positionner le curseur initial sur la date hivernale la plus enneigée disponible
    let bestIdx = -1;
    let bestSnow = -1;
    STATE.satFrames.forEach((f, idx) => {
      const snow = f.pistes_30m.fscog_mean_pct ?? -1;
      if (f.in_commercial_window && snow > bestSnow) {
        bestSnow = snow;
        bestIdx = idx;
      }
    });
    if (bestIdx < 0) {
      STATE.satFrames.forEach((f, idx) => {
        const snow = f.pistes_30m.fscog_mean_pct ?? -1;
        if (snow > bestSnow) {
          bestSnow = snow;
          bestIdx = idx;
        }
      });
    }
    STATE.satIndex = bestIdx >= 0 ? bestIdx : 0;
    const slider = document.getElementById("sat-slider");
    slider.max = String(Math.max(0, STATE.satFrames.length - 1));
    slider.value = String(STATE.satIndex);

    renderHeaderMeta();
    renderLongTermKpis();
    renderLongTermChart();
    renderHovmoller();
    renderNormalsTable();

    renderWinterKpis();
    renderWinterDailyChart();
    renderPositioningAndEpisodes();
    updateSatelliteFrame(STATE.satIndex);
    if (document.getElementById("tab-winter-2025-2026").classList.contains("active")) {
      ensureMap();
    }
  } catch {
    showLoadError(
      "Impossible de charger les données de l'observatoire. Lancez un serveur HTTP local dans poc/Esperou/web (ex. python -m http.server 8000) après avoir exécuté le pipeline."
    );
  }
}

bootstrap();
