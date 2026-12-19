// P&C TEC 3D — página de compra (/3d/comprar?p=<slug>): quantidade, frete, dados e pagamento.
// O preço mostrado aqui é só para a pessoa ver: quem calcula de verdade é o servidor (api/lojapedido.ts).
// O pagamento é na página da InfinitePay; nenhum dado de cartão passa por este site.
import { SUPABASE_URL, SUPABASE_CHAVE, compraOnline, fotosDaPeca, urlFoto, urlMiniatura, urlProduto, linkWhatsApp, mensagemCompra } from './sb.js'
import './movimento.js'

const $ = (id) => document.getElementById(id)
const form = $('form-compra')
const slug = new URLSearchParams(location.search).get('p') || ''
const reais = (centavos) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const MAXIMO = 20
const GUARDADO = `pec3d-compra-${slug}`

let peca = null
let quantidade = 1
let embalagens = [] // {id, nome, descricao, preco (centavos), cabem}
let embalagem = null
let opcoes = []
let escolhida = ''
let pedidoDeFrete = 0

const centavos = () => Math.round(Number(peca.preco) * 100)
const frete = () => opcoes.find((o) => o.id === escolhida)
const caixas = () => Math.ceil(quantidade / embalagem.cabem)
const subtotal = () => centavos() * quantidade + embalagem.preco * caixas()

async function chamar(rota, corpo) {
  let r
  try {
    r = await fetch(`/api/${rota}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })
  } catch {
    throw { erro: 'Sem conexão com a internet. Tente de novo.' }
  }
  const d = await r.json().catch(() => ({ erro: 'Algo deu errado. Tente de novo.' }))
  if (!r.ok) throw d
  return d
}

// ---------- mensagens ----------
function erro(texto, campo) {
  for (const e of form.querySelectorAll('[aria-invalid]')) e.removeAttribute('aria-invalid')
  $('erro').textContent = texto || ''
  $('erro').hidden = !texto
  if (!texto) return
  const alvo = campo && form.elements[campo]
  if (alvo?.focus) {
    alvo.setAttribute('aria-invalid', 'true')
    alvo.focus()
  } else $('erro').scrollIntoView({ block: 'center' })
}

function indisponivel() {
  form.hidden = true
  $('fechado').hidden = false
  $('carregando').hidden = true
  if (peca) $('fechado-zap').href = linkWhatsApp(mensagemCompra(peca))
}

// ---------- tela ----------
function desenhar() {
  const f = frete()
  const sub = subtotal()
  $('quantidade').textContent = quantidade
  $('menos').disabled = quantidade <= 1
  $('mais').disabled = quantidade >= MAXIMO
  $('r-pecas').textContent = reais(centavos() * quantidade)
  for (const id of ['r-embalagem', 'r-embalagem-rotulo']) $(id).hidden = !embalagem.preco
  $('r-embalagem-rotulo').textContent = `${caixas()} × ${embalagem.nome}`
  $('r-embalagem').textContent = reais(embalagem.preco * caixas())
  $('r-frete').textContent = f ? (f.preco ? reais(f.preco) : 'Grátis') : 'Escolha a entrega'
  $('r-total').textContent = reais(sub + (f ? f.preco : 0))
  $('pagar').disabled = !f
  $('endereco').hidden = !f || f.id === 'retirada'
  $('dados').hidden = !f
}

function opcao(grupo, o, marcada) {
  const l = document.createElement('label')
  l.className = 'opcao'
  const i = document.createElement('input')
  i.type = 'radio'
  i.name = grupo
  i.value = o.id
  i.checked = marcada
  const t = document.createElement('span')
  const n = document.createElement('b')
  n.textContent = o.nome
  t.append(n, o.detalhe)
  const p = document.createElement('strong')
  p.textContent = o.valor
  l.append(i)
  if (o.foto) {
    const img = document.createElement('img')
    img.src = urlFoto(o.foto)
    img.alt = ''
    l.append(img)
  }
  l.append(t, p)
  return l
}

function desenharFretes() {
  $('fretes').replaceChildren(...opcoes.map((o) => opcao('frete', { ...o, detalhe: o.prazo, valor: o.preco ? reais(o.preco) : 'Grátis' }, o.id === escolhida)))
  $('fretes').hidden = !opcoes.length
}

// Com uma embalagem só e sem custo, não há o que escolher
function desenharEmbalagens() {
  $('bloco-embalagem').hidden = embalagens.length === 1 && !embalagens[0].preco
  $('embalagens').replaceChildren(
    ...embalagens.map((e) =>
      opcao(
        'embalagem',
        { ...e, detalhe: [e.descricao, e.cabem > 1 && `Cabem até ${e.cabem} unidades.`].filter(Boolean).join(' '), valor: e.preco ? `+ ${reais(e.preco)}${e.cabem === 1 ? ' cada' : ''}` : 'Sem custo' },
        e === embalagem,
      ),
    ),
  )
}

async function calcular() {
  const cep = form.cep.value.replace(/\D/g, '')
  if (cep.length !== 8) return
  const vez = ++pedidoDeFrete
  $('frete-aviso').textContent = 'Calculando o frete…'
  try {
    const d = await chamar('lojafrete', { slug, quantidade, cep, embalagem: embalagem.id })
    if (vez !== pedidoDeFrete) return // a pessoa já mudou o CEP ou a quantidade
    opcoes = d.opcoes
    if (!frete()) escolhida = ''
    // completa só o que está vazio ou veio de outro CEP
    for (const k of ['rua', 'bairro', 'cidade', 'uf']) {
      const el = form.elements[k]
      if (d.endereco[k] && (!el.value || el.dataset.doCep === el.value)) {
        el.value = d.endereco[k]
        el.dataset.doCep = d.endereco[k]
      }
    }
    $('frete-aviso').textContent = opcoes.length > 1 ? 'Escolha como quer receber:' : 'Não há envio para esse CEP. Você pode retirar em Itabuna ou chamar no WhatsApp.'
    erro('')
  } catch (e) {
    if (vez !== pedidoDeFrete) return
    opcoes = []
    escolhida = ''
    $('frete-aviso').textContent = e.erro || 'Não conseguimos calcular o frete agora.'
  }
  desenharFretes()
  desenhar()
}

// ---------- guarda o que a pessoa digitou, só nesta aba (sem o CPF) ----------
const CAMPOS = ['personalizacao', 'cep', 'nome', 'email', 'telefone', 'rua', 'numero', 'complemento', 'bairro', 'cidade', 'uf']
function guardar() {
  try {
    sessionStorage.setItem(GUARDADO, JSON.stringify({ quantidade, embalagem: embalagem.id, campos: Object.fromEntries(CAMPOS.map((c) => [c, form.elements[c].value])) }))
  } catch {
    // navegação privada: segue sem guardar
  }
}
function recuperar() {
  try {
    const d = JSON.parse(sessionStorage.getItem(GUARDADO))
    if (!d) return
    quantidade = Math.min(MAXIMO, Math.max(1, Number(d.quantidade) || 1))
    embalagem = embalagens.find((e) => e.id === d.embalagem) || embalagem
    for (const c of CAMPOS) form.elements[c].value = d.campos?.[c] || ''
  } catch {
    // nada guardado
  }
}

function mudarQuantidade(n) {
  quantidade = Math.min(MAXIMO, Math.max(1, n))
  desenhar()
  guardar()
  calcular()
}

let espera
$('menos').addEventListener('click', () => mudarQuantidade(quantidade - 1))
$('mais').addEventListener('click', () => mudarQuantidade(quantidade + 1))
form.addEventListener('input', (ev) => {
  if (ev.target.name === 'embalagem') {
    embalagem = embalagens.find((e) => e.id === ev.target.value)
    desenhar()
    calcular()
  }
  guardar()
  if (ev.target.hasAttribute('aria-invalid')) erro('') // a pessoa está corrigindo
  if (ev.target.name === 'frete') {
    escolhida = ev.target.value
    desenhar()
  }
  if (ev.target.name === 'cep') {
    const n = ev.target.value.replace(/\D/g, '').slice(0, 8)
    ev.target.value = n.length > 5 ? `${n.slice(0, 5)}-${n.slice(5)}` : n
    clearTimeout(espera)
    espera = setTimeout(calcular, 250)
  }
})

form.addEventListener('submit', async (ev) => {
  ev.preventDefault()
  const f = frete()
  if (!f) return erro('Digite o CEP e escolha a entrega.', 'cep')
  const botao = $('pagar')
  botao.disabled = true
  botao.textContent = 'Abrindo o pagamento…'
  erro('')
  try {
    const corpo = Object.fromEntries([...CAMPOS, 'cpf', 'site'].map((c) => [c, form.elements[c].value]))
    const d = await chamar('lojapedido', { ...corpo, slug, quantidade, embalagem: embalagem.id, frete: f.id, total: subtotal() + f.preco })
    location.href = d.url
  } catch (e) {
    botao.textContent = 'Ir para o pagamento'
    botao.disabled = false
    if (e.campo === 'frete') await calcular()
    erro(e.erro || 'Algo deu errado. Tente de novo.', e.campo)
  }
})
// voltou do pagamento pelo botão do navegador: o botão não pode ficar preso em "Abrindo…"
addEventListener('pageshow', () => {
  $('pagar').textContent = 'Ir para o pagamento'
  if (peca) desenhar()
})

async function iniciar() {
  try {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return indisponivel()
    const ler = async (consulta) => {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/${consulta}`, { headers: { apikey: SUPABASE_CHAVE } })
      return r.ok ? r.json() : []
    }
    const [[achada], todas] = await Promise.all([
      ler(`produtos?select=*&slug=eq.${slug}&status=eq.ativo&limit=1`),
      ler('embalagens?select=id,nome,descricao,preco,foto&ativa=eq.true&order=ordem.asc,nome.asc'),
    ])
    peca = achada || null
    const cabem = new Map((peca?.embalagens || []).map((l) => [l.id, Number(l.cabem)]))
    embalagens = todas.filter((e) => cabem.get(e.id) >= 1).map((e) => ({ ...e, preco: Math.round(Number(e.preco) * 100), cabem: cabem.get(e.id) }))
    embalagem = embalagens[0] || null
  } catch {
    peca = null
  }
  if (!peca || !compraOnline(peca) || !embalagem) return indisponivel()

  document.title = `Comprar ${peca.nome} — P&C TEC 3D`
  $('nome-peca').textContent = peca.nome
  $('preco-peca').textContent = `${reais(centavos())} cada`
  $('voltar').href = urlProduto(slug)
  const foto = fotosDaPeca(peca)[0]
  $('foto-peca').src = foto ? urlMiniatura(foto.caminho) : '/3d/logo-sm.webp'
  const personaliza = (peca.personalizacao || []).length > 0
  $('bloco-personalizacao').hidden = !personaliza
  form.personalizacao.required = personaliza
  recuperar()
  desenharEmbalagens()
  $('carregando').hidden = true
  form.hidden = false
  desenhar()
  calcular()
}
iniciar()
