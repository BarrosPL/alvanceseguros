# Publicar o site da Alvance

O projeto inteiro cabe em **uma imagem Docker**: o site estático e o servidor
do blog no mesmo container. Não há etapa de build de front-end, nem banco de
dados, nem dependência nativa.

A única coisa que precisa de atenção é o **volume**. Todo o conteúdo gerado
pela IA vive em `DATA_DIR` — `posts.json`, o HTML do blog e as capas baixadas
do Commons. Sem volume, cada redeploy apaga os posts novos.

---

## Antes de subir: domínio, WhatsApp e chave da OpenAI

1. **Domínio.** As tags `canonical` e `og:` das páginas estáticas estão
   gravadas com `https://alvance.renanperrotti.com.br`. Se o endereço real for outro, troque
   nas páginas e na variável `SITE_URL` — o mesmo valor alimenta o RSS e o
   sitemap do blog.

   ```bash
   sed -i 's|https://alvance.renanperrotti.com.br|https://SEU-DOMINIO|g' alvanceseguros/*.html
   ```

2. **WhatsApp.** O número `5511934421703` aparece em três lugares: nos links
   `wa.me` das páginas, na constante `WHATSAPP` de `alvanceseguros/js/main.js`
   e na variável de ambiente `WHATSAPP`, que o blog usa para abrir a conversa
   já com o contexto do artigo. Os três precisam do mesmo número.

3. **OpenAI.** Sem `OPENAI_API_KEY` o site sobe normal e o blog funciona com
   os posts do seed — só não nasce nenhum post novo.

---

## 1. EasyPanel (recomendado)

### Antes: o DNS

Na zona de DNS do domínio, crie o registro apontando para o IP da VPS:

```
Tipo   Nome   Valor
A      @      <IP da VPS>
A      www    <IP da VPS>
```

Espere propagar antes de pedir o certificado — o Let's Encrypt valida pelo
DNS, e emitir cedo demais falha e entra em espera.

### Criar o serviço

1. **Create → App**, apontando para o repositório.
2. Em **Build**, escolha `Dockerfile` (a raiz do repositório já tem um).
3. Em **Domains**, informe o domínio e deixe o EasyPanel emitir o certificado.
   A porta do container é `3000`.

Por ser um domínio próprio, o site é a raiz dele: `BASE_PATH` fica **vazio**.
Só teria valor se o site fosse morar numa subpasta.

### Volume (o passo que não pode ser pulado)

Em **Volumes**, adicione:

| Campo      | Valor           |
| ---------- | --------------- |
| Tipo       | **Volume**      |
| Nome       | `alvance-data`  |
| Mount path | `/app/data`     |

Use **Volume**, não Bind Mount. Bind Mount cria a pasta no host como root e o
processo (que roda como `node`) não consegue escrever nela. Se ainda assim
precisar de bind mount, rode antes no host:

```bash
chown -R 1000:1000 /caminho/da/pasta
```

O servidor checa a permissão no boot e falha com uma mensagem explícita em
vez de subir quebrado.

### Environment

```
SITE_URL=https://alvance.renanperrotti.com.br
BASE_PATH=
DATA_DIR=/app/data

ADMIN_USER=alvance
ADMIN_PASSWORD=<uma senha longa>

OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o

CRON_AGENDA=0 9 * * 2
CRON_ATIVO=true
TZ_AGENDA=America/Sao_Paulo
AUTO_PUBLICAR=false

WHATSAPP=5511934421703
```

Mantenha `AUTO_PUBLICAR=false`. Consórcio e seguro são produtos regulados
(Banco Central e Susep): um texto que promete contemplação, inventa uma taxa
ou afirma uma cobertura vira promessa da Alvance na cabeça de quem leu. A
revisão custa dois minutos por semana no `/admin`.

### Deploy

Clique em **Deploy**. O healthcheck bate em `/healthz`; quando ficar verde,
o site está no ar.

---

## 2. Docker Compose (VPS sem painel)

```bash
export ADMIN_PASSWORD='uma senha longa'
export OPENAI_API_KEY='sk-...'

docker compose up -d --build
```

Sobe em `http://SEU-IP:3000`. Ponha um Nginx ou Caddy na frente para o
domínio e o HTTPS. O `docker-compose.yml` já declara o volume nomeado.

---

## 3. Rodar sem Docker (desenvolvimento)

```bash
cd server
npm install
cp .env.example .env      # preencha ADMIN_PASSWORD e OPENAI_API_KEY
npm run dev               # http://localhost:3000
```

Comandos do blog pela linha de comando:

| Comando              | O que faz                                                       |
| -------------------- | --------------------------------------------------------------- |
| `npm run gerar`      | Cria um post (rascunho, salvo `AUTO_PUBLICAR=true`)              |
| `npm run publicar`   | Cria um post já publicado                                        |
| `npm run render`     | Regera o HTML no `DATA_DIR` (o que o servidor entrega)           |
| `npm run render:site`| Regera também `alvanceseguros/blog/`, a cópia do repositório     |
| `npm run capas`      | Baixa no Commons as capas que faltam aos posts do seed           |

---

## 4. Só o site, sem blog automático

A pasta `alvanceseguros/` é HTML puro: sirva ela em qualquer hospedagem
estática (Netlify, Vercel, Cloudflare Pages, S3, um Nginx). O blog em
`alvanceseguros/blog/` já vem gerado e funciona — só não se atualiza sozinho.

**Um detalhe nesse cenário:** os links não têm `.html`, então a hospedagem
precisa saber que `/consorcio` é o arquivo `consorcio.html`. Netlify, Vercel e
Cloudflare Pages já fazem isso sozinhos. No Nginx, é uma linha:

```nginx
location / {
  try_files $uri $uri.html $uri/ =404;
}
```

Para gerar posts novos nesse cenário, rode `npm run render:site` na sua
máquina e publique a pasta de novo.

---

## Depois de subir

### Conferir

- `https://alvance.renanperrotti.com.br/` — a home
- `https://alvance.renanperrotti.com.br/consorcio` — sem `.html` na barra de endereços
- `https://alvance.renanperrotti.com.br/blog/` — o índice, com os 6 posts do seed
- `https://alvance.renanperrotti.com.br/blog/o-custo-do-consorcio-que-ninguem-soma` — um artigo
- `https://alvance.renanperrotti.com.br/admin` — pede usuário e senha
- `https://alvance.renanperrotti.com.br/healthz` — deve responder `{"ok":true,"posts":6}`

### Testar a geração antes de esperar a terça

No `/admin`, clique em **Gerar post agora**. Em cerca de meio minuto o post
aparece em "Aguardando aprovação". Se der erro, a mensagem vermelha diz o
motivo — quase sempre chave da OpenAI ausente, sem crédito ou modelo que a
conta não tem.

### Registrar o sitemap

No Google Search Console, envie:

```
https://alvance.renanperrotti.com.br/blog/sitemap.xml
```

Ele lista a home, as páginas fixas e todos os posts. O `robots.txt` é servido
pelo próprio servidor, já aponta para ele e bloqueia o `/admin`.

---

## Manutenção

**Backup.** O texto é um arquivo só; as capas, uma pasta:

```bash
docker compose cp alvance:/app/data/posts.json ./backup-posts.json
docker compose cp alvance:/app/data/img/blog ./backup-capas
```

Restaurar é copiar de volta e reiniciar — o servidor detecta o `posts.json`
novo pelo mtime e regera o HTML.

**Trocar a capa de um post.** Substitua `/app/data/img/blog/<slug>.jpg` e
clique em **Regerar HTML** no painel. O nome do arquivo é sempre o slug.

**Mudou o CSS ou o `render.js`?** O HTML é regerado a cada boot, então um
redeploy basta. Sem redeploy, use **Regerar HTML** no painel.

**Mudar os assuntos do blog.** As buscas que viram pauta estão em
`server/src/sources/news.js` (`CONSULTAS`), e as categorias em
`server/src/store.js` (`CATEGORIAS`).

**Desligar a geração temporariamente.** `CRON_ATIVO=false`. O site continua
no ar normalmente; só nenhum post novo é criado.

---

## Se algo der errado

| Sintoma                                        | Causa provável                                                        |
| ---------------------------------------------- | --------------------------------------------------------------------- |
| Container reinicia em laço no boot              | `DATA_DIR` sem permissão de escrita — veja a seção do volume           |
| Posts somem a cada deploy                       | Falta o volume em `/app/data`                                          |
| `/admin` responde 503                           | `ADMIN_PASSWORD` vazia                                                 |
| "Não deu para gerar"                            | Chave da OpenAI ausente, sem crédito, ou modelo indisponível na conta  |
| "as pautas repetem assuntos"                    | Semana sem notícia nova no tema; tente de novo ou escreva um post à mão |
| Todos os links do menu dão 404                  | Hospedagem estática sem a regra de URL limpa — veja a seção 4          |
| Links do blog apontam para o domínio errado     | `SITE_URL` diferente do endereço real                                  |
| Capa do post aparece como imagem de marca       | O Commons não achou foto adequada; troque o arquivo em `DATA_DIR/img/blog/` |
| Botões não abrem a conversa                     | Número diferente entre `WHATSAPP`, `js/main.js` e os links `wa.me`     |
