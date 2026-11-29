import{test,expect}from'@playwright/test';

test.beforeEach(async({page,browserName})=>{
  test.skip(browserName!=='chromium','La matemática 3D con sensores sintéticos se comprueba en Chromium.');
  await page.goto('/');
});

test('El temblor del sensor se atenúa sin impedir giros rápidos ni saltar al cruzar 360°',async({page})=>{
  const result=await page.evaluate(async()=>{
    const{GameScene}=await import('/js/game-scene.js');
    const host=document.createElement('div');host.style.cssText='width:320px;height:320px';document.body.append(host);
    const scene=new GameScene(host,{cameraMode:true});scene.renderer.setAnimationLoop(null);
    const degrees=180/Math.PI,identity=new scene.T.Quaternion();
    const reading=(alpha,beta=90)=>scene.orientationHandler({alpha,beta,gamma:0});
    reading(0);let rawPeak=0,stablePeak=0;
    for(let i=0;i<120;i++){
      reading(0,90+Math.sin(i*Math.PI/2)*.8);scene.updateHeading(1/60);
      rawPeak=Math.max(rawPeak,identity.angleTo(scene.heading)*degrees);
      stablePeak=Math.max(stablePeak,identity.angleTo(scene.stableHeading)*degrees);
    }
    scene.recenter();reading(0);reading(45);
    for(let i=0;i<12;i++)scene.updateHeading(1/60);
    const turnError=scene.stableHeading.angleTo(scene.heading)*degrees;
    scene.stableHeading.identity();for(let i=0;i<20;i++)scene.updateHeading(.01);const highRate=scene.stableHeading.clone();
    scene.stableHeading.identity();for(let i=0;i<4;i++)scene.updateHeading(.05);
    const frameRateError=highRate.angleTo(scene.stableHeading)*degrees;
    scene.recenter();reading(359);reading(0);scene.updateHeading(1/60);
    const wrapAngle=identity.angleTo(scene.heading)*degrees,wrapStep=identity.angleTo(scene.stableHeading)*degrees;
    scene.recenter();const recentered=identity.angleTo(scene.stableHeading)+identity.angleTo(scene.heading);
    scene.dispose();host.remove();return{rawPeak,stablePeak,turnError,frameRateError,wrapAngle,wrapStep,recentered};
  });
  expect(result.rawPeak).toBeGreaterThan(.79);
  expect(result.stablePeak).toBeLessThan(.25);
  expect(result.turnError).toBeLessThan(1.5);
  expect(result.frameRateError).toBeLessThan(.0001);
  expect(result.wrapAngle).toBeCloseTo(1,5);expect(result.wrapStep).toBeLessThan(1);
  expect(result.recentered).toBe(0);
});

test('Los tres tamaños se acercan en línea recta sin oscilación ni giro del núcleo intacto',async({page})=>{
  const samples=await page.evaluate(async()=>{
    const{GameScene}=await import('/js/game-scene.js');
    const host=document.createElement('div');host.style.cssText='width:320px;height:320px';document.body.append(host);
    const scene=new GameScene(host);scene.renderer.setAnimationLoop(null);scene.renderer.render=()=>{};
    const results=[];
    for(const kind of ['normal','large','fast']){
      scene.reset();const descriptor=scene.round.nextSpawn();Object.assign(descriptor,{kind,angle:.35,elevation:.12});scene.spawn(descriptor);
      const target=scene.targets[0],initial=target.start.clone().project(scene.camera),direction=target.start.clone().normalize();
      let maxProjectionDrift=0,maxDirectionDrift=0,maxRotation=0,monotonic=true,distance=Infinity;
      for(let frame=0;frame<90;frame++){
        scene.tick(scene.lastTime+1000/60);
        const position=target.nucleus.group.position,projected=position.clone().project(scene.camera);
        maxProjectionDrift=Math.max(maxProjectionDrift,Math.abs(projected.x-initial.x),Math.abs(projected.y-initial.y));
        maxDirectionDrift=Math.max(maxDirectionDrift,direction.distanceTo(position.clone().normalize()));
        maxRotation=Math.max(maxRotation,Math.abs(target.nucleus.group.rotation.y));
        monotonic&&=position.length()<distance;distance=position.length();
      }
      results.push({kind,maxProjectionDrift,maxDirectionDrift,maxRotation,monotonic});
    }
    scene.dispose();host.remove();return results;
  });
  for(const sample of samples){
    expect(sample.maxProjectionDrift).toBeLessThan(1e-10);expect(sample.maxDirectionDrift).toBeLessThan(1e-10);
    expect(sample.maxRotation).toBe(0);expect(sample.monotonic).toBe(true);
  }
});
