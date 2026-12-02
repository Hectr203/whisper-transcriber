---
name: animacion-3d-remotion-estetica
description: Guía canónica de dirección de arte, estética y animación 3D cinemática en Remotion con Three.js (@remotion/three). Enseña a cualquier inteligencia artificial a crear videos y escenas tridimensionales de máxima belleza visual basadas en la identidad de personajes Estilo Teo 3D, iluminación procedural PBR de domo softbox, cámaras orbitales y micro-movimientos orgánicos sin improvisar código.
---

# Animación 3D Estética y Cinematográfica en Remotion (`video-studio-3d`)

Esta skill es la guía de referencia suprema para cualquier agente o modelo de Inteligencia Artificial al diseñar, componer y animar videos 3D de alta belleza estética en Remotion.

---

## 1. El Núcleo de Identidad Visual: "Estilo Teo 3D"

El estilo visual de personajes de la agencia está fijado de forma canónica en **Teo 3D** (`shared-art-3d/Teo3D.tsx` y `ModularCharacter3D.tsx`). Todo personaje (sea un científico, un ejecutivo, un presentador o un explorador) debe pertenecer a esta misma familia morfológica.

### 1.1 Proporciones y Rasgos Faciales Obligatorios
* **Cabeza:** Geometría esférica estilizada con relación de aspecto `[1.03, 0.90, 0.97]` sobre esfera base de radio `0.64`. Brinda un aspecto amigable, contemporáneo y limpio.
* **Ojos de Tinta Profunda:** Esferas color tinta `#14161f` con `meshPhysicalMaterial` (`clearcoat: 0.9`, `roughness: 0.2`) acompañadas de una esfera blanca diminuta en la esquina superior (`#ffffff`) para el brillo especular (*catchlight*).
* **Pestañeo Procedural Vivo:** La escala Y del ojo se modula con una función de potencia trigonométrica:
  ```ts
  const blink = 1 - 0.88 * Math.pow(Math.max(0, Math.sin((f + blinkSeed) * 0.075)), 28);
  ```
  Esto genera un parpadeo natural rápido e intermitente cada ~4 segundos en lugar de un parpadeo lineal artificial.
* **Mirada Dirigida (`lookX`, `lookY`):** El iris/pupila se desplaza ligeramente en sincronía con la rotación de cabeza para conectar con el espectador.
* **Nariz y Mejillas:** Pequeña nariz de botón esférica cálida (`roughness: 0.56`) y discos de rubor suave translúcido (`#e88c86` con opacidad `0.28`).
* **Boca Expresiva:** Para gestos de sonrisa o reposo, se utiliza un semicírculo toroide biselado (`torusGeometry args={[0.073, 0.013, 8, 24, Math.PI]}`); para diálogo, se activa una esfera interna con lengua que responde a la intensidad de audio (`mouthOpen`).

### 1.2 Extremidades y Calzado
* **Brazos y Piernas:** Segmentos de cápsula (`capsuleGeometry`) con articulaciones biseladas en codos y rodillas.
* **Zapatos de Doble Suela:** Calzado estilizado con base rectangular biselada, empeine definido y suela contrastada color crema (`#f3e7d3`), otorgando soporte visual sólido sobre el piso.

---

## 2. Iluminación y Shaders Físicos PBR (La Clave de la Belleza Visual)

Un render 3D feo o plano suele deberse a dos errores: luces ambientales planas sin sombras y materiales sin mapas de entorno. En este proyecto se erradica totalmente este problema mediante:

### 2.1 Domo Procedural en Memoria (`StudioStage3D`)
* **Cero descargas de archivos HDR remotos:** `StudioStage3D` genera un domo de paneles softbox tridimensionales en memoria mediante `THREE.PMREMGenerator` y mapeo tonal `ACESFilmicToneMapping`.
* **Reflejos sedosos desde el frame 0:** Todos los metales (`gold24k`, `gunmetal`), plásticos y vidrios reflejan los paneles de luz de estudio reales, logrando ese aspecto de comercial de alta gama (estilo Apple o joyería).
* **Fondo con viñeta y halo de acento:** Fondo negro carbón profundo (`#050507`) con un halo radial suave que aporta profundidad espacial y despega al personaje.

### 2.2 Paleta de Materiales PBR Calibrados (`pbrMaterials.ts`)
* `gunmetal`: Metálico oscuro anodizado (`metalness: 0.75`, `roughness: 0.32`).
* `gold24k`: Oro reflectante rico (`metalness: 0.88`, `roughness: 0.17`, `envMapIntensity: 2.4`).
* `sterlingSilver`: Plata pulida brillante (`metalness: 0.82`, `roughness: 0.18`).
* `glassUltraClear`: Vidrio transparente con refracción física (`transmission: 0.92`, `ior: 1.52`, `clearcoat: 1.0`).

---

## 3. Cinemática Viva y Ritmo de Cámara

Para evitar que los personajes parezcan maniquíes congelados:

1. **Micro-animaciones Permanentes en cada Fotograma:**
   - **Respiración:** `const breath = Math.sin((f / fps) * 2.1) * 0.008;` (el torso se expande y contrae sutilmente).
   - **Rebote de Cabeza:** `const headBob = Math.sin((f / fps) * 1.7) * 0.012;` (simula el equilibrio natural de la columna).
   - **Retraso de inercia (*lag*):** Los accesorios (bufandas, morrales, mechones de cabello) responden con un ligero retraso de fase respecto a la cabeza.
2. **Cámara Cinemática (`OrbitCameraRig3D`):**
   - Altura de cámara a nivel de pecho/ojos (`height: 1.3 - 1.5`).
   - Radio orbital óptimo entre `4.5` y `5.2` unidades.
   - Rotación paramétrica suave coordinada con el avance de la narración, evitando giros bruscos.

---

## 4. Composición Escénica y Elementos de Apoyo

* **Podio Comercial (`CommercialPodium3D`):**
  - Base cilíndrica biselada para centrar la atención en el personaje. Cero adornos o aros innecesarios; sobriedad y elegancia pura.
* **Infografías Flotantes (`FloatingCard3D`):**
  - Placas translúcidas biseladas que acompañan al personaje al explicar un dato, métrica o porcentaje clave.
* **Cuadrículas Tecnológicas (`TechGrid3D`):**
  - Para temas futuristas o de software, una perspectiva infinita con partículas brillantes en el horizonte.
* **Prohibición Expresa:**
  - Prohibido el uso de anillos, círculos o toroides flotantes decorativos huérfanos que resten foco al personaje y su mensaje.

---

## 5. Protocolo de Ejecución para Cualquier Inteligencia Artificial

Toda IA que produzca video 3D en este repositorio debe seguir estos 4 pasos inquebrantables:

1. **Scaffolding:** Ejecutar siempre `python3 scripts/nuevo_video.py --estudio 3d --canal <canal> --slug <slug> --titulo "<Titulo>"`.
2. **Importación:** Importar componentes exclusivamente desde `shared-art-3d` (`StudioStage3D`, `ModularCharacter3D`, `PresenterCharacter3D`, `ExecutiveCharacter3D`, `ScientistCharacter3D`).
3. **Previsualización:** Ejecutar `node render.mjs --stills` o `python3 scripts/previsualizar.py` para inspeccionar los fotogramas clave en `previews/` y mostrárselos al usuario.
4. **Render Definitivo:** Ejecutar `node render.mjs` para producir el video en `renders/<slug>.mp4` y la miniatura oficial en `renders/thumbnail.png`.
