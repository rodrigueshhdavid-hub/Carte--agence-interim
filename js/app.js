{
  const SECTEURS = {
    "BTP": "#e0731d",
    "Industrie": "#5b6b7a",
    "Logistique": "#0b7fb3",
    "Transport": "#2b4fa8",
    "Tertiaire": "#7a4fb3",
    "Santé / Médico-social": "#c0262d",
    "Hôtellerie-restauration": "#c79a00",
    "Commerce / Vente": "#d0428a",
    "Agriculture / Agroalimentaire": "#3f8f3a",
    "Nettoyage / Propreté": "#1aa39a",
    "Autre": "#888888"
  };
  const STATUTS = ["Partenaire actif", "Contacté", "À contacter", "Inactif"];
  const KEY = "carte-agences-interim-v1";

  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const colorOf = a => SECTEURS[(a.secteurs || [])[0]] || SECTEURS.Autre;
  const toast = msg => { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2600); };

  // ---------- Stockage ----------
  let agences = [];
  const load = () => {
    try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) {}
    return null;
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(agences)); } catch (e) { toast("Sauvegarde locale impossible : pensez à exporter."); } };
  const firstVisit = load() === null;
  agences = load() ?? (window.AGENCES_TERRITOIRE || window.AGENCES_DEMO || []).map(a => ({...a}));
  // Met à jour les exemples non modifiés vers la dernière version (sans toucher aux vraies agences).
  { const demos = new Map((window.AGENCES_DEMO || []).map(a => [a.id, a]));
    agences = agences.map(a => a.demo && demos.has(a.id) ? {...demos.get(a.id)} : a); }

  // ---------- Carte ----------
  // Territoire : bassin Valence – Romans-sur-Isère (Drôme)
  const TERRITOIRE = L.latLngBounds([44.86, 4.80], [45.10, 5.12]);
  const map = L.map("map", { zoomControl: true }).fitBounds(TERRITOIRE);
  const Home = L.Control.extend({ options: { position: "topleft" }, onAdd() {
    const b = L.DomUtil.create("button", "home-btn");
    b.type = "button"; b.title = "Recentrer sur Valence – Romans"; b.setAttribute("aria-label", b.title); b.textContent = "⌂";
    L.DomEvent.disableClickPropagation(b); b.onclick = () => map.fitBounds(TERRITOIRE); return b;
  }});
  new Home().addTo(map);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a>'
  }).addTo(map);
  const layer = L.layerGroup().addTo(map);
  const markers = new Map();

  const icon = c => L.divIcon({ className: "", html: `<div class="pin" style="background:${c}"></div>`, iconSize: [22, 22], iconAnchor: [11, 22], popupAnchor: [0, -22] });

  const popupHtml = a => `<div class="pop">
    <h3>${esc(a.nom)}</h3>
    ${a.enseigne ? `<p><b>${esc(a.enseigne)}</b></p>` : ""}
    ${a.adresse ? `<p>${esc(a.adresse)}</p>` : ""}
    <p>${(a.secteurs || []).map(s => `<span class="badge">${esc(s)}</span>`).join("")}</p>
    ${a.metiers ? `<p><b>Métiers :</b> ${esc(a.metiers)}</p>` : ""}
    ${a.prerequis ? `<p><b>Prérequis :</b> ${esc(a.prerequis)}</p>` : ""}
    <p><b>Statut :</b> ${esc(a.statut || "")}${a.rayon ? ` · zone ${esc(a.rayon)} km` : ""}</p>
    ${a.contact ? `<p><b>Contact :</b> ${esc(a.contact)}</p>` : ""}
    ${a.tel ? `<p>Tél. ${esc(a.tel)}</p>` : ""}
    ${a.email ? `<p>${esc(a.email)}</p>` : ""}
    ${a.notes ? `<p><i>${esc(a.notes)}</i></p>` : ""}
    <p><button data-edit="${esc(a.id)}">Modifier</button></p>
  </div>`;

  // ---------- Filtres ----------
  const fS = $("#fSecteur"), fT = $("#fStatut"), q = $("#q"), fZ = $("#fZones");
  fS.insertAdjacentHTML("beforeend", Object.keys(SECTEURS).map(s => `<option>${esc(s)}</option>`).join(""));
  fT.insertAdjacentHTML("beforeend", STATUTS.map(s => `<option>${esc(s)}</option>`).join(""));
  $("#legend").innerHTML = "<b>Secteur principal</b>" + Object.entries(SECTEURS).map(([s, c]) => `<div><span class="dot" style="background:${c}"></span>${esc(s)}</div>`).join("");

  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const visible = () => {
    const t = norm(q.value.trim());
    return agences.filter(a =>
      (!fS.value || (a.secteurs || []).includes(fS.value)) &&
      (!fT.value || a.statut === fT.value) &&
      (!t || norm([a.nom, a.enseigne, a.adresse, a.metiers, a.contact, a.notes, a.prerequis, (a.secteurs || []).join(" ")].join(" ")).includes(t)));
  };

  // ---------- Rendu ----------
  let selected = null;
  const render = (fit = false) => {
    const vis = visible();
    layer.clearLayers(); markers.clear();
    for (const a of vis) {
      if (!isFinite(a.lat) || !isFinite(a.lng) || a.lat === "" || a.lng === "") continue;
      const ll = [+a.lat, +a.lng], c = colorOf(a);
      if (fZ.checked && +a.rayon > 0) L.circle(ll, { radius: +a.rayon * 1000, color: c, weight: 1, fillOpacity: .08 }).addTo(layer);
      const m = L.marker(ll, { icon: icon(c), title: a.nom }).bindPopup(popupHtml(a)).addTo(layer);
      m.on("click", () => select(a.id, false));
      markers.set(a.id, m);
    }
    const list = $("#list");
    list.innerHTML = vis.length ? vis.map(a => `<li class="card${a.id === selected ? " on" : ""}" style="--c:${colorOf(a)}" data-id="${esc(a.id)}" tabindex="0">
        <h3>${esc(a.nom)}</h3>
        <p>${esc(a.adresse || "Adresse non renseignée")}</p>
        <p>${(a.secteurs || []).map(s => `<span class="badge">${esc(s)}</span>`).join("")}<span class="badge">${esc(a.statut || "")}</span>${a.demo ? '<span class="badge demo">exemple</span>' : ""}${!isFinite(parseFloat(a.lat)) ? '<span class="badge">non localisée</span>' : ""}</p>
      </li>`).join("")
      : `<li class="empty">${agences.length ? "Aucune agence ne correspond aux filtres." : "Aucune agence pour l'instant.<br>Cliquez sur « + Ajouter une agence » ou chargez les exemples (menu Données)."}</li>`;

    const nbSect = new Set(agences.flatMap(a => a.secteurs || [])).size;
    const actifs = agences.filter(a => a.statut === "Partenaire actif").length;
    const relance = agences.filter(a => a.statut === "À contacter").length;
    $("#stats").innerHTML = [[agences.length, "agences"], [actifs, "partenaires actifs"], [relance, "à contacter"], [nbSect, "secteurs couverts"]]
      .map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join("");

    if (fit && markers.size) map.fitBounds(L.featureGroup([...markers.values()]).getBounds().pad(0.3), { maxZoom: 13 });
  };

  const select = (id, fly = true) => {
    selected = id;
    document.querySelectorAll(".card").forEach(c => c.classList.toggle("on", c.dataset.id === id));
    const m = markers.get(id);
    if (m && fly) { map.setView(m.getLatLng(), Math.max(map.getZoom(), 12)); m.openPopup(); }
    const card = document.querySelector(`.card[data-id="${CSS.escape(id)}"]`);
    if (card && !fly) card.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  $("#list").addEventListener("click", e => { const c = e.target.closest(".card"); if (c) select(c.dataset.id); });
  $("#list").addEventListener("dblclick", e => { const c = e.target.closest(".card"); if (c) openForm(c.dataset.id); });
  $("#list").addEventListener("keydown", e => { const c = e.target.closest(".card"); if (c && e.key === "Enter") openForm(c.dataset.id); });
  map.on("popupopen", e => { const b = e.popup.getElement().querySelector("[data-edit]"); if (b) b.onclick = () => openForm(b.dataset.edit); });
  [q, fS, fT, fZ].forEach(el => el.addEventListener("input", () => render()));

  // ---------- Formulaire ----------
  const dlg = $("#dlg"), form = $("#form");
  form.statut.innerHTML = STATUTS.map(s => `<option>${esc(s)}</option>`).join("");
  $("#secteurs").innerHTML = Object.keys(SECTEURS).map(s => `<label><input type="checkbox" name="secteur" value="${esc(s)}"> ${esc(s)}</label>`).join("");
  let editing = null;

  const openForm = id => {
    editing = id ? agences.find(a => a.id === id) : null;
    const a = editing || { rayon: 15, statut: "À contacter", secteurs: [] };
    form.reset();
    $("#dlgTitle").textContent = editing ? "Modifier l'agence" : "Nouvelle agence";
    for (const k of ["nom","enseigne","adresse","lat","lng","metiers","rayon","statut","contact","tel","email","dernierContact","prerequis","notes"]) form[k].value = a[k] ?? "";
    form.querySelectorAll("[name=secteur]").forEach(cb => cb.checked = (a.secteurs || []).includes(cb.value));
    $("#btnDel").hidden = !editing; $("#formErr").textContent = ""; $("#geoState").textContent = "";
    if (!dlg.open) dlg.showModal();
  };

  form.addEventListener("submit", e => {
    e.preventDefault();
    const d = Object.fromEntries(["nom","enseigne","adresse","lat","lng","metiers","rayon","statut","contact","tel","email","dernierContact","prerequis","notes"].map(k => [k, form[k].value.trim()]));
    d.secteurs = [...form.querySelectorAll("[name=secteur]:checked")].map(c => c.value);
    if (!d.nom) { $("#formErr").textContent = "Le nom de l'agence est obligatoire."; return; }
    const lat = parseFloat(String(d.lat).replace(",", ".")), lng = parseFloat(String(d.lng).replace(",", "."));
    if ((d.lat || d.lng) && (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)) { $("#formErr").textContent = "Coordonnées invalides."; return; }
    d.lat = isFinite(lat) ? lat : ""; d.lng = isFinite(lng) ? lng : ""; d.rayon = +d.rayon || 0;
    if (editing) { Object.assign(editing, d); delete editing.demo; }
    else agences.push({ id: "a-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...d });
    save(); dlg.close(); render(); toast("Agence enregistrée.");
    const id = editing ? editing.id : agences[agences.length - 1].id; select(id);
  });
  $("#btnCancel").onclick = () => dlg.close();
  let pendingDelete = false;
  $("#btnDel").onclick = () => {
    if (!pendingDelete) { pendingDelete = true; $("#btnDel").textContent = "Confirmer la suppression"; setTimeout(() => { pendingDelete = false; $("#btnDel").textContent = "Supprimer"; }, 3000); return; }
    agences = agences.filter(a => a !== editing); save(); dlg.close(); render(); toast("Agence supprimée.");
  };

  // Géocodage : Géoplateforme IGN (Base Adresse Nationale), puis Nominatim (OpenStreetMap) en secours.
  const geocode = async adr => {
    try {
      const r = await fetch("https://data.geopf.fr/geocodage/search?limit=1&q=" + encodeURIComponent(adr));
      const f = (await r.json()).features?.[0];
      if (f && f.properties.score > 0.4) return { lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], label: f.properties.label, fast: true };
    } catch (e) {}
    const r = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=fr&accept-language=fr&q=" + encodeURIComponent(adr));
    const j = await r.json();
    return j.length ? { lat: +j[0].lat, lng: +j[0].lon, label: j[0].display_name } : null;
  };
  $("#btnGeo").onclick = async () => {
    const adr = form.adresse.value.trim(); if (!adr) { $("#geoState").textContent = "Saisissez d'abord une adresse."; return; }
    $("#geoState").textContent = "Recherche…";
    try {
      const g = await geocode(adr);
      if (!g) { $("#geoState").textContent = "Adresse introuvable : placez l'agence sur la carte."; return; }
      form.lat.value = g.lat.toFixed(5); form.lng.value = g.lng.toFixed(5);
      $("#geoState").textContent = "Trouvé : " + g.label;
    } catch (err) { $("#geoState").textContent = "Service de localisation indisponible : placez l'agence sur la carte."; }
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let geocoding = false;
  const geocodeAll = async () => {
    if (geocoding) return; geocoding = true;
    const todo = agences.filter(a => a.adresse && !isFinite(parseFloat(a.lat)));
    let ok = 0, ko = 0;
    for (const [i, a] of todo.entries()) {
      toast(`Localisation ${i + 1}/${todo.length} : ${a.nom}`);
      try { const g = await geocode(a.adresse); a._fast = !!(g && g.fast); if (g) { a.lat = +g.lat.toFixed(5); a.lng = +g.lng.toFixed(5); ok++; } else ko++; }
      catch (e) { ko++; }
      { const f = a._fast; delete a._fast; await sleep(f ? 150 : 1100); }
    }
    geocoding = false; save(); render(true);
    toast(todo.length ? `${ok} agence(s) localisée(s)${ko ? `, ${ko} à placer à la main` : ""}.` : "Toutes les agences sont déjà localisées.");
  };

  let picking = false;
  $("#btnPick").onclick = () => { picking = true; dlg.close(); $("#pickHint").hidden = false; };
  $("#cancelPick").onclick = () => { picking = false; $("#pickHint").hidden = true; dlg.showModal(); };
  map.on("click", e => {
    if (!picking) return;
    picking = false; $("#pickHint").hidden = true;
    form.lat.value = e.latlng.lat.toFixed(5); form.lng.value = e.latlng.lng.toFixed(5);
    $("#geoState").textContent = "Position placée sur la carte.";
    dlg.showModal();
  });

  // ---------- Menu données ----------
  const menu = $("#menu"), btnMenu = $("#btnMenu");
  btnMenu.onclick = () => { menu.hidden = !menu.hidden; btnMenu.setAttribute("aria-expanded", String(!menu.hidden)); };
  document.addEventListener("click", e => { if (!menu.hidden && !menu.contains(e.target) && e.target !== btnMenu) { menu.hidden = true; btnMenu.setAttribute("aria-expanded", "false"); } });

  const download = (name, text, type) => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const COLS = ["nom","enseigne","adresse","lat","lng","secteurs","metiers","rayon","statut","contact","tel","email","dernierContact","prerequis","notes"];
  const csv = () => "﻿" + [COLS.join(";"), ...agences.map(a => COLS.map(k => {
    const v = k === "secteurs" ? (a.secteurs || []).join(", ") : (a[k] ?? "");
    return `"${String(v).replace(/"/g, '""')}"`;
  }).join(";"))].join("\r\n");

  let pendingClear = false;
  menu.addEventListener("click", e => {
    const act = e.target.dataset.act; if (!act) return;
    if (act === "export-json") download(`agences-interim-${today()}.json`, JSON.stringify(agences, null, 2), "application/json");
    if (act === "export-csv") download(`agences-interim-${today()}.csv`, csv(), "text/csv;charset=utf-8");
    if (act === "territoire") {
      const have = new Set(agences.map(a => a.id)); let n = 0;
      (window.AGENCES_TERRITOIRE || []).forEach(a => { if (!have.has(a.id)) { agences.push({...a}); n++; } });
      save(); render(true); toast(`${n} agence(s) ajoutée(s).`); if (n) geocodeAll();
    }
    if (act === "geocode") geocodeAll();
    if (act === "demo") {
      const have = new Set(agences.map(a => a.id));
      (window.AGENCES_DEMO || []).forEach(a => { if (!have.has(a.id)) agences.push({...a}); });
      save(); render(true); toast("Exemples chargés (fictifs).");
    }
    if (act === "clear") {
      if (!pendingClear) { pendingClear = true; e.target.textContent = "Cliquez encore pour confirmer"; setTimeout(() => { pendingClear = false; e.target.textContent = "Tout effacer"; }, 3000); return; }
      agences = []; save(); render(); toast("Toutes les agences ont été effacées.");
    }
    if (act !== "clear") { menu.hidden = true; btnMenu.setAttribute("aria-expanded", "false"); }
  });

  $("#fileImport").addEventListener("change", async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!Array.isArray(data)) throw new Error();
      const byId = new Map(agences.map(a => [a.id, a]));
      let n = 0;
      for (const a of data) {
        if (!a || typeof a.nom !== "string") continue;
        const clean = { ...a, id: String(a.id || "a-" + Math.random().toString(36).slice(2, 10)), secteurs: Array.isArray(a.secteurs) ? a.secteurs.map(String) : [] };
        byId.set(clean.id, clean); n++;
      }
      agences = [...byId.values()]; save(); render(true); toast(`${n} agence(s) importée(s).`);
    } catch (err) { toast("Fichier invalide : un export JSON de cette carte est attendu."); }
    e.target.value = ""; menu.hidden = true;
  });

  $("#btnAdd").onclick = () => openForm(null);

  render(true);
  if (firstVisit && agences.some(a => a.adresse && !isFinite(parseFloat(a.lat)))) geocodeAll();
}
