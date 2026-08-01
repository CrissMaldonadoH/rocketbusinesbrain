# Rocket Business Brain — Portal clínico (Next.js + Microsoft 365 login)

Next.js 14 (App Router) + TypeScript + Tailwind CSS. Autenticación con
**Microsoft 365 / Microsoft Entra ID** vía [NextAuth.js](https://next-auth.js.org/).
Renderizado en servidor (no es una SPA estática) — todas las páginas
protegidas se validan en el servidor en cada request.

## 1. Requisitos

- Node.js 18.18+ (recomendado 20 LTS)
- Una cuenta de Microsoft Entra ID (Azure AD) con permisos para crear App Registrations

## 2. Instalación local

```bash
npm install
cp .env.local.example .env.local
```

Completa `.env.local` con los valores que obtienes en el paso 3.

```bash
npm run dev
```

Abre http://localhost:3000

## 3. Configurar el App Registration en Microsoft Entra ID

Sigue estos pasos exactamente en este orden.

### 3.1 Crear el registro de la aplicación

1. Entra a [Azure Portal](https://portal.azure.com) → busca **"Microsoft Entra ID"**.
2. En el menú lateral, ve a **App registrations** → **New registration**.
3. Completa:
   - **Name**: `Rocket Business Brain Portal` (o el nombre que prefieras — solo es descriptivo).
   - **Supported account types**: elige según tu caso:
     - *Single tenant* (recomendado para una app clínica interna): "Accounts in this organizational directory only".
     - *Multi-tenant*: solo si varias organizaciones distintas usarán la app.
   - **Redirect URI**: selecciona plataforma **Web** e ingresa:
     - Desarrollo: `http://localhost:3000/api/auth/callback/azure-ad`
     - Producción: `https://TU-DOMINIO.com/api/auth/callback/azure-ad`
4. Clic en **Register**.

### 3.2 Guardar el Client ID y Tenant ID

En la página **Overview** del App Registration recién creado, copia:
- **Application (client) ID** → esto va en `AZURE_AD_CLIENT_ID`
- **Directory (tenant) ID** → esto va en `AZURE_AD_TENANT_ID`

### 3.3 Crear el Client Secret

1. Ve a **Certificates & secrets** → pestaña **Client secrets** → **New client secret**.
2. Ponle una descripción (ej. `Rocket Business Brain-portal-prod`) y elige una expiración
   (recomendado 6–12 meses; tendrás que rotarlo antes de que expire).
3. Clic en **Add**.
4. **Copia el "Value" inmediatamente** (no el "Secret ID") — Azure solo lo
   muestra una vez. Esto va en `AZURE_AD_CLIENT_SECRET`.

### 3.4 Configurar permisos de API (Microsoft Graph)

1. Ve a **API permissions**.
2. Debería existir por defecto `User.Read` (Microsoft Graph, delegado). Si no
   está, añádelo con **Add a permission → Microsoft Graph → Delegated
   permissions → User.Read**.
3. Si tu organización requiere consentimiento del administrador, clic en
   **Grant admin consent for [tu organización]**.

### 3.5 (Opcional) Restringir quién puede iniciar sesión

Si quieres limitar el acceso a un grupo específico de personal médico:

1. Ve a **Enterprise applications** → busca tu app (mismo nombre) → **Properties**.
2. Activa **Assignment required?** = `Yes`.
3. Ve a **Users and groups** → **Add user/group** y asigna solo al personal
   autorizado. Con esto, cualquier otra cuenta del tenant recibirá
   "AADSTS50105" al intentar entrar, y NextAuth lo traducirá al mensaje de
   error que ya maneja `LoginCard.tsx`.

### 3.6 Añadir el Redirect URI de producción

Cuando despliegues, vuelve a **Authentication** en el App Registration y
añade el Redirect URI real de producción (paso 3.1) si no lo hiciste antes.
Puedes tener varios (localhost + staging + producción) simultáneamente.

### 3.7 Variables de entorno finales

```bash
NEXTAUTH_SECRET=   # genera con: openssl rand -base64 32
NEXTAUTH_URL=https://TU-DOMINIO.com   # o http://localhost:3000 en dev
AZURE_AD_CLIENT_ID=<Application (client) ID>
AZURE_AD_CLIENT_SECRET=<Client secret value>
AZURE_AD_TENANT_ID=<Directory (tenant) ID>
```

En producción, configura estas variables como **secretos del entorno de
hosting** (Vercel/Azure App Service/Docker/etc.), nunca las subas al
repositorio.

## 4. Cómo funciona la protección de rutas

- `src/middleware.ts` intercepta **toda ruta excepto `/`** (y los endpoints
  internos de NextAuth / assets estáticos) y exige una sesión válida. Si no
  la hay, redirige a `/` con un `callbackUrl` para volver a la página
  solicitada después de iniciar sesión.
- `src/app/page.tsx` (la página de login) revisa la sesión en el servidor:
  si ya existe una sesión válida, redirige automáticamente a `/dashboard`
  sin mostrar el botón de login.
- `src/app/dashboard/layout.tsx` repite la validación de sesión en el
  servidor como segunda capa de defensa (defensa en profundidad), además de
  usarla para mostrar el nombre/correo del usuario autenticado.

### Escenario: el usuario cierra el navegador y vuelve más tarde

NextAuth guarda la sesión como un **JWT firmado en una cookie httpOnly**
(`session: { strategy: "jwt" }` en `src/lib/auth.ts`), con una expiración de
8 horas (`maxAge`) que se renueva mientras el usuario esté activo
(`updateAge`). Esa cookie persiste aunque el navegador se cierre por
completo:

- Si el usuario reabre la app **antes** de que la cookie expire → el
  servidor valida la cookie en el primer request, la sesión se reconstruye
  y se le redirige directo a `/dashboard` sin pedir credenciales de nuevo.
- Si la cookie **expiró** o fue borrada → se le trata como no autenticado y
  se le muestra la pantalla de login para que vuelva a autenticarse con
  Microsoft 365.

Puedes ajustar la duración de la sesión cambiando `maxAge` en
`src/lib/auth.ts`.

## 5. Estructura del proyecto

```
src/
  app/
    page.tsx                 # Login (pública) — redirige a /dashboard si ya hay sesión
    layout.tsx                # Layout raíz + fuentes + SessionProvider
    globals.css
    dashboard/
      layout.tsx              # Shell autenticado (header, guard de sesión, logout)
      page.tsx                # Contenido del dashboard
    api/auth/[...nextauth]/route.ts   # Endpoint de NextAuth
  components/
    LoginCard.tsx              # Botón "Iniciar sesión con Microsoft 365"
    MicrosoftLogo.tsx
    SignOutButton.tsx
    VitalsLine.tsx             # Elemento gráfico de marca
    Providers.tsx               # SessionProvider (client)
  lib/auth.ts                  # authOptions (provider, sesión, callbacks)
  middleware.ts                 # Protección de rutas
  types/next-auth.d.ts          # Augmentación de tipos de sesión
```

## 6. Paleta de marca

| Uso                          | Token             | Hex       |
|-------------------------------|--------------------|-----------|
| Fondo principal                | `brand-white`       | `#FFFFFF` |
| Acento (detalles pequeños)     | `brand-red`         | `#DF3036` |
| Azul clínico primario           | `clinical-700`       | `#155073` |
| Azul clínico oscuro (headers)  | `clinical-900`       | `#0F3049` |
| Verde/teal de salud (secundario)| `vital-500`          | `#2CA893` |
| Texto / neutrales               | `neutral-*`          | grises    |

`#DF3036` se usa deliberadamente solo en detalles pequeños (el pico de la
línea de pulso, mensajes de error, hover de "cerrar sesión") — nunca como
color dominante — tal como se pidió.

## 7. Producción (uso como server app)

Esta app usa Server Components, cookies httpOnly y middleware — necesita un
entorno con runtime de Node.js (no exportación estática). Funciona
directamente con:

```bash
npm run build
npm run start
```

Despliega en cualquier plataforma que soporte Next.js en modo servidor
(Vercel, Azure App Service, contenedor Docker con `next start`, etc.).
Recuerda registrar el/los Redirect URI(s) reales de cada entorno en el App
Registration (paso 3.6).

## 8. Backend

El backend vive dentro de esta misma app Next.js (monolito), como API Routes
en TypeScript:

```
src/app/backend/
  db/prisma.ts                # Cliente de Prisma (singleton)
  modules/
    empresas/                 # CRUD de empresas
    formularios/               # Pendiente: definición funcional del cliente
    indicadores/                # Pendiente: fórmulas/reglas de scoring
    ia/                          # Pendiente: integración Azure OpenAI/OpenAI
    torre-de-control/            # Pendiente: alcance del módulo admin
src/app/api/
  health/route.ts             # GET /api/health — verifica conexión a la BD
  empresas/route.ts           # GET/POST /api/empresas
prisma/schema.prisma           # Modelo de datos (Usuario, Empresa, Formulario,
                                # ConfiguracionIndicador, ResultadoHistorico)
```

### Puesta en marcha

```bash
# 1. Define DATABASE_URL en .env.local (ver .env.local.example)
# 2. Genera el cliente de Prisma
npm run prisma:generate

# 3. Crea las tablas en tu Postgres local (dev)
npm run prisma:migrate

# 4. Arranca la app y prueba el health check
npm run dev
curl http://localhost:3000/api/health
```

Los módulos `formularios`, `indicadores`, `ia` y `torre-de-control` quedan
como carpetas placeholder: su lógica depende de reglas de negocio, fórmulas
de scoring y alcance funcional que debe definir el cliente (ver la propuesta
comercial).
