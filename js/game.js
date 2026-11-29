import { GameScene } from './game-scene.js';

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
    $('#game-chain').onclick=()=>{
      if(!this.scene)return;
      this.scene.chainMode=!this.scene.chainMode;
      $('#game-chain').setAttribute('aria-pressed',this.scene.chainMode);
      this.feedback(this.scene.chainMode ? 'Cadena activada: los neutrones pueden conectar hasta dos núcleos visibles.' : 'Fisión individual activada.');
    };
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
    this.completed=false;this.orientationReady=false;
    const session=this.session;
    $('#game-error').hidden=true;$('#game-results').hidden=true;$('#game-paused').hidden=true;
    $('.game-hud').inert=true;
    $('#game-loading').hidden=false;$('#game-fire').disabled=true;
    $('#game-mode-label').textContent=cameraMode ? 'AR · CÁMARA':'ENTRENAMIENTO 3D';
    $('#game-chain').setAttribute('aria-pressed','false');
    $('#game-sound').setAttribute('aria-pressed',this.audio.enabled);
    $('#game-loading p').textContent=cameraMode ? 'Permite el acceso a la cámara para empezar.' : 'Preparando tu misión…';
    this.feedback(cameraMode ? 'Activando tu cámara…':'Arrastra la escena para apuntar.');
    // Call permission APIs during the click, before awaiting camera access.
    let orientation=Promise.resolve(false);
    if(cameraMode&&window.DeviceOrientationEvent){
      try { orientation=typeof DeviceOrientationEvent.requestPermission==='function'
        ? DeviceOrientationEvent.requestPermission().then(value=>value==='granted').catch(()=>false)
        : Promise.resolve(true); } catch { orientation=Promise.resolve(false); }
    }
    // The fullscreen request also starts inside the gesture. Failure is handled
    // with a viewport-filling layout, without entering video-only fullscreen.
    this.fullscreen(false);
    try {
      this.scene=new GameScene($('#game-scene'),{
        cameraMode,onState:state=>this.render(state),
        onAim:aimed=>{$('#game-reticle').classList.toggle('locked',aimed);$('#game-fire').classList.toggle('locked',aimed);},
        onEvent:(type,message)=>{
          if(type==='error'){this.error(message);return;}
          if(type==='hit'){
            this.audio.play();$('#game').classList.add('impact');
            clearTimeout(this.impactTimer);this.impactTimer=setTimeout(()=>$('#game').classList.remove('impact'),200);
          }
          if(type!=='shot'||!message.startsWith('Neutrón'))this.feedback(message);
          if(type==='orientation'){this.orientationReady=true;$('#game-aim-method').textContent='Mueve el móvil · También puedes arrastrar';}
        }
      });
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
        // Sensor permission may remain pending; camera/touch play can proceed.
        orientation.then(allowed=>{
          if(session!==this.session)return;
          if(allowed)this.scene?.useOrientation();
          else $('#game-aim-method').textContent='Arrastra con el dedo para apuntar';
        });
      }
      if(session!==this.session)return;
      this.gameReady=true;$('#game-loading').hidden=true;$('#game-fire').disabled=false;
      $('.game-hud').inert=false;
      $('#game-aim-method').textContent=cameraMode ? 'Mueve el móvil o arrastra para apuntar':'Arrastra para apuntar · Espacio para disparar';
      this.scene.pause(false);this.feedback('Los núcleos se acercan. Alinea uno con la mira y dispara.');
      $('#game-fire').focus({preventScroll:true});
    } catch(error){
      if(session!==this.session)return;
      const messages={NotAllowedError:'No hay permiso de cámara. Autorízala en tu navegador o juega en 3D.',NotFoundError:'No se ha encontrado una cámara. Puedes jugar en 3D.',NotReadableError:'La cámara está ocupada. Cierra otras aplicaciones o juega en 3D.'};
      this.error(messages[error.name]||error.message||'No se ha podido iniciar el juego.');
    }
  }
  render(state) {
    this.state=state;$('#game-score').textContent=state.score;$('#game-hits').textContent=state.hits;
    $('#game-escaped').textContent=state.escaped;$('#game-shots').textContent=state.shots;
    $('#game-progress').style.width=`${(state.hits+state.escaped)/state.total*100}%`;
    $('#game-wave').textContent=`${Math.min(state.spawned,state.total)} / ${state.total}`;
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
    this.scene.reset();$('#game-fire').disabled=false;this.feedback('Nueva misión. Apunta al primer núcleo y dispara.');
    $('#game-fire').focus({preventScroll:true});
  }
  results() {
    if(!this.scene)return;
    this.scene.pause(true);const state=this.scene.round.snapshot;
    $('#game-result-score').textContent=state.score;
    $('#game-result-summary').textContent=`${state.hits} núcleos fragmentados de ${state.total}. ${state.shots} disparos. Precisión: ${state.accuracy} %.`;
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
      if(document.fullscreenElement||document.webkitFullscreenElement){
        if(notify){if(document.fullscreenElement)await document.exitFullscreen();else await document.webkitExitFullscreen?.();}
        return;
      }
      const request=target.requestFullscreen||target.webkitRequestFullscreen;
      if(request)await request.call(target);
      else if(notify)this.feedback('El juego ocupa toda la vista disponible. Este navegador no permite ocultar sus barras.');
    }catch{if(notify)this.feedback('El juego sigue ampliado. La pantalla completa depende del navegador.');}
  }
  error(message) {
    this.gameReady=false;this.scene?.pause(true);
    clearTimeout(this.resultTimer);$('#game-results').hidden=true;$('#game-paused').hidden=true;
    this.releaseCamera();$('#game-loading').hidden=true;$('#game-error').hidden=false;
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
    this.session++;clearTimeout(this.resultTimer);clearTimeout(this.impactTimer);
    this.releaseCamera();this.scene?.dispose();this.scene=null;this.gameReady=false;
    $('#game-help-dialog').close();$('#game').classList.remove('impact');
  }
  home() {
    this.stop();this.setView('home');
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    else if(document.webkitFullscreenElement){try{document.webkitExitFullscreen?.();}catch{}}
    $('#play-ar').focus({preventScroll:true});
  }
}
