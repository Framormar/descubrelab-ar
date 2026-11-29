import QRCode from 'qrcode';
import { writeFile } from 'node:fs/promises';
const url = 'https://framormar.github.io/descubrelab-ar/';
await QRCode.toFile('assets/images/qr-actividad.png', url, { width: 720, margin: 4, errorCorrectionLevel: 'M', color: { dark:'#09141eff', light:'#ffffffff' } });
await writeFile('assets/images/qr-actividad.svg', await QRCode.toString(url, { type:'svg', margin:4, errorCorrectionLevel:'M' }));
console.log(`QR generado: ${url}`);
