import { useEffect, useMemo, useState } from 'react'
import { Badge } from './components/ui/badge'
import { Button } from './components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card'
import { Input } from './components/ui/input'
import { Label } from './components/ui/label'
import DayVolumeCard from './components/DayVolumeCard'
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

function App() {
  const [plannerState, setPlannerState] = useState(readPlannerState)
  const [volumeDrafts, setVolumeDrafts] = useState({})
  const [volumeErrors, setVolumeErrors] = useState({})
  const [tariffDrafts, setTariffDrafts] = useState({})
  const [tariffErrors, setTariffErrors] = useState({})

  const { activeView, selectedMonth, records, monthlyTariffs } = plannerState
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
    }))
  }, [activeView, selectedMonth, records, monthlyTariffs])

  function updatePlannerState(updater) {
    setPlannerState((state) => updater(state))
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
          </section>
        )}
      </div>
    </main>
  )
}

export default App
