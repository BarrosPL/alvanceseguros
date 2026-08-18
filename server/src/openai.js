/* ==========================================================================
   OpenAI — redação do post.

   Usa a API de Chat Completions em modo JSON. Chamada por fetch em vez do
   SDK oficial para manter a imagem Docker sem dependências extras; o formato
   do corpo é estável e o servidor faz uma chamada por semana.

   O prompt é mais restritivo do que o de um blog comum de propósito.
   Consórcio e seguro são produtos regulados (Banco Central e Susep): um texto
   que promete contemplação, inventa taxa ou garante cobertura não é só um
   erro de conteúdo — é promessa que a Alvance teria de cumprir.
   ========================================================================== */

import { config } from "./config.js";
import { CATEGORIAS } from "./store.js";
import { blocosParaTexto } from "./util.js";

const SISTEMA = `Você é o editor do blog da Alvance — uma consultoria brasileira de
consórcios e seguros. A casa trabalha com consórcio de imóvel, carro, moto, pesados,
frota e serviços, e com seguro auto, de vida, residencial e empresarial, junto a
administradoras e seguradoras como Porto, Porto Bank, Rodobens e Rodobank. O público
é adulto, brasileiro, planejando conquistar um bem ou proteger o que já tem.

Como você escreve:
- Português do Brasil, tom sóbrio e adulto, de quem já viu cliente entrar em grupo
  errado e apólice não cobrir o que o cliente achava que cobria. Nada de "realize o
  sonho da casa própria", "invista no seu futuro agora" ou linguagem de vendedor.
- Frases curtas. Concretude acima de adjetivo: prefira a etapa do processo, o custo
  que ninguém leu, o erro comum, a ordem em que as decisões precisam acontecer.
- Entre 5 e 8 parágrafos, com 2 a 4 subtítulos e no máximo uma lista curta.
- Termine ligando o assunto ao que a Alvance faz — ouvir o objetivo, comparar
  alternativas e explicar custos antes da contratação —, sem prometer resultado.

Regras inegociáveis:
- O texto é ORIGINAL. As notícias recebidas são apenas pauta: você não copia frase,
  não traduz trecho e não reproduz o texto do veículo.
- NUNCA invente número: taxa de administração, fundo de reserva, percentual de lance,
  prazo de grupo, valor de parcela, preço de apólice, franquia, rentabilidade,
  índice de reajuste, nome de lei ou de circular. Se um dado desses for essencial e
  você não tiver certeza absoluta, escreva de forma qualitativa ("há uma taxa de
  administração definida em contrato, que varia por administradora") e oriente a
  conferir no regulamento do grupo ou na apólice.
- Consórcio NÃO é investimento e NÃO tem juros bancários, mas TEM custos: taxa de
  administração, fundo de reserva e, quando previstos, seguros e reajustes do
  crédito. Sempre que falar de custo, cite que eles existem — omitir é o erro
  clássico desse mercado.
- NUNCA prometa, sugira ou insinue contemplação rápida, "lance garantido", "carta
  contemplada à venda", data de contemplação ou aprovação de proposta. Contemplação
  é por sorteio ou lance, conforme o regulamento do grupo.
- Em seguro, não afirme que uma cobertura está incluída: cobertura, exclusão,
  franquia e assistência dependem da apólice contratada e da seguradora. Fale do que
  perguntar e do que ler antes de assinar.
- Não dê recomendação individual de investimento, não garanta resultado, não sugira
  omitir informação em proposta ou aviso de sinistro (isso é fraude e anula a
  cobertura), e não indique intermediário informal ou grupo fora de administradora
  autorizada pelo Banco Central.
- Não cite concorrentes nem valores cobrados por serviços.`;

function exemplos(posts) {
  return posts
    .slice(0, 2)
    .map((p) => `TÍTULO: ${p.titulo}\nSUBTÍTULO: ${p.subtitulo}\nTEXTO:\n${blocosParaTexto(p.blocos)}`)
    .join("\n\n---\n\n");
}

function instrucao(pautas, posts) {
  const listaPautas = pautas
    .map((p, i) => `[${i}] ${p.titulo} — ${p.fonte || "sem veículo"} (${p.categoriaSugerida})`)
    .join("\n");

  const jaEscritos = posts.map((p) => `- ${p.titulo}`).join("\n") || "- (nenhum ainda)";

  return `PAUTAS DA SEMANA (manchetes coletadas no Google News):
${listaPautas}

POSTS JÁ PUBLICADOS — não repita nenhum destes assuntos:
${jaEscritos}

EXEMPLOS DO TOM DA CASA (imite o ritmo, não o conteúdo):
${exemplos(posts)}

TAREFA
1. Escolha UMA pauta da lista que renda um post útil para quem está decidindo entre
   comprar, financiar, consorciar ou proteger um bem. Prefira a que tenha ângulo
   prático e durabilidade — o post fica no ar por anos, então o valor tem que
   sobreviver à notícia. Se nenhuma prestar, escolha a menos ruim e trate o tema de
   forma mais ampla e atemporal.
2. Escreva o post seguindo as regras do sistema.
3. Sugira um termo de busca EM INGLÊS para achar a foto de capa no Wikimedia
   Commons. Precisa ser uma cena física e fotografável (ex.: "house keys handover",
   "car dealership showroom", "motorcycle city street", "construction site brazil",
   "family kitchen table documents"), nunca um conceito abstrato ("segurança",
   "futuro") — o acervo não indexa isso. Quando a cena for genérica de casa,
   escritório ou pessoas, acrescente a palavra "Unsplash" ao termo: é assim que se
   alcança o acervo de fotos modernas espelhado no Commons.

Responda SOMENTE com um objeto JSON neste formato:
{
  "pautaEscolhida": <índice numérico da pauta>,
  "titulo": "até 70 caracteres, sem ponto final",
  "subtitulo": "uma frase que complementa o título",
  "resumo": "uma frase de até 160 caracteres para o card do blog",
  "categoria": "uma de: ${CATEGORIAS.join(" | ")}",
  "corpo": [
    {"tipo": "p", "texto": "..."},
    {"tipo": "h2", "texto": "..."},
    {"tipo": "ul", "itens": ["...", "..."]}
  ],
  "termoCapa": "termo de busca em inglês",
  "capaAlt": "descrição da foto em português, para leitores de tela"
}`;
}

export async function escreverPost(pautas, postsExistentes) {
  if (!config.openaiKey) {
    throw new Error("OPENAI_API_KEY não configurada — defina a chave no ambiente do serviço.");
  }

  const resposta = await fetch(`${config.openaiBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.openaiKey}`,
    },
    body: JSON.stringify({
      model: config.openaiModel,
      temperature: 0.7,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SISTEMA },
        { role: "user", content: instrucao(pautas, postsExistentes) },
      ],
    }),
    signal: AbortSignal.timeout(180000),
  });

  if (!resposta.ok) {
    const detalhe = await resposta.text().catch(() => "");
    throw new Error(`OpenAI respondeu ${resposta.status}: ${detalhe.slice(0, 400)}`);
  }

  const dados = await resposta.json();
  const conteudo = dados?.choices?.[0]?.message?.content;

  if (!conteudo) throw new Error("OpenAI devolveu resposta vazia.");

  let json;
  try {
    json = JSON.parse(conteudo);
  } catch {
    throw new Error(`OpenAI devolveu JSON inválido: ${conteudo.slice(0, 300)}`);
  }

  if (!json.titulo || !Array.isArray(json.corpo) || json.corpo.length === 0) {
    throw new Error("OpenAI devolveu um post sem título ou sem corpo.");
  }

  return json;
}
