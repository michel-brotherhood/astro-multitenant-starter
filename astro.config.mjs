import {defineConfig} from 'astro/config';
import node from '@astrojs/node';
import {tenants} from './tenants.mjs';

export default defineConfig({
  output:'server',
  adapter:node({mode:'middleware'}),
  security:{allowedDomains:tenants.map(({hostname})=>({hostname}))},
});
