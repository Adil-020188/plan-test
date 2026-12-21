import { useState } from 'react'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Input } from './ui/input'
import { Label } from './ui/label'

const initialValues = { name: '', email: '', phone: '', message: '' }

function formatPhone(value) {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (!digits) return ''
  const normalized = digits[0] === '8' ? `7${digits.slice(1)}` : digits
  let result = '+7'
  if (normalized.length > 1) result += ` (${normalized.slice(1, 4)}`
  if (normalized.length >= 4) result += `) ${normalized.slice(4, 7)}`
  if (normalized.length >= 7) result += ` ${normalized.slice(7, 9)}`
  if (normalized.length >= 9) result += ` ${normalized.slice(9, 11)}`
  return result
}

function validate(values) {
  const errors = {}
  const name = values.name.trim()
  const email = values.email.trim()
  const phoneDigits = values.phone.replace(/\D/g, '')
  const profanity = /(?:бля|еба|хуй|пизд|сука|муд|дебил)/iu

  if (!name) errors.name = 'Введите имя и фамилию.'
  else if (name.length > 100 || !/^\p{L}+(?:-\p{L}+)?(?: +\p{L}+(?:-\p{L}+)?)?$/u.test(name)) errors.name = 'Имя может содержать только буквы, пробелы и дефис.'
  if (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)) errors.email = 'Введите корректный e-mail.'
  if (phoneDigits && phoneDigits.length !== 11) errors.phone = 'Введите номер телефона из 11 цифр.'
  if (values.message.length > 300) errors.message = 'Сообщение не должно быть длиннее 300 символов.'
  else if (profanity.test(values.message)) errors.message = 'Уберите нецензурные слова из сообщения.'
  return errors
}

function FeedbackCard() {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(false)

  function handleChange(field, value) {
    const nextValue = field === 'phone' ? formatPhone(value) : value
    setValues((current) => ({ ...current, [field]: nextValue }))
    setErrors((current) => ({ ...current, [field]: '' }))
    setSent(false)
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setValues(initialValues)
    setSent(true)
  }

  return (
    <Card className="mt-6 border-outline-variant bg-surface shadow-level-1">
      <CardHeader><CardTitle className="text-title font-bold">Обратная связь</CardTitle></CardHeader>
      <CardContent>
        <form className="grid max-w-2xl gap-4" onSubmit={handleSubmit} noValidate>
          <div className="grid gap-2">
            <Label htmlFor="feedback-name">Имя и фамилия</Label>
            <Input id="feedback-name" type="text" value={values.name} maxLength={100} aria-invalid={Boolean(errors.name)} onChange={(event) => handleChange('name', event.target.value)} className="min-h-11" />
            {errors.name && <p className="m-0 text-sm text-destructive">{errors.name}</p>}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="feedback-email">E-mail</Label>
            <Input id="feedback-email" type="email" value={values.email} maxLength={254} aria-invalid={Boolean(errors.email)} onChange={(event) => handleChange('email', event.target.value)} className="min-h-11" />
            {errors.email && <p className="m-0 text-sm text-destructive">{errors.email}</p>}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="feedback-phone">Номер телефона</Label>
            <Input id="feedback-phone" type="tel" value={values.phone} maxLength={18} inputMode="tel" aria-invalid={Boolean(errors.phone)} onChange={(event) => handleChange('phone', event.target.value)} className="min-h-11" placeholder="+7 (777) 123 45 67" />
            {errors.phone && <p className="m-0 text-sm text-destructive">{errors.phone}</p>}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="feedback-message">Сообщение</Label>
            <textarea id="feedback-message" rows="4" maxLength={300} value={values.message} aria-invalid={Boolean(errors.message)} onChange={(event) => handleChange('message', event.target.value)} className="min-h-28 resize-y rounded-lg border border-input bg-background px-3 py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
            {errors.message && <p className="m-0 text-sm text-destructive">{errors.message}</p>}
          </div>
          <Button type="submit" className="min-h-11 w-full sm:w-fit">Отправить</Button>
          {sent && <p className="m-0 rounded-lg bg-green-50 px-4 py-3 font-semibold text-green-700" role="status">Спасибо, сообщение отправлено</p>}
        </form>
      </CardContent>
    </Card>
  )
}

export default FeedbackCard
