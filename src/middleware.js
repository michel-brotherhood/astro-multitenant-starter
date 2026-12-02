import {defineMiddleware} from 'astro:middleware';
import {resolveTenant} from '../tenants.mjs';

export const onRequest=defineMiddleware(async (context,next)=>{
  const tenant=resolveTenant(context.url.hostname);
  if(!tenant)return new Response('Domínio não cadastrado',{status:404,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});
  context.locals.tenant=tenant;
  const response=await next();
  // Evita que um cache compartilhado misture respostas de tenants distintos.
  response.headers.set('Cache-Control','no-store');
  return response;
});
