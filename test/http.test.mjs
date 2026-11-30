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
test('Alpha domain resolves its own SSR response',async()=>{
 const r=await request('alpha.localhost');assert.equal(r.status,200);assert.match(r.body,/Alpha Studio/);assert.doesNotMatch(r.body,/Beta Workshop/);assert.equal(r.headers['cache-control'],'no-store');
});
test('Beta resolves independently',async()=>{
 const r=await request('beta.localhost');assert.equal(r.status,200);assert.match(r.body,/Beta Workshop/);assert.doesNotMatch(r.body,/Alpha Studio/);
});
test('case-insensitive domain and explicit port',async()=>{const r=await request('ALPHA.localhost:4321');assert.equal(r.status,200);assert.match(r.body,/Alpha Studio/);});
test('unknown and deceptive suffixes fail closed',async()=>{
 for(const host of ['unknown.localhost','alpha.localhost.evil.example','localhost','127.0.0.1']){const r=await request(host);assert.equal(r.status,404);assert.equal(r.body,'Unknown tenant');assert.equal(r.headers['cache-control'],'no-store');}
});
test('missing route stays 404',async()=>{assert.equal((await request('alpha.localhost','/missing')).status,404);});
test('concurrent requests do not share request-local tenant state',async()=>{
 const requests=Array.from({length:24},(_,i)=>i%2?'alpha':'beta');
 const results=await Promise.all(requests.map(id=>request(`${id}.localhost`)));
 results.forEach((r,i)=>{assert.equal(r.status,200);assert.match(r.body,requests[i]==='alpha'?/Alpha Studio/:/Beta Workshop/);assert.doesNotMatch(r.body,requests[i]==='alpha'?/Beta Workshop/:/Alpha Studio/);});
});

test('client forwarding headers cannot switch tenants',async()=>{
 for(const host of ['alpha.localhost','unknown.localhost']){
  const r=await request(host,'/',{'X-Forwarded-Host':'beta.localhost','X-Forwarded-Proto':'https','Forwarded':'host=beta.localhost;proto=https'});
  assert.equal(r.status,host==='alpha.localhost'?200:404);
  assert.doesNotMatch(r.body,/Beta Workshop/);
  assert.equal(r.headers['cache-control'],'no-store');
 }
});
