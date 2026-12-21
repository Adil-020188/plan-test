import { useState } from 'react'
import { Badge } from './components/ui/badge'
import { Button } from './components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card'
import { Input } from './components/ui/input'
import { Label } from './components/ui/label'
import PlannerPanel from './components/PlannerPanel'
import ProjectCard from './components/ProjectCard'

const summaryCards = [
  {
    id: 'current-volume',
    title: 'Объём текущего месяца',
    value: '0',
    unit: 'кВт*ч',
    description: 'Фактический объём выбранного месяца',
  },
  {
    id: 'previous-volume',
    title: 'Предыдущий месяц',
    value: '0',
    unit: 'кВт*ч',
    description: 'Фактический объём прошлого месяца',
  },
  {
    id: 'difference',
    title: 'Разница',
    value: '0',
    unit: 'кВт*ч',
    description: 'Изменение относительно прошлого месяца',
  },
  {
    id: 'completed-days',
    title: 'Заполнено дней',
    value: '0',
    unit: 'дн.',
    description: 'Дни с полными почасовыми данными',
  },
]

const analyticsPanels = [
  {
    id: 'hourly-volumes',
    title: 'Почасовые объёмы',
    description: 'Здесь будут поля для ввода фактического потребления по часам.',
    badge: 'Данные месяца',
  },
  {
    id: 'import',
    title: 'Импорт почасовых объёмов',
    description: 'Загрузка данных из файла Excel появится на следующем шаге.',
    badge: 'XLSX',
  },
  {
    id: 'tariffs',
    title: 'Тарифы месяцев',
    description: 'Тарифы без НДС и с НДС будут храниться отдельно.',
    badge: 'Тенге',
  },
  {
    id: 'forecast',
    title: 'Прогноз',
    description: 'Расчёт плановых объёмов на ближайшие 1–2 суток.',
    badge: '1–2 суток',
  },
  {
    id: 'clear-data',
    title: 'Очистка данных',
    description: 'Очистка почасовых объёмов за выбранную дату или месяц.',
    badge: 'Управление',
  },
]

function App() {
  const [activeView, setActiveView] = useState('main')
  const [selectedMonth, setSelectedMonth] = useState('')

  return (
    <main className="min-h-screen bg-surface-container px-4 py-8 font-sans text-on-surface sm:px-8 md:px-12">
      <div className="mx-auto max-w-[1440px]">
        <header className="mb-6 max-w-4xl">
          <p className="mb-2 text-label font-bold tracking-[0.06em] text-primary uppercase">
            Планировщик электроэнергии
          </p>
          <h1 className="m-0 text-display font-bold">Планирование потребления</h1>
          <p className="mt-3 mb-0 text-body text-on-surface-variant">
            Планирование покупки электроэнергии на ближайшие сутки.
          </p>
        </header>

        <nav
          className="mb-6 flex w-full gap-2 rounded-md3-lg border border-outline-variant bg-surface p-2 shadow-level-1 sm:w-fit"
          aria-label="Разделы планировщика"
        >
          {[
            { id: 'main', label: 'Главная' },
            { id: 'analytics', label: 'Аналитика' },
          ].map((item) => (
            <Button
              key={item.id}
              type="button"
              variant={activeView === item.id ? 'default' : 'ghost'}
              className="min-h-11 min-w-0 flex-1 px-4 sm:min-w-36"
              aria-pressed={activeView === item.id}
              onClick={() => setActiveView(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </nav>

        {activeView === 'main' ? (
          <section aria-labelledby="summary-title">
            <Card className="border-outline-variant bg-surface shadow-level-1">
              <CardHeader className="gap-4 border-b border-outline-variant sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="mb-2 text-label font-bold tracking-[0.06em] text-primary uppercase">Сводка</p>
                  <CardTitle id="summary-title" className="text-title font-bold">Картина месяца</CardTitle>
                </div>
                <div className="grid w-full gap-2 sm:max-w-60">
                  <Label htmlFor="main-month">Текущий месяц</Label>
                  <Input
                    id="main-month"
                    type="month"
                    value={selectedMonth}
                    onChange={(event) => setSelectedMonth(event.target.value)}
                    className="min-h-11"
                  />
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Краткая сводка месяца">
                  {summaryCards.map((card) => (
                    <ProjectCard key={card.id} {...card} />
                  ))}
                </div>
                <Card className="mt-6 border-dashed border-outline-variant bg-surface-container">
                  <CardContent className="flex min-h-44 items-center justify-center p-6 text-center text-on-surface-variant">
                    Суточные объёмы и график появятся на следующем шаге.
                  </CardContent>
                </Card>
              </CardContent>
            </Card>
          </section>
        ) : (
          <section aria-labelledby="analytics-title">
            <Card className="border-outline-variant bg-surface shadow-level-1">
              <CardHeader className="border-b border-outline-variant sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="mb-2 text-label font-bold tracking-[0.06em] text-primary uppercase">Месяц</p>
                  <CardTitle id="analytics-title" className="text-title font-bold">Аналитика месяца</CardTitle>
                </div>
                <Badge variant="secondary" className="min-h-7 w-fit px-3">Данные сохраняются автоматически</Badge>
              </CardHeader>
              <CardContent className="grid gap-4 pt-6 lg:grid-cols-2">
                {analyticsPanels.map((panel) => (
                  <PlannerPanel key={panel.id} {...panel} />
                ))}
              </CardContent>
            </Card>
          </section>
        )}
      </div>
    </main>
  )
}

export default App
