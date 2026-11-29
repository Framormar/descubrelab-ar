import { readFile, writeFile } from 'node:fs/promises';
// A-Frame 1.6.0 automatically starts a legacy Cardboard/WebVR polyfill on iOS,
// which downloads an unused device database and reads a stored viewer profile.
// This app uses neither Cardboard nor WebVR. Disable just that initialization.
const file = 'assets/vendor/aframe-1.6.0.min.js';
const original = 'window.webvrpolyfill=new r(s)';
const replacement = 'window.webvrpolyfill=void 0/*DescubreLab: no legacy WebVR*/';
const source = await readFile(file, 'utf8');
if (source.includes(replacement)) console.log('Parche WebVR ya aplicado.');
else {
  if (source.split(original).length !== 2) throw new Error('La versión A-Frame no coincide con el parche verificado.');
  await writeFile(file, source.replace(original, replacement));
  console.log('Inicialización WebVR desactivada. Three.js y A-Frame conservados.');
}
