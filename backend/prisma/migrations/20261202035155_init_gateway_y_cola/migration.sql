-- CreateEnum
CREATE TYPE "ProveedorApi" AS ENUM ('GROQ', 'ELEVENLABS', 'NVIDIA');

-- CreateEnum
CREATE TYPE "EstadoCuentaApi" AS ENUM ('ACTIVA', 'ENFRIAMIENTO', 'AGOTADA', 'INVALIDA');

-- CreateEnum
CREATE TYPE "TipoTrabajo" AS ENUM ('TRANSCRIPCION', 'DIVISION_MEDIA', 'EXTRACCION_MEDIA', 'CONVERSION_AUDIO', 'YOUTUBE_ZIP');

-- CreateEnum
CREATE TYPE "EstadoTrabajo" AS ENUM ('PENDIENTE', 'EN_PROCESO', 'COMPLETADO', 'FALLIDO', 'CANCELADO');

-- CreateTable
CREATE TABLE "cuenta_api" (
    "id" TEXT NOT NULL,
    "etiqueta" TEXT NOT NULL,
    "correo" TEXT,
    "proveedor" "ProveedorApi" NOT NULL DEFAULT 'GROQ',
    "clave_cifrada" TEXT NOT NULL,
    "clave_enmascarada" TEXT NOT NULL,
    "prioridad" INTEGER NOT NULL DEFAULT 100,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "estado" "EstadoCuentaApi" NOT NULL DEFAULT 'ACTIVA',
    "enfriamiento_hasta" TIMESTAMP(3),
    "limite_audio_segundos" INTEGER,
    "restante_audio_segundos" INTEGER,
    "reinicio_audio_en" TIMESTAMP(3),
    "limite_tokens" INTEGER,
    "restante_tokens" INTEGER,
    "reinicio_tokens_en" TIMESTAMP(3),
    "limite_peticiones" INTEGER,
    "restante_peticiones" INTEGER,
    "reinicio_peticiones_en" TIMESTAMP(3),
    "presupuesto_tokens_mensual" INTEGER,
    "presupuesto_audio_segundos_mensual" INTEGER,
    "tokens_usados_total" INTEGER NOT NULL DEFAULT 0,
    "audio_segundos_usados_total" INTEGER NOT NULL DEFAULT 0,
    "peticiones_usadas_total" INTEGER NOT NULL DEFAULT 0,
    "ultimo_error" TEXT,
    "ultima_verificacion_en" TIMESTAMP(3),
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cuenta_api_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registro_uso_api" (
    "id" TEXT NOT NULL,
    "cuenta_api_id" TEXT NOT NULL,
    "servicio" TEXT NOT NULL,
    "modelo" TEXT,
    "tokens_usados" INTEGER NOT NULL DEFAULT 0,
    "audio_segundos_usados" INTEGER NOT NULL DEFAULT 0,
    "codigo_http" INTEGER,
    "exito" BOOLEAN NOT NULL DEFAULT true,
    "mensaje_error" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registro_uso_api_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trabajo_cola" (
    "id" TEXT NOT NULL,
    "tipo" "TipoTrabajo" NOT NULL,
    "estado" "EstadoTrabajo" NOT NULL DEFAULT 'PENDIENTE',
    "prioridad" INTEGER NOT NULL DEFAULT 100,
    "progreso" INTEGER NOT NULL DEFAULT 0,
    "etapa" TEXT NOT NULL DEFAULT 'queued',
    "mensaje" TEXT NOT NULL DEFAULT 'En cola...',
    "entrada_json" JSONB,
    "resultado_json" JSONB,
    "error_mensaje" TEXT,
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "max_intentos" INTEGER NOT NULL DEFAULT 2,
    "iniciado_en" TIMESTAMP(3),
    "finalizado_en" TIMESTAMP(3),
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trabajo_cola_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cuenta_api_proveedor_activa_estado_prioridad_idx" ON "cuenta_api"("proveedor", "activa", "estado", "prioridad");

-- CreateIndex
CREATE INDEX "registro_uso_api_cuenta_api_id_creado_en_idx" ON "registro_uso_api"("cuenta_api_id", "creado_en");

-- CreateIndex
CREATE INDEX "trabajo_cola_estado_tipo_prioridad_creado_en_idx" ON "trabajo_cola"("estado", "tipo", "prioridad", "creado_en");

-- AddForeignKey
ALTER TABLE "registro_uso_api" ADD CONSTRAINT "registro_uso_api_cuenta_api_id_fkey" FOREIGN KEY ("cuenta_api_id") REFERENCES "cuenta_api"("id") ON DELETE CASCADE ON UPDATE CASCADE;
