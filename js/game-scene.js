import { Nucleus } from './nucleus.js';
import { GameRound, APPROACH_TIME } from './game-model.js';

export class GameScene {
  constructor(container, { onState, onAim, onEvent, cameraMode = false }) {
    const T = window.AFRAME?.THREE;
    if (!T) throw new Error('El motor 3D no se ha cargado. Recarga la actividad.');
    this.T = T; this.container = container; this.onState = onState; this.onAim = onAim; this.onEvent = onEvent;
    this.round = new GameRound(); this.targets = []; this.projectiles = []; this.chainMode = false;
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new T.WebGLRenderer({ alpha:true, antialias:false, powerPreference:'low-power' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.4));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    container.append(this.renderer.domElement);
    this.renderer.domElement.setAttribute('role','img');
    this.renderer.domElement.setAttribute('aria-label','Núcleos tridimensionales que se acercan. Apunta con la mira central y dispara un neutrón.');
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(58,1,.05,70);
    this.scene.add(new T.HemisphereLight(0xd9f1ff,0x183b48,2.7));
    const light = new T.DirectionalLight(0xffffff,3); light.position.set(3,4,5); this.scene.add(light);
    this.geometry = new T.SphereGeometry(.151,navigator.hardwareConcurrency <= 4 ? 10 : 14,10);
    this.materials = [new T.MeshStandardMaterial({ color:0xff685f, roughness:.32, metalness:.12, emissive:0x6b110e, emissiveIntensity:.35 }),
      new T.MeshStandardMaterial({ color:0x469fff, roughness:.3, metalness:.12, emissive:0x123969, emissiveIntensity:.4 })];
    this.shotGeometry = new T.SphereGeometry(.055,8,6);
    this.shotMaterial = new T.MeshBasicMaterial({ color:0x9ce8ff });
    this.energyGeometry = new T.BufferGeometry();
    const particles = [];
    for (let i=0;i<28;i++) { const y=1-2*(i+.5)/28, r=Math.sqrt(1-y*y), a=i*2.399963; particles.push(Math.cos(a)*r,y,Math.sin(a)*r); }
    this.energyGeometry.setAttribute('position',new T.Float32BufferAttribute(particles,3));
    this.energyMaterial = new T.PointsMaterial({ color:0x9bffda, size:.08, transparent:true, opacity:.85, depthWrite:false });
    this.heading = new T.Quaternion(); this.sensorBase = null; this.sensorCurrent = new T.Quaternion();
    this.sensor = false; this.yaw = 0; this.pitch = 0; this.lastTime = performance.now();
    this.slowTime = 0; this.adapted = false; this.lastAim = false;
    this.facing = new T.Vector3(); this.relative = new T.Vector3(); this.look = new T.Euler(0,0,0,'YXZ');
    this.orientationEuler = new T.Euler();
    this.orientationFix = new T.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5));
    this.screenFix = new T.Quaternion(); this.screenAxis = new T.Vector3(0,0,1);
    if (!cameraMode) {
      const geometry = new T.BufferGeometry(), stars = [];
      for (let i=0;i<180;i++) { const a=i*2.399963,z=-5-(i%24),r=2+(i%17)*.4; stars.push(Math.cos(a)*r,Math.sin(a)*r,z); }
      geometry.setAttribute('position',new T.Float32BufferAttribute(stars,3));
      this.stars = new T.Points(geometry,new T.PointsMaterial({color:0x84bfc5,size:.025,transparent:true,opacity:.55})); this.scene.add(this.stars);
    }
    this.pointerDown = e => { this.drag = { id:e.pointerId,x:e.clientX,y:e.clientY }; container.setPointerCapture(e.pointerId); };
    this.pointerMove = e => {
      if (!this.drag || this.drag.id !== e.pointerId) return;
      this.yaw -= (e.clientX-this.drag.x)*.004;
      this.pitch = Math.max(-.9,Math.min(.9,this.pitch-(e.clientY-this.drag.y)*.004));
      this.drag.x=e.clientX; this.drag.y=e.clientY;
    };
    this.pointerUp = () => { this.drag = null; };
    container.addEventListener('pointerdown',this.pointerDown); container.addEventListener('pointermove',this.pointerMove);
    container.addEventListener('pointerup',this.pointerUp); container.addEventListener('pointercancel',this.pointerUp);
    this.contextLost = e => { if(this.disposed)return;e.preventDefault(); this.round.paused=true; this.onEvent('error','Se ha interrumpido el motor gráfico. Sal y vuelve a entrar al juego.'); };
    this.renderer.domElement.addEventListener('webglcontextlost',this.contextLost);
    this.orientationHandler = e => {
      if (![e.alpha,e.beta,e.gamma].every(Number.isFinite)) return;
      const rad = Math.PI/180;
      this.orientationEuler.set(e.beta*rad,e.alpha*rad,-e.gamma*rad,'YXZ');
      this.sensorCurrent.setFromEuler(this.orientationEuler).multiply(this.orientationFix);
      this.screenFix.setFromAxisAngle(this.screenAxis,-(screen.orientation?.angle ?? window.orientation ?? 0)*rad);
      this.sensorCurrent.multiply(this.screenFix);
      if (!this.sensorBase) { this.sensorBase=this.sensorCurrent.clone().invert(); this.onEvent('orientation','Movimiento activado. Mueve el móvil para apuntar.'); }
      this.heading.copy(this.sensorBase).multiply(this.sensorCurrent); this.sensor=true;
    };
    this.resizeObserver = new ResizeObserver(()=>this.resize()); this.resizeObserver.observe(container);
    this.resize(); this.emit(true);
    this.renderer.setAnimationLoop(now=>this.tick(now));
  }
  useOrientation() { window.addEventListener('deviceorientation',this.orientationHandler); }
  recenter() { this.sensorBase=null; this.heading.identity(); this.yaw=0; this.pitch=0; }
  resize() {
    const {clientWidth:w,clientHeight:h}=this.container;
    if (!w||!h) return;
    this.renderer.setSize(w,h,false); this.camera.aspect=w/h; this.camera.updateProjectionMatrix();
  }
  spawn(id) {
    // Spawn ahead of the CURRENT view. The first target teaches the reticle;
    // later targets enter from alternate sides, in reachable screen positions.
    const offset = id===0 ? [0,0] : [[-.95,.35],[.85,-.3],[-.5,-.35],[.6,.4]][(id-1)%4];
    const start = new this.T.Vector3(offset[0],offset[1],-10).applyQuaternion(this.camera.quaternion);
    const nucleus = new Nucleus(this.T,this.geometry,this.materials,start.toArray(),.92);
    const burst = new this.T.Points(this.energyGeometry,this.energyMaterial); burst.visible=false;
    this.scene.add(nucleus.group,burst);
    this.targets.push({id,nucleus,burst,start,born:this.round.elapsed,hitAt:null,pending:false,escaped:false,scale:.92});
  }
  targetInSight() {
    this.camera.getWorldDirection(this.facing);
    let nearest = null, distance = Infinity;
    for (const target of this.targets) {
      if (target.hitAt!==null || target.pending || target.escaped) continue;
      this.relative.copy(target.nucleus.group.position).sub(this.camera.position);
      const along = this.relative.dot(this.facing);
      const perpendicular = Math.max(0,this.relative.lengthSq()-along*along);
      if (along>0 && along<distance && perpendicular < .62*.62) { nearest=target; distance=along; }
    }
    return nearest;
  }
  fire() {
    if (!this.round.fire()) return false;
    const target = this.targetInSight();
    if (target) target.pending=true;
    const from = new this.T.Vector3(.22,-.3,-.5).applyQuaternion(this.camera.quaternion);
    const to = target ? target.nucleus.group.position.clone() : new this.T.Vector3(0,0,-14).applyQuaternion(this.camera.quaternion);
    this.addProjectile(from,to,target,.18,false);
    this.onEvent('shot',target ? 'Neutrón en camino…' : 'Ajusta la mira y vuelve a disparar.');
    this.emit(true); return true;
  }
  addProjectile(from,to,target,duration,chained) {
    const mesh = new this.T.Mesh(this.shotGeometry,this.shotMaterial);
    mesh.position.copy(from); this.scene.add(mesh);
    this.projectiles.push({mesh,from:from.clone(),to:to.clone(),target,born:this.round.elapsed,duration,chained});
  }
  impact(target,chained=false) {
    if (!this.round.resolve(target.id,true,chained)) return;
    target.hitAt=this.round.elapsed; target.pending=false;
    target.burst.position.copy(target.nucleus.group.position);
    this.onEvent('hit',chained ? 'Reacción en cadena: un neutrón ha provocado otra fisión.' : '¡Fisión! El núcleo se divide y libera energía y neutrones.');
    const origin=target.nucleus.group.position.clone();
    if (this.chainMode && !chained) {
      // A bounded, explicitly editorial connection to at most two visible nuclei.
      this.targets.filter(t=>t!==target && t.hitAt===null && !t.pending && !t.escaped).slice(0,2).forEach(t=>{
        t.pending=true; this.addProjectile(origin,t.nucleus.group.position,t,.5,true);
      });
    }
    for (const direction of [[-.9,.6,-.6],[.8,.5,-.7],[0,-.8,-.6]]) {
      this.addProjectile(origin,origin.clone().add(new this.T.Vector3(...direction)),null,.65,true);
    }
    this.emit(true);
  }
  tick(now) {
    const delta=Math.max(0,(now-this.lastTime)/1000); this.lastTime=now;
    if (document.hidden || this.disposed) return;
    this.look.set(this.pitch,this.yaw,0,'YXZ');
    this.camera.quaternion.setFromEuler(this.look);
    if(this.sensor) this.camera.quaternion.premultiply(this.heading);
    this.camera.updateMatrixWorld(true);
    // Keep arcade pacing close to wall time on slower phones. Visibility and
    // manual pause already stop the clock; bound only long foreground stalls.
    const dt=Math.min(delta,.25); this.round.advance(dt);
    if(!this.round.paused && this.round.phase==='playing') {
      const id=this.round.nextSpawn(); if(id!==null) this.spawn(id);
    }
    const time=this.round.elapsed;
    for(const target of this.targets) {
      if(target.escaped) continue;
      if(target.hitAt===null) {
        const travel=Math.min(1,(time-target.born)/APPROACH_TIME);
        target.nucleus.group.position.copy(target.start).multiplyScalar(1-travel*.8);
        target.nucleus.update(-1,time,this.reducedMotion);
        if(travel>=1 && !target.pending && !this.round.paused) {
          target.escaped=true; target.nucleus.group.visible=false;
          this.round.resolve(target.id,false); this.onEvent('escape','Se ha escapado un núcleo. Busca el siguiente en la mira.');
        }
      } else {
        const age=time-target.hitAt;
        target.nucleus.update(age,time,this.reducedMotion);
        target.burst.visible=age<1.1;
        target.burst.scale.setScalar(this.reducedMotion ? .8 : Math.max(.1,age*2));
        if(age>1.7) { target.nucleus.group.visible=false; target.burst.visible=false; }
      }
    }
    if(!this.round.paused) {
      for(let i=this.projectiles.length-1;i>=0;i--) {
        const shot=this.projectiles[i], progress=Math.min(1,(time-shot.born)/shot.duration);
        shot.mesh.position.lerpVectors(shot.from,shot.target ? shot.target.nucleus.group.position : shot.to,progress);
        if(progress>=1) {
          this.scene.remove(shot.mesh); this.projectiles.splice(i,1);
          if(shot.target) this.impact(shot.target,shot.chained);
        }
      }
    }
    const aimed=Boolean(this.targetInSight()); if(aimed!==this.lastAim){this.lastAim=aimed;this.onAim(aimed);}
    this.slowTime=delta>.05 ? this.slowTime+Math.min(delta,.25) : Math.max(0,this.slowTime-.02);
    if(!this.adapted && this.slowTime>1.5){this.adapted=true;this.renderer.setPixelRatio(.65);this.resize();}
    this.renderer.render(this.scene,this.camera); this.emit();
  }
  emit(force=false) {
    const state=this.round.snapshot;
    const key=`${state.phase}:${state.paused}:${state.score}:${state.shots}:${state.escaped}:${state.spawned}`;
    if(force||key!==this.signature){this.signature=key;this.onState(state);}
  }
  pause(paused) { this.round.paused=paused; this.emit(true); }
  reset() {
    this.targets.forEach(t=>{this.scene.remove(t.nucleus.group,t.burst);t.nucleus.dispose();});
    this.projectiles.forEach(s=>this.scene.remove(s.mesh));
    this.targets=[];this.projectiles=[];this.round.reset();this.recenter();this.lastTime=performance.now();this.emit(true);
  }
  dispose() {
    this.disposed=true; this.renderer.setAnimationLoop(null); this.resizeObserver.disconnect();
    window.removeEventListener('deviceorientation',this.orientationHandler);
    this.container.removeEventListener('pointerdown',this.pointerDown); this.container.removeEventListener('pointermove',this.pointerMove);
    this.container.removeEventListener('pointerup',this.pointerUp); this.container.removeEventListener('pointercancel',this.pointerUp);
    this.targets.forEach(t=>t.nucleus.dispose());
    for(const geometry of [this.geometry,this.shotGeometry,this.energyGeometry,this.stars?.geometry]) geometry?.dispose();
    [...this.materials,this.shotMaterial,this.energyMaterial,this.stars?.material].forEach(m=>m?.dispose());
    this.renderer.domElement.removeEventListener('webglcontextlost',this.contextLost);
    this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove();this.scene.clear();
  }
}
