import { Sequence, POSITIONS, IMPACTS, PARENTS } from './model.js';
import { Nucleus } from './nucleus.js';

export class Simulation {
  constructor(THREE, parent, { mode = 'single', reducedMotion = false, lowQuality = false, onChange = () => {} } = {}) {
    this.T = THREE;
    this.parent = parent;
    this.onChange = onChange;
    this.reducedMotion = reducedMotion;
    this.lowQuality = lowQuality;
    this.model = new Sequence(mode);
    this.root = new THREE.Group();
    parent.add(this.root);
    this.geometry = new THREE.SphereGeometry(.151, lowQuality ? 10 : 16, lowQuality ? 8 : 12);
    this.materials = [new THREE.MeshStandardMaterial({ color: 0xff625f, roughness: .3, metalness: .12, emissive: 0x70100e, emissiveIntensity: .3 }),
      new THREE.MeshStandardMaterial({ color: 0x459bff, roughness: .28, metalness: .18, emissive: 0x093271, emissiveIntensity: .4 })];
    this.neutronMaterial = new THREE.MeshStandardMaterial({ color: 0x7bc4ff, emissive: 0x2785ed, emissiveIntensity: .7, roughness: .3 });
    this.energyMaterial = new THREE.PointsMaterial({ color: 0x89ffe1, size: .075, transparent: true, opacity: .8, depthWrite: false });
    this.reset(mode);
  }
  reset(mode = this.model.mode) {
    this.clear();
    this.model.reset(mode);
    this.nuclei = [];
    this.neutrons = [];
    this.bursts = [];
    const chain = mode === 'chain';
    const positions = chain ? POSITIONS : [[0, .9, 0]];
    this.positions = positions.map(p => new this.T.Vector3(...p));
    positions.forEach(p => {
      const nucleus = new Nucleus(this.T, this.geometry, this.materials, p, chain ? .72 : 1.4);
      this.root.add(nucleus.group);
      this.nuclei.push(nucleus);
      const geometry = new this.T.BufferGeometry();
      const count = this.lowQuality ? 18 : 40;
      geometry.setAttribute('position', new this.T.Float32BufferAttribute(new Float32Array(count * 3), 3));
      const points = new this.T.Points(geometry, this.energyMaterial);
      points.position.fromArray(p);
      points.visible = false;
      this.root.add(points);
      this.bursts.push(points);
    });
    // One incoming neutron, six scheduled transfers, and symbolic escaping ones.
    this.addNeutron(new this.T.Vector3(0, 2.3, 4.5), this.positions[0], 0, IMPACTS[0]);
    if (chain) for (let i = 1; i < positions.length; i++) {
      this.addNeutron(this.positions[PARENTS[i]], this.positions[i], IMPACTS[PARENTS[i]], IMPACTS[i]);
    }
    this.positions.forEach((p, i) => {
      const dirs = chain ? [[0, 1.2, .5]] : [[-2, .8, .7], [1.8, 1, -.6], [.5, 1.9, -1.2]];
      dirs.forEach(dir => this.addNeutron(p, p.clone().add(new this.T.Vector3(...dir)), IMPACTS[i], IMPACTS[i] + 1.8));
    });
    this.lastSignature = '';
    this.idleTime = 0;
    this.update(0);
  }
  addNeutron(from, to, start, end) {
    const mesh = new this.T.Mesh(this.geometry, this.neutronMaterial);
    mesh.scale.setScalar(.63);
    mesh.visible = false;
    this.root.add(mesh);
    this.neutrons.push({ mesh, from, to, start, end });
  }
  launch() { const ok = this.model.launch(); this.emit(); return ok; }
  pause(paused) { this.model.paused = paused; this.emit(); }
  update(dt) {
    const state = this.model.advance(dt);
    if (!state.paused && state.phase !== 'complete') this.idleTime += dt;
    const t = state.elapsed;
    this.nuclei.forEach((nucleus, i) => nucleus.update(t - IMPACTS[i], this.idleTime, this.reducedMotion));
    this.neutrons.forEach(n => {
      n.mesh.visible = state.phase !== 'ready' && t >= n.start && t < n.end;
      n.mesh.position.lerpVectors(n.from, n.to, Math.max(0, Math.min(1, (t - n.start) / (n.end - n.start))));
    });
    this.bursts.forEach((burst, i) => {
      const age = t - IMPACTS[i];
      burst.visible = age >= 0 && age < 1.8;
      if (!burst.visible) return;
      const attr = burst.geometry.attributes.position;
      for (let j = 0; j < attr.count; j++) {
        const theta = j * 2.399963;
        const y = 1 - 2 * (j + .5) / attr.count;
        const radius = Math.sqrt(1 - y * y);
        const distance = this.reducedMotion ? .65 : .2 + age * 1.25;
        attr.setXYZ(j, Math.cos(theta) * radius * distance, y * distance, Math.sin(theta) * radius * distance);
      }
      attr.needsUpdate = true;
    });
    this.emit();
    return state;
  }
  emit() {
    const state = this.model.snapshot;
    const signature = `${state.phase}:${state.paused}:${state.count}:${Math.floor(state.progress * 100)}`;
    if (signature !== this.lastSignature) { this.lastSignature = signature; this.onChange(state); }
  }
  clear() {
    this.nuclei?.forEach(n => n.dispose());
    this.bursts?.forEach(b => b.geometry.dispose());
    this.root.clear();
  }
  dispose() {
    this.clear();
    this.geometry.dispose();
    this.materials.forEach(m => m.dispose());
    this.neutronMaterial.dispose();
    this.energyMaterial.dispose();
    this.parent.remove(this.root);
  }
}
