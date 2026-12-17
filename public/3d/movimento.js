// P&C TEC 3D — movimento comum das páginas: o topo ganha sombra ao rolar e os blocos marcados
// (data-revela, data-revela-filhos ou revelar()) sobem suavemente quando entram na tela, em cascata.
// Com "reduzir movimento" no sistema, tudo aparece parado.
const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches

const topo = document.querySelector('.topo')
const aoRolar = () => topo?.classList.toggle('topo--rolou', scrollY > 8)
addEventListener('scroll', aoRolar, { passive: true })
aoRolar()

const io =
  !reduzir && 'IntersectionObserver' in window
    ? new IntersectionObserver(
        (entradas) => {
          let i = 0
          for (const e of entradas) {
            if (!e.isIntersecting) continue
            e.target.style.setProperty('--atraso', `${Math.min(i++, 6) * 80}ms`)
            e.target.classList.add('visivel')
            io.unobserve(e.target)
          }
        },
        { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
      )
    : null

export function revelar(elementos) {
  for (const el of elementos) {
    if (!(el instanceof Element) || el.classList.contains('visivel')) continue
    if (!io) {
      el.classList.add('visivel')
      continue
    }
    el.classList.add('revela')
    io.observe(el)
  }
}

// entrada curta para cartões que reaparecem (filtro e busca do catálogo)
export function reentrar(elementos) {
  if (reduzir) return
  ;[...elementos].slice(0, 12).forEach((el, i) => {
    el.animate?.([{ opacity: 0, transform: 'translateY(18px) scale(.97)' }, { opacity: 1, transform: 'none' }], {
      duration: 480,
      delay: i * 45,
      easing: 'cubic-bezier(.22, 1, .36, 1)',
      fill: 'backwards',
    })
  })
}

revelar(document.querySelectorAll('[data-revela]'))
for (const grupo of document.querySelectorAll('[data-revela-filhos]')) revelar(grupo.children)
