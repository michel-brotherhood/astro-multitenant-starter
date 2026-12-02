// Dados de demonstração. Em produção, valide a propriedade dos domínios.
export const tenants = Object.freeze([
  Object.freeze({hostname:'alpha.localhost',id:'alpha',name:'Estúdio Alpha',accent:'#2855d9'}),
  Object.freeze({hostname:'beta.localhost',id:'beta',name:'Oficina Beta',accent:'#08775e'}),
]);
const byHost=new Map(tenants.map(tenant=>[tenant.hostname,tenant]));
export function resolveTenant(hostname) {return byHost.get(hostname.toLowerCase());}
