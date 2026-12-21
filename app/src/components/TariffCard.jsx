import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Input } from './ui/input'
import { Label } from './ui/label'

function TariffCard({ month, label, tariff, drafts, errors, onChange }) {
  const withoutVatKey = `${month}-withoutVat`
  const vatKey = `${month}-vat`

  return (
    <Card className="border-outline-variant bg-surface-container shadow-none">
      <CardHeader>
        <CardTitle className="text-base font-bold">{label}</CardTitle>
        <p className="m-0 text-sm text-on-surface-variant">{month}</p>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor={withoutVatKey}>Тариф без НДС, ₸</Label>
          <Input id={withoutVatKey} type="number" min="0" step="any" inputMode="decimal" value={drafts[withoutVatKey] ?? (tariff.withoutVat ?? '')} onChange={(event) => onChange(month, 'withoutVat', event.target.value)} aria-invalid={Boolean(errors[withoutVatKey])} className="min-h-11" placeholder="15,5" />
          {errors[withoutVatKey] && <p className="m-0 text-xs font-semibold text-destructive">{errors[withoutVatKey]}</p>}
        </div>
        <div className="grid gap-2">
          <Label htmlFor={vatKey}>НДС, %</Label>
          <Input id={vatKey} type="number" min="0" step="any" inputMode="decimal" value={drafts[vatKey] ?? tariff.vat} onChange={(event) => onChange(month, 'vat', event.target.value)} aria-invalid={Boolean(errors[vatKey])} className="min-h-11" />
          {errors[vatKey] && <p className="m-0 text-xs font-semibold text-destructive">{errors[vatKey]}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

export default TariffCard
