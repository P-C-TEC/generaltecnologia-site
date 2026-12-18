// GTRestaurante — origem do anúncio, aviso de cookies e Pixel da Meta.
// Vale para /gtrestaurante e as páginas de campanha. Fica em arquivo próprio porque a CSP do site
// bloqueia script escrito dentro do HTML; os endereços da Meta estão liberados no vercel.json.
;(function () {
  'use strict'
  var PIXEL = '1699377191817473'
  var CHAVE = 'pc-cookies'
  var cadastros = document.querySelectorAll('a[href^="https://gtrestaurante.app/?cadastro"]')

  /* ---------- 1. Repassa ao cadastro a origem (UTM) do anúncio que trouxe a pessoa ---------- */
  var origem = []
  new URLSearchParams(location.search).forEach(function (v, k) {
    if (k.indexOf('utm_') === 0 || k === 'fbclid' || k === 'gclid') origem.push([k, v])
  })
  if (origem.length) {
    cadastros.forEach(function (a) {
      var l = new URL(a.href)
      origem.forEach(function (o) {
        l.searchParams.set(o[0], o[1])
      })
      a.href = l.toString()
    })
  }

  /* ---------- 2. Pixel da Meta: só depois do aceite (LGPD) ---------- */
  function pixel() {
    if (window.fbq) return
    var n = (window.fbq = window._fbq = function () {
      if (n.callMethod) n.callMethod.apply(n, arguments)
      else n.queue.push(arguments)
    })
    n.push = n
    n.loaded = true
    n.version = '2.0'
    n.queue = []
    var s = document.createElement('script')
    s.async = true
    s.src = 'https://connect.facebook.net/en_US/fbevents.js'
    document.head.appendChild(s)
    // Sem coleta automática de cliques e textos da página: só vai o que a política de privacidade diz.
    fbq('set', 'autoConfig', false, PIXEL)
    fbq('init', PIXEL)
    fbq('track', 'PageView')
    // clique no botão do teste grátis = interesse (Lead)
    cadastros.forEach(function (a) {
      a.addEventListener('click', function () {
        fbq('track', 'Lead')
      })
    })
  }

  /* ---------- 3. Aviso de cookies ---------- */
  var escolha = null
  try {
    escolha = localStorage.getItem(CHAVE)
  } catch (e) {}
  if (escolha === 'sim') return pixel()
  if (escolha === 'nao') return

  var caixa = document.createElement('div')
  caixa.className = 'cookies'
  caixa.setAttribute('role', 'region')
  caixa.setAttribute('aria-label', 'Aviso de cookies')
  caixa.innerHTML =
    '<p>Com a sua permissão, usamos cookies da Meta para saber quais anúncios trouxeram você até aqui. Sem permissão, a página funciona igual. ' +
    '<a href="/gtrestaurante/privacidade#cookies">Saiba mais</a></p>' +
    '<div class="cookies__botoes">' +
    '<button type="button" class="botao botao--peq" data-cookies="sim">Aceitar</button>' +
    '<button type="button" class="cookies__recusar" data-cookies="nao">Recusar</button>' +
    '</div>'
  caixa.addEventListener('click', function (ev) {
    var v = ev.target.getAttribute('data-cookies')
    if (!v) return
    try {
      localStorage.setItem(CHAVE, v)
    } catch (e) {}
    caixa.remove()
    if (v === 'sim') pixel()
  })
  document.body.appendChild(caixa)
})()
