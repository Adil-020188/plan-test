import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'

function ForecastCard({ result, canCalculate, onCalculate }) {
  return (
    <Card className="border-outline-variant bg-surface shadow-level-1">
      <CardHeader><CardTitle className="text-title font-bold">Прогноз</CardTitle></CardHeader>
      <CardContent className="grid gap-4">
        <p className={`m-0 rounded-lg px-4 py-3 font-semibold ${canCalculate ? 'bg-primary-container text-on-primary-container' : 'bg-destructive/10 text-destructive'}`} role="status">
          {canCalculate ? 'Пустые часы будут рассчитаны как 0 кВт*ч.' : 'Для прогноза нужны сохранённые почасовые объёмы текущего месяца.'}
        </p>
        <Button type="button" size="xl" className="min-h-11 w-full sm:w-fit" disabled={!canCalculate} onClick={onCalculate}>Рассчитать прогноз</Button>
        {result && <div className="grid gap-4" aria-label="Результаты прогноза">
          <p role="status" className={`m-0 font-semibold ${result.stale ? 'text-destructive' : 'text-green-700'}`}>
            {result.stale ? 'Данные изменились — рассчитайте прогноз снова' : 'Прогноз рассчитан и сохранён.'}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {result.days.map((day) => (
              <Card key={day.date} className="border-outline-variant bg-surface-container shadow-none">
                <CardHeader><CardTitle className="text-base font-bold">{day.date}</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-4 gap-2 text-sm">
                  {day.values.map((value, hour) => <span key={hour} className="rounded border border-outline-variant bg-surface px-2 py-2 text-right tabular-nums">{String(hour).padStart(2, '0')}: {value}</span>)}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>}
      </CardContent>
    </Card>
  )
}

export default ForecastCard
