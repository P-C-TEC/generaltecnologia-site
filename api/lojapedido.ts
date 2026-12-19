// Cria o pedido da P&C TEC 3D e devolve o endereço do pagamento.
import {
  atender,
  calcularFrete,
  criarLink,
  ErroLoja,
  escolherEmbalagem,
  exigirLojaPronta,
  exigirMesmaOrigem,
  gravarPedido,
  lerCliente,
  lerEndereco,
  lerJson,
  lerProduto,
  lerQuantidade,
  limitar,
  opcaoRetirada,
  quantasEmbalagens,
  resposta,
} from './_loja.js'

export function POST(request: Request) {
  return atender('pedido', async () => {
    exigirMesmaOrigem(request)
    const b = await lerJson(request)
    // Campo escondido: só robô preenche
    if (typeof b.site === 'string' && b.site.trim()) throw new ErroLoja(400, 'Não conseguimos ler o pedido.')
    exigirLojaPronta()

    const quantidade = lerQuantidade(b.quantidade)
    const cliente = lerCliente(b)
    const endereco = b.frete === 'retirada' ? null : lerEndereco(b)
    const produto = await lerProduto(b.slug)
    const personalizacao = typeof b.personalizacao === 'string' ? b.personalizacao.trim().slice(0, 600) : ''
    if (produto.personaliza && !personalizacao) throw new ErroLoja(400, 'Escreva o nome ou a frase e as cores.', { campo: 'personalizacao' })
    const embalagem = escolherEmbalagem(produto, b.embalagem)
    const caixas = quantasEmbalagens(embalagem, quantidade)
    limitar(request, 'pedido', 8)

    const opcoes = endereco ? await calcularFrete(produto, embalagem, quantidade, endereco.cep) : [opcaoRetirada(produto)]
    const frete = opcoes.find((o) => o.id === b.frete)
    if (!frete) throw new ErroLoja(409, 'Escolha de novo a entrega: as opções mudaram.', { campo: 'frete' })

    const itens = [
      { slug: produto.slug, nome: produto.nome, quantidade, preco: produto.preco },
      ...(embalagem.preco ? [{ slug: 'embalagem', nome: embalagem.nome, quantidade: caixas, preco: embalagem.preco }] : []),
    ]
    const subtotal = itens.reduce((soma, i) => soma + i.preco * i.quantidade, 0)
    const total = subtotal + frete.preco
    // A pessoa paga exatamente o que viu na tela, ou vê o valor novo antes
    if (b.total !== total) throw new ErroLoja(409, 'O valor mudou desde que a página abriu. Confira o novo total.', { campo: 'frete' })

    const pedido = await gravarPedido({
      itens,
      embalagem: `${caixas} × ${embalagem.nome}`,
      personalizacao,
      cliente,
      endereco,
      frete: { id: frete.id, nome: frete.nome, prazo: frete.prazo },
      valor_itens: subtotal,
      valor_frete: frete.preco,
      valor_total: total,
    })
    return resposta(200, { numero: pedido.numero, url: await criarLink(pedido) })
  })
}
