// Catálogo de reserva da página /3d/catalogo, gerado a partir do catálogo no Supabase.
// Uso: node scripts/pec3d/gerar-catalogo.mjs
//   Lê os produtos pela leitura pública (chave publicável, a mesma do site) e escreve o HTML em
//   public/3d/catalogo/index.html, entre <!-- CATALOGO:INICIO --> e <!-- CATALOGO:FIM -->. É o que
//   aparece se o Supabase falhar; com ele no ar, o catalogo.js troca pelo que está no banco.
//   Também escreve as peças em destaque do Início (public/3d/index.html, entre <!-- DESTAQUES:INICIO -->
//   e <!-- DESTAQUES:FIM -->): primeiro as com foto da nossa peça, como o inicio.js faz ao vivo.
//   Só entram fotos tiradas das peças: imagens do computador (prévia do fatiador, simulação) não.
import { readFile, writeFile } from 'node:fs/promises'

const SUPABASE_URL = 'https://wxhbcgqnscrxkntrpoyb.supabase.co'
const SUPABASE_CHAVE = 'sb_publishable_Unq-7QGi77RhMd0_0A_caA_mbzgI42W'
const PAGINA = 'public/3d/catalogo/index.html'
const INICIO = 'public/3d/index.html'
const DESTAQUES_INICIO = 8 // o mesmo do sb.js
// o mesmo número e a mesma mensagem do sb.js
const linkCompra = (p) => `https://wa.me/5573981063937?text=${encodeURIComponent(`Olá! Quero a peça “${p.nome}” da P&C TEC 3D: https://pectecs.com.br/3d/produto?p=${encodeURIComponent(p.slug)}`)}`
const IMAGEM_DO_COMPUTADOR = ['previa', 'simulacao']

const resp = await fetch(`${SUPABASE_URL}/rest/v1/produtos?select=slug,nome,descricao,preco,status,credito,fotos,categoria,vende_online&status=not.in.(pausado,rascunho)&order=ordem.asc,nome.asc`, {
  headers: { apikey: SUPABASE_CHAVE },
})
if (!resp.ok) throw new Error(`Supabase respondeu ${resp.status}`)
const produtos = await resp.json()

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Preço de venda; vazio = "Sob consulta"
const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
function preco(p) {
  if (p.status === 'esgotado') return 'Esgotado'
  if (p.status === 'sob_encomenda') return 'Sob encomenda'
  const n = p.preco === null || p.preco === undefined || p.preco === '' ? NaN : Number(p.preco)
  return Number.isFinite(n) && n > 0 ? real.format(n) : 'Sob consulta'
}
const urlMiniatura = (c) => (c.startsWith('/3d/fotos/') && c.endsWith('.webp') ? c.replace(/\.webp$/, '-480.webp') : urlFoto(c))
const urlFoto = (c) => (c.startsWith('/') ? c : `${SUPABASE_URL}/storage/v1/object/public/produtos/${c.split('/').map(encodeURIComponent).join('/')}`)
const fotoDe = new Map(
  produtos
    .map((p) => [p.slug, (p.fotos || []).find((f) => f?.caminho && !IMAGEM_DO_COMPUTADOR.includes(f.tipo))])
    .filter(([, f]) => f)
    .map(([slug, f]) => [slug, { src: urlMiniatura(f.caminho), largura: f.largura, altura: f.altura, legenda: f.legenda, tipo: f.tipo }]),
)

const ICONE_ZAP = '<svg class="ico-insta" viewBox="0 0 24 24" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" /><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" /></svg>'

// fotos que deslizam (a mesma marcação do galeriaFotos do sb.js)
function midiaDe(p, link) {
  const fotos = (p.fotos || []).filter((f) => f?.caminho && !IMAGEM_DO_COMPUTADOR.includes(f.tipo))
  if (!fotos.length) return `<a class="produto__midia" href="${link}" aria-label="Ver ${esc(p.nome)}"><img class="produto__sem-foto" src="/3d/logo-sm.webp" width="120" height="107" alt="" loading="lazy" /><span class="produto__aviso">Foto em breve</span></a>`
  const imgs = fotos.map((f) => `<img src="${esc(urlMiniatura(f.caminho))}"${f.largura && f.altura ? ` width="${f.largura}" height="${f.altura}"` : ''} alt="${esc(f.legenda || p.nome)}" loading="lazy"${f.tipo === 'ilustrativa' ? ' data-ilustrativa' : ''} />`).join('')
  const extra = fotos.length > 1
    ? `<button type="button" class="galeria__seta galeria__seta--ant" aria-label="Foto anterior">‹</button><button type="button" class="galeria__seta galeria__seta--prox" aria-label="Próxima foto">›</button><span class="galeria__pontos" aria-hidden="true">${fotos.map((_, k) => (k === 0 ? '<i class="ativo"></i>' : '<i></i>')).join('')}</span>`
    : ''
  return `<div class="produto__midia"><div class="galeria"><a class="galeria__trilho" href="${link}" aria-label="Ver ${esc(p.nome)}">${imgs}</a><span class="produto__aviso galeria__aviso"${fotos[0].tipo === 'ilustrativa' ? '' : ' hidden'}>Foto ilustrativa</span>${extra}</div></div>`
}

// peça com a compra online ligada é comprada no site; as outras, pelo WhatsApp (como o botaoComprar do sb.js)
const botaoDe = (p) =>
  p.vende_online === true && p.status === 'ativo' && Number(p.preco) >= 1
    ? `<a class="botao botao--pequeno" href="/3d/comprar?p=${encodeURIComponent(p.slug)}" data-comprar="${esc(p.nome)}">Comprar</a>`
    : `<a class="botao botao--pequeno" href="${esc(linkCompra(p))}" target="_blank" rel="noopener" data-comprar="${esc(p.nome)}">${ICONE_ZAP}${p.status === 'esgotado' ? 'Encomendar' : 'Comprar'}</a>`

const cartao = (p, recuo = '        ') => {
  const link = `/3d/produto?p=${encodeURIComponent(p.slug)}`
  return `<article class="produto" data-categoria="${esc(p.categoria || 'Outros')}">
          ${midiaDe(p, link)}
          <div class="produto__corpo">
            <h3><a href="${link}">${esc(p.nome)}</a></h3>
            <p>${esc(p.descricao)}</p>${p.credito ? `\n            <p class="produto__credito">${esc(p.credito)}</p>` : ''}
            <div class="produto__pe">
              <b class="produto__preco">${preco(p)}</b>
              ${botaoDe(p)}
            </div>
          </div>
        </article>`.replace(/\n {8}/g, `\n${recuo}`).replace(/^/, recuo)
}
const cartoes = produtos.map((p) => cartao(p))

const secao = `<!-- CATALOGO:INICIO (gerado por scripts/pec3d/gerar-catalogo.mjs; não edite à mão) -->
    <section class="secao" id="catalogo">
      <div class="cabeca">
        <h1 class="titulo-pagina">Nossas peças</h1>
        <p class="frase">Escolha a sua e peça do seu jeito!</p>
      </div>
      <label class="busca">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
        <input id="busca" type="search" placeholder="Buscar peça: terço, chaveiro, Natal…" autocomplete="off" aria-label="Buscar peça" />
      </label>
      <div class="filtro" id="filtro" role="group" aria-label="Filtrar por categoria" hidden></div>
      <div class="catalogo">
${cartoes.join('\n')}
      </div>
      <p class="catalogo__nada" id="nada" hidden>Nenhuma peça encontrada com essa busca. Que tal <a href="/3d/personalizar">encomendar a sua ideia</a>?</p>
    </section>
    <!-- CATALOGO:FIM -->`

const html = await readFile(PAGINA, 'utf8')
const ini = html.indexOf('<!-- CATALOGO:INICIO')
const fim = html.indexOf('<!-- CATALOGO:FIM -->')
if (ini < 0 || fim < 0) throw new Error('marcadores do catálogo não encontrados na página')
await writeFile(PAGINA, html.slice(0, ini) + secao + html.slice(fim + '<!-- CATALOGO:FIM -->'.length))
const fotoReal = (p) => fotoDe.get(p.slug).tipo !== 'ilustrativa'
const temFoto = produtos.filter((p) => fotoDe.get(p.slug))
const comFoto = [...temFoto.filter(fotoReal), ...temFoto.filter((p) => !fotoReal(p))].slice(0, DESTAQUES_INICIO) // como o escolherDestaques do sb.js
const inicio = await readFile(INICIO, 'utf8')
const di = inicio.indexOf('<!-- DESTAQUES:INICIO -->')
const df = inicio.indexOf('<!-- DESTAQUES:FIM -->')
if (di < 0 || df < 0) throw new Error('marcadores dos destaques não encontrados no Início')
await writeFile(INICIO, inicio.slice(0, di) + '<!-- DESTAQUES:INICIO -->\n' + comFoto.map((p) => cartao(p)).join('\n') + '\n        ' + inicio.slice(df))
console.log(`ok  ${produtos.length} produtos no catálogo de reserva (${fotoDe.size} com foto)`)
