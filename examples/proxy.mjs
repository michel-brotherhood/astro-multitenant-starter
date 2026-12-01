import {createServer,request} from 'node:http';
import {pathToFileURL} from 'node:url';

// Local demonstration only: upstream is fixed to loopback, never taken from Host.
export function createDemoProxy(upstreamPort=4321) {
 return createServer((req,res)=>{
  const headers={...req.headers,connection:'close'};
  for(const name of Object.keys(headers)){
   if(name==='forwarded' || name.startsWith('x-forwarded-'))delete headers[name];
  }
  const upstream=request({hostname:'127.0.0.1',port:upstreamPort,method:req.method,path:req.url,headers},response=>{
   res.writeHead(response.statusCode,response.headers);
   response.on('error',()=>res.destroy());
   response.pipe(res);
  });
  upstream.setTimeout(5000,()=>upstream.destroy(new Error('Upstream timeout')));
  upstream.on('error',()=>{
   if(res.headersSent)return res.destroy();
   res.writeHead(502,{'Content-Type':'text/plain','Cache-Control':'no-store'});
   res.end('Demo upstream unavailable');
  });
  req.on('aborted',()=>upstream.destroy());
  req.pipe(upstream);
 });
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 createDemoProxy().listen(8080,'127.0.0.1',()=>console.log('Demo proxy listening on 127.0.0.1:8080; upstream 127.0.0.1:4321'));
}
