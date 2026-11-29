import { LabScene } from './scene.js';
import { ARClient } from './ar-client.js';
import { LabAudio } from './audio.js';
import { Quiz } from './quiz.js';
import { observations, scienceHTML } from './education.js';

const $ = selector => document.querySelector(selector);
const audio = new LabAudio();
const modal = $('#modal');
const quiz = new Quiz($('#quiz-panel'));
let lab, ar, mode = 'single', state, userPaused = false, lastCount = 0, markerVisible = false, aimed = false, ready = false, hasScene = false, toastTimer;

function showModal(html) {
  $('#modal-content').innerHTML = html;
  const title = $('#modal-content h2');
  if (title) title.id = 'modal-title';
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function toast(message) {
  $('#toast').textContent = message; $('#toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 4500);
}
function renderState(next) {
  state = next;
  $('#count').textContent = next.count;
  $('#total').textContent = next.total;
  $('#sequence-label').textContent = next.mode === 'chain' ? 'Secuencia guiada · 7 núcleos' : 'Fisión individual';
  const [title, text] = observations[next.mode][next.stage] || observations[next.mode].split;
  $('#observation-title').textContent = title;
  const observation = userPaused ? 'La secuencia está en pausa. Pulsa «Reanudar» para seguir observando.' : text;
  if ($('#observation-text').textContent !== observation) $('#observation-text').textContent = observation;
  if (next.count > lastCount) audio.play();
  lastCount = next.count;
  const step = next.elapsed < 1.25 ? 0 : next.elapsed < 1.9 ? 1 : 2;
  document.querySelectorAll('[data-step]').forEach((el, i) => el.classList.toggle('current', i <= step));
  $('#nucleus-label').hidden = next.mode === 'chain' || next.phase !== 'ready';
  $('#orbit-hint').hidden = Boolean(ar) || next.phase !== 'ready';
  updateControls();
}
function updateControls() {
  if (!state) return;
  $('#launch').disabled = !hasScene || (state.phase === 'running') || Boolean(ar && (!ready || !markerVisible || !aimed));
  $('#launch span').textContent = state.phase === 'complete' ? 'Repetir experimento' : 'Lanzar neutrón';
  $('#pause').disabled = !hasScene || state.phase !== 'running';
  $('#pause').setAttribute('aria-label', userPaused ? 'Reanudar secuencia' : 'Pausar secuencia');
  $('#pause span').textContent = userPaused ? 'Reanudar' : 'Pausa';
  $('#pause use').setAttribute('href', userPaused ? '#i-play' : '#i-pause');
  $('#reset').disabled = !hasScene || Boolean(ar && !ready);
}
function reset() {
  userPaused = false; lastCount = 0;
  if (ar) ar.command('reset', { mode });
  else lab?.reset(mode);
  updateControls();
}
function launch() {
  if ($('#launch').disabled || modal.open || mode === 'quiz') return;
  if (state.phase === 'complete') {
    reset();
    // In AR, reset must update aim before another launch is accepted.
    if (ar) return;
  }
  if (ar) ar.command('launch');
  else lab?.simulation.launch();
}
function stopAR() {
  ar?.stop(); ar = null; ready = false; markerVisible = false; aimed = false;
  userPaused = false; lastCount = 0;
  $('#ar-container').hidden = true; $('#scene').hidden = false;
  $('#tracking').hidden = true; $('#stage').classList.remove('ar-mode');
  $('#reticle').classList.remove('aimed');
  $('#camera span').textContent = 'Ver en mi espacio';
  $('#view-label').innerHTML = '<span></span> VISTA 3D';
  if (lab) { lab.active = mode !== 'quiz'; if (mode !== 'quiz') lab.reset(mode); }
  hasScene = Boolean(lab);
  userPaused = false; lastCount = 0;
  updateControls();
}
function startAR() {
  modal.close();
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    showCameraError('La cámara necesita una conexión HTTPS y un navegador compatible. Puedes explorar el mismo experimento en 3D.');
    return;
  }
  lab.active = false;
  $('#scene').hidden = true; $('#ar-container').hidden = false;
  $('#stage').classList.add('ar-mode');
  $('#view-label').innerHTML = '<span></span> VISTA AR';
  $('#camera span').textContent = 'Volver a 3D';
  $('#tracking').hidden = false; $('#tracking').textContent = 'Iniciando cámara… Acepta el permiso del navegador.';
  ready = false; markerVisible = false; aimed = false; userPaused = false; lastCount = 0;
  ar = new ARClient($('#ar-container'), {
    mode,
    onState: renderState,
    onTracking: tracking => {
      markerVisible = tracking.visible; aimed = tracking.aimed;
      $('#tracking').textContent = !markerVisible ? 'Marcador no visible. Encuadra HIRO con buena luz; la secuencia espera automáticamente.'
        : aimed ? 'Núcleo alineado. Puedes lanzar el neutrón.' : 'Marcador detectado. Alinea el primer núcleo con el centro de la pantalla.';
      $('#reticle').classList.toggle('aimed', markerVisible && aimed);
      updateControls();
    },
    onError: showCameraError,
    onReady: () => { ready = true; $('#tracking').textContent = 'Cámara preparada. Encuadra el marcador HIRO completo.'; updateControls(); }
  });
  updateControls();
}
function showCameraError(message) {
  stopAR();
  showModal(`<span class="modal-eyebrow">PODEMOS SEGUIR EXPLORANDO</span><h2>La cámara necesita<br>un poco de ayuda.</h2><p>${message}</p><p>Si estás en Google Sites, abre la actividad directamente en una pestaña del navegador.</p><button class="launch-button" id="continue-3d">Continuar en 3D</button><div class="modal-links"><a href="https://framormar.github.io/descubrelab-ar/" target="_blank" rel="noopener">Abrir actividad directamente</a><button class="inline-button" id="retry-camera">Volver a intentar</button></div>`);
  $('#continue-3d').onclick = () => modal.close();
  $('#retry-camera').onclick = startAR;
}
function cameraInstructions() {
  if (ar) { stopAR(); return; }
  showModal(`<span class="modal-eyebrow">TU MESA SE CONVIERTE EN LABORATORIO</span><h2>Lleva el núcleo<br>a tu espacio.</h2><div class="camera-card"><img src="assets/markers/hiro.jpg" alt="Marcador HIRO"><p>Imprime el marcador o muéstralo en otra pantalla.<br><a href="marcador.html" target="_blank" rel="noopener">Abrir marcador imprimible</a></p></div><ol class="instruction-list"><li>Apoya el marcador sobre una superficie con <strong>buena iluminación</strong>.</li><li>Activa la cámara y permite su acceso. Solo se solicita vídeo, nunca micrófono.</li><li>Encuadra el borde negro completo. Acerca el primer núcleo a la mira central y pulsa <strong>«Lanzar neutrón»</strong>.</li></ol><button class="launch-button" id="activate-camera"><svg><use href="#i-camera"/></svg>Activar cámara</button><p class="modal-note">Las imágenes se procesan en tu dispositivo. No se graban, almacenan ni transmiten. Puedes volver al modo 3D en cualquier momento.</p>`);
  $('#activate-camera').onclick = startAR;
}
function help() {
  showModal(`<span class="modal-eyebrow">TU PRIMER EXPERIMENTO</span><h2>Explora.<br>Observa. Conecta.</h2><ol class="instruction-list"><li>Elige <strong>Fisión nuclear</strong> para observar un núcleo o <strong>Reacción en cadena</strong> para seguir una secuencia de siete.</li><li>En 3D puedes arrastrar el modelo antes de empezar. Pulsa <strong>«Lanzar neutrón»</strong> o la barra espaciadora.</li><li>Usa <strong>Pausa</strong> para detener el tiempo y <strong>Reiniciar</strong> para repetir desde el principio.</li><li>Pulsa <strong>«Ver en mi espacio»</strong> para usar la cámara y el marcador HIRO. Si se pierde el marcador, la secuencia espera y continúa al recuperarlo.</li><li>Abre <strong>«Descubre la ciencia»</strong> y termina con <strong>«Ponte a prueba»</strong>.</li></ol><p class="modal-note">Modelo sin escala real. La pantalla completa y la cámara dependen del navegador. Si la cámara no funciona dentro de Google Sites, abre la actividad directamente.</p><div class="modal-links"><a href="marcador.html" target="_blank" rel="noopener">Marcador imprimible</a><a href="docs/guia-aula.html" target="_blank" rel="noopener">Guía para el aula</a><a href="assets/images/qr-actividad.png" download>Descargar QR</a></div><button class="launch-button" id="help-done">Volver al laboratorio</button>`);
  $('#help-done').onclick = () => modal.close();
}
function changeMode(next) {
  if (next === mode) return;
  if (ar) stopAR();
  mode = next;
  document.querySelectorAll('[data-mode]').forEach(el => { const selected = el.dataset.mode === mode; el.classList.toggle('selected', selected); el.setAttribute('aria-pressed', selected); });
  const isQuiz = mode === 'quiz';
  $('.laboratory').hidden = isQuiz; $('#quiz-panel').hidden = !isQuiz;
  if (lab) lab.active = !isQuiz;
  if (isQuiz) { quiz.intro(); $('#quiz-panel h2').setAttribute('tabindex', '-1'); $('#quiz-panel h2').focus({ preventScroll: true }); }
  else {
    $('#experiment-title').innerHTML = mode === 'chain' ? 'Una transformación.<br>Muchas conexiones.' : 'Una pequeña partícula.<br>Una gran transformación.';
    $('#experiment-description').textContent = mode === 'chain' ? 'Sigue cómo los neutrones pueden dar paso a nuevas fisiones.' : 'Lanza un neutrón y observa qué ocurre dentro del núcleo.';
    reset();
  }
}

$('#close-modal').onclick = () => modal.close();
modal.addEventListener('click', e => { if (e.target === modal) { const box = modal.getBoundingClientRect(); if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) modal.close(); } });
$('#help').onclick = help;
$('#science').onclick = () => showModal(scienceHTML);
$('#science-note').onclick = () => showModal(scienceHTML);
$('#camera').onclick = cameraInstructions;
$('#launch').onclick = launch;
$('#reset').onclick = reset;
$('#pause').onclick = () => {
  if (state?.phase !== 'running') return;
  userPaused = !userPaused;
  if (ar) ar.command('pause', { paused: userPaused });
  else lab?.simulation.pause(userPaused);
  renderState(state);
};
$('#sound').onclick = async () => {
  $('#sound').disabled = true;
  const enabled = await audio.toggle();
  $('#sound').disabled = false;
  $('#sound').setAttribute('aria-pressed', enabled);
  $('#sound').setAttribute('aria-label', enabled ? 'Desactivar sonidos' : 'Activar sonidos');
  $('#sound').title = enabled ? 'Desactivar sonidos' : 'Activar sonidos';
  toast(audio.unavailable ? 'El audio no está disponible en esta sesión del navegador.' : enabled ? 'Sonidos activados' : 'Sonidos desactivados');
};
$('#fullscreen').onclick = async () => {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); else toast('Este navegador no permite pantalla completa. Puedes usar la actividad normalmente.'); }
  catch { toast('La pantalla completa no está disponible en este navegador o marco.'); }
};
document.addEventListener('fullscreenchange', () => $('#fullscreen').setAttribute('aria-label', document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'));
document.querySelectorAll('[data-mode]').forEach(el => { el.onclick = () => changeMode(el.dataset.mode); });
document.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat || modal.open || mode === 'quiz') return;
  if (/^(BUTTON|A|INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
  e.preventDefault(); launch();
});
$('#scene').addEventListener('render-error', e => {
  $('#scene-error').textContent = e.detail; $('#scene-error').hidden = false; hasScene = false; updateControls();
});
window.addEventListener('pagehide', () => { ar?.stop(); lab?.dispose(); });
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });

try {
  lab = new LabScene($('#scene'), renderState);
  hasScene = true;
  updateControls();
} catch (error) {
  $('#scene-error').textContent = `No se ha podido iniciar la escena 3D. Comprueba que WebGL está habilitado y recarga la página. ${error.message}`;
  $('#scene-error').hidden = false;
  $('#launch').disabled = true; $('#camera').disabled = true; $('#pause').disabled = true; $('#reset').disabled = true;
}

showModal(`<span class="modal-eyebrow"><svg><use href="#i-atom"/></svg> BIENVENIDO A DESCUBRELAB AR</span><h2>Entra en el núcleo.<br>Despierta tu curiosidad.</h2><p>Descubre la fisión nuclear desde dentro. Lanza un neutrón, observa una transformación y sigue la pista de una reacción en cadena.</p><div class="welcome-tags"><span>Modelos 3D interactivos</span><span>Realidad aumentada</span><span>A tu ritmo</span></div><button class="launch-button" id="begin"><svg><use href="#i-neutron"/></svg>Entrar al laboratorio</button><p class="modal-note">Empieza sin cámara. Si eliges realidad aumentada, te pediremos permiso para activarla. Recomendado para Educación Secundaria.</p>`);
$('#begin').onclick = () => { modal.close(); $('#launch').focus({ preventScroll: true }); };
