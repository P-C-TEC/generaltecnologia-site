// Regras da compra no site da P&C TEC 3D, usadas por lojafrete, lojapedido, lojaaviso e lojastatus.
// O prefixo _ faz a Vercel não publicar este arquivo como uma rota.
//
// Variáveis de ambiente, cadastradas pelo dono na Vercel (nunca no código):
//   PEC3D_SUPABASE_SECRET   chave secreta (sb_secret_...) do projeto pc-tec-3d, para gravar pedidos
//   INFINITEPAY_HANDLE      a InfiniteTag da loja, sem o $
//   INFINITEPAY_API_KEY     opcional; com ela, cada link aceita um pagamento só e vence
//   MELHOR_ENVIO_TOKEN      token da conta no Melhor Envio
//   SMTP_USER / SMTP_PASS   as mesmas do formulário de contato
//   LOJA_PARA               quem recebe os pedidos, separados por vírgula (padrão pec3d@pectecs.com.br).
//                           Use uma caixa diferente da SMTP_USER: o Gmail não avisa do e-mail que
//                           sai e chega na mesma conta.
//   LOJA_DE                 remetente (opcional; padrão pec3d@pectecs.com.br). Precisa estar em
//                           "Enviar e-mail como" no Gmail da conta SMTP_USER; enquanto não estiver,
//                           o Gmail troca sozinho pelo endereço da conta.
//
// Regra que vale para tudo aqui: preço, frete e total são sempre calculados no servidor. O que
// vem do navegador só escolhe a peça, a quantidade e o tipo de envio.
import nodemailer from 'nodemailer'

const SUPABASE = 'https://wxhbcgqnscrxkntrpoyb.supabase.co'
// A publicável, a mesma que o site entrega ao navegador (public/3d/sb.js)
const CHAVE_PUBLICA = 'sb_publishable_Unq-7QGi77RhMd0_0A_caA_mbzgI42W'
const INFINITEPAY = 'https://api.checkout.infinitepay.io'
const MELHOR_ENVIO = 'https://melhorenvio.com.br/api/v2/me/shipment/calculate'
const SITE = 'https://pectecs.com.br'
const CEP_ORIGEM = '45604138'
const QUANTIDADE_MAXIMA = 20
/** Horas para pagar, quando há chave da InfinitePay. */
const VALIDADE_DO_LINK_H = 48
const FORA_DO_AR = 'A compra pelo site está fora do ar. Chame no WhatsApp.'

/** Só no computador de quem desenvolve: frete, pagamento e banco de mentira. Nunca na Vercel. */
const teste = () => process.env.LOJA_MODO_TESTE === '1' && !process.env.VERCEL

export class ErroLoja extends Error {
  readonly status: number
  readonly extra: object
  constructor(status: number, mensagem: string, extra: object = {}) {
    super(mensagem)
    this.status = status
    this.extra = extra
  }
}

// ---------- pedidos HTTP ----------
export const resposta = (status: number, corpo: object) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })

const LIMITE_BYTES = 16 * 1024

async function lerTexto(request: Request): Promise<string> {
  if (!request.body) return ''
  const leitor = request.body.getReader()
  const partes: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await leitor.read()
    if (done) break
    total += value.byteLength
    if (total > LIMITE_BYTES) {
      await leitor.cancel()
      throw new ErroLoja(413, 'Pedido grande demais.')
    }
    partes.push(value)
  }
  return Buffer.concat(partes).toString('utf8')
}

export async function lerJson(request: Request): Promise<Record<string, unknown>> {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') throw new ErroLoja(415, 'Formato não aceito.')
  const texto = await lerTexto(request)
  try {
    const lido: unknown = JSON.parse(texto)
    if (lido && typeof lido === 'object' && !Array.isArray(lido)) return lido as Record<string, unknown>
  } catch {
    // cai no erro abaixo
  }
  throw new ErroLoja(400, 'Não conseguimos ler o pedido.')
}

/** Só as páginas do próprio site chamam a loja (o navegador sempre manda Origin num POST). */
export function exigirMesmaOrigem(request: Request) {
  const origem = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    if (origem && host && new URL(origem).host === host) return
  } catch {
    // origem inválida: recusa abaixo
  }
  throw new ErroLoja(403, 'Envio não permitido.')
}

// Contra rajadas, por instância da função (ver a mesma nota em contato.ts)
const JANELA_MS = 10 * 60 * 1000
const usos = new Map<string, number[]>()
export function limitar(request: Request, acao: string, maximo: number) {
  const agora = Date.now()
  if (usos.size > 1000) for (const [k, v] of usos) if (v.every((t) => agora - t >= JANELA_MS)) usos.delete(k)
  const chave = `${acao}:${request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '?'}`
  const recentes = (usos.get(chave) ?? []).filter((t) => agora - t < JANELA_MS)
  recentes.push(agora)
  usos.set(chave, recentes)
  if (recentes.length > maximo) throw new ErroLoja(429, 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.')
}

/** Erro esperado vira mensagem para a pessoa; o resto vira log e uma mensagem geral. */
export async function atender(nome: string, fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn()
  } catch (e) {
    if (e instanceof ErroLoja) return resposta(e.status, { erro: e.message, ...e.extra })
    console.error(`[loja · ${nome}]`, e instanceof Error ? e.message : 'erro desconhecido')
    return resposta(500, { erro: 'Algo deu errado do nosso lado. Tente de novo ou chame no WhatsApp.' })
  }
}

// ---------- conferência dos campos ----------
const campo = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')
const digitos = (v: unknown) => (typeof v === 'string' ? v.replace(/\D/g, '') : '')

export function cpfValido(cpf: string): boolean {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false
  const digito = (ate: number) => {
    let soma = 0
    for (let i = 0; i < ate; i++) soma += Number(cpf[i]) * (ate + 1 - i)
    return ((soma * 10) % 11) % 10
  }
  return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10])
}

export function lerCep(v: unknown): string {
  const cep = digitos(v)
  if (cep.length !== 8) throw new ErroLoja(400, 'Confira o CEP: são 8 números.', { campo: 'cep' })
  return cep
}

export function lerQuantidade(v: unknown): number {
  const n = Number(v)
  if (!Number.isInteger(n) || n < 1 || n > QUANTIDADE_MAXIMA) {
    throw new ErroLoja(400, `Escolha de 1 a ${QUANTIDADE_MAXIMA} unidades. Para mais, chame no WhatsApp.`, { campo: 'quantidade' })
  }
  return n
}

export interface Cliente {
  nome: string
  email: string
  telefone: string
  cpf: string
}
export interface Endereco {
  cep: string
  rua: string
  numero: string
  complemento: string
  bairro: string
  cidade: string
  uf: string
}

export function lerCliente(b: Record<string, unknown>): Cliente {
  const c = {
    nome: campo(b.nome, 100),
    email: campo(b.email, 200),
    telefone: digitos(b.telefone).replace(/^55(?=\d{10,11}$)/, ''),
    cpf: digitos(b.cpf),
  }
  if (c.nome.split(' ').length < 2) throw new ErroLoja(400, 'Informe nome e sobrenome.', { campo: 'nome' })
  if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(c.email)) throw new ErroLoja(400, 'Informe um e-mail válido.', { campo: 'email' })
  if (!/^\d{10,11}$/.test(c.telefone)) throw new ErroLoja(400, 'Informe o WhatsApp com DDD.', { campo: 'telefone' })
  if (!cpfValido(c.cpf)) throw new ErroLoja(400, 'Confira o CPF.', { campo: 'cpf' })
  return c
}

export function lerEndereco(b: Record<string, unknown>): Endereco {
  const e = {
    cep: lerCep(b.cep),
    rua: campo(b.rua, 120),
    numero: campo(b.numero, 20),
    complemento: campo(b.complemento, 80),
    bairro: campo(b.bairro, 80),
    cidade: campo(b.cidade, 80),
    uf: campo(b.uf, 2).toUpperCase(),
  }
  for (const [k, nome] of [['rua', 'a rua'], ['numero', 'o número (ou s/n)'], ['bairro', 'o bairro'], ['cidade', 'a cidade']] as const) {
    if (!e[k]) throw new ErroLoja(400, `Informe ${nome}.`, { campo: k })
  }
  if (!/^[A-Z]{2}$/.test(e.uf)) throw new ErroLoja(400, 'Informe o estado com 2 letras.', { campo: 'uf' })
  return e
}

// ---------- produto ----------
export interface ProdutoLoja {
  slug: string
  nome: string
  /** centavos */
  preco: number
  personaliza: boolean
  /** de uma peça, sem a embalagem */
  peso_g: number
  embalagens: Embalagem[]
  dias: number
}

export interface Embalagem {
  id: string
  nome: string
  /** centavos, por embalagem */
  preco: number
  caixa: [number, number, number]
  /** vazia */
  peso_g: number
  /** quantas unidades desta peça cabem */
  cabem: number
}

async function lerDoCatalogo(consulta: string): Promise<Array<Record<string, unknown>>> {
  const r = await fetch(`${SUPABASE}/rest/v1/${consulta}`, { headers: { apikey: CHAVE_PUBLICA }, signal: AbortSignal.timeout(6000) })
  if (!r.ok) throw new Error(`catálogo respondeu ${r.status}`)
  return (await r.json()) as Array<Record<string, unknown>>
}

// No teste local, valem no lugar do banco
const EMBALAGENS_DE_TESTE = [
  { id: '11111111-1111-4111-8111-111111111111', nome: 'Embalagem padrão', preco: 0, comprimento_cm: 16, largura_cm: 11, altura_cm: 8, peso_g: 62 },
  { id: '22222222-2222-4222-8222-222222222222', nome: 'Caixa de presente', preco: 6.5, comprimento_cm: 20, largura_cm: 20, altura_cm: 10, peso_g: 150 },
]

/** As embalagens ligadas à peça, na ordem do gestor. Desativada ou incompleta fica de fora. */
export function embalagensDaPeca(ligadas: unknown, todas: Array<Record<string, unknown>>): Embalagem[] {
  const cabem = new Map((Array.isArray(ligadas) ? ligadas : []).map((l) => [String(l?.id), Math.floor(Number(l?.cabem))]))
  return todas.flatMap((e): Embalagem[] => {
    const n = cabem.get(String(e.id))
    const caixa: Embalagem['caixa'] = [Number(e.comprimento_cm), Number(e.largura_cm), Number(e.altura_cm)]
    const preco = Math.round(Number(e.preco) * 100)
    if (!n || n < 1 || !caixa.every((x) => x > 0) || !(preco >= 0)) return []
    return [{ id: String(e.id), nome: String(e.nome), preco, caixa, peso_g: Number(e.peso_g) || 0, cabem: n }]
  })
}

/** A escolhida pela pessoa, ou a única que existe. */
export function escolherEmbalagem(p: ProdutoLoja, id: unknown): Embalagem {
  const e = p.embalagens.find((x) => x.id === id) ?? (p.embalagens.length === 1 && !id ? p.embalagens[0] : null)
  if (!e) throw new ErroLoja(409, 'Escolha de novo a embalagem: as opções mudaram.', { campo: 'embalagem' })
  return e
}
export const quantasEmbalagens = (e: Embalagem, quantidade: number) => Math.ceil(quantidade / e.cabem)

export async function lerProduto(slugBruto: unknown): Promise<ProdutoLoja> {
  const slug = typeof slugBruto === 'string' ? slugBruto : ''
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new ErroLoja(400, 'Peça não encontrada.')
  const [[achado], todas] = await Promise.all([
    lerDoCatalogo(`produtos?select=*&slug=eq.${slug}&status=eq.ativo&limit=1`),
    teste() ? EMBALAGENS_DE_TESTE : lerDoCatalogo('embalagens?select=*&ativa=eq.true&order=ordem.asc,nome.asc'),
  ])
  const deTeste = { vende_online: true, peso_g: 38, dias_producao: 3, embalagens: EMBALAGENS_DE_TESTE.map((e) => ({ id: e.id, cabem: 1 })) }
  const p = achado && teste() ? { ...achado, ...deTeste } : achado
  const preco = Math.round(Number(p?.preco) * 100)
  const embalagens = embalagensDaPeca(p?.embalagens, todas)
  if (!p || p.vende_online !== true || !(preco >= 100) || !embalagens.length) throw new ErroLoja(404, 'Esta peça não está à venda pelo site agora. Chame no WhatsApp.')
  return {
    slug,
    nome: String(p.nome),
    preco,
    personaliza: Array.isArray(p.personalizacao) && p.personalizacao.length > 0,
    peso_g: Number(p.peso_g),
    embalagens,
    dias: Number(p.dias_producao ?? 3),
  }
}

// ---------- frete ----------
export interface OpcaoFrete {
  id: string
  nome: string
  /** centavos */
  preco: number
  prazo: string
}

const dias = (n: number) => `${n} ${n === 1 ? 'dia útil' : 'dias úteis'}`

export const opcaoRetirada = (p: ProdutoLoja): OpcaoFrete => ({
  id: 'retirada',
  nome: 'Retirar em Itabuna/BA',
  preco: 0,
  prazo: `Pronta em até ${dias(p.dias)}. Combinamos o local pelo WhatsApp.`,
})

const FRETE_DE_TESTE = [
  { id: 1, name: 'PAC', custom_price: '21.90', custom_delivery_range: { min: 6, max: 9 }, company: { name: 'Correios' } },
  { id: 2, name: 'SEDEX', custom_price: '32.50', custom_delivery_range: { min: 3, max: 5 }, company: { name: 'Correios' } },
  { id: 17, name: 'Mini Envios', error: 'Dimensões acima do limite', company: { name: 'Correios' } },
]

/**
 * Serviços que dá para postar em Itabuna (pontos do Melhor Envio conferidos em 20/12/2026): Correios
 * (PAC, SEDEX, Mini Envios), Jadlog (.Package e .Com) e Azul Cargo. Total Express, Loggi, J&T e o
 * Jadlog "Centralizado" cotam o frete, mas não têm ponto na cidade.
 */
const SERVICOS = new Set(['1', '2', '17', '3', '4', '16'])

/** Um volume por embalagem: as cheias e, se sobrar, uma com o resto. */
export function volumes(p: ProdutoLoja, e: Embalagem, quantidade: number) {
  const volume = (id: string, pecas: number, quantos: number) => ({
    id,
    length: e.caixa[0],
    width: e.caixa[1],
    height: e.caixa[2],
    weight: (p.peso_g * pecas + e.peso_g) / 1000,
    insurance_value: (p.preco * pecas) / 100,
    quantity: quantos,
  })
  const cheias = Math.floor(quantidade / e.cabem)
  const resto = quantidade % e.cabem
  return [...(cheias ? [volume(p.slug, e.cabem, cheias)] : []), ...(resto ? [volume(`${p.slug}-resto`, resto, 1)] : [])]
}

async function cotar(p: ProdutoLoja, e: Embalagem, quantidade: number, cep: string): Promise<Array<Record<string, unknown>>> {
  if (teste()) return FRETE_DE_TESTE
  const fora = new ErroLoja(503, 'O cálculo do frete está fora do ar. Tente daqui a pouco ou chame no WhatsApp.')
  const token = process.env.MELHOR_ENVIO_TOKEN?.trim()
  if (!token) throw fora
  const r = await fetch(MELHOR_ENVIO, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
      // exigido por eles: nome do sistema e contato técnico (o e-mail público do site)
      'user-agent': 'PC TEC 3D (contato@pectecs.com.br)',
    },
    body: JSON.stringify({
      from: { postal_code: CEP_ORIGEM },
      to: { postal_code: cep },
      products: volumes(p, e, quantidade),
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (r.status === 422) throw new ErroLoja(400, 'Não achamos esse CEP. Confira os números.', { campo: 'cep' })
  if (!r.ok) {
    // 401 é token vencido: o dono precisa renovar
    console.error(`[loja · frete] Melhor Envio respondeu ${r.status}`)
    throw fora
  }
  const lido: unknown = await r.json()
  return Array.isArray(lido) ? lido : []
}

/** Quanto (em centavos) outra transportadora precisa economizar para aparecer ao lado dos Correios. */
const ECONOMIA_MINIMA = 500

/**
 * Correios, retirada e a transportadora que sai bem mais barata. Com preço parecido ficam só os
 * Correios, para levar tudo a um lugar. O prazo já soma os dias de produção.
 */
export async function calcularFrete(p: ProdutoLoja, e: Embalagem, quantidade: number, cep: string): Promise<OpcaoFrete[]> {
  const envios = (await cotar(p, e, quantidade, cep)).flatMap((s): OpcaoFrete[] => {
    const preco = Math.round(Number(s.custom_price ?? s.price) * 100)
    if (s.error || !(preco > 0) || !SERVICOS.has(String(s.id))) return []
    const faixa = (s.custom_delivery_range ?? s.delivery_range) as { min?: number; max?: number } | undefined
    const max = Number(faixa?.max ?? s.custom_delivery_time ?? s.delivery_time)
    const min = Number(faixa?.min ?? max)
    const empresa = (s.company as { name?: string } | undefined)?.name ?? ''
    const servico = String(s.name).replace(/^\./, '')
    return [
      {
        id: String(s.id),
        nome: servico.startsWith(empresa) ? servico : `${empresa} ${servico}`,
        preco,
        prazo: Number.isFinite(max) ? `Chega em ${min < max ? `${min + p.dias} a ` : ''}${dias(max + p.dias)}, já com a produção` : 'Prazo a confirmar',
      },
    ]
  })
  envios.sort((a, b) => a.preco - b.preco)
  const correios = envios.filter((x) => x.nome.startsWith('Correios'))
  const outras = envios.filter((x) => !x.nome.startsWith('Correios') && (!correios.length || x.preco <= correios[0].preco - ECONOMIA_MINIMA))
  const escolhidas = [...outras.slice(0, correios.length ? 2 : 4), ...correios.slice(0, 2)].sort((a, b) => a.preco - b.preco)
  return [...escolhidas, opcaoRetirada(p)]
}

/** Completa rua e cidade pelo CEP. É um conforto: se falhar, a pessoa digita. */
export async function enderecoDoCep(cep: string): Promise<Partial<Endereco>> {
  try {
    const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(3000) })
    const d = (await r.json()) as Record<string, string>
    if (!r.ok || d.erro) return {}
    return { rua: d.logradouro ?? '', bairro: d.bairro ?? '', cidade: d.localidade ?? '', uf: d.uf ?? '' }
  } catch {
    return {}
  }
}

// ---------- pedidos no banco ----------
export interface Pedido {
  id: string
  numero: number
  situacao: string
  itens: Array<{ slug: string; nome: string; quantidade: number; preco: number }>
  personalizacao: string
  /** ex.: "2 × Caixa de presente" */
  embalagem?: string
  cliente: Cliente
  endereco: Endereco | null
  frete: { id: string; nome: string; prazo: string }
  valor_itens: number
  valor_frete: number
  valor_total: number
  pago_em?: string | null
  rastreio?: string | null
}
export type NovoPedido = Omit<Pedido, 'id' | 'numero' | 'situacao' | 'pago_em' | 'rastreio'>

const guardados = globalThis as { __pedidosTeste?: Map<string, Pedido> }
const deMentira = (guardados.__pedidosTeste ??= new Map<string, Pedido>())

async function banco(metodo: string, consulta: string, corpo?: object): Promise<Pedido[]> {
  const chave = process.env.PEC3D_SUPABASE_SECRET?.trim()
  if (!chave) throw new ErroLoja(503, FORA_DO_AR)
  const r = await fetch(`${SUPABASE}/rest/v1/pedidos${consulta}`, {
    method: metodo,
    headers: { apikey: chave, 'content-type': 'application/json', prefer: 'return=representation' },
    body: corpo && JSON.stringify(corpo),
    signal: AbortSignal.timeout(8000),
  })
  if (!r.ok) throw new Error(`banco respondeu ${r.status} em ${metodo} pedidos`)
  return (await r.json()) as Pedido[]
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

export async function gravarPedido(novo: NovoPedido): Promise<Pedido> {
  if (teste()) {
    const p: Pedido = { ...novo, id: crypto.randomUUID(), numero: 1001 + deMentira.size, situacao: 'aguardando', pago_em: null }
    deMentira.set(p.id, p)
    return p
  }
  return (await banco('POST', '', novo))[0]
}

async function buscarPedido(id: unknown): Promise<Pedido | null> {
  if (typeof id !== 'string' || !UUID.test(id)) return null
  if (teste()) return deMentira.get(id) ?? null
  return (await banco('GET', `?id=eq.${id}&limit=1`))[0] ?? null
}

/**
 * "Meus pedidos", sem cadastro: o número mais o e-mail da compra. O número é sequencial, então sem o
 * e-mail certo a resposta é a mesma de um pedido que não existe.
 */
export async function acharPedido(numeroBruto: unknown, emailBruto: unknown): Promise<string> {
  const numero = digitos(numeroBruto)
  const email = campo(emailBruto, 200).toLowerCase()
  const naoAchei = new ErroLoja(404, 'Não achamos esse pedido. Confira o número e o e-mail que você usou na compra.')
  if (!/^\d{4,9}$/.test(numero) || !email) throw naoAchei
  const p = teste() ? [...deMentira.values()].find((x) => x.numero === Number(numero)) : (await banco('GET', `?numero=eq.${numero}&limit=1`))[0]
  if (!p || p.cliente.email.toLowerCase() !== email) throw naoAchei
  return p.id
}

/** Marca como pago uma vez só: o aviso e a volta da pessoa podem chegar juntos. */
async function marcarPago(id: string, pagamento: object): Promise<boolean> {
  const mudanca = { situacao: 'pago', pago_em: new Date().toISOString(), pagamento }
  if (teste()) {
    const p = deMentira.get(id)
    if (!p || p.pago_em) return false
    Object.assign(p, mudanca)
    return true
  }
  return (await banco('PATCH', `?id=eq.${id}&pago_em=is.null`, mudanca)).length > 0
}

// ---------- pagamento (InfinitePay, Checkout Integrado) ----------
export function exigirLojaPronta() {
  if (teste()) return
  if (!process.env.INFINITEPAY_HANDLE?.trim() || !process.env.PEC3D_SUPABASE_SECRET?.trim()) throw new ErroLoja(503, FORA_DO_AR)
}

const handle = () => (process.env.INFINITEPAY_HANDLE ?? '').trim().replace(/^\$/, '')

export async function criarLink(p: Pedido): Promise<string> {
  if (teste()) return `/3d/pedido/index.html?order_nsu=${p.id}&slug=teste&transaction_nsu=teste`
  const chave = process.env.INFINITEPAY_API_KEY?.trim()
  const vence = new Date(Date.now() + VALIDADE_DO_LINK_H * 3_600_000).toISOString()
  const r = await fetch(`${INFINITEPAY}/links`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(chave ? { 'x-api-key': chave } : {}) },
    body: JSON.stringify({
      handle: handle(),
      order_nsu: p.id,
      items: [
        ...p.itens.map((i) => ({ description: i.nome, quantity: i.quantidade, price: i.preco })),
        ...(p.valor_frete ? [{ description: `Frete: ${p.frete.nome}`, quantity: 1, price: p.valor_frete }] : []),
      ],
      redirect_url: `${SITE}/3d/pedido`,
      webhook_url: `${SITE}/api/lojaaviso`,
      customer: { name: p.cliente.nome, email: p.cliente.email, phone_number: `+55${p.cliente.telefone}` },
      // o endereço já foi preenchido aqui: a InfinitePay não precisa pedir de novo
      ...(chave ? { options: { single_payment: true, valid_until: vence, require_delivery_address: false } } : {}),
    }),
    signal: AbortSignal.timeout(10_000),
  })
  const d = (await r.json().catch(() => ({}))) as { url?: unknown }
  const url = typeof d.url === 'string' ? d.url : ''
  // A pessoa vai digitar dados de cartão lá: só aceitamos endereço da InfinitePay
  if (!r.ok || !/^https:\/\/([a-z0-9-]+\.)*infinitepay\.(io|com\.br)\//.test(url)) {
    console.error(`[loja · pagamento] a InfinitePay não devolveu o link (${r.status})`)
    throw new ErroLoja(502, 'Não conseguimos abrir o pagamento agora. Tente de novo ou chame no WhatsApp.')
  }
  return url
}

interface Conferencia {
  success?: boolean
  paid?: boolean
  amount?: number
  paid_amount?: number
  installments?: number
  capture_method?: string
}

async function conferirNaInfinitePay(p: Pedido, transacao: string, slug: string): Promise<Conferencia> {
  if (teste()) return { success: true, paid: true, amount: p.valor_total, paid_amount: p.valor_total, installments: 1, capture_method: 'pix' }
  const r = await fetch(`${INFINITEPAY}/payment_check`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ handle: handle(), order_nsu: p.id, transaction_nsu: transacao, slug }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!r.ok) throw new Error(`payment_check respondeu ${r.status}`)
  return (await r.json()) as Conferencia
}

/**
 * Confere o pagamento na InfinitePay e marca o pedido. O aviso deles não é assinado, e qualquer um
 * monta o endereço de volta: por isso nada do que chega vale sem esta consulta.
 */
export async function confirmarPagamento(dados: { pedido: unknown; transacao: unknown; slug: unknown }): Promise<Pedido | null> {
  const p = await buscarPedido(dados.pedido)
  if (!p || p.pago_em) return p
  const { transacao, slug } = dados
  if (typeof transacao !== 'string' || typeof slug !== 'string' || !transacao || !slug || transacao.length > 200 || slug.length > 200) return p

  const d = await conferirNaInfinitePay(p, transacao, slug)
  if (d.success !== true || d.paid !== true) return p
  // paid_amount pode ser maior (juros do parcelamento); amount é o que cobramos
  if (d.amount !== p.valor_total) {
    console.error(`[loja · pagamento] valor diferente no pedido ${p.numero}: cobrado ${p.valor_total}, informado ${d.amount}`)
    return p
  }
  const primeiro = await marcarPago(p.id, {
    transacao,
    slug,
    valor: d.amount,
    valor_pago: d.paid_amount,
    parcelas: d.installments,
    forma: d.capture_method,
  })
  const pago = { ...p, situacao: 'pago', pago_em: new Date().toISOString() }
  if (primeiro) await avisarPorEmail(pago, d.capture_method === 'pix' ? 'Pix' : 'cartão')
  return pago
}

// ---------- e-mails ----------
const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/\u00a0/g, ' ')

const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** E-mail do cliente com a cara da loja. Tudo o que a pessoa digitou passa por escapar(). */
function htmlDoCliente(p: Pedido, forma: string, proximo: string): string {
  const linha = (rotulo: string, valor: string, forte = false) =>
    `<tr><td style="padding:6px 12px 6px 0;color:#8a6f5c">${rotulo}</td><td style="padding:6px 0;text-align:right${forte ? ';font-weight:bold;font-size:18px' : ''}">${valor}</td></tr>`
  const e = p.endereco
  const entrega = e
    ? `${escapar(p.frete.nome)}. ${escapar(p.frete.prazo)}.<br>${escapar(`${e.rua}, ${e.numero}${e.complemento ? `, ${e.complemento}` : ''}, ${e.bairro}, ${e.cidade}/${e.uf}, CEP ${e.cep}`)}`
    : `${escapar(p.frete.nome)}. ${escapar(p.frete.prazo)}`
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f6efe7;padding:24px 12px;font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#5b4334">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px 24px">
<p style="margin:0 0 4px;font-weight:bold;color:#7a5236">P&amp;C TEC 3D</p>
<h1 style="margin:0 0 14px;font-size:24px;color:#5e3d27">Pedido ${p.numero} confirmado</h1>
<p style="margin:0 0 14px">Olá, ${escapar(p.cliente.nome.split(' ')[0])}! Recebemos o seu pagamento, e já vamos preparar a sua peça.</p>
<table role="presentation" style="width:100%;border-collapse:collapse">
${p.itens.map((i) => linha(`${i.quantidade} × ${escapar(i.nome)}`, reais(i.preco * i.quantidade))).join('\n')}
${linha('Frete', p.valor_frete ? reais(p.valor_frete) : 'grátis')}
${linha(`Total (${forma})`, reais(p.valor_total), true)}
</table>
${p.personalizacao ? `<p style="margin:14px 0 0"><b>Na peça:</b> ${escapar(p.personalizacao)}</p>` : ''}
<p style="margin:14px 0 0"><b>Entrega:</b> ${entrega}</p>
<p style="margin:14px 0 0">${proximo}</p>
<p style="margin:20px 0 0"><a href="${linkDoPedido(p)}" style="display:inline-block;background:#7a5236;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:99px">Acompanhar o pedido</a></p>
<p style="margin:20px 0 0;font-size:14px;color:#8a6f5c">Dúvidas? Responda este e-mail ou <a href="https://wa.me/5573981063937" style="color:#7a5236">chame no WhatsApp</a>. Veja também as <a href="${SITE}/3d/trocas" style="color:#7a5236">trocas e devoluções</a>.</p>
<p style="margin:14px 0 0;font-size:12px;color:#8a6f5c">Perdigão &amp; Carneiro Tecnologias LTDA · CNPJ 68.508.547/0001-36 · Itabuna/BA</p>
</div></body></html>`
}

const linkDoPedido = (p: Pedido) => `${SITE}/3d/pedido?order_nsu=${p.id}`

export function montarEmails(p: Pedido, forma: string) {
  const itens = p.itens.map((i) => `${i.quantidade} x ${i.nome} (${reais(i.preco)} cada)`).join('\n')
  const e = p.endereco
  const entrega = e
    ? `${p.frete.nome}. ${p.frete.prazo}.\n${e.rua}, ${e.numero}${e.complemento ? `, ${e.complemento}` : ''}\n${e.bairro}, ${e.cidade}/${e.uf}, CEP ${e.cep}`
    : `${p.frete.nome}. ${p.frete.prazo}`
  const proximo = e ? 'Quando o pedido for postado, mandamos o código de rastreio pelo WhatsApp.' : 'Quando a peça ficar pronta, combinamos a retirada pelo WhatsApp.'
  const resumo =
    `${itens}\n${p.personalizacao ? `\nNa peça: ${p.personalizacao}\n` : ''}${p.embalagem ? `\nEmbalagem: ${p.embalagem}\n` : ''}\nSubtotal: ${reais(p.valor_itens)}\n` +
    `Frete: ${p.valor_frete ? reais(p.valor_frete) : 'grátis'}\nTotal: ${reais(p.valor_total)} (${forma})\n\nEntrega\n${entrega}`
  return {
    loja: {
      assunto: `Pedido ${p.numero} pago: ${p.itens.map((i) => `${i.quantidade} x ${i.nome}`).join(', ')}`,
      texto:
        `Pedido ${p.numero}, pago.\n\n${resumo}\n\nCliente\n${p.cliente.nome}\nCPF ${p.cliente.cpf}\n${p.cliente.email}\n` +
        `WhatsApp: https://wa.me/55${p.cliente.telefone}\n\nGestor: ${SITE}/gestor3d`,
    },
    cliente: {
      assunto: `P&C TEC 3D: pedido ${p.numero} confirmado`,
      html: htmlDoCliente(p, forma, proximo),
      texto:
        `Olá, ${p.cliente.nome.split(' ')[0]}!\n\nO pagamento do pedido ${p.numero} foi confirmado, e já vamos preparar a sua peça.\n\n${resumo}\n\n` +
        `${proximo}\n\nAcompanhe o pedido: ${linkDoPedido(p)}\n` +
        `Trocas e devoluções: ${SITE}/3d/trocas\nDúvidas? Responda este e-mail ou chame em https://wa.me/5573981063937\n\n` +
        `P&C TEC 3D\nPerdigão & Carneiro Tecnologias LTDA, CNPJ 68.508.547/0001-36`,
    },
  }
}

async function avisarPorEmail(p: Pedido, forma: string): Promise<void> {
  const e = montarEmails(p, forma)
  const { SMTP_USER, SMTP_PASS } = process.env
  if (teste()) {
    console.log(`\n[loja · modo teste] ${e.loja.assunto}\n${e.loja.texto}\n\n[para o cliente] ${e.cliente.assunto}\n${e.cliente.texto}\n`)
    return
  }
  if (!SMTP_USER || !SMTP_PASS) {
    console.error(`[loja] pedido ${p.numero} pago, mas SMTP_USER/SMTP_PASS não estão configurados`)
    return
  }
  const usuario = SMTP_USER.trim()
  const loja = (process.env.LOJA_PARA || 'pec3d@pectecs.com.br').trim()
  const transporte = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: usuario, pass: SMTP_PASS.replace(/\s+/g, '') },
  })
  const daLoja = (process.env.LOJA_DE || 'pec3d@pectecs.com.br').trim()
  const from = { name: 'P&C TEC 3D', address: daLoja }
  // Um não depende do outro. Se falhar, o pedido já está pago e aparece no gestor.
  const envios = await Promise.allSettled([
    transporte.sendMail({ from, to: loja, replyTo: p.cliente.email, subject: e.loja.assunto, text: e.loja.texto }),
    transporte.sendMail({ from, to: p.cliente.email, replyTo: daLoja, subject: e.cliente.assunto, text: e.cliente.texto, html: e.cliente.html }),
  ])
  envios.forEach((r, i) => {
    if (r.status === 'rejected') console.error(`[loja] e-mail do pedido ${p.numero} para ${i ? 'o cliente' : 'a loja'} falhou:`, (r.reason as Error)?.message ?? '')
  })
}
