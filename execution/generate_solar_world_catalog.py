#!/usr/bin/env python3
"""Generate the lazy-loaded GeoNames solar-place module from a pinned snapshot."""

from __future__ import annotations

import argparse
import gzip
import hashlib
import io
import json
import math
import sys
import unicodedata
import zipfile
from collections import Counter
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/geonames/cities500-20261231.zip"
ADMIN1 = ROOT / "data/geonames/admin1CodesASCII-20261231.txt"
OUTPUT = ROOT / "src/aglarond/solarWorldCatalog.generated.ts"
CATALOG_OUTPUT = ROOT / "src/aglarond/assets/solar-world-cities-20261231.json.gz"
EXPECTED_SOURCE_SHA256 = "DB89D6CF19349F35C26AEDBBF0A26AD85368DF7555A39785A37304B43A9865AE"
EXPECTED_ADMIN1_SHA256 = "F8F097F17C62CE2D751A235BE3CAE5CA5D099C5794D8EAB3AFB0385F08F05813"
SOURCE_DATE = "2026-12-31"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest().upper()


def normalize(value: str) -> str:
    return "".join(
        character for character in unicodedata.normalize("NFD", value.casefold())
        if unicodedata.category(character) != "Mn"
    )


def admin1_names() -> dict[str, str]:
    if sha256(ADMIN1) != EXPECTED_ADMIN1_SHA256:
        raise RuntimeError("El mapa admin1CodesASCII no coincide con su hash fijado.")
    names: dict[str, str] = {}
    with ADMIN1.open(encoding="utf-8") as stream:
        for line in stream:
            fields = line.rstrip("\n").split("\t")
            if len(fields) >= 2 and fields[0] and fields[1]:
                names[fields[0]] = fields[1]
    return names


def records() -> tuple[list[list[object]], Counter[str], Counter[str], Counter[str], dict[str, list[str]]]:
    regions = admin1_names()
    rows: list[list[object]] = []
    countries: Counter[str] = Counter()
    zones: Counter[str] = Counter()
    invalid: Counter[str] = Counter()
    targets = {
        "Xalapa, Mexico": ("xalapa", "MX"),
        "Teruel, Spain": ("teruel", "ES"),
        "Cáceres, Spain": ("caceres", "ES"),
        "Santiago de Compostela, Spain": ("santiago de compostela", "ES"),
        "Ushuaia, Argentina": ("ushuaia", "AR"),
        "Buenos Aires, Argentina": ("buenos aires", "AR"),
        "Toronto, Canada": ("toronto", "CA"),
        "Denver, Colorado, USA": ("denver", "US"),
    }
    found_targets: dict[str, list[str]] = {}
    source_hash = sha256(SOURCE)
    if source_hash != EXPECTED_SOURCE_SHA256:
        raise RuntimeError(f"El snapshot no coincide: esperaba {EXPECTED_SOURCE_SHA256}, obtuve {source_hash}.")

    with zipfile.ZipFile(SOURCE) as archive:
        member = "cities500.txt"
        with archive.open(member) as raw:
            for line_number, raw_line in enumerate(raw, start=1):
                try:
                    fields = raw_line.decode("utf-8").rstrip("\r\n").split("\t")
                    if len(fields) < 19:
                        invalid["columnas"] += 1
                        continue
                    geoname_id = fields[0]
                    name, ascii_name = fields[1], fields[2]
                    latitude, longitude = float(fields[4]), float(fields[5])
                    country, admin1_code, time_zone = fields[8], fields[10], fields[17]
                    try:
                        population = max(0, int(fields[14] or 0))
                    except ValueError:
                        population = 0
                    if not geoname_id.isdecimal() or not name or not ascii_name:
                        invalid["identidad"] += 1
                        continue
                    if not (math.isfinite(latitude) and math.isfinite(longitude)
                            and -90 <= latitude <= 90 and -180 <= longitude <= 180):
                        invalid["coordenadas"] += 1
                        continue
                    if len(country) != 2 or not time_zone:
                        invalid["pais_o_zona_vacia"] += 1
                        continue

                    region = regions.get(f"{country}.{admin1_code}", "")
                    rows.append([
                        f"geonames:{geoname_id}", name, "" if ascii_name == name else ascii_name,
                        region, country, latitude, longitude, time_zone, population,
                    ])
                    countries[country] += 1
                    zones[time_zone] += 1
                    normalized_name = normalize(name)
                    normalized_ascii = normalize(ascii_name)
                    for label, (target_name, target_country) in targets.items():
                        matches = normalized_name == target_name or normalized_ascii == target_name
                        if target_name == "xalapa":
                            matches = "xalapa" in normalized_name or "xalapa" in normalized_ascii
                        if (matches and country == target_country
                                and (target_name != "denver" or admin1_code == "CO")):
                            found_targets[label] = [name, regions.get(f"{country}.{admin1_code}", admin1_code), country, time_zone]
                except (UnicodeDecodeError, ValueError, IndexError):
                    invalid["lectura"] += 1
    missing = [label for label in targets if label not in found_targets]
    if missing:
        raise RuntimeError("Faltan localidades de referencia en el snapshot: " + ", ".join(missing))
    return rows, countries, zones, invalid, found_targets


def render() -> tuple[str, bytes, dict[str, object]]:
    rows, countries, zones, invalid, found_targets = records()
    payload = json.dumps(rows, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    compressed_stream = io.BytesIO()
    with gzip.GzipFile(fileobj=compressed_stream, mode="wb", compresslevel=9, mtime=0, filename="") as stream:
        stream.write(payload)
    compressed_payload = compressed_stream.getvalue()
    source_hash = sha256(SOURCE)
    content = f'''/**
 * Generated by execution/generate_solar_world_catalog.py from GeoNames cities500.
 * Snapshot date: {SOURCE_DATE}; source SHA-256: {source_hash}.
 * GeoNames data is available under CC BY 4.0; see data/geonames/README.md.
 * Loaded only through the dynamic import initiated by the city picker/geolocation action.
 */
import type {{ WorldSolarCity }} from "./solarLocations";
import compressedCatalogUrl from "./assets/solar-world-cities-20261231.json.gz";

type WorldSolarCityTuple = [string, string, string, string, string, number, number, string, number];

let cachedWorldSolarCities: readonly WorldSolarCity[] | undefined;
let loadingWorldSolarCities: Promise<readonly WorldSolarCity[]> | undefined;

export async function loadWorldSolarCities(): Promise<readonly WorldSolarCity[]> {{
    if (cachedWorldSolarCities) return cachedWorldSolarCities;
    if (loadingWorldSolarCities) return loadingWorldSolarCities;
    loadingWorldSolarCities = (async () => {{
        if (typeof fetch !== "function" || typeof DecompressionStream === "undefined") {{
            throw new Error("Este navegador no puede cargar el catálogo comprimido de localidades.");
        }}
        const response = await fetch(compressedCatalogUrl);
        if (!response.ok) throw new Error(`No se pudo cargar el catálogo: ${{response.status}}`);
        const stream = new Blob([await response.arrayBuffer()]).stream().pipeThrough(new DecompressionStream("gzip"));
        const serialized = await new Response(stream).text();
        cachedWorldSolarCities = (JSON.parse(serialized) as WorldSolarCityTuple[]).map(
            ([id, name, asciiName, admin1, countryCode, latitude, longitude, timeZone, population]) =>
                ({{ id, name, asciiName, admin1, countryCode, latitude, longitude, timeZone, population }})
        );
        return cachedWorldSolarCities;
    }})();
    try {{
        return await loadingWorldSolarCities;
    }} catch (error) {{
        loadingWorldSolarCities = undefined;
        throw error;
    }}
}}
'''
    manifest: dict[str, object] = {
        "source": "GeoNames cities500",
        "sourceUrl": "https://download.geonames.org/export/dump/cities500.zip",
        "sourceDate": SOURCE_DATE,
        "sourceSha256": source_hash,
        "admin1Source": "GeoNames admin1CodesASCII.txt",
        "admin1SourceSha256": EXPECTED_ADMIN1_SHA256,
        "attribution": "GeoNames (https://www.geonames.org/), CC BY 4.0",
        "records": len(rows),
        "countries": len(countries),
        "countriesByRecordCount": dict(sorted(countries.items())),
        "uniqueTimeZones": len(zones),
        "rejected": dict(invalid),
        "referenceCoverage": found_targets,
        "generator": "execution/generate_solar_world_catalog.py",
        "output": "src/aglarond/solarWorldCatalog.generated.ts",
        "compressedOutput": "src/aglarond/assets/solar-world-cities-20261231.json.gz",
        "compressedBytes": len(compressed_payload),
        "fields": ["geonameId", "name", "asciiNameOrEmpty", "admin1Name", "countryCode", "latitude", "longitude", "IANA timeZone", "populationForSearchRanking"],
        "limitations": [
            "cities500 incluye lugares con población mayor que 500 o ciertas sedes administrativas; no garantiza todas las localidades.",
            "El nombre ASCII es una variante de búsqueda, no una traducción oficial.",
            "Las etiquetas y coordenadas de GeoNames se ofrecen tal como están; no se garantiza su precisión.",
            "La carga ocurre solo cuando se abre la búsqueda de ciudades o se solicita Detectar mi ciudad.",
        ],
    }
    return content, compressed_payload, manifest


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="Compara la salida actual sin sobrescribirla.")
    parser.add_argument("--report", action="store_true", help="Imprime conteos y casos de cobertura de referencia.")
    args = parser.parse_args()

    content, compressed_payload, manifest = render()
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text(encoding="utf-8") != content:
            print("El catálogo generado no coincide con el snapshot o el generador.", file=sys.stderr)
            return 1
        if not CATALOG_OUTPUT.exists() or CATALOG_OUTPUT.read_bytes() != compressed_payload:
            print("El catálogo comprimido no coincide con el snapshot o el generador.", file=sys.stderr)
            return 1
    else:
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT.write_text(content, encoding="utf-8", newline="\n")
        CATALOG_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        CATALOG_OUTPUT.write_bytes(compressed_payload)
    manifest_path = ROOT / "data/geonames/catalog-manifest.json"
    manifest_content = json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        if not manifest_path.exists() or manifest_path.read_text(encoding="utf-8") != manifest_content:
            print("El manifiesto no coincide con el snapshot o el generador.", file=sys.stderr)
            return 1
    else:
        manifest_path.write_text(manifest_content, encoding="utf-8", newline="\n")

    if args.report:
        print(f"Registros: {manifest['records']}; países/códigos: {manifest['countries']}; zonas IANA: {manifest['uniqueTimeZones']}")
        print(f"Loader: {OUTPUT.stat().st_size:,} bytes; catálogo gzip: {CATALOG_OUTPUT.stat().st_size:,} bytes; GeoNames SHA-256: {manifest['sourceSha256']}")
        print("Cobertura por nombre + país (admin1 y zona IANA):")
        for label, detail in manifest["referenceCoverage"].items():
            print(f"  {label}: {detail[0]} · {detail[1]} · {detail[2]} · {detail[3]}")
        print(f"Registros descartados: {manifest['rejected'] or 'ninguno'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
