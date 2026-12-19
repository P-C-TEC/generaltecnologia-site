// Frete e endereço a partir do CEP, para a página de compra da P&C TEC 3D.
import { atender, calcularFrete, enderecoDoCep, escolherEmbalagem, exigirMesmaOrigem, lerCep, lerJson, lerProduto, lerQuantidade, limitar, resposta } from './_loja.js'

export function POST(request: Request) {
  return atender('frete', async () => {
    exigirMesmaOrigem(request)
    limitar(request, 'frete', 40)
    const b = await lerJson(request)
    const cep = lerCep(b.cep)
    const quantidade = lerQuantidade(b.quantidade)
    const produto = await lerProduto(b.slug)
    const [opcoes, endereco] = await Promise.all([calcularFrete(produto, escolherEmbalagem(produto, b.embalagem), quantidade, cep), enderecoDoCep(cep)])
    return resposta(200, { opcoes, endereco })
  })
}
