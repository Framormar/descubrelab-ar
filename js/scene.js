import { Simulation } from './simulation.js';

export class LabScene {
  constructor(container, onChange) {
    if (!window.AFRAME?.THREE) throw new Error('No se ha podido cargar el motor 3D. Recarga la página.');
    const T = window.AFRAME.THREE;
    this.T = T;
    this.container = container;
    this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    container.append(this.renderer.domElement);
    this.renderer.domElement.setAttribute('aria-label', 'Modelo tridimensional de un núcleo: protones rojos y neutrones azules');
    this.renderer.domElement.setAttribute('role', 'img');
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(42, 1, .1, 80);
    this.scene.add(new T.HemisphereLight(0xd9edff, 0x142840, 2));
    const key = new T.DirectionalLight(0xffffff, 3.2);
    key.position.set(3, 5, 4);
    this.scene.add(key);
    const rim = new T.PointLight(0x53f6d0, 9, 12);
    rim.position.set(-3, 2, -3);
    this.scene.add(rim);
    const floor = new T.GridHelper(18, 36, 0x23545d, 0x14313e);
    floor.material.transparent = true;
    floor.material.opacity = .24;
    floor.position.y = -.22;
    this.scene.add(floor);
    this.decoration = [];
    for (const radius of [1.35, 1.5, 2.4, 3.7]) {
      const geo = new T.RingGeometry(radius, radius + .008, 96);
      const mat = new T.MeshBasicMaterial({ color: 0x66dfcc, transparent: true, opacity: radius < 2 ? .45 : .12, side: T.DoubleSide });
      const ring = new T.Mesh(geo, mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -.21;
      this.scene.add(ring);
      this.decoration.push(ring);
    }
    this.simulation = new Simulation(T, this.scene, {
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      lowQuality: navigator.hardwareConcurrency <= 4,
      onChange
    });
    this.yaw = 0;
    this.dragging = false;
    this.pointerDown = e => { this.dragging = true; this.lastX = e.clientX; this.renderer.domElement.setPointerCapture(e.pointerId); };
    this.pointerMove = e => { if (this.dragging && this.simulation.model.phase === 'ready') { this.yaw += (e.clientX - this.lastX) * .005; this.lastX = e.clientX; this.resize(); } };
    this.pointerUp = () => { this.dragging = false; };
    this.renderer.domElement.addEventListener('pointerdown', this.pointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.pointerMove);
    this.renderer.domElement.addEventListener('pointerup', this.pointerUp);
    this.renderer.domElement.addEventListener('pointercancel', this.pointerUp);
    this.contextLost = e => { e.preventDefault(); container.dispatchEvent(new CustomEvent('render-error', { detail: 'Se ha interrumpido el motor gráfico. Recarga la página para recuperar la escena.' })); };
    this.renderer.domElement.addEventListener('webglcontextlost', this.contextLost);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.last = performance.now();
    this.active = true;
    this.hidden = false;
    this.slowTime = 0;
    this.adapted = false;
    this.visibility = () => { this.hidden = document.hidden; this.last = performance.now(); };
    document.addEventListener('visibilitychange', this.visibility);
    this.renderer.setAnimationLoop(now => {
      const rawDelta = Math.max(0, (now - this.last) / 1000);
      const dt = Math.min(.1, rawDelta);
      this.last = now;
      if (!this.active || this.hidden) return;
      this.slowTime = rawDelta > .045 ? this.slowTime + Math.min(rawDelta, .25) : Math.max(0, this.slowTime - .02);
      if (!this.adapted && this.slowTime > 1.5) {
        this.adapted = true;
        this.renderer.setPixelRatio(.85);
        this.simulation.lowQuality = true;
        this.simulation.bursts.forEach(b => b.geometry.setDrawRange(0, Math.min(18, b.geometry.attributes.position.count)));
        this.resize();
      }
      this.simulation.update(dt);
      this.renderer.render(this.scene, this.camera);
    });
    this.resize();
  }
  resize() {
    const width = this.container.clientWidth, height = this.container.clientHeight;
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    const chain = this.simulation.model.mode === 'chain';
    const distance = (chain ? 8.5 : 6) * Math.max(1, .8 / this.camera.aspect);
    this.camera.position.set(Math.sin(this.yaw) * distance, chain ? 5.6 : 3.1, Math.cos(this.yaw) * distance);
    this.camera.lookAt(0, chain ? .5 : .7, chain ? -.3 : 0);
    this.camera.updateProjectionMatrix();
  }
  reset(mode) { this.simulation.reset(mode); this.yaw = 0; this.resize(); }
  dispose() {
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', this.visibility);
    this.simulation.dispose();
    this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
