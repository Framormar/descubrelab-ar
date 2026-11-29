# DescubreLab AR · Fisión nuclear

**¿Hay química entre nosotros?** Juego educativo de realidad aumentada para Educación Secundaria: tu cámara es el escenario, los núcleos se acercan y disparas neutrones con un botón. Incluye también laboratorio 3D/HIRO, reacción en cadena guiada y evaluación interactiva.

**Actividad:** <https://framormar.github.io/descubrelab-ar/>

**Marcador imprimible:** <https://framormar.github.io/descubrelab-ar/marcador.html>

**Guía de aula y Google Sites:** <https://framormar.github.io/descubrelab-ar/docs/guia-aula.html>

## Funcionalidades

### Supervivencia AR 360° (versión 3)

- Los núcleos aparecen en cualquier dirección de un círculo de 360°, en posiciones independientes de la dirección de la cámara. Solo el primero presenta la mira de frente.
- En AR se apunta girando el móvil, sin arrastrar. La partida espera los datos de orientación antes de comenzar y ofrece un botón explícito para conceder permiso o recalibrar. El control táctil es una alternativa elegida por el usuario para equipos sin sensores; el entrenamiento sin cámara usa arrastre.
- La puntería filtra los pequeños temblores del sensor, con suavizado de rotación independiente de los fotogramas y una tolerancia de 0,2°. Los núcleos intactos mantienen su orientación y avanzan en línea recta hacia el jugador.
- Partida sin límite de núcleos: termina al recibir tres impactos. Se muestran puntuación, fisiones, escudos, disparos y tiempo sobrevivido.
- Tres variedades: estándar (100 puntos), pequeño y rápido (150), y grande más lento (250). Tamaños, tiempos y puntuaciones son reglas de videojuego, sin significado físico.
- Cada fisión libera exactamente tres neutrones. Los grandes los emiten con mayor alcance. Los neutrones vuelan y comprueban colisiones con otros núcleos, incluso detrás del primero o fuera del campo de la cámara. Una fisión encadenada suma 50 puntos adicionales.
- Radar 360°, avisos de izquierda/derecha/detrás, identificación del objetivo en la mira, pausa, reinicio, sonido opcional y evaluación después de la partida.
- Vista completa en vertical/horizontal, solicitud de Fullscreen API y márgenes seguros. La cámara se detiene al salir o cancelar.
- Se limitan los objetivos simultáneos a doce y se liberan los fragmentos, objetos y buffers al terminar su efecto: el modo infinito no acumula un historial de mallas ni objetivos resueltos.

La AR es vídeo con superposición 3D y orientación. No detecta superficies ni mide desplazamientos del teléfono. El laboratorio HIRO sigue disponible para anclar un modelo a una mesa.

### Laboratorio y evaluación

- Núcleos propios con protones rojos y neutrones azules; esferas instanciadas y fragmentación animada.
- Fisión individual y secuencia predefinida de siete núcleos en tres etapas.
- Lanzamiento, contador, pausa, reinicio y repetición.
- Modo 3D sin cámara y giro del modelo mediante arrastre antes del lanzamiento.
- AR.js + A-Frame, seguimiento HIRO, mira central y pausa automática al perder el marcador.
- Solicitud de cámara solo al activar AR, mensajes de error y regreso a 3D.
- Cuestionario de seis preguntas, corrección explicada, puntuación y repaso de errores.
- Información científica, leyenda, ayuda, sonidos opcionales y pantalla completa cuando sea compatible.
- Diseño adaptable, navegación con teclado, estados anunciados y preferencia de movimiento reducido.
- Marcador descargable, QR PNG/SVG y guía imprimible para docentes y estudiantes.
- Sin registro, analítica, backend, claves API ni descargas de bibliotecas desde servidores externos durante la actividad.

El modelo **no está a escala**. No representa cantidades reales de nucleones, probabilidades ni tiempos físicos. Las chispas son simbólicas y la cadena es un guion didáctico limitado. No reproduce una detonación ni incluye parámetros de armas.

## Ejecutar localmente

Requiere Node.js 22 o posterior para las herramientas de desarrollo:

```sh
npm ci
npm run dev
```

Abre <http://127.0.0.1:4173>. El navegador permite cámara en localhost; desde un móvil, una dirección IP por HTTP normalmente **no** es contexto seguro. Usa la URL HTTPS publicada. No abras `index.html` con `file://`: los módulos y la cámara necesitan un servidor.

Para publicar no hace falta un servidor Node: el resultado es HTML, CSS, JavaScript y recursos estáticos.

## Comprobaciones

```sh
npm run check
npm test
npx playwright install chromium firefox webkit
npm run test:browser
npm run build
```

Las pruebas de navegador comprueban juego y laboratorio: disparos con impacto/fallo, oleadas, pausa, reinicio, resultados, evaluación, cámara denegada, enlaces, tamaños de pantalla y reglas automáticas de accesibilidad. En Chromium se prueban cámara y orientación sintéticas del juego y el detector real de HIRO del laboratorio. Esto **no acredita** pruebas con cámaras físicas, giroscopios reales, Safari en iPhone ni Chrome en Android. Ver resultados y límites en [docs/validacion.md](docs/validacion.md).

`npm run assets` regenera el QR para la dirección pública prevista. Los PNG/SVG resultantes están versionados; no se regenera nada durante la carga de la actividad.

## GitHub Pages

El flujo `.github/workflows/pages.yml` ejecuta las comprobaciones, construye `dist/` y lo publica al subir a `main`. Las solicitudes de cambio solo ejecutan comprobaciones. En **Settings → Pages → Build and deployment**, selecciona **GitHub Actions** si todavía no está activado.

El flujo usa únicamente prestaciones gratuitas de GitHub para este repositorio público. No se contratan servicios ni se configura facturación.

## Google Sites

Recomendado: añade un botón «Abrir DescubreLab AR» con la URL de la actividad para abrirla directamente. También se puede insertar la URL como contenido para el modo 3D.

El acceso a cámara en un iframe depende de los permisos de todos sus marcos superiores. `allow="camera; fullscreen"` solicita delegación, pero no anula una política restrictiva de Google Sites o del centro. Mantén siempre un enlace de apertura directa. La guía de aula contiene las instrucciones y un ejemplo de iframe.

## Compatibilidad y límites

3D requiere WebGL. El juego AR requiere HTTPS, cámara y permiso. El control por movimiento requiere además sensores y, en ciertos navegadores, otro permiso iniciado con una pulsación. El arrastre se ofrece como alternativa explícita; no es el control predeterminado del AR. El laboratorio AR añade el requisito de detectar HIRO con su borde completo visible. La pantalla completa depende del navegador: la vista inmersiva CSS no puede ocultar por sí sola las barras de Safari o Chrome. La compatibilidad objetivo incluye Android, iOS y escritorio, pero debe comprobarse en los dispositivos concretos del aula.

No se incluye AR de superficies con WebXR/hit-test. El juego de cámara y orientación puede usarse sin marcador; no equivale a seguimiento espacial de superficies. Ver [investigación y decisión](docs/ar-sin-marcador.md). La integración dentro de una página real de Google Sites debe verificarse tras insertar la actividad.

## Organización y licencias

[Arquitectura](docs/arquitectura.md) · [Guía de aula](docs/guia-aula.html) · [Licencia MIT del proyecto](LICENSE) · [Avisos de terceros](assets/vendor/NOTICE.md).

Bibliotecas fijadas y alojadas con el proyecto: **A-Frame 1.6.0** (incluye Three.js) y **AR.js 3.4.8**. No se mezcla una segunda versión de Three.js. Los datos HIRO y de calibración también se sirven desde este repositorio.

**Coste de los servicios utilizados: 0 €.**

### Sensores de movimiento en Brave para Android

Brave puede bloquear los sensores sin mostrar un aviso. En su menú, abre **Configuración → Configuración de sitios → Sensores de movimiento**, permite su uso y revisa las excepciones del sitio. Después recarga el juego. El botón de la web no puede cambiar este ajuste. La pantalla de movimiento explica estos pasos y avisa si no recibe orientación en seis segundos; durante la espera no avanza la partida. En navegadores con `requestPermission()`, la solicitud se hace desde el botón específico, después de la cámara, sin competir con la petición de pantalla completa.

Referencia: [incidencia de Brave Android](https://github.com/brave/brave-browser/issues/30076).
