# Catálogo mundial de referencias solares

El catálogo incluido en el Almanaque se generó desde la exportación diaria **GeoNames `cities500` del 31 de diciembre de 2026**. El archivo de origen está fijado en `cities500-20261231.zip`; su SHA-256 es:

```text
DB89D6CF19349F35C26AEDBBF0A26AD85368DF7555A39785A37304B43A9865AE
```

El mapa administrativo usado para poner nombre a las regiones también está fijado:

```text
admin1CodesASCII-20261231.txt
F8F097F17C62CE2D751A235BE3CAE5CA5D099C5794D8EAB3AFB0385F08F05813
```

GeoNames ofrece sus datos bajo **Creative Commons Attribution 4.0 International (CC BY 4.0)**. La atribución debe permanecer visible en `THIRD-PARTY-NOTICES.md`. Fuentes oficiales: [exportación de GeoNames](https://www.geonames.org/export), [README del conjunto de datos](https://download.geonames.org/export/dump/readme.txt) e [índice de descargas](https://download.geonames.org/export/dump/).

## Regeneración

Desde la raíz del proyecto, con Python 3:

```powershell
python execution/generate_solar_world_catalog.py --report
python execution/generate_solar_world_catalog.py --check
```

El generador verifica el hash del ZIP y produce el loader `src/aglarond/solarWorldCatalog.generated.ts`, el catálogo comprimido `src/aglarond/assets/solar-world-cities-20261231.json.gz` y `catalog-manifest.json`. Conserva el ZIP, el mapa de regiones de primer nivel y el README de la fuente junto con el generador para reproducir el catálogo. El código importa el loader de forma dinámica y descarga el archivo estático comprimido desde el mismo sitio solo cuando la persona abre la búsqueda de ciudades o solicita una sugerencia por geolocalización.

## Campos y límites

Se conservan el identificador GeoNames, el nombre local de la fuente, su forma ASCII de búsqueda cuando difiere, la región administrativa de primer nivel, el código de país, coordenadas WGS84, la zona horaria IANA y la población. La población solo ordena coincidencias del mismo rango para que una búsqueda por país muestre primero sus centros más poblados; no se presenta como dato editorial. La forma ASCII es una variante para buscar, no una traducción editorial. Las coordenadas son puntos de referencia del conjunto y no garantizan la ubicación exacta de cada localidad.

`cities500` selecciona lugares con más de 500 habitantes y algunas sedes administrativas, pero **no incluye todas las poblaciones**. GeoNames declara que sus datos se proporcionan «tal cual» y no garantiza cobertura ni precisión. Por eso la interfaz conserva la selección manual y permite guardar una referencia personalizada aproximada de forma explícita, local al navegador.

El conjunto puede cambiar en una descarga posterior. No reemplaces este snapshot sin actualizar su fecha, hash, conteos y validaciones; el nombre versionado de archivo evita que una futura actualización altere silenciosamente la reproducción de esta candidata.
