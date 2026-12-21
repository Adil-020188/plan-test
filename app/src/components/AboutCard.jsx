import { useState } from 'react'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'

function AboutCard() {
  const [isOpen, setIsOpen] = useState(true)

  return (
    <Card className="mt-6 border-outline-variant bg-surface shadow-level-1">
      <CardHeader className="flex-row items-center justify-between gap-4 border-b border-outline-variant">
        <div>
          <p className="mb-2 text-label font-bold tracking-[0.06em] text-primary uppercase">Планировщик</p>
          <CardTitle className="text-title font-bold">О проекте</CardTitle>
        </div>
        <Button type="button" variant="outline" className="min-h-11" aria-expanded={isOpen} onClick={() => setIsOpen((value) => !value)}>
          {isOpen ? 'Свернуть' : 'Развернуть'}
        </Button>
      </CardHeader>
      {isOpen && <CardContent className="grid gap-4 pt-6 text-on-surface-variant">
        <p className="m-0">Страница предназначена для субъектов оптового рынка электроэнергии и помогает планировать покупку электрической энергии у единого закупщика на 1–2 суток вперёд.</p>
        <ul className="m-0 list-disc space-y-2 pl-5">
          <li>Сравнение почасового потребления за текущий и предыдущий месяцы.</li>
          <li>Загрузка фактических объёмов из Excel и расчёт стоимости.</li>
          <li>Расчёт прогноза потребления на двое суток вперёд.</li>
        </ul>
        <p className="m-0"><a className="font-semibold text-primary underline underline-offset-4" href="https://github.com/Adil-020188/plan-test.git" target="_blank" rel="noreferrer">Репозиторий проекта</a></p>
      </CardContent>}
    </Card>
  )
}

export default AboutCard
