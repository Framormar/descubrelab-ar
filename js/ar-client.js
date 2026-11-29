export class ARClient {
  constructor(container, { mode, onState, onTracking, onError, onReady }) {
    this.container = container;
    this.frame = document.createElement('iframe');
    this.frame.title = 'Escena de realidad aumentada con marcador HIRO';
    this.frame.allow = 'camera; fullscreen';
    this.frame.src = `ar.html?mode=${encodeURIComponent(mode)}`;
    this.onMessage = event => {
      if (event.origin !== location.origin || event.source !== this.frame.contentWindow || event.data?.source !== 'descubrelab-ar') return;
      const { type, payload } = event.data;
      if (type === 'state') onState(payload);
      if (type === 'tracking') onTracking(payload);
      if (type === 'error') onError(payload);
      if (type === 'ready') { clearTimeout(this.timer); onReady(); }
    };
    window.addEventListener('message', this.onMessage);
    container.append(this.frame);
    this.timer = setTimeout(() => onError('La cámara está tardando en iniciarse. Revisa el aviso de permisos del navegador. Puedes continuar en 3D o volver a intentarlo.'), 45000);
  }
  command(type, payload = {}) { this.frame.contentWindow?.postMessage({ source: 'descubrelab-parent', type, payload }, location.origin); }
  stop() {
    clearTimeout(this.timer);
    this.command('stop');
    window.removeEventListener('message', this.onMessage);
    this.frame.remove();
  }
}
