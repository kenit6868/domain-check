import { useQuery } from '@tanstack/react-query'
import { request } from '../../lib/http/client'

export interface WorkerHealth { services: { name: string; state: 'ready' | 'draining' | 'offline' | 'unknown'; slots: number }[] }
export const workerLabels: Record<string, string> = {
  quick_report: 'Quick Report', check_domain: 'Check Domain', domain_worker_precheck: 'Precheck',
  domain_worker_send: 'Gửi mail theo batch', browser_evidence: 'Chụp evidence', cloudflare_runner: 'Cloudflare',
}

export function useWorkerHealth(scope: string, enabled = true) {
  return useQuery({
    queryKey: ['worker-health', scope],
    queryFn: async ({ signal }) => {
      const data = await request<WorkerHealth>({ url: '/health/workers', signal })
      if (!Array.isArray(data.services)) throw new Error('Invalid worker status')
      return data
    },
    enabled, staleTime: 15_000, refetchInterval: 15_000, retry: false,
  })
}
