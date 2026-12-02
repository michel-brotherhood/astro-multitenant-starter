# Astro Multitenant Starter

Exemplo de aplicação Astro com SSR que atende vários domínios usando a mesma instância. Cada domínio cadastrado tem nome e tema próprios, definidos no servidor.

Projeto independente, mantido por Michel Brotherhood. Não faz parte do Astro oficial.

## Rodando localmente

Node.js 22.12 ou superior (CI em Node 22 e 24).

```sh
npm ci
npm test
npm start
```

Em outro terminal:

```sh
curl -H 'Host: alpha.localhost' http://127.0.0.1:4321/
curl -H 'Host: beta.localhost' http://127.0.0.1:4321/
curl -i -H 'Host: unknown.localhost' http://127.0.0.1:4321/
```

Os dois primeiros retornam páginas distintas; o último retorna 404. Também é possível abrir http://alpha.localhost:4321 e http://beta.localhost:4321 se o navegador resolver esses subdomínios.

Para desenvolvimento, use `npm run dev`. Para gerar o build sem executar os testes, use `npm run build`.

## Como funciona

O middleware identifica o domínio da requisição, consulta o cadastro em `tenants.mjs` e disponibiliza o tenant em `Astro.locals`. A página usa esses dados para renderizar o conteúdo. Domínios não cadastrados são rejeitados e as respostas usam `Cache-Control: no-store`.

| Arquivo | Função |
| --- | --- |
| `tenants.mjs` | Cadastro de domínios e resolução do tenant |
| `astro.config.mjs` | SSR, adaptador Node e lista de domínios permitidos |
| `src/middleware.js` | Identificação do tenant por requisição |
| `src/pages/index.astro` | Página de demonstração |
| `server.mjs` | Servidor HTTP Node |
| `examples/proxy.mjs` | Proxy reverso local |
| `test/` | Testes HTTP da aplicação e do proxy |

Para adicionar um domínio, edite `tenants.mjs` e gere outro build. A configuração de domínios permitidos do Astro usa esse mesmo cadastro.

## Testando atrás de um proxy

Com a aplicação em execução na porta 4321:

```sh
node examples/proxy.mjs
```

```sh
curl -H 'Host: alpha.localhost' http://127.0.0.1:8080/
curl -H 'Host: beta.localhost' http://127.0.0.1:8080/
curl -i -H 'Host: unknown.localhost' -H 'X-Forwarded-Host: beta.localhost' http://127.0.0.1:8080/
curl -H 'Host: alpha.localhost' -H 'X-Forwarded-Host: beta.localhost' http://127.0.0.1:8080/
```

O resultado esperado é Alpha, Beta, 404 e Alpha, respectivamente. O proxy preserva o cabeçalho `Host` e remove `Forwarded` e `X-Forwarded-*`. O servidor também remove esses cabeçalhos antes de encaminhar a requisição ao Astro.

O proxy é apenas um exemplo local: encaminha para um destino fixo em loopback, não usa cache e não implementa TLS, upgrades ou tratamento completo de cabeçalhos hop-by-hop.

## Antes de usar em produção

Este repositório resolve o roteamento por domínio, não a autenticação ou o isolamento de dados de um SaaS. Não inclui banco de dados, contas, cadastro dinâmico de domínios ou serviço de arquivos estáticos.

- Valide a propriedade dos domínios e configure DNS e TLS.
- Preserve o Host no proxy confiável e remova ou substitua cabeçalhos de encaminhamento enviados pelo cliente.
- Vincule consultas, permissões, armazenamento e cache ao tenant autenticado.
- Mantenha o cache desabilitado até garantir a separação por tenant e usuário.

O servidor escuta em `127.0.0.1:4321` por padrão. As variáveis `HOST` e `PORT` permitem ajustar isso; use `HOST=0.0.0.0` apenas em uma rede de contêiner ou atrás de um proxy devidamente configurado.

## Testes

`npm test` gera o build e executa testes HTTP sobre o servidor de produção e o proxy local. A suíte verifica domínios válidos e inválidos, diferenças de maiúsculas e minúsculas, portas, rotas inexistentes, cache, cabeçalhos forjados e 24 requisições intercaladas. Não cobre DNS público ou certificados.

## Referências

- [Middleware](https://docs.astro.build/en/guides/middleware/)
- [Renderização sob demanda](https://docs.astro.build/en/guides/on-demand-rendering/)
- [Domínios permitidos](https://docs.astro.build/en/reference/configuration-reference/#securityalloweddomains)

Licença [MIT](LICENSE).
