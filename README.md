# Almanaque de Aglarond · Calendarios de la Tierra Media

La versión v1.1 beta «Arien» del Almanaque de Aglarond es una guía y herramienta de consulta en español para explorar los calendarios descritos por J. R. R. Tolkien. La edición combina el motor de cálculo de Shire Reckoning con una presentación y un contenido editorial preparados para lectores de México y Latinoamérica. Se ofrece como beta pública para revisión: conserva `noindex,nofollow`, que pide a los buscadores no indexarla, pero no restringe el acceso al sitio.

## Notas de versión · v1.1 beta «Arien»

- El Cronista puede reiniciar su saludo desde el inicio al interactuar con puntero, teclado o toque. Se conserva la animación aprobada, el modo estático para movimiento reducido y el comportamiento continuo de madrugada.
- Se mantienen intactos los cálculos, las sincronizaciones y las reglas de los calendarios.
- Los controles de fecha del Taller acomodan años negativos y campos numéricos en pantallas angostas.
- La etiqueta editorial de esta edición es **v1.1 beta «Arien»**. El `5.0.7` de `package.json` conserva el número técnico del paquete base y no sustituye la versión del Almanaque.

**Adaptación y coordinación editorial: Ororumer · Smial de Aglarond, Sociedad Tolkiendili de México, A.C.**

El motor de cálculo fue creado por [Paul Sarando](https://github.com/psarando). Consulta los [avisos de procedencia y licencias](THIRD-PARTY-NOTICES.md), el [código fuente original](https://github.com/psarando/shire-reckoning) y el [texto EPL-1.0](licenses/EPL-1.0.html).

## Ejecutar en local

Requisitos: Node.js 22 o una versión compatible con el proyecto, npm y Python 3.12 o posterior.

    npm ci
    npm exec -- tsc --noEmit
    npm test -- --runInBand
    npm run build:aglarond

El sitio se genera en build/aglarond/. El ZIP de fuentes incluye las dependencias y recursos necesarios para reproducir la compilación; omite los originales locales de alta resolución y las notas internas del manuscrito de trabajo. Para servirlo localmente:

    python -m http.server 8797 --bind 127.0.0.1 --directory build/aglarond

Abre http://127.0.0.1:8797/. La compilación incluye el sitio, el Taller, los avisos, la licencia EPL-1.0 y aglarond-source.zip, una copia del código fuente público con los recursos necesarios para reproducir el build.

## GitHub Actions

.github/workflows/pages.yml se ejecuta manualmente. Con publish: false (valor predeterminado), instala dependencias, verifica TypeScript, ejecuta Jest, compila y carga un artefacto de revisión. El trabajo que despliega GitHub Pages solo se ejecuta si se selecciona expresamente publish: true. Esta beta pública conserva `noindex,nofollow`; esos metadatos no restringen el acceso, y su retirada queda reservada a una decisión posterior.

## Licencias y recursos

El código reutilizado conserva sus avisos y condiciones EPL-1.0. Los emblemas, textos editoriales, iconos e infografías tienen los avisos específicos descritos en THIRD-PARTY-NOTICES.md; su inclusión no los coloca bajo una licencia abierta general.

No se incluyeron en el archivo fuente público los PNG originales de alta resolución de los emblemas, credenciales, archivos de trabajo ni historiales locales. El repositorio conserva las dependencias fijadas en package-lock.json y el workflow necesario para revisar la compilación.
