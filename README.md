# Tienda Alpi

[![CI](https://github.com/matiasfauda23/tienda-alpi/actions/workflows/ci.yml/badge.svg)](https://github.com/matiasfauda23/tienda-alpi/actions/workflows/ci.yml)

Catálogo web de Tienda Alpi (mates térmicos, termos, vasos y bombillas) con precios por escala de cantidad y pedidos por WhatsApp. Incluye un panel de administración para gestionar productos, precios, fotos y contenido del sitio.

**Demo:** [tienda-alpi.netlify.app](https://tienda-alpi.netlify.app) · **API:** [tienda-alpi-api.onrender.com](https://tienda-alpi-api.onrender.com)

> La API corre en el plan gratuito de Render: después de unos 15 minutos sin uso se suspende, y la primera visita puede tardar unos segundos en responder.

## Funcionalidades

**Sitio público**

- Catálogo con filtros por categoría, búsqueda que ignora tildes y mayúsculas ("termico" encuentra "Térmico") y paginación.
- Ficha de producto con sus variantes y la tabla de precios por escala.
- Armador de pedidos: calcula en vivo la escala que corresponde, el total, el ahorro y cuántas unidades faltan para la siguiente escala, y envía el pedido por WhatsApp.
- Páginas de condiciones de venta y preguntas frecuentes escritas en Markdown y renderizadas de forma segura.
- SEO básico: `robots.txt`, `sitemap.xml` y vista previa al compartir enlaces.

**Panel de administración**

- Inicio de sesión con JWT en cookies `httpOnly`, rotación de refresh token y protección CSRF.
- Gestión de productos, variantes, categorías y fotos.
- Edición de escalas de precio y de precios fijos por escala para cada variante.
- Exportación e importación de precios y stock en Excel, con vista previa de los cambios antes de aplicarlos.
- Edición del contenido del sitio (banner, contacto, preguntas frecuentes y condiciones).
- Registro de auditoría de cada cambio hecho desde el panel.
- Borradores automáticos: lo que se escribe en un formulario se recupera si se recarga la página o vence la sesión. Se guardan en el navegador de ese dispositivo durante 7 días como máximo.

## Cómo funcionan los precios por escala

La escala se elige según el **total de unidades del pedido**, sumando todos los productos. Para cada ítem, el precio unitario se resuelve así:

1. Si la variante tiene un precio fijo para esa escala, se usa ese precio.
2. Si no, se aplica el porcentaje de descuento de la escala sobre el precio base.
3. Si la variante tiene un precio de oferta menor que el resultado, gana la oferta.

Esta lógica vive en un paquete propio, [`packages/precios`](packages/precios), sin dependencias de NestJS ni de Next.js. Así la API y la web calculan exactamente lo mismo, y las reglas se prueban con tests unitarios aislados.

## Arquitectura

```mermaid
flowchart LR
  U[Navegador] --> W["Web · Next.js<br/>Netlify"]
  W -->|HTTP| A["API · NestJS<br/>Render"]
  A -->|Prisma| D[("PostgreSQL 17<br/>Neon")]
  A -->|sube fotos| C[Cloudinary]
  W -->|muestra fotos| C
  A -.->|revalida caché| W
  U -->|pedido| WA[WhatsApp]
```

- **Web (Next.js):** renderiza el catálogo en el servidor y lo guarda en caché. Cuando el panel cambia algo, la API llama a un endpoint de revalidación de la web, protegido con un secreto compartido, para que el sitio muestre los datos nuevos sin esperar a que venza la caché.
- **API (NestJS):** organizada por módulos de dominio (`productos`, `categorias`, `escalas`, `pedidos`, `planillas`, `auth`, `auditoria`, etc.). Valida las variables de entorno al arrancar y no inicia si falta alguna o si los secretos son débiles. Usa `helmet` y limita las solicitudes a 100 por minuto.
- **Base de datos:** PostgreSQL con Prisma. Las migraciones se aplican automáticamente en cada deploy (`prisma migrate deploy`).
- **Imágenes:** la API las sube a Cloudinary y la web las sirve desde ahí, ya optimizadas.

### Decisiones de diseño

| Decisión | Motivo |
| --- | --- |
| Paquete `precios` separado | Una sola fuente de verdad para el cálculo, compartida por la API y la web, y testeable sin levantar nada. |
| JWT en cookies `httpOnly` + CSRF | El token no queda expuesto a JavaScript del navegador; el CSRF cubre el riesgo que agregan las cookies. |
| Argon2id para contraseñas | Es el algoritmo recomendado actualmente por OWASP para guardar contraseñas. |
| Una sesión por dispositivo (hasta 5) | Se puede usar el panel en la computadora y en el celular a la vez. "Salir" cierra solo ese dispositivo; al superar el límite se cierra la sesión que lleva más tiempo sin uso. |
| Rotación del refresh token con detección de reutilización | Cada renovación entrega un token nuevo. El anterior se acepta solo hasta que se usa el nuevo, por si la respuesta se perdió en un corte de red. Si aparece uno más viejo (posible robo), se cierra esa sesión. |
| Auditoría con un interceptor | Cada cambio del panel queda registrado sin repetir código en cada endpoint. |
| Pedidos por WhatsApp | Es el canal que ya usa el negocio; no hace falta una pasarela de pago. |
| Datos de producción sin admins ni auditoría | Al copiar la base local a producción se excluyeron esas tablas y se creó un administrador propio, para no llevar credenciales de desarrollo a producción. |

## Stack

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, Vitest
- **Backend:** NestJS, TypeScript, Prisma, Jest
- **Base de datos:** PostgreSQL 17
- **Pruebas de punta a punta:** Playwright
- **Monorepo:** pnpm workspaces
- **Infraestructura:** Netlify (web), Render (API), Neon (base de datos), Cloudinary (imágenes), GitHub Actions (CI)

## Estructura del repositorio

```text
apps/
  api/        API REST con NestJS y Prisma
  web/        Sitio público y panel de administración con Next.js
  e2e/        Pruebas de punta a punta con Playwright
packages/
  precios/    Cálculo de precios por escala, compartido por la API y la web
```

## Cómo correrlo en local

Requisitos: Node 24 o superior, pnpm y Docker (para PostgreSQL).

```bash
pnpm install
cp .env.example .env              # completá las variables
pnpm db:levantar                  # PostgreSQL 17 en Docker
pnpm --filter @tienda-alpi/api prisma:migrar
pnpm --filter @tienda-alpi/api datos:demo     # opcional: carga datos de demostración
pnpm --filter @tienda-alpi/api admin:crear    # crea un usuario para el panel
pnpm build:precios
pnpm api:dev                      # en una terminal
pnpm web:dev                      # en otra terminal
```

La API exige `DATABASE_URL`, `JWT_SECRETO_ACCESO` y `JWT_SECRETO_REFRESH`. Los secretos deben tener al menos 32 caracteres y ser distintos entre sí. Cloudinary es opcional, pero si se configura hacen falta sus tres variables.

## Pruebas y CI

```bash
pnpm verificar   # compila el paquete de precios, verifica tipos y corre los tests unitarios
pnpm e2e         # pruebas de punta a punta con Playwright
```

GitHub Actions corre en cada push y pull request a `main`: primero la verificación de tipos y los tests unitarios, y después las pruebas E2E contra un PostgreSQL temporal. Si una prueba E2E falla, se guarda el reporte de Playwright.

## Deploy

- **Web:** Netlify compila `apps/web` en cada push a `main`.
- **API:** Render ejecuta `pnpm build:api` y `pnpm start:api` en cada push a `main`. `start:api` aplica las migraciones pendientes antes de arrancar.
- **Base de datos:** Neon (PostgreSQL 17).

## Pendientes

- **Borrar la columna `hash_refresh_token` de `administradores`:** quedó sin uso desde que las sesiones viven en `sesiones_admin`. Se elimina en un deploy posterior, con su propia migración, para no romper la versión anterior de la API mientras Render hace el cambio.
- **Poner un tope de tiempo al refresh token anterior:** se sigue aceptando después de una renovación, por si la respuesta se perdió por un corte, pero solo deja de valer cuando se usa el nuevo o vence la sesión. Conviene limitarlo a unos minutos (`auth.service.ts`).
- **Borrar el borrador que coincide con lo guardado:** no se ofrece recuperarlo, pero queda en el navegador hasta 7 días. Mientras tanto, al salir del panel se avisa que hay cambios sin guardar aunque no los haya (`borradores.ts`).
- **Borrar el borrador de precios por escala de una variante eliminada:** al eliminarla se borra solo el borrador de sus datos; el de sus precios queda huérfano hasta que vence, con el mismo aviso de más al salir (`seccion-variantes.tsx`).
- **Avisar bien cuando el navegador no permite guardar borradores:** si el almacenamiento está bloqueado o lleno, el formulario funciona, pero el aviso de salida igual promete que lo escrito se va a encontrar al volver (`cambios-sin-guardar.tsx`).
