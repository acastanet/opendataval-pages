/* global L */
"use strict";

const COL = [44.2047302, 3.51480553];
const PRAIRIE_ESSAI = "5584738";
const RAYON_M = 10_000;
const WFS = "https://data.geopf.fr/wfs/ows";
const SATELLITE = "https://earth-search.aws.element84.com/v1/search";
const lire = id => document.getElementById(id);
const number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const status = lire("message-carte");

if (typeof L === "undefined") {
  status.textContent = "La carte n’a pas pu être chargée. Vérifie ta connexion puis recharge la page.";
} else {
  demarrerCarte();
}

function demarrerCarte() {
  function tuiles(layer, format, matrix, options = {}) {
    const url = "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0" +
      "&STYLE=normal&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}" +
      "&LAYER=" + layer + "&FORMAT=" + format + "&TILEMATRIXSET=" + matrix;
    return L.tileLayer(url, { maxZoom: 19, ...options });
  }

  const map = L.map("map", { zoomControl: false, minZoom: 9, maxZoom: 19 }).setView(COL, 11);
  const bases = {
    plan: tuiles("GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2", "image/png", "PM_0_19", { attribution: "Plan IGN" }),
    photo: tuiles("ORTHOIMAGERY.ORTHOPHOTOS", "image/jpeg", "PM_0_19", { attribution: "Photo aérienne IGN" }),
  };
  let base = bases.plan.addTo(map);
  const prairies = tuiles("IGNF_RPG_PRAIRIES-PERMANENTES_2025", "image/png", "PM_6_16", {
    opacity: 0.6, maxNativeZoom: 16, attribution: "Prairies RPG 2025 · IGN",
  }).addTo(map);
  const circle = L.circle(COL, {
    radius: RAYON_M, color: "#234c36", weight: 2, dashArray: "7 6", fill: false, interactive: false,
  }).addTo(map);
  L.circleMarker(COL, {
    radius: 6, weight: 2, color: "white", fillColor: "#254e3b", fillOpacity: 1, interactive: false,
  }).bindTooltip("Col de Perjuret", { permanent: true, direction: "bottom", className: "map-label" }).addTo(map);
  L.circleMarker([44.20955, 3.4966], {
    radius: 5, weight: 2, color: "white", fillColor: "#a54c21", fillOpacity: 1, interactive: false,
  }).bindTooltip("Prairie d’essai", { permanent: true, direction: "left", className: "map-label" }).addTo(map);
  L.control.zoom({ zoomInTitle: "Agrandir la carte", zoomOutTitle: "Réduire la carte" }).addTo(map);
  L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);
  const zoomRayon = () => map.fitBounds(circle.getBounds(), { padding: [16, 16], animate: false });
  zoomRayon();
  map.setMaxBounds(circle.getBounds().pad(0.45));

  let mode = "prairie";
  let corner;
  let firstPoint;
  let selection;
  let contour;
  let recherche;
  let inventaire;
  const centre = L.latLng(COL);
  const inRange = point => centre.distanceTo(point) <= RAYON_M;

  function consigne() {
    lire("consigne").textContent = mode === "prairie"
      ? "Clique sur une prairie indiquée en jaune."
      : corner ? "Clique sur le coin opposé pour terminer le rectangle."
        : "Clique sur un premier coin, puis sur le coin opposé.";
  }

  function resetCorner() {
    if (firstPoint) firstPoint.remove();
    firstPoint = undefined;
    corner = undefined;
  }

  function setMode(value) {
    recherche?.abort();
    resetCorner();
    mode = value;
    document.querySelector(`input[name="mode"][value="${mode}"]`).checked = true;
    map.getContainer().classList.toggle("trace", mode === "rectangle");
    status.textContent = "";
    consigne();
  }

  function setSelection(feature, hectares) {
    const bounds = L.geoJSON(feature).getBounds();
    const distance = centre.distanceTo(bounds.getCenter()) / 1000;
    const pilot = feature.properties.num_parcel === PRAIRIE_ESSAI;
    selection = feature;
    contour?.remove();
    contour = L.geoJSON(feature, {
      interactive: false,
      style: { color: "#a3481e", weight: 3, fillColor: "#ffc66a", fillOpacity: 0.35 },
    }).addTo(map);
    lire("nom-zone").textContent = feature.properties.nom;
    lire("detail-zone").textContent = `${number.format(hectares)} ha · Centre à ${number.format(distance)} km du col`;
    lire("etat-etude").textContent = pilot
      ? "Résultats 2018–2026 disponibles sur cette prairie d’essai."
      : "Le suivi de l’herbe reste à calculer pour cette zone.";
    lire("voir-etude").hidden = !pilot;
    document.querySelector(".selection").hidden = false;
    status.textContent = "";
    compterDates(bounds);
  }

  async function compterDates(bounds) {
    inventaire?.abort();
    const controller = new AbortController();
    inventaire = controller;
    const target = lire("couverture-zone");
    target.textContent = "Recherche des passages satellites de 2026…";
    const url = new URL(SATELLITE);
    url.search = new URLSearchParams({
      collections: "sentinel-2-l2a",
      bbox: bounds.toBBoxString(),
      datetime: "2026-03-01T00:00:00Z/2026-10-31T23:59:59Z",
      limit: "100",
      fields: "+properties.datetime,-assets,-geometry,-links",
    });
    const dates = new Set();
    try {
      let next = url.href;
      while (next) {
        const response = await fetch(next, { signal: controller.signal });
        if (!response.ok) throw new Error("Catalogue satellite indisponible");
        const page = await response.json();
        for (const scene of page.features) {
          const day = scene.properties?.datetime?.slice(0, 10);
          if (day) dates.add(day);
        }
        next = page.links.find(link => link.rel === "next")?.href;
      }
      if (controller.signal.aborted) return;
      target.textContent = dates.size
        ? `${dates.size} dates au catalogue satellite dans le secteur en 2026. La présence de nuages reste à vérifier.`
        : "Aucun passage satellite trouvé dans ce secteur de mars à octobre 2026.";
    } catch (error) {
      if (!controller.signal.aborted) target.textContent = "Le catalogue satellite est momentanément indisponible.";
    }
  }

  async function choisirPrairie(point, pilot = false) {
    recherche?.abort();
    const controller = new AbortController();
    recherche = controller;
    const url = new URL(WFS);
    const condition = pilot
      ? `num_parcel = '${PRAIRIE_ESSAI}'`
      : `INTERSECTS(geom, SRID=4326;POINT (${point.lng.toFixed(8)} ${point.lat.toFixed(8)}))`;
    url.search = new URLSearchParams({
      service: "WFS", version: "2.0.0", request: "GetFeature",
      typeNames: "IGNF_RPG_PRAIRIES-PERMANENTES_2025:prairies_permanentes",
      srsName: "EPSG:4326", outputFormat: "application/json",
      CQL_FILTER: condition, sortBy: "surf_parc A,num_parcel A", count: "20",
    });
    status.textContent = "Recherche du contour de la prairie…";
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error("Service IGN indisponible");
      const collection = await response.json();
      if (controller.signal.aborted) return;
      const candidates = collection.features.filter(feature => {
        const geometry = feature.geometry;
        const rings = geometry.type === "MultiPolygon" ? geometry.coordinates.flat() : geometry.coordinates;
        return rings.every(ring => ring.every(([lng, lat]) => inRange(L.latLng(lat, lng))));
      });
      const match = candidates[0];
      if (!match) {
        status.textContent = collection.features.length
          ? "Cette prairie déborde du rayon. Tu peux tracer un rectangle dans la partie à étudier."
          : "Aucune prairie déclarée à cet endroit. Tu peux essayer à côté ou tracer un rectangle.";
        return;
      }
      const { num_parcel, surf_parc, code_cultu } = match.properties;
      setSelection({
        type: "Feature",
        geometry: match.geometry,
        properties: {
          nom: pilot || num_parcel === PRAIRIE_ESSAI ? "Prairie d’essai de Gatuzières" : `Prairie ${num_parcel}`,
          num_parcel, surf_parc, code_cultu, source: "IGN RPG", source_millesime: 2025,
          rayon_etude_km: 10,
        },
      }, surf_parc);
      if (pilot) map.fitBounds(contour.getBounds(), { padding: [48, 48], maxZoom: 16, animate: false });
    } catch (error) {
      if (!controller.signal.aborted) status.textContent = "Le service des prairies IGN est momentanément indisponible.";
    }
  }

  function choisirRectangle(point) {
    if (!corner) {
      corner = point;
      firstPoint = L.circleMarker(point, { radius: 5, color: "#a3481e", interactive: false }).addTo(map);
      status.textContent = "";
      consigne();
      return;
    }
    const bounds = L.latLngBounds(corner, point);
    if (bounds.getNorth() === bounds.getSouth() || bounds.getEast() === bounds.getWest()) {
      status.textContent = "Choisis un coin opposé qui donne une surface au rectangle.";
      return;
    }
    if (![bounds.getNorthEast(), bounds.getSouthWest(), bounds.getNorthWest(), bounds.getSouthEast()].every(inRange)) {
      status.textContent = "Les quatre coins doivent être dans le rayon de 10 km.";
      return;
    }
    const rad = Math.PI / 180;
    const hectares = 6371000 ** 2 * rad * (bounds.getEast() - bounds.getWest()) *
      (Math.sin(rad * bounds.getNorth()) - Math.sin(rad * bounds.getSouth())) / 10_000;
    const feature = L.rectangle(bounds).toGeoJSON(8);
    feature.properties = { nom: "Rectangle d’étude", source: "Tracé manuel", surface_ha: hectares, rayon_etude_km: 10 };
    resetCorner();
    consigne();
    setSelection(feature, hectares);
  }

  map.on("click", ({ latlng }) => {
    if (!inRange(latlng)) {
      status.textContent = "Le point choisi est hors du rayon de 10 km.";
      return;
    }
    if (mode === "rectangle") choisirRectangle(latlng);
    else choisirPrairie(latlng);
  });
  map.getContainer().addEventListener("keydown", event => {
    if (event.target !== map.getContainer() || event.key !== "Enter") return;
    event.preventDefault();
    map.fire("click", { latlng: map.getCenter() });
  });
  map.getContainer().title = "Au clavier, déplace la carte et appuie sur Entrée pour choisir son centre.";
  document.querySelectorAll('input[name="fond"]').forEach(input => input.addEventListener("change", () => {
    base.remove();
    base = bases[input.value].addTo(map);
    prairies.bringToFront();
  }));
  document.querySelectorAll('input[name="mode"]').forEach(input => input.addEventListener("change", () => setMode(input.value)));
  lire("vue-rayon").addEventListener("click", zoomRayon);
  lire("prairie-essai").addEventListener("click", () => {
    setMode("prairie");
    choisirPrairie(undefined, true);
  });
  lire("effacer").addEventListener("click", () => {
    recherche?.abort();
    inventaire?.abort();
    resetCorner();
    contour?.remove();
    selection = undefined;
    document.querySelector(".selection").hidden = true;
    status.textContent = "";
    consigne();
  });
  lire("export").addEventListener("click", () => {
    if (!selection) return;
    const blob = new Blob([JSON.stringify({ type: "FeatureCollection", features: [selection] }, null, 2) + "\n"],
      { type: "application/geo+json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "zone-etude.geojson";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  });
  document.querySelectorAll(".workspace [disabled]").forEach(control => { control.disabled = false; });
  status.textContent = "";
  consigne();
}
