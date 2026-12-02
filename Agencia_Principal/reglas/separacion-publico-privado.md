# Separación Estricta: Repositorio Público vs. Datos Personales y Privados

Esta regla garantiza que cualquier actualización del motor (`V2-VIDEOS-IA` y `Agencia_Principal`) pueda compartirse o publicarse en Git **sin filtrar marcas personales, clientes, proyectos propios, métricas, estilos visuales privados, API keys ni índices locales de grafos**.

---

## 1. Matriz de Clasificación

| Capa / Recurso | Ubicación | Estado en Git | Qué contiene |
| :--- | :--- | :---: | :--- |
| **Core del Framework** | `README.md`, `scripts/`, `Agencia_Principal/agentes/`, `Agencia_Principal/reglas/`, `Agencia_Principal/scripts/`, `Agencia_Principal/tests/` | **Público (Versionado)** | Orquestación, contratos agnósticos multimarca, validadores y tests. |
| **Estilos y Primitivas Compartidas** | `video-studio-2d/shared-art/` (salvo `privado/`), `video-studio-3d/shared-art-3d/` (salvo `privado/`), `video-studio-hybrid/shared-art-hybrid/` (salvo `privado/`), `Agencia_Principal/skills/` (salvo `privado-*/`) | **Público (Versionado)** | Rigs modulares, iluminación HDRI, componentes base reutilizables. |
| **Plantillas Multimarca** | `Agencia_Principal/contexts/brands/_plantilla_marca/`, `_plantilla_proyecto/`, `_ejemplo_golden/` | **Público (Versionado)** | Plantillas vacías para que cada usuario cree sus propias marcas. |
| **Marcas, Canales y Clientes Reales** | `Agencia_Principal/contexts/brands/<slug>/`, `contexts/clients/<slug>/`, `contexts/campaigns/<slug>/` | **Privado (Ignorado)** | Voz y tono, enlaces, métricas, auditorías, `registro_fuentes_y_estado.md`, logos. |
| **Estilos Visuales y Activos Privados** | `video-studio-2d/shared-art/privado/`, `video-studio-3d/shared-art-3d/privado/`, `video-studio-hybrid/shared-art-hybrid/privado/`, `studio-shared/estilos-privados/`, `studio-shared/assets/brand-private/`, `skills/privado-*/` | **Privado (Ignorado)** | Personajes propietarios, paletas privadas o estilos visuales que el autor decide no compartir. |
| **Proyectos, Ideas y Renders** | `video-studio-2d/projects/`, `video-studio-3d/projects/`, `video-studio-hybrid/projects/`, `studio-shared/mis-ideas/`, `studio-shared/mis-temas/` | **Privado (Ignorado)** | Videos, storyboards, voces, miniaturas y guiones propios. |
| **Grafos Locales** | `.codegraph/`, `graphify-out/` | **Privado (Ignorado)** | Índices locales generados una sola vez en la máquina de cada usuario y actualizados incrementalmente. |
| **Secretos y Llaves** | `.env`, `.env.*`, `*.key`, `*.enc`, `*.pem` | **Privado (Ignorado)** | Tokens de ElevenLabs, bóvedas Fernet y credenciales externas. |

---

## 2. Regla Operativa Antes de Hacer `git push`

1. Ejecutar `python3 Agencia_Principal/scripts/agencia.py verificar` y `git status --short`.
2. Confirmar que **ninguna** carpeta de marca real (`contexts/brands/<slug>/`), estilo privado (`privado/`), `.codegraph/`, `graphify-out/` ni archivo `.env`/`*.key` aparezca como rastreado o pendiente de commit.
3. Si deseas publicar un nuevo estilo visual que originalmente creaste en `privado/`, muévelo explícitamente a la carpeta pública compartida (`shared-art/` o `shared-art-3d/`) tras verificar que es 100 % *IP-Safe* y libre de datos de marca personal.
