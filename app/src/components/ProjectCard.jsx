function ProjectCard({ title, value, unit, description }) {
  return (
    <article className="min-h-44 rounded-md3-lg border border-outline-variant bg-surface p-5 shadow-level-1">
      <p className="m-0 text-label font-bold tracking-[0.06em] text-primary uppercase">{title}</p>
      <p className="mt-5 mb-0 text-3xl font-bold tabular-nums text-on-surface">
        {value} <span className="text-base font-semibold text-on-surface-variant">{unit}</span>
      </p>
      <p className="mt-3 mb-0 text-body text-on-surface-variant">{description}</p>
    </article>
  )
}

export default ProjectCard
