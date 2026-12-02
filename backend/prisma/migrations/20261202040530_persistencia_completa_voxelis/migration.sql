-- CreateTable
CREATE TABLE "transcripcion" (
    "id" TEXT NOT NULL,
    "nombre_archivo" TEXT NOT NULL,
    "tipo_archivo" TEXT NOT NULL DEFAULT 'audio',
    "tamano_mb" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "duracion_segundos" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "texto" TEXT NOT NULL,
    "mejorado" BOOLEAN NOT NULL DEFAULT false,
    "modo_mejora" TEXT,
    "proveedor_ia" TEXT,
    "conteo_palabras" INTEGER NOT NULL DEFAULT 0,
    "conteo_caracteres" INTEGER NOT NULL DEFAULT 0,
    "estado" TEXT NOT NULL DEFAULT 'complete',
    "mensaje_error" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transcripcion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesion_fragmento" (
    "id" TEXT NOT NULL,
    "nombre_archivo" TEXT NOT NULL,
    "tipo_medio" TEXT NOT NULL DEFAULT 'audio',
    "duracion_total" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sesion_fragmento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fragmento_media" (
    "id" TEXT NOT NULL,
    "sesion_id" TEXT NOT NULL,
    "indice" INTEGER NOT NULL,
    "nombre" TEXT NOT NULL,
    "nombre_archivo" TEXT NOT NULL,
    "tipo" TEXT NOT NULL DEFAULT 'audio',
    "ext" TEXT NOT NULL DEFAULT 'mp3',
    "duracion" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "inicio" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ruta_blob" TEXT NOT NULL,
    "transcripcion" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fragmento_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversion_audio" (
    "id" TEXT NOT NULL,
    "nombre_original" TEXT NOT NULL,
    "nombre_convertido" TEXT NOT NULL,
    "formato_original" TEXT NOT NULL,
    "formato_destino" TEXT NOT NULL,
    "bitrate" TEXT,
    "sin_perdida" BOOLEAN NOT NULL DEFAULT false,
    "tamano_original_bytes" INTEGER NOT NULL DEFAULT 0,
    "tamano_convertido_bytes" INTEGER NOT NULL DEFAULT 0,
    "duracion_segundos" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ruta_blob" TEXT NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversion_audio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "transcripcion_creado_en_idx" ON "transcripcion"("creado_en");

-- CreateIndex
CREATE INDEX "sesion_fragmento_creado_en_idx" ON "sesion_fragmento"("creado_en");

-- CreateIndex
CREATE INDEX "fragmento_media_sesion_id_indice_idx" ON "fragmento_media"("sesion_id", "indice");

-- CreateIndex
CREATE INDEX "conversion_audio_creado_en_idx" ON "conversion_audio"("creado_en");

-- AddForeignKey
ALTER TABLE "fragmento_media" ADD CONSTRAINT "fragmento_media_sesion_id_fkey" FOREIGN KEY ("sesion_id") REFERENCES "sesion_fragmento"("id") ON DELETE CASCADE ON UPDATE CASCADE;
