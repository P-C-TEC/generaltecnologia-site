// P&C TEC 3D — volta do pagamento (/3d/pedido). A InfinitePay manda a pessoa para cá com o código do
// pedido no endereço; quem diz se foi pago é o servidor, que confere na InfinitePay.
import { linkWhatsApp } from './sb.js'
import './movimento.js'

const $ = (id) => document.getElementById(id)
const q = new URLSearchParams(location.search)
const dados = { pedido: q.get('order_nsu') || '', transacao: q.get('transaction_nsu') || '', slug: q.get('slug') || '' }
const reais = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const TENTATIVAS = 6
const INTERVALO_MS = 3000

function mostrar(titulo, texto, d) {
  $('titulo').textContent = titulo
  $('texto').textContent = texto
  $('resumo').hidden = !d
  if (d) {
    $('p-numero').textContent = d.numero
    $('p-itens').textContent = d.itens.map((i) => `${i.quantidade} × ${i.nome}`).join(', ')
    $('p-entrega').textContent = `${d.frete.nome}. ${d.frete.prazo}`
    $('p-total').textContent = reais(d.total)
    $('zap').href = linkWhatsApp(`Olá! É sobre o pedido ${d.numero} da P&C TEC 3D`)
  }
}

async function consultar() {
  const r = await fetch('/api/lojastatus', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(dados) })
  if (r.status === 404) return null
  if (!r.ok) throw new Error('falhou')
  return r.json()
}

async function iniciar() {
  if (!dados.pedido) return mostrar('Pedido não encontrado', 'Abra esta página pelo botão que aparece depois do pagamento.')
  let ultimo = null
  for (let i = 0; i < TENTATIVAS; i++) {
    try {
      ultimo = await consultar()
      if (!ultimo) return mostrar('Pedido não encontrado', 'Se você pagou, chame a gente no WhatsApp que resolvemos.')
      if (ultimo.pago) {
        document.title = `Pedido ${ultimo.numero} — P&C TEC 3D`
        $('selo').removeAttribute('hidden') // em SVG, .hidden não existe
        return mostrar(
          'Pagamento confirmado!',
          ultimo.retirada
            ? 'Mandamos o resumo para o seu e-mail. Quando a peça ficar pronta, combinamos a retirada pelo WhatsApp.'
            : 'Mandamos o resumo para o seu e-mail. Quando a peça for postada, você recebe o rastreio pelo WhatsApp.',
          ultimo,
        )
      }
    } catch {
      // rede ou servidor: tenta de novo
    }
    if (i < TENTATIVAS - 1) await new Promise((ok) => setTimeout(ok, INTERVALO_MS))
  }
  mostrar('Ainda não recebemos a confirmação', 'Se você já pagou, ela chega por e-mail em instantes. Se não pagou, é só voltar à peça e tentar de novo.', ultimo)
}
iniciar()
