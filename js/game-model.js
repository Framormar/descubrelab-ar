// Arcade rules, not nuclear parameters or a physical reactor model.
export const MAX_DAMAGE = 3;
export const MAX_ACTIVE_TARGETS = 12;
export const SHOT_COOLDOWN = .28;
export const TARGET_TYPES = {
  normal: { label:'ESTÁNDAR', scale:.92, radius:.62, approach:10, distance:12, points:100, neutronRange:7 },
  large: { label:'GRANDE · 3 NEUTRONES', scale:1.65, radius:1.12, approach:15, distance:14, points:250, neutronRange:24 },
  fast: { label:'PEQUEÑO · RÁPIDO', scale:.52, radius:.36, approach:6.5, distance:11, points:150, neutronRange:6 }
};

export function relativeBearing(position, forward) {
  const angle=Math.atan2(position.x,-position.z)-Math.atan2(forward.x,-forward.z);
  return Math.atan2(Math.sin(angle),Math.cos(angle));
}

// First intersection of a swept neutron segment with a target sphere.
export function segmentSphereHit(start,end,center,radius) {
  const x=end.x-start.x,y=end.y-start.y,z=end.z-start.z;
  const fx=start.x-center.x,fy=start.y-center.y,fz=start.z-center.z;
  const c=fx*fx+fy*fy+fz*fz-radius*radius;
  if(c<=0)return 0;
  const a=x*x+y*y+z*z;if(a<1e-12)return null;
  const b=2*(fx*x+fy*y+fz*z),d=b*b-4*a*c;
  if(d<0)return null;
  const t=(-b-Math.sqrt(d))/(2*a);
  return t>=0&&t<=1?t:null;
}

export class GameRound {
  constructor({random=Math.random}={}) { this.random=random;this.reset(); }
  reset() {
    this.elapsed=0;this.endedAt=null;this.spawned=0;this.hits=0;this.damage=0;
    this.shots=0;this.directHits=0;this.score=0;this.streak=0;this.paused=false;
    this.phase='playing';this.lastShot=-Infinity;this.nextSpawnAt=0;
    this.active=new Map();
  }
  advance(dt) {
    if(!Number.isFinite(dt)||dt<0)throw new Error('Tiempo no válido');
    if(!this.paused)this.elapsed+=dt;
  }
  nextSpawn() {
    if(this.paused||this.phase!=='playing'||this.elapsed<this.nextSpawnAt||this.active.size>=MAX_ACTIVE_TARGETS)return null;
    const id=this.spawned++;
    const sample=id===0?1:this.random();
    const kind=id===0?'normal':sample<.34?'fast':sample<.68?'large':'normal';
    const target={id,kind,angle:id===0?0:this.random()*Math.PI*2,elevation:id===0?0:(this.random()-.5)*.45};
    this.active.set(id,target);
    this.nextSpawnAt=this.elapsed+Math.max(1.15,2.6-this.elapsed/180);
    return target;
  }
  fire() {
    if(this.paused||this.phase!=='playing'||this.elapsed-this.lastShot<SHOT_COOLDOWN)return false;
    this.lastShot=this.elapsed;this.shots++;return true;
  }
  resolve(id,hit,chained=false) {
    const target=this.active.get(id);
    if(!target||this.phase!=='playing')return false;
    this.active.delete(id);
    if(hit){this.hits++;if(!chained)this.directHits++;this.streak++;this.score+=TARGET_TYPES[target.kind].points+(chained?50:0);}
    else{this.damage++;this.streak=0;if(this.damage===MAX_DAMAGE){this.phase='complete';this.endedAt=this.elapsed;}}
    return true;
  }
  get snapshot() {
    return {phase:this.phase,paused:this.paused,elapsed:this.endedAt??this.elapsed,hits:this.hits,damage:this.damage,
      lives:Math.max(0,MAX_DAMAGE-this.damage),maxLives:MAX_DAMAGE,score:this.score,shots:this.shots,
      streak:this.streak,spawned:this.spawned,active:this.active.size,
      accuracy:this.shots?Math.round(Math.min(1,this.directHits/this.shots)*100):0};
  }
}
