import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer,get} from 'node:http';
import {directHostHandler as handler} from '../server.mjs';
const server=createServer(handler);
let port;
before(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));port=server.address().port;});
after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve));});
function request(host,path='/',extraHeaders={}) {
 return new Promise((resolve,reject)=>{
  get({hostname:'127.0.0.1',port,path,headers:{...extraHeaders,Host:host}},response=>{
   let body='';response.setEncoding('utf8');response.on('data',chunk=>body+=chunk);
   response.on('end',()=>resolve({status:response.statusCode,headers:response.headers,body}));
   response.on('error',reject);
  }).on('error',reject);
 });
}
test('Domínio Alpha retorna sua própria página SSR',async()=>{
 const r=await request('alpha.localhost');assert.equal(r.status,200);assert.match(r.body,/Estúdio Alpha/);assert.doesNotMatch(r.body,/Oficina Beta/);assert.equal(r.headers['cache-control'],'no-store');
});
test('Domínio Beta retorna sua própria página',async()=>{
 const r=await request('beta.localhost');assert.equal(r.status,200);assert.match(r.body,/Oficina Beta/);assert.doesNotMatch(r.body,/Estúdio Alpha/);
});
test('Domínio com maiúsculas e porta explícita',async()=>{const r=await request('ALPHA.localhost:4321');assert.equal(r.status,200);assert.match(r.body,/Estúdio Alpha/);});
test('Domínios desconhecidos e sufixos enganosos são rejeitados',async()=>{
 for(const host of ['unknown.localhost','alpha.localhost.evil.example','localhost','127.0.0.1']){const r=await request(host);assert.equal(r.status,404);assert.equal(r.body,'Domínio não cadastrado');assert.equal(r.headers['cache-control'],'no-store');}
});
test('Rota inexistente retorna 404',async()=>{assert.equal((await request('alpha.localhost','/missing')).status,404);});
test('Requisições concorrentes não compartilham o tenant',async()=>{
 const requests=Array.from({length:24},(_,i)=>i%2?'alpha':'beta');
 const results=await Promise.all(requests.map(id=>request(`${id}.localhost`)));
 results.forEach((r,i)=>{assert.equal(r.status,200);assert.match(r.body,requests[i]==='alpha'?/Estúdio Alpha/:/Oficina Beta/);assert.doesNotMatch(r.body,requests[i]==='alpha'?/Oficina Beta/:/Estúdio Alpha/);});
});

test('Cabeçalhos de encaminhamento não alteram o tenant',async()=>{
 for(const host of ['alpha.localhost','unknown.localhost']){
  const r=await request(host,'/',{'X-Forwarded-Host':'beta.localhost','X-Forwarded-Proto':'https','Forwarded':'host=beta.localhost;proto=https'});
  assert.equal(r.status,host==='alpha.localhost'?200:404);
  assert.doesNotMatch(r.body,/Oficina Beta/);
  assert.equal(r.headers['cache-control'],'no-store');
 }
});
