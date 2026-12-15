// P&C TEC 3D — foto ampliada. Todo link .ampliavel abre a imagem numa janela por cima da página
// (fecha no X, no Esc ou tocando fora/na foto). Sem este script, o link abre a imagem sozinha.
const janela = document.createElement('dialog')
janela.className = 'ampliar'
janela.innerHTML = '<button type="button" class="ampliar__fechar" aria-label="Fechar">×</button><img alt="" /><p class="ampliar__legenda"></p>'
document.body.append(janela)
const foto = janela.querySelector('img')
const legenda = janela.querySelector('.ampliar__legenda')

document.addEventListener('click', (ev) => {
  const link = ev.target.closest('a.ampliavel')
  if (!link || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button !== 0) return
  ev.preventDefault()
  const miniatura = link.querySelector('img')
  foto.src = link.href
  foto.alt = miniatura?.alt || ''
  const nome = link.closest('figure')?.querySelector('figcaption b')?.textContent
  legenda.textContent = nome || ''
  legenda.hidden = !nome
  janela.showModal()
})

// fecha tocando fora da foto, na própria foto ou no X
janela.addEventListener('click', (ev) => {
  if (ev.target === janela || ev.target === foto || ev.target.closest('.ampliar__fechar')) janela.close()
})
janela.addEventListener('close', () => foto.removeAttribute('src'))
