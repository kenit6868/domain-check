import { request } from '../../../lib/http/client'

export interface Dashboard {
  scope: 'own' | 'all'
  days: number
  timezone: string
  start: string
  end: string
  updated_at: string
  features: string[]
  metrics: Record<string, number>
  trend: Array<{ date: string; checked_urls?: number; check_runs?: number; sent_emails?: number; cloudflare_submitted?: number; netcraft_submitted?: number; forms_created?: number; forms_filled?: number }>
  pending: Array<{ feature: string; count: number; href: string }>
  workers: Array<{ id: string; owner_name: string; feature: string; kind?: string; state: string; total: number; completed: number; stale: boolean; failed?: number; unknown?: number; updated_at?: string; href: string | null }>
  users: Array<{ id: string; name: string; status: string; checked_urls?: number; sent_emails?: number; cloudflare_submitted?: number; failed_deliveries?: number; unknown_deliveries?: number; attention?: number; active_jobs?: number; queued_jobs?: number; running_jobs?: number; paused_jobs?: number }>
  activity?: { active_jobs: number; queued_jobs: number; running_jobs: number; paused_jobs: number }
  selected_user?: { id: string; name: string } | null
  users_filtered_total?: number
  workers_truncated?: boolean
  user_total: number | null
  pending_users: number | null
  users_offset: number
  last_mail_sync: string | null
  events: Array<{ id: string; action: string; outcome: string; at: string; actor_name?: string }>
}

export function getDashboard(scope: 'own' | 'all', days: number, feature: string, user: string, offset: number, signal: AbortSignal, search = '', sort = 'name') {
  const params = new URLSearchParams({ scope, days: String(days), offset: String(offset) })
  if (feature) params.set('feature', feature)
  if (scope === 'all' && user) params.set('user_id', user)
  if (scope === 'all' && search) params.set('search', search)
  if (scope === 'all') params.set('sort', sort)
  return request<Dashboard>({ url: `/dashboard?${params}`, signal })
}
