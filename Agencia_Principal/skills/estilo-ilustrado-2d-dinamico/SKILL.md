---
name: estilo-ilustrado-2d-dinamico
description: Estándar visual permanente (modular y editable) de animación 2D Ilustrada + Arquitectura 2.5D, locución expresiva, efectos de sonido sincronizados y curaduría musical inteligente libre de copyright para YouTube. Expone una Edición Pública Open-Core en shared-art/illustrated-2d/ y detecta automáticamente el Pack Pro privado cuando está instalado localmente. Usar por defecto en toda producción 2D de video-studio-2d.
---

# Estándar Visual 2D Ilustrado y Dinámico (`estilo-ilustrado-2d-dinamico`)

## Objetivo y alcance
Definir el **estándar permanente (pero 100 % modular y editable)** para futuras generaciones de video en `video-studio-2d/`. Combina personajes *Stick-Hero* ilustrados con cabeza porcelana volumétrica, escenografía arquitectónica 2.5D detallada, fidelidad anatómica/botánica en árboles, plantas, animales y objetos cotidianos, dirección multicámara fluida, locución dinámica y curaduría musical inteligente libre de reclamos de copyright en YouTube.

Opera bajo arquitectura **Open-Core**:
- **Capa Pública (versionada en Git):** `video-studio-2d/shared-art/illustrated-2d/` — permite a cualquier persona que abra el repositorio público entender y ejecutar el estándar base (`IllustratedStyle2D`, `StickHeroPublic2D`, `BotanicalAndStreet2D`).
- **Capa Propietaria / Comercial (ignorada en Git):** `video-studio-2d/shared-art/privado/pro-viral-pack/` — añade los detalles exclusivos de retención viral (tubos *rubber-hose* en S, dedos articulados, bufandas e hilos sueltos con ondas viajeras, giros orbitales 2.5D y FX de choque) cuando se produce en local.

---

## Cuándo usar / cuándo no usar
- **Usar (por defecto):** En toda nueva producción 2D educativa, narrativa, científica, histórica o comercial en `video-studio-2d/`.
- **No usar:** En proyectos exclusivos de mallas WebGL puras en `video-studio-3d/` (usar `estilo-cartoon-3d-pbr-dinamico`).

---

## Procedimiento (5 Pilares Permanentes y Editables)

### 1. Fidelidad Realista en Botánica, Animales, Vehículos y Objetos Cotidianos
- Prohibido dibujar árboles como círculos de paleta, plantas como platos u objetos cotidianos como cajas sin detalle.
- Consumir y extender `video-studio-2d/shared-art/illustrated-2d/BotanicalAndStreet2D.tsx`:
  - **Árboles naturales (`NaturalStreetTree2D`):** tronco ensanchado en raíz, ramas bifurcadas visibles y copa asimétrica en masas orgánicas escalonadas.
  - **Plantas reales (`BananaPlant2D`):** anatomía botánica fiel (pseudotallo con vainas, pencas arqueadas con rasgaduras naturales de viento y nervadura curva).
  - **Vehículos y herramientas cotidianas:** retrovisores, manijas, pistones, conos reflectantes y empuñaduras reales.

### 2. Personajes Ilustrados Modulares (Open-Core + Pack Pro Local)
- En entornos públicos externos: usar `StickHeroPublic2D` desde `shared-art/illustrated-2d`.
- En producción local del creador (si existe `video-studio-2d/shared-art/privado/pro-viral-pack/`): importar preferentemente `ProRubberHoseCast2D` y `OrbitalCinemaStage2D` para activar extremidades flexibles tipo tubo, dedos individuales articulados y bufandas/hilos sueltos.

### 3. Cinematografía Multicámara y Ritmo Vivo
- Alternar encuadres amplios respirables (`zoom: 0.90–0.94`) con acercamientos dramáticos (`1.24–1.34`), ángulos *dutch* y barridos *whip-pan* cada `2–3 s` mediante `DynamicCameraRig2D`.
- Mantener movimiento continuo en escena (nubes, tráfico, lluvia, partículas, hojas). Cero pestañas superiores tipo presentación; solo barra de progreso limpia inferior.

### 4. Locución Dinámica y Efectos de Sonido Sincronizados (Bus 1 + Bus 2)
- **Bus 1 — Voz expresiva (`1.0`):** ElevenLabs con entonación narrativa dinámica (`stability: 0.32–0.34`, `similarity_boost: 0.84`, `style: 0.65–0.68`, `use_speaker_boost: true`).
- **Bus 2 — SFX cuadro a cuadro (`0.16–0.23`):** `20–32+` cues sincronizados en cortes e impactos sin truncar su cola acústica ni tapar jamás la voz.

### 5. Selección Inteligente de Música por Historia + Auditoría Anti-Copyright YouTube + Volumen Bajo (Bus 3)
- **Selección inteligente y rotación obligatoria:** Antes de elegir música, ejecutar:
  ```bash
  python3 scripts/curar_musica_youtube_safe.py --historia "<tema y emoción del video>" --proyecto <slug> --preparar-destino <ruta_proyecto>/public/score.mp3
  ```
- **Cero Copyright / Cero Repetición Monótona:** El curador audita metadatos y rutas con `ffprobe`, bloquea soundtracks de videojuegos/comerciales con Content ID, selecciona la pista ideal según la emoción del guion (misterio, ingeniería, comedia, épico, drama, alegre) y penaliza las canciones recientes para no repetir siempre la misma pista.
- **Volumen bajo y respetuoso:** Pre-normalizada a `-24 LUFS` y mezclada en Remotion con auto-ducking estricto a **`0.09–0.11` durante el habla** y **`0.20–0.24` en pausas**, cerrando con `masterizar_audio_video.py` (`EBU R128 QA: PASS`, `-18` a `-19 LUFS`, True Peak `< -1.0 dBFS`).

---

## Mantenimiento
Si se actualiza esta skill, ejecutar `python3 Agencia_Principal/scripts/catalogo_skills.py --generar` y `python3 Agencia_Principal/scripts/agencia.py verificar && python3 Agencia_Principal/scripts/agencia.py comprobar`.
