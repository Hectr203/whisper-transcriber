# Estándar de Producción y Diseño 3D PBR en `video-studio-3d`

Aplicar la [precedencia](precedencia.md) y el [contrato común](../agentes/contrato-agente.md).

## 1. Estándar Permanente (Modular y Editable) de Diseño 3D y Aislamiento Estricto (`video-studio-3d` vs `video-studio-2d`)
- **Separación total de entornos:** Toda producción tridimensional con mallas, materiales físicos PBR, cámaras orbitales WebGL y simulaciones físicas/de capas reside exclusivamente en **`video-studio-3d/`** (Backend FastAPI en puerto `8010`, sin frontend web). Jamás mezclar proyectos 3D dentro de `video-studio-2d/`.
- **Estándar Visual Permanente por Defecto (`estilo-cartoon-3d-pbr-dinamico`):** Todo nuevo video 3D explicativo, narrativo o de curiosidades adopta por defecto (manteniéndose siempre modular y editable para futuras mejoras) la línea visual, cinemática, física y sonora definida en [`estilo-cartoon-3d-pbr-dinamico`](../skills/estilo-cartoon-3d-pbr-dinamico/SKILL.md) (respaldada técnicamente por `StudioStage3D` y `estilo-estudio-3d-pbr` cuando se solicite fotorrealismo industrial puro):
  - **Personajes *Chibi-Hero* Continuos y Editables (`CartoonHero3D`):** Proporción `2.5–3` cabezas, extremidades cónicas sin huecos (cero bolitas y palitos), contorno de tinta `THREE.BackSide` (`#0b0d10`, `1.055x`), ojos expresivos con doble *catchlight*, pelo esculpido cartoon (con diferenciación clara de edad/rol) y vestuario modular.
  - **Texturas PBR, Geometría Orgánica y Físicas de Líquidos:** Uso obligatorio de `THREE.CanvasTexture` (`color` + `bumpMap`) en superficies grandes, vegetación orgánica arqueada con pliegue en V (`BufferGeometry`, prohibidas esferas aplastadas), grietas ramificadas (`CatmullRomCurve3`, prohibidos asteriscos), vehículos esculpidos y fluidos continuos balísticos (`TubeGeometry` + gotas estiradas + ondas de impacto, prohibidas pelotas sueltas).
  - **Arquitectura Modular y Editable:** Cada proyecto mantiene editables sus módulos de personajes, props, vehículos, fluidos y texturas para crear libremente nuevas escenas y personajes en videos futuros **sin degradar este estándar de calidad**.
- **Organización cronológica obligatoria por canal/empresa:**
  - Producciones oficiales: `video-studio-3d/projects/<canal-o-empresa>/<YYYY-MM-DD>/<slug>/` (creado exclusivamente mediante `python3 scripts/nuevo_video.py`).
  - Prototipos y pruebas: `video-studio-3d/proyectos-test/<slug>/` (protegido por hook).
  - Cada proyecto aloja sus assets en `assets/`, previsualizaciones en `previews/` y entregables finales en `renders/` (`renders/<slug>.mp4` y `renders/miniatura-vertical.png` / `renders/miniatura-horizontal.png`).
- **Activos globales compartidos sin duplicidad:** Ambos estudios comparten `studio-shared/assets/` para fuentes, catálogo de audios e historial anti-repetición, manteniendo contextos e ideas por marca aislados en `Agencia_Principal/contexts/brands/<marca>/`.

## 2. Motor Técnico 3D, Iluminación Viva y Cinematografía Multicámara (`@remotion/three`)
- **100 % Determinista por Fotograma:** Todo movimiento de cámara, personaje, líquido, maquinaria o despiece debe calcularse en función de `useCurrentFrame()` (cero `useFrame` impuro).
- **Iluminación Direccional de 3 Puntos sin Lavado de Color (`StudioStage3D`):** Configurar `StudioStage3D` con ambiente contenido (`lightScale={0.42–0.48}`, `environmentIntensity={0.36}`, `exposure={0.92}`) y añadir luz clave cálida + *rim light* de contraste + luz de acento para obtener colores vivos y nítidos sin tonos pastel lavados, renderizando con `chromiumOptions = {gl: 'angle'}`.
- **Cinematografía Dinámica Multicámara (Cero Planos Estáticos o Pegados):**
  - Encuadre respirable (`z = 8.0–11.5`, `fov = 42–44`) alternando planos generales amplios, contrapicados, picados, contraplanos y acercamientos puntuales.
  - Desglosar cada bloque narrativo en **3 sub-planos activos (~2.2–2.8 s/plano)** conectados con transiciones suaves (`easeInOutCubic` ~14 frames), *whip-pan wipes*, *snap pull-backs*, *camera shake* en impactos y efectos visuales atmosféricos.
- **Geometría Procedural Original + Soporte `.glb` Opcional:** Construir piezas técnicas y escenografía a medida directamente en TypeScript; usar `useGLTF` solo cuando se requiera un modelo orgánico complejo. Prohibido reutilizar elementos de anillos.

## 3. Estándar Inamovible de Audio 3-Bus, Música Libre de Copyright y QA
- **Bus 1 — Voz Principal (`1.0`):** ElevenLabs (`eleven_multilingual_v2` o `eleven_flash_v2_5` con configuración expresiva `stability: 0.32–0.34`, `similarity_boost: 0.84`, `style: 0.65–0.68`, `use_speaker_boost: true`; Brian `nPczCjzI2devNBz1zQrb` o Charlie `IKne3meq5aSn9XLyUdCD`) vía Gateway Multi-Cuenta.
- **Bus 2 — Efectos de Sonido SFX (`0.16–0.23`):** `15–25+` cues sincronizados al fotograma exacto con librería local libre de copyright (`studio-shared/assets/sfx/`) y síntesis procedural limpia (`earshot` / WAV) sin saturar ni competir con la voz.
- **Bus 3 — Música de Fondo BGM a Bajo Volumen (`0.09–0.11` con voz / `0.20–0.24` en pausas, Curaduría Inteligente Anti-Copyright YouTube):** Seleccionar la canción según la emoción del video y sin repetir pistas recientes mediante `python3 scripts/curar_musica_youtube_safe.py --historia "<tema y emoción>" --proyecto <slug> --preparar-destino <proyecto>/public/score.mp3`. **Prohibido usar música comercial o de videojuegos con Content ID.** Emplear exclusivamente pistas verificadas en `studio-shared/assets/music/YouTube_Audio_Library_Safe/` (entregando el crédito CC-BY desde `CREDITS.md` cuando aplique).
- **Resolución mínima:** `1080×1920` (`9:16`), `1920×1080` (`16:9`) o `1:1`/`4:5` comercial.
- **Puerta de Calidad Pre-Render:** Generar e inspeccionar obligatoriamente `render.mjs --stills` (`renders/contact-sheet.jpg` y miniatura), validar compilación TypeScript (`tsc --noEmit`) y comprobar `renders/qa_audio.json` con `EBU R128 QA: PASS` (`-18` a `-19 LUFS`, True Peak `< -1.0 dBFS`) antes de entregar.
