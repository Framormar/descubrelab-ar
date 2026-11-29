import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function enter(page) {
  await page.goto('/');
  await page.getByRole('button', { name:'Entrar al laboratorio' }).click();
  await expect(page.locator('#scene canvas')).toBeVisible();
  await expect(page.locator('#launch')).toBeEnabled();
}

test('Escena real, fisión, pausa, reinicio y sin peticiones externas', async ({ page }) => {
  const errors = [], external = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', request => { if (!request.url().startsWith('http://127.0.0.1:4173') && !request.url().startsWith('data:') && !request.url().startsWith('blob:')) external.push(request.url()); });
  await enter(page);
  const scene = await page.locator('#scene canvas').evaluate(canvas => ({ width:canvas.width, height:canvas.height }));
  expect(scene.width).toBeGreaterThan(250); expect(scene.height).toBeGreaterThan(300);
  await page.locator('#launch').click();
  await expect(page.locator('#count')).toHaveText('1');
  await page.locator('#pause').click();
  await expect(page.locator('#pause')).toHaveAttribute('aria-label','Reanudar secuencia');
  const observation = await page.locator('#observation-text').textContent();
  await page.waitForTimeout(600);
  expect(await page.locator('#observation-text').textContent()).toBe(observation);
  await page.locator('#pause').click();
  await expect(page.locator('#launch')).toHaveText(/Repetir experimento/, { timeout:12000 });
  await page.locator('#reset').click();
  await page.locator('#sound').click();
  await expect(page.locator('#toast')).toHaveText(/Sonidos activados|El audio no está disponible/);
  if (await page.locator('#sound').getAttribute('aria-pressed') === 'true') await page.locator('#sound').click();
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#count')).toHaveText('0');
  await expect(page.locator('#launch')).toBeEnabled();
  expect(errors).toEqual([]); expect(external).toEqual([]);
});

test('Geometrías compartidas, fragmentos separados, movimiento reducido y liberación', async ({ page }) => {
  await enter(page);
  const result = await page.evaluate(async () => {
    const { Simulation } = await import('/js/simulation.js');
    const T = AFRAME.THREE, parent = new T.Group();
    const sim = new Simulation(T, parent, { mode:'chain', reducedMotion:true });
    const originalGeometry = sim.geometry;
    let released = 0; originalGeometry.addEventListener('dispose', () => released++);
    const instanced = sim.nuclei.flatMap(n => n.parts.map(p => p.mesh));
    const shared = instanced.every(mesh => mesh.geometry === originalGeometry);
    sim.launch(); sim.update(2);
    const separated = sim.nuclei[0].parts.some(p => Math.abs(p.mesh.position.x) > .5);
    const fixedRotation = sim.nuclei[0].group.rotation.y === 0;
    sim.pause(true); const time = sim.model.elapsed; sim.update(100);
    const frozen = sim.model.elapsed === time;
    for (let i = 0; i < 20; i++) sim.reset(i % 2 ? 'single' : 'chain');
    const reused = sim.geometry === originalGeometry;
    sim.dispose();
    return { shared, separated, fixedRotation, frozen, reused, released, children:parent.children.length };
  });
  expect(result).toEqual({ shared:true, separated:true, fixedRotation:true, frozen:true, reused:true, released:1, children:0 });
});

test('Sin WebGL: error claro y evaluación disponible; inicio accesible', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) { return /webgl/.test(type) ? null : original.call(this, type, ...args); };
  });
  await page.goto('/');
  const result = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
  await page.locator('#begin').click();
  await expect(page.locator('#scene-error')).toContainText('WebGL');
  await expect(page.locator('#launch')).toBeDisabled();
  await page.locator('[data-mode="quiz"]').click();
  await page.locator('#quiz-start').click();
  await page.locator('.quiz-option').first().click();
  await expect(page.locator('.quiz-feedback')).toBeVisible();
});

test('Cadena completa, doble lanzamiento bloqueado y vuelta a modo individual', async ({ page }) => {
  await enter(page);
  await page.locator('[data-mode="chain"]').click();
  await expect(page.locator('#total')).toHaveText('7');
  await page.locator('#launch').click();
  await expect(page.locator('#launch')).toBeDisabled();
  await expect(page.locator('#count')).toHaveText('7', { timeout:25000 });
  await expect(page.locator('#launch')).toHaveText(/Repetir experimento/, { timeout:12000 });
  await page.locator('[data-mode="single"]').click();
  await expect(page.locator('#count')).toHaveText('0');
  await expect(page.locator('#total')).toHaveText('1');
});

test('Cuestionario completo, errores explicados, puntuación y repetición', async ({ page }) => {
  await enter(page);
  await page.locator('[data-mode="quiz"]').click();
  await page.getByRole('button', { name:'Empezar evaluación' }).click();
  const answers = [1,1,2,1,2,0]; // first answer deliberately incorrect
  for (let i = 0; i < answers.length; i++) {
    await page.locator(`.quiz-option[data-index="${answers[i]}"]`).click();
    await expect(page.locator('.quiz-feedback')).toBeVisible();
    if (i === 0) await expect(page.locator('.quiz-feedback')).toContainText('Respuesta correcta');
    await page.locator('#quiz-next').click();
  }
  await expect(page.locator('.score')).toHaveText('5 / 6');
  await expect(page.locator('.review-list li')).toHaveCount(1);
  await page.locator('#quiz-retry').click();
  await expect(page.locator('#quiz-start')).toBeVisible();
});

test('Cámara denegada o no disponible: alternativa 3D sin bloqueo', async ({ page }) => {
  await page.addInitScript(() => {
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Permiso denegado en prueba', 'NotAllowedError'); };
  });
  await enter(page);
  await page.locator('#camera').click();
  await page.locator('#activate-camera').click();
  await expect(page.locator('#modal')).toContainText(/No hay permiso|La cámara necesita una conexión/);
  await page.locator('#continue-3d').click();
  await expect(page.locator('#ar-container iframe')).toHaveCount(0);
  await expect(page.locator('#launch')).toBeEnabled();
  await page.locator('#launch').click();
  await expect(page.locator('#count')).toHaveText('1');
});

test('Recursos, modales, teclado, responsive y accesibilidad', async ({ page }) => {
  await enter(page);
  await page.locator('#help').click();
  await expect(page.getByRole('link', { name:'Marcador imprimible' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('#science').click();
  await expect(page.locator('#modal')).toContainText('E = mc²');
  await page.keyboard.press('Escape');
  await page.locator('#experiment-title').click();
  await page.keyboard.press('Space');
  await expect(page.locator('#count')).toHaveText('1');
  await page.locator('#reset').click();
  const result = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
  for (const width of [360,390,768,1440]) {
    await page.setViewportSize({ width, height:1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    const launch = await page.locator('#launch').boundingBox();
    expect(launch.height).toBeGreaterThanOrEqual(44);
  }
  await page.goto('/marcador.html');
  await expect(page.locator('.marker')).toBeVisible();
  await page.emulateMedia({ media:'print' });
  await expect(page.locator('#print')).toBeHidden();
  await page.goto('/docs/guia-aula.html');
  await expect(page.getByRole('heading', { name:'Integración en Google Sites' })).toBeVisible();
});

test('AR: detección HIRO real sobre vídeo sintético, pérdida, recuperación y cierre', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'La fuente sintética se verifica en Chromium.');
  await page.addInitScript(() => {
    window.__testStreams = [];
    addEventListener('message', event => { if (event.data?.source === 'descubrelab-ar' && event.data.type === 'state') window.__arState = event.data.payload; });
    if (!navigator.mediaDevices) return;
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 480;
      const ctx = canvas.getContext('2d');
      const image = new Image(); image.src = new URL('assets/markers/hiro.jpg', location.href).href;
      await image.decode();
      window.__markerVisible = true;
      window.__markerX = 200;
      window.__markerY = 120;
      const draw = () => {
        ctx.fillStyle = '#fff'; ctx.fillRect(0,0,640,480);
        if (window.__markerVisible) ctx.drawImage(image,window.__markerX,window.__markerY,240,240);
        window.__markerRaf = requestAnimationFrame(draw);
      };
      draw();
      const stream = canvas.captureStream(24);
      parent.__testStreams.push(stream);
      return stream;
    };
  });
  await enter(page);
  await page.locator('#camera').click(); await page.locator('#activate-camera').click();
  await expect(page.locator('#tracking')).toContainText(/Marcador detectado|Núcleo alineado/, { timeout:20000 });
  const frame = page.frames().find(frame => frame.url().includes('/ar.html'));
  // Move the marker image to centre the elevated nucleus. This is camera input,
  // not a fake marker event or transform. All detection and aim are real AR.js.
  for (let i = 0; i < 8 && !(await page.locator('#launch').isEnabled()); i++) {
    await frame.evaluate(() => {
      const scene = document.querySelector('a-scene');
      const point = document.querySelector('a-marker').components['lab-simulation'].target;
      const rect = scene.canvas.getBoundingClientRect();
      const video = document.querySelector('video').getBoundingClientRect();
      const dx = rect.left + (point.x + 1) * rect.width / 2 - innerWidth / 2;
      const dy = rect.top + (1 - point.y) * rect.height / 2 - innerHeight / 2;
      window.__markerX = Math.max(20, Math.min(380, window.__markerX - dx * 640 / video.width * .8));
      window.__markerY = Math.max(20, Math.min(220, window.__markerY - dy * 480 / video.height * .8));
    });
    await page.waitForTimeout(1000);
  }
  await expect(page.locator('#launch')).toBeEnabled({ timeout:10000 });
  await page.locator('#launch').click();
  await expect(page.locator('#count')).toHaveText('1', { timeout:15000 });
  await frame.evaluate(() => { window.__markerVisible = false; });
  await expect(page.locator('#tracking')).toContainText('Marcador no visible');
  const before = await page.evaluate(() => window.__arState.elapsed);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__arState.elapsed)).toBe(before);
  await frame.evaluate(() => { window.__markerVisible = true; });
  await expect(page.locator('#tracking')).toContainText(/Marcador detectado|Núcleo alineado/);
  await page.locator('#camera').click();
  await expect(page.locator('#ar-container iframe')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.__testStreams.flatMap(s => s.getTracks().map(t => t.readyState)))).toEqual(['ended']);
});
