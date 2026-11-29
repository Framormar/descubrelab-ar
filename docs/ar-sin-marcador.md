# Alternativas gratuitas de AR sin marcador

Revisión: 29 de noviembre de 2026. La versión 2 incorpora un juego AR de cámara y orientación sin marcador. El laboratorio conserva **HIRO con AR.js** para el anclaje a una referencia física.

## Alcance del juego de cámara

El juego superpone modelos 3D al vídeo y usa la orientación del dispositivo si está disponible. Los núcleos se acercan al observador y se alcanzan mediante una mira. No reconoce superficies ni estima la posición del teléfono: no es seguimiento espacial con hit-test. El control táctil permite seguir jugando si los sensores están ausentes o denegados.

## WebXR con hit-test

WebXR permite sesiones `immersive-ar` y detección de superficies mediante hit-test en dispositivos y navegadores compatibles. Es una opción gratuita basada en estándares, requiere HTTPS, permisos y hardware adecuado. Su compatibilidad no es uniforme; MDN la clasifica como de disponibilidad limitada. No debe tratarse como una solución universal para Safari/iOS, Android y escritorio.

Podría añadirse posteriormente como capacidad opcional comprobando `navigator.xr.isSessionSupported('immersive-ar')` y solicitando hit-test. No se implementa en esta versión porque no sustituye de forma estable la experiencia común con marcador.

## Seguimiento de imágenes

La variante NFT de AR.js reconoce imágenes naturales y evita el cuadrado HIRO, pero sigue necesitando una imagen objetivo y datos de seguimiento. No es AR de superficies sin referencias. Añade carga y preparación de recursos que esta actividad no necesita.

## Visores nativos de modelos

Los visores nativos pueden colocar modelos en el espacio en ciertos dispositivos, pero exportar un modelo estático no conserva automáticamente el lanzamiento, la pausa, el contador y la secuencia compartida. No reemplazan aquí la experiencia educativa interactiva.

## Decisión

Juego de cámara y orientación como entrada principal; HIRO para el anclaje del laboratorio y 3D como alternativa estable. Una futura ampliación WebXR debe conservar estos caminos y probarse en dispositivos físicos antes de anunciar compatibilidad.

Fuentes primarias:

- <https://developer.mozilla.org/en-US/docs/Web/API/WebXR_Device_API>
- <https://developer.mozilla.org/en-US/docs/Web/API/WebXR_Device_API/Permissions_and_security>
- <https://immersive-web.github.io/hit-test/>
- <https://ar-js-org.github.io/AR.js-Docs/marker-based/>
- <https://ar-js-org.github.io/AR.js-Docs/image-tracking/>
