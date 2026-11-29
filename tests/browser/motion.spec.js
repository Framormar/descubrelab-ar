import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async({page,browserName})=>{
  test.skip(browserName!=='chromium','Los sensores y la cámara sintéticos se comprueban en Chromium.');
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{
    HTMLElement.prototype.requestFullscreen=()=>Promise.reject(new Error('Prueba de vista CSS'));
    Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:undefined});
    navigator.mediaDevices.getUserMedia=async()=>{
      const canvas=document.createElement('canvas');canvas.width=320;canvas.height=240;
      const stream=canvas.captureStream(24),context=canvas.getContext('2d');
      const draw=()=>{context.fillRect(0,0,320,240);if(stream.getTracks()[0].readyState==='live')requestAnimationFrame(draw);};draw();return stream;
    };
  });
});
async function openGate(page){
  await page.goto('/');await page.locator('#play-ar').click();
  await expect(page.locator('#game-motion-gate')).toBeVisible();
}
async function sensor(page){
  await page.evaluate(()=>dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:0,beta:90,gamma:0})));
}

test('Android sin aviso: datos nulos no inician la partida y se explica el bloqueo de Brave',async({page})=>{
  await openGate(page);
  await expect(page.locator('#motion-status')).toContainText('puede no aparecer');
  await page.locator('#motion-activate').click();
  await expect(page.locator('#motion-status')).toContainText('no muestra un aviso');
  await page.evaluate(()=>dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:null,beta:null,gamma:null})));
  await expect(page.locator('#motion-status')).toContainText('No llegan datos',{timeout:12000});
  await expect(page.locator('#motion-help')).toHaveAttribute('open','');
  await expect(page.locator('#motion-help')).toContainText('Sensores de movimiento');
  await expect(page.locator('#game-time')).toHaveText('00:00');
  await expect(page.locator('#game-lives')).toHaveText('3');
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(axe.violations).toEqual([]);
  await sensor(page);await expect(page.locator('#game-motion-gate')).toBeHidden();
  await expect(page.locator('#game-aim-method')).toContainText('Sin arrastrar');
  await page.waitForTimeout(6500);await expect(page.locator('#motion-help')).toHaveAttribute('open','');
  await page.locator('#game-motion').click();
  await expect(page.locator('#motion-status')).not.toContainText('No llegan datos');
  await expect(page.locator('#motion-help')).not.toHaveAttribute('open','');
  await page.locator('#motion-touch').click();await expect(page.locator('#game-fire')).toBeEnabled();
});

test('El permiso nativo solo se pide en el botón específico y permite reintentar tras denegarlo',async({page})=>{
  await page.addInitScript(()=>{
    window.__motionCalls=[];
    Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:()=>{
      window.__motionCalls.push(navigator.userActivation.isActive);
      return Promise.resolve(window.__motionCalls.length===1?'denied':'granted');
    }});
  });
  await openGate(page);expect(await page.evaluate(()=>window.__motionCalls)).toEqual([]);
  await page.locator('#motion-activate').click();
  await expect(page.locator('#motion-status')).toContainText('ha denegado');
  await expect(page.locator('#motion-help')).toHaveAttribute('open','');
  await expect(page.locator('#motion-activate')).toBeEnabled();
  await page.locator('#motion-activate').click();
  await expect(page.locator('#motion-status')).toContainText('Permiso concedido');
  expect(await page.evaluate(()=>window.__motionCalls)).toEqual([true,true]);
  await expect(page.locator('#game-time')).toHaveText('00:00');
  await sensor(page);await expect(page.locator('#game-motion-gate')).toBeHidden();
});

test('Un permiso que termina después de salir no modifica la siguiente partida',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:()=>new Promise(resolve=>{window.__lateMotion=resolve;})}));
  await openGate(page);await page.locator('#motion-activate').click();
  await expect(page.locator('#motion-activate')).toBeDisabled();
  await page.locator('#motion-exit').click();
  await page.locator('#play-3d').click();await expect(page.locator('#game-fire')).toBeEnabled();
  const status=await page.locator('#motion-status').textContent();
  await page.evaluate(()=>window.__lateMotion('denied'));
  await expect(page.locator('#motion-status')).toHaveText(status);
  await expect(page.locator('#game-motion-gate')).toBeHidden();
});
