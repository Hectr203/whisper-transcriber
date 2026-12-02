"""Pruebas para descubrimiento dinámico multimarca, separación público/privado y bootstrap de grafos."""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

RAIZ_AGENCIA = Path(__file__).resolve().parents[1]
RAIZ_REPO = RAIZ_AGENCIA.parent
sys.path.insert(0, str(RAIZ_AGENCIA / "scripts"))

import agencia_mcp
import grafos
import marcas


class MultimarcaYGrafosTests(unittest.TestCase):
    def test_marcas_descubre_dinamicamente_e_ignora_plantillas(self):
        with tempfile.TemporaryDirectory() as tmp:
            ag = Path(tmp) / "Agencia_Principal"
            plantilla = ag / "contexts" / "brands" / "_plantilla_marca"
            plantilla.mkdir(parents=True)
            (plantilla / "voz_y_tono.md").write_text("# <Nombre de la Marca> (`<slug-marca>`)\n", encoding="utf-8")
            (plantilla / "identidad_visual.md").write_text("# ID <slug-marca>\n", encoding="utf-8")
            (plantilla / "ejemplos_dorados.md").write_text("# Ejemplos <Nombre de la Marca>\n", encoding="utf-8")
            (plantilla / "registro_fuentes_y_estado.md").write_text("# Registro `<slug-marca>` `propio` | `cliente`\n", encoding="utf-8")

            self.assertEqual(marcas.listar_marcas(ag, Path(tmp)), [])

            creada = marcas.crear_marca("marca-demo", nombre="Marca Demo", tipo="cliente", raiz_agencia=ag)
            self.assertTrue((creada / "voz_y_tono.md").is_file())
            self.assertTrue((creada / "registro_fuentes_y_estado.md").is_file())
            self.assertIn("`cliente`", (creada / "registro_fuentes_y_estado.md").read_text(encoding="utf-8"))

            encontradas = marcas.listar_marcas(ag, Path(tmp))
            self.assertEqual([m["slug"] for m in encontradas], ["marca-demo"])
            self.assertTrue(encontradas[0]["tiene_registro_fuentes"])

    def test_marcas_rechaza_slug_invalido_o_plantilla(self):
        with tempfile.TemporaryDirectory() as tmp:
            ag = Path(tmp) / "Agencia_Principal"
            for malo in ("_plantilla_marca", "../escape", "Mayusculas", ""):
                with self.assertRaises(ValueError):
                    marcas.crear_marca(malo, raiz_agencia=ag)

    def test_gitignore_separa_publico_de_privado_y_grafos(self):
        ignorados = [
            ".codegraph/codegraph.db",
            "graphify-out/graph.json",
            "Agencia_Principal/contexts/brands/marca-privada-x/voz_y_tono.md",
            "video-studio-2d/shared-art/privado/estilo.tsx",
            "video-studio-3d/shared-art-3d/privado/estilo3d.tsx",
            "video-studio-hybrid/shared-art-hybrid/privado/estilo-hibrido.tsx",
            "studio-shared/estilos-privados/mi-estilo.md",
        ]
        for ruta in ignorados:
            res = subprocess.run(
                ["git", "check-ignore", "-q", ruta],
                cwd=str(RAIZ_REPO),
                capture_output=True,
                text=True,
            )
            self.assertEqual(res.returncode, 0, f"Debió ignorarse en Git: {ruta}")

        publicos = [
            "Agencia_Principal/contexts/brands/README.md",
            "Agencia_Principal/contexts/brands/_plantilla_marca/voz_y_tono.md",
            "video-studio-hybrid/shared-art-hybrid/README.md",
        ]
        for ruta in publicos:
            res = subprocess.run(
                ["git", "check-ignore", "-q", ruta],
                cwd=str(RAIZ_REPO),
                capture_output=True,
                text=True,
            )
            self.assertNotEqual(res.returncode, 0, f"NO debió ignorarse en Git: {ruta}")

    def test_grafos_estado_no_modifica_directorio_vacio(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            est = grafos.estado_grafos(repo)
            self.assertFalse(est["codegraph"]["inicializado"])
            self.assertFalse(est["graphify"]["inicializado"])
            self.assertFalse((repo / ".codegraph").exists())
            self.assertFalse((repo / "graphify-out").exists())

    def test_mcp_expone_herramientas_marcas_y_grafos(self):
        nombres = {tool["name"] for tool in agencia_mcp.TOOLS_DEFINITIONS}
        self.assertIn("agencia_marcas", nombres)
        self.assertIn("agencia_grafos", nombres)

    def test_mcp_agencia_marcas_listar_crear_y_error_sin_slug(self):
        with tempfile.TemporaryDirectory() as tmp:
            ag = Path(tmp) / "Agencia_Principal"
            plantilla = ag / "contexts" / "brands" / "_plantilla_marca"
            plantilla.mkdir(parents=True)
            (plantilla / "voz_y_tono.md").write_text("# <Nombre de la Marca> (`<slug-marca>`)\n", encoding="utf-8")
            (plantilla / "registro_fuentes_y_estado.md").write_text(
                "# Registro `<slug-marca>` `propio` | `cliente`\n", encoding="utf-8"
            )

            with patch.object(agencia_mcp, "RAIZ", ag):
                salida_vacia, err_vacia = agencia_mcp.ejecutar_herramienta("agencia_marcas", {"accion": "listar"})
                self.assertFalse(err_vacia)
                self.assertEqual(json.loads(salida_vacia), {"marcas": []})

                salida_err, is_err = agencia_mcp.ejecutar_herramienta("agencia_marcas", {"accion": "crear"})
                self.assertTrue(is_err)
                self.assertIn("slug es obligatorio", salida_err)

                salida_crear, err_crear = agencia_mcp.ejecutar_herramienta(
                    "agencia_marcas",
                    {"accion": "crear", "slug": "marca-mcp", "nombre": "Marca MCP", "tipo": "cliente"},
                )
                self.assertFalse(err_crear)
                datos_crear = json.loads(salida_crear)
                self.assertEqual(datos_crear["creada"], "marca-mcp")
                self.assertTrue(Path(datos_crear["ruta"]).is_dir())

                salida_lista, err_lista = agencia_mcp.ejecutar_herramienta("agencia_marcas", {})
                self.assertFalse(err_lista)
                datos_lista = json.loads(salida_lista)
                self.assertEqual([m["slug"] for m in datos_lista["marcas"]], ["marca-mcp"])

    def test_mcp_agencia_grafos_estado_no_modifica_disco(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            ag = repo / "Agencia_Principal"
            ag.mkdir(parents=True)

            with patch.object(agencia_mcp, "RAIZ", ag):
                salida, is_err = agencia_mcp.ejecutar_herramienta("agencia_grafos", {"modo": "estado"})
                self.assertFalse(is_err)
                datos = json.loads(salida)
                self.assertEqual(datos["raiz_repo"], str(repo))
                self.assertFalse(datos["codegraph"]["inicializado"])
                self.assertFalse(datos["graphify"]["inicializado"])
                self.assertFalse((repo / ".codegraph").exists())
                self.assertFalse((repo / "graphify-out").exists())

    def test_registrar_fuente_marca_sanitiza_genera_ids_y_evita_duplicados(self):
        with tempfile.TemporaryDirectory() as tmp:
            ag = Path(tmp) / "Agencia_Principal"
            plantilla = ag / "contexts" / "brands" / "_plantilla_marca"
            plantilla.mkdir(parents=True)
            shutil.copy2(
                RAIZ_AGENCIA / "contexts" / "brands" / "_plantilla_marca" / "registro_fuentes_y_estado.md",
                plantilla / "registro_fuentes_y_estado.md",
            )
            shutil.copy2(
                RAIZ_AGENCIA / "contexts" / "brands" / "_plantilla_marca" / "voz_y_tono.md",
                plantilla / "voz_y_tono.md",
            )

            # Primera llamada con estado pendiente: no actualiza Última auditoría aún
            reg = marcas.registrar_fuente_marca(
                slug="canal-test",
                plataforma="YouTube | Shorts",
                origen="https://youtube.com/@canal-test\n/videos",
                hallazgos="Retención 72%\nCTR | 8.4%",
                estado="pendiente",
                pendientes="Revisar miniaturas A/B",
                tipo="propio",
                raiz_agencia=ag,
            )
            texto1 = reg.read_text(encoding="utf-8")
            self.assertNotIn("*(sin fuentes registradas aún)*", texto1)
            self.assertRegex(texto1, r"`SRC-\d{8}-001` \(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\)")
            self.assertIn("YouTube \\| Shorts", texto1)
            self.assertIn("Retención 72% CTR \\| 8.4%", texto1)
            self.assertIn("- **Última auditoría:** Pendiente", texto1)
            self.assertEqual(texto1.count("- [ ] Revisar miniaturas A/B"), 1)

            # Segunda llamada en el mismo día con estado auditada y pendiente repetido
            reg = marcas.registrar_fuente_marca(
                slug="canal-test",
                plataforma="Instagram",
                origen="https://instagram.com/canal_test",
                hallazgos="Reels con 15% guardados",
                estado="auditada",
                pendientes="Revisar miniaturas A/B",
                raiz_agencia=ag,
            )
            texto2 = reg.read_text(encoding="utf-8")
            self.assertRegex(texto2, r"`SRC-\d{8}-002`")
            self.assertNotIn("- **Última auditoría:** Pendiente", texto2)
            self.assertRegex(texto2, r"- \*\*Última auditoría:\*\* \d{4}-\d{2}-\d{2}")
            self.assertEqual(texto2.count("- [ ] Revisar miniaturas A/B"), 1)

    def test_generar_bundle_notebooklm_aislado_y_errores(self):
        with tempfile.TemporaryDirectory() as tmp:
            ag = Path(tmp) / "Agencia_Principal"
            plantilla = ag / "contexts" / "brands" / "_plantilla_marca"
            plantilla.mkdir(parents=True)
            for nombre in ("voz_y_tono.md", "identidad_visual.md", "ejemplos_dorados.md", "registro_fuentes_y_estado.md"):
                shutil.copy2(RAIZ_AGENCIA / "contexts" / "brands" / "_plantilla_marca" / nombre, plantilla / nombre)

            with self.assertRaises(ValueError):
                marcas.generar_bundle_notebooklm("_plantilla_marca", raiz_agencia=ag)
            with self.assertRaises(FileNotFoundError):
                marcas.generar_bundle_notebooklm("no-existe", raiz_agencia=ag)

            marca_a = marcas.crear_marca("marca-a", nombre="Marca A", tipo="cliente", raiz_agencia=ag)
            marca_b = marcas.crear_marca("marca-b", nombre="Marca B", tipo="propio", raiz_agencia=ag)
            (marca_a / "fuentes-video1.md").write_text("# Fuentes A\nDato exclusivo de Marca A.\n", encoding="utf-8")
            (marca_a / "auditorias" / "2026-11-auditoria.md").write_text("# Auditoría A\nHallazgo A.\n", encoding="utf-8")
            (marca_b / "fuentes-secreto.md").write_text("# Fuentes B\nSECRETO_EXCLUSIVO_MARCA_B\n", encoding="utf-8")

            bundle = marcas.generar_bundle_notebooklm("marca-a", raiz_agencia=ag)
            self.assertEqual(bundle, marca_a / "notebooklm_sync_bundle.md")
            contenido = bundle.read_text(encoding="utf-8")
            self.assertIn("`marca-a`", contenido)
            self.assertIn("`cliente`", contenido)
            self.assertIn("Dato exclusivo de Marca A.", contenido)
            self.assertIn("Hallazgo A.", contenido)
            self.assertNotIn("SECRETO_EXCLUSIVO_MARCA_B", contenido)

            # Regenerar no debe duplicar ni auto-incluir el bundle anterior
            bundle2 = marcas.generar_bundle_notebooklm("marca-a", raiz_agencia=ag)
            self.assertNotIn("## Documento: `notebooklm_sync_bundle.md`", bundle2.read_text(encoding="utf-8"))

    def test_mcp_agencia_marcas_registrar_fuente_y_bundle_notebooklm(self):
        schema_marcas = next(t for t in agencia_mcp.TOOLS_DEFINITIONS if t["name"] == "agencia_marcas")["inputSchema"]
        self.assertEqual(
            schema_marcas["properties"]["accion"]["enum"],
            ["listar", "crear", "registrar_fuente", "bundle_notebooklm"],
        )
        for prop in ("plataforma", "origen", "hallazgos", "estado", "pendientes"):
            self.assertIn(prop, schema_marcas["properties"])

        with tempfile.TemporaryDirectory() as tmp:
            ag = Path(tmp) / "Agencia_Principal"
            plantilla = ag / "contexts" / "brands" / "_plantilla_marca"
            plantilla.mkdir(parents=True)
            for nombre in ("voz_y_tono.md", "identidad_visual.md", "ejemplos_dorados.md", "registro_fuentes_y_estado.md"):
                shutil.copy2(RAIZ_AGENCIA / "contexts" / "brands" / "_plantilla_marca" / nombre, plantilla / nombre)

            with patch.object(agencia_mcp, "RAIZ", ag):
                err_reg, is_err_reg = agencia_mcp.ejecutar_herramienta(
                    "agencia_marcas",
                    {"accion": "registrar_fuente", "slug": "marca-mcp"},
                )
                self.assertTrue(is_err_reg)
                self.assertIn("obligatorios", err_reg)

                out_reg, err_flag = agencia_mcp.ejecutar_herramienta(
                    "agencia_marcas",
                    {
                        "accion": "registrar_fuente",
                        "slug": "marca-mcp",
                        "plataforma": "TikTok",
                        "origen": "https://tiktok.com/@marca_mcp",
                        "hallazgos": "Tasa finalización 44%",
                        "estado": "auditada",
                        "pendientes": "Replicar formato de gancho 2s",
                        "tipo": "cliente",
                    },
                )
                self.assertFalse(err_flag)
                res_reg = json.loads(out_reg)
                self.assertEqual(res_reg["registrada"], "marca-mcp")
                self.assertTrue(Path(res_reg["ruta"]).is_file())

                out_bundle, err_bundle = agencia_mcp.ejecutar_herramienta(
                    "agencia_marcas",
                    {"accion": "bundle_notebooklm", "slug": "marca-mcp"},
                )
                self.assertFalse(err_bundle)
                res_bundle = json.loads(out_bundle)
                self.assertEqual(res_bundle["bundle"], "marca-mcp")
                bundle_txt = Path(res_bundle["ruta"]).read_text(encoding="utf-8")
                self.assertIn("Tasa finalización 44%", bundle_txt)
                self.assertIn("`cliente`", bundle_txt)

    def test_marcas_cuenta_proyectos_2d_3d_e_hibrido(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            ag = repo / "Agencia_Principal"
            marcas.crear_marca("empresa-x", nombre="Empresa X", tipo="cliente", raiz_agencia=ag)
            (repo / "video-studio-2d" / "projects" / "empresa-x" / "2026-12-01" / "spot-2d").mkdir(parents=True)
            (repo / "video-studio-3d" / "projects" / "empresa-x" / "2026-12-01" / "producto-3d").mkdir(parents=True)
            (repo / "video-studio-hybrid" / "projects" / "empresa-x" / "2026-12-01" / "campana-hibrida").mkdir(parents=True)

            encontradas = marcas.listar_marcas(ag, repo)
            self.assertEqual(len(encontradas), 1)
            self.assertEqual(encontradas[0]["slug"], "empresa-x")
            self.assertEqual(encontradas[0]["proyectos_2d"], 1)
            self.assertEqual(encontradas[0]["proyectos_3d"], 1)
            self.assertEqual(encontradas[0]["proyectos_hybrid"], 1)

    def test_cli_marcas_y_agencia_help_subcomandos(self):
        comandos = [
            [sys.executable, str(RAIZ_AGENCIA / "scripts" / "marcas.py"), "registrar-fuente", "--help"],
            [sys.executable, str(RAIZ_AGENCIA / "scripts" / "marcas.py"), "bundle-notebooklm", "--help"],
            [sys.executable, str(RAIZ_AGENCIA / "scripts" / "agencia.py"), "marcas", "registrar-fuente", "--help"],
            [sys.executable, str(RAIZ_AGENCIA / "scripts" / "agencia.py"), "marcas", "bundle-notebooklm", "--help"],
        ]
        for cmd in comandos:
            res = subprocess.run(cmd, capture_output=True, text=True, timeout=5)
            self.assertEqual(res.returncode, 0, f"Falló --help para {cmd}: {res.stderr}")


if __name__ == "__main__":
    unittest.main()
