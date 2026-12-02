---
name: estilo-cartoon-3d-pbr-dinamico
description: Estándar visual, cinemático, físico y sonoro inamovible por defecto para video-studio-3d. Combina personajes Chibi-Hero continuos con contorno de tinta THREE.BackSide (#0b0d10, cero bolitas y palitos), texturas procedurales CanvasTexture (color + bumpMap), físicas de líquidos y geometría orgánica realista, iluminación direccional de 3 puntos sin lavado de color, cinematografía multicámara con transiciones suaves easeInOutCubic cada 2-3s, y mezcla de audio 3-bus libre de copyright (YouTube Audio Library + SFX calibrados + EBU R128). Modular y editable para nuevos personajes y escenas. No usar para proyectos 2D de video-studio-2d.
---

# Diseño Cartoon 3D PBR Dinámico (`estilo-cartoon-3d-pbr-dinamico`)

## Objetivo y alcance
Consolidar como **estándar inamovible de calidad** para todas las producciones futuras de `video-studio-3d` el acabado **Cartoon 3D Estilizado + PBR cinematográfico** (inspirado en proporciones *Chibi-Hero* tipo Brawl Stars / Pixar y contornos tipo Spider-Verse), con colores vivos saturados, físicas creíbles de líquidos y geometría orgánica, dirección de cámara cinematográfica multicorte, y mezcla de audio 3-bus 100 % libre de copyright.

Todo el sistema es **modular y editable**: cada nuevo video puede crear libremente nuevos personajes, vestuarios, vehículos, escenarios y props, manteniendo intacto este piso de calidad visual, dinámica y acústica.

Complementa a `estilo-estudio-3d-pbr` (`StudioStage3D`, render determinista por `useCurrentFrame()`) y `optimizacion-retencion-y-conversion-shorts` (Mid-Roll CTA al `40–45%`, comentario fijado binario y coherencia de hashtags).

---

## Cuándo usar / cuándo no usar
- **Usar (por defecto):** En toda producción 3D nueva de divulgación, curiosidades, ingeniería cotidiana, storytelling o comerciales estilizados en `video-studio-3d/`.
- **No usar:** En proyectos 2D (`video-studio-2d/` — donde solo se hereda la regla de dinamismo cinematográfico y audio 3-bus libre de copyright vía `estandar-animacion-2d.md`), ni cuando el cliente pida explícitamente fotorrealismo industrial puro sin contornos cartoon.

---

## Entradas y requisitos
- Proyecto oficial creado con `python3 scripts/nuevo_video.py --estudio 3d --canal <marca> --slug <slug> --titulo "<Título>"`.
- `ThreeCanvas` / `StudioStage3D` con `chromiumOptions = {gl: 'angle'}`.
- Fuentes display TTF cargadas determinísticamente vía `FontFace` + `delayRender/continueRender` (`studio-shared/assets/fonts/Fredoka-Bold.ttf`, `Montserrat-Black.ttf`, `Montserrat-ExtraBold.ttf`).
- Música de fondo verificada libre de copyright desde `studio-shared/assets/music/YouTube_Audio_Library_Safe/`.

---

## Procedimiento (7 Reglas Inamovibles y Editables)

### 1. Personajes Cartoon 3D Continuos y Editables (`CartoonHero3D` — Cero bolitas y palitos)
- **Proporción *Chibi-Hero*:** Escala de `2.5–3` cabezas para priorizar expresión facial y lectura inmediata en móvil `9:16` y horizontal `16:9`.
- **Anatomía sin huecos:** Extremidades cónicas continuas conectadas a hombros redondeados y cadera esférica (prohibidas cápsulas sueltas con espacios o palitos rígidos).
- **Diferenciación por edad y rol (editable):**
  - *Niños / presentador juvenil:* cabeza proporcionalmente más grande, mejillas redondeadas, cuello corto, vestuario adaptable a la marca y **pelo esculpido cartoon** (flequillo con volumen, capas laterales y mechón/remolino superior; nunca pelo plano o aspecto de "adulto pequeño").
  - *Trabajadores / especialistas / personajes temáticos:* botas estilizadas con puntera redondeada y suela gruesa, guantes/manos grandes con pulgar, cinturón con hebilla metálica y sombreros/cascos moldeados sobre `hairStyle="shortClean"` (sin que sobresalga pelo).
- **Rostro expresivo:** Ojos grandes con esclerótica blanca, iris de color, pupila negra y **doble brillo especular (*catchlight*)**, cejas gruesas inclinables según emoción y boca 3D expresiva.
- **Contorno de Tinta `THREE.BackSide`:** Envolver las piezas principales en una malla hermana escalada `1.055x` con `meshBasicMaterial color="#0b0d10" side={THREE.BackSide}`.

### 2. Texturas Procedurales PBR (`CanvasTexture` + `bumpMap`), Geometría Orgánica y Físicas de Líquidos
- **Cero superficies planas sin textura:** Generar en memoria (`useMemo`) mapas `THREE.CanvasTexture` con `SRGBColorSpace` para color y `bumpMap` lineal para relieve (`asphaltMap`, `sidewalkMap`, `leafMap`, `woodMap`, `earthMap`, `spongeMap`).
- **Vegetación y objetos orgánicos reales:** Prohibido usar esferas aplastadas como hojas (parecen platos). Modelar follaje con `BufferGeometry` arqueado, pliegue en V central, `THREE.DoubleSide`, pecíolo y brote central.
- **Grietas, fracturas y daños realistas:** Prohibido dibujar grietas como asteriscos o cruces simples. Usar curvas ramificadas `CatmullRomCurve3` con variación de grosor y profundidad.
- **Vehículos y maquinaria esculpidos:** Modelar vehículos con carrocería estilizada, ruedas con rin, ejes y suspensión animada (`HeavyTruck3D`, `StylizedCar3D`) cuando la escena requiera tráfico o peso real.
- **Físicas de líquidos continuas (cero pelotas rebotando):** Simular chorros, salpicaduras o filtraciones mediante trayectorias parabólicas balísticas continuas (`TubeGeometry` a lo largo de curvas de velocidad), gotas estiradas alineadas al vector de velocidad y anillos concéntricos de colisión/onda expansiva al impactar superficies.

### 3. Iluminación Direccional de 3 Puntos sin Lavado de Color
- Para evitar que el domo softbox de `StudioStage3D` lave los colores hacia tonos pálidos/pastel:
  - Configurar `StudioStage3D` con `lightScale={0.42–0.48}`, `environmentIntensity={0.36}`, `exposure={0.92}`.
  - Añadir iluminación direccional propia: **luz clave cálida** (`intensity: 2.35`, `#fff5d6`), **rim light de contraste** (`intensity: 1.1–1.4`, `#38bdf8` o acento de marca `#d7f36b`) y **luz de acento puntual**.

### 4. Cinematografía Dinámica Multicámara y Transiciones Suaves (Cero Planos Pegados)
- **Encuadre respirable y variado (`z = 8.0–11.5`, `fov = 42–44`):** Prohibido mantener la cámara pegada a los personajes todo el video. Alternar planos generales amplios (*establishing wide*), contrapicados (*low-angle*), picados (*high-angle*), contraplanos (*reverse shots*) y acercamientos dramáticos solo en momentos puntuales.
- **Cadencia cinematográfica de 3 planos por bloque narrativo (~2.2–2.8 s/plano):** Desglosar cada escena en sub-planos activos (ej. 16 bloques × 3 planos = 48 encuadres continuos en un Short de ~65 s) para que siempre haya movimiento y evolución visual.
- **Transiciones fluidas (`easeInOutCubic`):** Interpolar cambios de cámara entre sub-planos en ~14 frames con curvas suaves, combinando cortes motivados con *whip-pan wipes* direccionales, *snap pull-backs*, sacudidas de cámara (*camera shake*) en impactos, destellos atmosféricos (rayos/sol) y HUDs diegéticos (calendarios, medidores).

### 5. Arquitectura Modular y Editable por Proyecto
- Mantener separados y editables los módulos de cada producción (`CartoonHero3D.tsx`, `PbrTextures3D.ts`, `FluidAndVehicles3D.tsx`, `StreetProps3D.tsx`, `Film.tsx`) para crear o ajustar personajes, props y escenas futuras sin reescribir el motor ni degradar el estándar.

### 6. Mezcla de Audio 3-Bus Calibrada y Música 100 % Libre de Copyright
- **Bus 1 — Voz (ganancia `1.0`):** ElevenLabs (`eleven_multilingual_v2` o `eleven_flash_v2_5`, voz expresiva con `stability: 0.32–0.34`, `similarity_boost: 0.84`, `style: 0.65–0.68`, `use_speaker_boost: true`; Charlie `IKne3meq5aSn9XLyUdCD` o Brian `nPczCjzI2devNBz1zQrb`).
- **Bus 2 — Efectos de Sonido SFX (ganancia `0.16–0.23`):** `15–25+` cues sincronizados al fotograma exacto (impactos, grietas, salpicaduras, motores, transiciones, pops) combinando librería local sin copyright (`studio-shared/assets/sfx/`) y síntesis procedural limpia (`earshot` / Python WAV) sin saturar ni tapar la locución.
- **Bus 3 — Música de Fondo BGM (ganancia `0.11` con voz / `0.24` en pausas):** Auto-ducking obligatorio sobre `voiceRanges`. **PROHIBIDO usar música comercial o bandas sonoras de videojuegos con Content ID.** Utilizar exclusivamente pistas verificadas de **YouTube Audio Library** en `studio-shared/assets/music/YouTube_Audio_Library_Safe/` (con trazabilidad de créditos CC-BY en `CREDITS.md` cuando aplique).
- **Masterización EBU R128 obligatoria:** Ejecutar `masterizar_audio_video.py` y verificar `renders/qa_audio.json` con `EBU R128 QA: PASS` (`-18` a `-19 LUFS` integrado, True Peak `< -1.0 dBFS`).

### 7. Identidad de Marca y Miniatura Dedicada
- Integrar los acentos cromáticos y el logotipo de `<marca-activa>` definidos en `Agencia_Principal/contexts/brands/<marca-activa>/identidad_visual.md` sin que ningún texto tape el emblema principal en la escena de cierre.
- Generar siempre `renders/miniatura-vertical.png` (`1080×1920`) y/o `renders/miniatura-horizontal.png` (`1920×1080`) específica del tema.

---

## Entrega y validación
1. Auditar guion con `evaluar_guion.py` hasta **VERDE (`>= 80/100`)**.
2. Ejecutar `node render.mjs --stills` e inspeccionar visualmente `renders/contact-sheet.jpg`, `previews/` y `renders/miniatura-vertical.png` verificando:
   - Encuadre amplio sin recortes laterales, cero solapes de texto, proporciones correctas de personajes, saturación viva y físicas creíbles.
3. Tras aprobación, ejecutar `node render.mjs` y confirmar:
   - `renders/qa_audio.json` con `EBU R128 QA: PASS`.
   - Pista BGM confirmada dentro de `YouTube_Audio_Library_Safe/` (cero riesgo de reclamo de copyright en YouTube) + crédito CC-BY incluido en la entrega si aplica.

---

## Recursos, procedencia y mantenimiento
- **Bitácora de referencia por marca:** `Agencia_Principal/contexts/brands/<marca-activa>/identidad_visual.md`.
- **Catálogo de música segura YouTube:** `studio-shared/assets/music/YouTube_Audio_Library_Safe/` y `CREDITS.md`.
- **Mantenimiento:** Si se actualiza esta skill, ejecutar `python3 Agencia_Principal/scripts/catalogo_skills.py --generar` y `python3 Agencia_Principal/scripts/agencia.py verificar && python3 Agencia_Principal/scripts/agencia.py comprobar`.
