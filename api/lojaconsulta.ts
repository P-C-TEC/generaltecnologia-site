// "Meus pedidos" da P&C TEC 3D: do número e do e-mail para a página do pedido.
import { acharPedido, atender, exigirMesmaOrigem, lerJson, limitar, resposta } from './_loja.js'

export function POST(request: Request) {
  return atender('consulta', async () => {
    exigirMesmaOrigem(request)
    limitar(request, 'consulta', 10)
    const b = await lerJson(request)
    return resposta(200, { id: await acharPedido(b.numero, b.email) })
  })
}
