# Sistema de Diseño y Motion UI — Voxelis (`DESIGN.md`)

> Documento vivo del sistema visual gobernado por `diseno-motion` y `agente-motion-ui` dentro de la agencia unificada (`Agencia_Principal`).

## 1. Principios de diseño
- **Claridad operativa:** cada herramienta multimedia (Voz a Texto, Texto a Voz, División, Extraer, Convertir, YouTube, Cuentas API, Historial) presenta un flujo lineal con estados explícitos: *Vacío → Analizando → Listo → Procesando → Éxito / Error recuperable*.
- **Simplicidad (Ponytail `full`):** se utilizan utilidades nativas de Tailwind CSS, tokens CSS personalizados y controles HTML5 accesibles (`<audio>`, `<video>`, `role="dialog"`) sin dependencias pesadas de UI.
- **Accesibilidad:** contraste AA en claro/oscuro, cierre por teclado (`Escape`) en modales y menú móvil, `aria-label` en botones de icono y respeto estricto a `@media (prefers-reduced-motion: reduce)`.

## 2. Tokens de color y temas
Voxelis mantiene 4 paletas configurables vía clases en `<html>` (`frontend/src/index.css`) combinadas con modo claro/oscuro (`.dark`):
- `theme-ocean` (predeterminado): azul profundo y cian técnico.
- `theme-tropical`: esmeralda y turquesa vivo.
- `theme-sunset`: coral/naranja cálido con contraste oscuro limpio.
- `theme-classic`: azul corporativo neutro con superficies `slate`.

## 3. Reglas de Motion UI
- **Curva estándar:** `cubic-bezier(0.22, 1, 0.36, 1)` (desaceleración natural, `220ms` en entradas `.animate-fade-in`, `150ms` en transiciones interactivas de pestañas y tarjetas).
- **Interrumpibilidad:** nunca bloquear botones de cancelación ni envíos por animaciones pendientes.
- **Movimiento reducido:** toda animación y transición se colapsa a `0.01ms` automáticamente bajo `prefers-reduced-motion: reduce`.
