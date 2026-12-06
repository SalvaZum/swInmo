# Santellan & Weidmann · Inmobiliaria 🏠

Sitio web de la inmobiliaria **Santellan & Weidmann**, de Córdoba, Argentina. Tiene un catálogo de propiedades con buscador, filtros y mapa interactivo, y un **panel de administración** para cargar propiedades con fotos, video y ubicación.

## ✨ Funcionalidades

### Sitio público (`index.html`)

- **Hero** con presentación de fotos animada (efecto Ken Burns) y buscador rápido por tipo, operación y zona.
- **Catálogo de propiedades** traído desde Firestore:
  - filtros por tipo, operación (venta o alquiler), zona, precio y otras características,
  - paginación de 6 propiedades por página,
  - **mapa con Leaflet + OpenStreetMap** que marca cada propiedad, con un ícono distinto según el tipo.
- **Ficha de propiedad** en un modal: datos según el tipo de inmueble, galería con visor ampliado (lightbox), video optimizado desde Cloudinary y botón para consultar por WhatsApp con un mensaje ya armado.
- **Quiénes somos**, con la presentación de Belén Weidmann y Jesica Santellan.
- **Servicios:** asesoramiento inmobiliario, tasaciones, administración de alquileres y venta de propiedades.
- **Formulario de contacto** que envía con [Web3Forms](https://web3forms.com/).
- Menú hamburguesa en celulares.

### Panel de administración (`admin.html`)

- Inicio de sesión con **Firebase Authentication**.
- Tabla con las propiedades cargadas.
- **Formulario con campos según el tipo de propiedad:** casa, casona, departamento, dúplex, finca, galpón, local comercial, lote y oficina. Cada tipo muestra sus propios campos (superficie, dormitorios, baños, cochera, pileta, quincho, etc.).
- **Subida de imágenes y video a Cloudinary.**
- **Selector de ubicación en el mapa:** buscás la dirección con autocompletado (geocoder Photon) o hacés clic en el mapa, y se completan solas las coordenadas y la dirección.

## 🧰 Tecnologías

| Herramienta | Uso |
|-------------|-----|
| HTML, CSS y JavaScript | Sin frameworks ni build |
| [Bootstrap 5](https://getbootstrap.com/) + Bootstrap Icons | Maquetación del sitio público |
| [Firebase](https://firebase.google.com/) (Firestore + Auth) | Base de datos de propiedades y login del panel |
| [Cloudinary](https://cloudinary.com/) | Alojamiento y optimización de fotos y videos |
| [Leaflet](https://leafletjs.com/) + OpenStreetMap | Mapas |
| [Photon](https://photon.komoot.io/) | Búsqueda de direcciones en el panel |
| [Web3Forms](https://web3forms.com/) | Envío del formulario de contacto |
| Google Fonts | Bebas Neue, DM Sans e IM Fell English SC |

## 📁 Estructura

```
swInmo/
├── index.html     # Sitio público
├── styles.css
├── app.js         # Catálogo, filtros, mapa, modal y slideshow
├── admin.html     # Panel de administración
├── admin.css
├── admin.js       # Login, tabla, formulario, Cloudinary y selector de ubicación
└── img/           # Imágenes del hero, logo e íconos
```

## 🚀 Cómo verlo en local

No hay nada que instalar: es un sitio estático. Conviene abrirlo con un servidor local para que las peticiones a Firebase funcionen igual que en producción.

```bash
git clone https://github.com/SalvaZum/swInmo.git
cd swInmo
```

Después, cualquiera de estas opciones:

- **VS Code:** extensión **Live Server** → _Open with Live Server_.
- **Node:** `npx serve .`
- **Python:** `python -m http.server 8000` y abrir `http://localhost:8000`.

El panel está en `/admin.html` y pide un usuario creado en Firebase Authentication.

## ⚙️ Configuración

Para usarlo con tus propios servicios, cambiá estos valores:

| Dónde | Qué |
|-------|-----|
| `app.js` → `firebaseConfig` | Datos del proyecto de Firebase (también en el `<script>` de `admin.html`) |
| `app.js` → `WHATSAPP_NUMBER` | Número de WhatsApp de la inmobiliaria, con código de país |
| `admin.js` → `CLOUDINARY_CLOUD` y `CLOUDINARY_PRESET` | Nombre de la cuenta de Cloudinary y un _upload preset_ sin firma (_unsigned_) |
| `index.html` → formulario de contacto | Clave de acceso de Web3Forms |

En Firebase hay que habilitar **Firestore** y **Authentication (email y contraseña)**. Las reglas de seguridad de Firestore tienen que permitir leer a cualquiera y escribir solo a usuarios autenticados.

## 👤 Autor

**Salvador Zumstein** · [GitHub](https://github.com/SalvaZum)
