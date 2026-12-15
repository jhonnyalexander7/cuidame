# Cuídame (antes MediRecuerda)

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
