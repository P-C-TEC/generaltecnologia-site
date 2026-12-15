// P&C TEC 3D — página do produto (/3d/produto?p=<slug>), montada a partir do catálogo no Supabase.
// Foto grande (e as outras fotos em miniatura), preço ou "Sob consulta"/"Sob encomenda", descrição,
// cores, variações, personalização, "Comprar" (fixo no rodapé do celular) e peças da mesma categoria.
import { SUPABASE_URL, SUPABASE_CHAVE, urlFoto, urlMiniatura, fotosDaPeca, textoPreco, botaoComprar, cartaoProduto, ligarComprar, urlProduto } from './sb.js'

ligarComprar()
const main = document.getElementById('conteudo')
const slug = new URLSearchParams(location.search).get('p') || ''
const el = (tag, classe, texto) => {
  const e = document.createElement(tag)
  if (classe) e.className = classe
  if (texto !== undefined) e.textContent = texto
  return e
}

async function buscar(caminho) {
  const ctrl = new AbortController()
  const tempo = setTimeout(() => ctrl.abort(), 8000)
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, { headers: { apikey: SUPABASE_CHAVE }, signal: ctrl.signal })
    if (!r.ok) throw new Error()
    return await r.json()
  } finally {
    clearTimeout(tempo)
  }
}

function naoEncontrado(texto) {
  main.replaceChildren()
  const box = el('section', 'pp__vazio')
  box.append(el('h1', 'titulo-pagina', 'Peça não encontrada'), el('p', '', texto))
  const a = el('a', 'botao', 'Ver a vitrine')
  a.href = '/3d/vitrine'
  box.append(a)
  main.append(box)
}

function lista(titulo, itens) {
  if (!itens || !itens.length) return null
  const bloco = el('div', 'pp__lista')
  bloco.append(el('h2', '', titulo))
  const ul = el('ul')
  for (const t of itens) ul.append(el('li', '', t))
  bloco.append(ul)
  return bloco
}

function montar(p, relacionados) {
  document.title = `${p.nome} — P&C TEC 3D`
  document.querySelector('meta[name="description"]')?.setAttribute('content', `${p.nome}: ${(p.descricao || '').slice(0, 150)}`)
  main.replaceChildren()

  const migalha = el('nav', 'pp__migalha')
  migalha.setAttribute('aria-label', 'Você está em')
  const aCat = el('a', '', 'Vitrine')
  aCat.href = '/3d/vitrine'
  migalha.append(aCat)
  if (p.categoria) {
    migalha.append(' › ')
    const aC = el('a', '', p.categoria)
    aC.href = `/3d/vitrine?cat=${encodeURIComponent(p.categoria)}`
    migalha.append(aC)
  }
  main.append(migalha)

  const grade = el('div', 'pp__grade')
  // ---- fotos ----
  const galeria = el('div', 'pp__galeria')
  const fotos = fotosDaPeca(p)
  const principal = el('div', 'pp__foto')
  const img = el('img')
  img.decoding = 'async'
  img.fetchPriority = 'high'
  const selo = el('span', 'produto__aviso')
  const mostrar = (f) => {
    img.src = urlFoto(f.caminho)
    img.alt = f.legenda || p.nome
    if (f.largura && f.altura) {
      img.width = f.largura
      img.height = f.altura
    }
    selo.textContent = f.tipo === 'ilustrativa' ? 'Foto ilustrativa' : ''
    selo.hidden = f.tipo !== 'ilustrativa'
  }
  if (fotos.length) {
    mostrar(fotos[0])
    principal.append(img, selo)
  } else {
    principal.classList.add('pp__foto--vazia')
    const logo = el('img')
    logo.src = '/3d/logo-sm.webp'
    logo.alt = ''
    principal.append(logo, el('span', 'produto__aviso', 'Foto em breve'))
  }
  galeria.append(principal)
  if (fotos.length > 1) {
    const mini = el('div', 'pp__miniaturas')
    fotos.forEach((f, k) => {
      const b = el('button')
      b.type = 'button'
      b.setAttribute('aria-label', `Ver a foto ${k + 1}`)
      b.setAttribute('aria-pressed', k === 0 ? 'true' : 'false')
      const t = el('img')
      t.src = urlMiniatura(f.caminho)
      t.alt = ''
      t.loading = 'lazy'
      b.append(t)
      b.addEventListener('click', () => {
        mostrar(f)
        for (const x of mini.children) x.setAttribute('aria-pressed', x === b ? 'true' : 'false')
      })
      mini.append(b)
    })
    galeria.append(mini)
  }
  grade.append(galeria)

  // ---- informações ----
  const info = el('div', 'pp__info')
  if (p.categoria) info.append(el('p', 'pp__categoria', p.categoria))
  info.append(el('h1', 'pp__nome', p.nome))
  info.append(el('p', 'pp__preco', textoPreco(p)))
  if (p.status === 'sob_encomenda') info.append(el('p', 'pp__nota', 'Feito sob encomenda: combinamos o prazo e o valor pelo Instagram.'))
  if (p.descricao) info.append(el('p', 'pp__desc', p.descricao))
  for (const bloco of [lista('Cores', p.cores), lista('Variações', p.variacoes), lista('Personalização', p.personalizacao)]) if (bloco) info.append(bloco)
  if (p.material || p.medidas_texto) {
    const ficha = el('p', 'pp__ficha')
    ficha.textContent = [p.material && `Material: ${p.material}`, p.medidas_texto && `Medidas: ${p.medidas_texto}`].filter(Boolean).join(' · ')
    info.append(ficha)
  }
  if (p.credito) info.append(el('p', 'produto__credito', p.credito))
  const acoes = el('div', 'pp__acoes')
  acoes.append(botaoComprar(p, 'botao botao--grande'))
  const pers = el('a', 'botao botao--leve', 'Personalizar')
  pers.href = '/3d/personalizar'
  acoes.append(pers)
  info.append(acoes)
  info.append(el('p', 'pp__como', 'Ao tocar em Comprar, copiamos a mensagem com o nome da peça: é só colar no Direct do Instagram. Frete e pagamento (Pix ou Mercado Pago) são combinados por lá.'))
  grade.append(info)
  main.append(grade)

  // ---- barra fixa de compra (celular) ----
  const barra = el('div', 'barra-compra')
  const bt = el('div', 'barra-compra__texto')
  bt.append(el('b', '', p.nome), el('span', '', textoPreco(p)))
  barra.append(bt, botaoComprar(p, 'botao'))
  document.body.append(barra)
  document.body.classList.add('com-barra-compra')

  // ---- da mesma categoria ----
  if (relacionados.length) {
    const sec = el('section', 'pp__relacionados')
    sec.append(el('h2', '', p.categoria ? `Mais em ${p.categoria}` : 'Veja também'))
    const g = el('div', 'catalogo')
    for (const r of relacionados) g.append(cartaoProduto(r))
    sec.append(g)
    const todos = el('a', 'botao botao--leve', p.categoria ? `Ver ${p.categoria} na vitrine` : 'Ver a vitrine')
    todos.href = p.categoria ? `/3d/vitrine?cat=${encodeURIComponent(p.categoria)}` : '/3d/vitrine'
    sec.append(todos)
    main.append(sec)
  }
}

async function iniciar() {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return naoEncontrado('O endereço desta peça está incompleto.')
  try {
    const [p] = await buscar(`produtos?select=*&slug=eq.${encodeURIComponent(slug)}&status=not.in.(pausado,rascunho)&limit=1`)
    if (!p) return naoEncontrado('Esta peça não está mais no catálogo.')
    let relacionados = []
    if (p.categoria) {
      relacionados = await buscar(`produtos?select=slug,nome,descricao,preco,status,credito,fotos,ordem,categoria&categoria=eq.${encodeURIComponent(p.categoria)}&slug=neq.${encodeURIComponent(slug)}&status=not.in.(pausado,rascunho)&order=ordem.asc&limit=4`).catch(() => [])
    }
    montar(p, relacionados)
    history.replaceState(null, '', urlProduto(p.slug))
  } catch {
    naoEncontrado('Não conseguimos carregar a peça agora. Tente de novo em instantes.')
  }
}
iniciar()
