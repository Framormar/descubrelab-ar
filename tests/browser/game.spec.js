import { test,expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function training(page){
  await page.goto('/');await page.locator('#play-3d').click();
  await expect(page.locator('#game-scene canvas')).toBeVisible();
  await expect(page.locator('#game-fire')).toBeEnabled();
  await expect(page.locator('#game-reticle')).toHaveClass(/locked/);
}
test('La entrada principal es AR y no solicita cámara antes de pulsar',async({page})=>{
  await page.addInitScript(()=>{
    window.__cameraRequests=0;
    if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{window.__cameraRequests++;throw new DOMException('denegado','NotAllowedError');};
  });
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Jugar en AR',exact:true})).toBeVisible();
  await expect(page.locator('#workspace')).toBeHidden();
  expect(await page.evaluate(()=>window.__cameraRequests)).toBe(0);
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(axe.violations).toEqual([]);
});
test('Juego 3D: disparo con impacto, pausa, reinicio y salida',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await training(page);await page.locator('#game-fire').click();
  await expect(page.locator('#game-hits')).toHaveText('1');
  await expect(page.locator('#game-score')).toHaveText('100');
  await expect(page.locator('#game-shots')).toHaveText('1');
  await page.locator('#game-pause').click();
  await expect(page.locator('#game-paused')).toBeVisible();
  const wave=await page.locator('#game-wave').textContent();await page.waitForTimeout(600);
  expect(await page.locator('#game-wave').textContent()).toBe(wave);
  await expect(page.locator('#game-fire')).toBeDisabled();
  await page.locator('#game-retry').click();
  await expect(page.locator('#game-hits')).toHaveText('0');
  await expect(page.locator('#game-shots')).toHaveText('0');
  await page.locator('#game-exit').click();
  await expect(page.locator('#game-home')).toBeVisible();
  await expect(page.locator('#game-scene canvas')).toHaveCount(0);expect(errors).toEqual([]);
});
test('La mira distingue fallos e impactos y puede centrarse de nuevo',async({page})=>{
  await training(page);
  const box=await page.locator('#game-scene').boundingBox();
  await page.mouse.move(box.width/2,box.height/2);await page.mouse.down();
  await page.mouse.move(box.width/2+130,box.height/2,{steps:8});await page.mouse.up();
  await expect(page.locator('#game-reticle')).not.toHaveClass(/locked/);
  await page.locator('#game-fire').click();await expect(page.locator('#game-shots')).toHaveText('1');
  await expect(page.locator('#game-hits')).toHaveText('0');
  await page.locator('#game-recenter').click();
  await expect(page.locator('#game-reticle')).toHaveClass(/locked/);
  await page.waitForTimeout(350);await page.locator('#game-fire').click();
  await expect(page.locator('#game-hits')).toHaveText('1');
});
test('El juego llena móvil vertical y horizontal, incluso sin Fullscreen API',async({page})=>{
  await page.addInitScript(()=>{
    const deny=function(){window.__fullscreenRequested=true;return Promise.reject(new Error('No compatible en prueba'));};
    HTMLElement.prototype.requestFullscreen=deny;HTMLElement.prototype.webkitRequestFullscreen=deny;
  });
  await training(page);
  expect(await page.evaluate(()=>window.__fullscreenRequested)).toBe(true);
  for(const viewport of [{width:360,height:640},{width:390,height:844},{width:844,height:390},{width:1024,height:768}]){
    await page.setViewportSize(viewport);
    const dimensions=await page.locator('#game').evaluate(element=>{const b=element.getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height,iw:innerWidth,ih:innerHeight,scroll:document.documentElement.scrollWidth};});
    expect(dimensions.x).toBe(0);expect(dimensions.y).toBe(0);expect(dimensions.w).toBe(dimensions.iw);expect(dimensions.h).toBe(dimensions.ih);expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.iw+1);
    const button=await page.locator('#game-fire').boundingBox();
    expect(button.height).toBeGreaterThanOrEqual(100);expect(button.x).toBeGreaterThanOrEqual(0);
    expect(button.y+button.height).toBeLessThanOrEqual(dimensions.ih);
  }
  await page.locator('#game-pause').click();
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(axe.violations).toEqual([]);
});
test('Cámara denegada: se puede entrar al mismo juego sin cámara',async({page})=>{
  await page.addInitScript(()=>{if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('denegado','NotAllowedError');};});
  await page.goto('/');await page.locator('#play-ar').click();
  await expect(page.locator('#game-error')).toBeVisible();
  await page.locator('#game-error-3d').click();
  await expect(page.locator('#game-reticle')).toHaveClass(/locked/);
  await page.locator('#game-fire').click();await expect(page.locator('#game-hits')).toHaveText('1');
});
test('La misión finaliza, muestra resultados y permite ir a la evaluación',async({page,browserName})=>{
  test.skip(browserName!=='chromium','Recorrido completo sin disparar verificado una vez en Chromium.');
  test.setTimeout(75000);
  await training(page);
  await expect(page.locator('#game-results')).toBeVisible({timeout:60000});
  await expect(page.locator('#game-result-summary')).toContainText('0 núcleos fragmentados de 10');
  await expect(page.locator('#game-escaped')).toHaveText('10');
  await page.locator('#game-evaluate').click();
  await expect(page.locator('#quiz-start')).toBeVisible();
  await expect(page.locator('#game-scene canvas')).toHaveCount(0);
});
test('AR con vídeo sintético: cámara a pantalla completa y pistas cerradas al salir',async({page,browserName})=>{
  test.skip(browserName!=='chromium','Vídeo y sensores sintéticos se validan en Chromium.');
  await page.addInitScript(()=>{
    window.__streams=[];
    Element.prototype.requestFullscreen=()=>Promise.reject(new Error('La prueba de cámara usa vista completa CSS'));
    Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:()=>Promise.resolve('granted')});
    navigator.mediaDevices.getUserMedia=async constraints=>{
      window.__cameraConstraints=constraints;
      const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;
      const context=canvas.getContext('2d');
      const stream=canvas.captureStream(24);window.__streams.push(stream);
      const draw=()=>{context.fillStyle='#31525e';context.fillRect(0,0,640,480);if(stream.getTracks()[0].readyState==='live')requestAnimationFrame(draw);};draw();
      return stream;
    };
  });
  await page.goto('/');await page.locator('#play-ar').click();
  await expect(page.locator('#game-video')).toBeVisible();
  await expect(page.locator('#game-mode-label')).toHaveText('AR · CÁMARA');
  await expect(page.locator('#game-reticle')).toHaveClass(/locked/);
  await page.evaluate(()=>dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:0,beta:90,gamma:0})));
  await expect(page.locator('#game-feedback')).toContainText('Movimiento activado');
  await page.evaluate(()=>dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:30,beta:90,gamma:0})));
  await expect(page.locator('#game-reticle')).not.toHaveClass(/locked/);
  await page.evaluate(()=>dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:0,beta:90,gamma:0})));
  await expect(page.locator('#game-reticle')).toHaveClass(/locked/);
  await page.locator('#game-fire').click();await expect(page.locator('#game-hits')).toHaveText('1');
  expect(await page.evaluate(()=>window.__cameraConstraints.audio)).toBe(false);
  await page.locator('#game-exit').click();
  await expect.poll(()=>page.evaluate(()=>window.__streams.flatMap(s=>s.getTracks().map(t=>t.readyState)))).toEqual(['ended']);
  await expect(page.locator('#game-video')).toBeHidden();
  // A camera permission accepted after leaving the loading screen must not
  // leave a live camera track in the background.
  await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>{window.__lateCamera=resolve;});});
  await page.locator('#play-ar').click();await expect(page.locator('#game-loading')).toBeVisible();
  await page.locator('#game-loading-cancel').click();
  await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;canvas.getContext('2d').fillRect(0,0,32,32);window.__lateStream=canvas.captureStream(1);window.__lateCamera(window.__lateStream);});
  await expect.poll(()=>page.evaluate(()=>window.__lateStream.getTracks()[0].readyState)).toBe('ended');
  await expect(page.locator('#game-home')).toBeVisible();
});
