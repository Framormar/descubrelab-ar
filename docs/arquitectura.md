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

## Juego AR principal

La versión 2 abre con «Jugar en AR». Usa vídeo de cámara y un renderizador Three.js transparente en una vista fija de pantalla completa disponible (`100dvh`). Los objetivos se generan delante de la orientación actual y se acercan al observador. El disparo usa el eje central de la cámara para comprobar si alcanza un núcleo; el neutrón viaja visualmente antes de la fragmentación. La velocidad, distancias, puntos y distribución son decisiones de videojuego, sin significado físico.

La orientación se solicita desde una pulsación donde el navegador lo requiere. Se calibra la rotación inicial y se corrige la orientación de pantalla. El arrastre funciona como alternativa y como ajuste adicional. El juego no usa el vídeo para reconocer superficies, no hace seguimiento de posición y no debe presentarse como WebXR de seis grados de libertad. El modo HIRO conserva su función de anclaje en el laboratorio.

Se solicita pantalla completa dentro de la acción del usuario. La denegación no impide jugar: el contenedor sigue ocupando el área disponible en vertical u horizontal. Los controles respetan los márgenes seguros. Pausar o abrir ayuda detiene la oleada y vuelve inertes los controles del fondo. Las pestañas ocultas exigen reanudar manualmente.

La cámara se detiene en salida, error o `pagehide`. Cada inicio tiene un identificador de sesión: si una petición de cámara se resuelve después de cancelar, las nuevas pistas se cierran inmediatamente. El renderizador y el contexto WebGL se liberan al salir, junto con los eventos de orientación y arrastre.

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
