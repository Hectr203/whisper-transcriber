---
name: optimizacion-retencion-y-conversion-shorts
description: Optimiza guiones, escenas y empaquetado de videos cortos verticales (Shorts, Reels, TikTok) para maximizar retención (>55%), conversión a comentarios mediante CTA visual al 40-45% del metraje, comentario fijado binario y coherencia estricta de etiquetas. Usar en toda producción de formato corto, especialmente en ciencia cotidiana y "cómo funcionan los objetos diarios". No usar para videos largos horizontales (>3 min) ni mantenimiento técnico.
---

# Optimización de Retención y Conversión en Videos Cortos (`optimizacion-retencion-y-conversion-shorts`)

## Objetivo y alcance
Convertir videos cortos informativos o de curiosidades en piezas de **alta retención y alta conversación**, corrigiendo los cuatro cuellos de botella típicos de Shorts/Reels:
1. Caída de audiencia alrededor del `45–50%` del video (~segundo `25–30` en piezas de `60 s`).
2. Preguntas de comentarios colocadas al final (cuando la mayoría ya salió).
3. Falta de disparador inmediato en la caja de comentarios.
4. Contaminación algorítmica por hashtags ajenos al tema.

Esta skill complementa a `estrategia-narrativa-ganchos-retencion` (evaluación de tema y gancho `>= 80/100`) y `preproduccion-social-video` (flujo de producción). Es independiente del motor de animación (`video-studio-2d` o `video-studio-3d`).

---

## Cuándo usar / cuándo no usar
- **Usar:** En todo video corto vertical (`30–75 s`) antes de cerrar el `storyboard.json`, diseñar los textos en pantalla y redactar el copy de entrega para YouTube Shorts, Instagram Reels, Facebook Reels y TikTok.
- **Prioridad alta:** En series de divulgación cotidiana (*"cómo funcionan los objetos cotidianos"*, *"qué hay por dentro de..."*, mitos rotos).
- **No usar:** En videos horizontales largos (`> 3 min`) con estructura de documental extendido, ni en tareas de infraestructura/código sin contenido editorial.

---

## Entradas y requisitos
- Tema aprobado, duración objetivo (`45–60 s` recomendados) y `storyboard.json` (o borrador de escenas con tiempos).
- Contexto de marca activa (`voz_y_tono.md`, `identidad_visual.md`) para respetar prohibiciones y tono.
- No requiere herramientas externas ni conexión a internet para aplicarse.

---

## Procedimiento

### Paso 1 · Gancho de Valor o Paradoja Cotidiana (`0–3 s`)
- Abrir en la **Palabra 1** cuestionando algo que el espectador usa, paga o da por hecho (ej. *"Estás pagando por una pared llena de literalmente nada"*).
- Acompañar con contraste visual inmediato (corte transversal, zoom al objeto, afirmación contraintuitiva).
- **Meta de referencia:** `>= 60%` de espectadores que se quedan a mirar (*stayed to watch*).

### Paso 2 · Estructura por Beats con Re-Hook Obligatorio (`40–45%` del metraje)
Para evitar el valle de abandono a mitad del video (ej. segundo `28` en un Short de `60 s`):
1. **`0–3 s` · Gancho:** Paradoja cotidiana o revelación contraintuitiva.
2. **`3–22 s` · Radiografía / Mecanismos iniciales:** Mostrar el interior del objeto o los primeros 1–2 factores de forma visual y dinámica (cortes cada `1.5–2.5 s` o cambios de plano).
3. **`22–28 s` (`40–45%`) · Re-Hook verbal:** Cerrar el primer mini-bucle y abrir tensión para la segunda mitad antes de revelar todo (ej. *"Pero frenar el aire no basta: hay un enemigo invisible que atraviesa hasta el vacío..."*).
4. **`28–50 s` · Mecanismo clave + Analogía cotidiana:** Resolver la tensión con una analogía clara y visual, sin jerga académica árida.
5. **`50–58 s` · Cierre limpio:** Remate memorable en 1 frase; **prohibido** despedirse con saludos largos o dejar la única pregunta de comentarios en los últimos `5 s`.

### Paso 3 · Mid-Roll CTA Visual en Pantalla (`40–45%` del metraje)
- **Regla obligatoria:** Nunca depender solo de una pregunta al final (`54–60 s`) para generar comentarios.
- Colocar una **pregunta corta en texto en pantalla** (máximo `6–9` palabras) entre el `40%` y `45%` de la duración total (ej. segundo `23–27` en un video de `60 s`), justo cuando la mayoría de la audiencia sigue activa y ocurre la revelación central.
- **Formato visual:** Píldora o subtítulo destacado no invasivo que no tape el elemento principal (ej. *"¿Qué otro objeto abrimos por dentro? 👇"*).
- La locución puede continuar fluida sin detenerse a mendigar interacción.

### Paso 4 · Comentario Fijado Binario en el Paquete de Entrega
- Todo copy de entrega debe incluir una sección **`Comentario fijado sugerido`** para publicar inmediatamente tras subir el video.
- **Regla de baja fricción:** Debe responderse en `1–2` palabras o elegir entre `2` opciones concretas (A vs. B).
  - *Bien:* *"¿Qué prefieres: termo de acero o de vidrio? 👇"* / *"¿Cuál abrimos mañana: microondas o audífonos?"*
  - *Mal (prohibido):* *"Comenta YO si te gustó"*, *"Dale like si..."* (*engagement bait* penalizable).

### Paso 5 · Puerta de Coherencia de Etiquetas y Título (Zero Off-Topic Tags)
Antes de aprobar el copy de publicación:
1. Verificar que **el 100% de los hashtags** pertenezcan al tema real y nicho del video (ej. `#ciencia #fisica #curiosidades` + tag de marca).
2. **Prohibido** insertar hashtags de videojuegos, tendencias ajenas o relleno genérico (`#stumbleguys`, `#roblox`, `#fyp`, `#viral`, `#parati`) en videos de divulgación o historia.
3. Limitar a `3–5` hashtags limpios y coherentes por plataforma (respetando reglas específicas de cada red en `voz_y_tono.md`).

---

## Entrega y validación
Antes de pasar un guion/video a render final o entrega, confirmar este checklist:
- [ ] **Gancho 0–3 s:** Cuestiona un objeto/creencia cotidiana desde la Palabra 1 (sin saludos).
- [ ] **Re-Hook al 40–45%:** Existe un giro o pregunta abierta entre los segundos `22–28` (en piezas de `45–60 s`) para sostener la retención hacia el final.
- [ ] **Mid-Roll CTA en pantalla:** El `storyboard.json` / composición incluye una pregunta breve en pantalla alrededor del `40–45%` del metraje.
- [ ] **Comentario fijado binario:** Incluido en el copy 1-clic de entrega, sin *engagement bait*.
- [ ] **Coherencia de etiquetas:** `0` hashtags fuera de tema en título, descripción y tags.

---

## Recursos, procedencia y mantenimiento
- **Origen:** Derivada de auditoría real de rendimiento en YouTube Shorts sobre retención, comentarios y etiquetas (30 de noviembre de 2026).
- **Relación con otras skills:** Complementa a `estrategia-narrativa-ganchos-retencion` y `preproduccion-social-video`.
- **Mantenimiento:** Si se modifica este archivo, regenerar catálogo con `python3 Agencia_Principal/scripts/catalogo_skills.py --generar` y validar con `python3 Agencia_Principal/scripts/agencia.py verificar && python3 Agencia_Principal/scripts/agencia.py comprobar`.
