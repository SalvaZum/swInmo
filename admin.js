// =============================================
//  admin.js — Panel de Administración
//  Imágenes: Cloudinary (sin Firebase Storage)
// =============================================

// ─── FIREBASE ────────────────────────────────────────────────────────────────
const db   = firebase.firestore();
const auth = firebase.auth();

// ─── CLOUDINARY CONFIG ───────────────────────────────────────────────────────
const CLOUDINARY_CLOUD  = "dppc1fcea";
const CLOUDINARY_PRESET = "inmobiliaria_upload"; // Upload Preset → Unsigned
const CLOUDINARY_URL       = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`;
const CLOUDINARY_VIDEO_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/video/upload`;

// ─── CAMPOS DINÁMICOS POR TIPO ────────────────────────────────────────────────
const FIELDS_BY_TYPE = {
  CASA: [
    { id: "surface_lot",     label: "Superficie del lote (m²)",    type: "number" },
    { id: "surface_covered", label: "Superficie cubierta (m²)",    type: "number" },
    { id: "bedrooms",        label: "Dormitorios",                  type: "number" },
    { id: "bathrooms",       label: "Baños",                        type: "number" },
    { id: "garage",          label: "Cochera",                      type: "checkbox" },
    { id: "pool",            label: "Pileta",                       type: "checkbox" },
    { id: "bbq",             label: "Quincho",                type: "checkbox" },
    { id: "patio",           label: "Patio",                        type: "checkbox" },
    { id: "other",            label: "Otros",              type: "text" },
  ],
  FINCA: [
    { id: "surface_lot",     label: "Superficie del lote (m²)",    type: "number" },
    { id: "surface_covered", label: "Superficie cubierta (m²)",    type: "number" },
    { id: "bedrooms",        label: "Dormitorios",                  type: "number" },
    { id: "bathrooms",       label: "Baños",                        type: "number" },
    { id: "garage",          label: "Cochera",                      type: "checkbox" },
    { id: "pool",            label: "Pileta",                       type: "checkbox" },
    { id: "patio",           label: "Patio",                        type: "checkbox" },
    { id: "other",            label: "Otros",              type: "text" },
  ],
  LOTE: [
    { id: "surface_lot",     label: "Superficie (m²)",             type: "number" },
    { id: "lot_measures",    label: "Medidas (ej: 10x50)",          type: "text" },
    { id: "other",            label: "Otros",              type: "text" },
  ],
  DEPARTAMENTO: [
    { id: "surface_covered", label: "Superficie cubierta (m²)",    type: "number" },
    { id: "bedrooms",        label: "Dormitorios",                  type: "number" },
    { id: "bathrooms",       label: "Baños",                        type: "number" },
    { id: "balcony",         label: "Balcón",                       type: "checkbox" },
    { id: "garage",          label: "Cochera",                      type: "checkbox" },
    { id: "amenities",       label: "Amenities",                    type: "checkbox" },
    { id: "other",            label: "Otros",              type: "text" },
  ],
  LOCAL_COMERCIAL: [
    { id: "surface_lot",     label: "Superficie (m²)",             type: "number" },
    { id: "front_width",     label: "Frente (m)",                   type: "number" },
    { id: "bathrooms",       label: "Baño",                         type: "checkbox" },
    { id: "deposit",         label: "Depósito",                     type: "checkbox" },
    { id: "other",            label: "Otros",              type: "text" },
  ],
  GALPON: [
    { id: "surface_lot",     label: "Superficie lote (m²)",        type: "number" },
    { id: "surface_covered", label: "Superficie cubierta (m²)",    type: "number" },
    { id: "height",          label: "Altura (m)",                   type: "number" },
    { id: "offices",         label: "Oficinas",                     type: "checkbox" },
    { id: "bathrooms",       label: "Baños",                        type: "number" },
    { id: "garage",          label: "Cochera",                      type: "checkbox" },
    { id: "other",            label: "Otros",              type: "text" },
  ],
  OFICINA: [
    { id: "surface_covered", label: "Superficie (m²)",             type: "number" },
    { id: "ambientes",       label: "Ambientes",                    type: "number" },
    { id: "bathrooms",       label: "Baños",                        type: "number" },
    { id: "garage",          label: "Cochera",                      type: "checkbox" },
    { id: "other",            label: "Otros",              type: "text" },
  ],
  CASONA: [
    { id: "surface_lot",     label: "Superficie del lote (m²)",    type: "number" },
    { id: "surface_covered", label: "Superficie cubierta (m²)",    type: "number" },
    { id: "bedrooms",        label: "Dormitorios",                  type: "number" },
    { id: "bathrooms",       label: "Baños",                        type: "number" },
    { id: "garage",          label: "Cochera",                      type: "checkbox" },
    { id: "pool",            label: "Pileta",                       type: "checkbox" },
    { id: "bbq",             label: "Quincho",                type: "checkbox" },
    { id: "patio",           label: "Patio",                        type: "checkbox" },
    { id: "other",            label: "Otros",              type: "text" },
  ],
  DUPLEX: [
    { id: "surface_lot",     label: "Superficie del lote (m²)",    type: "number" },
    { id: "surface_covered", label: "Superficie cubierta (m²)",    type: "number" },
    { id: "bedrooms",        label: "Dormitorios",                  type: "number" },
    { id: "bathrooms",       label: "Baños",                        type: "number" },
    { id: "garage",          label: "Cochera",                      type: "checkbox" },
    { id: "pool",            label: "Pileta",                       type: "checkbox" },
    { id: "bbq",             label: "Quincho",                type: "checkbox" },
    { id: "patio",           label: "Patio",                        type: "checkbox" },
    { id: "other",            label: "Otros",              type: "text" },
  ],
};

// ─── ESTADO ───────────────────────────────────────────────────────────────────
let editingId      = null;  // null = nueva propiedad | string = editar existente
let uploadedImages = [];    // URLs de Cloudinary ya subidas
let uploadedVideo  = null;  // URL de Cloudinary del video (o null)
let allAdminProps  = [];    // caché de propiedades para la tabla

// ─── MAPA PICKER ──────────────────────────────────────────────────────────────
let pickerMap    = null;   // instancia Leaflet del mapa picker
let pickerMarker = null;   // marcador arrastrable
let geocodeTimer = null;   // debounce para sugerencias
const CORDOBA_CENTER = [-31.4135, -64.1811];

// ─── INIT ─────────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  checkAuth();
  loadPropertiesTable();
  initTypeListener();
  initImageUpload();
  initVideoUpload();
  initForm();
  initLoginForm();
  // ⚠️ initLocationPicker() ya NO se llama aquí.
  // Se llama de forma lazy en newProperty() y editProperty().
});

// ─── AUTH ─────────────────────────────────────────────────────────────────────
function checkAuth() {
  auth.onAuthStateChanged(user => {
    if (user) {
      document.getElementById("auth-screen").style.display = "none";
      document.getElementById("admin-panel").style.display = "block";
      document.getElementById("user-email").textContent    = user.email;
    } else {
      document.getElementById("auth-screen").style.display = "flex";
      document.getElementById("admin-panel").style.display = "none";
    }
  });
}

function initLoginForm() {
  document.getElementById("login-form").addEventListener("submit", async e => {
    e.preventDefault();
    const email = document.getElementById("login-email").value;
    const pass  = document.getElementById("login-pass").value;
    const errEl = document.getElementById("login-error");
    errEl.textContent = "";
    try {
      await auth.signInWithEmailAndPassword(email, pass);
    } catch {
      errEl.textContent = "Email o contraseña incorrectos.";
    }
  });
}

function logout() { auth.signOut(); }

// ─── TABLA DE PROPIEDADES ─────────────────────────────────────────────────────
async function loadPropertiesTable() {
  const tbody = document.getElementById("props-tbody");
  tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;opacity:.6;">Cargando...</td></tr>`;
  try {
    const snap = await db.collection("properties").orderBy("created_at", "desc").get();
    allAdminProps = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    renderTable(allAdminProps);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="color:red;">Error al cargar: ${err.message}</td></tr>`;
  }
}

function renderTable(props) {
  const tbody = document.getElementById("props-tbody");
  if (!props.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;opacity:.6;">No hay propiedades cargadas aún.</td></tr>`;
    return;
  }
  tbody.innerHTML = props.map(p => `
    <tr>
      <td>${p.type || "-"}</td>
      <td>${p.operation || "-"}</td>
      <td>${p.location?.city || "-"}, ${p.location?.neighborhood || "-"}</td>
      <td>${p.price?.currency || ""} ${p.price?.amount ? new Intl.NumberFormat("es-AR").format(p.price.amount) : "Consultar"}</td>
      <td>
        <span class="status-badge status-${p.status || "active"}">
          ${p.status === "active" ? "Activa" : "Inactiva"}
        </span>
      </td>
      <td>
        <button class="btn-table btn-edit"   onclick="editProperty('${p.id}')">✏️ Editar</button>
        <button class="btn-table btn-delete" onclick="deleteProperty('${p.id}')">🗑️ Eliminar</button>
      </td>
    </tr>`).join("");
}

// ─── TIPO → CAMPOS DINÁMICOS ──────────────────────────────────────────────────
function initTypeListener() {
  document.getElementById("prop-type").addEventListener("change", e => {
    renderDynamicFields(e.target.value);
  });
}

function renderDynamicFields(type) {
  const container = document.getElementById("dynamic-fields");
  container.innerHTML = "";
  const fields = FIELDS_BY_TYPE[type] || [];
  if (!fields.length) return;
  container.innerHTML = `<h3 class="section-title">Características</h3>
    <div class="fields-grid">${fields.map(buildFieldHtml).join("")}</div>`;
}

function buildFieldHtml(field) {
  if (field.type === "checkbox") return `
    <label class="checkbox-field">
      <input type="checkbox" id="feat-${field.id}" name="feat-${field.id}">
      <span>${field.label}</span>
    </label>`;
  if (field.type === "select") return `
    <div class="field-group">
      <label for="feat-${field.id}">${field.label}</label>
      <select id="feat-${field.id}">
        <option value="">— Seleccionar —</option>
        ${field.options.map(o => `<option value="${o}">${o}</option>`).join("")}
      </select>
    </div>`;
  return `
    <div class="field-group">
      <label for="feat-${field.id}">${field.label}</label>
      <input type="${field.type}" id="feat-${field.id}" placeholder="${field.label}">
    </div>`;
}

// ─── SUBIDA DE IMÁGENES → CLOUDINARY ─────────────────────────────────────────
function initImageUpload() {
  const dropzone  = document.getElementById("dropzone");
  const fileInput = document.getElementById("img-input");

  dropzone.addEventListener("click",     () => fileInput.click());
  fileInput.addEventListener("change",   e  => handleFiles(e.target.files));
  dropzone.addEventListener("dragover",  e  => { e.preventDefault(); dropzone.classList.add("drag-over"); });
  dropzone.addEventListener("dragleave", ()  => dropzone.classList.remove("drag-over"));
  dropzone.addEventListener("drop",      e  => {
    e.preventDefault();
    dropzone.classList.remove("drag-over");
    handleFiles(e.dataTransfer.files);
  });
}

async function handleFiles(files) {
  const previewWrap = document.getElementById("img-preview");
  const arr = Array.from(files).filter(f => f.type.startsWith("image/"));
  if (!arr.length) return;

  showFormMsg(`Subiendo ${arr.length} imagen(es)...`, "info");

  for (const file of arr) {
    // Preview optimista mientras sube
    const localUrl = URL.createObjectURL(file);
    const thumb    = document.createElement("div");
    thumb.className = "img-thumb uploading";
    thumb.innerHTML = `<img src="${localUrl}" alt="preview"><span class="upload-spinner"></span>`;
    previewWrap.appendChild(thumb);

    try {
      const url = await uploadToCloudinary(file);
      uploadedImages.push(url);

      // Reemplazar spinner por imagen definitiva + botón eliminar
      thumb.classList.remove("uploading");
      thumb.innerHTML = `
        <img src="${url}" alt="subida">
        <button class="thumb-remove" onclick="removeImage('${url}', this)" title="Eliminar">×</button>`;

      URL.revokeObjectURL(localUrl);

    } catch (err) {
      console.error("Cloudinary error:", err);
      thumb.innerHTML = `<div style="color:red;font-size:11px;padding:8px;text-align:center;">Error al subir</div>`;
      showFormMsg("❌ Error al subir imagen: " + err.message, "error");
    }
  }

  showFormMsg(`✅ ${uploadedImages.length} imagen(es) listas.`, "success");
}

async function uploadToCloudinary(file) {
  const formData = new FormData();
  formData.append("file",           file);
  formData.append("upload_preset",  CLOUDINARY_PRESET);
  formData.append("folder",         "properties");

  const res  = await fetch(CLOUDINARY_URL, { method: "POST", body: formData });
  const data = await res.json();

  if (!res.ok) throw new Error(data.error?.message || "Error desconocido de Cloudinary");
  return data.secure_url; // URL https permanente
}

function removeImage(url, btn) {
  uploadedImages = uploadedImages.filter(u => u !== url);
  btn.closest(".img-thumb").remove();
  showFormMsg(`Imagen eliminada. Quedan: ${uploadedImages.length}`, "info");
}

// ─── SUBIDA DE VIDEO → CLOUDINARY ────────────────────────────────────────────
function initVideoUpload() {
  const dropzone  = document.getElementById("video-dropzone");
  const fileInput = document.getElementById("video-input");

  dropzone.addEventListener("click",     () => fileInput.click());
  fileInput.addEventListener("change",   e  => handleVideoFile(e.target.files[0]));
  dropzone.addEventListener("dragover",  e  => { e.preventDefault(); dropzone.classList.add("drag-over"); });
  dropzone.addEventListener("dragleave", ()  => dropzone.classList.remove("drag-over"));
  dropzone.addEventListener("drop",      e  => {
    e.preventDefault();
    dropzone.classList.remove("drag-over");
    handleVideoFile(e.dataTransfer.files[0]);
  });
}

async function handleVideoFile(file) {
  if (!file || !file.type.startsWith("video/")) return;
  if (file.size > 100 * 1024 * 1024) {
    showFormMsg("❌ El video supera los 100 MB.", "error");
    return;
  }

  const previewWrap = document.getElementById("video-preview");
  const localUrl    = URL.createObjectURL(file);

  previewWrap.innerHTML = `
    <div class="video-thumb uploading" id="video-thumb">
      <video src="${localUrl}" class="video-thumb-preview" muted></video>
      <div class="video-thumb-overlay">
        <span class="upload-spinner"></span>
      </div>
      <div class="video-thumb-name">${file.name}</div>
    </div>`;

  showFormMsg("Subiendo video...", "info");

  try {
    const formData = new FormData();
    formData.append("file",          file);
    formData.append("upload_preset", CLOUDINARY_PRESET);
    formData.append("folder",        "properties/videos");
    formData.append("resource_type", "video");

    const res  = await fetch(CLOUDINARY_VIDEO_URL, { method: "POST", body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || "Error desconocido de Cloudinary");

    uploadedVideo = data.secure_url;
    URL.revokeObjectURL(localUrl);

    previewWrap.innerHTML = `
      <div class="video-thumb" id="video-thumb">
        <video src="${uploadedVideo}" class="video-thumb-preview" controls muted></video>
        <button class="thumb-remove video-thumb-remove" onclick="removeVideo(this)" title="Eliminar video">×</button>
        <div class="video-thumb-name">Video listo ✓</div>
      </div>`;

    showFormMsg("✅ Video subido correctamente.", "success");
  } catch (err) {
    console.error("Cloudinary video error:", err);
    previewWrap.innerHTML = `<div style="color:red;font-size:13px;padding:8px;">❌ Error al subir video: ${err.message}</div>`;
    uploadedVideo = null;
    showFormMsg("❌ Error al subir video: " + err.message, "error");
  }
}

function removeVideo(btn) {
  uploadedVideo = null;
  document.getElementById("video-preview").innerHTML = "";
  showFormMsg("Video eliminado.", "info");
}


// ─── MAPA PICKER — Leaflet (lazy) + Photon geocoder ──────────────────────────

let leafletLoaded = false;

/**
 * Carga el JS de Leaflet de forma dinámica la primera vez que se necesita.
 * El CSS ya está en el <head> del HTML para evitar el mapa en blanco.
 */
function loadLeaflet() {
  if (leafletLoaded) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src         = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.crossOrigin = "";
    script.onload  = () => { leafletLoaded = true; resolve(); };
    script.onerror = () => reject(new Error("No se pudo cargar Leaflet."));
    document.head.appendChild(script);
  });
}

/**
 * Inicializa el mapa picker. Llama a loadLeaflet() primero para asegurar
 * que la librería esté disponible. Se llama sólo cuando el formulario
 * se va a usar por primera vez (ver newProperty / editProperty).
 */
async function initLocationPicker() {
  if (pickerMap) return; // ya fue inicializado

  try {
    await loadLeaflet();
  } catch (e) {
    console.error(e);
    showFormMsg("❌ Error al cargar el mapa. Revisá tu conexión.", "error");
    return;
  }

  pickerMap = L.map("location-map", { center: CORDOBA_CENTER, zoom: 10 });

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(pickerMap);

  // Forzar repintado: el contenedor puede haber tenido tamaño 0 al crear el mapa
  requestAnimationFrame(() => {
    pickerMap.invalidateSize();
  });

  // Click en el mapa → colocar marcador y reverse geocode
  pickerMap.on("click", (e) => {
    placeMarker(e.latlng.lat, e.latlng.lng);
    reverseGeocode(e.latlng.lat, e.latlng.lng);
  });

  // Input con debounce → sugerencias (Photon)
  const input = document.getElementById("geocoder-input");
  if (input) {
    input.addEventListener("input", () => {
      clearTimeout(geocodeTimer);
      const q = input.value.trim();
      if (q.length < 3) { hideSuggestions(); return; }
      geocodeTimer = setTimeout(() => fetchSuggestions(q), 350);
    });

    // Buscar al presionar Enter
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); geocodeAddress(); }
    });
  }

  // Cerrar sugerencias al hacer click fuera
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".map-picker-search")) hideSuggestions();
  });
}

function placeMarker(lat, lng) {
  if (pickerMarker) {
    pickerMarker.setLatLng([lat, lng]);
  } else {
    pickerMarker = L.marker([lat, lng], {
      draggable: true,
      icon: L.divIcon({
        className: "",
        html: `<div style="background:#BB0318;width:28px;height:28px;border-radius:50% 50% 50% 0;
               transform:rotate(-45deg);border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.4);"></div>`,
        iconSize: [28, 28], iconAnchor: [14, 28], popupAnchor: [0, -28],
      }),
    }).addTo(pickerMap);

    // Al soltar el marcador → actualizar coords y reverse geocode
    pickerMarker.on("dragend", (e) => {
      const { lat, lng } = e.target.getLatLng();
      setHiddenFields(lat, lng, null);
      reverseGeocode(lat, lng, false);
    });
  }

  setHiddenFields(lat, lng, null);
  pickerMap.setView([lat, lng], 15);
  hideLocationError();
}

function setHiddenFields(lat, lng, address) {
  document.getElementById("loc-lat").value = lat.toFixed(7);
  document.getElementById("loc-lng").value = lng.toFixed(7);
  if (address !== null) {
    document.getElementById("loc-address").value = address;
    const inp = document.getElementById("geocoder-input");
    if (inp) inp.value = address;
  }
  const display = document.getElementById("coords-display");
  const text    = document.getElementById("coords-text");
  if (display) display.style.display = "flex";
  if (text)    text.textContent = `Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`;
}

function clearLocation() {
  document.getElementById("loc-lat").value     = "";
  document.getElementById("loc-lng").value     = "";
  document.getElementById("loc-address").value = "";
  const inp = document.getElementById("geocoder-input");
  if (inp) inp.value = "";
  const display = document.getElementById("coords-display");
  if (display) display.style.display = "none";
  hideSuggestions();
  if (pickerMarker) { pickerMap.removeLayer(pickerMarker); pickerMarker = null; }
  pickerMap.setView(CORDOBA_CENTER, 10);
}

// ── Photon geocoder (Komoot) — sin API key, muy rápido para Argentina ──────────
// Busca restringiendo a Argentina (countrycode=ar) y con bbox de Córdoba para
// priorizar resultados relevantes.

async function fetchSuggestions(query) {
  try {
    // bbox aproximado de la provincia de Córdoba: W, S, E, N
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query + " Córdoba Argentina")}&limit=5&lat=-31.4135&lon=-64.1811&zoom=10`;
    const res  = await fetch(url);
    const data = await res.json();
    renderSuggestions(data.features || []);
  } catch { hideSuggestions(); }
}

function renderSuggestions(features) {
  const list = document.getElementById("geocoder-suggestions");
  list.innerHTML = "";
  if (!features.length) {
    list.innerHTML = '<li class="geocoder-no-results">Sin resultados</li>';
    list.style.display = "block";
    return;
  }
  features.forEach(f => {
    const props = f.properties || {};
    const label = buildPhotonLabel(props);
    const [lng, lat] = f.geometry.coordinates;

    const li       = document.createElement("li");
    li.className   = "geocoder-suggestion-item";
    li.textContent = label;
    li.addEventListener("click", () => {
      placeMarker(lat, lng);
      setHiddenFields(lat, lng, label);
      autoFillFromPhoton(props);
      hideSuggestions();
    });
    list.appendChild(li);
  });
  list.style.display = "block";
}

async function geocodeAddress() {
  const input = document.getElementById("geocoder-input");
  const query = input?.value.trim();
  if (!query) return;
  try {
    const url  = `https://photon.komoot.io/api/?q=${encodeURIComponent(query + " Córdoba Argentina")}&limit=1&lat=-31.4135&lon=-64.1811&zoom=10`;
    const res  = await fetch(url);
    const data = await res.json();
    const features = data.features || [];
    if (!features.length) { showFormMsg("No se encontró la dirección. Hacé click directamente en el mapa.", "error"); return; }
    const f = features[0];
    const [lng, lat] = f.geometry.coordinates;
    const label = buildPhotonLabel(f.properties || {});
    placeMarker(lat, lng);
    setHiddenFields(lat, lng, label);
    autoFillFromPhoton(f.properties || {});
    hideSuggestions();
  } catch { showFormMsg("Error al buscar la dirección.", "error"); }
}

async function reverseGeocode(lat, lng, updateInput = true) {
  try {
    const url  = `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`;
    const res  = await fetch(url);
    const data = await res.json();
    const f    = (data.features || [])[0];
    if (!f) return;
    const props = f.properties || {};
    const label = buildPhotonLabel(props);
    document.getElementById("loc-address").value = label;
    if (updateInput) {
      const inp = document.getElementById("geocoder-input");
      if (inp) inp.value = label;
    }
    autoFillFromPhoton(props);
  } catch { /* silencioso */ }
}

/** Arma un label legible a partir de las propiedades de Photon */
function buildPhotonLabel(props) {
  const parts = [props.name, props.street, props.housenumber, props.city || props.town || props.village, props.state]
    .filter(Boolean);
  return parts.join(", ");
}

/** Auto-rellena ciudad / barrio / provincia con datos de Photon */
function autoFillFromPhoton(props) {
  const city         = props.city || props.town || props.village || props.municipality || "";
  const neighborhood = props.suburb || props.district || props.quarter || "";
  const province     = props.state || "";
  if (city)         document.getElementById("loc-city").value         = city;
  if (neighborhood) document.getElementById("loc-neighborhood").value = neighborhood;
  if (province)     document.getElementById("loc-province").value     = province;
}

function hideSuggestions() {
  const list = document.getElementById("geocoder-suggestions");
  if (list) { list.innerHTML = ""; list.style.display = "none"; }
}

function hideLocationError() {
  const el = document.getElementById("location-error");
  if (el) el.style.display = "none";
}

function showLocationError() {
  const el = document.getElementById("location-error");
  if (el) el.style.display = "block";
}

function resetLocationPicker() {
  clearLocation();
  setTimeout(() => { if (pickerMap) pickerMap.invalidateSize(); }, 150);
}

// ─── FORMULARIO ───────────────────────────────────────────────────────────────
function initForm() {
  document.getElementById("prop-form").addEventListener("submit", async e => {
    e.preventDefault();
    await saveProperty();
  });
}

async function saveProperty() {
  const btn = document.getElementById("save-btn");
  btn.disabled    = true;
  btn.textContent = "Guardando...";

  try {
    const type      = document.getElementById("prop-type").value;
    const operation = document.getElementById("prop-operation").value;
    const status    = document.getElementById("prop-status").value;

    if (!type || !operation) {
      showFormMsg("⚠️ Completá el tipo y la operación.", "error");
      return;
    }

    // Validar ubicación seleccionada en el mapa
    const latVal = document.getElementById("loc-lat").value;
    const lngVal = document.getElementById("loc-lng").value;
    if (!latVal || !lngVal) {
      showLocationError();
      document.getElementById("location-map").scrollIntoView({ behavior: "smooth", block: "center" });
      btn.disabled    = false;
      btn.textContent = editingId ? "Actualizar Propiedad" : "Guardar Propiedad";
      return;
    }

    const location = {
      province:     document.getElementById("loc-province").value.trim(),
      city:         document.getElementById("loc-city").value.trim(),
      neighborhood: document.getElementById("loc-neighborhood").value.trim(),
      address:      document.getElementById("loc-address").value.trim(),
      lat:          parseFloat(document.getElementById("loc-lat").value)  || null,
      lng:          parseFloat(document.getElementById("loc-lng").value)  || null,
    };

    const price = {
      amount:     parseFloat(document.getElementById("price-amount").value) || null,
      currency:   document.getElementById("price-currency").value,
      negotiable: document.getElementById("price-negotiable").checked,
    };

    const services = {
      water:        document.getElementById("svc-water").checked,
      electricity:  document.getElementById("svc-electricity").checked,
      wifi:         document.getElementById("svc-wifi").checked,
      gas:          document.getElementById("svc-gas").checked,
      sewage:       document.getElementById("svc-sewage").checked,
      paved_street: document.getElementById("svc-paved").checked,
    };

    const features = {};
    (FIELDS_BY_TYPE[type] || []).forEach(f => {
      const el = document.getElementById(`feat-${f.id}`);
      if (!el) return;
      features[f.id] = f.type === "checkbox" ? el.checked
                     : f.type === "number"   ? (parseFloat(el.value) || null)
                     : el.value.trim() || null;
    });

    const data = {
      type, operation, status,
      location, price, services, features,
      description:      document.getElementById("prop-description").value.trim(),
      extra:            document.getElementById("prop-extra").value.trim(),
      images:           [...uploadedImages],
      video_url:        uploadedVideo || null,
      updated_at:       firebase.firestore.FieldValue.serverTimestamp(),
    };

    if (!editingId) {
      data.created_at = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection("properties").add(data);
      showFormMsg("✅ Propiedad creada exitosamente.", "success");
    } else {
      await db.collection("properties").doc(editingId).update(data);
      showFormMsg("✅ Propiedad actualizada.", "success");
    }

    resetForm();
    loadPropertiesTable();

  } catch (err) {
    console.error(err);
    showFormMsg("❌ Error al guardar: " + err.message, "error");
  } finally {
    btn.disabled    = false;
    btn.textContent = editingId ? "Actualizar Propiedad" : "Guardar Propiedad";
  }
}

// ─── EDITAR / ELIMINAR ────────────────────────────────────────────────────────
async function editProperty(id) {
  const prop = allAdminProps.find(p => p.id === id);
  if (!prop) return;

  editingId      = id;
  uploadedImages = prop.images ? [...prop.images] : [];

  document.getElementById("form-section").style.display = "block";
  document.getElementById("form-section").scrollIntoView({ behavior: "smooth" });
  document.getElementById("form-title").textContent = "✏️ Editar Propiedad";
  document.getElementById("save-btn").textContent   = "Actualizar Propiedad";

  document.getElementById("prop-type").value        = prop.type        || "";
  document.getElementById("prop-operation").value   = prop.operation   || "";
  document.getElementById("prop-status").value      = prop.status      || "active";
  document.getElementById("prop-description").value = prop.description || "";
  document.getElementById("prop-extra").value       = prop.extra       || "";

  const loc = prop.location || {};
  document.getElementById("loc-province").value     = loc.province     || "";
  document.getElementById("loc-city").value         = loc.city         || "";
  document.getElementById("loc-neighborhood").value = loc.neighborhood || "";

  // Inicializar mapa (lazy) antes de usarlo
  await initLocationPicker();

  // Cargar ubicación en el mapa picker
  if (loc.lat && loc.lng) {
    if (pickerMarker) { pickerMap.removeLayer(pickerMarker); pickerMarker = null; }
    placeMarker(loc.lat, loc.lng);
    setHiddenFields(loc.lat, loc.lng, loc.address || "");
    const inp = document.getElementById("geocoder-input");
    if (inp && loc.address) inp.value = loc.address;
  } else {
    clearLocation();
  }

  const price = prop.price || {};
  document.getElementById("price-amount").value       = price.amount     || "";
  document.getElementById("price-currency").value     = price.currency   || "USD";
  document.getElementById("price-negotiable").checked = price.negotiable || false;

  const s = prop.services || {};
  document.getElementById("svc-water").checked       = s.water        || false;
  document.getElementById("svc-electricity").checked = s.electricity  || false;
  document.getElementById("svc-wifi").checked        = s.wifi         || false;
  document.getElementById("svc-gas").checked         = s.gas          || false;
  document.getElementById("svc-sewage").checked      = s.sewage       || false;
  document.getElementById("svc-paved").checked       = s.paved_street || false;

  renderDynamicFields(prop.type);
  const feats = prop.features || {};
  (FIELDS_BY_TYPE[prop.type] || []).forEach(f => {
    const el = document.getElementById(`feat-${f.id}`);
    if (!el) return;
    if (f.type === "checkbox") el.checked = feats[f.id] || false;
    else el.value = feats[f.id] ?? "";
  });

  // Cargar video si existe
  const previewWrap = document.getElementById("video-preview");
  if (prop.video_url) {
    uploadedVideo = prop.video_url;
    previewWrap.innerHTML = `
      <div class="video-thumb" id="video-thumb">
        <video src="${uploadedVideo}" class="video-thumb-preview" controls muted></video>
        <button class="thumb-remove video-thumb-remove" onclick="removeVideo(this)" title="Eliminar video">×</button>
        <div class="video-thumb-name">Video actual ✓</div>
      </div>`;
  } else {
    uploadedVideo = null;
    previewWrap.innerHTML = "";
  }

  // Imágenes existentes de Cloudinary con botón para eliminar
  const previewWrapIMG = document.getElementById("img-preview");
  previewWrapIMG.innerHTML = uploadedImages.map(url => `
    <div class="img-thumb">
      <img src="${url}" alt="imagen">
      <button class="thumb-remove" onclick="removeImage('${url}', this)" title="Eliminar">×</button>
    </div>`).join("");
}

async function deleteProperty(id) {
  if (!confirm("¿Seguro que querés eliminar esta propiedad? Esta acción no se puede deshacer.")) return;
  try {
    await db.collection("properties").doc(id).delete();
    loadPropertiesTable();
  } catch (err) {
    alert("Error al eliminar: " + err.message);
  }
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function resetForm() {
  editingId      = null;
  uploadedImages = [];
  uploadedVideo  = null;
  document.getElementById("form-section").style.display = "none";
  document.getElementById("prop-form").reset();
  document.getElementById("dynamic-fields").innerHTML = "";
  document.getElementById("img-preview").innerHTML    = "";
  document.getElementById("video-preview").innerHTML  = "";
  document.getElementById("form-title").textContent   = "➕ Nueva Propiedad";
  document.getElementById("save-btn").textContent     = "Guardar Propiedad";
}

function showFormMsg(msg, type) {
  const el = document.getElementById("form-msg");
  el.textContent   = msg;
  el.className     = `form-msg form-msg-${type}`;
  el.style.display = "block";
  setTimeout(() => { el.style.display = "none"; }, 4000);
}

async function newProperty() {
  resetForm();
  document.getElementById("form-section").style.display = "block";
  document.getElementById("form-section").scrollIntoView({ behavior: "smooth" });
  await initLocationPicker();
  // Doble invalidateSize: cubre tanto el render inicial como el fin del scroll animado
  setTimeout(() => { if (pickerMap) pickerMap.invalidateSize(); }, 100);
  setTimeout(() => { if (pickerMap) pickerMap.invalidateSize(); }, 400);
}
