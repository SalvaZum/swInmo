# 🏠 Sistema Inmobiliaria — Guía de Setup

## Archivos incluidos

| Archivo | Descripción |
|---------|-------------|
| `landing.html` | Página principal con propiedades, buscador y mapa |
| `styles.css` | Estilos de la landing |
| `app.js` | Lógica: Firebase, Leaflet, buscador, modal, paginación |
| `admin.html` | Panel de administración completo |
| `admin.css` | Estilos del admin |
| `admin.js` | Lógica del admin: CRUD, subida de imágenes, auth |
| `firebase-structure.md` | Estructura de la base de datos Firestore |

---

## Paso 1 — Crear proyecto Firebase

1. Ir a [https://console.firebase.google.com](https://console.firebase.google.com)
2. Crear nuevo proyecto
3. Activar **Firestore** (modo producción)
4. Activar **Firebase Authentication** → Email/Password
5. Activar **Firebase Storage**
6. Copiar la configuración del proyecto (icono `</>` en la consola)

---

## Paso 2 — Configurar credenciales

En **`app.js`** y **`admin.html`**, reemplazá:

```javascript
const firebaseConfig = {
  apiKey:            "TU_API_KEY",
  authDomain:        "TU_PROJECT.firebaseapp.com",
  projectId:         "TU_PROJECT_ID",
  storageBucket:     "TU_PROJECT.appspot.com",
  messagingSenderId: "TU_SENDER_ID",
  appId:             "TU_APP_ID"
};
```

---

## Paso 3 — Crear primer usuario admin

En Firebase Console → Authentication → Users → "Add user":
- Email: `admin@tuinmobiliaria.com`
- Contraseña: la que elijas

---

## Paso 4 — Reglas de Firestore

En Firebase Console → Firestore → Rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /properties/{id} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

---

## Paso 5 — Reglas de Storage

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /properties/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

---

## Paso 6 — Configurar WhatsApp

En `app.js`, línea `WHATSAPP_NUMBER`:

```javascript
const WHATSAPP_NUMBER = "5493512345678"; // Código país + número sin "+"
```

---

## Paso 7 — Índices de Firestore

Firebase va a pedirte crear índices compuestos la primera vez que hagas consultas combinadas.
Seguí los links que aparecen en la consola del navegador.

Los índices recomendados están en `firebase-structure.md`.

---

## Cómo agregar propiedades

1. Abrí `admin.html`
2. Ingresá con tu usuario creado en Firebase Auth
3. Completá el formulario (los campos cambian dinámicamente según el tipo)
4. Subí las imágenes
5. Guardá → la propiedad aparece automáticamente en la landing

---

## Obtener coordenadas para el mapa

Usá [https://www.latlong.net/](https://www.latlong.net/) — buscá la dirección y copiá latitud y longitud.

---

## Estructura de carpetas recomendada

```
/tu-proyecto
  ├── index.html        (renombrá landing.html a index.html)
  ├── admin.html
  ├── styles.css
  ├── admin.css
  ├── app.js
  ├── admin.js
  └── firebase-structure.md
```

---

## Preguntas frecuentes

**¿Puedo usar esto con hosting propio?**
Sí, son archivos estáticos. También podés usar Firebase Hosting gratis.

**¿El mapa de Leaflet requiere API key?**
No. OpenStreetMap es 100% gratuito y no requiere registro.

**¿Puedo tener múltiples agentes?**
Sí, creá más usuarios en Firebase Auth. Todos pueden acceder al admin.

**¿Cómo desactivo una propiedad sin eliminarla?**
En el admin, cambiá el Estado a "Inactiva (oculta)". No aparecerá en la landing.
