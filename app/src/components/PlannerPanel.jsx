import { Badge } from './ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'

function PlannerPanel({ title, description, badge }) {
  return (
    <Card className="border-outline-variant bg-surface-container shadow-none">
      <CardHeader className="flex-row items-start justify-between gap-3">
        <CardTitle className="text-base font-bold">{title}</CardTitle>
        <Badge variant="outline" className="shrink-0">{badge}</Badge>
      </CardHeader>
      <CardContent>
        <p className="m-0 text-sm leading-6 text-on-surface-variant">{description}</p>
      </CardContent>
    </Card>
  )
}

export default PlannerPanel
