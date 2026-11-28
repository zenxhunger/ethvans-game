import {build} from 'vite';
import {sites} from '@openai/sites-vite-plugin';
import {mkdir,cp} from 'node:fs/promises';
await build({configFile:false,plugins:[sites()],build:{ssr:'server/worker.js',outDir:'dist/server',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'index.js',format:'es'}}}});
await mkdir('dist/client',{recursive:true});
for(const file of ['index.html','local.html','web'])await cp(file,`dist/client/${file}`,{recursive:true});
console.log('Built multiplayer Worker and game assets.');
