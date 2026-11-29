import { GameScene } from './game-scene.js?v=3.0.1';

const $ = selector=>document.querySelector(selector);
export class GameController {
  constructor({audio,onLab,onQuiz,onEnter}) {
    this.audio=audio;this.onLab=onLab;this.onQuiz=onQuiz;this.onEnter=onEnter;this.session=0;
    $('#play-ar').onclick=()=>this.start(true);
    $('#play-3d').onclick=()=>this.start(false);
    $('#game-lab').onclick=()=>{this.stop();this.onLab();};
    $('#game-exit').onclick=()=>this.home();
    $('#game-fire').onclick=()=>this.fire();
    $('#game-pause').onclick=()=>this.setPaused(!this.userPaused);
    $('#game-resume').onclick=()=>this.setPaused(false);
    $('#game-retry').onclick=()=>this.reset();
    $('#game-recenter').onclick=()=>{this.scene?.recenter();this.feedback('Mira centrada. Busca el siguiente núcleo.');};
    $('#game-fullscreen').onclick=()=>this.fullscreen();
    $('#home-help').onclick=()=>this.help();
    $('#game-help').onclick=()=>this.help();
    $('#game-help-close').onclick=()=>this.closeHelp();
    $('#game-help-dialog').addEventListener('cancel',()=>this.closeHelp());
    $('#game-play-again').onclick=()=>this.reset();
    $('#game-evaluate').onclick=()=>{this.stop();this.onQuiz();};
    $('#game-error-3d').onclick=()=>this.start(false);
    $('#game-error-home').onclick=()=>this.home();
    $('#game-loading-cancel').onclick=()=>this.home();
    $('#game-motion').onclick=()=>this.motionGate();
    $('#motion-activate').onclick=()=>this.requestMotion();
    $('#motion-touch').onclick=()=>{this.touchFallback=true;this.scene?.setTouchControl(true);this.activatePlaying();};
    $('#motion-exit').onclick=()=>this.home();
    $('#game-sound').onclick=async()=>{
      $('#game-sound').disabled=true;const enabled=await audio.toggle();$('#game-sound').disabled=false;
      $('#game-sound').setAttribute('aria-pressed',enabled);
      $('#game-sound').setAttribute('aria-label',enabled ? 'Desactivar sonidos del juego':'Activar sonidos del juego');
      $('#sound').setAttribute('aria-pressed',enabled);$('#sound').setAttribute('aria-label',enabled ? 'Desactivar sonidos':'Activar sonidos');
      this.feedback(audio.unavailable ? 'El audio no está disponible en este navegador.' : enabled ? 'Sonido activado':'Sonido desactivado');
    };
    this.visibility=()=>{
      if(!this.scene)return;
      if(document.hidden)this.setPaused(true);
    };
    document.addEventListener('visibilitychange',this.visibility);
    document.addEventListener('keydown',event=>{
      if(!this.scene||$('#game-help-dialog').open)return;
      if(event.code==='Space'&&!event.repeat&&!/^(BUTTON|A|INPUT|SELECT)$/.test(document.activeElement.tagName)){event.preventDefault();this.fire();}
      if(event.code==='KeyP'&&!event.repeat)this.setPaused(!this.userPaused);
    });
    window.addEventListener('pagehide',()=>this.stop());
  }
  setView(view) {
    document.body.classList.remove('home-view','game-view','lab-view');document.body.classList.add(`${view}-view`);
    $('#game-home').hidden=view!=='home';$('#game').hidden=view!=='game';
  }
  async start(cameraMode) {
    this.onEnter?.();
    this.stop();this.setView('game');this.cameraMode=cameraMode;this.userPaused=false;this.gameReady=false;
    this.completed=false;this.orientationReady=false;this.waitingMotion=false;this.touchFallback=!cameraMode;
    const session=this.session;
    $('#game-error').hidden=true;$('#game-results').hidden=true;$('#game-paused').hidden=true;
    $('.game-hud').inert=true;
    $('#game-loading').hidden=false;$('#game-fire').disabled=true;
    $('#game-reticle').classList.remove('locked');$('#game-fire').classList.remove('locked');$('#game-target').hidden=true;
    $('#game-mode-label').textContent=cameraMode ? 'AR · CÁMARA':'ENTRENAMIENTO 3D';
    $('#game-motion-gate').hidden=true;
    $('#game-sound').setAttribute('aria-pressed',this.audio.enabled);
    $('#game-loading p').textContent=cameraMode ? 'Permite el acceso a la cámara para empezar.' : 'Preparando tu misión…';
    this.feedback(cameraMode ? 'Activando tu cámara…':'Arrastra la escena para apuntar.');
    // Ask for sensor permission from its own button, after the camera prompt.
    // Combining the permission and fullscreen requests can hide the next step.
    // The fullscreen request also starts inside the gesture. Failure is handled
    // with a viewport-filling layout, without entering video-only fullscreen.
    const screenReady=this.fullscreen(false);
    try {
      // Finish the browser's display transition before allocating a new GL
      // scene, especially after a denied camera followed by a 3D retry.
      await screenReady;if(session!==this.session)return;
      this.scene=new GameScene($('#game-scene'),{
        cameraMode,onState:state=>this.render(state),
        onRadar:targets=>this.radar(targets),onTarget:label=>{$('#game-target').textContent=label;$('#game-target').hidden=!label;},
        onAim:aimed=>{$('#game-reticle').classList.toggle('locked',aimed);$('#game-fire').classList.toggle('locked',aimed);},
        onEvent:(type,message)=>{
          if(type==='error'){this.error(message);return;}
          if(type==='hit'){
            this.audio.play();$('#game').classList.add('impact');
            clearTimeout(this.impactTimer);this.impactTimer=setTimeout(()=>$('#game').classList.remove('impact'),200);
          }
          if(type==='damage'){
            $('#game').classList.add('damaged');clearTimeout(this.damageTimer);
            this.damageTimer=setTimeout(()=>$('#game').classList.remove('damaged'),450);
          }
          if(type!=='shot'||!message.startsWith('Neutrón'))this.feedback(message);
          if(type==='orientation'){
            this.orientationReady=true;this.touchFallback=false;this.scene?.setTouchControl(false);
            $('#game-aim-method').textContent='Gira el móvil 360° para apuntar · Sin arrastrar';
            if(this.waitingMotion&&this.gameReady)this.activatePlaying();
          }
        }
      });
      // Listening does not bypass permission. It also supports browsers which
      // deliver legacy orientation events without the requestPermission API.
      if(cameraMode)this.scene.useOrientation();
      this.scene.pause(true);
      if(cameraMode){
        if(!isSecureContext||!navigator.mediaDevices?.getUserMedia)throw new Error('Este navegador no permite abrir la cámara aquí. Abre la actividad directamente con HTTPS o juega en 3D.');
        const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
        if(session!==this.session){stream.getTracks().forEach(t=>t.stop());return;}
        this.stream=stream;const video=$('#game-video');video.srcObject=stream;video.muted=true;video.playsInline=true;
        await video.play();
        if(session!==this.session){stream.getTracks().forEach(t=>t.stop());return;}
        video.hidden=false;
        stream.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{if(this.stream===stream)this.error('La cámara se ha desconectado. Puedes volver a activarla o seguir en 3D.');}));
      }
      if(session!==this.session)return;
      this.gameReady=true;$('#game-loading').hidden=true;
      if(cameraMode&&!this.orientationReady)this.motionGate();
      else this.activatePlaying();
    } catch(error){
      if(session!==this.session)return;
      const messages={NotAllowedError:'No hay permiso de cámara. Autorízala en tu navegador o juega en 3D.',NotFoundError:'No se ha encontrado una cámara. Puedes jugar en 3D.',NotReadableError:'La cámara está ocupada. Cierra otras aplicaciones o juega en 3D.'};
      this.error(messages[error.name]||error.message||'No se ha podido iniciar el juego.');
    }
  }
  render(state) {
    this.state=state;$('#game-score').textContent=state.score;$('#game-hits').textContent=state.hits;
    $('#game-lives').textContent=state.lives;$('#game-shots').textContent=state.shots;
    $('#game-progress').style.width=`${state.lives/3*100}%`;
    $('#game-time').textContent=this.duration(state.elapsed);
    $('#game-active').textContent=state.active;
    $('#game-lives-display').classList.toggle('last-life',state.lives===1);
    if(state.phase==='complete'&&!this.completed){
      this.completed=true;$('#game-fire').disabled=true;
      this.resultTimer=setTimeout(()=>this.results(),1600);
    }
  }
  fire() {
    if(!this.gameReady||this.userPaused||this.completed||$('#game-help-dialog').open)return;
    if(this.scene?.fire()){
      $('#game-fire').classList.remove('fired');void $('#game-fire').offsetWidth;$('#game-fire').classList.add('fired');
    }
  }
  feedback(message) {if($('#game-feedback').textContent!==message)$('#game-feedback').textContent=message;}
  setPaused(paused) {
    if(!this.scene||!this.gameReady||this.completed)return;
    if(this.waitingMotion){this.scene.pause(true);return;}
    this.userPaused=paused;this.scene.pause(paused);$('#game-paused').hidden=!paused;
    $('.game-hud').inert=paused;
    $('#game-pause').setAttribute('aria-label',paused?'Reanudar juego':'Pausar juego');
    $('#game-pause use').setAttribute('href',paused?'#i-play':'#i-pause');
    $('#game-fire').disabled=paused;
    if(paused)$('#game-resume').focus({preventScroll:true});
  }
  reset() {
    if(!this.scene)return;
    clearTimeout(this.resultTimer);this.completed=false;this.userPaused=false;
    $('#game-results').hidden=true;$('#game-paused').hidden=true;
    $('.game-hud').inert=false;
    this.scene.reset();this.orientationReady=false;
    if(this.cameraMode&&!this.touchFallback)this.motionGate();else this.activatePlaying();
    this.feedback('Nueva partida. Busca núcleos a tu alrededor.');
    $('#game-fire').focus({preventScroll:true});
  }
  results() {
    if(!this.scene)return;
    this.scene.pause(true);const state=this.scene.round.snapshot;
    $('#game-result-score').textContent=state.score;
    $('#game-result-summary').textContent=`Tres impactos recibidos. Has sobrevivido ${this.duration(state.elapsed)}, destruido ${state.hits} núcleos y realizado ${state.shots} disparos. Precisión: ${state.accuracy} %.`;
    $('#game-results').hidden=false;$('#game-play-again').focus({preventScroll:true});
    $('.game-hud').inert=true;
  }
  help() {
    this.helpPaused=this.userPaused;
    if(this.scene&&!this.completed)this.setPaused(true);
    $('#game-help-dialog').showModal();
  }
  closeHelp() {
    $('#game-help-dialog').close();
    if(this.scene&&!this.completed&&!this.helpPaused)this.setPaused(false);
    else if(this.scene&&this.userPaused)$('#game-resume').focus({preventScroll:true});
  }
  async fullscreen(notify=true) {
    const target=document.documentElement;
    try {
      if(this.fullscreenPending){await this.fullscreenPending;return;}
      if(document.fullscreenElement||document.webkitFullscreenElement){
        if(notify){if(document.fullscreenElement)await document.exitFullscreen();else await document.webkitExitFullscreen?.();}
        return;
      }
      const request=target.requestFullscreen||target.webkitRequestFullscreen;
      if(request){this.fullscreenPending=Promise.resolve(request.call(target));await this.fullscreenPending;}
      else if(notify)this.feedback('El juego ocupa toda la vista disponible. Este navegador no permite ocultar sus barras.');
    }catch{if(notify)this.feedback('El juego sigue ampliado. La pantalla completa depende del navegador.');}
    finally{this.fullscreenPending=null;}
  }
  error(message) {
    this.clearMotionWait();
    this.gameReady=false;this.scene?.pause(true);
    clearTimeout(this.resultTimer);$('#game-results').hidden=true;$('#game-paused').hidden=true;
    this.releaseCamera();$('#game-loading').hidden=true;$('#game-error').hidden=false;
    $('#game-motion-gate').hidden=true;
    $('.game-hud').inert=true;
    $('#game-error-message').textContent=message;$('#game-fire').disabled=true;
    $('#game-error-3d').disabled=!window.AFRAME?.THREE||/motor|gráfic|WebGL/i.test(message);
    $('#game-error-home').focus({preventScroll:true});
  }
  releaseCamera() {
    const stream=this.stream;this.stream=null;stream?.getTracks().forEach(t=>t.stop());
    const video=$('#game-video');video.pause();video.srcObject=null;video.hidden=true;
  }
  stop() {
    this.clearMotionWait();
    this.session++;clearTimeout(this.resultTimer);clearTimeout(this.impactTimer);clearTimeout(this.damageTimer);
    this.releaseCamera();this.scene?.dispose();this.scene=null;this.gameReady=false;
    $('#game-help-dialog').close();$('#game-motion-gate').hidden=true;$('#game').classList.remove('impact','damaged');
  }
  duration(seconds){return `${Math.floor(seconds/60).toString().padStart(2,'0')}:${Math.floor(seconds%60).toString().padStart(2,'0')}`;}
  activatePlaying(){
    if(!this.scene||!this.gameReady)return;
    this.clearMotionWait();
    this.waitingMotion=false;this.userPaused=false;$('#game-motion-gate').hidden=true;$('#game-paused').hidden=true;
    $('.game-hud').inert=false;$('#game-fire').disabled=false;this.scene.pause(false);
    $('#game-pause').setAttribute('aria-label','Pausar juego');$('#game-pause use').setAttribute('href','#i-pause');
    $('#game-aim-method').textContent=this.orientationReady&&!this.touchFallback?'Gira el móvil 360° para apuntar · Sin arrastrar':'Control táctil: arrastra para girar · Espacio para disparar';
    this.feedback('Supervivencia 360°. Destruye núcleos; tres impactos terminan la partida.');
    $('#game-fire').focus({preventScroll:true});
  }
  motionGate(){
    if(!this.scene||!this.gameReady||this.completed)return;
    this.clearMotionWait();
    this.waitingMotion=true;this.orientationReady=false;this.scene.pause(true);this.scene.recenter();this.scene.useOrientation();
    $('#motion-help').open=false;
    $('#motion-status').textContent=typeof window.DeviceOrientationEvent?.requestPermission==='function'
      ? 'Pulsa Activar movimiento y permite el acceso si aparece un aviso. Después gira el móvil.'
      : 'En Android puede no aparecer un aviso de permiso. Gira el móvil; si la mira no responde, comprueba los sensores de movimiento del navegador.';
    $('#game-paused').hidden=true;$('#game-motion-gate').hidden=false;$('.game-hud').inert=true;
    $('#game-fire').disabled=true;$('#motion-activate').focus({preventScroll:true});
    this.waitForMotion();
  }
  clearMotionWait(){
    clearTimeout(this.motionTimer);this.motionAttempt=(this.motionAttempt??0)+1;
    $('#motion-activate').disabled=false;
  }
  waitForMotion(){
    clearTimeout(this.motionTimer);
    const session=this.session,attempt=this.motionAttempt;
    this.motionTimer=setTimeout(()=>{
      if(session!==this.session||attempt!==this.motionAttempt||!this.waitingMotion||this.orientationReady)return;
      $('#motion-status').textContent='No llegan datos de orientación. El navegador puede tener los sensores bloqueados o el equipo puede no disponer de ellos. La partida sigue en pausa. Consulta los pasos de abajo y vuelve a probar.';
      $('#motion-help').open=true;
    },6000);
  }
  async requestMotion(){
    if(!this.scene||!this.waitingMotion)return;
    this.clearMotionWait();
    const session=this.session,attempt=this.motionAttempt;
    this.scene.useOrientation();
    const current=()=>session===this.session&&attempt===this.motionAttempt&&this.waitingMotion;
    try{
      if(!isSecureContext)throw new Error('El movimiento necesita HTTPS. Abre el enlace directo del juego.');
      if(!window.DeviceOrientationEvent)throw new Error('Este equipo no ofrece sensores de orientación.');
      const hasPrompt=typeof DeviceOrientationEvent.requestPermission==='function';
      // This call stays inside the actual click, before any await.
      const pending=hasPrompt?DeviceOrientationEvent.requestPermission():Promise.resolve('granted');
      $('#motion-activate').disabled=true;
      $('#motion-status').textContent=hasPrompt?'Responde al aviso de movimiento del navegador.':'Este navegador no muestra un aviso de permiso. Gira el móvil. En Brave, permite Sensores de movimiento en Configuración de sitios si no responde.';
      const granted=await pending;
      if(!current())return;
      if(granted!=='granted')throw new Error('El navegador ha denegado el movimiento. Revisa los permisos del sitio y vuelve a probar; pulsar el botón no cambia un permiso bloqueado.');
      if(hasPrompt)$('#motion-status').textContent='Permiso concedido. Gira el móvil; esperando datos de orientación antes de empezar.';
      this.waitForMotion();
    }catch(error){
      if(!current())return;
      $('#motion-status').textContent=error.name==='NotAllowedError'?'El navegador no ha autorizado el movimiento. Revisa los permisos del sitio y vuelve a pulsar Activar movimiento.':error.message;
      $('#motion-help').open=true;
    }finally{if(current())$('#motion-activate').disabled=false;}
  }
  radar(targets){
    const dots=$('#game-radar-dots');dots.replaceChildren();
    targets.forEach(target=>{
      const dot=document.createElement('i');dot.className=`radar-dot ${target.kind}`;
      const radius=9+Math.min(1,target.distance)*25;
      dot.style.left=`${38+Math.sin(target.bearing)*radius}px`;dot.style.top=`${38-Math.cos(target.bearing)*radius}px`;
      dots.append(dot);
    });
    const threat=targets.filter(t=>Math.abs(t.bearing)>.65).sort((a,b)=>a.remaining-b.remaining)[0];
    const hint=!threat?'Mira a tu alrededor':Math.abs(threat.bearing)>2.35?'Detrás de ti · gira el móvil':threat.bearing<0?'A tu izquierda':'A tu derecha';
    if($('#game-threat').textContent!==hint)$('#game-threat').textContent=hint;
    $('#game-radar').setAttribute('aria-label',`Radar 360 grados: ${targets.length} núcleos alrededor`);
  }
  home() {
    this.stop();this.setView('home');
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    else if(document.webkitFullscreenElement){try{document.webkitExitFullscreen?.();}catch{}}
    $('#play-ar').focus({preventScroll:true});
  }
}
