import { useState } from 'react'
import ProjectCard from './components/ProjectCard'

const summaryCards = [
  {
    id: 1,
    title: 'План на сутки',
    value: '12 500',
    unit: 'кВт*ч',
    description: 'Плановый объём покупки электрической энергии',
  },
  {
    id: 2,
    title: 'Тариф без НДС',
    value: '15 000',
    unit: '₸',
    description: 'Стоимость одного кВт*ч без учёта НДС',
  },
  {
    id: 3,
    title: 'Стоимость с НДС',
    value: '219 000 000',
    unit: '₸',
    description: 'Ориентировочная сумма покупки за сутки',
  },
]

function App() {
  const [isPlanVisible, setIsPlanVisible] = useState(true)

  return (
    <main className="min-h-screen bg-surface-container px-4 py-8 font-sans text-on-surface sm:px-8 md:px-12">
      <section className="mx-auto max-w-6xl">
        <p className="mb-2 text-label font-bold tracking-[0.06em] text-primary uppercase">
          Планировщик электроэнергии
        </p>
        <h1 className="m-0 text-display font-bold">Планирование потребления на React</h1>
        <p className="mt-3 mb-0 max-w-3xl text-body text-on-surface-variant">
          Краткая сводка объёмов и стоимости покупки электрической энергии на ближайшие сутки.
        </p>

        <button
          type="button"
          className="mt-8 min-h-11 rounded-lg bg-primary px-4 py-2 text-label font-bold text-on-primary"
          onClick={() => setIsPlanVisible((visible) => !visible)}
        >
          {isPlanVisible ? 'Скрыть план, тариф, стоимость' : 'Показать план, тариф, стоимость'}
        </button>

        {isPlanVisible && (
          <section className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3" aria-label="Сводка планировщика">
            {summaryCards.map((card) => (
              <ProjectCard
                key={card.id}
                title={card.title}
                value={card.value}
                unit={card.unit}
                description={card.description}
              />
            ))}
          </section>
        )}
      </section>
    </main>
  )
}

export default App
