# Arquitectura y decisiones

Sitio estático sin backend, cuentas, analítica, APIs de pago ni claves. `npm run build` copia exclusivamente recursos públicos a `dist/`. Las rutas son relativas para funcionar bajo `/descubrelab-ar/` en GitHub Pages.

## Módulos

| Archivo | Responsabilidad |
| --- | --- |
| `js/app.js` | Navegación, controles, modales y sincronización de interfaz |
| `js/model.js` | Estado y cronograma determinista, sin dependencia del DOM |
| `js/nucleus.js` | Núcleos y dos fragmentos con geometría instanciada |
| `js/simulation.js` | Representación Three.js del estado, partículas y liberación de recursos |
| `js/scene.js` | Renderizador 3D, cámara orbital sencilla, luces y resolución adaptable |
| `js/ar-client.js` | Ciclo de vida del iframe AR y mensajería del mismo origen |
| `js/ar.js` | Escena A-Frame/AR.js, cámara, seguimiento HIRO y comprobación de mira |
| `js/education.js` | Explicaciones y banco de preguntas |
| `js/quiz.js` | Evaluación, correcciones y resultado en memoria |
| `js/audio.js` | Síntesis local de sonidos, desactivados inicialmente |
| `js/game-model.js` | Oleadas, recarga, puntuación, pausa y misión acotada a diez núcleos |
| `js/game-scene.js` | Núcleos que se acercan, mira, proyectiles, impactos, orientación y recursos GPU |
| `js/game.js` | Cámara del juego, controles, pantalla completa, ayuda, resultados y cancelación |

## Supervivencia AR 360°

La versión 3 mantiene el mundo de objetivos en un círculo de 360° alrededor del origen virtual, con una pequeña variación de altura. Las posiciones no se generan en función de la cámara. El primer objetivo aparece de frente para explicar la mira. Después se sortean ángulo, tipo y altura. La cadencia aumenta gradualmente, con un límite de doce objetivos activos para proteger el rendimiento.

En AR, el arrastre está desactivado inicialmente. Se conecta el evento de orientación durante la acción de inicio y se solicita permiso donde el navegador lo exige. La partida no avanza hasta recibir datos válidos. La pantalla de movimiento permite solicitar permiso de nuevo, recalibrar o elegir expresamente el control táctil si no hay sensores. Un cuaternión relativo a la orientación inicial actualiza la cámara; se corrige el giro de pantalla. Es seguimiento de rotación, no de posición o superficies.

El juego no termina por alcanzar una cantidad de objetivos: termina exactamente al tercer impacto recibido. El modelo guarda únicamente los objetivos activos en un Map; resolver un objetivo lo retira, evita duplicar puntos y no aumenta un historial permanente. Se mantienen puntuación, precisión y tiempo hasta el último impacto.

Los tipos estándar, grande y rápido tienen escalas, radios de colisión, tiempos de aproximación y puntos distintos. Todos son parámetros editoriales de videojuego. Cada fisión crea tres neutrones libres. Uno sigue radialmente hacia fuera, para poder alcanzar un núcleo situado detrás del original; los otros dos se abren a los lados. Los de un grande recorren más distancia. Las colisiones se comprueban como segmento contra esfera en cada fotograma, sin depender de que el objetivo sea visible, y pueden provocar nuevas fisiones.

Los objetos retirados se eliminan después del breve efecto de fragmentación. Las geometrías y materiales se comparten y los buffers de cada instancia se liberan. Los objetivos fuera de vista se descartan del renderizado, pero siguen moviéndose y participando en las colisiones. El radar se actualiza a una frecuencia limitada e indica amenazas relativas a la dirección actual de la cámara.

Se conservan pantalla completa, alternativa CSS de área completa disponible, pausa al ocultar la pestaña, cierre de cámara y cancelación mediante identificadores de sesión. La petición de pantalla completa se serializa para evitar solicitudes solapadas al cambiar rápidamente de cámara a entrenamiento.

## Laboratorio: un motor, dos vistas

La versión de Three.js que incluye A-Frame se reutiliza en ambos modos: no se carga una segunda versión. El modo 3D usa directamente ese motor y no crea una cámara web. El modo AR se inicia por acción del usuario dentro de `ar.html`, un iframe del mismo origen con `allow="camera; fullscreen"`.

El aislamiento permite retirar completamente A-Frame/AR.js al volver a 3D. Se paran las pistas de vídeo en `stop` y `pagehide`; la eliminación del marco destruye también su contexto y temporizadores. Si una solicitud de cámara termina después de cerrar la vista, sus pistas se detienen inmediatamente. Los mensajes se aceptan solo desde la ventana y el origen esperados. No se acepta HTML enviado por mensajes.

La secuencia se detiene automáticamente si se pierde HIRO o si la pestaña queda en segundo plano. La pausa manual se mantiene tras recuperar el marcador. El lanzamiento exige un marcador visible y que el primer núcleo esté cerca del centro de la vista. La recuperación del seguimiento no reinicia el contador ni la animación.

## Modelo didáctico

Los tiempos, distancias y la distribución 1 → 2 → 4 son decisiones de presentación. No se calculan interacciones físicas, secciones eficaces, masas críticas, rendimientos ni probabilidades. No se ofrecen parámetros para reproducir detonaciones. El número de nucleones se reduce para que se distingan los fragmentos en pantallas pequeñas. La interfaz y la guía explican estas simplificaciones.

## Rendimiento

Cuatro `InstancedMesh` por núcleo (dos tipos de nucleón por fragmento), una geometría de esfera compartida, materiales reutilizados y puntos para simbolizar energía. Se evita crear materiales o geometrías dentro del bucle de animación. No hay texturas pesadas, postprocesado, sombras dinámicas ni descargas durante la simulación. Las luces y los anillos de superficie dan profundidad sin el coste de mapas de sombra.

La resolución tiene un límite de 1,75 veces la resolución CSS; el detalle de esfera y las partículas se reducen en dispositivos que informan de cuatro hilos o menos. En 3D, una caída sostenida de rendimiento también reduce automáticamente resolución y partículas. El bucle no avanza en pestañas ocultas. El tiempo de cada fotograma se limita para que una pausa del navegador no salte una etapa entera. Se respetan los ajustes de movimiento reducido del sistema. Esta adaptación no equivale a una garantía de rendimiento en todo móvil.

## Privacidad

El simulador solicita únicamente vídeo al entrar en AR, procesa el marcador en el navegador y no captura, sube o guarda fotogramas. No solicita micrófono ni ubicación. El cuestionario, el sonido y el progreso no usan almacenamiento persistente. El alojamiento puede tener sus propios registros técnicos de acceso. Las bibliotecas y datos del marcador están incluidos localmente.
