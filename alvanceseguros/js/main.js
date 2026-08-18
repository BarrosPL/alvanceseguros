/* =========================================================
   Alvance · Consórcios & Seguros
   Interações: menu mobile, simulador, seletor de seguros, ano do rodapé
   ========================================================= */

(function () {
  'use strict';

  var WHATSAPP = 'https://wa.me/5511934421703';
  var MENSAGEM_BASE = 'Olá, quero uma simulação com a Alvance.';

  /** Monta um link do WhatsApp com a mensagem informada. */
  function linkWhatsApp(mensagem) {
    return WHATSAPP + '?text=' + encodeURIComponent(mensagem);
  }

  /* ---------- Menu mobile ---------- */
  function iniciarMenu() {
    var botao = document.getElementById('menu-button');
    var menu = document.getElementById('menu-principal');
    if (!botao || !menu) return;

    botao.addEventListener('click', function () {
      var aberto = menu.classList.toggle('open');
      botao.setAttribute('aria-expanded', String(aberto));
    });

    // Fecha o menu ao navegar por um link interno
    menu.addEventListener('click', function (evento) {
      if (evento.target.closest('a')) {
        menu.classList.remove('open');
        botao.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- Simulador de consórcio ---------- */
  function iniciarSimulador() {
    var objetivo = document.getElementById('simulador-objetivo');
    var credito = document.getElementById('simulador-credito');
    var valor = document.getElementById('simulador-valor');
    var cta = document.getElementById('simulador-cta');
    if (!objetivo || !credito || !valor || !cta) return;

    var formatador = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

    function atualizar() {
      var numero = Number(credito.value);
      if (!isFinite(numero) || numero < 0) numero = 0;

      var valorFormatado = 'R$ ' + formatador.format(numero);
      valor.textContent = valorFormatado;
      cta.href = linkWhatsApp(
        MENSAGEM_BASE +
          ' Objetivo: ' + objetivo.value +
          ' - crédito aproximado: ' + valorFormatado
      );
    }

    objetivo.addEventListener('change', atualizar);
    credito.addEventListener('input', atualizar);
    atualizar();
  }

  /* ---------- Seletor de seguros ---------- */
  var SEGUROS = {
    auto: {
      numero: '01',
      titulo: 'Seguro Auto',
      imagem: 'img/alvance-car.png',
      descricao:
        'Proteção para colisão, roubo e furto, danos a terceiros, assistência 24h e coberturas que podem ser desenhadas para sua rotina.',
      coberturas: [
        'Assistência 24 horas',
        'Cobertura para terceiros',
        'Carro reserva conforme contratação'
      ]
    },
    vida: {
      numero: '02',
      titulo: 'Seguro de Vida',
      imagem: 'img/alvance-travel.png',
      descricao:
        'Amparo financeiro para quem depende de você. Coberturas para morte, invalidez e doenças graves, com capital definido conforme o seu planejamento.',
      coberturas: [
        'Capital segurado sob medida',
        'Invalidez e doenças graves',
        'Assistência funeral conforme contratação'
      ]
    },
    residencial: {
      numero: '03',
      titulo: 'Seguro Residencial',
      imagem: 'img/alvance-home-suv.png',
      descricao:
        'A casa protegida contra incêndio, roubo, danos elétricos e imprevistos do dia a dia, com serviços de assistência para resolver rápido.',
      coberturas: [
        'Incêndio, raio e explosão',
        'Danos elétricos e roubo de bens',
        'Assistência chaveiro, elétrica e hidráulica'
      ]
    },
    empresarial: {
      numero: '04',
      titulo: 'Seguro Empresarial',
      imagem: 'img/alvance-moto.png',
      descricao:
        'Continuidade para o seu negócio: patrimônio, equipamentos, frota e responsabilidade civil avaliados conforme a operação da empresa.',
      coberturas: [
        'Patrimônio e equipamentos',
        'Responsabilidade civil',
        'Frota e transporte de mercadorias'
      ]
    }
  };

  function iniciarSeguros() {
    var botoes = document.querySelectorAll('.insurance-menu button');
    var painel = document.getElementById('painel-seguro');
    if (!botoes.length || !painel) return;

    var imagem = document.getElementById('seguro-imagem');
    var numero = document.getElementById('seguro-numero');
    var titulo = document.getElementById('seguro-titulo');
    var descricao = document.getElementById('seguro-descricao');
    var coberturas = document.getElementById('seguro-coberturas');
    var cta = document.getElementById('seguro-cta');

    function selecionar(botao) {
      var seguro = SEGUROS[botao.dataset.seguro];
      if (!seguro) return;

      botoes.forEach(function (item) {
        var ativo = item === botao;
        item.classList.toggle('active', ativo);
        item.setAttribute('aria-selected', String(ativo));
      });

      painel.setAttribute('aria-labelledby', botao.id);
      imagem.src = seguro.imagem;
      numero.textContent = seguro.numero;
      titulo.textContent = seguro.titulo;
      descricao.textContent = seguro.descricao;

      coberturas.textContent = '';
      seguro.coberturas.forEach(function (item) {
        var li = document.createElement('li');
        li.textContent = item;
        coberturas.appendChild(li);
      });

      cta.href = linkWhatsApp(MENSAGEM_BASE + ' Quero conhecer ' + seguro.titulo + '.');
    }

    botoes.forEach(function (botao) {
      botao.addEventListener('click', function () {
        selecionar(botao);
      });
    });

    // Abre a aba indicada na URL (ex.: seguros.html#seguro-vida)
    function abrirPelaUrl() {
      var alvo = document.getElementById(window.location.hash.slice(1));
      if (alvo && alvo.dataset.seguro) selecionar(alvo);
    }

    window.addEventListener('hashchange', abrirPelaUrl);
    abrirPelaUrl();
  }

  /* ---------- Ano do rodapé ---------- */
  function iniciarAno() {
    var ano = document.getElementById('ano-atual');
    if (ano) ano.textContent = String(new Date().getFullYear());
  }

  iniciarMenu();
  iniciarSimulador();
  iniciarSeguros();
  iniciarAno();
})();
