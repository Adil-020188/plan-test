import { useEffect, useMemo, useState } from 'react'
import { Badge } from './components/ui/badge'
import { Button } from './components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card'
import { Input } from './components/ui/input'
import { Label } from './components/ui/label'
import AboutCard from './components/AboutCard'
import ClearDataCard from './components/ClearDataCard'
import DatabaseStatus from './components/DatabaseStatus'
import DayVolumeCard from './components/DayVolumeCard'
import FeedbackCard from './components/FeedbackCard'
import ForecastCard from './components/ForecastCard'
import ImportCard from './components/ImportCard'
import ProjectCard from './components/ProjectCard'
import TariffCard from './components/TariffCard'

const STORAGE_KEY = 'energyPlannerComparisonV1'
const HOUR_COUNT = 24
const DEFAULT_VAT = 16

const emptyTariff = () => ({ withoutVat: null, vat: DEFAULT_VAT })

function currentMonthValue() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function previousMonthValue(month) {
  const [year, monthNumber] = month.split('-').map(Number)
  const date = new Date(year, monthNumber - 2, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function daysInMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number)
  return new Date(year, monthNumber, 0).getDate()
}

function dateForMonthDay(month, day) {
  return `${month}-${String(day).padStart(2, '0')}`
}

function createEmptyRecord() {
  return { volumes: Array(HOUR_COUNT).fill(null) }
}

function cleanNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

function readPlannerState() {
  const fallback = {
    activeView: 'main',
    selectedMonth: currentMonthValue(),
    records: {},
    monthlyTariffs: {},
    forecasts: {},
  }

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (!saved || typeof saved !== 'object') return fallback

    const records = {}
    if (saved.records && typeof saved.records === 'object') {
      Object.entries(saved.records).forEach(([date, record]) => {
        if (record && Array.isArray(record.volumes)) {
          records[date] = {
            volumes: Array.from({ length: HOUR_COUNT }, (_, index) => cleanNumber(record.volumes[index])),
          }
        }
      })
    }

    const monthlyTariffs = {}
    if (saved.monthlyTariffs && typeof saved.monthlyTariffs === 'object') {
      Object.entries(saved.monthlyTariffs).forEach(([month, tariff]) => {
        monthlyTariffs[month] = {
          withoutVat: cleanNumber(tariff?.withoutVat),
          vat: cleanNumber(tariff?.vat) ?? DEFAULT_VAT,
        }
      })
    }

    return {
      activeView: saved.view === 'analytics' ? 'analytics' : 'main',
      selectedMonth: typeof saved.analyticsMonth === 'string' ? saved.analyticsMonth : fallback.selectedMonth,
      records,
      monthlyTariffs,
      forecasts: saved.forecasts && typeof saved.forecasts === 'object' ? saved.forecasts : {},
    }
  } catch {
    return fallback
  }
}

function parseDecimal(value) {
  const normalized = value.trim().replace(',', '.')
  if (!normalized || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return null
  const number = Number(normalized)
  return Number.isFinite(number) && number >= 0 ? number : null
}

function formatNumber(value, maximumFractionDigits = 2) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits }).format(value)
}

function formatSigned(value, maximumFractionDigits = 2) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  return `${value > 0 ? '+' : ''}${formatNumber(value, maximumFractionDigits)}`
}

function formatMoney(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  return `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Math.round(value))} ₸`
}

function summarizeDate(records, date) {
  const volumes = records[date]?.volumes ?? []
  const filled = volumes.filter((value) => typeof value === 'number' && Number.isFinite(value)).length
  return {
    total: volumes.reduce((sum, value) => sum + (typeof value === 'number' ? value : 0), 0),
    filled,
    hasData: filled > 0,
  }
}

function summarizeMonth(records, month) {
  const dayCount = daysInMonth(month)
  let currentTotal = 0
  let previousTotal = 0
  let completeDays = 0
  let thresholdDays = 0
  const previousMonth = previousMonthValue(month)

  for (let day = 1; day <= dayCount; day += 1) {
    const current = summarizeDate(records, dateForMonthDay(month, day))
    currentTotal += current.total
    if (current.filled === HOUR_COUNT) completeDays += 1

    if (day <= daysInMonth(previousMonth)) {
      const previous = summarizeDate(records, dateForMonthDay(previousMonth, day))
      previousTotal += previous.total
      if (current.hasData && previous.total > 0) {
        const percent = ((current.total - previous.total) / previous.total) * 100
        if (Math.abs(percent) > 20) thresholdDays += 1
      }
    }
  }

  return { currentTotal, previousTotal, completeDays, thresholdDays, dayCount }
}

// Прибавляет календарные дни без сдвига из-за местного часового пояса.
function addDays(dateValue, days) {
  const date = new Date(`${dateValue}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function previousCalendarDate(dateValue) {
  const date = new Date(`${dateValue}T00:00:00`)
  const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
  const previousMonth = previousMonthValue(month)
  const day = date.getDate()
  return day <= daysInMonth(previousMonth) ? dateForMonthDay(previousMonth, day) : null
}

// Проверяет изменения фактов месяца, пар для сравнения и базы прогнозных дней.
function forecastInputsChanged(month, forecast, before, after) {
  const dates = new Set([...Object.keys(before), ...Object.keys(after)])
  const baseDates = forecast.days.map((day) => previousCalendarDate(day.date))
  const previousMonth = previousMonthValue(month)
  for (const date of dates) {
    if (before[date] === after[date]) continue
    const isSource = date.startsWith(month) || baseDates.includes(date)
    if (!isSource && !date.startsWith(previousMonth)) continue
    const currentDate = month + date.slice(7)
    for (let hour = 0; hour < HOUR_COUNT; hour += 1) {
      const oldValue = before[date]?.volumes[hour] ?? null
      const newValue = after[date]?.volumes[hour] ?? null
      if (oldValue === newValue) continue
      if (isSource || typeof before[currentDate]?.volumes[hour] === 'number') return true
    }
  }
  return false
}

function App() {
  const [plannerState, setPlannerState] = useState(readPlannerState)
  const [volumeDrafts, setVolumeDrafts] = useState({})
  const [volumeErrors, setVolumeErrors] = useState({})
  const [tariffDrafts, setTariffDrafts] = useState({})
  const [tariffErrors, setTariffErrors] = useState({})

  const { activeView, selectedMonth, records, monthlyTariffs, forecasts } = plannerState
  const previousMonth = previousMonthValue(selectedMonth)
  const summary = useMemo(() => summarizeMonth(records, selectedMonth), [records, selectedMonth])
  const currentTariff = monthlyTariffs[selectedMonth] ?? emptyTariff()
  const previousTariff = monthlyTariffs[previousMonth] ?? emptyTariff()
  const currentAmounts = currentTariff.withoutVat === null
    ? null
    : {
        withoutVat: summary.currentTotal * currentTariff.withoutVat,
        vat: summary.currentTotal * currentTariff.withoutVat * currentTariff.vat / 100,
        withVat: summary.currentTotal * currentTariff.withoutVat * (1 + currentTariff.vat / 100),
      }

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      view: activeView,
      analyticsMonth: selectedMonth,
      records,
      monthlyTariffs,
      forecasts,
    }))
  }, [activeView, selectedMonth, records, monthlyTariffs, forecasts])

  // При изменении объёмов отмечает затронутые прогнозы без пересчёта.
  function updatePlannerState(updater) {
    setPlannerState((state) => {
      const next = updater(state)
      if (state.records === next.records) return next
      const forecasts = { ...next.forecasts }
      for (const [month, forecast] of Object.entries(forecasts)) {
        if (!forecast?.stale && Array.isArray(forecast?.days)
          && forecastInputsChanged(month, forecast, state.records, next.records)) {
          forecasts[month] = { ...forecast, stale: true }
        }
      }
      return { ...next, forecasts }
    })
  }

  function handleMonthChange(event) {
    const month = event.target.value
    if (!month) return
    updatePlannerState((state) => ({ ...state, selectedMonth: month }))
  }

  function handleVolumeChange(date, hour, rawValue) {
    const key = `${date}-${hour}`
    setVolumeDrafts((drafts) => ({ ...drafts, [key]: rawValue }))

    if (rawValue.trim() === '') {
      setVolumeErrors((errors) => ({ ...errors, [key]: '' }))
      updatePlannerState((state) => {
        const record = state.records[date] ?? createEmptyRecord()
        const volumes = [...record.volumes]
        volumes[hour] = null
        return { ...state, records: { ...state.records, [date]: { volumes } } }
      })
      return
    }

    const value = parseDecimal(rawValue)
    if (value !== null && value > Number.MAX_SAFE_INTEGER) {
      setVolumeErrors((errors) => ({ ...errors, [key]: 'Слишком большой объём' }))
      return
    }
    if (value === null) {
      setVolumeErrors((errors) => ({ ...errors, [key]: 'Введите число не меньше нуля' }))
      return
    }

    setVolumeErrors((errors) => ({ ...errors, [key]: '' }))
    updatePlannerState((state) => {
      const record = state.records[date] ?? createEmptyRecord()
      const volumes = [...record.volumes]
      volumes[hour] = value
      return { ...state, records: { ...state.records, [date]: { volumes } } }
    })
  }

  function handleTariffChange(month, field, rawValue) {
    const key = `${month}-${field}`
    setTariffDrafts((drafts) => ({ ...drafts, [key]: rawValue }))

    if (rawValue.trim() === '') {
      setTariffErrors((errors) => ({ ...errors, [key]: '' }))
      updatePlannerState((state) => ({
        ...state,
        monthlyTariffs: {
          ...state.monthlyTariffs,
          [month]: { ...(state.monthlyTariffs[month] ?? emptyTariff()), [field]: null },
        },
      }))
      return
    }

    const value = parseDecimal(rawValue)
    if (value === null) {
      setTariffErrors((errors) => ({ ...errors, [key]: 'Введите число не меньше нуля' }))
      return
    }

    setTariffErrors((errors) => ({ ...errors, [key]: '' }))
    updatePlannerState((state) => ({
      ...state,
      monthlyTariffs: {
        ...state.monthlyTariffs,
        [month]: { ...(state.monthlyTariffs[month] ?? emptyTariff()), [field]: value },
      },
    }))
  }

  // Загружает объёмы и обновляет поля только для часов из файла.
  function handleImport(importedRecords) {
    const importedKeys = new Set(importedRecords.map(({ date, hour }) => `${date}-${hour}`))

    // Оставляет ручной ввод или ошибки для часов, которых нет в файле.
    function keepUnchangedHours(fields) {
      return Object.fromEntries(Object.entries(fields).filter(([key]) => !importedKeys.has(key)))
    }

    setVolumeDrafts(keepUnchangedHours)
    setVolumeErrors(keepUnchangedHours)
    const latestMonth = importedRecords.map((record) => record.date.slice(0, 7)).sort().at(-1)
    updatePlannerState((state) => {
      const nextRecords = { ...state.records }
      importedRecords.forEach(({ date, hour, volume }) => {
        const record = nextRecords[date] ?? createEmptyRecord()
        const volumes = [...record.volumes]
        volumes[hour] = volume
        nextRecords[date] = { volumes }
      })
      return { ...state, records: nextRecords, selectedMonth: latestMonth ?? state.selectedMonth }
    })
  }

  // Убирает ручной ввод и ошибки только за очищенную дату или месяц.
  function clearVolumeFields(period) {
    // Оставляет поля за пределами выбранного периода.
    function keepOtherPeriods(fields) {
      return Object.fromEntries(Object.entries(fields).filter(([key]) => !key.startsWith(`${period}-`)))
    }

    setVolumeDrafts(keepOtherPeriods)
    setVolumeErrors(keepOtherPeriods)
  }

  // Очищает почасовые поля и сохранённые объёмы выбранного дня.
  function handleClearDate(date) {
    clearVolumeFields(date)
    updatePlannerState((state) => {
      const nextRecords = { ...state.records }
      delete nextRecords[date]
      return { ...state, records: nextRecords }
    })
  }

  // Очищает почасовые поля и сохранённые объёмы выбранного месяца.
  function handleClearMonth(month) {
    clearVolumeFields(month)
    updatePlannerState((state) => {
      const nextRecords = Object.fromEntries(Object.entries(state.records).filter(([date]) => !date.startsWith(month)))
      return { ...state, records: nextRecords }
    })
  }

  function handleForecastCalculate() {
    const dates = Object.keys(records).filter((date) => date.startsWith(selectedMonth) && summarizeDate(records, date).hasData).sort()
    const latestDate = dates.at(-1)
    if (!latestDate) return
    const hours = Array.from({ length: HOUR_COUNT }, (_, hour) => {
      const source = { pairCount: 0, previousSum: 0, currentSum: 0, currentCount: 0, currentAllSum: 0 }
      for (let day = 1; day <= Number(latestDate.slice(8, 10)); day += 1) {
        const currentDate = dateForMonthDay(selectedMonth, day)
        const previousDate = previousCalendarDate(currentDate)
        const current = records[currentDate]?.volumes[hour]
        const previous = previousDate ? records[previousDate]?.volumes[hour] : null
        if (typeof current === 'number') { source.currentCount += 1; source.currentAllSum += current }
        if (typeof current === 'number' && typeof previous === 'number') { source.pairCount += 1; source.previousSum += previous; source.currentSum += current }
      }
      return source
    })
    const days = [2, 3].map((offset) => {
      const date = addDays(latestDate, offset)
      const baseDate = previousCalendarDate(date)
      const values = hours.map((source, hour) => {
        const coefficient = source.pairCount > 0 && source.previousSum > 0 ? source.currentSum / source.previousSum : null
        const base = baseDate ? records[baseDate]?.volumes[hour] : null
        const average = source.currentCount > 0 ? source.currentAllSum / source.currentCount : null
        const value = base !== null && base !== undefined && coefficient !== null ? base * coefficient : average ?? 0
        return Number((Number.isFinite(value) && value >= 0 ? value : 0).toFixed(2))
      })
      return { date, values }
    })
    updatePlannerState((state) => ({ ...state, forecasts: { ...state.forecasts, [selectedMonth]: { latestDate, days } } }))
  }

  const summaryCards = [
    { id: 'current-volume', title: 'Объём текущего месяца', value: formatNumber(summary.currentTotal, 6), unit: 'кВт*ч', description: 'Фактический объём выбранного месяца' },
    { id: 'previous-volume', title: 'Предыдущий месяц', value: formatNumber(summary.previousTotal, 6), unit: 'кВт*ч', description: 'Фактический объём прошлого месяца' },
    { id: 'difference', title: 'Разница', value: formatSigned(summary.currentTotal - summary.previousTotal, 6), unit: 'кВт*ч', description: 'Изменение относительно прошлого месяца' },
    { id: 'completed-days', title: 'Заполнено дней', value: `${summary.completeDays} из ${summary.dayCount}`, unit: '', description: 'Дни с полными почасовыми данными' },
  ]

  return (
    <main className="min-h-screen bg-surface-container px-4 py-8 font-sans text-on-surface sm:px-8 md:px-12">
      <div className="mx-auto max-w-[1440px]">
        <header className="mb-6 max-w-4xl">
          <p className="mb-2 text-label font-bold tracking-[0.06em] text-primary uppercase">Планировщик электроэнергии</p>
          <h1 className="m-0 text-display font-bold">Планирование потребления</h1>
          <p className="mt-3 mb-0 text-body text-on-surface-variant">Планирование покупки электроэнергии на ближайшие сутки.</p>
          <DatabaseStatus />
        </header>

        <nav className="mb-6 flex w-full gap-2 rounded-md3-lg border border-outline-variant bg-surface p-2 shadow-level-1 sm:w-fit" aria-label="Разделы планировщика">
          {[{ id: 'main', label: 'Главная' }, { id: 'analytics', label: 'Аналитика' }].map((item) => (
            <Button key={item.id} type="button" variant={activeView === item.id ? 'default' : 'ghost'} className="min-h-11 min-w-0 flex-1 px-4 sm:min-w-36" aria-pressed={activeView === item.id} onClick={() => updatePlannerState((state) => ({ ...state, activeView: item.id }))}>
              {item.label}
            </Button>
          ))}
        </nav>

        <section aria-labelledby="summary-title">
          <Card className="border-outline-variant bg-surface shadow-level-1">
            <CardHeader className="gap-4 border-b border-outline-variant sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="mb-2 text-label font-bold tracking-[0.06em] text-primary uppercase">Сводка</p>
                <CardTitle id="summary-title" className="text-title font-bold">Картина месяца</CardTitle>
              </div>
              <div className="grid w-full gap-2 sm:max-w-60">
                <Label htmlFor="main-month">Текущий месяц</Label>
                <Input id="main-month" type="month" value={selectedMonth} onChange={handleMonthChange} className="min-h-11" />
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Краткая сводка месяца">
                {summaryCards.map((card) => <ProjectCard key={card.id} {...card} />)}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <ProjectCard title="Изменение" value={summary.previousTotal > 0 ? formatSigned(((summary.currentTotal - summary.previousTotal) / summary.previousTotal) * 100, 2) : '—'} unit="%" description="Относительно прошлого месяца" />
                <ProjectCard title="Сумма без НДС" value={formatMoney(currentAmounts?.withoutVat)} unit="" description="Текущий месяц" />
                <ProjectCard title="Сумма с НДС" value={formatMoney(currentAmounts?.withVat)} unit="" description="Текущий месяц" />
              </div>
            </CardContent>
          </Card>
        </section>

        {activeView === 'analytics' && (
          <section className="mt-6 grid gap-6" aria-labelledby="analytics-title">
            <Card className="border-outline-variant bg-surface shadow-level-1">
              <CardHeader className="border-b border-outline-variant sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="mb-2 text-label font-bold tracking-[0.06em] text-primary uppercase">Месяц</p>
                  <CardTitle id="analytics-title" className="text-title font-bold">Почасовые объёмы</CardTitle>
                </div>
                <Badge variant="secondary" className="min-h-7 w-fit px-3">Сохранение автоматически</Badge>
              </CardHeader>
              <CardContent className="grid gap-4 pt-6">
                {Array.from({ length: summary.dayCount }, (_, index) => {
                  const day = index + 1
                  const date = dateForMonthDay(selectedMonth, day)
                  const record = records[date] ?? createEmptyRecord()
                  const previousDate = dateForMonthDay(previousMonth, day)
                  return (
                    <DayVolumeCard
                      key={date}
                      date={date}
                      previousDate={previousDate}
                      previousAvailable={day <= daysInMonth(previousMonth)}
                      volumes={record.volumes}
                      previousVolumes={records[previousDate]?.volumes ?? []}
                      drafts={volumeDrafts}
                      errors={volumeErrors}
                      onVolumeChange={handleVolumeChange}
                    />
                  )
                })}
              </CardContent>
            </Card>

            <Card className="border-outline-variant bg-surface shadow-level-1">
              <CardHeader>
                <CardTitle className="text-title font-bold">Тарифы месяцев</CardTitle>
                <p className="m-0 text-sm text-on-surface-variant">Тарифы в тенге без учёта НДС и ставка НДС отдельно.</p>
              </CardHeader>
              <CardContent className="grid gap-4 lg:grid-cols-2">
                <TariffCard month={previousMonth} label="Предыдущий месяц" tariff={previousTariff} drafts={tariffDrafts} errors={tariffErrors} onChange={handleTariffChange} />
                <TariffCard month={selectedMonth} label="Текущий месяц" tariff={currentTariff} drafts={tariffDrafts} errors={tariffErrors} onChange={handleTariffChange} />
              </CardContent>
            </Card>
            <ImportCard onImport={handleImport} />
            <ClearDataCard currentMonth={selectedMonth} previousMonth={previousMonth} onClearDate={handleClearDate} onClearMonth={handleClearMonth} />
            <ForecastCard result={forecasts[selectedMonth]} canCalculate={Object.keys(records).some((date) => date.startsWith(selectedMonth) && summarizeDate(records, date).hasData)} onCalculate={handleForecastCalculate} />
          </section>
        )}
        <AboutCard />
        <FeedbackCard />
      </div>
    </main>
  )
}

export default App
