import { Card, CardContent } from './ui/card'

function ProjectCard({ title, value, unit, description }) {
  return (
    <Card className="min-h-36 border-outline-variant bg-surface-container shadow-none">
      <CardContent className="p-4">
        <p className="m-0 text-label font-bold text-on-surface-variant">{title}</p>
        <p className="mt-3 mb-0 text-xl font-bold tabular-nums">
          {value} <span className="text-sm font-semibold text-on-surface-variant">{unit}</span>
        </p>
        <p className="mt-2 mb-0 text-sm text-on-surface-variant">{description}</p>
      </CardContent>
    </Card>
  )
}

export default ProjectCard
