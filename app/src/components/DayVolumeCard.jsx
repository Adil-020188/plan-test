import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Input } from './ui/input'
import { Label } from './ui/label'

function DayVolumeCard({ date, previousDate, previousAvailable, volumes, previousVolumes, drafts, errors, onVolumeChange }) {
  const currentTotal = volumes.reduce((sum, value) => sum + (typeof value === 'number' ? value : 0), 0)
  const previousTotal = previousVolumes.reduce((sum, value) => sum + (typeof value === 'number' ? value : 0), 0)

  return (
    <Card className="border-outline-variant bg-surface-container shadow-none">
      <CardHeader className="gap-2 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base font-bold">{date}</CardTitle>
        <p className="m-0 text-sm text-on-surface-variant">
          Текущий: {currentTotal.toLocaleString('ru-RU')} кВт*ч · Предыдущий: {previousTotal.toLocaleString('ru-RU')} кВт*ч
        </p>
      </CardHeader>
      <CardContent className="grid gap-2">
        <div className="grid grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)_5rem] items-center gap-2 border-b border-outline-variant pb-2 text-xs font-semibold text-on-surface-variant">
          <span>Час</span>
          <span>Предыдущий</span>
          <span>Текущий</span>
          <span>Разница</span>
        </div>
        {Array.from({ length: 24 }, (_, hour) => {
          const currentKey = `${date}-${hour}`
          const previousKey = `${previousDate}-${hour}`
          const label = `${String(hour).padStart(2, '0')}:00`
          const previousValue = previousVolumes[hour]
          const currentValue = volumes[hour]
          const difference = typeof currentValue === 'number' && typeof previousValue === 'number'
            ? currentValue - previousValue
            : null

          return (
            <div key={currentKey} className="grid grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)_5rem] items-start gap-2">
              <Label htmlFor={currentKey} className="pt-3 text-xs text-on-surface-variant">
                {label}
                <span className="sr-only">, текущий месяц, {date}, объём в кВт*ч</span>
              </Label>
              {previousAvailable ? (
                <div className="grid gap-1">
                  <label htmlFor={previousKey} className="sr-only">
                    {label}, предыдущий месяц, {previousDate}, объём в кВт*ч
                  </label>
                  <Input id={previousKey} type="number" min="0" step="any" inputMode="decimal" value={drafts[previousKey] ?? (previousValue ?? '')} onChange={(event) => onVolumeChange(previousDate, hour, event.target.value)} aria-invalid={Boolean(errors[previousKey])} className="min-h-11" />
                  {errors[previousKey] && <p className="m-0 text-xs font-semibold text-destructive">{errors[previousKey]}</p>}
                </div>
              ) : <span className="pt-3 text-center text-on-surface-variant">—</span>}
              <div className="grid gap-1">
                <Input id={currentKey} type="number" min="0" step="any" inputMode="decimal" value={drafts[currentKey] ?? (currentValue ?? '')} onChange={(event) => onVolumeChange(date, hour, event.target.value)} aria-invalid={Boolean(errors[currentKey])} className="min-h-11" />
                {errors[currentKey] && <p className="m-0 text-xs font-semibold text-destructive">{errors[currentKey]}</p>}
              </div>
              <span className="pt-3 text-right text-xs font-semibold tabular-nums text-on-surface-variant">{difference === null ? '—' : `${difference > 0 ? '+' : ''}${difference}`}</span>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

export default DayVolumeCard
