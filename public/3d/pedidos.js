// P&C TEC 3D — Meus pedidos (/3d/pedidos), sem cadastro: os deste aparelho, ou número + e-mail.
import { esquecerPedidos, pedidosDoAparelho } from './meus-pedidos.js'
import './movimento.js'

const $ = (id) => document.getElementById(id)
const abrir = (id) => `/3d/pedido?order_nsu=${encodeURIComponent(id)}`

function desenhar() {
  const lista = pedidosDoAparelho()
  $('aparelho').hidden = !lista.length
  $('lista').replaceChildren(
    ...lista.map((p) => {
      const a = document.createElement('a')
      a.href = abrir(p.id)
      a.textContent = `Pedido ${p.numero}`
      const li = document.createElement('li')
      li.append(a)
      return li
    }),
  )
}
$('esquecer').addEventListener('click', () => {
  esquecerPedidos()
  desenhar()
})

$('form-pedidos').addEventListener('submit', async (ev) => {
  ev.preventDefault()
  const f = ev.target
  const botao = $('buscar')
  const erro = (t) => {
    $('erro').textContent = t
    $('erro').hidden = !t
  }
  erro('')
  botao.disabled = true
  try {
    const r = await fetch('/api/lojaconsulta', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ numero: f.numero.value, email: f.email.value }) })
    const d = await r.json().catch(() => ({}))
    if (r.ok && d.id) return (location.href = abrir(d.id))
    erro(d.erro || 'Não conseguimos buscar agora. Tente de novo.')
  } catch {
    erro('Sem conexão com a internet. Tente de novo.')
  } finally {
    botao.disabled = false
  }
})
desenhar()
