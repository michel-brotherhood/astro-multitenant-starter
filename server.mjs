import {createServer} from 'node:http';
import {handler} from './dist/server/entry.mjs';
const port=Number(process.env.PORT||4321);
const host=process.env.HOST||'127.0.0.1';
export function directHostHandler(req,res) {
 // Aceita apenas o Host original, inclusive atrás de um proxy que o preserve.
 for (const name of Object.keys(req.headers)) {
  if(name==='forwarded' || name.startsWith('x-forwarded-')) delete req.headers[name];
 }
 return handler(req,res);
}
const server=createServer(directHostHandler);
if (process.argv[1] && import.meta.url===new URL(process.argv[1],'file:').href) server.listen(port,host,()=>console.log(`Servidor Astro em ${host}:${port}`));
