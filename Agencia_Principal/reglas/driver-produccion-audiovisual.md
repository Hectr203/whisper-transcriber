# Driver de Producción Audiovisual Guiado por Hardware / Código

Este documento establece la directiva imperativa para **cualquier modelo de Inteligencia Artificial** (sin importar su capacidad, modelo o proveedor) al trabajar en este proyecto.

---

## 1. Principio Fundamental: "Hardware/Código Conduce a la IA"

Ninguna IA debe improvisar arquitecturas de carpetas, código Three.js crudo, ni estructuras ad-hoc. El sistema de software de este repositorio es el **driver gobernante**.

---

## 2. Inicialización Obligatoria de Proyectos

Toda solicitud de creación de un video nuevo (sea 2D o 3D) **debe iniciarse ejecutando el CLI unificado**:

```bash
python3 scripts/nuevo_video.py \
  --estudio <2d|3d> \
  --canal <canal-o-empresa> \
  --slug <slug-del-video> \
  --titulo "<Título del Video>" \
  --formato <vertical|horizontal>
```

Esto garantiza automáticamente:
1. Ubicación jerárquica: `video-studio-(2d|3d)/projects/<canal-o-empresa>/<YYYY-MM-DD>/<slug>/`.
2. Estructura autocontenida: `assets/`, `previews/`, `renders/`, `src/`, `project.json`, `storyboard.json`, `timeline.json`.

---

## 3. Uso Obligatorio de Catálogos Modulares

- **Para 3D (`video-studio-3d`):**
  Importar exclusivamente componentes de `shared-art-3d` / `studio-shared/shared-art-3d/`:
  - **Identidad Canónica de Personajes 3D (Estilo Teo 3D):**
    Todos los personajes 3D de la agencia deben construirse bajo la identidad visual de Teo (`video-studio-3d/shared-art-3d/Teo3D.tsx`):
    - **Anatomía y rostro:** Cabeza esférica expresiva (`sphereGeometry` escalada), ojos de tinta negra profunda (`#14161f`) con brillo especular blanco, pestañeo procedural paramétrico (`f`), cejas móviles, nariz de botón cálida, boca expresiva y rubor translúcido en mejillas.
    - **Acabado PBR:** Materiales `meshPhysicalMaterial` con rugosidad táctil cálida (`roughness ~0.52-0.58`), `clearcoat` sutil, iluminación de estudio suave sin aristas negras.
    - **Articulación y calzado:** Miembros articulados de cápsula segmentada con puños biselados y calzado con suela doble contrastada.
    - **Componente canónico:** Usar `ModularCharacter3D` o los arquetipos listos: `PresenterCharacter3D` (general/explorador), `ExecutiveCharacter3D` (corporativo para empresas o clientes), `ScientistCharacter3D` (ciencia/divulgación), o `Teo3D`.
    - **Variación contextual:** Se permite variar ropa, colores, peinados, gafas, corbatas y credenciales con logotipo, pero manteniendo siempre la anatomía, proporciones y shaders del estilo Teo. Prohibido crear personajes con estilos hiperrealistas o monigotes rígidos.
  - **Escenarios 3D:** `StudioStage3D` (siempre con `bgTopColor`, `bgBottomColor` y `fogColor` dinámicos vía `getDynamicAtmosphere3D`, prohibido dejar entornos oscuros `#050507` cuando el tema es luminoso), `CommercialPodium3D`, `TechGrid3D`.
  - **Encuadre, Ritmo y Cierre Condicional (2D y 3D):**
    - Alejar la cámara (`z = 6.5 - 7.6`) y escalar al personaje (`~0.72 - 0.76`) para dejar aire y ver el fondo completo sin elementos encimados.
    - Eliminar pausas y fundidos a negro entre escenas (máximo `+ 0.05s` de cola en `prepare.py`, cortes directos con micro-punch de `6` frames para evitar efecto PowerPoint).
    - Activar `ConditionalBrandOutro3D` / `ConditionalBrandOutro2D` **únicamente** cuando `shouldShowBrandOutro(...)` corresponda a la marca activa o cuando se haya seleccionado explícitamente en `A6`/`A6a`; nunca insertar el logo de otra marca ni activar cierres de marca ajena en videos de temática general.
  - **Iluminación PBR:** `CyberpunkNeonLighting`, `CommercialWarmLighting`, `getDynamicAtmosphere3D` (`agente-fondos-iluminacion.md`).
  - **Rigs de cámara:** `OrbitCameraRig3D`.
  - **Geometrías y Props:** `FloatingCard3D`, `Primitives3D`, `LuxuryOverlays3D` (prohibido el uso de anillos).
  - **Materiales:** `PBR_PRESETS` (`gold24k`, `gunmetal`, `glassUltraClear`, etc.).

  *La IA solo define la coreografía en `storyboard.json` y el timeline de audio en `timeline.json`.*

- **Para 2D (`video-studio-2d`):**
  Importar componentes del elenco modular cartoon editorial (`shared-art`), fondos dinámicos y HUDs diegéticos.

---

## 4. Checkpoint Visual Obligatorio ("Cómo va quedando")

Antes de ejecutar el render completo de video en MP4:
1. Ejecutar el generador de fotogramas clave y miniatura:
   ```bash
   python3 scripts/previsualizar.py --proyecto <ruta-del-proyecto>
   ```
2. Presentar los enlaces de las imágenes `preview_thumbnail.png` y `preview_beat_*.png` al usuario.
3. Esperar confirmación visual del usuario antes de proceder al render final.

---

## 5. Renderizado Final y Entregables en `renders/`

Una vez aprobado visualmente:
1. Ejecutar el renderizado:
   ```bash
   node <ruta-del-proyecto>/render.mjs
   ```
2. Salidas generadas:
   - Video final: `<ruta-del-proyecto>/renders/<slug>.mp4`
   - Miniatura CTR: `<ruta-del-proyecto>/renders/thumbnail.png` (diseñada obligatoriamente bajo la skill `diseno-miniaturas-identidad` y el `agente-disenador-miniaturas.md`, usando siempre la paleta oficial y detalles del logotipo de la marca/empresa junto con el tema específico del video).
3. Todos los assets quedan preservados dentro de la carpeta del proyecto en orden cronológico.
