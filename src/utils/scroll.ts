/** Rola suavemente até a seção alvo caso ela esteja abaixo da dobra ou acima da área visível. */
export function rolarParaSecao(elemento: HTMLElement | null) {
  if (!elemento) return
  const rect = elemento.getBoundingClientRect()
  const alturaJanela = window.innerHeight || document.documentElement.clientHeight
  if (rect.top > alturaJanela * 0.68 || rect.top < 12) {
    elemento.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}
