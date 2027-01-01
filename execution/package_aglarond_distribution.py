#!/usr/bin/env python3
"""Prepare a local beta bundle with notices and a curated source archive."""

from __future__ import annotations

import argparse
import re
import shutil
import zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCE_FILES = (
    ".gitignore",
    "README.md",
    "Bases_teoricas_Almanaque_de_Aglarond.md",
    "THIRD-PARTY-NOTICES.md",
    ".github/workflows/pages.yml",
    "docs/es/10-lanzamiento.md",
    "data/geonames/README.md",
    "data/geonames/catalog-manifest.json",
    "data/geonames/cities500-20261231.zip",
    "data/geonames/admin1CodesASCII-20261231.txt",
    "data/geonames/geonames-readme-20261231.txt",
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    "webpack.app.config.js",
    "webpack.aglarond.config.js",
    "execution/markdown-public-loader.js",
    "execution/package_aglarond_distribution.py",
    "execution/generate_solar_world_catalog.py",
    "licenses/EPL-1.0.html",
)
PRIVATE_MARKERS = (
    r"[A-Z]:\\Users\\",
    r"[A-Z]:/Users/",
    r"[A-Z]:\\Documents\\",
    r"[A-Z]:/Documents/",
    r"INSTRUCCIONES_AGENTE\.md",
    r"codex-clipboard-",
)
LOCAL_ONLY_ASSETS = {
    "src/aglarond/assets/aglarond-textura.png",
    "src/aglarond/assets/sociedad-tolkiendili-blanco.png",
}
REQUIRED_SOURCE_INPUTS = {
    "package.json",
    "package-lock.json",
    "webpack.app.config.js",
    "webpack.aglarond.config.js",
    "execution/markdown-public-loader.js",
    "execution/package_aglarond_distribution.py",
    "licenses/EPL-1.0.html",
    "src/aglarond/assets/aglarond-textura-optimized.png",
    "src/aglarond/assets/sociedad-tolkiendili-blanco-optimized.png",
    "src/aglarond/assets/favicon.ico",
    "src/aglarond/assets/favicon.svg",
    "src/aglarond/assets/solar-world-cities-20261231.json.gz",
    "Bases_teoricas_Almanaque_de_Aglarond.md",
    "data/geonames/README.md",
    "data/geonames/catalog-manifest.json",
    "data/geonames/cities500-20261231.zip",
    "data/geonames/admin1CodesASCII-20261231.txt",
    "data/geonames/geonames-readme-20261231.txt",
    "execution/generate_solar_world_catalog.py",
    "src/aglarond/solarWorldCatalog.generated.ts",
}


def source_entries() -> list[Path]:
    # The public source archive deliberately omits local-only high-resolution
    # originals. Packaging must therefore also work when rebuilt from that ZIP.
    entries = [ROOT / name for name in SOURCE_FILES]
    for folder in ("src", "public/aglarond"):
        entries.extend(
            path
            for path in (ROOT / folder).rglob("*")
            if path.is_file() and path.relative_to(ROOT).as_posix() not in LOCAL_ONLY_ASSETS
        )
    missing = [path.relative_to(ROOT).as_posix() for path in entries if not path.is_file()]
    if missing:
        raise FileNotFoundError("Faltan archivos para el archivo fuente: " + ", ".join(missing))
    return sorted(set(entries), key=lambda path: path.relative_to(ROOT).as_posix())


def public_source_bytes(path: Path) -> bytes:
    """Return the public manuscript portion, excluding development notes."""
    if path.relative_to(ROOT).as_posix() != "Bases_teoricas_Almanaque_de_Aglarond.md":
        return path.read_bytes()
    source = path.read_text(encoding="utf-8")
    first_chapter = "# Guía · Comprender el tiempo de la Tierra Media"
    if first_chapter not in source:
        raise RuntimeError("No se encontró el inicio del contenido editorial público.")
    source = source[source.index(first_chapter):]
    marker = "## Verificaciones de integración (no publicar)"
    if marker in source:
        source = source.split(marker, 1)[0].rstrip() + "\n"
    return source.encode("utf-8")


def build_distribution(build_dir: Path) -> Path:
    build_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(ROOT / "THIRD-PARTY-NOTICES.md", build_dir / "THIRD-PARTY-NOTICES.md")
    shutil.copy2(ROOT / "src/aglarond/assets/favicon.ico", build_dir / "favicon.ico")
    license_dir = build_dir / "licenses"
    license_dir.mkdir(exist_ok=True)
    shutil.copy2(ROOT / "licenses/EPL-1.0.html", license_dir / "EPL-1.0.html")

    archive_path = build_dir / "aglarond-source.zip"
    entries = source_entries()
    # Stable timestamps and stored entries make the source archive byte-for-byte
    # reproducible across clean extractions and Python/zlib versions.
    with zipfile.ZipFile(archive_path, "w", compression=zipfile.ZIP_STORED) as archive:
        for path in entries:
            info = zipfile.ZipInfo(
                path.relative_to(ROOT).as_posix(),
                date_time=(1980, 1, 1, 0, 0, 0),
            )
            info.compress_type = zipfile.ZIP_STORED
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, public_source_bytes(path))

    with zipfile.ZipFile(archive_path) as archive:
        names = archive.namelist()
        if archive.testzip() is not None:
            raise RuntimeError("El ZIP fuente está dañado.")
        missing_inputs = REQUIRED_SOURCE_INPUTS - set(names)
        if missing_inputs:
            raise RuntimeError("El ZIP no contiene insumos para reproducir el build: " + ", ".join(sorted(missing_inputs)))
        excluded_assets = LOCAL_ONLY_ASSETS & set(names)
        if excluded_assets:
            raise RuntimeError("El ZIP fuente incluye PNG originales de alta resolución.")
        if any(name.startswith((".git/", "node_modules/", "build/")) for name in names):
            raise RuntimeError("El paquete fuente incluye archivos de trabajo o dependencias.")
        content = "\n".join(
            archive.read(name).decode("utf-8", errors="ignore")
            for name in names
            if name.lower().endswith((".md", ".html", ".js", ".jsx", ".ts", ".tsx", ".json", ".css", ".svg"))
        )
        for marker in PRIVATE_MARKERS:
            if re.search(marker, content, flags=re.IGNORECASE):
                raise RuntimeError(f"El paquete fuente contiene un marcador privado: {marker}")
        public_theory = archive.read("Bases_teoricas_Almanaque_de_Aglarond.md").decode("utf-8")
        internal_markers = (
            "## Nota para el equipo de desarrollo (no publicar)",
            "## Verificaciones de integración (no publicar)",
            "**Distribución:** capítulos 1–7 en Guía;",
        )
        if any(marker in public_theory for marker in internal_markers):
            raise RuntimeError("El paquete fuente incluye notas o instrucciones editoriales internas.")
    return archive_path


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("build_dir", type=Path)
    args = parser.parse_args()
    archive = build_distribution(args.build_dir.resolve())
    print(f"Avisos, licencia y fuentes preparados en {args.build_dir.resolve()}")
    print(f"Archivo fuente: {archive} ({archive.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
