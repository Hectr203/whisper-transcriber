# Estándar de Producción Híbrida 2D + 3D (`video-studio-hybrid`)

Aplicar la [precedencia](precedencia.md) y el [contrato común](../agentes/contrato-agente.md).

## 1. Arquitectura Híbrida Open-Core (`video-studio-hybrid/`)
- **Separación estricta de entornos:** Toda producción híbrida que combine escenarios PBR en Three.js con personajes 2D ilustrados tipo *Cutout Stick-Hero* proyectados dentro del espacio 3D reside en **`video-studio-hybrid/`**. Comparte `studio-shared/` para activos globales (audio, fuentes) y mantiene aisladas las marcas en `Agencia_Principal/contexts/brands/<marca-activa>/`.
- **Estándar Visual Modular y Editable (`estilo-hibrido-2d-3d-dinamico`):** Regido por [`estilo-hibrido-2d-3d-dinamico`](../skills/estilo-hibrido-2d-3d-dinamico/SKILL.md):
  - **Capa Pública (`video-studio-hybrid/shared-art-hybrid/`, versionada en Git):** `HybridStage3D.tsx` (iluminación PBR equilibrada + helpers suaves `easeInOutCubic`/`lerp3`), `CutoutHeroPublic2DIn3D.tsx` (personaje base Canvas2D → `THREE.CanvasTexture` transparente sobre planos 3D con sombra real) y `HybridWorldProps3D.tsx` (`HybridArchStreet3D` con arco monumental de piedra, árboles 3D naturalistas ramificados, bloques extruidos gigantes `GiantExtrudedStat3D` y `TrafficCone3D`).
  - **Capa Privada Local (`video-studio-hybrid/shared-art-hybrid/privado/pro-hybrid-pack/`, ignorada en Git):** Cuando exista en la máquina del autor, activar extremidades flexibles tipo tubo en S, dedos tubulares articulados, bufandas e hilos sueltos, FX de director y la tarjeta privada de cierre instalada en `studio-shared/assets/brand-private/BrandCard.tsx` (en proyectos públicos o clientes externos usar `BrandOutroCard` de `shared-art/components/BrandCard.tsx`).
- **Organización cronológica obligatoria:**
  - Producciones oficiales: `video-studio-hybrid/projects/<canal-o-empresa>/<YYYY-MM-DD>/<slug>/` (creado con `python3 scripts/nuevo_video.py --estudio hybrid ...`).
  - Prototipos y pruebas: `video-studio-hybrid/proyectos-test/<slug>/` (protegido por hook).

## 2. Reglas de Render Determinista, Cámara Orbital y Físicas
- **100 % Determinista por Fotograma:** Todo movimiento de cámara, dibujo Canvas2D del personaje, vehículo, fluido o árbol debe calcularse a partir de `useCurrentFrame()` (cero `useFrame` impuro).
- **Cinematografía 3D Fluida:** 3 sub-planos por escena (~2.2–2.8 s/plano) alternando planos generales amplios, contrapicados, acercamientos y barridos suaves mediante `easeInOutCubic` (14 frames), evitando mantener un ángulo fijo > 3 s.
- **Render WebGL estable:** Mantener `chromiumOptions = {gl: 'angle'}` y limpiar memorias GPU (`tex.dispose()`) al desmontar texturas dinámicas.

## 3. Estándar de Audio 3-Bus y Curaduría Inteligente Anti-Copyright YouTube
- **Bus 1 — Voz Dinámica (`1.0`):** ElevenLabs (`eleven_multilingual_v2` o `eleven_flash_v2_5` con configuración expresiva) vía Gateway Multi-Cuenta.
- **Bus 2 — SFX Calibrados (`0.16–0.23`):** `20–32+` cues sincronizados al cuadro exacto sin truncar duración.
- **Bus 3 — Música BGM a Bajo Volumen (`0.09–0.11` en habla / `0.20–0.24` en pausas):** Seleccionada inteligentemente según emoción y sin repetición mediante `python3 scripts/curar_musica_youtube_safe.py --historia "<tema y emoción>" --proyecto <slug> --preparar-destino <proyecto>/public/score.mp3` (exclusivamente desde `studio-shared/assets/music/YouTube_Audio_Library_Safe/`, cero Content ID).
- **Validación Pre-Entrega:** Inspección visual obligatoria de `render.mjs --stills` (`renders/contact-sheet.jpg` y miniatura) + `renders/qa_audio.json` en `EBU R128 QA: PASS` (`-18` a `-19 LUFS`, True Peak `< -1.0 dBFS`).
