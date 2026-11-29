export const observations = {
  single: {
    ready: ['TODO EMPIEZA CON UN NEUTRÓN', 'Un núcleo pesado puede absorber un neutrón y dividirse en dos fragmentos. ¿Lo vemos?'],
    incoming: ['UN ENCUENTRO EN EL NÚCLEO', 'El neutrón se acerca. Al absorberlo, el núcleo puede quedar excitado y sufrir una fisión.'],
    split: ['EL NÚCLEO SE TRANSFORMA', 'Se forman dos núcleos más ligeros y se emiten neutrones. La energía aparece sobre todo como movimiento de los fragmentos.'],
    complete: ['UNA FISIÓN, NUEVAS POSIBILIDADES', 'Los fragmentos se separan y quedan neutrones libres. En el modo «Reacción en cadena» verás cómo pueden causar nuevas fisiones.']
  },
  chain: {
    ready: ['UNA REACCIÓN PUEDE DAR PASO A OTRA', 'Esta secuencia guiada muestra siete fisiones. Sigue los neutrones azules que viajan de un núcleo a otro.'],
    incoming: ['EL PRIMER PASO DE LA CADENA', 'Un neutrón se dirige al primer núcleo. La secuencia está preparada para que puedas seguir cada etapa.'],
    chain: ['LOS NEUTRONES CONECTAN LA SECUENCIA', 'Algunos neutrones emitidos alcanzan otros núcleos y provocan nuevas fisiones. Otros se alejan sin producirlas.'],
    split: ['ENERGÍA Y NUEVOS NEUTRONES', 'Cada fisión vuelve a producir fragmentos y neutrones. Esta animación termina tras siete núcleos para facilitar la observación.'],
    complete: ['SIETE FISIONES, UNA IDEA CONECTADA', 'Has visto tres etapas de una cadena predefinida. En la realidad, muchos neutrones escapan o son absorbidos sin causar otra fisión.']
  }
};

export const scienceHTML = `
  <span class="modal-eyebrow">LA CIENCIA DETRÁS DEL EXPERIMENTO</span>
  <h2>Pequeño núcleo.<br>Grandes preguntas.</h2>
  <div class="science-grid">
    <section><h3>¿Qué hay dentro de un átomo?</h3><p>El núcleo contiene protones, con carga positiva, y neutrones, sin carga eléctrica. Los electrones están fuera del núcleo y aquí no se representan.</p></section>
    <section><h3>¿Qué es la fisión?</h3><p>Es la división de un núcleo pesado en otros más ligeros. En ciertos isótopos, como el uranio-235, la absorción de un neutrón puede desencadenarla. Se emiten también neutrones y radiación.</p></section>
    <section><h3>¿De dónde sale la energía?</h3><p>Los productos quedan, en conjunto, más ligados. Su masa total es ligeramente menor que la inicial; esa diferencia corresponde a la energía liberada, según E = mc². La mayor parte aparece como movimiento de los fragmentos y se convierte en calor al interactuar con la materia.</p></section>
    <section><h3>¿Cómo continúa una cadena?</h3><p>Un neutrón emitido puede provocar la fisión de otro núcleo. No todos lo hacen: algunos escapan y otros se absorben sin causar fisión.</p></section>
    <section><h3>¿Por qué hay que controlarla?</h3><p>En un reactor, se regula la reacción y se extrae el calor para mantener un funcionamiento estable y seguro. Sin ese control, la tasa de fisiones y el calor pueden aumentar. El simulador no reproduce el diseño ni el funcionamiento físico de un reactor.</p></section>
    <section><h3>Fisión y fusión: ¿son lo mismo?</h3><p>La fisión divide núcleos pesados. La fusión une núcleos ligeros y es la fuente de energía de las estrellas. Son procesos nucleares distintos de las reacciones químicas.</p></section>
    <section><h3>¿Para qué se utiliza?</h3><p>La fisión proporciona calor para generar electricidad. Los reactores de investigación también permiten estudiar materiales y producir determinados radioisótopos para medicina e industria. Estas aplicaciones requieren protección radiológica y gestión de residuos.</p></section>
    <section><h3>Lo que simplifica este modelo</h3><p>Las esferas son una ayuda visual: su cantidad, sus tamaños, los colores, las distancias y los tiempos no están a escala. Las chispas simbolizan energía; no son su aspecto real. La cadena de siete núcleos es un guion didáctico, sin probabilidades ni cálculos físicos. No representa una detonación.</p></section>
  </div>
  <div class="sources">Para seguir aprendiendo: <a href="https://www.energy.gov/science/doe-explainsnuclear-fission" target="_blank" rel="noopener">Departamento de Energía de EE. UU.</a> · <a href="https://www.nrc.gov/education-regulatory-research/the-student-corner/science-101/what-is-a-chain-reaction" target="_blank" rel="noopener">NRC: reacción en cadena</a> · <a href="https://www.eia.gov/energyexplained/nuclear/" target="_blank" rel="noopener">EIA: energía nuclear</a></div>
`;

export const questions = [
  { question: '¿Qué ocurre en una fisión nuclear?', options: ['Un núcleo pesado se divide en núcleos más ligeros.', 'Dos núcleos ligeros se unen en uno mayor.', 'Los electrones salen del átomo y forman luz.'], answer: 0, explanation: 'En la fisión se divide el núcleo. La unión de núcleos ligeros se llama fusión; no hay que confundirla con una transformación de los electrones.' },
  { question: '¿Qué papel tiene el neutrón que lanzas?', options: ['Aporta carga eléctrica positiva al núcleo.', 'Puede ser absorbido por el núcleo y desencadenar su fisión.', 'Mantiene unidos los electrones al núcleo.'], answer: 1, explanation: 'El neutrón no tiene carga eléctrica. Al ser absorbido por ciertos núcleos, puede dejar un núcleo excitado que se divide.' },
  { question: 'Además de fragmentos, ¿qué puede emitirse en la fisión?', options: ['Solo electrones de color rojo.', 'Átomos idénticos al núcleo inicial.', 'Neutrones y radiación, con liberación de energía.'], answer: 2, explanation: 'Una fisión puede producir neutrones y radiación además de núcleos más ligeros. Gran parte de su energía aparece como movimiento de los fragmentos.' },
  { question: '¿Por qué se libera energía?', options: ['Porque los protones desaparecen por completo.', 'Porque cambia la energía de enlace y disminuye ligeramente la masa total.', 'Porque el núcleo toma calor de la cámara.'], answer: 1, explanation: 'Los productos tienen, en conjunto, mayor energía de enlace. La pequeña diferencia de masa entre el estado inicial y los productos corresponde a la energía liberada: E = mc².' },
  { question: '¿Qué hace que la reacción forme una cadena?', options: ['Que las chispas calienten la pantalla.', 'Que todos los neutrones vuelvan siempre al mismo núcleo.', 'Que algunos neutrones emitidos provoquen otras fisiones.'], answer: 2, explanation: 'La cadena continúa cuando neutrones procedentes de una fisión causan otras. Muchos neutrones escapan o se absorben sin provocar una nueva fisión.' },
  { question: '¿Qué distingue una reacción controlada?', options: ['Se regula su tasa y se extrae el calor para mantenerla estable.', 'Se deja que la tasa de fisiones aumente sin regulación.', 'No se libera ninguna energía.'], answer: 0, explanation: 'Controlar una reacción significa regularla y gestionar el calor. En una reacción sin control, la tasa puede aumentar; esta aplicación solo explica la diferencia conceptual.' }
];

export function gradeAnswers(answers) {
  return questions.reduce((score, q, i) => score + (answers[i] === q.answer ? 1 : 0), 0);
}
