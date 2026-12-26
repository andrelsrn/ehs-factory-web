import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Copy, ExternalLink, Printer, QrCode, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import type { Setor } from '../../services/api'
import { BadgeRisco } from '../ui/Badge'
import { IconBox } from '../ui/IconBox'
import { OrbisMark } from '../ui/OrbisLogo'

interface ModalQrCodesSetoresProps {
  aberto: boolean
  setores: Setor[]
  onFechar: () => void
}

export function ModalQrCodesSetores({ aberto, setores, onFechar }: ModalQrCodesSetoresProps) {
  const [copiadoId, setCopiadoId] = useState<string | null>(null)
  const origem = typeof window !== 'undefined' ? window.location.origin : ''

  useEffect(() => {
    if (!aberto) return
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aberto, onFechar])

  const copiarUrl = async (setorId: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopiadoId(setorId)
      window.setTimeout(() => setCopiadoId((atual) => (atual === setorId ? null : atual)), 2200)
    } catch {
      // Fallback silencioso caso clipboard esteja bloqueado no navegador
    }
  }

  return (
    <AnimatePresence>
      {aberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 print:static print:block print:p-0"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-qrcodes"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onFechar}
            className="fixed inset-0 bg-[#061326]/65 backdrop-blur-[2px] print:hidden"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[26px] border border-line bg-card shadow-hover print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:border-0 print:bg-white print:shadow-none"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4 print:hidden">
              <div className="flex items-center gap-3">
                <IconBox icon={QrCode} cor="emerald" />
                <div>
                  <h2 id="titulo-modal-qrcodes" className="text-lg font-bold tracking-tight text-main">
                    QR Codes dos Setores — Captura em Campo
                  </h2>
                  <p className="text-xs text-muted">
                    Imprima e fixe em cada área fabril para relato rápido de condições e comportamentos inseguros.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-action inline-flex items-center gap-2 rounded-full bg-anchor px-4 py-2 text-xs font-bold text-anchor-text hover:opacity-95"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Imprimir QR Codes
                </button>
                <button
                  type="button"
                  onClick={onFechar}
                  aria-label="Fechar modal"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-subcard text-body transition-colors hover:border-line-strong hover:text-main"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Grade de QR Codes imprimível */}
            <div className="flex-1 overflow-y-auto px-6 py-5 print:overflow-visible print:p-4">
              {setores.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">Nenhum setor cadastrado para gerar QR Codes.</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2 print:gap-4">
                  {setores.map((setor) => {
                    const url = `${origem}/reportar?setor=${setor.id}`
                    const copiado = copiadoId === setor.id
                    return (
                      <div
                        key={setor.id}
                        className="flex break-inside-avoid flex-col items-center rounded-2xl border border-line bg-subcard/60 p-4 text-center print:border-slate-300 print:bg-white"
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-main print:text-[#0B2545]">
                            <OrbisMark className="h-5 w-5 shrink-0" />
                            Orbis EHS
                          </span>
                          <BadgeRisco grau={setor.grauRisco} />
                        </div>

                        <h3 className="mt-2.5 text-base font-bold text-main print:text-[#0B2545]">{setor.nome}</h3>
                        <p className="mt-0.5 text-[11px] text-muted print:text-slate-600">
                          Aponte a câmera para reportar desvios de segurança
                        </p>

                        <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
                          <QRCodeSVG value={url} size={136} level="M" fgColor="#0B2545" bgColor="#FFFFFF" />
                        </div>

                        <p
                          title={url}
                          className="mt-2.5 w-full truncate font-mono text-[10px] text-muted print:text-slate-600"
                        >
                          /reportar?setor={setor.id.slice(0, 8)}…
                        </p>

                        <div className="mt-3 flex w-full items-center justify-center gap-2 print:hidden">
                          <button
                            type="button"
                            onClick={() => void copiarUrl(setor.id, url)}
                            className="btn-table-action inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-xs font-semibold text-main"
                          >
                            {copiado ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-success" />
                                Copiado
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copiar link
                              </>
                            )}
                          </button>
                          <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-table-action inline-flex items-center justify-center gap-1 rounded-full border border-line bg-card px-3 py-1.5 text-xs font-semibold text-accent"
                          >
                            Abrir
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Rodapé */}
            <div className="flex items-center justify-end gap-3 border-t border-line px-6 py-4 print:hidden">
              <button
                type="button"
                onClick={onFechar}
                className="btn-action rounded-full border border-line bg-subcard px-5 py-2.5 text-[13px] font-semibold text-main hover:border-line-strong"
              >
                Fechar
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
