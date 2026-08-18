# Alvance · Consórcios & Seguros

Site institucional em HTML, CSS e JavaScript puro — sem framework, sem etapa
de build — mais um blog que se escreve sozinho toda semana e espera aprovação
humana antes de ir ao ar.

O servidor Node faz duas coisas: dá **um endereço por página** (no disco os
arquivos são `.html`, na barra de endereços não) e mantém o blog.

Publicação: veja [DEPLOY.md](DEPLOY.md).

## Páginas

| Arquivo                         | Endereço     | Conteúdo                                                    |
| ------------------------------- | ------------ | ----------------------------------------------------------- |
| `alvanceseguros/index.html`      | `/`          | Home: hero, conquistas, consórcio, seguros, blog, parceiros |
| `alvanceseguros/consorcio.html`  | `/consorcio` | Estratégia, modalidades e como funciona                     |
| `alvanceseguros/seguros.html`    | `/seguros`   | Auto, vida, residencial e empresarial (abas)                |
| `alvanceseguros/solucoes.html`   | `/solucoes`  | Visão geral: construir patrimônio × proteger o que existe   |
| `alvanceseguros/simulador.html`  | `/simulador` | Simulador de crédito do consórcio                           |
| `alvanceseguros/blog/`           | `/blog/`     | Índice e artigos — **gerados**, não editados à mão          |
| —                               | `/admin`     | Painel de aprovação dos posts (HTTP Basic)                  |

## Estrutura

```
.
├── Dockerfile              # Imagem única: site + servidor do blog
├── docker-compose.yml      # Rodar local do jeito que roda na VPS
├── docker-entrypoint.sh    # Acerta a dona do volume e larga o root
├── DEPLOY.md               # EasyPanel, Compose e hospedagem estática
├── alvanceseguros/         # O site (HTML puro — funciona sem o servidor)
│   ├── index.html · consorcio.html · seguros.html · solucoes.html · simulador.html
│   ├── blog/               # Cópia estática do blog (gerada por npm run render:site)
│   ├── css/style.css       # Estilos, tokens e breakpoints (800px / 470px)
│   ├── css/blog.css        # Só as páginas editoriais
│   ├── js/main.js          # Menu, simulador, abas de seguro, ano do rodapé
│   ├── js/blog.js          # Filtro de categorias e sumário do artigo
│   └── img/                # Fotos do site, favicon e img/blog/ com as capas
└── server/
    ├── seed/posts.json     # Os 6 posts que acompanham o repositório
    └── src/
        ├── config.js       # Variáveis de ambiente, com padrão sensato
        ├── index.js        # Estático com URL limpa, blog, /admin, cron
        ├── store.js        # Posts num JSON só, com escrita atômica
        ├── pipeline.js     # Pauta → texto → capa → rascunho
        ├── openai.js       # O prompt e as regras do que não pode ser dito
        ├── render.js       # Posts → HTML, RSS e sitemap
        ├── admin.js        # Painel de aprovação
        ├── cli.js          # As mesmas operações pela linha de comando
        └── sources/        # Google News (pautas) e Wikimedia Commons (capas)
```

## Como a URL fica sem `.html`

Três peças, na ordem em que agem:

1. **Os links** das páginas são escritos sem extensão: `href="consorcio"`.
2. **O servidor** registra o `@fastify/static` com `extensions: ["html"]`, então
   `/consorcio` entrega `consorcio.html` sem renomear nada no disco.
3. **O redirecionamento** em `server/src/index.js` manda qualquer `/x.html`
   para `/x` com 301, para o endereço antigo não virar conteúdo duplicado.

Fora do Docker, a hospedagem estática precisa fazer o passo 2 — Netlify,
Vercel e Cloudflare Pages já fazem; no Nginx é `try_files $uri $uri.html $uri/ =404;`.

## Como o blog se escreve

Toda terça às 9h (`CRON_AGENDA`), o pipeline:

1. coleta manchetes no Google News com as buscas de `sources/news.js`;
2. descarta o que já virou post (comparação por palavras significativas);
3. pede à OpenAI que escolha **uma** pauta e escreva um texto original;
4. busca a capa no Wikimedia Commons e guarda autor e licença;
5. salva como **rascunho** e regera o HTML.

O post só vai ao ar quando alguém aprova em `/admin`. `AUTO_PUBLICAR=true`
existe, mas não deveria ser usado aqui: consórcio e seguro são produtos
regulados, e o prompt de `openai.js` carrega uma lista de coisas que o texto
não pode dizer — prometer contemplação, inventar taxa, afirmar cobertura.

A notícia entra apenas como **pauta**: o texto é escrito do zero, e a fonte
consultada aparece nos créditos do artigo, junto do crédito da foto.

## Convenções de nomes

- Uma página por assunto, nomeada pelo assunto: `seguros.html` → `/seguros`.
- Arquivos e pastas em minúsculas, sem acento e sem espaço (`kebab-case`).
- `index.html` só na raiz do site e na raiz do blog.
- Slug do post = nome do arquivo HTML = nome da capa em `img/blog/`.
- Âncoras em português sem acento: `#como-funciona`, `#seguro-auto`.
- Classes CSS descritivas por bloco; IDs reservados para JavaScript e âncoras.

## Desenvolvimento

```bash
cd server
npm install
cp .env.example .env      # preencha ADMIN_PASSWORD e OPENAI_API_KEY
npm run dev               # http://localhost:3000
```

Mudança em HTML, CSS ou imagem não exige reinício — só recarregar a página.
Mudança em `render.js` pede `npm run render` (ou um clique em **Regerar HTML**).

## Pontos de manutenção

- **Contato / WhatsApp:** `WHATSAPP` no ambiente, a constante `WHATSAPP` em
  `alvanceseguros/js/main.js` e os links `wa.me` das páginas — os três iguais.
- **Conteúdo dos seguros:** objeto `SEGUROS` em `alvanceseguros/js/main.js`.
- **Assuntos do blog:** `CONSULTAS` em `server/src/sources/news.js` e
  `CATEGORIAS` em `server/src/store.js`.
- **Tom e limites do texto gerado:** o prompt `SISTEMA` em `server/src/openai.js`.
- **Cores e tipografia:** variáveis em `:root`, no início de `css/style.css`.
- **Domínio:** tags `canonical` e `og:` das páginas + `SITE_URL` no ambiente.
- **Navegação:** o `<header>` e o `<footer>` são repetidos em cada página
  estática e montados em `render.js` para o blog — ao incluir uma página nova,
  atualize os dois lugares.
