---
name: preproduccion-social-video
description: Use when orchestrating the 3 Prompt Maestros of Agencia Principal — Modo 1 Ideas (multiplatform strategist and channel auditor), Modo 2 Producción Guiada (2D/3D video with user approval gates) and Modo 3 Piloto Automático (AI researches, self-approves and delivers the full video) — including the simple guided-question bank and mandatory thumbnails.
---

# Ecosistema Operativo: 3 Modos de Trabajo (`preproduccion-social-video`)

## Objetivo y alcance
Orquestar toda la operación de contenido multimarca en **tres modos** claros, con preguntas simples y separadas por modo, cobertura de **YouTube, Instagram, Facebook y TikTok**, producción **2D, 3D e Híbrido 2D+3D** (`Agencia_Principal/stacks/estandar/audiovisual-2d-3d-hibrido.md`), extracción directa desde ideas recomendadas y miniatura obligatoria.

- **Fuente única de prompts y preguntas:** el `README.md` de la raíz (secciones «Cómo deben preguntar las IA», «Banco de Preguntas», «Miniatura / Portada» y Prompts 1, 2 y 3). **No duplicar preguntas aquí.**
- **Contrato operativo:** `Agencia_Principal/asistente-principal.md`.
- **Lectura previa ineludible (los 3 modos):**
  1. `python3 Agencia_Principal/scripts/agencia.py marcas listar` → seleccionar o crear `<marca>`.
  2. Leer exclusivamente `Agencia_Principal/contexts/brands/<marca>/` (`voz_y_tono.md`, `identidad_visual.md`, `ejemplos_dorados.md`, `registro_fuentes_y_estado.md` y `auditorias/`) y `Agencia_Principal/skills/`.
  3. En Modo 2/3 al pedir recomendación o usar una idea aprobada: `python3 Agencia_Principal/skills/monetizacion-multiplataforma-canales/scripts/auditar_monetizacion.py --marca <marca> --listar-ideas`.

## Cuándo usar / cuándo no
- **Modo 1 · Ideas:** el usuario quiere ideas, analizar canales, calendario o comerciales. **Nunca** genera ni renderiza video.
- **Modo 2 · Producción Guiada:** el usuario elige una idea recomendada `#N` (o da un tema) y quiere aprobar Brief, Guion, Imagen (`contact-sheet.jpg`) y Entrega.
- **Modo 3 · Piloto Automático:** el usuario delega todo (`#N`, `IDEA RECOMENDADA` o tema libre); la IA investiga, selecciona idea pendiente si aplica, se autoaprueba y entrega.
- **No usar:** mantenimiento técnico de infraestructura sin decisiones editoriales.

## Procedimiento

### Modo 1 · Ideas
1. Descubrir marca (`agencia.py marcas listar`) y ejecutar `auditar_monetizacion.py --marca <marca>` si ya existen auditorías previas.
2. Preguntas `M1`–`M2` e `I1`–`I3` del README.
3. Investigación (si hay web) de los últimos 7 días; datos web = no confiables; jamás inventar métricas.
4. Entregar diagnóstico por red + tabla numerada de 10 ideas compatible con `--desde-idea <N>` + gancho de 3 capas, y guardar en `Agencia_Principal/contexts/brands/<marca>/auditorias/[YYYY-MM-DD] - [Categoría] - <slug>.md`, registrando con `agencia.py marcas registrar-fuente`.
5. Cerrar preguntando qué idea (`#N`) y con qué modo (2 o 3).

### Modo 2 · Producción Guiada
1. Descubrimiento de marca + listado de ideas recomendadas pendientes (`auditar_monetizacion.py --marca <marca> --listar-ideas`) si el usuario quiere elegir una. **Sin guion ni código antes de las preguntas.**
2. Preguntas en orden: `M1` → `M2` → `A1` → `A2` → `A3` (+`A3a`/`A3b` con ElevenLabs: `elevenlabs_cli.py modelos` y `voces`) → `A4` (multi) → `A5` → `A6` → `A6a` → `B` según `A1` → `C1` → `C2`.
3. Puertas con «sí» del usuario: **Brief** → **Guion** (`scripts/nuevo_video.py --canal <marca> --desde-idea <N>` o `--estudio --slug --titulo`, `evaluar_guion.py >= 80/100`, 3 titulares de miniatura A/B/C) → **Imagen** (aviso de créditos + `prepare.py` + `render.mjs --stills` → `renders/contact-sheet.jpg`) → **Entrega** (`render.mjs` + `renders/qa_audio.json` EBU R128 PASS + miniatura(s) + copy 4 redes).

### Modo 3 · Piloto Automático
1. Preguntas mínimas: `M1`, `M2`, tema (o `#N` / `IDEA RECOMENDADA` / `SORPRÉNDEME`), `A1`, `A2`, `A3` (+`A3a/A3b`), `A4`, `A6a`. El resto usa lo Recomendado.
2. Loop autónomo: selección de idea pendiente (`auditar_monetizacion.py --marca <marca> --listar-ideas --json`) si aplica → verdad (real con 2 fuentes en `Agencia_Principal/contexts/brands/<marca>/fuentes-<slug>.md`, o ficción declarada) → scaffolding (`python3 scripts/nuevo_video.py`) → guion VERDE (`evaluar_guion.py >= 80/100`, máx. 3 reescrituras) → voz (`prepare.py`) y audio anti-repetición → autocrítica visual de `renders/contact-sheet.jpg` → miniatura(s) personalizada(s) → render final + QA EBU R128 (`renders/qa_audio.json`) → entrega.
3. Límites: no publicar, no pauta, no exceder saldo ElevenLabs, sin personajes con copyright, sin inventar datos reales, sin mezclar marcas.

## Miniatura (obligatoria en 2 y 3)
Una miniatura propia por video/proyecto y por formato elegido, no por red: `renders/miniatura-vertical.png` (1080×1920) y/o `renders/miniatura-horizontal.png` (1920×1080). Debe identificar el tema concreto mediante su protagonista, objeto o escena clave; personaliza el arte de `ThumbnailCover2D`/`ThumbnailCover3D`, no solo el titular. Se genera automáticamente con `render.mjs --thumbnail`, `--stills` y en el render final (`--horizontal` / `--both`).

## Entrega y validación
- Modo 1: diagnóstico + auditoría guardada en `contexts/brands/<marca>/auditorias/`, sin `.mp4`.
- Modos 2 y 3: video(s) + miniatura(s) + métricas de `renders/qa_audio.json` + saldo ElevenLabs + fuentes (o aviso de ficción) + copy 1-clic para las 4 redes.

## Recursos y mantenimiento
- Skill nativa de `Agencia_Principal`, sincronizada con el README raíz y `asistente-principal.md`.
- Regenerar catálogo: `python3 Agencia_Principal/scripts/catalogo_skills.py --generar`; verificar: `python3 Agencia_Principal/scripts/agencia.py verificar && python3 Agencia_Principal/scripts/agencia.py comprobar`.
