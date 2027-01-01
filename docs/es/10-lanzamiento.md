# Instalación, compilación y restauración

La denominación de esta publicación es **Almanaque de Aglarond · v1.1 beta «Arien»**. Este documento reúne los pasos para reproducirla. Esta beta se publica para revisión y conserva `noindex,nofollow` en sus dos documentos HTML. Esos metadatos piden a los buscadores no indexar el sitio, pero no restringen su acceso. El workflow solo se activa manualmente y tiene `publish: false` como valor predeterminado.

## Requisitos

- Node.js 22 y npm.
- Python 3.12 o posterior.

## Instalar y validar

Desde la raíz del repositorio:

    npm ci
    npm exec -- tsc --noEmit
    npm test -- --runInBand
    npm run build:aglarond

Webpack genera el sitio en build/aglarond/. El paquete incluye el Almanaque y el Taller, recursos con rutas relativas, favicons, los avisos de terceros, el texto EPL-1.0 y un ZIP fuente reproducible. Para servirlo:

Antes de Webpack, el script del comando regenera el loader y `src/aglarond/assets/solar-world-cities-20261231.json.gz` a partir del snapshot fijado de GeoNames que acompaña al ZIP fuente. La interfaz carga el archivo estático comprimido solo después de que el lector abre la búsqueda de localidades o pulsa «Detectar mi ciudad»; no consulta una API de geocodificación. Los datos GeoNames se atribuyen bajo CC BY 4.0 y sus límites se describen en [data/geonames/README.md](../../data/geonames/README.md).

    python -m http.server 8797 --bind 127.0.0.1 --directory build/aglarond

Abre http://127.0.0.1:8797/. Las rutas de recursos y los enlaces son relativos para admitir la raíz de un dominio y un subdirectorio de proyecto.

## Revisión mediante GitHub Actions

El workflow .github/workflows/pages.yml requiere ejecución manual. La opción publish: false instala con npm ci, verifica TypeScript, corre Jest, compila el sitio y conserva el resultado como artefacto de revisión. No se configura un disparador de publicación al hacer push.

El job de despliegue solo se ejecuta al elegir `publish: true`, después de la validación. La publicación de esta beta de revisión fue autorizada expresamente; conserva `noindex,nofollow`. No retires esos metadatos como parte de la revisión del código. Un push por sí solo no despliega el sitio.

## Restaurar una versión

Conserva el ZIP fuente, la compilación y sus sumas SHA-256 bajo una etiqueta de versión claramente identificada. Para reconstruir, extrae el ZIP fuente en una carpeta limpia y ejecuta los comandos de instalación y compilación anteriores. Para volver a una revisión de Git, selecciona el commit o tag que se haya guardado como candidato. Un despliegue de una revisión anterior requiere autorización independiente y el workflow con publish: true.

## Atribución

**Adaptación y coordinación editorial: Ororumer · Smial de Aglarond, Sociedad Tolkiendili de México, A.C.**

El motor de cálculo fue creado por Paul Sarando. Revisa [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md) para los créditos, la procedencia de los recursos y las condiciones aplicables.
