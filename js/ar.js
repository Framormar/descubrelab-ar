import { Simulation } from './simulation.js';

const send = (type, payload = {}) => parent.postMessage({ source: 'descubrelab-ar', type, payload }, location.origin);
let simulation, scene, marker, stream, markerVisible = false, aimed = false, userPaused = false, stopped = false;
const mode = new URLSearchParams(location.search).get('mode') === 'chain' ? 'chain' : 'single';
function stop() {
  stopped = true;
  stream?.getTracks().forEach(track => track.stop());
  document.querySelectorAll('video').forEach(video => video.srcObject?.getTracks().forEach(track => track.stop()));
  simulation?.dispose(); simulation = null;
  scene?.pause();
}
function updatePause() { simulation?.pause(userPaused || !markerVisible || document.hidden); }
function tracking() { send('tracking', { visible: markerVisible, aimed }); }
function cameraError(error) {
  const messages = {
    NotAllowedError: 'No hay permiso para usar la cámara. Autorízala en los ajustes del navegador y vuelve a intentarlo, o continúa en 3D.',
    NotFoundError: 'No se ha encontrado ninguna cámara. Puedes explorar el mismo experimento en 3D.',
    NotReadableError: 'No se puede abrir la cámara. Cierra otras aplicaciones que la estén usando y vuelve a intentarlo.',
    OverconstrainedError: 'La cámara no admite la configuración solicitada. Prueba otro navegador o continúa en 3D.'
  };
  send('error', messages[error?.name] || 'No se ha podido iniciar la cámara. Abre la actividad directamente en un navegador compatible o continúa en 3D.');
}

if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.AFRAME) {
  cameraError({ name: 'NotFoundError' });
} else {
  // Only AR.js requests a stream. Keep the returned tracks solely for cleanup;
  // no frame capture, upload, microphone access, or storage is performed.
  const getUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async constraints => {
    try {
      const result = await getUserMedia(constraints);
      if (stopped) { result.getTracks().forEach(track => track.stop()); throw new Error('Cámara cerrada'); }
      stream = result;
      result.getVideoTracks().forEach(track => track.addEventListener('ended', () => { if (!stopped) send('error', 'Se ha interrumpido la cámara. Vuelve al modo 3D y activa AR de nuevo para reconectarla.'); }));
      return result;
    } catch (error) { if (!stopped) cameraError(error); throw error; }
  };
  AFRAME.registerComponent('lab-simulation', {
    init() {
      marker = this.el;
      simulation = new Simulation(AFRAME.THREE, marker.object3D, {
        mode,
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        lowQuality: navigator.hardwareConcurrency <= 4,
        onChange: state => send('state', state)
      });
      simulation.root.scale.setScalar(.4);
      marker.addEventListener('markerFound', () => { markerVisible = true; updatePause(); tracking(); });
      marker.addEventListener('markerLost', () => { markerVisible = false; aimed = false; updatePause(); tracking(); });
      this.lastAim = 0;
      this.target = new AFRAME.THREE.Vector3();
      updatePause();
    },
    tick(time, delta) {
      if (!simulation || stopped) return;
      // Embedded A-Frame keeps its canvas at the iframe aspect ratio, whereas
      // AR.js crops the camera video. Match their CSS rectangles so tracking,
      // geometry proportions and the central reticle use the same viewport.
      const source = scene.systems.arjs?._arSession?.arSource;
      if (source?.ready && scene.canvas) source.copyElementSizeTo(scene.canvas);
      simulation.update(Math.min(.1, Math.max(0, delta / 1000)));
      if (markerVisible && time - this.lastAim > 120 && scene.camera) {
        this.lastAim = time;
        scene.object3D.updateMatrixWorld(true);
        this.target.copy(simulation.positions[0]);
        simulation.root.localToWorld(this.target);
        this.target.project(scene.camera);
        const rect = scene.canvas.getBoundingClientRect();
        const dx = rect.left + (this.target.x + 1) * rect.width / 2 - innerWidth / 2;
        const dy = rect.top + (1 - this.target.y) * rect.height / 2 - innerHeight / 2;
        const aligned = this.target.z >= -1 && this.target.z <= 1 && Math.hypot(dx, dy) < Math.max(45, Math.min(innerWidth, innerHeight) * .16);
        if (aligned !== aimed) { aimed = aligned; tracking(); }
      }
    },
    remove() { simulation?.dispose(); simulation = null; }
  });
  window.addEventListener('arjs-video-loaded', () => {
    const video = document.querySelector('video');
    if (video) { video.setAttribute('playsinline', ''); video.muted = true; video.play().catch(() => send('error', 'El navegador ha pausado la cámara. Vuelve a activar AR desde el botón de cámara.')); }
    send('ready');
  });
  scene = document.createElement('a-scene');
  scene.setAttribute('embedded', '');
  scene.setAttribute('vr-mode-ui', 'enabled: false');
  scene.setAttribute('xr-mode-ui', 'enabled: false');
  scene.setAttribute('device-orientation-permission-ui', 'enabled: false');
  scene.setAttribute('renderer', 'alpha: true; antialias: false; precision: mediump');
  scene.setAttribute('arjs', 'sourceType: webcam; debugUIEnabled: false; trackingMethod: best; detectionMode: mono; maxDetectionRate: 24; cameraParametersUrl: assets/markers/camera_para.dat; sourceWidth: 640; sourceHeight: 480; canvasWidth: 640; canvasHeight: 480');
  scene.addEventListener('renderstart', () => scene.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)), { once:true });
  scene.innerHTML = `<a-entity light="type: ambient; color: #d9edff; intensity: 1.8"></a-entity><a-entity light="type: directional; color: #ffffff; intensity: 2.5" position="2 4 3"></a-entity><a-marker type="pattern" url="assets/markers/patt.hiro" emitevents="true" smooth="true" smooth-count="5" lab-simulation></a-marker><a-entity camera></a-entity>`;
  document.body.append(scene);
}
window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== parent || event.data?.source !== 'descubrelab-parent') return;
  const { type, payload } = event.data;
  if (type === 'stop') { stop(); return; }
  if (!simulation || stopped) return;
  if (type === 'launch') {
    if (markerVisible && aimed && simulation.model.phase === 'ready') simulation.launch();
    else tracking();
  }
  if (type === 'pause') { userPaused = Boolean(payload.paused); updatePause(); }
  if (type === 'reset') { simulation.reset(payload.mode === 'chain' ? 'chain' : 'single'); userPaused = false; aimed = false; updatePause(); tracking(); }
});
document.addEventListener('visibilitychange', updatePause);
window.addEventListener('pagehide', stop);
