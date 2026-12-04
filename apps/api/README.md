# API de Tienda Alpi

API REST en NestJS + Prisma + PostgreSQL: catálogo, precios por escala, pedidos, contenido, imágenes (Cloudinary) y autenticación del panel con JWT en cookies httpOnly.

La documentación completa (arquitectura, cómo correrlo en local, pruebas, CI y deploy) está en el [README principal](../../README.md).

## Scripts útiles (desde la raíz del monorepo)

- `pnpm build:api` compila la API.
- `pnpm start:api` la arranca en modo producción.
- `pnpm verificar` corre los tipos y los tests.
