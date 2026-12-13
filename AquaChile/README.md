# AquaChile - Backend Spring Boot

API REST para el sistema de reclutamiento y evaluación psicolaboral de
AquaChile. Gestiona autenticación JWT, solicitudes, usuarios, ofertas,
postulaciones públicas, CV en Google Drive y análisis de compatibilidad con IA.

---

## Stack

| Componente | Versión / tecnología |
|---|---|
| Java | 17 |
| Spring Boot | 4.1.2 |
| Maven | Wrapper incluido (`mvnw`) |
| Base de datos | PostgreSQL en Supabase |
| Seguridad | Spring Security + BCrypt + JWT + refresh tokens |
| Documentación | Springdoc OpenAPI / Swagger UI |
| Almacenamiento CV | Google Drive API |
| IA | Groq API |
| Correos | Resend |
| Extracción de texto | Apache Tika |
| Rate limiting | Bucket4j |
| Pruebas | JUnit 5 + Mockito + JaCoCo |

---

## Estado del proyecto

Implementado:

- Login, refresh token, logout y autorización por roles.
- CRUD de solicitudes y usuarios.
- Evaluaciones psicolaborales y cambio de estado.
- CRUD de ofertas para ADMIN y ANALISTA.
- Portal público de ofertas.
- Postulación pública con CV y creación automática de solicitud.
- Integración con Google Drive.
- Análisis IA con Groq.
- Correos con Resend.
- Rate limiting.
- Pruebas unitarias y cobertura con JaCoCo.

---

## Requisitos

- JDK 17.
- Proyecto Supabase con PostgreSQL.
- Credenciales del Session Pooler.
- Credenciales OAuth de Google Drive para probar CV.
- API key de Groq para probar IA.
- Opcional: API key de Resend.

No es necesario instalar Maven; se usa el wrapper incluido.

---

## Configuración

### 1. Base de datos

En `eval-psicolaboral-web/supabase/` están los scripts SQL.

Para una base vacía:

```text
schema.sql
seed.sql
parte3_completo.sql
```

Para una base que ya tenía la Parte 3 anterior:

```text
parte4_origen_historial.sql
parte5_ia_compatibilidad.sql
parte7_ofertas_postulaciones.sql
parte3_5_validacion.sql
```

El esquema incluye tablas de cuentas, candidatos, solicitudes, evaluaciones,
documentos, historial, configuración IA, ofertas, postulantes y postulaciones.

### 2. Archivo `.env`

Crear `AquaChile/.env`:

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

Generar el secreto JWT:

```bash
openssl rand -hex 48
```

El archivo `.env` está ignorado por Git y no debe subirse.

### 3. Ejecutar

Linux/macOS:

```bash
cd AquaChile
bash mvnw spring-boot:run
```

Windows:

```powershell
cd AquaChile
.\mvnw.cmd spring-boot:run
```

Si `mvnw` no tiene permisos:

```bash
chmod +x mvnw
./mvnw spring-boot:run
```

La API queda en:

```text
http://localhost:8080
```

Verificar el log:

```text
Base de datos activa: jdbc:postgresql://... (DB_URL cargada: true)
```

Si aparece H2, el `.env` no se cargó.

---

## URLs útiles

| Recurso | URL |
|---|---|
| Salud | `http://localhost:8080/api/health` |
| Swagger UI | `http://localhost:8080/swagger-ui.html` |
| OpenAPI JSON | `http://localhost:8080/v3/api-docs` |

Swagger expone las rutas de autenticación, solicitudes, usuarios, ofertas,
postulaciones, catálogos y análisis IA.

---

## Autenticación

Login:

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"correo":"admin@aquachile.cl","password":"123"}'
```

Respuesta:

```json
{
  "accessToken": "eyJ...",
  "refreshToken": "R1sj...",
  "tokenType": "Bearer",
  "expiresIn": 1800,
  "usuario": {
    "id": 1,
    "correo": "admin@aquachile.cl",
    "nombre": "Administrador General",
    "rol": "ADMIN"
  }
}
```

Las rutas protegidas usan:

```http
Authorization: Bearer <accessToken>
```

El refresh token rota en cada uso y se revoca en logout.

---

## Endpoints principales

### Autenticación

| Método | Ruta | Acceso |
|---|---|---|
| POST | `/api/auth/login` | Público |
| POST | `/api/auth/refresh` | Público |
| POST | `/api/auth/logout` | Público |
| GET | `/api/auth/me` | Autenticado |

### Solicitudes

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/solicitudes` | ADMIN, ANALISTA, EVALUADOR |
| GET | `/api/solicitudes/{id}` | ADMIN, ANALISTA, EVALUADOR |
| POST | `/api/solicitudes` | ADMIN, ANALISTA, EVALUADOR |
| PUT | `/api/solicitudes/{id}` | ADMIN, EVALUADOR |
| PATCH | `/api/solicitudes/{id}/evaluacion` | ADMIN, EVALUADOR |
| PATCH | `/api/solicitudes/{id}/estado` | ADMIN, EVALUADOR |
| DELETE | `/api/solicitudes/{id}` | ADMIN, EVALUADOR |
| POST | `/api/solicitudes/{id}/cv` | ADMIN, ANALISTA, EVALUADOR |
| GET | `/api/solicitudes/{id}/cv` | ADMIN, ANALISTA, EVALUADOR |
| POST | `/api/solicitudes/{id}/analizar-ia` | ADMIN, ANALISTA, EVALUADOR |

### Ofertas administrativas

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/ofertas` | ADMIN, ANALISTA |
| GET | `/api/ofertas/{id}` | ADMIN, ANALISTA |
| POST | `/api/ofertas` | ADMIN, ANALISTA |
| PUT | `/api/ofertas/{id}` | ADMIN, ANALISTA |
| PATCH | `/api/ofertas/{id}/publicar` | ADMIN, ANALISTA |
| PATCH | `/api/ofertas/{id}/despublicar` | ADMIN, ANALISTA |
| DELETE | `/api/ofertas/{id}` | ADMIN, ANALISTA |
| GET | `/api/ofertas/{id}/postulaciones` | ADMIN, ANALISTA |

### Ofertas públicas y postulación

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/ofertas/publicas` | Público |
| GET | `/api/ofertas/publicas/{id}` | Público |
| POST | `/api/ofertas/publicas/{id}/postular` | Público multipart |

La postulación usa `multipart/form-data`:

- `datos`: JSON con nombre, RUT, correo, teléfono y observaciones.
- `cv`: archivo PDF, DOC o DOCX de máximo 10 MB.

### Postulaciones

| Método | Ruta | Acceso |
|---|---|---|
| PATCH | `/api/postulaciones/{id}/estado` | ADMIN, ANALISTA |
| GET | `/api/postulaciones/{id}/cv` | ADMIN, ANALISTA |

### Usuarios

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/usuarios` | ADMIN |
| POST | `/api/usuarios` | ADMIN |
| PUT | `/api/usuarios/{id}` | ADMIN |
| DELETE | `/api/usuarios/{id}` | ADMIN |

### Catálogos

| Ruta | Contenido |
|---|---|
| `/api/catalogos/familias-cargo` | Familias de cargo |
| `/api/catalogos/estados` | Estados de solicitud |
| `/api/catalogos/resultados` | Resultados de evaluación |
| `/api/catalogos/roles` | Roles |

---

## Flujo de postulación pública

1. Se valida que la oferta esté publicada y tenga cupos.
2. Se valida el CV por extensión, tamaño y firma del archivo.
3. Se crea o actualiza el postulante por RUT.
4. Se crea la carpeta de Drive `{nombre} - {RUT}`.
5. Se sube el CV.
6. Se guarda el `cv_drive_file_id`.
7. Se crea la postulación.
8. Se crea automáticamente una solicitud de evaluación.
9. Se enlaza la postulación con la solicitud.
10. Se envía correo de confirmación si Resend está configurado.

Si falla el guardado en base después de subir el CV, el backend intenta borrar el
archivo de Drive.

---

## Integración IA

Endpoint:

```text
POST /api/solicitudes/{id}/analizar-ia
```

El backend:

1. Descarga el CV desde Drive.
2. Extrae el texto con Apache Tika.
3. Anonimiza correo, teléfono y RUT.
4. Envía el CV y el perfil del cargo a Groq.
5. Guarda el resultado en `evaluacion.analisisIa`.

La IA es solo un apoyo. No decide contrataciones.

Requiere `GROQ_API_KEY`.

---

## Roles

| Rol | Solicitudes | Ofertas | Usuarios | Config IA |
|---|---|---|---|---|
| ADMIN | Sí | Sí | Sí | Sí |
| ANALISTA | Sí | Sí | No | No |
| EVALUADOR | Sí | No | No | No |

Las restricciones se aplican en backend con `@PreAuthorize`.

---

## Pruebas

```bash
cd AquaChile
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk
bash mvnw verify
```

En Windows:

```powershell
.\mvnw.cmd verify
```

Incluye:

- JUnit 5.
- Mockito.
- JaCoCo con umbral de 85%.
- Pruebas de autenticación, JWT, solicitudes, ofertas, postulaciones, cuentas,
  CV y controladores.

Reporte:

```text
AquaChile/target/site/jacoco/index.html
```

Estado actual:

- 54 pruebas.
- Cobertura de líneas: 85.68%.
- Build: correcto.

---

## Seguridad

- JWT con access token y refresh token rotativo.
- Passwords con BCrypt.
- Refresh tokens almacenados como hash SHA-256.
- Endpoints administrativos protegidos por rol.
- Rutas públicas limitadas.
- Rate limiting por IP.
- Validación de CV por extensión, tamaño y firma.
- Credenciales fuera del repositorio.
- No exponer `DB_PASSWORD`, `JWT_SECRET`, `GOOGLE_CLIENT_SECRET`,
  `GOOGLE_REFRESH_TOKEN`, `GROQ_API_KEY` ni `RESEND_API_KEY`.

---

## Problemas frecuentes

### Backend arranca con H2

El `.env` no se cargó. Revisar:

- que exista `AquaChile/.env`;
- que `DB_URL` esté definido;
- que la working directory sea `AquaChile` o la raíz del repositorio;
- el log `Base de datos activa`.

### Error de CORS en el navegador

Agregar el origen exacto a `CORS_ALLOWED_ORIGINS` y reiniciar el backend.

Ejemplo:

```env
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### Google Drive responde `invalid_client`

El Client ID/Secret no existe o no corresponde. Revisar Google Cloud Console.

### Google Drive responde `invalid_grant`

El refresh token está revocado, vencido o fue generado con otro Client ID/Secret.
Generar uno nuevo con el mismo cliente y el scope de Drive.

### IA no funciona

Falta `GROQ_API_KEY` o la key no es válida.

### Correos no llegan

Revisar `RESEND_API_KEY`, `RESEND_FROM` y la verificación del dominio en Resend.
El correo no bloquea la postulación.

---

## Estructura

```text
AquaChile/
├── src/main/java/cl/aquachile/evalpsi/
│   ├── config/
│   ├── controller/
│   ├── dto/
│   ├── enums/
│   ├── exception/
│   ├── mapper/
│   ├── model/
│   ├── repository/
│   ├── security/
│   └── service/
├── src/test/java/
├── src/main/resources/application.yml
├── .env.example
└── pom.xml
```
