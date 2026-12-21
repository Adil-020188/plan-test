import { useState } from 'react'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog'
import { Input } from './ui/input'
import { Label } from './ui/label'

function ClearDataCard({ currentMonth, previousMonth, onClearDate, onClearMonth }) {
  const [date, setDate] = useState('')
  const [scope, setScope] = useState('current')
  const [confirm, setConfirm] = useState(null)
  const [message, setMessage] = useState('')

  function askClearDate() {
    if (!date) { setMessage('Выберите дату.'); return }
    setConfirm({ type: 'date', value: date, label: date })
  }

  function askClearMonth() {
    const month = scope === 'current' ? currentMonth : previousMonth
    setConfirm({ type: 'month', value: month, label: month })
  }

  function confirmClear() {
    if (confirm?.type === 'date') onClearDate(confirm.value)
    if (confirm?.type === 'month') onClearMonth(confirm.value)
    setMessage(`Очищено: ${confirm?.label}`)
    setConfirm(null)
  }

  return (
    <Card className="border-outline-variant bg-surface shadow-level-1">
      <CardHeader><CardTitle className="text-title font-bold">Очистить почасовые объёмы</CardTitle></CardHeader>
      <CardContent className="grid gap-4 lg:grid-cols-2">
        <div className="grid gap-3 rounded-lg border border-outline-variant bg-surface-container p-4">
          <h3 className="m-0 text-base font-bold">Конкретная дата</h3>
          <Label htmlFor="clear-date">Дата</Label>
          <Input id="clear-date" type="date" value={date} onChange={(event) => { setDate(event.target.value); setMessage('') }} className="min-h-11" />
          <Button type="button" variant="destructive" className="min-h-11 w-full sm:w-fit" onClick={askClearDate}>Очистить дату</Button>
        </div>
        <div className="grid gap-3 rounded-lg border border-outline-variant bg-surface-container p-4">
          <h3 className="m-0 text-base font-bold">Целый месяц</h3>
          <Label htmlFor="clear-month-scope">Месяц</Label>
          <select id="clear-month-scope" className="min-h-11 rounded-lg border border-input bg-background px-3" value={scope} onChange={(event) => setScope(event.target.value)}>
            <option value="current">Текущий: {currentMonth}</option>
            <option value="previous">Предыдущий: {previousMonth}</option>
          </select>
          <Button type="button" variant="destructive" className="min-h-11 w-full sm:w-fit" onClick={askClearMonth}>Очистить месяц</Button>
        </div>
        {message && <p className="m-0 rounded-lg bg-primary-container px-4 py-3 font-semibold text-on-primary-container lg:col-span-2" role="status">{message}</p>}
      </CardContent>
      <Dialog open={Boolean(confirm)} onOpenChange={(open) => !open && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Подтвердить очистку</DialogTitle>
            <DialogDescription>Удалить почасовые объёмы за «{confirm?.label}»? Тарифы не изменятся.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Отмена</Button></DialogClose>
            <Button type="button" variant="destructive" onClick={confirmClear}>Очистить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

export default ClearDataCard
