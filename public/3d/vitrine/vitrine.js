// P&C TEC 3D — vitrine de nichos por categoria (/3d/vitrine): passear pelas peças e ir para a compra.
// Os produtos vêm do catálogo no Supabase (mesma leitura pública do /3d/catalogo). Cada categoria
// (linha) vira uma "parede" com até 5 nichos; troca-se de parede deslizando para o lado, pelas
// setas ou pelas abas. Tocar num nicho aproxima a câmera, desfoca e escurece o resto e mostra o
// painel; setas (← →) trocam de peça na mesma parede; "Voltar à vitrine" (Esc) afasta.
import { SUPABASE_URL, SUPABASE_CHAVE, urlFoto, fotoDaPeca, fotosParaCompra, textoPreco, ordemCategoria, ligarComprar, urlProduto } from '/3d/sb.js'

ligarComprar()
import { criarPassagem, ligarGestos, PAGINAS } from '/3d/seguir.js'
// a Vitrine fica entre o Início (em cima) e Personalizar (embaixo): passando da última categoria, desce;
// voltando antes da primeira, sobe
const passagem = criarPassagem({ ant: PAGINAS.inicio, prox: PAGINAS.personalizar })
const seguir = {
  el: null,
  mostrar(sim) {
    if (!this.el) {
      this.el = document.createElement('button')
      this.el.type = 'button'
      this.el.className = 'vdica-prox'
      this.el.innerHTML = '<span>Continue para Personalizar</span><b aria-hidden="true">↓</b>'
      this.el.addEventListener('click', () => passagem.ir('baixo'))
      document.body.append(this.el)
    }
    this.el.classList.toggle('vdica-prox--ver', !!sim)
  },
}

const POR_PAREDE = 5
const NOMES_LINHA = { religiosa: 'Religiosas', 'chaveiros-personalizados': 'Chaveiros', quadros: 'Quadros' }
const nomeLinha = (l) => NOMES_LINHA[l] || (l ? l.charAt(0).toUpperCase() + l.slice(1).replace(/-/g, ' ') : 'Outras')

// reserva, se o Supabase não responder
const RESERVA = [
  { slug: 'kit-canto-de-fe', categoria: 'Fé e Devoção', nome: 'Kit Canto de Fé', linha: 'religiosa', status: 'sob_encomenda', descricao: 'Um cantinho de oração para decorar e presentear: a bandeja branca canelada com Nossa Senhora Aparecida em bege rosado e o “ORE e confie” branco com o mini Jesus sentado. Terço não incluso.', credito: 'Frase “Ore e confie” baseada no modelo de alegongu (MakerWorld), licença CC BY.', cores: ['branco', 'bege rosado'], personalizacao: [], material: 'PLA', fotos: [{ caminho: '/3d/fotos/kit-canto-de-fe-2.webp', tipo: 'foto' }] },
  { slug: 'chaveiros-personalizados', categoria: 'Personalizados com nome', nome: 'Chaveiros personalizados', linha: 'chaveiros-personalizados', status: 'ativo', descricao: 'Chaveiros fofos e divertidos, com o nome que você quiser e nas cores que preferir: para presentear ou levar sempre com você. Fotos ilustrativas dos modelos.', cores: [], personalizacao: ['Nome à sua escolha', 'Cores à sua escolha'], material: 'PLA', fotos: [{ caminho: '/3d/fotos/chaveiros-personalizados-pctec.webp', tipo: 'foto' }] },
]

const $ = (id) => document.getElementById(id)
const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches
const t = (ms) => (reduzir ? 0 : ms)
const ehCelular = () => innerWidth <= 820 || innerWidth / innerHeight <= 4 / 5
const camera = $('camera')

// ---------- dados ----------
async function carregarProdutos() {
  try {
    const ctrl = new AbortController()
    const tempo = setTimeout(() => ctrl.abort(), 6000)
    const r = await fetch(`${SUPABASE_URL}/rest/v1/produtos?select=slug,nome,descricao,preco,status,credito,fotos,ordem,linha,categoria,cores,personalizacao,material&status=not.in.(pausado,rascunho)&order=ordem.asc,nome.asc`, { headers: { apikey: SUPABASE_CHAVE }, signal: ctrl.signal })
    clearTimeout(tempo)
    if (!r.ok) throw new Error()
    const lista = await r.json()
    return Array.isArray(lista) && lista.length ? lista : RESERVA
  } catch {
    return RESERVA
  }
}

// nome: o fim vai em cursiva ("Kit Canto" + "de Fé")
function partirNome(nome) {
  const p = nome.split(' ')
  if (p.length < 2) return [nome, '']
  let corte = p.length - 1
  if (corte > 1 && ['de', 'da', 'do', 'e', 'com', 'a', 'sua'].includes(p[corte - 1].toLowerCase())) corte--
  return [p.slice(0, corte).join(' '), p.slice(corte).join(' ')]
}

// ---------- estado ----------
let pecas = [] // [{...produto, foto, parede}]
let paredes = [] // [{linha, nome, parte, total, indices: []}]
let paredeAtual = 0
let estado = 'vitrine' // vitrine | ocupado | perto
let atual = 0
let alvoCamera = ''
const nichos = []
const reflexos = []
const alvos = []
const etiquetas = []

function montar(produtos) {
  // agrupa por linha, na ordem do catálogo, em paredes de até 5
  const grupos = new Map()
  for (const p of produtos) {
    const cat = p.categoria || nomeLinha(p.linha)
    if (!grupos.has(cat)) grupos.set(cat, [])
    grupos.get(cat).push(p)
  }
  const ordenados = [...grupos].sort(([a], [b]) => ordemCategoria(a) - ordemCategoria(b) || a.localeCompare(b, 'pt-BR'))
  for (const [linha, itens] of ordenados) {
    const total = Math.ceil(itens.length / POR_PAREDE)
    for (let k = 0; k < total; k++) {
      const parede = { linha, nome: linha, parte: k + 1, total, indices: [] }
      for (const p of itens.slice(k * POR_PAREDE, (k + 1) * POR_PAREDE)) {
        parede.indices.push(pecas.length)
        pecas.push({ ...p, foto: fotoDaPeca(p), parede: paredes.length })
      }
      paredes.push(parede)
    }
  }

  const nichosEl = $('nichos')
  const ui = $('ui')
  pecas.forEach((p, i) => {
    const n = document.createElement('div')
    n.className = 'nicho'
    const dentro = document.createElement('div')
    dentro.className = 'nicho__dentro'
    if (p.foto) {
      const img = document.createElement('img')
      img.src = urlFoto(p.foto.caminho)
      img.alt = ''
      dentro.append(img)
      if (p.foto.tipo === 'ilustrativa') {
        const selo = document.createElement('span')
        selo.className = 'nicho__selo'
        selo.textContent = 'Foto ilustrativa'
        dentro.append(selo)
      }
    } else {
      dentro.innerHTML = '<div class="nicho__vazio"><img src="/3d/logo-sm.webp" alt="" /><span>Foto em breve</span></div>'
    }
    n.append(dentro)
    n.insertAdjacentHTML('beforeend', '<span class="nicho__luz"></span><span class="nicho__brilho"></span>')
    nichosEl.append(n)
    nichos.push(n)

    const r = document.createElement('div')
    r.className = 'reflexo'
    r.innerHTML = n.outerHTML
    nichosEl.append(r)
    reflexos.push(r)

    const a = document.createElement('button')
    a.type = 'button'
    a.className = 'alvo'
    a.setAttribute('aria-label', `${p.nome}, ${textoPreco(p).toLowerCase()}`)
    a.addEventListener('mouseenter', () => destacar(i))
    a.addEventListener('focus', () => destacar(i))
    a.addEventListener('mouseleave', () => destacar(-1))
    a.addEventListener('blur', () => destacar(-1))
    a.addEventListener('click', () => abrir(i))
    ui.append(a)
    alvos.push(a)

    const e = document.createElement('div')
    e.className = 'etiqueta'
    e.innerHTML = '<b></b><span><svg viewBox="0 0 10 9"><path d="M5 9S0 5.9 0 2.7A2.5 2.5 0 0 1 5 1.6 2.5 2.5 0 0 1 10 2.7C10 5.9 5 9 5 9z"/></svg><i></i></span>'
    e.querySelector('b').textContent = p.nome
    e.querySelector('i').textContent = `N°${String(i + 1).padStart(2, '0')} · ${textoPreco(p)}`
    e.querySelector('i').style.fontStyle = 'normal'
    ui.append(e)
    etiquetas.push(e)
  })

  // abas das categorias
  // uma aba por categoria; leva à primeira parede dela (as outras, deslizando)
  const cats = $('cats')
  paredes.forEach((w, k) => {
    if (w.parte !== 1) return
    const b = document.createElement('button')
    b.type = 'button'
    b.dataset.cat = w.linha
    b.append(w.nome)
    if (w.total > 1) b.insertAdjacentHTML('beforeend', '<small></small>')
    b.addEventListener('click', () => irParaParede(k))
    cats.append(b)
  })
}

// ---------- posições: cada parede ocupa uma tela, lado a lado ----------
let rects = []
function posicionar() {
  const W = innerWidth
  const H = innerHeight
  const cel = ehCelular()
  document.body.classList.toggle('celular', cel)
  rects = []
  let chaoTopo = 0
  let fonteEtiqueta
  let alturaNichoMax = 0
  if (!cel) {
    const u = Math.max(W / 1440, H / 960)
    const n = Math.min(W / 1440, H / 900)
    const fl = (W - 1440 * u) / 2
    const ft = Math.max((H - 960 * u) / 2, 128 * n - 150 * u)
    const w = 236
    const h = 360
    const gap = 40
    paredes.forEach((parede, k) => {
      const qtd = parede.indices.length
      const total = qtd * w + (qtd - 1) * gap
      const x0 = (1440 - total) / 2
      parede.indices.forEach((i, j) => {
        rects[i] = { x: k * W + fl + (x0 + j * (w + gap)) * u, y: ft + 150 * u, w: w * u, h: h * u }
      })
    })
    chaoTopo = ft + 522 * u
    fonteEtiqueta = 19.5 * u
    alturaNichoMax = ft + 330 * u
    const fimEtiquetas = ft + 590 * u
    // o texto de baixo nunca encosta nos nomes dos nichos: mede a altura de verdade e, se não couber,
    // esconde a linha de cima e a frase (fica título, categorias e botão)
    const texto = $('texto')
    texto.classList.remove('sem-frase', 'apertado')
    const livre = H - fimEtiquetas - 14 * n
    let alt = texto.offsetHeight
    // primeiro some a frase; se ainda não couber, também a linha de cima
    for (const c of ['sem-frase', 'apertado']) {
      if (alt + 16 <= livre) break
      texto.classList.add(c)
      alt = texto.offsetHeight
    }
    texto.style.bottom = `${Math.max(16, Math.min(50 * n, livre - alt))}px`
  } else {
    const p = Math.min(W / 390, H / 844)
    const prop = 360 / 236
    const linha = (k, qtd, w, top) => {
      const total = qtd * w + (qtd - 1) * 14 * p
      return Array.from({ length: qtd }, (_, j) => ({ x: k * W + (W - total) / 2 + j * (w + 14 * p), y: top, w, h: w * prop }))
    }
    // o chão fica na altura da parede mais cheia (2 + 3); paredes com menos nichos encostam nele
    const ESPACO = 58 * p // entre as filas: cabe o nome (2 linhas) e o preço da fila de cima
    const fundo = 118 * p + 112 * p * prop + ESPACO + 92 * p * prop
    paredes.forEach((parede, k) => {
      const qtd = parede.indices.length
      let rs
      if (qtd <= 2) rs = linha(k, qtd, 132 * p, 0)
      else if (qtd === 3) rs = linha(k, 3, 104 * p, 0)
      else {
        const cima = linha(k, 2, qtd === 4 ? 104 * p : 112 * p, 0)
        const baixo = linha(k, qtd - 2, qtd === 4 ? 104 * p : 92 * p, cima[0].h + ESPACO)
        rs = [...cima, ...baixo]
      }
      const desce = fundo - Math.max(...rs.map((r) => r.y + r.h))
      rs.forEach((r) => (r.y += desce))
      parede.indices.forEach((i, j) => (rects[i] = rs[j]))
    })
    chaoTopo = fundo + 2 * p
    fonteEtiqueta = 13 * p
    alturaNichoMax = 128 * p + 120 * p
    $('texto').style.bottom = ''
    $('texto').classList.remove('sem-frase', 'apertado')
  }
  // parede e chão cobrem todas as telas
  for (const id of ['parede', 'chao']) Object.assign($(id).style, { left: `${-0.4 * W}px`, right: 'auto', width: `${(paredes.length + 0.8) * W}px` })
  $('chao').style.top = `${chaoTopo}px`
  rects.forEach((r, i) => {
    Object.assign(nichos[i].style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` })
    nichos[i].style.setProperty('--esc', r.w / 236)
    // no celular, só a última fila reflete no chão
    const ultimaFila = !cel || r.y + r.h >= chaoTopo - 4
    reflexos[i].hidden = !ultimaFila
    Object.assign(reflexos[i].style, { left: `${r.x}px`, top: `${chaoTopo + 2}px`, width: `${r.w}px`, height: `${r.h}px` })
    etiquetas[i].style.fontSize = `${fonteEtiqueta}px`
  })
  for (const s of ['cat-ant', 'cat-prox']) $(s).style.top = `${alturaNichoMax}px`
  atualizarTela()
}

// alvos e etiquetas ficam fora da câmera: só os da parede atual, em coordenadas da tela
function atualizarTela() {
  const W = innerWidth
  const cel = document.body.classList.contains('celular')
  pecas.forEach((p, i) => {
    const r = rects[i]
    const naTela = p.parede === paredeAtual
    const x = r.x - paredeAtual * W
    Object.assign(alvos[i].style, { left: `${x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, display: naTela ? '' : 'none' })
    Object.assign(etiquetas[i].style, { left: `${x + r.w / 2}px`, top: `${r.y + r.h + (cel ? 6 : 16 * (r.w / 236))}px`, display: naTela ? '' : 'none', width: cel ? `${r.w + 10}px` : '' })
  })
  const pa = paredes[paredeAtual]
  seguir.mostrar(estado === 'vitrine' && paredeAtual === paredes.length - 1)
  for (const b of $('cats').children) {
    const ativa = b.dataset.cat === pa.linha
    b.setAttribute('aria-current', ativa ? 'true' : 'false')
    if (ativa) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduzir ? 'auto' : 'smooth' })
    const parte = b.querySelector('small')
    if (parte) parte.textContent = ativa ? `${pa.parte}/${pa.total}` : ''
  }
  $('cat-ant').hidden = paredes.length < 2
  $('cat-prox').hidden = paredes.length < 2
  if (estado === 'vitrine') {
    alvoCamera = `translate(${-paredeAtual * W}px, 0px) scale(1)`
    camera.animate([{ transform: alvoCamera }], { duration: 0, fill: 'forwards' })
  }
}

// ---------- animações ----------
const anima = (el, quadros, dur, opcoes = {}) => el.animate(quadros, { duration: t(dur), fill: 'forwards', easing: 'ease', ...opcoes })
const fade = (el, para, dur, opcoes) => anima(el, [{ opacity: getComputedStyle(el).opacity }, { opacity: para }], dur, { easing: 'ease-out', ...opcoes })
const espera = (ms) => new Promise((ok) => setTimeout(ok, t(ms)))

function destacar(i) {
  if (estado !== 'vitrine') return
  nichos.forEach((n, k) => fade(n.querySelector('.nicho__brilho'), k === i ? 0.85 : 0, 250))
  etiquetas.forEach((e, k) => fade(e, k === i ? 1 : 0, 250))
}

// troca de parede (categoria): a câmera corre para o lado, com um leve borrão no meio do caminho
async function irParaParede(k) {
  if (estado !== 'vitrine' || paredes.length < 2) return
  k = (k + paredes.length) % paredes.length
  if (k === paredeAtual) return
  estado = 'ocupado'
  const W = innerWidth
  const de = alvoCamera
  paredeAtual = k
  etiquetas.forEach((e) => fade(e, 0, 150))
  const para = `translate(${-k * W}px, 0px) scale(1)`
  const pulso = [{ filter: 'blur(0px)' }, { filter: 'blur(3px)', offset: 0.45 }, { filter: 'blur(0px)' }]
  ;[...nichos, ...reflexos].forEach((el) => anima(el, pulso, 900, { easing: 'ease-in-out', fill: 'none' }))
  await anima(camera, [{ transform: de }, { transform: para }], 900, { easing: 'cubic-bezier(.65,0,.25,1)' }).finished
  alvoCamera = para
  estado = 'vitrine'
  atualizarTela()
}

function transformDe(i) {
  const r = rects[i]
  const W = innerWidth
  const H = innerHeight
  const cel = document.body.classList.contains('celular')
  const S = cel ? Math.min((0.74 * W) / r.w, (0.4 * H) / r.h) : Math.min((0.278 * W) / r.w, (0.9 * H) / r.h)
  const [tx0, ty0] = cel ? [0.5 * W, 0.33 * H] : [0.51 * W, 0.53 * H]
  const cx = r.x + r.w / 2
  const cy = r.y + r.h / 2
  return `translate(${tx0 - cx * S}px, ${ty0 - cy * S}px) scale(${S})`
}

const resto = (i) => [$('parede'), $('chao'), ...nichos.filter((_, k) => k !== i), ...reflexos]
const FILTRO_IDA = [{ filter: 'brightness(1) blur(0px)' }, { filter: 'brightness(.7) blur(5px)', offset: 0.4 }, { filter: 'brightness(.34) blur(1.6px)' }]
const FILTRO_VOLTA = [{ filter: 'brightness(.34) blur(1.6px)' }, { filter: 'brightness(.7) blur(4px)', offset: 0.5 }, { filter: 'brightness(1) blur(0px)' }]
const FILTRO_TROCA = [{ filter: 'brightness(.34) blur(1.6px)' }, { filter: 'brightness(.55) blur(5px)', offset: 0.4 }, { filter: 'brightness(.34) blur(1.6px)' }]

function preencher(i) {
  const p = pecas[i]
  const parede = paredes[p.parede]
  const pos = parede.indices.indexOf(i)
  $('p-olho').textContent = `${parede.nome} · N°${String(i + 1).padStart(2, '0')}`
  const [a, b] = partirNome(p.nome)
  const nome = $('p-nome')
  nome.textContent = b ? `${a} ` : a
  if (b) {
    const em = document.createElement('em')
    em.textContent = b
    nome.append(em)
  }
  $('p-desc').textContent = p.descricao || ''
  $('p-credito').hidden = !p.credito
  $('p-credito').textContent = p.credito || ''
  $('p-material').textContent = p.material || 'PLA'
  $('p-cores').textContent = (p.cores || []).join(', ') || 'À sua escolha'
  $('p-pers').textContent = (p.personalizacao || []).join(' · ') || 'Cores do seu jeito'
  $('p-preco').textContent = textoPreco(p)
  $('comprar').dataset.comprar = p.nome
  $('comprar').dataset.fotos = fotosParaCompra(p)
  $('comprar').textContent = p.status === 'esgotado' ? 'Encomendar pelo Instagram' : 'Comprar pelo Instagram'
  $('ver-no-catalogo').href = p.slug ? urlProduto(p.slug) : '/3d/catalogo'
  $('p-selo').textContent = p.foto?.tipo === 'ilustrativa' ? 'Foto ilustrativa' : p.foto ? 'Peça P&C TEC 3D' : 'Foto em breve'
  $('p-contagem').textContent = `${String(pos + 1).padStart(2, '0')} / ${String(parede.indices.length).padStart(2, '0')}`
  const umSo = parede.indices.length < 2
  $('anterior').disabled = umSo
  $('proximo').disabled = umSo
  $('anterior').style.opacity = umSo ? 0.35 : 1
  $('proximo').style.opacity = umSo ? 0.35 : 1
}

function mostrarPainel() {
  const painel = $('painel')
  painel.hidden = false
  ;[...painel.querySelectorAll('.g')].forEach((g, k) =>
    anima(g, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], 420, { delay: t(k * 130), easing: 'ease-out' }),
  )
}
async function esconderPainel() {
  ;[...$('painel').querySelectorAll('.g')].forEach((g) => fade(g, 0, 200))
  await espera(200)
}

async function abrir(i) {
  if (estado !== 'vitrine') return
  estado = 'ocupado'
  atual = i
  preencher(i)
  document.body.classList.add('perto')
  seguir.mostrar(false)
  etiquetas.forEach((e) => fade(e, 0, 300))
  nichos.forEach((n, k) => fade(n.querySelector('.nicho__brilho'), k === i ? 1 : 0, 600))
  fade($('texto'), 0, 300)
  fade($('dica'), 0, 300)
  fade($('sombra'), 1, 1400, { delay: t(200) })
  resto(i).forEach((el) => anima(el, FILTRO_IDA, 1400, { easing: 'ease-in-out' }))
  nichos[i].animate([{ filter: 'none' }], { duration: 0, fill: 'forwards' })
  const de = alvoCamera
  alvoCamera = transformDe(i)
  await anima(camera, [{ transform: de }, { transform: alvoCamera }], 1400, { easing: 'cubic-bezier(.55,0,.22,1)' }).finished
  await espera(100)
  mostrarPainel()
  estado = 'perto'
  $('voltar').focus({ preventScroll: true })
}

async function voltar() {
  if (estado !== 'perto') return
  estado = 'ocupado'
  await esconderPainel()
  $('painel').hidden = true
  fade($('sombra'), 0, 900)
  nichos.forEach((n) => fade(n.querySelector('.nicho__brilho'), 0, 900))
  resto(atual).forEach((el) => anima(el, FILTRO_VOLTA, 1250, { easing: 'ease-in-out' }))
  const para = `translate(${-paredeAtual * innerWidth}px, 0px) scale(1)`
  await anima(camera, [{ transform: alvoCamera }, { transform: para }], 1250, { easing: 'cubic-bezier(.5,0,.3,1)' }).finished
  alvoCamera = para
  document.body.classList.remove('perto')
  fade($('texto'), 1, 300)
  fade($('dica'), 1, 300)
  estado = 'vitrine'
  alvos[atual].focus({ preventScroll: true })
}

async function trocar(passo) {
  if (estado !== 'perto') return
  const lista = paredes[pecas[atual].parede].indices
  if (lista.length < 2) return
  estado = 'ocupado'
  const de = atual
  const para = lista[(lista.indexOf(atual) + passo + lista.length) % lista.length]
  await esconderPainel()
  nichos.forEach((n, k) => fade(n.querySelector('.nicho__brilho'), k === para ? 1 : 0, 1400))
  anima(nichos[de], FILTRO_IDA, 1400, { easing: 'ease-in-out' })
  nichos[para].animate([{ filter: 'none' }], { duration: t(300), fill: 'forwards' })
  ;[$('parede'), $('chao'), ...reflexos, ...nichos.filter((_, k) => k !== de && k !== para)].forEach((el) => anima(el, FILTRO_TROCA, 1400, { easing: 'ease-in-out' }))
  atual = para
  preencher(para)
  const novo = transformDe(para)
  const mov = anima(camera, [{ transform: alvoCamera }, { transform: novo }], 1400, { easing: 'cubic-bezier(.55,0,.22,1)' })
  alvoCamera = novo
  await mov.finished
  mostrarPainel()
  estado = 'perto'
}

// ---------- "Comprar pelo Instagram": a peça voa até a bolha do Instagram no topo ----------
function voar() {
  const img = nichos[atual].querySelector('.nicho__dentro img')
  if (!img) return
  const r = img.getBoundingClientRect()
  const lado = Math.min(r.width, r.height) * 0.62
  const x0 = r.left + r.width / 2 - lado / 2
  const y0 = r.top + r.height * 0.55 - lado / 2
  const b = $('bolha').getBoundingClientRect()
  const xb = b.left + b.width / 2 - lado / 2
  const yb = b.top + b.height / 2 - lado / 2
  const pico = Math.max(yb - 18, 6 + 0.11 * lado - lado / 2)
  const voo = document.createElement('div')
  voo.className = 'voo'
  Object.assign(voo.style, { width: `${lado}px`, height: `${lado}px` })
  const i = document.createElement('i')
  i.style.backgroundImage = `url("${img.src}")`
  voo.append(i)
  document.body.append(voo)
  const D = t(900)
  voo.animate([{ transform: `translateX(${x0}px)` }, { transform: `translateX(${xb}px)` }], { duration: D * 0.78, fill: 'forwards', easing: 'cubic-bezier(.4,0,.3,1)' })
  i.animate(
    [
      { transform: `translateY(${y0}px) scale(1)`, borderRadius: '18%' },
      { transform: `translateY(${(y0 + pico) / 2}px) scale(.5)`, borderRadius: '50%', offset: 0.4 },
      { transform: `translateY(${pico}px) scale(.22)`, borderRadius: '50%', offset: 0.72 },
      { transform: `translateY(${yb}px) scale(.06)`, borderRadius: '50%', opacity: 0.85 },
    ],
    { duration: D, fill: 'forwards', easing: 'linear' },
  )
  setTimeout(() => {
    voo.remove()
    anima($('bolha'), [{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(.92)' }, { transform: 'scale(1)' }], 480, { easing: 'ease-out', fill: 'none' })
  }, D)
}

// ---------- eventos ----------
$('voltar').addEventListener('click', voltar)
$('anterior').addEventListener('click', () => trocar(-1))
$('proximo').addEventListener('click', () => trocar(1))
$('cat-ant').addEventListener('click', () => irParaParede(paredeAtual - 1))
$('cat-prox').addEventListener('click', () => irParaParede(paredeAtual + 1))
$('comprar').addEventListener('click', () => voar()) // o link abre o Instagram em nova aba
addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') voltar()
  if (ev.key === 'ArrowRight') (estado === 'perto' ? trocar(1) : irParaParede(paredeAtual + 1))
  if (ev.key === 'ArrowLeft') (estado === 'perto' ? trocar(-1) : irParaParede(paredeAtual - 1))
})
// deslizar com o dedo ou o mouse, e rolagem lateral do trackpad
let inicioToque = null
// deslizar: com o dedo (eventos de toque: o navegador cancela o "pointer" quando acha que é rolagem)
// ou arrastando o mouse
function deslizou(dx, dy) {
  if (estado !== 'vitrine') return
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return irParaParede(paredeAtual + (dx < 0 ? 1 : -1))
  // para cima/baixo passa de categoria; nas pontas, quem cuida é a passagem entre páginas
  if (dy < -50 && Math.abs(dy) > Math.abs(dx) && paredeAtual < paredes.length - 1) irParaParede(paredeAtual + 1)
  if (dy > 50 && Math.abs(dy) > Math.abs(dx) && paredeAtual > 0) irParaParede(paredeAtual - 1)
}
$('cena').addEventListener('touchstart', (ev) => (inicioToque = ev.touches.length === 1 ? { x: ev.touches[0].clientX, y: ev.touches[0].clientY } : null), { passive: true })
addEventListener('touchend', (ev) => {
  if (!inicioToque) return
  const t = ev.changedTouches[0]
  const { x, y } = inicioToque
  inicioToque = null
  deslizou(t.clientX - x, t.clientY - y)
}, { passive: true })
let inicioMouse = null
$('cena').addEventListener('pointerdown', (ev) => (inicioMouse = ev.pointerType === 'mouse' ? { x: ev.clientX, y: ev.clientY } : null))
addEventListener('pointerup', (ev) => {
  if (!inicioMouse) return
  const { x, y } = inicioMouse
  inicioMouse = null
  deslizou(ev.clientX - x, ev.clientY - y)
})
let rodaTravada = false
addEventListener(
  'wheel',
  (ev) => {
    if (estado !== 'vitrine') return
    const d = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY
    const vertical = Math.abs(ev.deltaY) >= Math.abs(ev.deltaX)
    // nas pontas, a rolagem vertical é da passagem entre páginas (ligarGestos, lá embaixo)
    if (vertical && ((d > 0 && paredeAtual === paredes.length - 1) || (d < 0 && paredeAtual === 0))) return
    if (rodaTravada || Math.abs(d) < 20) return
    rodaTravada = true
    irParaParede(paredeAtual + (d > 0 ? 1 : -1))
    setTimeout(() => (rodaTravada = false), 1000)
  },
  { passive: true },
)

let eraCelular = ehCelular()
addEventListener('resize', () => {
  const agora = ehCelular()
  if (agora !== eraCelular) {
    eraCelular = agora
    document.getAnimations().forEach((a) => a.cancel())
    $('painel').hidden = true
    document.body.classList.remove('perto')
    estado = 'vitrine'
  }
  posicionar()
  if (estado === 'perto') {
    alvoCamera = transformDe(atual)
    camera.animate([{ transform: alvoCamera }], { duration: 0, fill: 'forwards' })
  }
})

montar(await carregarProdutos())
const catPedida = new URLSearchParams(location.search).get('cat')
if (catPedida) {
  const k = paredes.findIndex((w) => w.linha === catPedida)
  if (k >= 0) paredeAtual = k
} else if (document.documentElement.dataset.chegouDe === 'cima') {
  // subiu de Personalizar: a vitrine continua de onde ela "acabava", na última categoria
  paredeAtual = paredes.length - 1
}
posicionar()
document.body.classList.add('pronto')
document.fonts?.ready.then(posicionar)

// ---------- busca: acha a peça em qualquer categoria; tocar leva até ela ----------
const semAcento = (x) => (x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const campo = $('busca')
const caixa = $('resultados')
function buscar() {
  const termos = semAcento(campo.value).split(/\s+/).filter(Boolean)
  if (!termos.length) return (caixa.hidden = true)
  const achados = pecas
    .map((p, i) => ({ p, i, texto: semAcento([p.nome, p.categoria, p.descricao, ...(p.cores || []), ...(p.personalizacao || [])].join(' ')) }))
    .filter(({ texto }) => termos.every((t) => texto.includes(t)))
    // primeiro quem tem a palavra no nome
    .map((x) => ({ ...x, peso: termos.filter((t) => semAcento(x.p.nome).includes(t)).length }))
    .sort((a, b) => b.peso - a.peso || a.i - b.i)
  $('r-titulo').textContent = achados.length ? `${achados.length} ${achados.length === 1 ? 'peça' : 'peças'} para “${campo.value.trim()}”` : `Nada encontrado para “${campo.value.trim()}”`
  const lista = $('r-lista')
  lista.replaceChildren()
  for (const { p, i } of achados.slice(0, 30)) {
    const li = document.createElement('li')
    const b = document.createElement('button')
    b.type = 'button'
    const foto = p.foto ? `<img src="${urlFoto(p.foto.caminho.replace(/\.webp$/, '-480.webp'))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${urlFoto(p.foto.caminho)}'">` : '<img src="/3d/logo-sm.webp" alt="" class="sem-foto">'
    b.innerHTML = `${foto}<span><b></b><small></small></span>`
    b.querySelector('b').textContent = p.nome
    b.querySelector('small').textContent = `${p.categoria || ''} · ${textoPreco(p)}`
    b.addEventListener('click', () => irParaPeca(i))
    li.append(b)
    lista.append(li)
  }
  if (!achados.length) lista.innerHTML = '<li class="resultados__nada">Tente outra palavra, ou <a href="/3d/personalizar">peça do seu jeito</a>.</li>'
  caixa.hidden = false
  // a lista abre logo abaixo do campo, no topo da tela
  const r = campo.getBoundingClientRect()
  const larg = Math.min(460, innerWidth * 0.92)
  const centro = Math.min(Math.max(r.left + r.width / 2, larg / 2 + 8), innerWidth - larg / 2 - 8)
  Object.assign(caixa.style, { left: `${centro}px`, bottom: 'auto', top: `${r.bottom + 8}px`, maxHeight: `${Math.min(440, innerHeight - r.bottom - 24)}px` })
}
// lupa (telas menores): abre e fecha o campo, logo abaixo do topo
const lupa = $('busca-abrir')
function mostrarBusca(sim) {
  document.body.classList.toggle('buscando', sim)
  lupa.setAttribute('aria-expanded', String(sim))
  if (sim) {
    document.documentElement.style.setProperty('--busca-top', `${document.querySelector('.vtopo').getBoundingClientRect().bottom + 10}px`)
    campo.focus()
  } else {
    caixa.hidden = true
    campo.value = ''
  }
}
lupa.addEventListener('click', () => mostrarBusca(!document.body.classList.contains('buscando')))
async function irParaPeca(i) {
  caixa.hidden = true
  campo.blur()
  if (document.body.classList.contains('buscando')) mostrarBusca(false)
  if (estado === 'perto') await voltar()
  while (estado === 'ocupado') await new Promise((ok) => setTimeout(ok, 50))
  if (pecas[i].parede !== paredeAtual) await irParaParede(pecas[i].parede)
  abrir(i)
}
campo.addEventListener('input', buscar)
campo.addEventListener('focus', () => campo.value && buscar())
campo.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') { campo.value = ''; caixa.hidden = true; campo.blur(); mostrarBusca(false) }
  if (ev.key === 'Enter') caixa.querySelector('button:not(#r-fechar)')?.click()
})
$('r-fechar').addEventListener('click', () => { caixa.hidden = true; campo.value = ''; mostrarBusca(false) })

// clicar ou tocar fora: fecha a busca e, com uma peça aberta, volta à vitrine
document.addEventListener('click', (ev) => {
  const alvo = ev.target
  if (!(alvo instanceof Element)) return
  if (!alvo.closest('.busca, #resultados, #busca-abrir') && (document.body.classList.contains('buscando') || !caixa.hidden)) {
    if (document.body.classList.contains('buscando')) mostrarBusca(false)
    else caixa.hidden = true
    return
  }
  if (estado !== 'perto' || alvo.closest('#painel, .vtopo, #resultados, .voo, a')) return
  const r = nichos[atual].getBoundingClientRect()
  if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) return
  voltar()
})

ligarGestos(passagem, {
  podeDescer: () => estado === 'vitrine' && caixa.hidden && paredeAtual === paredes.length - 1,
  podeSubir: () => estado === 'vitrine' && caixa.hidden && paredeAtual === 0,
})
