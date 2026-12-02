# Gestión Multimarca y Multiusuario — Agencia Principal

Este directorio almacena de forma **estrictamente aislada** la identidad, fuentes, auditorías y estado de cada marca, canal o empresa gestionada en esta instancia local.

## 1. Descubrimiento Dinámico y Aislamiento (Cero Marcas por Defecto)

- Ningún flujo asume una marca por defecto ni mezcla información entre carpetas.
- Antes de proponer ideas, auditar, guionizar o producir, cualquier agente debe consultar las marcas reales disponibles en esta máquina ejecutando:

```bash
python3 Agencia_Principal/scripts/agencia.py marcas listar
```

- Si ya existen marcas configuradas localmente, el agente **debe preguntar al usuario en cuál desea trabajar** (o si desea crear una nueva).
- Si la instancia es nueva y no tiene marcas creadas aún, el agente crea una carpeta dedicada a partir de `_plantilla_marca/` usando:

```bash
python3 Agencia_Principal/scripts/agencia.py marcas crear <slug-marca> --nombre "<Nombre Visible>" --tipo propio
```

## 2. Privacidad en Git (Público vs. Privado)

- **Público (versionado en Git):** `README.md` y `_plantilla_marca/**`.
- **Privado (ignorado en `.gitignore`, nunca se sube a Git):** todas las carpetas reales `contexts/brands/<slug-marca>/`, incluyendo sus métricas, enlaces, fuentes, activos y `registro_fuentes_y_estado.md`.

## 3. Estructura Canónica de una Marca (`contexts/brands/<slug-marca>/`)

```text
contexts/brands/<slug-marca>/
├── voz_y_tono.md                 # Arquetipo, tono, vocabulario y voz TTS asignada
├── identidad_visual.md           # Paleta, tipografía, logo/outro y estilos aplicados
├── ejemplos_dorados.md           # Referencias Few-Shot aprobadas
├── registro_fuentes_y_estado.md  # Inventario auditable de fuentes, estado y pendientes
├── auditorias/                   # Informes de auditoría multiplataforma
└── activos/                      # Logos, tarjetas de cierre y recursos locales
```
