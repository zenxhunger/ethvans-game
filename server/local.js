import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {api,MemoryStore} from './api.js';
const handler=api(new MemoryStore());const root=process.cwd();
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,`http://${req.headers.host}`);
    if(url.pathname.startsWith('/api/')){
      let data='';for await(const chunk of req){data+=chunk;if(data.length>4096){res.writeHead(413);res.end();return}}
      const response=await handler(new Request(url,{method:req.method,headers:req.headers,...(req.method!=='GET'?{body:data}:{})}));res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());return;
    }
    let path=url.pathname==='/'?'/index.html':url.pathname;
    if(!(/^\/(index\.html|local\.html|web\/[a-zA-Z0-9._-]+)$/.test(path))){res.writeHead(404);res.end('Not found');return}
    const file=await readFile(resolve(root,'.'+path));const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'}[extname(path)]||'application/octet-stream';res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-cache'});res.end(file);
  }catch{res.writeHead(404);res.end('Not found')}
});
const port=Number(process.env.PORT)||8081;server.listen(port,'0.0.0.0',()=>console.log(`Orbit is ready: http://localhost:${port}`));
