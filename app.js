// =============================================
//  app.js — Landing Page: Firebase + Leaflet
// =============================================
//
//  SETUP:
//  1. Reemplazá firebaseConfig con tus datos reales de Firebase Console
//  2. Habilitá Firestore en Firebase Console
//  3. Configurá las reglas de seguridad (ver firebase-structure.md)
//
//  DEPENDENCIAS (agregar en el HTML antes de este script):
//  <script src="https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js"></script>
//  <script src="https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore-compat.js"></script>
//  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
//  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

// ─── CONFIG FIREBASE ─────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey:            "AIzaSyCBZIKzLNcCAY1Lft2d322ArcDodnfyqIA",
  authDomain:        "swinmo-83613.firebaseapp.com",
  projectId:         "swinmo-83613",
  storageBucket:     "swinmo-83613.firebasestorage.app",
  messagingSenderId: "1062412286930",
  appId:             "1:1062412286930:web:c995b63890c26d1bf7e60b",
  measurementId:     "G-XP31MGVS8T"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// ─── CONSTANTES ──────────────────────────────────────────────────────────────
const ITEMS_PER_PAGE  = 6;
const DEFAULT_CENTER  = [-31.4135, -64.1811]; // Córdoba, Argentina
const WHATSAPP_NUMBER = "5493512345678"; // Reemplazá con el número real

// ─── ESTADO GLOBAL ───────────────────────────────────────────────────────────
let allProperties = [];   // todas las propiedades cargadas
let filtered      = [];   // propiedades luego de aplicar filtros
let currentPage   = 1;
let mapMarkers    = [];   // referencia a markers de Leaflet
let map;                  // instancia del mapa



// ─── HERO SLIDESHOW ───────────────────────────────────────────────────────────
// Rota los slides del hero con fade + zoom-in (Ken Burns effect).
// El intervalo debe ser >= la duración del @keyframes heroZoom en el CSS (7s).

function initHeroSlideshow() {
  const slides = document.querySelectorAll(".hero-slide");
  if (!slides.length) return;

  let current = 0;
  const INTERVAL = 6000; // ms entre cambios (6 segundos)

  function goTo(next) {
    // Quitar clase active del slide actual (dispara fade-out)
    slides[current].classList.remove("active");

    current = next % slides.length;

    // Forzar reset del keyframe clonando el nodo para reiniciar la animación
    const slide = slides[current];
    // Reflow trick: quitar y poner clase para reiniciar @keyframes
    slide.classList.remove("active");
    void slide.offsetWidth; // fuerza reflow
    slide.classList.add("active");
  }

  // Arrancar el ciclo automático
  setInterval(() => {
    goTo(current + 1);
  }, INTERVAL);
}

// ─── HERO SEARCH ──────────────────────────────────────────────────────────────
// Toma los valores del buscador del hero, los pasa al buscador de propiedades,
// aplica los filtros y hace scroll suave hasta la sección.

function heroSearch() {
  const tipo      = document.getElementById("hero-tipo")?.value      || "";
  const operacion = document.getElementById("hero-operacion")?.value || "";
  const zona      = document.getElementById("hero-zona")?.value.trim()|| "";

  // Pre-rellenar el buscador de propiedades
  const elTipo      = document.getElementById("filter-tipo");
  const elOperacion = document.getElementById("filter-operacion");
  const elZona      = document.getElementById("filter-zona");

  if (elTipo)      elTipo.value      = tipo;
  if (elOperacion) elOperacion.value = operacion;
  if (elZona)      elZona.value      = zona;

  // Aplicar filtros
  applyFilters();

  // Scroll suave a la sección de propiedades
  smoothScrollTo("propiedades");
}

function smoothScrollTo(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Navbar: se vuelve opaca al hacer scroll
window.addEventListener("scroll", () => {
  const nav = document.getElementById("main-nav");
  if (!nav) return;
  if (window.scrollY > 60) {
    nav.classList.add("scrolled");
  } else {
    nav.classList.remove("scrolled");
  }
});

// Hamburger para mobile
document.addEventListener("DOMContentLoaded", () => {
  const hamburger = document.getElementById("nav-hamburger");
  const navLinks  = document.querySelector(".nav-links");
  if (hamburger && navLinks) {
    hamburger.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });
  }
});

// ─── INICIALIZACIÓN ──────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  initHeroSlideshow();
  initMap();
  loadProperties();
  initSearchBar();
  initModal();
});

// ─── MAPA (Leaflet + OpenStreetMap) ──────────────────────────────────────────
function initMap() {
  map = L.map("map", {
    center: DEFAULT_CENTER,
    zoom: 10,
    zoomControl: true
  });

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19
  }).addTo(map);
}

// Icono personalizado para los marcadores
function createMarkerIcon(type) {
  const colors = {
    CASA:             "#e74c3c",
    LOTE:             "#e67e22",
    DEPARTAMENTO:     "#3498db",
    LOCAL_COMERCIAL:  "#9b59b6",
    GALPON:           "#1abc9c",
    OFICINA:          "#2c3e50",
    FINCA:            "#27ae60",
    CASONA:          "#2c5031",
    DUPLEX:            "#a0ae27",
  };
  const color = colors[type] || "#c40000";

  return L.divIcon({
    className: "",
    html: `<div style="
      background:${color};
      width:28px; height:28px;
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      border:3px solid white;
      box-shadow:0 2px 6px rgba(0,0,0,0.4);
    "></div>`,
    iconSize:   [28, 28],
    iconAnchor: [14, 28],
    popupAnchor:[0, -28]
  });
}

function renderMapMarkers(properties) {
  // Limpiar markers anteriores
  mapMarkers.forEach(m => map.removeLayer(m));
  mapMarkers = [];

  if (!properties.length) return;

  const bounds = [];

  properties.forEach(prop => {
    if (!prop.location?.lat || !prop.location?.lng) return;

    const marker = L.marker(
      [prop.location.lat, prop.location.lng],
      { icon: createMarkerIcon(prop.type) }
    );

    const price = prop.price?.amount
      ? `${prop.price.currency} ${formatPrice(prop.price.amount)}`
      : "Consultar";

    marker.bindPopup(`
      <div style="font-family:'DM Sans',sans-serif; min-width:160px;">
        <div style="font-weight:700;letter-spacing:1px;color:#c40000;text-transform:uppercase;font-size:13px;">
          ${prop.type}
        </div>
        <div style="font-size:12px;color:#555;margin:2px 0 6px;">
          ${prop.location.city}, ${prop.location.neighborhood || ""}
        </div>
        <button onclick="openModal('${prop.id}')"
          style="background:#c40000;color:white;border:none;border-radius:4px;
                 padding:5px 10px;font-size:12px;cursor:pointer;width:100%;">
          Ver propiedad
        </button>
      </div>
    `, { className: "custom-popup" });

    marker.addTo(map);
    mapMarkers.push(marker);
    bounds.push([prop.location.lat, prop.location.lng]);
  });

  if (bounds.length) {
    map.fitBounds(bounds, { padding: [40, 40] });
  }
}

// ─── CARGA DESDE FIREBASE ────────────────────────────────────────────────────
async function loadProperties() {
  showLoading(true);

  try {
    const snap = await db.collection("properties")
      .where("status", "==", "active")
      .orderBy("created_at", "desc")
      .get();

    allProperties = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    filtered      = [...allProperties];

    renderProperties();
    renderMapMarkers(filtered);

  } catch (err) {
    console.error("Error al cargar propiedades:", err);
    showError("No se pudieron cargar las propiedades. Revisá la configuración de Firebase.");
  } finally {
    showLoading(false);
  }
}

// ─── RENDER CARDS ─────────────────────────────────────────────────────────────
function renderProperties() {
  const container = document.getElementById("properties-container");
  container.innerHTML = "";

  if (!filtered.length) {
    container.innerHTML = `
      <div class="no-results col-12">
        <svg width="48" height="48" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
        </svg>
        <p>No se encontraron propiedades con esos filtros.</p>
      </div>`;
    renderPagination();
    return;
  }

  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const slice = filtered.slice(start, start + ITEMS_PER_PAGE);

  slice.forEach(prop => {
    const imgUrl = prop.images?.[0] || "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=600";
    const price  = prop.price?.amount
      ? `${prop.price.currency} ${formatPrice(prop.price.amount)}`
      : "Consultar precio";

    container.innerHTML += `
      <div class="col-md-4 mb-3">
        <div class="property-card" onclick="openModal('${prop.id}')">
          <div class="property-img-wrap">
            <img src="${imgUrl}" class="property-img-bg" alt="" aria-hidden="true" loading="lazy">
            <img src="${imgUrl}" class="property-img" alt="${prop.type}" loading="lazy"
                 onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=600'; this.previousElementSibling.src=this.src;">
          </div>
        </div>
      </div>`;
  });

  renderPagination();
}

function renderPagination() {
  const total     = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const container = document.getElementById("page-numbers");
  if (!container) return;
  container.innerHTML = "";

  for (let i = 1; i <= total; i++) {
    const btn = document.createElement("button");
    btn.className  = `page-btn ${i === currentPage ? "active" : ""}`;
    btn.textContent = i;
    btn.onclick = () => { currentPage = i; renderProperties(); window.scrollTo({ top: document.getElementById("propiedades").offsetTop - 20, behavior: "smooth" }); };
    container.appendChild(btn);
  }
}

// ─── BUSCADOR ─────────────────────────────────────────────────────────────────
function initSearchBar() {
  document.getElementById("btn-search").addEventListener("click", applyFilters);

  // Búsqueda en tiempo real con Enter
  document.querySelectorAll(".search-bar select, .search-bar input").forEach(el => {
    el.addEventListener("keydown", e => { if (e.key === "Enter") applyFilters(); });
  });
}

function applyFilters() {
  const tipo      = document.getElementById("filter-tipo").value.trim().toUpperCase();
  const operacion = document.getElementById("filter-operacion").value.trim().toUpperCase();
  const zona      = document.getElementById("filter-zona").value.trim().toLowerCase();
  const precioMax = parseFloat(document.getElementById("filter-precio").value) || Infinity;

  filtered = allProperties.filter(p => {
    if (tipo && p.type !== tipo) return false;
    if (operacion && p.operation !== operacion) return false;
    if (zona && !`${p.location?.city} ${p.location?.neighborhood}`.toLowerCase().includes(zona)) return false;
    if (p.price?.amount > precioMax) return false;
    return true;
  });

  currentPage = 1;
  renderProperties();
  renderMapMarkers(filtered);
}

// ─── MODAL ───────────────────────────────────────────────────────────────────
function initModal() {
  document.getElementById("modal-overlay").addEventListener("click", e => {
    if (e.target.id === "modal-overlay") closeModal();
  });

  // Lightbox: cerrar al hacer click fuera de la imagen
  const lightbox = document.getElementById("lightbox-overlay");
  if (lightbox) {
    lightbox.addEventListener("click", e => {
      if (e.target.id === "lightbox-overlay") closeLightbox();
    });
  }

  document.addEventListener("keydown", e => {
    const lightboxOpen = lightbox && lightbox.classList.contains("open");
    if (e.key === "Escape") {
      if (lightboxOpen) closeLightbox();
      else closeModal();
    } else if (lightboxOpen && e.key === "ArrowLeft") {
      lightboxNav(-1);
    } else if (lightboxOpen && e.key === "ArrowRight") {
      lightboxNav(1);
    }
  });
}

// ─── OPTIMIZACIÓN DE VIDEO (Cloudinary) ──────────────────────────────────────
// Inserta transformaciones en la URL de Cloudinary para que el video pese
// bastante menos (compresión y formato automáticos según el navegador) y así
// cargue mucho más rápido, sin subir nada de nuevo ni tocar Firebase.
function cloudinaryOptimizedVideo(url) {
  if (!url || !url.includes("/video/upload/")) return url;
  // q_auto: calidad óptima automática · f_auto: mp4/webm según el navegador
  // w_1280: nunca sirve más resolución de la que se necesita en el modal
  return url.replace("/video/upload/", "/video/upload/q_auto,f_auto,w_1280/");
}

// Genera automáticamente una imagen (miniatura del primer frame) a partir del
// video, para mostrarla al instante como "poster" mientras el video se baja.
function cloudinaryVideoPoster(url) {
  if (!url || !url.includes("/video/upload/")) return null;
  return url
    .replace("/video/upload/", "/video/upload/so_0,q_auto,w_800/")
    .replace(/\.[a-z0-9]+(\?.*)?$/i, ".jpg$1");
}

async function openModal(id) {
  const prop = allProperties.find(p => p.id === id);
  if (!prop) return;

  const overlay = document.getElementById("modal-overlay");
  const body    = document.getElementById("modal-body-content");

  // Carrusel: imágenes primero, video (si existe) al final
  const videoUrlRaw = prop.video_url || null;
  const videoUrl    = cloudinaryOptimizedVideo(videoUrlRaw);
  const rawImgs     = prop.images?.length ? prop.images : ["https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800"];
  // totalSlides = imágenes + video (si hay)
  const totalSlides = videoUrl ? rawImgs.length + 1 : rawImgs.length;
  const videoIndex  = rawImgs.length; // posición del video: siempre la última
  const videoPoster = videoUrlRaw ? (cloudinaryVideoPoster(videoUrlRaw) || rawImgs[rawImgs.length - 1]) : null;
  let currentImg = 0;

  const price = prop.price?.amount
    ? `${prop.price.currency} ${formatPrice(prop.price.amount)}${prop.price.negotiable ? " <small style=\'font-size:13px;font-weight:400;\'>(a convenir)</small>" : ""}`
    : "Consultar precio";

  const waMsg  = encodeURIComponent(`Hola! Me interesa la propiedad: ${prop.type} en ${prop.location?.city}, ${prop.location?.neighborhood}. Podria darme mas informacion?`);
  const waLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${waMsg}`;

  const svcs      = prop.services || {};
  const svcLabels = { water: "Agua", electricity: "Luz", wifi: "Wifi", gas: "Gas", sewage: "Cloacas", paved_street: "Pavimento" };
  const svcItems  = Object.entries(svcLabels).filter(([k]) => svcs[k]).map(([, label]) => label);

  const descHtml  = prop.description ? `<p class="modal-desc-text">${prop.description}</p>` : "";
  const extraHtml = prop.extra       ? `<p class="modal-desc-text"><b>Otros:</b> ${prop.extra}</p>` : "";

  const hasCoords = prop.location?.lat && prop.location?.lng;
  const mapId     = `modal-map-${Date.now()}`;
  const featCards = buildModalCards(prop, svcItems);

  body.innerHTML = `
    <div class="modal-layout">
      <div class="modal-left">
        <div class="modal-img-wrap" id="modal-gallery">

          ${rawImgs.map((img, i) => `
            <div class="modal-slide ${i === 0 ? "active" : ""}" data-index="${i}">
              <img src="${img}" class="modal-img-bg" alt="" aria-hidden="true">
              <img src="${img}" class="modal-main-img" alt="foto ${i+1}"
                   onclick="openLightbox(${i})"
                   onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800'; this.previousElementSibling.src=this.src;">
            </div>
          `).join("")}

          ${videoUrl ? `
            <!-- Última slide: Video de la propiedad — se carga solo al llegar a ella -->
            <div class="modal-slide modal-slide-video" data-index="${videoIndex}">
              <video
                id="modal-prop-video"
                class="modal-prop-video"
                src="${videoUrl}"
                poster="${videoPoster}"
                muted
                loop
                playsinline
                controls
                preload="metadata"
              ></video>
            </div>` : ""}

          ${totalSlides > 1 ? `
            <div class="modal-img-nav">
              <button onclick="galleryNav(-1)">&#8592;</button>
              <span id="gallery-counter">1 / ${totalSlides}</span>
              <button onclick="galleryNav(1)">&#8594;</button>
            </div>` : ""}
        </div>
        <div class="modal-price-box">
          <span class="modal-price-label">Precio:</span>
          <span class="modal-price-value">${price}</span>
        </div>
        <a href="${waLink}" target="_blank" class="modal-whatsapp-btn">
          <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
            <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.127 1.535 5.859L0 24l6.341-1.513A11.945 11.945 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.6a9.583 9.583 0 0 1-4.948-1.374l-.353-.211-3.665.875.941-3.562-.231-.368A9.562 9.562 0 0 1 2.4 12C2.4 6.698 6.698 2.4 12 2.4S21.6 6.698 21.6 12 17.302 21.6 12 21.6z"/>
          </svg>
          Contactanos
        </a>
      </div>

      <div class="modal-right">
        <div class="row d-flex justify-content-center">
          <div class="modal-cards-grid col-5 mx-1">${featCards}</div>
          ${descHtml || extraHtml ? `<div class="modal-desc-box col-6 mx-1">${descHtml}${extraHtml}</div>` : ""}
        </div>
        <div class="modal-map-wrap">
          <div id="${mapId}" class="modal-map-leaflet"></div>
        </div>
      </div>
    </div>`;

  document.getElementById("modal-type").textContent     = `${prop.type}${prop.operation ? " · " + prop.operation : ""}`;
  document.getElementById("modal-location").textContent = [prop.location?.city, prop.location?.neighborhood].filter(Boolean).join(", ");

  overlay.classList.add("open");
  document.body.style.overflow = "hidden";

  // Reproducir el video solo cuando su slide está activa; pausarlo el resto del tiempo
  window.galleryNav = (dir) => {
    const slides = document.querySelectorAll("#modal-gallery .modal-slide");
    slides[currentImg].classList.remove("active");
    currentImg = (currentImg + dir + totalSlides) % totalSlides;
    slides[currentImg].classList.add("active");
    const counter = document.getElementById("gallery-counter");
    if (counter) counter.textContent = `${currentImg + 1} / ${totalSlides}`;

    const vid = document.getElementById("modal-prop-video");
    if (vid) {
      if (currentImg === videoIndex) { vid.play(); }
      else                           { vid.pause(); }
    }
  };

  // ── LIGHTBOX: visor de imágenes a pantalla completa ──
  let lbIndex = 0;
  const lbOverlay = document.getElementById("lightbox-overlay");
  const lbImg     = document.getElementById("lightbox-img");
  const lbCounter = document.getElementById("lightbox-counter");

  function renderLightbox() {
    lbImg.src = rawImgs[lbIndex];
    lbCounter.textContent = `${lbIndex + 1} / ${rawImgs.length}`;
  }

  window.openLightbox = (i) => {
    lbIndex = i;
    renderLightbox();
    lbOverlay.classList.add("open");
    // Pausar el video de la propiedad, si estaba reproduciéndose
    const vid = document.getElementById("modal-prop-video");
    if (vid) vid.pause();
  };

  window.closeLightbox = () => {
    lbOverlay.classList.remove("open");
  };

  window.lightboxNav = (dir) => {
    lbIndex = (lbIndex + dir + rawImgs.length) % rawImgs.length;
    renderLightbox();
  };

  setTimeout(() => {
    const mapEl = document.getElementById(mapId);
    if (!mapEl) return;
    const center  = hasCoords ? [prop.location.lat, prop.location.lng] : DEFAULT_CENTER;
    const miniMap = L.map(mapId, { zoomControl: true, scrollWheelZoom: false }).setView(center, hasCoords ? 14 : 10);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(miniMap);
    if (hasCoords) {
      L.marker(center, { icon: createMarkerIcon(prop.type) }).addTo(miniMap)
        .bindPopup(`<b>${prop.type}</b><br>${prop.location.city}`).openPopup();
    }
  }, 120);
}


// Construye las cards de características para el modal nuevo
function buildModalCards(prop, svcItems) {
  const f    = prop.features || {};
  const rows = [];

  const add = (label, value, unit = "") => {
    if (value === undefined || value === null || value === "" || value === false) return;
    const display = typeof value === "boolean" ? "Sí" : `${value}${unit}`;
    rows.push(`
      <div class="modal-card">
        <div class="modal-card-label">${label}:</div>
        <div class="modal-card-value">${display}</div>
      </div>`);
  };

  add("Superficie",     f.surface_lot,     " m²");
  add("Sup. Cubierta",  f.surface_covered, " m²");

  switch (prop.type) {
    case "CASA": case "FINCA": case "CASONA": case "DUPLEX":
      add("Dormitorios", f.bedrooms);
      add("Baños",       f.bathrooms);
      add("Cochera",     f.garage);
      add("Pileta",      f.pool);
      add("Quincho",     f.bbq);
      add("Patio",       f.patio);
      break;
    case "LOTE":
      add("Medidas",      f.lot_measures);
      add("Tipo de lote", f.lot_type);
      add("Vista",        f.view);
      break;
    case "DEPARTAMENTO":
      add("Dormitorios", f.bedrooms);
      add("Baños",       f.bathrooms);
      add("Balcón",      f.balcony);
      add("Cochera",     f.garage);
      add("Amenities",   f.amenities);
      break;
    case "LOCAL_COMERCIAL":
      add("Frente",    f.front_width, " m");
      add("Baño",      f.bathrooms);
      add("Depósito",  f.deposit);
      break;
    case "GALPON":
      add("Altura",   f.height, " m");
      add("Oficinas", f.offices);
      add("Baños",    f.bathrooms);
      add("Cochera",  f.garage);
      break;
    case "OFICINA":
      add("Ambientes", f.ambientes);
      add("Baños",     f.bathrooms);
      add("Cochera",   f.garage);
      break;
  }

  // Servicios como una card extra si hay alguno
  if (svcItems.length) {
    rows.push(`
      <div class="modal-card modal-card-full">
        <div class="modal-card-label">Servicios:</div>
        <div class="modal-card-value">${svcItems.join(" · ")}</div>
      </div>`);
  }

  return rows.join("") || `
    <div class="modal-card modal-card-full">
      <div class="modal-card-label">Descripcion:</div>
      <div class="modal-card-value">Consultar</div>
    </div>`;
}


function closeModal() {
  const vid = document.getElementById("modal-prop-video");
  if (vid) { vid.pause(); vid.currentTime = 0; }
  document.getElementById("modal-overlay").classList.remove("open");
  document.body.style.overflow = "";
}

// Construye campos dinámicos según tipo de propiedad
function buildFieldsHtml(prop) {
  const f = prop.features || {};
  const items = [];

  const add = (label, value, unit = "") => {
    if (value !== undefined && value !== null && value !== "") {
      items.push(`
        <div class="info-item">
          <div class="label">${label}</div>
          <div class="value">${typeof value === "boolean" ? (value ? "Sí" : "No") : value}${unit}</div>
        </div>`);
    }
  };

  // Campos comunes
  if (f.surface_lot)     add("Sup. Lote",      f.surface_lot,     " m²");
  if (f.surface_covered) add("Sup. Cubierta",   f.surface_covered, " m²");

  switch (prop.type) {
    case "CASA": case "CASONA": case "DUPLEX":
    case "FINCA":
      add("Dormitorios",  f.bedrooms);
      add("Baños",        f.bathrooms);
      add("Cochera",      f.garage);
      add("Pileta",       f.pool);
      add("Quincho/BBQ",  f.bbq);
      add("Patio",        f.patio);
      break;

    case "LOTE":
      add("Medidas",      f.lot_measures);
      add("Tipo de lote", f.lot_type);
      add("Vista",        f.view);
      break;

    case "DEPARTAMENTO":
      add("Dormitorios",  f.bedrooms);
      add("Baños",        f.bathrooms);
      add("Balcón",       f.balcony);
      add("Cochera",      f.garage);
      add("Amenities",    f.amenities);
      break;

    case "LOCAL_COMERCIAL":
      add("Frente",       f.front_width, " m");
      add("Baño",         f.bathrooms);
      add("Depósito",     f.deposit);
      break;

    case "GALPON":
      add("Altura",       f.height, " m");
      add("Oficinas",     f.offices);
      add("Baños",        f.bathrooms);
      add("Cochera",      f.garage);
      break;

    case "OFICINA":
      add("Ambientes",    f.ambientes);
      add("Baños",        f.bathrooms);
      add("Cochera",      f.garage);
      break;
  }

  return items.join("") || `<div class="info-item"><div class="label">Detalles</div><div class="value">Consultar</div></div>`;
}

// ─── PAGINACIÓN BOTONES PREV/NEXT ─────────────────────────────────────────────
function changePage(dir) {
  const total = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  currentPage = Math.min(Math.max(currentPage + dir, 1), total);
  renderProperties();
  window.scrollTo({ top: document.getElementById("propiedades").offsetTop - 20, behavior: "smooth" });
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function formatPrice(num) {
  return new Intl.NumberFormat("es-AR").format(num);
}

function showLoading(visible) {
  const el = document.getElementById("loading-indicator");
  if (el) el.style.display = visible ? "flex" : "none";
}

function showError(msg) {
  const container = document.getElementById("properties-container");
  if (container) container.innerHTML = `<div class="no-results col-12"><p>⚠️ ${msg}</p></div>`;
}
