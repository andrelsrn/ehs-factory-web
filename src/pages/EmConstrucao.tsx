import { Construction } from 'lucide-react'

export default function EmConstrucao({ titulo }: { titulo: string }) {
  return (
    <div>
      <h1 className="text-2xl font-bold">{titulo}</h1>
      <div className="mt-8 flex items-center gap-3 rounded-xl bg-white p-6 text-slate-500 shadow-sm">
        <Construction className="h-6 w-6" />
        Esta tela será implementada nas próximas etapas.
      </div>
    </div>
  )
}
