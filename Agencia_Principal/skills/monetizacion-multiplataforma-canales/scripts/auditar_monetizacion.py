#!/usr/bin/env python3
"""Auditor local multimarca e higiene multiplataforma (YouTube, Instagram, Facebook, TikTok).

Inspecciona las auditorías e ideas recomendadas de una marca (`--marca <slug>` en
`Agencia_Principal/contexts/brands/<slug>/auditorias/`) o de un directorio legado
(`--mis-ideas`), extrae ideas numeradas pendientes vs. ya producidas y genera un
resumen verificable sin inventar métricas ni contener marcas personales fijas.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from pathlib import Path

PLATFORM_PLAYBOOK = {
    "youtube": {
        "monetizacion": "YPP (1,000 subs + 4,000h long-form o 10M vistas Shorts 90d)",
        "duracion_optima": "Shorts 45-60s (9:16) + Long-form 4-10min (16:9) de temas outliers",
        "metrica_reina": "Viewed vs. Swiped Away >= 70% (Shorts) y CTR + retencion 30s (Long-form)",
    },
    "instagram": {
        "monetizacion": "Crecimiento organico, patrocinios, embudo comercial e Instagram Gifts",
        "duracion_optima": "Reels 45-75s (max 90s en historia profunda) en 1080x1920",
        "metrica_reina": "Envios por DM por alcance (Sends/Reach), guardados y finalizacion",
    },
    "facebook": {
        "monetizacion": "Facebook Content Monetization unificado (Reels + Video Nativo + Posts)",
        "duracion_optima": "Reels 45-85s (9:16) + Video Nativo 3-6min (16:9 o 4:5) 100% original",
        "metrica_reina": "Qualified Views, retencion 0-3s y velocidad de compartidos (Shares)",
    },
    "tiktok": {
        "monetizacion": "Creator Rewards Program (exige videos originales > 60s, 10K seg, 100K vistas/30d)",
        "duracion_optima": "62-90s (9:16) para monetizacion Rewards o 35-55s para traccion inicial",
        "metrica_reina": "Retencion > 5s (vista calificada), tasa de finalizacion y TikTok SEO",
    },
}

_STOPWORDS_SLUG = {
    "a", "al", "ante", "bajo", "con", "contra", "como", "cómo", "cual", "cuando",
    "de", "del", "desde", "durante", "el", "ella", "ellas", "ellos", "en", "entre",
    "era", "es", "esa", "ese", "eso", "esta", "este", "esto", "fue", "ha", "hace",
    "hacen", "hacia", "hasta", "hay", "la", "las", "le", "les", "lo", "los", "mas",
    "más", "me", "mi", "mientras", "muy", "ni", "no", "nos", "o", "para", "pero",
    "por", "porque", "que", "qué", "quien", "se", "segundos", "ser", "si", "sin",
    "sobre", "su", "sus", "te", "tenia", "tu", "tus", "un", "una", "uno", "unos",
    "usa", "usando", "y", "ya",
}


def _encontrar_raiz_repo(inicio: Path | None = None) -> Path:
    actual = (inicio or Path(__file__).resolve()).resolve()
    if actual.is_file():
        actual = actual.parent
    for cand in [actual, *actual.parents]:
        if (cand / "Agencia_Principal").is_dir() and (
            (cand / "scripts" / "nuevo_video.py").is_file()
            or (cand / "video-studio-2d").is_dir()
            or (cand / "video-studio-3d").is_dir()
        ):
            return cand
    return Path(__file__).resolve().parents[4]


def _limpiar_markdown(texto: str) -> str:
    limpio = re.sub(r"`([^`]*)`", r"\1", str(texto or ""))
    limpio = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", limpio)
    limpio = re.sub(r"[*_~]+", "", limpio)
    limpio = re.sub(r"\s+", " ", limpio).strip()
    return limpio


def _normalizar_texto(texto: str) -> str:
    norm = unicodedata.normalize("NFKD", str(texto or "")).encode("ascii", "ignore").decode("utf-8")
    return norm.lower()


def _generar_slug_idea(titulo: str, max_palabras: int = 5) -> str:
    base = _normalizar_texto(_limpiar_markdown(titulo))
    tokens = re.findall(r"[a-z0-9]+", base)
    significativas = [t for t in tokens if t not in _STOPWORDS_SLUG and len(t) > 1]
    seleccion = significativas[:max_palabras] if significativas else tokens[:max_palabras]
    slug = "-".join(seleccion).strip("-")
    return slug or "idea-recomendada"


def _extraer_titulo_idea(celda_idea: str) -> str:
    m_bold = re.match(r"^\*\*([^*]+)\*\*", celda_idea.strip())
    if m_bold:
        return _limpiar_markdown(m_bold.group(1))
    sin_parentesis = re.sub(r"\s*\*?\([^)]*\)\*?\s*$", "", celda_idea).strip()
    return _limpiar_markdown(sin_parentesis or celda_idea)


def _extraer_estudio(texto: str) -> str:
    return "3d" if re.search(r"\b3d\b", str(texto or ""), re.IGNORECASE) else "2d"


def _extraer_puntaje(texto: str) -> int | None:
    m = re.search(r"(\d{1,3})\s*/\s*100", str(texto or ""))
    if not m:
        return None
    valor = int(m.group(1))
    return valor if 0 <= valor <= 100 else None


def _extraer_portada_y_titulo_yt(celda: str) -> tuple[str, str]:
    codigos = [c.strip() for c in re.findall(r"`([^`]+)`", str(celda or "")) if c.strip()]
    if len(codigos) >= 2:
        return codigos[0], codigos[1]
    if len(codigos) == 1:
        return codigos[0], ""
    return _limpiar_markdown(celda), ""


def _listar_proyectos_marca(repo_root: Path, marca_slug: str | None) -> list[dict]:
    if not marca_slug:
        return []
    proyectos: list[dict] = []
    for studio_name in ("video-studio-2d", "video-studio-3d"):
        base = repo_root / studio_name / "projects" / marca_slug
        if not base.is_dir():
            continue
        for pjson in sorted(base.glob("*/*/project.json")):
            try:
                data = json.loads(pjson.read_text(encoding="utf-8"))
            except Exception:
                data = {}
            proj_dir = pjson.parent
            try:
                rel = str(proj_dir.relative_to(repo_root))
            except ValueError:
                rel = str(proj_dir)
            proyectos.append(
                {
                    "slug": str(data.get("id") or proj_dir.name).lower(),
                    "title": _normalizar_texto(data.get("title", "")),
                    "studio": str(data.get("studio") or ("3d" if "3d" in studio_name else "2d")).lower(),
                    "source_idea_number": data.get("source_idea_number"),
                    "source_idea_slug": str(data.get("source_idea_slug") or "").lower(),
                    "ruta": rel,
                }
            )
    return proyectos


def _buscar_proyecto_producido(idea: dict, proyectos: list[dict]) -> str | None:
    if not proyectos:
        return None
    numero = idea.get("numero")
    slug_idea = str(idea.get("slug_sugerido") or "").lower()
    texto_busqueda = " ".join(
        [
            str(idea.get("titulo") or ""),
            str(idea.get("titulo_yt") or ""),
            str(idea.get("etiqueta_gancho") or ""),
            str(idea.get("gancho_verbal") or ""),
        ]
    )
    palabras_clave = {
        w
        for w in re.findall(r"[a-z0-9]+", _normalizar_texto(texto_busqueda))
        if len(w) >= 5 and w not in _STOPWORDS_SLUG
    }

    for proj in proyectos:
        if numero is not None and proj.get("source_idea_number") == numero:
            return proj["ruta"]
        if slug_idea and proj.get("source_idea_slug") == slug_idea:
            return proj["ruta"]
        proj_slug = proj.get("slug", "")
        if slug_idea and proj_slug and (slug_idea == proj_slug or slug_idea in proj_slug or proj_slug in slug_idea):
            return proj["ruta"]

    mejor_ruta: str | None = None
    mejor_hits = 0
    for proj in proyectos:
        proj_tokens = set(re.findall(r"[a-z0-9]+", f"{proj.get('slug', '')} {proj.get('title', '')}"))
        hits = len(palabras_clave & {t for t in proj_tokens if len(t) >= 5 and t not in _STOPWORDS_SLUG})
        if hits >= 2 and hits > mejor_hits:
            mejor_hits = hits
            mejor_ruta = proj["ruta"]
    return mejor_ruta


def extraer_ideas_recomendadas(
    directorio: Path,
    marca_slug: str | None = None,
    repo_root: Path | None = None,
) -> list[dict]:
    """Extrae ideas numeradas desde auditorías Markdown y verifica si ya fueron producidas."""
    if not directorio.is_dir():
        return []

    raiz = _encontrar_raiz_repo(repo_root or directorio)
    proyectos_existentes = _listar_proyectos_marca(raiz, marca_slug)
    archivos = sorted(
        p for p in directorio.iterdir() if p.is_file() and p.suffix.lower() == ".md" and p.name != "README.md"
    )

    ideas_por_clave: dict[tuple[str, int], dict] = {}
    orden: list[tuple[str, int]] = []

    pat_fila_tabla = re.compile(r"^\|\s*\*{0,2}(\d+)\*{0,2}\s*\|(.+)\|$")
    pat_hook_detalle = re.compile(
        r"^\s*(\d+)\.\s*\*\*([^*]+?)(?:\s*\(([^)]+)\))?:?\*\*\s*(.+)$"
    )
    pat_encabezado_idea = re.compile(
        r"^#{2,4}\s*Idea\s+(\d+)\s*[:.\-–]\s*(.+)$", re.IGNORECASE
    )

    for archivo in archivos:
        texto = archivo.read_text(encoding="utf-8", errors="ignore")
        lineas = texto.splitlines()

        # 1. Extraer bloques de gancho por número en este archivo
        detalles_por_num: dict[int, dict[str, str]] = {}
        for linea in lineas:
            m_det = pat_hook_detalle.match(linea)
            if not m_det:
                continue
            num = int(m_det.group(1))
            etiqueta = _limpiar_markdown(m_det.group(2))
            cuerpo = m_det.group(4)
            m_verbal = re.search(r'\*Verbal:\*\s*"([^"]+)"', cuerpo)
            m_pantalla = re.search(r'\*Pantalla:\*\s*`([^`]+)`', cuerpo)
            detalles_por_num[num] = {
                "etiqueta_gancho": etiqueta,
                "tecnica_det": m_det.group(3) or "",
                "gancho_verbal": _limpiar_markdown(m_verbal.group(1)) if m_verbal else "",
                "portada_texto": m_pantalla.group(1).strip() if m_pantalla else "",
            }

        # 2. Extraer filas de tablas numeradas de ideas
        for linea in lineas:
            m_row = pat_fila_tabla.match(linea.strip())
            if not m_row:
                continue
            num = int(m_row.group(1))
            celdas = [c.strip() for c in m_row.group(2).split("|")]
            if len(celdas) < 4:
                continue

            # Ignorar tablas de rankings históricos que traen vistas en miles o links de Reels
            primera_celda = celdas[0]
            if re.search(r"/reel/|youtube\.com/watch", primera_celda, re.IGNORECASE):
                continue

            # Formato canonico: Idea | Tipo | Técnica | evaluar_guion | Título YT/Portada | Duración
            idea_celda = celdas[0]
            tipo_celda = _limpiar_markdown(celdas[1]) if len(celdas) > 1 else ""
            tecnica_celda = _limpiar_markdown(celdas[2]) if len(celdas) > 2 else ""
            eval_celda = _limpiar_markdown(celdas[3]) if len(celdas) > 3 else ""
            yt_celda = celdas[4] if len(celdas) > 4 else ""
            dur_celda = _limpiar_markdown(celdas[5]) if len(celdas) > 5 else ""

            puntaje = _extraer_puntaje(eval_celda)
            tiene_tecnica = bool(re.search(r"\b(2D|3D)\b", tecnica_celda, re.IGNORECASE))
            if puntaje is None and not tiene_tecnica:
                continue

            titulo = _extraer_titulo_idea(idea_celda)
            titulo_yt, portada_tabla = _extraer_portada_y_titulo_yt(yt_celda)
            detalle = detalles_por_num.get(num, {})
            estudio = _extraer_estudio(tecnica_celda or detalle.get("tecnica_det", ""))
            slug = _generar_slug_idea(titulo_yt or titulo)

            clave = (archivo.name, num)
            item = {
                "numero": num,
                "titulo": titulo,
                "tipo": tipo_celda,
                "estudio_sugerido": estudio,
                "tecnica": tecnica_celda or ("3D PBR" if estudio == "3d" else "2D"),
                "puntaje_guion": puntaje,
                "evaluacion": eval_celda,
                "titulo_yt": titulo_yt,
                "portada_texto": detalle.get("portada_texto") or portada_tabla,
                "gancho_verbal": detalle.get("gancho_verbal") or "",
                "etiqueta_gancho": detalle.get("etiqueta_gancho") or "",
                "duracion_optima": dur_celda,
                "slug_sugerido": slug,
                "archivo_fuente": archivo.name,
            }
            ideas_por_clave[clave] = item
            orden.append(clave)

        # 3. Respaldo para auditorías con encabezados '### Idea N: Título' sin tabla
        for linea in lineas:
            m_enc = pat_encabezado_idea.match(linea.strip())
            if not m_enc:
                continue
            num = int(m_enc.group(1))
            clave = (archivo.name, num)
            if clave in ideas_por_clave:
                continue
            titulo_raw = m_enc.group(2)
            titulo = _extraer_titulo_idea(titulo_raw)
            detalle = detalles_por_num.get(num, {})
            estudio = _extraer_estudio(f"{titulo_raw} {detalle.get('tecnica_det', '')}")
            ideas_por_clave[clave] = {
                "numero": num,
                "titulo": titulo,
                "tipo": "",
                "estudio_sugerido": estudio,
                "tecnica": "3D PBR" if estudio == "3d" else "2D",
                "puntaje_guion": _extraer_puntaje(titulo_raw),
                "evaluacion": "",
                "titulo_yt": titulo,
                "portada_texto": detalle.get("portada_texto") or "",
                "gancho_verbal": detalle.get("gancho_verbal") or "",
                "etiqueta_gancho": detalle.get("etiqueta_gancho") or "",
                "duracion_optima": "",
                "slug_sugerido": _generar_slug_idea(titulo),
                "archivo_fuente": archivo.name,
            }
            orden.append(clave)

    resultado: list[dict] = []
    for clave in orden:
        item = ideas_por_clave[clave]
        ruta_prod = _buscar_proyecto_producido(item, proyectos_existentes)
        item["estado"] = "producida" if ruta_prod else "pendiente"
        if ruta_prod:
            item["ruta_proyecto"] = ruta_prod
        resultado.append(item)
    return resultado


def _extraer_resumen_base(directorio: Path, archivos: list[str]) -> dict:
    for nombre in archivos:
        path = directorio / nombre
        texto = path.read_text(encoding="utf-8", errors="ignore")
        cuenta = re.search(r"Cuenta analizada:\*\*\s*\[`([^`]+)`\]", texto)
        mediana = re.search(r"Mediana:\s*\*\*([0-9,]+)\s*vistas\*\*", texto)
        media = re.search(r"Media:\s*\*\*([0-9.,]+)\s*vistas\*\*", texto)
        mejor = re.search(r"Mejor referencia de la cuenta:\s*`([^`]+)`\s*\(([^)]+)\)", texto)
        if cuenta or mediana or mejor:
            return {
                "archivo": nombre,
                "presente": True,
                "cuenta_base": cuenta.group(1) if cuenta else "no detectada",
                "mediana_vistas_ig": mediana.group(1) if mediana else "no detectada",
                "media_vistas_ig": media.group(1) if media else "no detectada",
                "mejor_outlier": f"{mejor.group(1)} ({mejor.group(2)})" if mejor else "no detectado",
                "reglas_detectadas": [
                    "Resolucion obligatoria 1080x1920 (evitar 720x1280)",
                    "Duracion optima Reels 45-75s (max 90s; nunca >180s en Reels)",
                    "Cadencia espaciada: 1 pieza cada 24-48h (sin rafagas en una misma noche)",
                    "Eliminar #AprendeEnTikTok fuera de TikTok y usar 3-5 hashtags limpios de nicho",
                ],
            }
    return {"archivo": archivos[0] if archivos else "", "presente": False}


def inspeccionar_mis_ideas(
    directorio: Path,
    marca_slug: str | None = None,
    repo_root: Path | None = None,
) -> dict:
    if not directorio.is_dir():
        raise FileNotFoundError(f"No existe el directorio de auditorías/ideas: {directorio}")

    archivos = sorted(
        p.name for p in directorio.iterdir() if p.is_file() and p.suffix.lower() == ".md" and p.name != "README.md"
    )
    hallazgos_auditoria = _extraer_resumen_base(directorio, archivos)
    ideas = extraer_ideas_recomendadas(directorio, marca_slug=marca_slug, repo_root=repo_root)
    pendientes = [i for i in ideas if i.get("estado") == "pendiente"]

    return {
        "marca": marca_slug or "",
        "directorio": str(directorio.resolve()),
        "total_documentos_ideas": len(archivos),
        "documentos": archivos,
        "auditoria_base": hallazgos_auditoria,
        "ideas_recomendadas": ideas,
        "ideas_pendientes": pendientes,
        "plataformas_obligatorias": PLATFORM_PLAYBOOK,
        "puerta_cumplimiento": {
            "lectura_auditorias": bool(archivos),
            "auditoria_base_presente": bool(hallazgos_auditoria.get("presente")),
            "total_ideas_detectadas": len(ideas),
            "total_ideas_pendientes": len(pendientes),
            "cobertura_4_plataformas": list(PLATFORM_PLAYBOOK.keys()),
        },
    }


def _imprimir_tabla_ideas(reporte: dict) -> None:
    ideas = reporte.get("ideas_recomendadas", [])
    etiqueta_marca = reporte.get("marca") or Path(reporte["directorio"]).name
    print(f"\n=== IDEAS RECOMENDADAS POR LA AGENCIA ({etiqueta_marca}) ===")
    if not ideas:
        print("  (No se detectaron tablas o encabezados numerados de ideas en este directorio.)")
        return
    for item in ideas:
        estado = "PRODUCIDA" if item.get("estado") == "producida" else "PENDIENTE"
        score = f"{item['puntaje_guion']}/100" if item.get("puntaje_guion") is not None else "s/p"
        print(
            f"  #{item['numero']:02d} [{estado}] [{item['estudio_sugerido'].upper()}] [{score}] "
            f"{item['titulo']}"
        )
        print(f"      slug: {item['slug_sugerido']} | portada: {item.get('portada_texto') or '—'}")
        if item.get("gancho_verbal"):
            print(f"      gancho: \"{item['gancho_verbal']}\"")
        if item.get("ruta_proyecto"):
            print(f"      proyecto existente: {item['ruta_proyecto']}")


def main() -> int:
    parser = argparse.ArgumentParser(
        description=(
            "Audita contextos/auditorias de una marca (`--marca`) o un directorio `--mis-ideas`, "
            "extrae ideas recomendadas pendientes/producidas y despliega la matriz de monetización "
            "para YouTube, Instagram, Facebook y TikTok."
        )
    )
    parser.add_argument(
        "--marca",
        default=None,
        help="Slug de marca registrada en Agencia_Principal/contexts/brands/<marca>/auditorias.",
    )
    parser.add_argument(
        "--mis-ideas",
        default="studio-shared/mis-ideas",
        help="Ruta alternativa de ideas/auditorias (por defecto: studio-shared/mis-ideas si no se pasa --marca).",
    )
    parser.add_argument(
        "--listar-ideas",
        action="store_true",
        help="Lista las ideas recomendadas con estado PENDIENTE/PRODUCIDA, técnica y gancho.",
    )
    parser.add_argument("--json", action="store_true", help="Imprime el informe en formato JSON.")
    args = parser.parse_args()

    repo_root = _encontrar_raiz_repo()
    if args.marca:
        marca_slug = args.marca.strip().lower()
        directorio = repo_root / "Agencia_Principal" / "contexts" / "brands" / marca_slug / "auditorias"
    else:
        marca_slug = None
        directorio = Path(args.mis_ideas)

    try:
        reporte = inspeccionar_mis_ideas(directorio, marca_slug=marca_slug, repo_root=repo_root)
    except FileNotFoundError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    if args.json:
        print(json.dumps(reporte, ensure_ascii=False, indent=2))
        return 0

    if args.listar_ideas:
        _imprimir_tabla_ideas(reporte)
        return 0

    print("=== AUDITORIA LOCAL MULTIPLATAFORMA ===")
    if marca_slug:
        print(f"Marca: {marca_slug}")
    print(f"Directorio: {reporte['directorio']}")
    print(f"Documentos detectados: {reporte['total_documentos_ideas']}")
    base = reporte["auditoria_base"]
    print(f"Auditoría base presente: {'SI' if base.get('presente') else 'NO'}")
    if base.get("presente"):
        print(
            f"  Cuenta base: {base['cuenta_base']} | Mediana: {base['mediana_vistas_ig']} vistas | "
            f"Media: {base['media_vistas_ig']} vistas"
        )
        print(f"  Mejor outlier: {base['mejor_outlier']}")
    print(
        f"Ideas detectadas: {len(reporte['ideas_recomendadas'])} "
        f"(pendientes: {len(reporte['ideas_pendientes'])})"
    )
    print("\nCobertura obligatoria (4 plataformas):")
    for plat, data in reporte["plataformas_obligatorias"].items():
        print(f"  - {plat.upper()}: {data['monetizacion']} | Optimo: {data['duracion_optima']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
