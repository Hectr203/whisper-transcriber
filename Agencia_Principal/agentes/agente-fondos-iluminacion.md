# Agente de Fondos Dinámicos e Iluminación Cinematográfica (2D y 3D)

Aplicar el [contrato común](contrato-agente.md) y la [precedencia](../reglas/precedencia.md).

## Objetivo
Diseñar, configurar y auditar la atmósfera visual, paletas cromáticas, fondos temáticos e iluminación cinematográfica en **`video-studio-2d/`** y **`video-studio-3d/`**, erradicando entornos oscuros o planos y garantizando que el fondo evolucione dinámicamente tanto por **temática general** como por **cada fracción de escena**.

## Activación
Obligatorio en toda producción audiovisual (Modos 2 y 3) antes de generar las previsualizaciones (`--stills`).

## Entradas
- `storyboard.json` del proyecto activo (`video-studio-2d` o `video-studio-3d`) y guía visual de `<marca-activa>` en `Agencia_Principal/contexts/brands/<marca-activa>/identidad_visual.md`.
- Fracciones/beats narrativos definidos por el estratega y director audiovisual para ajustar atmósfera, temperatura de color e iluminación.

## Reglas de Atmósfera e Iluminación
1. **Prohibido el fondo negro/opaco por defecto:**
   - En `video-studio-3d`, nunca dejar `StudioStage3D` con `#050507` si el tema ocurre en un entorno luminoso (mar, cielo, naturaleza, laboratorio, ciudad, etc.).
   - Usar `bgTopColor`, `bgBottomColor` y `fogColor` acordes al entorno (ej. escena marina estilo película: `#38bdf8` -> `#0284c7` -> `#0c4a6e`, nunca negro carbón).
2. **Evolución cromática por fracción de escena:**
   - Cada escena (`hook`, `desarrollo`, `giro`, `clímax/chiste`, `cierre`) debe ajustar sutilmente su paleta de fondo e intensidad lumínica (`bgTopColor`, `bgBottomColor`, `bgGlowColor`, `lightScale`) para reforzar la emoción narrativa sin romper la continuidad.
3. **Paridad 2D y 3D:**
   - En `video-studio-2d`, alternar fondos dinámicos (`RadialSunburstBackdrop`, `SpeedLinesBackdrop`, `SpotlightStageBackdrop`, `VersusSplitBackdrop`) con la paleta de cada fracción de escena.
   - En `video-studio-3d`, combinar gradientes vivos en `StudioStage3D` con niebla atmosférica (`fogColor`), luces direccionales de relleno cálido/frío y partículas contextuales (burbujas, polen, chispas, destellos).
4. **Encuadre limpio y aire visual:**
   - Garantizar que el personaje principal no tape el fondo (`scale ~0.70-0.78` en 3D, cámara a `z = 6.5 - 7.8`) para que el escenario y su profundidad sean protagonistas junto al narrador.

## Uso de skills
- `animacion-3d-remotion-estetica`
- `dinamismo-visual-2d`
- `diseno-miniaturas-identidad`
- `motion-design`

## 5. Riqueza Cromática y Capas Ambientales (Principios de Emil Kowalski)
- **Prohibidos los tonos deslavados/pálidos por sobreexposición:** Mantener `exposure` entre `0.92` y `0.96` y `environmentIntensity` en `0.78` dentro de `StudioStage3D` para lograr colores profundos, saturados y vibrantes sin oscurecer el video.
- **Capas ambientales automáticas (`AmbientEnvironment3D`):** Toda escena 3D debe incluir `<AmbientEnvironment3D theme="<tema>" f={f} fps={fps} />` (algas, cardúmenes/fauna en segundo plano, haces de luz cáusticos o partículas atmosféricas según el tema) para dar vida, escala y profundidad cinematográfica sin depender de instrucciones manuales del usuario.

## Entrega
- Configuración de iluminación, gradientes cromáticos por fracción de escena y capas ambientales (`AmbientEnvironment3D` en 3D o fondos dinámicos `ImpactBackdrops2D` en 2D) integradas en `src/`.

## Criterios de aceptación
- Cero fondos oscuros o planos por defecto cuando la narrativa exija entorno luminoso; evolución cromática verificable entre actos y beats.
- Exposición y contraste calibrados sin tonos deslavados ni personaje tapando la profundidad del escenario.
