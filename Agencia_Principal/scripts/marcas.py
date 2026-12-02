#!/usr/bin/env python3
"""Descubrimiento dinámico y creación segura de carpetas aisladas por marca o empresa."""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

RAIZ_AGENCIA = Path(__file__).resolve().parents[1]
RAIZ_REPO = RAIZ_AGENCIA.parent
PLANTILLA_DIR = RAIZ_AGENCIA / "contexts" / "brands" / "_plantilla_marca"
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{0,79}$")


def validar_slug_marca(slug: str) -> str:
    """Valida que el slug de marca sea seguro y sin path traversal."""
    if not isinstance(slug, str) or not SLUG_RE.fullmatch(slug) or slug.startswith(("_", ".")):
        raise ValueError(
            "Slug de marca inválido: usa 1 a 80 caracteres en minúsculas (a-z, 0-9, -, _) sin prefijo '_' o '.'."
        )
    return slug


def listar_marcas(raiz_agencia: Path = RAIZ_AGENCIA, raiz_repo: Path | None = None) -> list[dict]:
    """Descubre dinámicamente todas las marcas reales registradas en contexts/brands/."""
    brands_dir = raiz_agencia / "contexts" / "brands"
    repo = raiz_repo or raiz_agencia.parent
    if not brands_dir.exists():
        return []

    resultado: list[dict] = []
    for entry in sorted(brands_dir.iterdir(), key=lambda p: p.name):
        if not entry.is_dir() or entry.is_symlink() or entry.name.startswith((".", "_")):
            continue
        slug = entry.name
        fuentes = sorted(p.name for p in entry.glob("fuentes*.md") if p.is_file())
        auditorias_dir = entry / "auditorias"
        auditorias = sorted(p.name for p in auditorias_dir.glob("*.md") if p.is_file()) if auditorias_dir.is_dir() else []
        proyectos_2d = (
            len([p for p in (repo / "video-studio-2d" / "projects" / slug).glob("*/*") if p.is_dir()])
            if (repo / "video-studio-2d" / "projects" / slug).is_dir()
            else 0
        )
        proyectos_3d = (
            len([p for p in (repo / "video-studio-3d" / "projects" / slug).glob("*/*") if p.is_dir()])
            if (repo / "video-studio-3d" / "projects" / slug).is_dir()
            else 0
        )
        proyectos_hybrid = (
            len([p for p in (repo / "video-studio-hybrid" / "projects" / slug).glob("*/*") if p.is_dir()])
            if (repo / "video-studio-hybrid" / "projects" / slug).is_dir()
            else 0
        )
        resultado.append(
            {
                "slug": slug,
                "ruta": str(entry.relative_to(raiz_agencia)),
                "tiene_voz_y_tono": (entry / "voz_y_tono.md").is_file(),
                "tiene_identidad_visual": (entry / "identidad_visual.md").is_file(),
                "tiene_registro_fuentes": (entry / "registro_fuentes_y_estado.md").is_file(),
                "archivos_fuentes": fuentes,
                "auditorias_count": len(auditorias),
                "proyectos_2d": proyectos_2d,
                "proyectos_3d": proyectos_3d,
                "proyectos_hybrid": proyectos_hybrid,
            }
        )
    return resultado


def crear_marca(
    slug: str,
    nombre: str = "",
    tipo: str = "propio",
    raiz_agencia: Path = RAIZ_AGENCIA,
) -> Path:
    """Crea la carpeta aislada de una marca desde _plantilla_marca sin sobrescribir existentes."""
    slug_limpio = validar_slug_marca(slug)
    nombre_visible = (nombre or slug_limpio).strip()
    tipo_limpio = tipo if tipo in ("propio", "cliente") else "propio"

    brands_dir = raiz_agencia / "contexts" / "brands"
    brands_dir.mkdir(parents=True, exist_ok=True)
    destino = brands_dir / slug_limpio
    plantilla = brands_dir / "_plantilla_marca"

    creada = not destino.exists()
    destino.mkdir(parents=True, exist_ok=True)

    reemplazos = {
        "<Nombre de la Marca>": nombre_visible,
        "<slug-marca>": slug_limpio,
        "`propio` | `cliente`": f"`{tipo_limpio}`",
    }

    if plantilla.is_dir():
        for src in plantilla.iterdir():
            if src.is_file():
                target = destino / src.name
                if not target.exists():
                    texto = src.read_text(encoding="utf-8")
                    for viejo, nuevo in reemplazos.items():
                        texto = texto.replace(viejo, nuevo)
                    target.write_text(texto, encoding="utf-8")
    else:
        for archivo in ("voz_y_tono.md", "identidad_visual.md", "ejemplos_dorados.md", "registro_fuentes_y_estado.md"):
            target = destino / archivo
            if not target.exists():
                target.write_text(f"# {archivo} — {nombre_visible} (`{slug_limpio}`)\n", encoding="utf-8")

    for sub in ("auditorias", "activos"):
        subdir = destino / sub
        subdir.mkdir(parents=True, exist_ok=True)
        gitkeep = subdir / ".gitkeep"
        if not any(subdir.iterdir()):
            gitkeep.write_text("", encoding="utf-8")

    if not creada:
        # Asegura archivos mínimos faltantes sin tocar lo existente
        pass
    return destino


def _sanitizar_celda_md(valor: str) -> str:
    """Normaliza saltos de línea y escapa '|' para no romper tablas Markdown."""
    texto = re.sub(r"\s+", " ", str(valor or "")).strip()
    return texto.replace("|", "\\|")


def _sanitizar_linea_tarea(valor: str) -> str:
    """Normaliza una tarea pendiente en una sola línea sin prefijo checkbox duplicado."""
    texto = re.sub(r"\s+", " ", str(valor or "")).strip()
    return re.sub(r"^- \[[ xX]\]\s*", "", texto).strip()


def registrar_fuente_marca(
    slug: str,
    plataforma: str,
    origen: str,
    hallazgos: str,
    estado: str = "auditada",
    pendientes: str = "",
    tipo: str = "propio",
    raiz_agencia: Path = RAIZ_AGENCIA,
) -> Path:
    """Registra una fuente verificada en registro_fuentes_y_estado.md de forma aislada."""
    slug_limpio = validar_slug_marca(slug)
    plataforma_limpia = _sanitizar_celda_md(plataforma)
    origen_limpio = _sanitizar_celda_md(origen)
    hallazgos_limpios = _sanitizar_celda_md(hallazgos)
    if not plataforma_limpia or not origen_limpio or not hallazgos_limpios:
        raise ValueError("Los campos plataforma, origen y hallazgos son obligatorios.")

    estado_limpio = _sanitizar_celda_md(estado) or "auditada"
    pendiente_limpio = _sanitizar_linea_tarea(pendientes)

    destino = raiz_agencia / "contexts" / "brands" / slug_limpio
    registro = destino / "registro_fuentes_y_estado.md"
    if not registro.is_file():
        crear_marca(slug_limpio, tipo=tipo, raiz_agencia=raiz_agencia)

    contenido = registro.read_text(encoding="utf-8")

    ahora = datetime.now(timezone.utc).replace(microsecond=0)
    fecha_ymd = ahora.strftime("%Y%m%d")
    fecha_corta = ahora.strftime("%Y-%m-%d")
    timestamp_iso = ahora.isoformat().replace("+00:00", "Z")
    prefijo_id = f"SRC-{fecha_ymd}-"
    existentes = [int(m) for m in re.findall(rf"{re.escape(prefijo_id)}(\d{{3,}})", contenido)]
    fuente_id = f"{prefijo_id}{max(existentes, default=0) + 1:03d}"

    pendientes_celda = pendiente_limpio.replace("|", "\\|") if pendiente_limpio else "—"
    nueva_fila = (
        f"| `{fuente_id}` ({timestamp_iso}) | `{slug_limpio}` | {plataforma_limpia} | "
        f"{origen_limpio} | {hallazgos_limpios} | `{estado_limpio}` | {pendientes_celda} |"
    )

    lineas = [
        linea
        for linea in contenido.splitlines()
        if not linea.lstrip().startswith("| *(sin fuentes registradas aún)*")
    ]

    # Insertar nueva fila en ## 1. Fuentes Registradas
    idx_sec1 = next((i for i, l in enumerate(lineas) if l.startswith("## 1. Fuentes Registradas")), None)
    if idx_sec1 is not None:
        fin_sec1 = next(
            (i for i in range(idx_sec1 + 1, len(lineas)) if lineas[i].startswith("## ") or lineas[i].strip() == "---"),
            len(lineas),
        )
        ultimo_tabla = None
        for i in range(idx_sec1 + 1, fin_sec1):
            if lineas[i].lstrip().startswith("|"):
                ultimo_tabla = i
        if ultimo_tabla is not None:
            lineas.insert(ultimo_tabla + 1, nueva_fila)
        else:
            encabezado_tabla = [
                "",
                "| ID y Fecha (ISO-8601) | Marca / Empresa | Plataforma Origen | Origen Exacto (URL o Ruta Local) | Métricas / Hallazgos Clave Verificados | Estado Actual | Tareas Pendientes |",
                "| :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
                nueva_fila,
            ]
            lineas[idx_sec1 + 1 : idx_sec1 + 1] = encabezado_tabla
    else:
        lineas.extend(
            [
                "",
                "## 1. Fuentes Registradas (Auditoría e Investigación)",
                "",
                "| ID y Fecha (ISO-8601) | Marca / Empresa | Plataforma Origen | Origen Exacto (URL o Ruta Local) | Métricas / Hallazgos Clave Verificados | Estado Actual | Tareas Pendientes |",
                "| :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
                nueva_fila,
            ]
        )

    # Actualizar fecha de última auditoría cuando corresponde
    if estado_limpio.lower() not in {"pendiente", "borrador"}:
        for i, linea in enumerate(lineas):
            m_aud = re.match(r"^(\s*-\s*\*\*Última auditoría:\*\*).*$", linea)
            if m_aud:
                lineas[i] = f"{m_aud.group(1)} {fecha_corta}"
                break

    # Agregar pendiente en ## 2. Estado Actual de Producción y Tareas Pendientes sin duplicar
    if pendiente_limpio:
        idx_sec2 = next(
            (i for i, l in enumerate(lineas) if l.startswith("## 2. Estado Actual de Producción y Tareas Pendientes")),
            None,
        )
        if idx_sec2 is None:
            idx_sec2 = next((i for i, l in enumerate(lineas) if l.startswith("## 2.")), None)

        if idx_sec2 is not None:
            fin_sec2 = next(
                (i for i in range(idx_sec2 + 1, len(lineas)) if lineas[i].startswith("## ")),
                len(lineas),
            )
            tareas_existentes: set[str] = set()
            ultimo_task_idx = None
            idx_bloque_pend = None
            indent_task = "  "
            for i in range(idx_sec2 + 1, fin_sec2):
                if re.match(r"^\s*-\s*\*\*Tareas pendientes abiertas:\*\*", lineas[i]):
                    idx_bloque_pend = i
                m_task = re.match(r"^(\s*)-\s*\[[ xX]\]\s*(.+?)\s*$", lineas[i])
                if m_task:
                    indent_task = m_task.group(1) or "  "
                    tareas_existentes.add(re.sub(r"\s+", " ", m_task.group(2)).strip().casefold())
                    ultimo_task_idx = i

            if pendiente_limpio.casefold() not in tareas_existentes:
                nueva_tarea = f"{indent_task}- [ ] {pendiente_limpio}"
                if ultimo_task_idx is not None:
                    lineas.insert(ultimo_task_idx + 1, nueva_tarea)
                elif idx_bloque_pend is not None:
                    lineas.insert(idx_bloque_pend + 1, nueva_tarea)
                else:
                    insert_pos = fin_sec2
                    while insert_pos > idx_sec2 + 1 and not lineas[insert_pos - 1].strip():
                        insert_pos -= 1
                    lineas[insert_pos:insert_pos] = [
                        "- **Tareas pendientes abiertas:**",
                        f"  - [ ] {pendiente_limpio}",
                    ]
        else:
            lineas.extend(
                [
                    "",
                    "## 2. Estado Actual de Producción y Tareas Pendientes",
                    "",
                    f"- **Última auditoría:** {fecha_corta if estado_limpio.lower() not in {'pendiente', 'borrador'} else 'Pendiente'}",
                    "- **Tareas pendientes abiertas:**",
                    f"  - [ ] {pendiente_limpio}",
                ]
            )

    registro.write_text("\n".join(lineas) + "\n", encoding="utf-8")
    return registro


def generar_bundle_notebooklm(slug: str, raiz_agencia: Path = RAIZ_AGENCIA) -> Path:
    """Consolida los documentos aislados de una marca en notebooklm_sync_bundle.md."""
    slug_limpio = validar_slug_marca(slug)
    marca_dir = raiz_agencia / "contexts" / "brands" / slug_limpio
    if not marca_dir.is_dir() or marca_dir.is_symlink():
        raise FileNotFoundError(f"No existe la carpeta de marca '{slug_limpio}' en {marca_dir}.")

    candidatos: list[Path] = []
    for nombre in ("voz_y_tono.md", "identidad_visual.md", "ejemplos_dorados.md", "registro_fuentes_y_estado.md"):
        archivo = marca_dir / nombre
        if archivo.is_file() and not archivo.is_symlink():
            candidatos.append(archivo)

    for archivo in sorted(marca_dir.glob("fuentes-*.md"), key=lambda p: p.name):
        if archivo.is_file() and not archivo.is_symlink() and archivo not in candidatos:
            candidatos.append(archivo)

    auditorias_dir = marca_dir / "auditorias"
    if auditorias_dir.is_dir() and not auditorias_dir.is_symlink():
        for archivo in sorted(auditorias_dir.glob("*.md"), key=lambda p: p.name):
            if archivo.is_file() and not archivo.is_symlink():
                candidatos.append(archivo)

    tipo_cuenta = "no especificado"
    for meta_path in (marca_dir / "registro_fuentes_y_estado.md", marca_dir / "voz_y_tono.md"):
        if meta_path.is_file() and not meta_path.is_symlink():
            texto_meta = meta_path.read_text(encoding="utf-8")
            m_tipo = re.search(r"\*\*(?:Tipo de Cuenta|Propiedad):\*\*\s*`(propio|cliente)`(?!\s*\|)", texto_meta)
            if m_tipo:
                tipo_cuenta = m_tipo.group(1)
                break

    fecha_generacion = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    partes = [
        f"# NotebookLM Sync Bundle — {slug_limpio}",
        "",
        (
            f"> **Aislamiento de Marca:** Este paquete consolida exclusivamente los documentos "
            f"de la marca `{slug_limpio}`. Subir únicamente al cuaderno dedicado de NotebookLM de esta marca."
        ),
        "",
        f"- **Canal / Marca:** `{slug_limpio}`",
        f"- **Tipo:** `{tipo_cuenta}`",
        f"- **Fecha de generación (ISO-8601):** `{fecha_generacion}`",
        f"- **Archivos incluidos:** {len(candidatos)}",
        "",
    ]

    for archivo in candidatos:
        rel = archivo.relative_to(marca_dir).as_posix()
        contenido_archivo = archivo.read_text(encoding="utf-8").strip()
        partes.extend(
            [
                "---",
                "",
                f"## Documento: `{rel}`",
                "",
                contenido_archivo if contenido_archivo else "*(archivo vacío)*",
                "",
            ]
        )

    bundle_path = marca_dir / "notebooklm_sync_bundle.md"
    bundle_path.write_text("\n".join(partes), encoding="utf-8")
    return bundle_path


def main() -> int:
    parser = argparse.ArgumentParser(description="Lista, crea o gestiona fuentes y bundles en carpetas aisladas por marca/empresa.")
    subparsers = parser.add_subparsers(dest="accion", required=True)

    p_listar = subparsers.add_parser("listar", help="Descubre dinámicamente las marcas existentes en contexts/brands/.")
    p_listar.add_argument("--json", action="store_true", help="Emite salida estructurada en JSON.")

    p_crear = subparsers.add_parser("crear", help="Crea una nueva carpeta de marca aislada desde _plantilla_marca.")
    p_crear.add_argument("slug", help="Identificador único en minúsculas (ej. mi-canal, empresa-x).")
    p_crear.add_argument("--nombre", default="", help="Nombre legible de la marca o empresa.")
    p_crear.add_argument("--tipo", choices=["propio", "cliente"], default="propio", help="Tipo de propiedad.")

    p_reg = subparsers.add_parser("registrar-fuente", help="Registra una fuente auditada en registro_fuentes_y_estado.md.")
    p_reg.add_argument("slug", help="Identificador único en minúsculas de la marca.")
    p_reg.add_argument("--plataforma", required=True, help="Plataforma origen de la fuente.")
    p_reg.add_argument("--origen", required=True, help="URL exacta o ruta local de la fuente.")
    p_reg.add_argument("--hallazgos", required=True, help="Métricas o hallazgos clave verificados.")
    p_reg.add_argument("--estado", default="auditada", help="Estado actual de la fuente (default: auditada).")
    p_reg.add_argument("--pendientes", default="", help="Tarea pendiente derivada de esta fuente.")
    p_reg.add_argument("--tipo", choices=["propio", "cliente"], default="propio", help="Tipo de propiedad si la marca se crea.")

    p_bundle = subparsers.add_parser("bundle-notebooklm", help="Genera notebooklm_sync_bundle.md aislado para una marca.")
    p_bundle.add_argument("slug", help="Identificador único en minúsculas de la marca.")

    args = parser.parse_args()
    if args.accion == "listar":
        marcas = listar_marcas()
        if args.json:
            print(json.dumps({"marcas": marcas}, ensure_ascii=False, indent=2))
            return 0
        if not marcas:
            print("[i] No hay marcas configuradas aún en Agencia_Principal/contexts/brands/.")
            print("    Crea la primera con: python3 Agencia_Principal/scripts/agencia.py marcas crear <slug> --nombre \"<Nombre>\"")
            return 0
        print("=== MARCAS / CANALES REGISTRADOS LOCALMENTE ===")
        for m in marcas:
            print(
                f"  - {m['slug']} | fuentes={len(m['archivos_fuentes'])} | "
                f"registro={'✓' if m['tiene_registro_fuentes'] else '○'} | "
                f"auditorias={m['auditorias_count']} | videos_2d={m['proyectos_2d']} | "
                f"videos_3d={m['proyectos_3d']} | videos_hibrido={m['proyectos_hybrid']}"
            )
        return 0

    try:
        if args.accion == "crear":
            ruta = crear_marca(args.slug, nombre=args.nombre, tipo=args.tipo)
            print(f"[✓] Carpeta de marca lista (aislada e ignorada en Git): {ruta}")
        elif args.accion == "registrar-fuente":
            ruta = registrar_fuente_marca(
                slug=args.slug,
                plataforma=args.plataforma,
                origen=args.origen,
                hallazgos=args.hallazgos,
                estado=args.estado,
                pendientes=args.pendientes,
                tipo=args.tipo,
            )
            print(f"[✓] Fuente registrada en: {ruta}")
        elif args.accion == "bundle-notebooklm":
            ruta = generar_bundle_notebooklm(args.slug)
            print(f"[✓] Bundle de NotebookLM generado en: {ruta}")
    except (ValueError, FileNotFoundError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
