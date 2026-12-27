import { useState } from 'react'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { readFirstXlsxSheet } from '../lib/xlsx'

// Проверяет существование даты Excel или текстовой даты по календарю.
function parseDate(value) {
  if (typeof value === 'number' && Number.isInteger(value)) {
    // В календаре Excel номер 60 обозначает несуществующее 29 февраля 1900 года.
    if (value < 1 || value === 60 || value > 2958465) return null
    const date = new Date(Date.UTC(1899, 11, (value < 60 ? 31 : 30) + value))
    return date.toISOString().slice(0, 10)
  }
  const text = String(value ?? '').trim()
  const local = text.match(/^(\d{2})[.](\d{2})[.](\d{4})$/)
  const iso = local ? `${local[3]}-${local[2]}-${local[1]}` : text
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso.startsWith('0000-')) return null
  const date = new Date(`${iso}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString().slice(0, 10) === iso ? iso : null
}

function parseHour(value) {
  const text = String(value ?? '').trim()
  const number = Number(text)
  if (/^\d{1,2}$/.test(text) && Number.isInteger(number) && number >= 0 && number <= 23) return number
  const interval = text.match(/^(\d{1,2}):00\s*[-–—]\s*(\d{1,2}):00$/)
  if (!interval) return null
  const start = Number(interval[1])
  const end = Number(interval[2])
  return start >= 0 && start <= 23 && end === (start + 1) % 24 ? start : null
}

// Проверяет числовое значение заполненной ячейки объёма.
function parseVolume(text) {
  const number = Number(text.replace(',', '.'))
  return Number.isFinite(number) && number >= 0 ? number : null
}

function validateSheet(sheet) {
  const header = sheet.rows.find((row) => row.rowNumber === 1)?.cells ?? []
  const normalized = header.map((value) => String(value ?? '').trim().toLowerCase().replace(/ё/g, 'е'))
  const dateIndex = normalized.findIndex((value) => value === 'дата')
  const hourIndex = normalized.findIndex((value) => value === 'час')
  const volumeIndex = normalized.findIndex((value) => value.replace(/\s/g, '') === 'объем(квт*ч)' || value.replace(/\s/g, '') === 'объемквт*ч')
  const errors = []
  if (dateIndex < 0) errors.push('Строка 1: не найден столбец «Дата»')
  if (hourIndex < 0) errors.push('Строка 1: не найден столбец «Час»')
  if (volumeIndex < 0) errors.push('Строка 1: не найден столбец «Объём (кВт*ч)»')
  if (errors.length) return { errors, records: [] }

  const pairs = new Set()
  const records = []
  sheet.rows.filter((row) => row.rowNumber > 1).forEach((row) => {
    const date = parseDate(row.cells[dateIndex])
    if (date === null) {
      errors.push(`Строка ${row.rowNumber}: укажите существующую дату`)
      return
    }
    const hour = parseHour(row.cells[hourIndex])
    const volumeText = String(row.cells[volumeIndex] ?? '').trim()
    if (volumeText === '') {
      errors.push(`Строка ${row.rowNumber}: заполните объём`)
      return
    }
    const volume = parseVolume(volumeText)
    if (hour === null || volume === null) {
      errors.push(`Строка ${row.rowNumber}: проверьте дату, час от 0 до 23 и объём не меньше нуля`)
      return
    }
    const pair = `${date}|${hour}`
    if (pairs.has(pair)) {
      errors.push(`Строка ${row.rowNumber}: дата и час повторяются`)
      return
    }
    pairs.add(pair)
    records.push({ date, hour, volume })
  })
  return { errors, records }
}

function ImportCard({ onImport }) {
  const [file, setFile] = useState(null)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)

  async function handleCheck() {
    if (!file) {
      setResult({ errors: ['Выберите файл .xlsx'], records: [] })
      return
    }
    if (!/\.xlsx$/i.test(file.name)) {
      setResult({ errors: ['Выберите файл в формате .xlsx'], records: [] })
      return
    }
    setBusy(true)
    try {
      setResult(validateSheet(await readFirstXlsxSheet(file)))
    } catch (error) {
      setResult({ errors: [error.message || 'Не удалось прочитать файл Excel'], records: [] })
    } finally {
      setBusy(false)
    }
  }

  const months = [...new Set((result?.records ?? []).map((record) => record.date.slice(0, 7)))].sort()

  return (
    <Card className="border-outline-variant bg-surface shadow-level-1">
      <CardHeader><CardTitle className="text-title font-bold">Импорт почасовых объёмов</CardTitle></CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="xlsx-file">Файл Excel</Label>
          <Input id="xlsx-file" type="file" accept=".xlsx" className="min-h-11" onChange={(event) => { setFile(event.target.files?.[0] ?? null); setResult(null) }} />
        </div>
        <Button type="button" className="min-h-11 w-full sm:w-fit" onClick={handleCheck} disabled={busy}>{busy ? 'Проверяем…' : 'Проверить файл'}</Button>
        {result && (
          <div className={`grid gap-3 rounded-lg border p-4 ${result.errors.length ? 'border-destructive bg-destructive/10' : 'border-green-600 bg-green-50'}`} role="status">
            <p className="m-0 font-semibold">{result.errors.length ? 'Файл содержит ошибки' : `Проверено строк: ${result.records.length}`}</p>
            {result.errors.length > 0 && <ul className="m-0 list-disc pl-5 text-sm">{result.errors.slice(0, 8).map((error) => <li key={error}>{error}</li>)}</ul>}
            {!result.errors.length && <>
              <p className="m-0 text-sm">Месяцы: {months.join(', ') || '—'}</p>
              <Button type="button" variant="outline" className="min-h-11 w-full sm:w-fit" onClick={() => onImport(result.records)}>Загрузить объёмы</Button>
            </>}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default ImportCard
