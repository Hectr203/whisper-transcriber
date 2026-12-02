---
name: diseno-miniaturas-identidad
description: Estándar de diseño de miniaturas de alto CTR con identidad de marca para 2D y 3D. Garantiza que cada portada combine la paleta de colores oficial y detalles del logotipo de la marca activa (propia o cliente externo) con el protagonismo visual claro del tema específico del video.
---

# Diseño de Miniaturas con Identidad de Marca (`diseno-miniaturas-identidad`)

Esta skill define las reglas de dirección de arte para que **toda miniatura** (`renders/miniatura-vertical.png`, `renders/miniatura-horizontal.png` y `renders/thumbnail.png`) sea instantáneamente reconocible como parte de la marca/canal y, al mismo tiempo, deje 100 % claro de qué trata ese video en particular.

---

## 1. Principio Dual: Marca + Tema del Video

Una miniatura efectiva nunca es genérica ni sacrifica la identidad de la marca:
1. **Identidad de Marca (30 % del lenguaje visual):**
   - Consultar siempre `Agencia_Principal/contexts/brands/<canal>/identidad_visual.md` antes de diseñar.
   - Aplicar la **paleta oficial** del canal o empresa en los gradientes de contraste, badges, marcos tipográficos y destellos de acento.
   - Integrar **detalles reconocibles del logotipo** (sello/emblema discreto, isotipo o motivo gráfico de la marca) en la zona superior o esquina de firma, sin invadir al personaje ni al texto principal.
2. **Protagonismo del Tema (70 % del impacto visual):**
   - El centro visual lo ocupa la **escena o personaje clave del video** (en 3D, bajo el **Estilo Teo 3D** con expresión facial clara; en 2D, bajo `estilo-cartoon-editorial-3d`).
   - Titular corto de alto impacto (`3–5` palabras máx.) en contraste máximo sobre el gradiente de marca.
   - **Prohibido:** reutilizar portadas de otros proyectos, usar fondos neutros sin relación al tema, o añadir anillos decorativos (`BeveledRing3D`).

---

## 2. Descubrimiento Multimarca de Paletas e Identidades

- Leer `Agencia_Principal/contexts/brands/<canal>/identidad_visual.md` para obtener colores primarios, secundarios, tipografía y motivo gráfico o insignia de la marca activa.
- Cargar el perfil de marca parametrizado desde `video-studio-(2d|3d)/shared-art/components/BrandCard.tsx` (o overrides privados locales de esa marca dentro de `shared-art/privado/` si existen en la máquina del usuario).
- Pasar `brandPalette={{ primary, secondary, accent, text }}` o `brand={canalSlug}` y la etiqueta correspondiente en `ThumbnailCover3D` / `ThumbnailCover2D`.

---

## 3. Implementación Técnica en `video-studio-3d` y `video-studio-2d`

Usar siempre `ThumbnailCover3D` (`shared-art-3d`) o `ThumbnailCover2D` (`shared-art`):
```tsx
<ThumbnailCover3D
  aspectRatio="9:16"
  brand={canalSlug}
  badge="DATO CLAVE"
  headline="EL SECRETO"
  highlight="REVELADO"
>
  <StudioStage3D ...>
    {/* Escena 3D protagonista del video */}
  </StudioStage3D>
</ThumbnailCover3D>
```

---

## 4. Checklist de Aprobación Visual
1. ¿Se distingue inmediatamente de qué trata el video sin leer la descripción?
2. ¿Se reconocen los colores y algún detalle del logotipo de la marca/empresa activa?
3. ¿El rostro del personaje (Estilo Teo 3D o Editorial 2D) y el elemento clave tienen buen tamaño, iluminación y cero cortes?
4. ¿El titular tiene 3–5 palabras y alto contraste sin tapar caras?
