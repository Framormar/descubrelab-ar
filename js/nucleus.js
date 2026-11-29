// Both renderers use the SAME Three.js bundled inside our pinned A-Frame build.
export class Nucleus {
  constructor(THREE, geometry, materials, position, scale = 1) {
    this.THREE = THREE;
    this.group = new THREE.Group();
    this.group.position.fromArray(position);
    this.scale = scale;
    this.group.scale.setScalar(scale);
    this.parts = [];
    const points = [];
    // Close-packed spheres, cropped to a ball. Count intentionally simplified.
    for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) {
      const p = new THREE.Vector3(x * .265 + (y % 2) * .132, y * .23, z * .265 + (y % 2) * .08);
      if (p.length() < .59) points.push(p);
    }
    const dummy = new THREE.Object3D();
    for (const side of [-1, 1]) for (let type = 0; type < 2; type++) {
      const subset = points.filter((p, i) => (p.x < 0 ? -1 : 1) === side && i % 2 === type);
      const mesh = new THREE.InstancedMesh(geometry, materials[type], subset.length);
      subset.forEach((p, i) => {
        dummy.position.copy(p);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.parts.push({ mesh, side });
    }
  }
  update(age, idleTime, reducedMotion) {
    const split = age < 0 ? 0 : Math.min(1, age / 1.35);
    const ease = 1 - Math.pow(1 - split, 3);
    this.parts.forEach(({ mesh, side }) => {
      mesh.position.set(side * ease * .78, ease * .13, 0);
      mesh.rotation.z = side * ease * .3;
      mesh.rotation.y = side * ease * .28;
    });
    this.group.rotation.y = reducedMotion ? 0 : Math.sin(idleTime * .25) * .15;
    const pulse = age >= 0 && age < .4 && !reducedMotion ? 1 + Math.sin(age * 8) * .08 : 1;
    this.group.scale.setScalar(this.scale * pulse);
  }
  dispose() { this.parts.forEach(({ mesh }) => mesh.dispose()); }
}
