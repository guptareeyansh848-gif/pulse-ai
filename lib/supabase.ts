import { createClient } from '@supabase/supabase-js'

let client: ReturnType<typeof createClient> | null = null

export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!url || !key) {
    throw new Error('Supabase environment variables are missing.')
  }

  if (!client) {
    client = createClient(url, key)
  }

  return client
}
