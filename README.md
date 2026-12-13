# AquaChile - Sistema de Reclutamiento y Evaluación Psicolaboral

MVP Full Stack para centralizar ofertas laborales, postulaciones, candidatos,
solicitudes de evaluación y seguimiento psicolaboral de AquaChile.

El proyecto combina un frontend React, un backend Spring Boot, base de datos
PostgreSQL en Supabase, almacenamiento de CV en Google Drive y apoyo de IA para
analizar compatibilidad CV-cargo.

---

## Integrantes

- Ignacio Catalán - Frontend
- Brayan González - Base de datos
- Gabriel Vargas - Backend

---

## Arquitectura

```text
Frontend React/Vite
        |
        | HTTP + JWT
        v
Backend Spring Boot
        |
        +--> PostgreSQL / Supabase
        +--> Google Drive (CV)
        +--> Groq (análisis IA)
        +--> Resend (correos)
```

El frontend usa el backend para login JWT, ofertas y postulación pública. El
panel mantiene integración con Supabase para algunos módulos heredados del
caso original.

---

## Funcionalidades

### Portal público

- Listado de ofertas publicadas.
- Filtro por categoría/familia.
- Detalle completo de la oferta.
- Postulación sin iniciar sesión.
- Formulario validado con datos mínimos y CV.
- Carga del CV en una carpeta privada de Google Drive.
- Registro automático de postulante, postulación y solicitud de evaluación.

### Panel interno

- Login con JWT, refresh token y cierre de sesión.
- Sesión por pestaña usando `sessionStorage`.
- Dashboard de solicitudes y estados.
- Búsqueda, filtros y paginación.
- Edición de candidatos.
- Evaluación psicolaboral y cambio de estado.
- Gestión de usuarios para ADMIN.
- Gestión de ofertas para ADMIN y ANALISTA.
- Configuración de IA y perfiles de cargo para ADMIN.

### IA de apoyo

- Análisis de compatibilidad entre CV y perfil del cargo.
- Porcentaje orientativo, resumen, fortalezas, brechas, alertas y preguntas
  sugeridas.
- Revisión humana obligatoria; la IA no decide contrataciones.
- El resultado se guarda en la evaluación de la solicitud.

### Documentos

- CV del postulante.
- Pauta de entrevista.
- Informe psicolaboral.
- Metadatos en base de datos y archivo persistente en Google Drive para el CV
  de postulación pública.

---

## Stack

### Frontend

- React 19
- Vite
- Bootstrap 5
- Bootstrap Icons
- Vitest
- React Testing Library
- user-event
- Cobertura V8

### Backend

- Java 17
- Spring Boot 4.1.2
- Spring Security
- JWT / refresh tokens
- Spring Data JPA
- PostgreSQL / Supabase Session Pooler
- Google Drive API
- Groq API
- Resend
- Apache Tika
- Springdoc OpenAPI / Swagger UI
- JUnit 5 + Mockito + JaCoCo

### Base de datos

- PostgreSQL en Supabase
- Tablas relacionales, vistas, RPC, triggers y RLS
- Scripts SQL versionados en `eval-psicolaboral-web/supabase/`

---

## Estructura del repositorio

```text
.
├── AquaChile/                     # Backend Spring Boot
│   ├── src/main/java/
│   ├── src/test/java/
│   ├── pom.xml
│   └── README.md
├── eval-psicolaboral-web/         # Frontend React + Supabase SQL
│   ├── src/
│   ├── supabase/
│   ├── package.json
│   └── vite.config.js
└── README.md
```

---

## Requisitos

- Node.js 20 o superior.
- JDK 17.
- Proyecto Supabase con base PostgreSQL.
- Credenciales de Google Drive para probar la postulación con CV.
- API key de Groq para probar el análisis IA.
- Opcional: API key de Resend para correos.

---

## Variables de entorno

No subir archivos `.env` ni claves reales al repositorio.

### Frontend: `eval-psicolaboral-web/.env`

```env
VITE_API_URL=http://localhost:8080
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=TU_ANON_KEY
```

La anon/publishable key de Supabase es pública. No usar `service_role` en el
frontend.

### Backend: `AquaChile/.env`

```env
SERVER_PORT=8080
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

DB_URL=jdbc:postgresql://HOST-POOLER:5432/postgres?sslmode=require
DB_USERNAME=postgres.TU-PROJECT-REF
DB_PASSWORD=TU_PASSWORD
DB_DRIVER=org.postgresql.Driver
DB_POOL_SIZE=5
JPA_DDL_AUTO=validate
FLYWAY_ENABLED=false

JWT_SECRET=UN_SECRETO_DE_AL_MENOS_32_CARACTERES
JWT_ACCESS_MINUTES=30
JWT_REFRESH_DAYS=7

GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REFRESH_TOKEN=...

GROQ_API_KEY=...

RESEND_API_KEY=...
RESEND_FROM=AquaChile <onboarding@resend.dev>
```

Para generar el secreto JWT:

```bash
openssl rand -hex 48
```

Si se usa `http://127.0.0.1:5173`, debe estar incluido en
`CORS_ALLOWED_ORIGINS`; de lo contrario el navegador bloqueará el login.

---

## Base de datos y scripts SQL

Los scripts están en `eval-psicolaboral-web/supabase/`.

### Instalación completa

En un proyecto Supabase vacío ejecutar en orden:

```text
schema.sql
seed.sql
parte3_completo.sql
```

`parte3_completo.sql` incluye seguridad, modelo normalizado, catálogos,
backfill, vistas, RPC, triggers, migración de origen/historial, módulo de IA y
ofertas/postulaciones.

### Migraciones incrementales

Para una base que ya tenía la Parte 3 anterior:

```text
parte4_origen_historial.sql
parte5_ia_compatibilidad.sql
parte7_ofertas_postulaciones.sql
parte3_5_validacion.sql
```

Otros scripts:

- `parte6_demo_ia.sql`: datos demo opcionales.
- `fix_login_usuario.sql`: corrección puntual del login Supabase.

---

## Ejecutar backend

```bash
cd AquaChile
bash mvnw spring-boot:run
```

En Windows:

```powershell
.\mvnw.cmd spring-boot:run
```

Verificar:

```text
http://localhost:8080/api/health
http://localhost:8080/swagger-ui.html
http://localhost:8080/v3/api-docs
```

El log debe indicar que la base real está cargada:

```text
Base de datos activa: jdbc:postgresql://... (DB_URL cargada: true)
```

Si aparece H2, el `.env` no se cargó.

---

## Ejecutar frontend

```bash
cd eval-psicolaboral-web
npm install
npm run dev
```

Abrir preferentemente:

```text
http://localhost:5173
```

Usar el mismo origen en todas las pestañas al probar la sesión por pestaña.

---

## Credenciales de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| ADMIN | `admin@aquachile.cl` | `123` |
| ANALISTA | `analista@aquachile.cl` | `123` |
| EVALUADOR | `evaluador@aquachile.cl` | `123` |

Estas cuentas corresponden a datos ficticios de demostración.

---

## Pruebas

### Frontend

```bash
cd eval-psicolaboral-web
npm test
npm run test:coverage
npm run lint
npm run build
```

Reporte de cobertura:

```text
eval-psicolaboral-web/coverage/index.html
```

Estado actual:

- 34 pruebas.
- Cobertura de líneas: 88.78% en el alcance configurado.
- Lint: 0 errores.
- Build: correcto.

### Backend

```bash
cd AquaChile
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk
bash mvnw verify
```

En Windows:

```powershell
.\mvnw.cmd verify
```

Reporte de cobertura:

```text
AquaChile/target/site/jacoco/index.html
```

Estado actual:

- 54 pruebas.
- Cobertura de líneas: 85.68%.
- JaCoCo: umbral 85% cumplido.

---

## Flujo de postulación

1. El administrador crea y publica una oferta.
2. El postulante entra a `/ofertas`.
3. Filtra y abre el detalle.
4. Pulsa “Postular”.
5. Completa datos y adjunta CV.
6. El backend valida el archivo.
7. Se crea/actualiza el postulante por RUT.
8. Se sube el CV a Drive en `{nombre} - {RUT}`.
9. Se guarda el ID del archivo.
10. Se crea la postulación y la solicitud de evaluación enlazada.
11. El equipo interno revisa la solicitud en el panel.

---

## Seguridad

- JWT para endpoints internos.
- `@PreAuthorize` por rol en backend.
- Rutas públicas limitadas a login, salud, ofertas públicas y postulación.
- Botones ocultos por rol en frontend.
- RLS/permisos restringidos en tablas sensibles de Supabase.
- CV almacenado de forma persistente y accedido mediante endpoint protegido.
- Credenciales fuera del repositorio.
- Datos personales y CV de prueba deben ser ficticios.

---

## Limitaciones conocidas

- La IA requiere `GROQ_API_KEY`; sin esa clave el endpoint de análisis responde
  con error de configuración.
- Google Drive requiere credenciales OAuth válidas. Si el refresh token está
  revocado o pertenece a otro cliente, la postulación con CV falla.
- Resend puede requerir un dominio verificado para enviar correos a
  destinatarios externos.
- Algunos módulos heredados del panel aún usan Supabase directamente; el flujo
  nuevo de ofertas, postulación y autenticación usa backend.
- La cobertura frontend está configurada sobre los módulos principales del
  alcance actual; para una cobertura global de todo `src` se deben ampliar las
  pruebas de componentes heredados.

---

## Documentación adicional

- Backend: `AquaChile/README.md`
- Configuración de frontend: `eval-psicolaboral-web/.env.example`
- SQL: `eval-psicolaboral-web/supabase/`
