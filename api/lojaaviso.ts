// Aviso de pagamento da InfinitePay. Não é assinado: só serve de gatilho para conferir lá.
// Resposta diferente de 2xx faz a InfinitePay tentar de novo.
import { confirmarPagamento, lerJson, limitar, resposta } from './_loja.js'

export async function POST(request: Request) {
  try {
    limitar(request, 'aviso', 300)
    const b = await lerJson(request)
    await confirmarPagamento({ pedido: b.order_nsu, transacao: b.transaction_nsu, slug: b.invoice_slug })
    return resposta(200, { ok: true })
  } catch (e) {
    console.error('[loja · aviso]', e instanceof Error ? e.message : 'erro desconhecido')
    return resposta(400, { ok: false })
  }
}
