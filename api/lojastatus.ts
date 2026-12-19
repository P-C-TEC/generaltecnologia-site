// A pessoa voltou do pagamento: confere e mostra o pedido, sem nenhum dado pessoal.
import { atender, confirmarPagamento, exigirMesmaOrigem, lerJson, limitar, resposta } from './_loja.js'

export function POST(request: Request) {
  return atender('status', async () => {
    exigirMesmaOrigem(request)
    limitar(request, 'status', 60)
    const b = await lerJson(request)
    const p = await confirmarPagamento({ pedido: b.pedido, transacao: b.transacao, slug: b.slug })
    if (!p) return resposta(404, { erro: 'Pedido não encontrado.' })
    return resposta(200, {
      numero: p.numero,
      pago: Boolean(p.pago_em),
      itens: p.itens.map((i) => ({ nome: i.nome, quantidade: i.quantidade })),
      frete: { nome: p.frete.nome, prazo: p.frete.prazo },
      retirada: !p.endereco,
      total: p.valor_total,
    })
  })
}
