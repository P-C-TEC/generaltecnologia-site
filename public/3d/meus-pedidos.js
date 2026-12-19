// P&C TEC 3D — os pedidos feitos neste aparelho. Guarda só o código e o número de cada pedido, no
// próprio navegador: serve para a pessoa reabrir sem cadastro e sem digitar nada.
const CHAVE = 'pec3d-meus-pedidos'
const MAXIMO = 20

export function pedidosDoAparelho() {
  try {
    const l = JSON.parse(localStorage.getItem(CHAVE))
    return Array.isArray(l) ? l.filter((p) => /^[0-9a-f-]{36}$/.test(p?.id) && Number.isInteger(p?.numero)) : []
  } catch {
    return []
  }
}

export function lembrarPedido(id, numero) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify([{ id, numero }, ...pedidosDoAparelho().filter((p) => p.id !== id)].slice(0, MAXIMO)))
  } catch {
    // navegação privada: a pessoa ainda acha pelo número e e-mail
  }
}

export const esquecerPedidos = () => localStorage.removeItem(CHAVE)
