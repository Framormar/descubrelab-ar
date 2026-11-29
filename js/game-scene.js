import { Nucleus } from './nucleus.js';
import { GameRound, TARGET_TYPES, relativeBearing, segmentSphereHit } from './game-model.js?v=3.0.2';

export class GameScene {
  constructor(container, { onState=()=>{}, onAim=()=>{}, onEvent=()=>{}, onRadar=()=>{}, onTarget=()=>{}, cameraMode=false, random=Math.random }={}) {
    const T = window.AFRAME?.THREE;
    if (!T) throw new Error('El motor 3D no se ha cargado. Recarga la actividad.');
    this.T = T; this.container = container; this.onState = onState; this.onAim = onAim; this.onEvent = onEvent;
    this.round = new GameRound({random}); this.targets=[];this.projectiles=[];
    this.onRadar=onRadar;this.onTarget=onTarget;this.cameraMode=cameraMode;this.touchControl=!cameraMode;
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
    this.heading = new T.Quaternion(); this.stableHeading = new T.Quaternion();
    this.sensorBase = null; this.sensorCurrent = new T.Quaternion();
    this.sensor = false; this.yaw = 0; this.pitch = 0; this.lastTime = performance.now();
    this.slowTime = 0; this.adapted = false; this.lastAim = false;
    this.facing = new T.Vector3(); this.relative = new T.Vector3(); this.look = new T.Euler(0,0,0,'YXZ');
    this.orientationEuler = new T.Euler();
    this.orientationFix = new T.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5));
    this.screenFix = new T.Quaternion(); this.screenAxis = new T.Vector3(0,0,1);
    this.worldUp=new T.Vector3(0,1,0);
    if (!cameraMode) {
      const geometry = new T.BufferGeometry(), stars = [];
      for (let i=0;i<180;i++) { const a=i*2.399963,z=-5-(i%24),r=2+(i%17)*.4; stars.push(Math.cos(a)*r,Math.sin(a)*r,z); }
      geometry.setAttribute('position',new T.Float32BufferAttribute(stars,3));
      this.stars = new T.Points(geometry,new T.PointsMaterial({color:0x84bfc5,size:.025,transparent:true,opacity:.55})); this.scene.add(this.stars);
    }
    this.pointerDown = e => { this.drag = { id:e.pointerId,x:e.clientX,y:e.clientY }; container.setPointerCapture(e.pointerId); };
    this.pointerMove = e => {
      if (!this.touchControl || !this.drag || this.drag.id !== e.pointerId) return;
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
  useOrientation() { if(!this.listening){window.addEventListener('deviceorientation',this.orientationHandler);this.listening=true;} }
  setTouchControl(enabled) { this.touchControl=enabled;this.drag=null; }
  recenter() { this.sensorBase=null; this.heading.identity(); this.stableHeading.identity(); this.yaw=0; this.pitch=0; }
  updateHeading(delta) {
    // Smooth rotations as quaternions, so crossing 0°/360° cannot cause a jump.
    // Ignore tiny hand/sensor tremors while keeping intentional turns responsive.
    const angle=this.stableHeading.angleTo(this.heading),deadZone=Math.PI/900;
    if(angle>deadZone){
      const follow=1-Math.exp(-Math.max(0,delta)/.055);
      this.stableHeading.rotateTowards(this.heading,(angle-deadZone)*follow);
    }
  }
  resize() {
    const {clientWidth:w,clientHeight:h}=this.container;
    if (!w||!h) return;
    this.renderer.setSize(w,h,false); this.camera.aspect=w/h; this.camera.updateProjectionMatrix();
  }
  spawn(descriptor) {
    const {id,kind,angle,elevation}=descriptor,config=TARGET_TYPES[kind];
    // Positions belong to a fixed 360° world, never to the current view.
    const start=new this.T.Vector3(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),-Math.cos(angle)*Math.cos(elevation)).multiplyScalar(config.distance);
    const nucleus = new Nucleus(this.T,this.geometry,this.materials,start.toArray(),config.scale);
    nucleus.parts.forEach(({mesh})=>{mesh.computeBoundingSphere();mesh.frustumCulled=true;});
    const burst = new this.T.Points(this.energyGeometry,this.energyMaterial); burst.visible=false;
    this.scene.add(nucleus.group,burst);
    this.targets.push({id,kind,config,nucleus,burst,start,born:this.round.elapsed,hitAt:null,pending:false,escaped:false,retiredAt:null});
  }
  targetInSight() {
    this.camera.getWorldDirection(this.facing);
    let nearest = null, distance = Infinity;
    for (const target of this.targets) {
      if (target.hitAt!==null || target.pending || target.escaped) continue;
      this.relative.copy(target.nucleus.group.position).sub(this.camera.position);
      const along = this.relative.dot(this.facing);
      const perpendicular = Math.max(0,this.relative.lengthSq()-along*along);
      if (along>0 && along<distance && perpendicular < target.config.radius**2) { nearest=target; distance=along; }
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
    this.onEvent('hit',chained ? '¡Reacción en cadena! Un neutrón ha alcanzado otro núcleo.' : `¡Fisión! +${target.config.points} puntos. Tres neutrones liberados.`);
    const origin=target.nucleus.group.position.clone();
    // Exactly three free-flying neutrons. The central one continues outward,
    // so it can hit a nucleus behind the one just split, even off camera.
    for(const spread of [0,-Math.PI*2/3,Math.PI*2/3]){
      const direction=origin.clone().normalize().applyAxisAngle(this.worldUp,spread);
      direction.y+=Math.sign(spread)*.08;direction.normalize();
      const mesh=new this.T.Mesh(this.shotGeometry,this.shotMaterial);mesh.position.copy(origin);this.scene.add(mesh);
      this.projectiles.push({mesh,secondary:true,direction,speed:8,remaining:target.config.neutronRange,originId:target.id});
    }
    this.emit(true);
  }
  updateProjectiles(dt) {
    for(let i=this.projectiles.length-1;i>=0;i--){
      const shot=this.projectiles[i];
      if(shot.secondary){
        const start=shot.mesh.position.clone(),distance=Math.min(shot.remaining,shot.speed*dt);
        const end=start.clone().addScaledVector(shot.direction,distance);
        let collided=null,first=Infinity;
        for(const target of this.targets){
          if(target.id===shot.originId||target.hitAt!==null||target.escaped)continue;
          const t=segmentSphereHit(start,end,target.nucleus.group.position,target.config.radius+.09);
          if(t!==null&&t<first){first=t;collided=target;}
        }
        shot.mesh.position.copy(end);shot.remaining-=distance;
        if(collided||shot.remaining<=0){this.scene.remove(shot.mesh);this.projectiles.splice(i,1);if(collided)this.impact(collided,true);}
      }else{
        const progress=Math.min(1,(this.round.elapsed-shot.born)/shot.duration);
        shot.mesh.position.lerpVectors(shot.from,shot.target ? shot.target.nucleus.group.position : shot.to,progress);
        if(progress>=1){this.scene.remove(shot.mesh);this.projectiles.splice(i,1);if(shot.target&&!shot.target.escaped)this.impact(shot.target,shot.chained);}
      }
    }
  }
  updateRadar(now) {
    if(now-(this.lastRadar??-Infinity)<120)return;this.lastRadar=now;
    this.camera.getWorldDirection(this.facing);
    const targets=this.targets.filter(t=>t.hitAt===null&&!t.escaped).map(t=>({id:t.id,kind:t.kind,
      bearing:relativeBearing(t.nucleus.group.position,this.facing),distance:t.nucleus.group.position.length()/t.config.distance,
      remaining:Math.max(0,t.config.approach-(this.round.elapsed-t.born))}));
    this.onRadar(targets);
  }
  tick(now) {
    const delta=Math.max(0,(now-this.lastTime)/1000); this.lastTime=now;
    if (document.hidden || this.disposed) return;
    this.look.set(this.pitch,this.yaw,0,'YXZ');
    this.camera.quaternion.setFromEuler(this.look);
    if(this.sensor){this.updateHeading(delta);this.camera.quaternion.premultiply(this.stableHeading);}
    this.camera.updateMatrixWorld(true);
    // Keep arcade pacing close to wall time on slower phones. Visibility and
    // manual pause already stop the clock; bound only long foreground stalls.
    const dt=Math.min(delta,.25); this.round.advance(dt);
    if(!this.round.paused && this.round.phase==='playing') {
      const descriptor=this.round.nextSpawn(); if(descriptor!==null) this.spawn(descriptor);
    }
    const time=this.round.elapsed;
    for(const target of this.targets) {
      if(target.escaped) continue;
      if(target.hitAt===null) {
        const travel=Math.min(1,(time-target.born)/target.config.approach);
        const near=(.65+target.config.radius)/target.config.distance;
        target.nucleus.group.position.copy(target.start).multiplyScalar(1-travel*(1-near));
        // Intact targets only approach along their fixed ray: no decorative
        // rotation or bobbing while the player is trying to line up a shot.
        target.nucleus.update(-1,0,true);
        if(travel>=1 && !target.pending && !this.round.paused) {
          target.escaped=true; target.nucleus.group.visible=false;
          target.retiredAt=time;
          if(this.round.resolve(target.id,false))this.onEvent('damage',`¡Impacto! Te quedan ${this.round.snapshot.lives} de 3 escudos.`);
        }
      } else {
        const age=time-target.hitAt;
        target.nucleus.update(age,time,this.reducedMotion);
        target.burst.visible=age<1.1;
        target.burst.scale.setScalar(this.reducedMotion ? .8 : Math.max(.1,age*2));
        if(age>1.7) { target.nucleus.group.visible=false; target.burst.visible=false; }
      }
    }
    if(!this.round.paused)this.updateProjectiles(dt);
    // Endless play must keep only active objects and short-lived fragments.
    this.targets=this.targets.filter(t=>{
      const expired=t.escaped||t.hitAt!==null&&time-t.hitAt>1.8;
      if(expired){this.scene.remove(t.nucleus.group,t.burst);t.nucleus.dispose();}
      return !expired;
    });
    const target=this.targetInSight(),aimed=Boolean(target);
    if(aimed!==this.lastAim){this.lastAim=aimed;this.onAim(aimed);}
    if(target?.id!==this.lastTarget){this.lastTarget=target?.id;this.onTarget(target?`${target.config.label} · ${target.config.points} PT`:'');}
    this.updateRadar(now);
    this.slowTime=delta>.05 ? this.slowTime+Math.min(delta,.25) : Math.max(0,this.slowTime-.02);
    if(!this.adapted && this.slowTime>1.5){this.adapted=true;this.renderer.setPixelRatio(.65);this.resize();}
    this.renderer.render(this.scene,this.camera); this.emit();
  }
  emit(force=false) {
    const state=this.round.snapshot;
    const key=`${state.phase}:${state.paused}:${state.score}:${state.shots}:${state.damage}:${state.spawned}:${Math.floor(state.elapsed)}`;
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
