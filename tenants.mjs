// Demo data only. A production domain registry must verify domain ownership.
export const tenants = Object.freeze([
  Object.freeze({hostname:'alpha.localhost',id:'alpha',name:'Alpha Studio',accent:'#2855d9'}),
  Object.freeze({hostname:'beta.localhost',id:'beta',name:'Beta Workshop',accent:'#08775e'}),
]);
const byHost=new Map(tenants.map(tenant=>[tenant.hostname,tenant]));
export function resolveTenant(hostname) {return byHost.get(hostname.toLowerCase());}
