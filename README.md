# Astro Multitenant Starter

A small, tested example of serving two domains from one Astro SSR application. Built by Michel Brotherhood. Independent example, not an official Astro project.

The domain selects a record from a server-side registry. Middleware puts it in request-local state and the page renders the corresponding name and theme. Unregistered domains receive 404. No database, accounts, analytics or paid services are included.

## Run

Requires Node.js 22.12+ (or Node 24).

```sh
npm ci
npm test
npm start
```

After starting, test the production server from another terminal:

```sh
curl -H 'Host: alpha.localhost' http://127.0.0.1:4321/
curl -H 'Host: beta.localhost' http://127.0.0.1:4321/
curl -i -H 'Host: unknown.localhost' http://127.0.0.1:4321/
```

You can also open http://alpha.localhost:4321 and http://beta.localhost:4321 in a browser that resolves localhost subdomains. `npm run dev` starts Astro's development server; the automated acceptance tests target the built production handler.

## How it fits together

| File | Purpose |
|---|---|
| `tenants.mjs` | Demo domain registry and resolver |
| `astro.config.mjs` | Node adapter, SSR and allowed domains derived from that registry |
| `src/middleware.js` | Resolve tenant per request, reject unknown domains, disable response caching |
| `src/pages/index.astro` | Render request-local tenant data |
| `server.mjs` | Serve the adapter's middleware handler with Node HTTP |
| `test/http.test.mjs` | Exercise the built handler over HTTP, including concurrent requests |

Versions are pinned in package.json and package-lock.json. On this Astro/Node adapter version, the allowed-domain configuration matters: untrusted hostnames do not become the request URL hostname. The registry and allowed-domain list share one source to avoid configuration drift.

## Direct Host trust boundary

The demo server removes `Forwarded` and all `X-Forwarded-*` headers before invoking Astro. Tenant selection uses the original HTTP Host. A local or deployed proxy must preserve that Host; forwarding-only host rewrites are intentionally unsupported. This prevents client forwarding headers from overriding Alpha with Beta, but does not authenticate users or domain ownership.

The HTTP suite exercises this same server handler with spoofed forwarding headers for registered and unknown hosts. A runnable local proxy is included below.

## Local reverse proxy

Build and start the app with `npm run build && npm start` (default port 4321). In another terminal run:

```sh
node examples/proxy.mjs
```

Then exercise the proxy without DNS changes:

```sh
curl -H 'Host: alpha.localhost' http://127.0.0.1:8080/
curl -H 'Host: beta.localhost' http://127.0.0.1:8080/
curl -i -H 'Host: unknown.localhost' -H 'X-Forwarded-Host: beta.localhost' http://127.0.0.1:8080/
curl -H 'Host: alpha.localhost' -H 'X-Forwarded-Host: beta.localhost' http://127.0.0.1:8080/
```

Expect Alpha, Beta, 404, and Alpha respectively, all with `Cache-Control: no-store`. The proxy preserves Host, strips Forwarded/X-Forwarded-* and forwards only to a fixed loopback upstream. The app strips these headers again. Neither layer caches responses. Both listeners bind to loopback by default. This is a plain HTTP local demonstration, not a production proxy: TLS, upgrades, comprehensive hop-by-hop header handling and public exposure are outside its scope. Host routing still does not authenticate a user.

`npm test` runs these scenarios over a real local proxy and production Astro handler using ephemeral ports.

## Production boundaries

This demonstrates host-based routing, not a complete secure SaaS platform. To use real customer domains:

- Verify ownership before registering domains and arranging DNS/TLS.
- Point every approved domain at the same reverse proxy. Preserve the intended host and strip/replace client-supplied forwarding headers at that trusted proxy. A domain allowlist does not authenticate a proxy or user.
- Add actual domains to the registry and rebuild. Runtime onboarding of arbitrary domains is not implemented.
- Scope every database query, permission check, storage path and cache key to the authenticated tenant. This demo has no customer data and makes no database-isolation claim.
- Keep response caching disabled until the cache is explicitly partitioned by tenant and user access.
- This small server renders application routes. Static files and a production CDN/static-server configuration are not included.

`HOST` defaults to `127.0.0.1`; an operator can set `HOST=0.0.0.0` behind their configured proxy/container network. `PORT` defaults to 4321. No deployment is performed by this repository.

## Validation

`npm test` builds the app and checks Alpha, Beta, mixed-case hosts, unknown domains, deceptive suffixes, missing routes, cache headers and 24 interleaved requests. CI runs the same production HTTP tests on Node 22 and 24. It does not test public DNS, certificates or a deployed reverse proxy.

## References

- https://docs.astro.build/en/guides/middleware/
- https://docs.astro.build/en/guides/on-demand-rendering/
- https://docs.astro.build/en/reference/configuration-reference/#securityalloweddomains

MIT license. See LICENSE.
