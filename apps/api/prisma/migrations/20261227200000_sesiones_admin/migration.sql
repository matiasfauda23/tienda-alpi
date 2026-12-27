-- Sesiones del panel por dispositivo. Solo agrega una tabla: la versión anterior de la API sigue funcionando.
-- CreateTable
CREATE TABLE "sesiones_admin" (
    "id" UUID NOT NULL,
    "administrador_id" UUID NOT NULL,
    "hash_refresh" VARCHAR(64) NOT NULL,
    "hash_refresh_anterior" VARCHAR(64),
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ultimo_uso_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vence_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sesiones_admin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sesiones_admin_administrador_id_idx" ON "sesiones_admin"("administrador_id");

-- AddForeignKey
ALTER TABLE "sesiones_admin" ADD CONSTRAINT "sesiones_admin_administrador_id_fkey" FOREIGN KEY ("administrador_id") REFERENCES "administradores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

