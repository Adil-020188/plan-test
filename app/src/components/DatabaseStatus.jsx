import { useEffect, useState } from 'react'
import { checkDatabase } from '../lib/supabase'

// Показывает результат проверки при открытии планировщика.
export default function DatabaseStatus() {
  const [message, setMessage] = useState('Проверяем подключение к Supabase…')

  useEffect(() => {
    const controller = new AbortController()
    checkDatabase(controller.signal).then((result) => {
      if (!controller.signal.aborted) setMessage(result)
    })
    return () => controller.abort()
  }, [])

  return <p role="status" className="mt-2 wrap-anywhere text-body text-on-surface-variant">{message}</p>
}
