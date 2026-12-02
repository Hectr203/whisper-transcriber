# Stack Estándar Audiovisual: 2D, 3D PBR e Híbrido 2D+3D (Multimarca Open-Core)

Este documento es el mapa técnico accesible para que **cualquier inteligencia artificial o desarrollador** sepa cómo conviven los tres estudios de video de la agencia, qué agentes y skills activar en cada caso y cómo operar desde cero para **cualquier nueva marca o empresa (`empresa-x`)** sin mezclar contextos ni filtrar archivos privados.

---

## 1. Matriz de los 3 Estudios Audiovisuales

| Modalidad | Carpeta del Estudio | Flag CLI (`nuevo_video.py`) | Librería Pública Open-Core | Pack Privado (Ignorado en Git) | Agente Especialista | Skill Estándar Principal |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **2D Ilustrado + 2.5D** | `video-studio-2d/` | `--estudio 2d` | `video-studio-2d/shared-art/illustrated-2d/` | `video-studio-2d/shared-art/privado/` | [agente-animador-2d](../../agentes/agente-animador-2d.md) | `estilo-ilustrado-2d-dinamico` (+ `dinamismo-visual-2d`) |
| **3D PBR Dinámico / Producto** | `video-studio-3d/` | `--estudio 3d` | `video-studio-3d/shared-art-3d/` | `video-studio-3d/shared-art-3d/privado/` | [agente-animador-3d](../../agentes/agente-animador-3d.md) | `estilo-cartoon-3d-pbr-dinamico` / `estilo-estudio-3d-pbr` |
| **Híbrido 2D + 3D** | `video-studio-hybrid/` | `--estudio hybrid` | `video-studio-hybrid/shared-art-hybrid/` | `video-studio-hybrid/shared-art-hybrid/privado/` | [agente-animador-hibrido](../../agentes/agente-animador-hibrido.md) | `estilo-hibrido-2d-3d-dinamico` |

### Reglas de convivencia entre estudios
- **Aislamiento de proyectos:** cada estudio guarda sus proyectos bajo `<estudio>/projects/<slug-marca>/<YYYY-MM-DD>/<slug-video>/` (nunca en la raíz de `projects/`).
- **Activos compartidos:** fuentes, SFX y música libre de copyright viven en `studio-shared/assets/` (resueltos automáticamente por `nuevo_video.py` y los alias de Webpack en `render.mjs`).
- **Separación público vs. privado:** el código público es 100 % agnóstico de marca. Las memorias de marcas (`Agencia_Principal/contexts/brands/<slug>/`), proyectos (`*/projects/*/`), packs privados (`*/privado/`) y skills privados (`skills/privado-*/`) están excluidos en `.gitignore` y auditados por `scripts/verificar_fugas_privacidad.py`.

---

## 2. Cómo Orquestar los Agentes y Skills

| Fase del Trabajo | Agente Principal | Skills Clave | Herramienta / Comando |
| :--- | :--- | :--- | :--- |
| **0. Onboarding de Empresa / Marca X** | [asistente-principal](../../asistente-principal.md) | `preproduccion-social-video` | `python3 Agencia_Principal/scripts/agencia.py marcas listar` / `crear` |
| **1. Ideas, Auditoría y Guion (`>= 80/100`)** | [agente-estratega-narrativo](../../agentes/agente-estratega-narrativo.md) + [redes-sociales](../../agentes/redes-sociales.md) | `estrategia-narrativa-ganchos-retencion`, `monetizacion-multiplataforma-canales`, `produccion-comercial-anuncios` | `auditar_monetizacion.py` + `evaluar_guion.py` |
| **2. Dirección Visual, Ritmo y Audio** | [agente-director-audiovisual](../../agentes/agente-director-audiovisual.md) | `make-awesome-video`, `video-shotcraft`, `earshot`, `real-sfx`, `openverse-audio` | `python3 scripts/curar_musica_youtube_safe.py` |
| **3. Producción 2D / 3D / Híbrido** | `agente-animador-2d` / `agente-animador-3d` / `agente-animador-hibrido` | `estilo-ilustrado-2d-dinamico` / `estilo-cartoon-3d-pbr-dinamico` / `estilo-hibrido-2d-3d-dinamico`, `remotion-best-practices`, `remotion-render` | `scripts/nuevo_video.py` → `prepare.py` → `render.mjs` |
| **4. Portada / Miniatura** | [agente-disenador-miniaturas](../../agentes/agente-disenador-miniaturas.md) | `diseno-miniaturas-identidad` | `node <proyecto>/render.mjs --thumbnail` |
| **5. QA Visual y Acústico EBU R128** | [agente-qa-remotion](../../agentes/agente-qa-remotion.md) | `remotion-render-qa`, `earshot` | `render.mjs --stills` → `masterizar_audio_video.py` (`qa_audio.json`) |

---

## 3. Flujo Turnkey para una Nueva Empresa o Marca (`empresa-x`)

Cuando el usuario pida crear una carpeta para una nueva empresa o cliente y producir su primer video (en 2D, 3D o Híbrido 2D+3D), cualquier IA debe ejecutar estos pasos en orden:

```bash
# 1. Sincronizar grafos (solo inicializa una vez si no existen) y listar marcas locales
python3 Agencia_Principal/scripts/agencia.py grafos
python3 Agencia_Principal/scripts/agencia.py marcas listar

# 2. Crear carpeta aislada de la empresa nueva (desde _plantilla_marca/, ignorada en Git)
python3 Agencia_Principal/scripts/agencia.py marcas crear empresa-x --nombre "Empresa X" --tipo cliente

# 3. Completar identidad y tono en Agencia_Principal/contexts/brands/empresa-x/
#    (voz_y_tono.md, identidad_visual.md, ejemplos_dorados.md, registro_fuentes_y_estado.md)
#    y colocar logo/end-card en contexts/brands/empresa-x/activos/

# 4. Inicializar el proyecto de video en el estudio elegido (2d | 3d | hybrid)
python3 scripts/nuevo_video.py \
  --estudio hybrid \
  --canal empresa-x \
  --slug lanzamiento-producto \
  --titulo "Lanzamiento de Producto" \
  --formato vertical

# 5. Curar música libre de copyright (YouTube-safe) y evitar repeticiones recientes
python3 scripts/curar_musica_youtube_safe.py \
  --tema "Lanzamiento de Producto" \
  --tono "dinámico moderno" \
  --salida video-studio-hybrid/projects/empresa-x/<YYYY-MM-DD>/lanzamiento-producto/public/score.mp3

# 6. Preparar voz/timeline, inspeccionar stills + miniatura y renderizar master EBU R128
python3 video-studio-hybrid/projects/empresa-x/<YYYY-MM-DD>/lanzamiento-producto/prepare.py
node video-studio-hybrid/projects/empresa-x/<YYYY-MM-DD>/lanzamiento-producto/render.mjs --stills
node video-studio-hybrid/projects/empresa-x/<YYYY-MM-DD>/lanzamiento-producto/render.mjs
```

---

## 4. Estándares Obligatorios de Calidad y Validación

- **Ritmo visual:** prohibido mantener planos estáticos `> 3 s`; usar micro-beats cada `1.5–2.8 s` con transiciones fluidas (`easeInOutCubic` / `DynamicCameraRig2D`).
- **Audio 3-bus + EBU R128:** Voz (`1.0`), Micro-SFX sincronizados (`0.16–0.25`, sin truncar colas) y Música YouTube-safe a bajo volumen con auto-ducking (`0.09–0.11` en voz / `0.22–0.24` en pausas). El render master debe pasar `renders/qa_audio.json` (`-18` a `-19 LUFS`, True Peak `< -1.0 dBTP`, `ebu_r128_pass: true`).
- **Miniatura obligatoria:** generar `renders/miniatura-vertical.png` (`1080×1920`) y/o `renders/miniatura-horizontal.png` (`1920×1080`) personalizada al tema y a la identidad visual de `<slug-marca>`.
- **Validación al modificar la agencia:** ejecutar `python3 Agencia_Principal/scripts/catalogo_skills.py --generar`, `python3 Agencia_Principal/scripts/agencia.py verificar`, `python3 Agencia_Principal/scripts/agencia.py comprobar` y `python3 scripts/verificar_fugas_privacidad.py --staged`.
