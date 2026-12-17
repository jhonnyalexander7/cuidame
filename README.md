# Cuídame 

Aplicación móvil y panel web para ayudar a adultos mayores con tratamientos continuos a recordar sus tomas, citas médicas y resurtidos en coordinación con cuidadores y una farmacia aliada.

## Estructura del Proyecto

- `database/schema.sql` — Esquema relacional PostgreSQL (compatible con Supabase y políticas RLS).
- `backend/` — API REST en Node.js + Express (autenticación JWT, vinculación por código corto, cálculo automático de resurtidos, registro de tomas, citas y trabajos programados).
- `frontend/` — Aplicación híbrida Ionic 7 + Angular 17 + Capacitor (vista Paciente offline-first, vista Cuidador y Panel Web de Farmacia).

## Requisitos Previos

- Node.js 20+ (probado en Node 24)
- Cuenta gratuita en [Supabase](https://supabase.com) (o PostgreSQL local)
- Android Studio (para generar el APK con Capacitor)

## Inicio Rápido

### 1. Base de datos (Supabase / PostgreSQL)
Ejecuta el contenido de `database/schema.sql` en el **SQL Editor** de Supabase (o en tu instancia local de PostgreSQL con DBeaver).

### 2. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### 3. Frontend (Ionic + Angular)
```bash
cd frontend
npm install
npm start
```

## Estado de la versión beta (Semana 6)

Historias de usuario: 5 completas (HU-01, HU-02, HU-04, HU-05, HU-06) y 2 parciales (HU-03: falta editar y eliminar; HU-07: las citas funcionan, pero la ficha de salud y las mediciones solo existen en el API, sin pantalla).

### Generar el APK
```bash
cd frontend
npm run build
npx cap add android   # solo la primera vez
npx cap sync android
npx cap open android  # compilar el APK desde Android Studio
```
El APK usa el backend desplegado (`PRODUCTION_API_URL` en `frontend/src/app/core/api.service.ts`); en el navegador usa `localhost`.

### Pruebas del backend
```bash
cd backend
npm test
```

### Bugs conocidos
1. Crítico (resuelto): la app apuntaba a `localhost:3000`; ahora usa el backend en Render.
2. Medio: no se pueden editar ni eliminar medicamentos ni citas.
3. Medio: las notificaciones push remotas requieren `FCM_SERVER_KEY`.
4. Medio (resuelto en producción, el backend usa Supabase): sin `DATABASE_URL` los datos se guardan en un JSON local que se pierde al reiniciar un servidor en la nube.
5. Medio: la ficha de salud y las mediciones de presión/glucosa no tienen pantalla en la app.
