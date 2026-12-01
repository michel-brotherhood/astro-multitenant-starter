import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer,get} from 'node:http';
import {directHostHandler} from '../server.mjs';
import {createDemoProxy} from '../examples/proxy.mjs';

test('local proxy preserves Host and rejects forwarding-based tenant overrides',async()=>{
 const backend=createServer(directHostHandler);
 await new Promise(r=>backend.listen(0,'127.0.0.1',r));
 const proxy=createDemoProxy(backend.address().port);
 await new Promise(r=>proxy.listen(0,'127.0.0.1',r));
 try {
  for(const [host,status,label] of [['alpha.localhost',200,'Alpha Studio'],['beta.localhost',200,'Beta Workshop'],['unknown.localhost',404,'Unknown tenant']]){
   const result=await new Promise((resolve,reject)=>{
    get({hostname:'127.0.0.1',port:proxy.address().port,headers:{Host:host,'X-Forwarded-Host':'beta.localhost',Forwarded:'host=beta.localhost'}},res=>{
     let body='';res.setEncoding('utf8');res.on('data',c=>body+=c);
     res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}));res.on('error',reject);
    }).on('error',reject);
   });
   assert.equal(result.status,status);assert.ok(result.body.includes(label));
   assert.equal(result.headers['cache-control'],'no-store');
   if(host!=='beta.localhost')assert.ok(!result.body.includes('Beta Workshop'));
  }
 } finally {
  for(const server of [proxy,backend]){server.closeAllConnections();await new Promise(r=>server.close(r));}
 }
});
