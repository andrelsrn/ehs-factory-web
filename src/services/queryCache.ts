interface EntradaCache<T> {
  dados: T
  expiraEm: number
}

const cache = new Map<string, EntradaCache<unknown>>()
const emVoo = new Map<string, Promise<unknown>>()

export const STALE_TIME_PADRAO_MS = 60_000

/** Lê dados válidos (não expirados) do cache de forma síncrona para evitar skeleton ao revisitar rotas. */
export function peekCache<T>(chave: string): T | null {
  const entrada = cache.get(chave)
  if (!entrada) return null
  if (Date.now() > entrada.expiraEm) {
    cache.delete(chave)
    return null
  }
  return entrada.dados as T
}

/** Busca com cache em memória (`staleTime`) e deduplicação de requisições simultâneas. */
export async function fetchComCache<T>(
  chave: string,
  fetcher: () => Promise<T>,
  opcoes?: { staleTimeMs?: number; forcar?: boolean }
): Promise<T> {
  const staleTimeMs = opcoes?.staleTimeMs ?? STALE_TIME_PADRAO_MS
  const forcar = opcoes?.forcar ?? false

  if (!forcar) {
    const cached = peekCache<T>(chave)
    if (cached !== null) return cached

    const pendente = emVoo.get(chave)
    if (pendente) return pendente as Promise<T>
  }

  const promessa = fetcher()
    .then((dados) => {
      cache.set(chave, { dados, expiraEm: Date.now() + staleTimeMs })
      return dados
    })
    .finally(() => {
      emVoo.delete(chave)
    })

  emVoo.set(chave, promessa)
  return promessa
}

/** Invalida todas as entradas de cache cujo prefixo combine com algum dos prefixos informados. */
export function invalidarCache(...prefixos: string[]) {
  if (prefixos.length === 0) {
    cache.clear()
    return
  }
  for (const chave of cache.keys()) {
    if (prefixos.some((prefixo) => chave.startsWith(prefixo))) {
      cache.delete(chave)
    }
  }
}
