# Bibliotecas incluidas

- **A-Frame 1.6.0**: <https://aframe.io/releases/1.6.0/aframe.min.js>, licencia MIT, incluida en `AFrame-LICENSE.txt`. Incorpora Three.js (MIT) y sus avisos de licencia en la distribución. Fuente: <https://github.com/aframevr/aframe/tree/v1.6.0>.
- **AR.js 3.4.8**, distribución marker-based `aframe/build/aframe-ar.js`: <https://github.com/AR-js-org/AR.js/tree/3.4.8>, licencia MIT incluida en `ARjs-LICENSE.txt`.
- **@ar-js-org/artoolkit5-js 0.3.2**, incorporado por AR.js: LGPL-3.0, incluida en `ARToolKit-LICENSE.txt`. Código fuente y componentes de ARToolKit: <https://github.com/andypotato/artoolkit5-js/tree/ad058766e9c9880cfadd1381f74ec1c5eaa46679>. Este componente no ha sido modificado; el código específico de DescubreLab se mantiene en módulos separados.
- **HIRO**, `patt.hiro`, imagen `HIRO.jpg` y `camera_para.dat`: recursos de la misma versión de AR.js, directorio `data/`. Se incluyen para que la detección no necesite descargar datos de otros servidores.

Los modelos 3D, icono de DescubreLab, interfaz, animaciones y contenidos son propios de este proyecto. Los sonidos se sintetizan con Web Audio; no hay grabaciones de terceros.

**Modificación local de A-Frame:** se desactiva únicamente la inicialización automática del polyfill WebVR/Cardboard, que no se utiliza en esta actividad. Evita la consulta a `dpdb.webvr.rocks` y el acceso al perfil de visor. El cambio es reproducible mediante `node scripts/patch-vendor.mjs`; este script valida la cadena exacta de la versión 1.6.0 antes de modificarla. Los avisos de licencia se conservan.

Las dependencias de desarrollo de `package-lock.json` no se envían al navegador. No se necesita instalar Node.js para usar la actividad publicada.
