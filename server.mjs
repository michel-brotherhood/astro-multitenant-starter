import {createServer} from 'node:http';
import {handler} from './dist/server/entry.mjs';
const port=Number(process.env.PORT||4321);
const host=process.env.HOST||'127.0.0.1';
const server=createServer(handler);
server.listen(port,host,()=>console.log(`Astro tenants listening on ${host}:${port}`));
