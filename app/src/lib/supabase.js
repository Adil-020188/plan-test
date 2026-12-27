import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

// Проверяет доступ к трём номерам строк без изменения данных.
export async function checkDatabase(signal) {
  if (!url || !key) return 'Заполните настройки Supabase в app/.env.local.'
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url) || !key.startsWith('sb_publishable_')) {
    return 'Проверьте адрес проекта и публичный ключ Supabase.'
  }

  try {
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
    const { data, error, status } = await client.from('analytics')
      .select('id').limit(3).abortSignal(signal)
    if (error?.code === '42501' || status === 403) return 'Чтение таблицы analytics запрещено.'
    if (status === 401) return 'Проверьте публичный ключ и права чтения analytics.'
    if (error) return 'Не удалось прочитать analytics. Проверьте подключение и настройки.'
    return data.length
      ? `Подключение работает. Получено строк из analytics — ${data.length}.`
      : 'База ответила. Нет доступных строк в analytics.'
  } catch {
    return 'Не удалось подключиться к Supabase.'
  }
}
