import { Construction } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { IconBox } from '../components/ui/IconBox'

export default function EmConstrucao({ titulo }: { titulo: string }) {
  return (
    <div>
      <h1 className="text-[28px] font-bold tracking-tight text-main">{titulo}</h1>
      <Card className="mt-6 flex items-center gap-4 p-6 text-body">
        <IconBox icon={Construction} cor="amber" />
        Esta tela será implementada nas próximas etapas.
      </Card>
    </div>
  )
}
