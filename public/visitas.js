// Contador de visitas do site (Vercel Web Analytics), sem cookies.
// Conta só páginas vistas. Fica em arquivo próprio porque a CSP bloqueia script dentro do HTML; o endereço
// /_vercel/insights é do próprio site, então a CSP não precisa mudar. Só responde com o Web Analytics ligado na Vercel.
//
// Não entra nas páginas de compra e de pedidos nem no gestor da 3D.
// Aparelho que não deve contar (o do dono, o de quem testa): abrir uma vez pectecs.com.br/?contar=nao
// (?contar=sim volta a contar).
;(function () {
  'use strict'
  var CHAVE = 'pc-contar'
  try {
    var pedido = new URLSearchParams(location.search).get('contar')
    if (pedido === 'nao') localStorage.setItem(CHAVE, 'nao')
    if (pedido === 'sim') localStorage.removeItem(CHAVE)
    if (localStorage.getItem(CHAVE) === 'nao') return
  } catch (e) {}
  // só o site de verdade: prévias da Vercel e o computador de quem desenvolve não contam
  if (!/^(www\.)?pectecs\.com\.br$/.test(location.hostname)) return

  window.va =
    window.va ||
    function () {
      ;(window.vaq = window.vaq || []).push(arguments)
    }
  // vai só o endereço da página: o que vem depois de ? ou # (código do anúncio, por exemplo) é retirado
  window.va('beforeSend', function (evento) {
    var u = new URL(evento.url)
    return Object.assign({}, evento, { url: u.origin + u.pathname })
  })
  var s = document.createElement('script')
  s.defer = true
  s.src = '/_vercel/insights/script.js'
  document.head.appendChild(s)
})()
