# Validación de DescubreLab AR

Fecha: 29 de noviembre de 2026. Entorno local Windows, Node.js 24 y Playwright 1.65.1. Las pruebas continuas de GitHub Actions usan Linux y Node.js 22.

**Versión 1:** 19 scripts comprobados; 6 pruebas unitarias y 22 de navegador superadas, con 2 omisiones previstas. Se conserva este resultado como referencia del laboratorio original.

**Batería de la versión 2:** 24 scripts propios, 11 pruebas unitarias y 45 casos de navegador. De estos, 39 se ejecutan y 6 se omiten deliberadamente: las pruebas de cámara/sensores sintéticos y el recorrido completo de fin de misión se concentran en Chromium. El flujo de GitHub exige superar todas las comprobaciones ejecutables antes de publicar. El resultado de cada revisión está en el enlace de Actions al final.

## Supervivencia 360° · Versión 3

### Estabilidad de puntería · Versión 3.0.2

Se suaviza la orientación mediante cuaterniones y una tolerancia de 0,2°, con tiempo de respuesta de 55 ms. Se elimina el giro decorativo de los núcleos intactos. Dos regresiones adicionales en Chromium comprueban atenuación de ruido vertical sintético de ±0,8°, seguimiento de giros intencionados, cruce de 359° a 0°, independencia de la frecuencia de actualización y avance rectilíneo de los tres tipos sin deriva en su posición proyectada. La batería tiene 63 casos: 45 ejecutables y 18 omisiones previstas, además de 15 pruebas unitarias. El ajuste en un móvil físico queda pendiente de validación por el usuario.

### Corrección de permisos · Versión 3.0.1

Se añaden tres recorridos sintéticos en Chromium: Android sin API de aviso y con datos nulos, permiso nativo denegado y reintentado desde una pulsación activa, y respuesta de permiso recibida después de abandonar la partida. También se comprueba la accesibilidad de la ayuda desplegada. La batería pasa a 57 casos de navegador: 43 ejecutables y 14 omisiones previstas. Estas pruebas no verifican un Samsung con Brave físico.

La interfaz explica el ajuste de Sensores de movimiento de Brave Android y avisa tras seis segundos sin orientación. La solicitud nativa de movimiento se realiza desde su botón específico, separada de cámara y pantalla completa. [Comportamiento documentado por Brave](https://github.com/brave/brave-browser/issues/30076).

La batería de la versión 3 tiene 15 pruebas unitarias y 48 casos de navegador: 40 ejecutables y 8 omisiones previstas. Conserva las comprobaciones del laboratorio y añade:

- Posiciones de objetivos alrededor de 360°, independientes de la dirección actual de la cámara; radar con izquierda, derecha y detrás.
- AR controlada con sensores, sin arrastre predeterminado. La pantalla de movimiento mantiene el reloj y las vidas detenidos hasta recibir datos o elegir control táctil.
- Partida indefinida, comprobada con 2000 objetivos resueltos sin finalizar ni acumular historial de objetivos resueltos.
- Fin solo al tercer impacto, conservación de puntuación y tiempo, y reinicio con tres escudos.
- Variedades con tamaños, velocidades, puntos y alcances distintos; límite de doce objetivos activos y retirada de objetos resueltos.
- Colisión barrida de neutrones con objetivos pequeños entre fotogramas.
- Regresión 3D en Chromium: un grande emite exactamente tres neutrones y uno destruye otro núcleo situado detrás del primero y fuera de la vista de la cámara. No se asigna el segundo impacto por guion.
- Prueba sintética de orientación, incluyendo que arrastrar no altera la puntería en el modo AR con sensores.

Las ocho omisiones corresponden a pruebas concentradas en Chromium (cámara/sensores, fin de partida, colisiones 3D y detector HIRO). Las cámaras físicas y los giroscopios reales siguen pendientes de validación en los móviles del aula. El resultado de cada ejecución completa se consulta en Actions.

### Comprobaciones conservadas de la versión 2

- Entrada principal «Jugar en AR» y cámara sin solicitar antes de pulsarla.
- Núcleos que se acercan, mira, impacto y fallo, puntos y contador de disparos.
- Pausa efectiva, recarga del disparador, reinicio y salida con liberación del contexto gráfico.
- Recorrido natural de una misión de diez núcleos, resultados y apertura del cuestionario.
- Juego fijo al área completa disponible en 360×640, 390×844, 844×390 y 1024×768, incluido un navegador que deniega Fullscreen API.
- Cámara denegada con paso al mismo juego en 3D.
- Vídeo sintético y permisos de orientación simulados en Chromium: el giro cambia la mira; volver a la orientación inicial recupera la puntería; un disparo fragmenta el núcleo.
- Cámara detenida al salir y cuando un permiso se concede después de cancelar la pantalla de carga.
- Auditorías axe-core en la entrada y en el juego pausado. Los controles del fondo quedan inertes bajo las pantallas de pausa, error y resultados.
- Capturas de inicio y juego revisadas en móvil vertical y horizontal.

La prueba de orientación sintética valida el cálculo y la interacción, no un giroscopio físico. La AR del juego es cámara con superposición 3D y rotación: no tiene seguimiento de posición ni detección de superficies. La prueba HIRO corresponde al laboratorio complementario.

## Comprobaciones realizadas

- Análisis de sintaxis de todos los scripts propios y verificación de recursos HTML locales.
- Once pruebas unitarias: las seis del laboratorio/QR y cinco del juego (oleadas, pausa, recarga, impactos únicos, fin de misión, precisión, cadena y entradas inválidas).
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
- Auditorías automáticas axe-core para reglas WCAG 2 A/AA y 2.1 AA, en el laboratorio, la bienvenida y el juego pausado.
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
