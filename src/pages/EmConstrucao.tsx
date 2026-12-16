import { Construction } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { IconBox } from '../components/ui/IconBox'

export default function EmConstrucao({ titulo }: { titulo: string }) {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">{titulo}</h1>
      <Card className="mt-8 flex items-center gap-4 p-6 text-slate-500">
        <IconBox icon={Construction} cor="amber" />
        Esta tela será implementada nas próximas etapas.
      </Card>
    </div>
  )
}
