/* ==========================================================================
   CLI — as mesmas operações do painel, pela linha de comando.

     npm run gerar        cria um post (rascunho, salvo AUTO_PUBLICAR=true)
     npm run publicar     cria um post já publicado
     npm run render       regera o HTML no DATA_DIR (o que o servidor entrega)
     npm run render:site  regera também alvanceseguros/blog/, a cópia que fica no
                          repositório e permite abrir o site sem servidor
     npm run capas        baixa no Commons as capas que faltam aos posts do
                          seed, gravando autor e licença de volta no JSON

   Útil para testar a integração antes de subir e para rodar o pipeline por
   um cron externo, se um dia o agendamento sair de dentro do processo.
   ========================================================================== */

import fs from "node:fs";
import path from "node:path";

import { caminhos } from "./config.js";
import { gerarPost } from "./pipeline.js";
import { renderTudo } from "./render.js";
import { buscarCapa, baixar } from "./sources/commons.js";

/* Traz para o repositório as capas que o pipeline baixou no DATA_DIR, para
   a cópia estática do blog não ficar com imagem faltando. */
function copiarCapas() {
  if (!fs.existsSync(caminhos.imagensGeradas)) return 0;

  fs.mkdirSync(caminhos.imagensEstaticas, { recursive: true });
  let copiadas = 0;

  for (const arquivo of fs.readdirSync(caminhos.imagensGeradas)) {
    const destino = path.join(caminhos.imagensEstaticas, arquivo);
    if (!fs.existsSync(destino)) {
      fs.copyFileSync(path.join(caminhos.imagensGeradas, arquivo), destino);
      copiadas++;
    }
  }

  return copiadas;
}

/* Os posts escritos à mão no seed trazem um termo de busca em inglês em
   "capaBusca". Este comando resolve esse termo numa foto real do Commons,
   grava o arquivo em alvanceseguros/img/blog/ e devolve autor e licença para o
   próprio seed — assim o crédito viaja junto do post, como exige a licença. */
async function baixarCapasDoSeed() {
  const posts = JSON.parse(fs.readFileSync(caminhos.seed, "utf8"));
  let baixadas = 0;

  for (const post of posts) {
    if (!post.capaBusca) continue;

    const arquivo = `${post.slug}.jpg`;
    const destino = path.join(caminhos.imagensEstaticas, arquivo);

    if (fs.existsSync(destino) && post.capaCredito) {
      console.log(`   já tem   ${arquivo}`);
      continue;
    }

    try {
      const foto = await buscarCapa(post.capaBusca);
      if (!foto) throw new Error("nenhuma foto adequada no Commons");

      await baixar(foto.url, destino);

      post.capa = arquivo;
      post.capaCredito = { autor: foto.autor, licenca: foto.licenca, pagina: foto.pagina };
      baixadas++;

      console.log(`   ok       ${arquivo} — ${foto.autor} (${foto.licenca})`);
    } catch (erro) {
      /* Sem capa própria o post continua válido: cai na imagem de marca. */
      post.capa = "padrao.jpg";
      post.capaCredito = null;
      console.warn(`   padrão   ${post.slug} — ${erro.message}`);
    }
  }

  fs.writeFileSync(caminhos.seed, `${JSON.stringify(posts, null, 2)}\n`, "utf8");
  return baixadas;
}

const comando = process.argv[2];

try {
  if (comando === "render") {
    const total = renderTudo();
    console.log(`ok — ${total} posts gerados em ${caminhos.blogGerado}`);
  } else if (comando === "render-site") {
    const total = renderTudo(caminhos.blogEstatico);
    const capas = copiarCapas();
    console.log(`ok — ${total} posts gerados em ${caminhos.blogEstatico}`);
    if (capas) console.log(`     ${capas} capas copiadas para ${caminhos.imagensEstaticas}`);
  } else if (comando === "capas") {
    const baixadas = await baixarCapasDoSeed();
    console.log(`ok — ${baixadas} capas novas em ${caminhos.imagensEstaticas}`);
  } else if (comando === "gerar" || comando === "publicar") {
    const post = await gerarPost({ publicar: comando === "publicar" });
    console.log(`ok — "${post.titulo}" (${post.status})`);
    console.log(`     blog/${post.slug}.html`);
  } else {
    console.log("uso: node src/cli.js [gerar|publicar|render|render-site|capas]");
    process.exit(1);
  }
} catch (erro) {
  console.error(`erro: ${erro.message}`);
  process.exit(1);
}
