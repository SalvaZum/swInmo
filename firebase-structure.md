# 🔥 Estructura de Firebase para Inmobiliaria

## Firestore Collections

### `/properties/{propertyId}`

```json
{
  "id": "auto-generated",
  "type": "CASA | LOTE | DEPARTAMENTO | LOCAL_COMERCIAL | GALPON | OFICINA | FINCA",
  "operation": "VENTA | ALQUILER | ALQUILER_TEMPORARIO",
  "status": "active | inactive | reserved | sold",
  
  "location": {
    "province": "Córdoba",
    "city": "Agua de Oro",
    "neighborhood": "El Manzano",
    "address": "Calle Falsa 123",
    "lat": -31.0449,
    "lng": -64.1843
  },
  
  "price": {
    "amount": 75000,
    "currency": "USD | ARS",
    "negotiable": true
  },
  
  "images": [
    "https://firebasestorage.../img1.jpg",
    "https://firebasestorage.../img2.jpg"
  ],
  
  "features": {
    "surface_lot": 500,
    "surface_covered": 180,
    "bedrooms": 3,
    "bathrooms": 2,
    "garage": true,
    "pool": false,
    "bbq": true,
    "patio": true,
    "balcony": false,
    "deposit": false,
    "amenities": false,
    "height": null,
    "offices": null,
    "front_width": null,
    "lot_type": null,
    "view": null,
    "ambientes": null
  },
  
  "services": {
    "water": true,
    "electricity": true,
    "wifi": false,
    "gas": true,
    "sewage": false,
    "paved_street": true
  },
  
  "description": "Texto libre de descripción...",
  "extra": "Campo libre para otros datos",
  
  "agent_id": "uid-del-agente",
  "created_at": "Timestamp",
  "updated_at": "Timestamp"
}
```

### `/agents/{agentId}`
```json
{
  "uid": "firebase-auth-uid",
  "name": "Juan García",
  "email": "juan@inmobiliaria.com",
  "phone": "+5493512345678",
  "role": "admin | agent",
  "created_at": "Timestamp"
}
```

## Firebase Storage
```
/properties/{propertyId}/image_0.jpg
/properties/{propertyId}/image_1.jpg
...
```

## Reglas de Firestore (firestore.rules)
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Propiedades: lectura pública, escritura solo autenticados
    match /properties/{id} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    // Agentes: solo autenticados
    match /agents/{id} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## Reglas de Storage (storage.rules)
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

## Índices compuestos recomendados (Firestore Indexes)
- `status ASC, type ASC, created_at DESC`
- `status ASC, operation ASC, created_at DESC`
- `status ASC, location.city ASC, created_at DESC`
- `status ASC, price.amount ASC`
