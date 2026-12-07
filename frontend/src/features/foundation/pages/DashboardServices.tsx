import { useWorkerHealth, workerLabels } from '../../../components/shared/workerHealth'

const states = { ready: 'Sẵn sàng', draining: 'Đang dừng nhận việc', offline: 'Không có heartbeat', unknown: 'Chưa xác định' }
export function DashboardServices({ scope, enabled }: { scope: string; enabled: boolean }) {
  const health = useWorkerHealth(scope, enabled)
  return <article className="data-panel p-4"><h2 className="font-semibold">Dịch vụ xử lý</h2><p className="mt-1 text-xs text-slate-500">Heartbeat dịch vụ theo quyền truy cập · không theo bộ lọc user/thời gian · không đo CPU/RAM VPS. Sẵn sàng không có nghĩa job đã thành công.</p>
    {health.isPending && <p className="mt-3 text-sm">Đang kiểm tra dịch vụ…</p>}
    {health.isError ? <p role="status" className="mt-3 text-sm text-amber-600">Chưa cập nhật được trạng thái dịch vụ.</p> : <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{health.data?.services.map((service) => <div key={service.name} className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-700"><strong>{workerLabels[service.name] ?? service.name}</strong><p className={`mt-2 ${service.state === 'ready' ? 'text-emerald-600' : 'text-amber-600'}`}>{states[service.state]} · {service.slots} slot sẵn sàng</p></div>)}</div>}
    {health.data?.services.length === 0 && <p className="mt-3 text-sm text-slate-500">Không có dịch vụ thuộc chức năng được phép xem.</p>}
  </article>
}
