// P&C TEC 3D — página do pedido (/3d/pedido?order_nsu=<id>): a volta do pagamento e o acompanhamento.
// O id é sorteado, então só tem o endereço quem comprou. Quem diz se foi pago é o servidor, que
// confere na InfinitePay. Nenhum dado pessoal aparece aqui.
import { linkWhatsApp } from './sb.js'
import { lembrarPedido } from './meus-pedidos.js'
import './movimento.js'

const $ = (id) => document.getElementById(id)
const q = new URLSearchParams(location.search)
const dados = { pedido: q.get('order_nsu') || '', transacao: q.get('transaction_nsu') || '', slug: q.get('slug') || '' }
const reais = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const TENTATIVAS = 6
const INTERVALO_MS = 3000

/** Título, texto e em qual passo está (0 a 3), pela situação que a loja marca no gestor. */
function situacao(d) {
  const r = d.retirada
  return {
    pago: [
      'Pagamento confirmado!',
      r
        ? 'Mandamos o resumo para o seu e-mail. Quando a peça ficar pronta, combinamos a retirada pelo WhatsApp.'
        : 'Mandamos o resumo para o seu e-mail. Quando a peça for postada, você recebe o rastreio pelo WhatsApp.',
      0,
    ],
    em_producao: ['Estamos fazendo a sua peça', r ? 'Quando ficar pronta, combinamos a retirada pelo WhatsApp.' : 'Quando for postada, o código de rastreio aparece aqui.', 1],
    enviado: r ? ['A sua peça está pronta!', 'Chame no WhatsApp para combinar a retirada.', 2] : ['O seu pedido foi postado!', d.rastreio ? 'Acompanhe com o código de rastreio abaixo.' : 'O código de rastreio aparece aqui em breve.', 2],
    entregue: ['Pedido entregue', 'Esperamos que você ame a sua peça!', 3],
    cancelado: ['Pedido cancelado', 'Ficou com alguma dúvida? Chame no WhatsApp.', -1],
  }[d.situacao]
}

function mostrar(titulo, texto, d, passo = -1) {
  $('titulo').textContent = titulo
  $('texto').textContent = texto
  $('resumo').hidden = !d
  if (!d) return
  document.title = `Pedido ${d.numero} — P&C TEC 3D`
  $('p-numero').textContent = d.numero
  $('p-itens').textContent = d.itens.map((i) => `${i.quantidade} × ${i.nome}`).join(', ')
  $('p-entrega').textContent = `${d.frete.nome}. ${d.frete.prazo}`
  $('p-total').textContent = reais(d.total)
  for (const id of ['p-rastreio', 'p-rastreio-rotulo']) $(id).hidden = !d.rastreio
  $('p-rastreio').textContent = d.rastreio || ''
  $('zap').href = linkWhatsApp(`Olá! É sobre o pedido ${d.numero} da P&C TEC 3D`)
  $('passos').hidden = passo < 0
  $('passo-envio').textContent = d.retirada ? 'Pronto para retirar' : 'Enviado'
  ;[...$('passos').children].forEach((li, i) => {
    li.classList.toggle('feito', i <= passo)
    if (i === passo) li.setAttribute('aria-current', 'step')
    else li.removeAttribute('aria-current')
  })
}

async function consultar() {
  const r = await fetch('/api/lojastatus', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(dados) })
  if (r.status === 404) return null
  if (!r.ok) throw new Error('falhou')
  return r.json()
}

async function iniciar() {
  if (!dados.pedido) return location.replace('/3d/pedidos')
  let ultimo = null
  // Só vale insistir quando a pessoa acabou de voltar do pagamento
  const tentativas = dados.transacao ? TENTATIVAS : 1
  for (let i = 0; i < tentativas; i++) {
    try {
      ultimo = await consultar()
      if (!ultimo) return mostrar('Pedido não encontrado', 'Pedido que não foi pago some depois de 30 dias. Se você pagou, chame a gente no WhatsApp.')
      if (ultimo.pago) {
        lembrarPedido(dados.pedido, ultimo.numero)
        if (ultimo.situacao !== 'cancelado') $('selo').removeAttribute('hidden') // em SVG, .hidden não existe
        const [titulo, texto, passo] = situacao(ultimo) || ['Pedido confirmado', '', 0]
        return mostrar(titulo, texto, ultimo, passo)
      }
    } catch {
      // rede ou servidor: tenta de novo
    }
    if (i < tentativas - 1) await new Promise((ok) => setTimeout(ok, INTERVALO_MS))
  }
  if (!ultimo) return mostrar('Não conseguimos abrir o pedido agora', 'Confira a internet e recarregue a página.')
  mostrar('Ainda não recebemos o pagamento', 'Se você já pagou, a confirmação chega por e-mail em instantes. Se não pagou, é só voltar à peça e tentar de novo.', ultimo)
}
iniciar()
