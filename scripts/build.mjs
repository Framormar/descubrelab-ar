import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
const dest = path.resolve('dist');
if (dest !== path.join(process.cwd(), 'dist')) throw new Error('Destino no válido');
await rm(dest, { recursive:true, force:true });
await mkdir(dest, { recursive:true });
for (const entry of ['index.html','ar.html','marcador.html','css','js','assets','docs','.nojekyll']) await cp(entry, path.join(dest, entry), { recursive:true });
console.log('Sitio estático preparado en dist/');
