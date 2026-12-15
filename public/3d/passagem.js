// P&C TEC 3D — chegada de uma passagem entre páginas (script clássico, no <head>, antes de pintar).
// Se a página anterior "subiu" para cá, a tela já começa coberta pela mesma cortina, que depois se abre.
try {
  const d = JSON.parse(sessionStorage.getItem('pec3d-passagem') || 'null')
  sessionStorage.removeItem('pec3d-passagem')
  if (d && Date.now() - d.t < 6000 && location.pathname.replace(/\/$/, '') === d.url.replace(/\/$/, '')) {
    const h = document.documentElement
    h.classList.add('chegando')
    if (d.de === 'cima') h.classList.add('de-cima')
    h.style.setProperty('--passagem-cor', d.cor)
    h.style.setProperty('--passagem-tinta', d.tinta)
    h.dataset.passagem = d.texto
  }
} catch {}
