# Validación de DescubreLab AR

Fecha: 29 de noviembre de 2026. Entorno local Windows, Node.js 24 y Playwright 1.65.1. Las pruebas continuas de GitHub Actions usan Linux y Node.js 22.

**Resultado local final:** 19 scripts con sintaxis válida y recursos HTML comprobados; 6/6 pruebas unitarias; 22 pruebas de navegador superadas y 2 omisiones previstas (AR sintética fuera de Chromium). Sin fallos en la ejecución final. Construcción estática completada y capturas de escritorio, cadena y móvil revisadas visualmente.

## Comprobaciones realizadas

- Análisis de sintaxis de todos los scripts propios y verificación de recursos HTML locales.
- Seis pruebas unitarias: lanzamiento único, secuencia 1 → 3 → 7, límites de tiempo, pausa y reinicio, entradas inválidas, corrección del cuestionario y decodificación del QR.
- Navegadores Playwright: Chromium de escritorio, Firefox de escritorio y WebKit con viewport y entrada táctil de iPhone 13.
- Escena WebGL real, dimensiones de canvas y ausencia de errores JavaScript/consola y de peticiones a servidores externos en el recorrido 3D.
- Fisión completa, bloqueo del doble lanzamiento, pausa/reanudación, reinicio, cadena completa y cambio de modo.
- Cuestionario completo con una respuesta incorrecta intencionada: resultado 5/6, explicación y repaso de errores. Repetición y cálculo de puntuación perfecta en prueba unitaria.
- Sonido opcional y actualización de su estado accesible.
- Manejo de cámara denegada o no disponible, retirada del iframe y continuación funcional en 3D.
- Detector **real** de AR.js en Chromium con una fuente de vídeo sintética que muestra HIRO. No se simulan eventos de marcador: se analiza el vídeo. Se prueban alineación, lanzamiento, pérdida y recuperación del marcador, tiempo detenido durante la pérdida y pistas de vídeo terminadas al cerrar AR.
- Geometría instanciada compartida, separación de fragmentos, movimiento reducido, pausa, veinte cambios de modo y liberación explícita de recursos.
- Ausencia simulada de WebGL: aviso legible y cuestionario todavía utilizable.
- Ayuda, información científica, cierre con Escape, atajo Espacio, marcador y estilos de impresión.
- Pantallas de 360, 390, 768 y 1440 píxeles: sin desbordamiento horizontal y botón de lanzamiento con altura mínima de 44 píxeles.
- Auditorías automáticas axe-core para reglas WCAG 2 A/AA y 2.1 AA, en el laboratorio y el modal de bienvenida.
- Dependencias npm de producción: ninguna vulnerabilidad comunicada por `npm audit --omit=dev`. Las bibliotecas vendorizadas no forman parte del análisis npm; no se afirma que ese comando las audite.

## Límites de la validación

Las pruebas con WebKit y un perfil iPhone **no son pruebas en un iPhone físico ni en Safari de iOS**. Tampoco se ha probado una cámara física, un teléfono Android real, hardware móvil de gama baja, la exactitud del seguimiento con iluminación real o una página publicada del Google Sites del usuario.

La prueba AR sintética solo se ejecuta en Chromium; se omite deliberadamente en Firefox y WebKit. WebKit en este entorno puede no exponer la cámara, y se comprueba el camino alternativo. La calidad del seguimiento, la orientación, la recuperación tras llamadas del sistema y los permisos deben validarse en los dispositivos del centro.

Los resultados de axe-core no sustituyen una revisión manual con lectores de pantalla, usuarios con discapacidad o una auditoría completa de accesibilidad. La actividad visual AR puede requerir apoyo; las observaciones y el cuestionario ofrecen una ruta textual alternativa.

El rendimiento en un navegador automatizado con renderizado por software no permite asegurar una tasa de fotogramas en teléfonos reales. Se han comprobado la reutilización de recursos y los límites del modelo; quedan pendientes mediciones en esos teléfonos.

## Prueba manual recomendada en el aula

1. Abrir la URL HTTPS en Chrome Android y Safari iOS de los equipos que se usarán.
2. Aceptar y denegar permisos en sesiones distintas; comprobar el retorno a 3D.
3. Encuadrar el marcador impreso, girar el teléfono y lanzar desde la mira.
4. Ocultar y recuperar HIRO durante una animación; confirmar pausa automática.
5. Pausar manualmente, ocultar y recuperar HIRO; confirmar que sigue en pausa manual.
6. Volver a 3D, cambiar de aplicación y salir; comprobar el indicador de cámara.
7. Revisar controles, textos y rendimiento en vertical y horizontal.
8. Insertar en Google Sites y conservar siempre un enlace para apertura directa.

## Reproducir las comprobaciones

```sh
npm ci
npm run check
npm test
npx playwright install chromium firefox webkit
npm run test:browser
npm run build
```

En Linux se puede usar `npx playwright install --with-deps chromium firefox webkit`.

El runner de GitHub no ofrece una pantalla física. El flujo usa Xvfb y renderizado por software para Firefox con ventana: el modo headless de Firefox en ese entorno no creó un contexto WebGL. Las comprobaciones no se omiten; se ejecutan dentro de una pantalla virtual. Si fallan, el flujo guarda trazas y capturas durante siete días. Referencia: <https://playwright.dev/docs/ci#running-headed>.

El flujo del repositorio conserva el resultado de cada ejecución y solo permite el despliegue después de superar las comprobaciones: <https://github.com/Framormar/descubrelab-ar/actions>.
