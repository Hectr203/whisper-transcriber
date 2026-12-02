#!/usr/bin/env python3
"""Bootstrap único y sincronización incremental de CodeGraph y Graphify (ignorados en Git)."""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

RAIZ_AGENCIA = Path(__file__).resolve().parents[1]
RAIZ_REPO = RAIZ_AGENCIA.parent


def _path_con_bins_usuario() -> str:
    """Incluye rutas globales comunes de npm y uv/pipx sin modificar el sistema."""
    home = Path.home()
    extras = [
        str(home / ".npm-global" / "bin"),
        str(home / ".local" / "bin"),
    ]
    actual = os.environ.get("PATH", "")
    partes = [p for p in extras if p not in actual.split(os.pathsep)]
    return os.pathsep.join(partes + ([actual] if actual else []))


def _resolver_binario(nombre: str) -> str | None:
    return shutil.which(nombre, path=_path_con_bins_usuario())


def _ejecutar(cmd: list[str], cwd: Path, timeout: int = 180) -> tuple[int, str, str]:
    env = os.environ.copy()
    env["PATH"] = _path_con_bins_usuario()
    res = subprocess.run(cmd, cwd=str(cwd), env=env, capture_output=True, text=True, timeout=timeout)
    return res.returncode, res.stdout.strip(), res.stderr.strip()


def estado_grafos(raiz_repo: Path = RAIZ_REPO) -> dict:
    """Devuelve el estado actual de instalación e inicialización de CodeGraph y Graphify."""
    codegraph_bin = _resolver_binario("codegraph")
    graphify_bin = _resolver_binario("graphify")
    codegraph_db = raiz_repo / ".codegraph" / "codegraph.db"
    graphify_json = raiz_repo / "graphify-out" / "graph.json"
    return {
        "raiz_repo": str(raiz_repo),
        "codegraph": {
            "instalado": bool(codegraph_bin),
            "binario": codegraph_bin,
            "inicializado": codegraph_db.is_file(),
            "ruta_indice": str(codegraph_db),
        },
        "graphify": {
            "instalado": bool(graphify_bin),
            "binario": graphify_bin,
            "inicializado": graphify_json.is_file(),
            "ruta_indice": str(graphify_json),
        },
    }


def _instalar_codegraph(raiz_repo: Path) -> tuple[bool, str]:
    npm_bin = _resolver_binario("npm")
    if not npm_bin:
        return False, "npm no está disponible para instalar @colbymchenry/codegraph."
    rc, out, err = _ejecutar([npm_bin, "install", "-g", "@colbymchenry/codegraph"], cwd=raiz_repo, timeout=240)
    if rc != 0:
        return False, f"Error instalando CodeGraph: {err or out}"
    return True, "CodeGraph instalado vía npm."


def _instalar_graphify(raiz_repo: Path) -> tuple[bool, str]:
    uv_bin = _resolver_binario("uv")
    if uv_bin:
        rc, out, err = _ejecutar([uv_bin, "tool", "install", "graphifyy"], cwd=raiz_repo, timeout=240)
        if rc == 0:
            return True, "Graphify instalado vía uv tool."
    rc, out, err = _ejecutar([sys.executable, "-m", "pip", "install", "--user", "graphifyy"], cwd=raiz_repo, timeout=240)
    if rc == 0:
        return True, "Graphify instalado vía pip --user."
    return False, f"Error instalando Graphify: {err or out}"


def _inicializar_graphify_ast(graphify_bin: str, raiz_repo: Path) -> tuple[bool, str]:
    """Inicializa Graphify por primera vez usando extracción AST local determinista (sin API keys)."""
    python_shebang = sys.executable
    try:
        primera_linea = Path(graphify_bin).read_text(encoding="utf-8", errors="ignore").splitlines()[0]
        if primera_linea.startswith("#!"):
            candidato = primera_linea[2:].strip()
            if candidato and Path(candidato).exists():
                python_shebang = candidato
    except OSError:
        pass

    script_ast = (
        "import json; from pathlib import Path; "
        "from graphify.detect import detect; "
        "from graphify.extract import collect_files, extract; "
        "from graphify.build import build_from_json; "
        "from graphify.cluster import cluster, score_all; "
        "from graphify.analyze import god_nodes, surprising_connections, suggest_questions; "
        "from graphify.report import generate; "
        "from graphify.export import to_json; "
        "root = Path('.'); out = root / 'graphify-out'; out.mkdir(parents=True, exist_ok=True); "
        "det = detect(root); "
        "code_files = []; "
        "[code_files.extend(collect_files(Path(f)) if Path(f).is_dir() else [Path(f)]) for f in det.get('files', {}).get('code', [])]; "
        "ext = extract(code_files, cache_root=root) if code_files else {'nodes':[],'edges':[],'hyperedges':[],'input_tokens':0,'output_tokens':0}; "
        "ext.setdefault('hyperedges', []); "
        "G = build_from_json(ext, root='.'); "
        "comm = cluster(G); coh = score_all(G, comm); "
        "labels = {cid: f'Community {cid}' for cid in comm}; "
        "gods = god_nodes(G); surp = surprising_connections(G, comm); "
        "q = suggest_questions(G, comm, labels); "
        "to_json(G, comm, str(out / 'graph.json'), community_labels=labels); "
        "(out / 'GRAPH_REPORT.md').write_text(generate(G, comm, coh, labels, gods, surp, det, {'input':0,'output':0}, '.', suggested_questions=q), encoding='utf-8'); "
        "(out / '.graphify_python').write_text(str(Path(__import__('sys').executable)), encoding='utf-8'); "
        "print(f'Graphify inicializado: {G.number_of_nodes()} nodos, {G.number_of_edges()} aristas')"
    )
    rc, out, err = _ejecutar([python_shebang, "-c", script_ast], cwd=raiz_repo, timeout=300)
    if rc != 0:
        return False, f"Error inicializando Graphify: {err or out}"
    return True, out or "Graphify inicializado (AST local)."


def sincronizar_o_inicializar(
    raiz_repo: Path = RAIZ_REPO,
    instalar: bool = False,
    solo_sync: bool = False,
) -> dict:
    """Inicializa una única vez si no existen los grafos; en ejecuciones posteriores solo sincroniza."""
    est = estado_grafos(raiz_repo)
    acciones: list[dict] = []

    # 1. CodeGraph
    cg_bin = est["codegraph"]["binario"]
    if not cg_bin and instalar and not solo_sync:
        ok, msg = _instalar_codegraph(raiz_repo)
        acciones.append({"herramienta": "codegraph", "fase": "instalar", "ok": ok, "detalle": msg})
        cg_bin = _resolver_binario("codegraph")

    if cg_bin:
        if not est["codegraph"]["inicializado"]:
            if solo_sync:
                acciones.append({"herramienta": "codegraph", "fase": "sync", "ok": False, "detalle": "No inicializado aún; ejecuta sin --solo-sync."})
            else:
                rc, out, err = _ejecutar([cg_bin, "init", "--cwd", str(raiz_repo)], cwd=raiz_repo, timeout=300)
                acciones.append({"herramienta": "codegraph", "fase": "init_unico", "ok": rc == 0, "detalle": (out or err)[:400]})
        else:
            rc, out, err = _ejecutar([cg_bin, "sync"], cwd=raiz_repo, timeout=180)
            acciones.append({"herramienta": "codegraph", "fase": "sync_incremental", "ok": rc == 0, "detalle": (out or err)[:400]})
    else:
        acciones.append({"herramienta": "codegraph", "fase": "verificar", "ok": False, "detalle": "No instalado. Usa --instalar o npm install -g @colbymchenry/codegraph."})

    # 2. Graphify
    gf_bin = est["graphify"]["binario"]
    if not gf_bin and instalar and not solo_sync:
        ok, msg = _instalar_graphify(raiz_repo)
        acciones.append({"herramienta": "graphify", "fase": "instalar", "ok": ok, "detalle": msg})
        gf_bin = _resolver_binario("graphify")

    if gf_bin:
        if not est["graphify"]["inicializado"]:
            if solo_sync:
                acciones.append({"herramienta": "graphify", "fase": "sync", "ok": False, "detalle": "No inicializado aún; ejecuta sin --solo-sync."})
            else:
                ok, msg = _inicializar_graphify_ast(gf_bin, raiz_repo)
                acciones.append({"herramienta": "graphify", "fase": "init_unico", "ok": ok, "detalle": msg[:400]})
        else:
            rc, out, err = _ejecutar([gf_bin, "update", str(raiz_repo)], cwd=raiz_repo, timeout=240)
            acciones.append({"herramienta": "graphify", "fase": "update_incremental", "ok": rc == 0, "detalle": (out or err)[:400]})
    else:
        acciones.append({"herramienta": "graphify", "fase": "verificar", "ok": False, "detalle": "No instalado. Usa --instalar o uv tool install graphifyy."})

    return {"estado": estado_grafos(raiz_repo), "acciones": acciones}


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Bootstrap único e incremento seguro de CodeGraph y Graphify (ignorados en Git)."
    )
    parser.add_argument("--estado", action="store_true", help="Muestra el estado actual sin instalar ni modificar índices.")
    parser.add_argument("--instalar", action="store_true", help="Instala CodeGraph/Graphify si faltan en esta máquina.")
    parser.add_argument("--sincronizar", action="store_true", help="Ejecuta solo actualización incremental sobre grafos ya existentes.")
    parser.add_argument("--json", action="store_true", help="Emite salida estructurada en JSON.")
    args = parser.parse_args()

    if args.estado:
        est = estado_grafos()
        if args.json:
            print(json.dumps(est, ensure_ascii=False, indent=2))
            return 0
        print("=== ESTADO DE GRAFOS LOCALES (IGNORADOS EN GIT) ===")
        for nombre in ("codegraph", "graphify"):
            info = est[nombre]
            print(
                f"  - {nombre}: instalado={'✓' if info['instalado'] else '✗'} | "
                f"inicializado={'✓' if info['inicializado'] else '○'} | {info['ruta_indice']}"
            )
        return 0

    res = sincronizar_o_inicializar(instalar=args.instalar, solo_sync=args.sincronizar)
    if args.json:
        print(json.dumps(res, ensure_ascii=False, indent=2))
    else:
        print("=== SINCRONIZACIÓN DE GRAFOS LOCALES ===")
        for act in res["acciones"]:
            marca = "✓" if act["ok"] else "⚠"
            print(f"  [{marca}] {act['herramienta']} ({act['fase']}): {act['detalle']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
