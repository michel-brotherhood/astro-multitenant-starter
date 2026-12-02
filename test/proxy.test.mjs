import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer,get} from 'node:http';
import {directHostHandler} from '../server.mjs';
import {createDemoProxy} from '../examples/proxy.mjs';

test('Proxy local preserva o Host e impede a troca de tenant por cabeçalhos',async()=>{
 const backend=createServer(directHostHandler);
 await new Promise(r=>backend.listen(0,'127.0.0.1',r));
 const proxy=createDemoProxy(backend.address().port);
 await new Promise(r=>proxy.listen(0,'127.0.0.1',r));
 try {
  for(const [host,status,label] of [['alpha.localhost',200,'Estúdio Alpha'],['beta.localhost',200,'Oficina Beta'],['unknown.localhost',404,'Domínio não cadastrado']]){
   const result=await new Promise((resolve,reject)=>{
    get({hostname:'127.0.0.1',port:proxy.address().port,headers:{Host:host,'X-Forwarded-Host':'beta.localhost',Forwarded:'host=beta.localhost'}},res=>{
     let body='';res.setEncoding('utf8');res.on('data',c=>body+=c);
     res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}));res.on('error',reject);
    }).on('error',reject);
   });
   assert.equal(result.status,status);assert.ok(result.body.includes(label));
   assert.equal(result.headers['cache-control'],'no-store');
   if(host!=='beta.localhost')assert.ok(!result.body.includes('Oficina Beta'));
  }
 } finally {
  for(const server of [proxy,backend]){server.closeAllConnections();await new Promise(r=>server.close(r));}
 }
});
