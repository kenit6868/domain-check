import { AppSelect, AppSelectItem } from '../../../components/shared/AppSelect'
import { useQuery } from '@tanstack/react-query'
import { Activity, ArrowUpRight, CloudCog, FileSearch, Images, Layers3, Link2, Mail, RefreshCw, Reply, ScanEye, ScrollText, SearchCheck, UserCog, Users } from 'lucide-react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import type { Me } from '../../auth/types'
import { StatusBadge } from '../../../components/shared/StatusBadge'
import { Button } from '../../../components/shared/Button'
import { QueryError } from '../../../components/shared/QueryError'
import { DashboardChart } from './DashboardChart'
import { metricLabels, dashboardAction } from './dashboardLabels'
import { DashboardServices } from './DashboardServices'
import { getDashboard } from '../api/dashboardApi'

const tools = [
  { key: 'check_domain', permission: 'check_domain.view', to: '/domain-check', label: 'Check Domain', icon: SearchCheck },
  { key: 'quick_report', permission: 'quick_report.view', to: '/quick-report', label: 'Quick Report', icon: FileSearch },
  { key: 'domain_worker', permission: 'domain_worker.view', to: '/domain-worker', label: 'Domain Worker', icon: Layers3 },
  { key: 'cloaking_review', permission: 'cloaking_review.view', to: '/cloaking-review', label: 'Cloaking Review', icon: ScanEye },
  { key: 'domain_evidence_review', permission: 'domain_evidence_review.view', to: '/domain-evidence-review', label: 'Evidence Review', icon: Images },
  { key: 'cloudflare_worker', permission: 'cloudflare_worker.view', to: '/cloudflare-worker', label: 'Cloudflare Worker', icon: CloudCog },
  { key: 'link_status', permission: 'link_status.view', to: '/link-status', label: 'Check Link Status', icon: Link2 },
  { key: 'provider_replies', permission: 'provider_replies.view', to: '/provider-replies', label: 'Phản hồi NCC', icon: Reply },
  { key: 'mail_accounts', permission: 'mail_accounts.view_own', to: '/settings/mail', label: 'Cấu hình mail', icon: Mail },
  { key: 'audit_logs', permission: 'audit_logs.view', to: '/audit-log', label: 'Audit Log', icon: ScrollText },
  { key: 'users', permission: 'users.view', to: '/admin/users', label: 'Người dùng', icon: Users },
  { key: 'roles', permission: 'roles.view', to: '/admin/roles', label: 'Role & quyền', icon: UserCog },
]
const label = (key: string) => tools.find((tool) => tool.key === key)?.label ?? key
const number = (value: number) => value.toLocaleString('vi-VN')
const workflows = ['check_domain', 'quick_report', 'domain_worker', 'cloaking_review', 'domain_evidence_review', 'cloudflare_worker', 'provider_replies']
const sortLabels: Record<string, string> = { name: 'Tên người dùng', checked_urls: 'URL nhiều nhất', sent_emails: 'Email nhiều nhất', cloudflare_submitted: 'Cloudflare nhiều nhất', active_jobs: 'Công việc nhiều nhất', attention: 'Lỗi / chưa rõ nhiều nhất' }
const descriptions: Record<string, string> = {
  checked_urls: 'Cùng URL chỉ tính một lần trong kỳ.', check_runs: 'Có thể kiểm tra cùng URL nhiều lần.',
  sent_emails: 'Xác nhận gửi thành công; không cộng retry.', cloudflare_submitted: 'SUBMITTED theo ngày nghiệp vụ, không phải takedown.',
  netcraft_submitted: 'SUBMITTED theo ngày nghiệp vụ của báo cáo.', forms_created: 'Tác vụ đã tạo trong kỳ, chưa xác nhận đã mở hoặc gửi.',
  forms_filled: 'Tác vụ trong kỳ hiện có trạng thái FILLED; chưa xác nhận gửi.',
}

export function DashboardPage() {
  const { me } = useOutletContext<{ me: Me }>()
  const canView = me.permissions.includes('dashboard.view')
  const canAll = me.permissions.includes('dashboard.view_all')
  const [params, setParams] = useSearchParams()
  const scope = canAll && params.get('scope') !== 'own' ? 'all' : 'own'
  const days = [1, 7, 30].includes(Number(params.get('days'))) ? Number(params.get('days')) : 7
  const visibleTools = tools.filter((tool) => me.permissions.includes(tool.permission))
  const requestedFeature = params.get('feature') ?? ''
  const feature = workflows.includes(requestedFeature) && (scope === 'all' || visibleTools.some((tool) => tool.key === requestedFeature)) ? requestedFeature : ''
  const user = scope === 'all' ? params.get('user_id') ?? '' : ''
  const rawOffset = Number(params.get('offset') ?? 0)
  const offset = Number.isInteger(rawOffset) && rawOffset >= 0 && rawOffset <= 1_000_000 ? rawOffset : 0
  const search = scope === 'all' ? (params.get('search') ?? '').slice(0, 100) : ''
  const sort = scope === 'all' && Object.hasOwn(sortLabels, params.get('sort') ?? '') ? params.get('sort') ?? 'name' : 'name'
  const change = (values: Record<string, string>) => {
    const next = new URLSearchParams(params)
    next.delete('offset')
    Object.entries(values).forEach(([key, value]) => { if (value) next.set(key, value); else next.delete(key) })
    setParams(next)
  }
  const report = useQuery({
    queryKey: ['dashboard', me.id, [...me.permissions].sort().join('|'), scope, days, feature, user, offset, search, sort],
    queryFn: ({ signal }) => getDashboard(scope, days, feature, user, offset, signal, search, sort),
    enabled: canView, staleTime: 30_000, refetchInterval: 30_000,
  })
  const data = canView ? report.data : undefined
  const userName = data?.selected_user?.name ?? data?.users.find((person) => person.id === user)?.name
  const title = scope === 'own' ? 'Thống kê của tôi' : user ? `Thống kê: ${userName ?? 'người dùng đã chọn'}` : 'Tổng quan toàn hệ thống'
  const formatTime = (value: string) => new Date(value).toLocaleString('vi-VN', { timeZone: data?.timezone ?? me.timezone })
  const totalUsers = data?.users_filtered_total ?? data?.users.length ?? 0
  const activity = data?.activity
  return <section className="space-y-4">
    <div className="page-heading"><p className="eyebrow">Dashboard · Chào {me.display_name}</p><h1 className="page-title">{title}</h1><p className="page-description">{me.timezone} · Số liệu từ trạng thái đã lưu</p></div>
    {canView && <>
      <div className="data-panel space-y-3 p-4">
        <div className="flex flex-wrap items-end gap-3">
          {canAll && <label className="field">Phạm vi<AppSelect aria-label="Phạm vi" value={scope} onValueChange={(value) => { change({ scope: value, user_id: '', search: '' }) }}><AppSelectItem value="all">Toàn hệ thống</AppSelectItem><AppSelectItem value="own">Cá nhân</AppSelectItem></AppSelect></label>}
          <label className="field">Khoảng thời gian<AppSelect aria-label="Khoảng thời gian" value={days} onValueChange={(value) => { change({ days: value }) }}><AppSelectItem value={1}>Hôm nay</AppSelectItem><AppSelectItem value={7}>7 ngày</AppSelectItem><AppSelectItem value={30}>30 ngày</AppSelectItem></AppSelect></label>
          <label className="field">Chức năng<AppSelect aria-label="Chức năng" value={feature} onValueChange={(value) => { change({ feature: value }) }}><AppSelectItem value="">Tất cả được phép xem</AppSelectItem>{tools.filter((tool) => workflows.includes(tool.key) && (scope === 'all' || me.permissions.includes(tool.permission))).map((tool) => <AppSelectItem key={tool.key} value={tool.key}>{tool.label}</AppSelectItem>)}</AppSelect></label>
          <Button className="secondary-button" onClick={() => { setParams({}) }}>Đặt lại bộ lọc</Button>
          <Button className="secondary-button inline-flex items-center gap-2" disabled={report.isFetching} onClick={() => { void report.refetch() }}><RefreshCw size={14} />Làm mới</Button>
        </div>
        <p className="text-xs text-slate-500">{scope === 'own' ? 'Cá nhân' : user ? `Đang xem: ${userName ?? 'người dùng đã chọn'}` : 'Toàn hệ thống'} · {days === 1 ? 'Hôm nay' : `${String(days)} ngày`} · {feature ? label(feature) : 'Tất cả chức năng được phép xem'}</p>
        {scope === 'all' && user && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-sky-50 p-3 dark:bg-sky-950"><strong className="text-sm">Đang xem: {userName ?? 'người dùng đã chọn'}</strong><Button className="primary-button" onClick={() => { change({ user_id: '', search: '' }) }}>Quay lại toàn hệ thống</Button></div>}
        {data && <p role="status" className="text-xs text-slate-500">{report.isError ? 'Chưa cập nhật được — dữ liệu lúc ' : report.isFetching ? 'Đang cập nhật — dữ liệu lúc ' : 'Cập nhật '}{formatTime(data.updated_at)}</p>}
      </div>
      {report.isPending && <div className="data-panel p-4" role="status">Đang tổng hợp dữ liệu…</div>}
      {report.isError && <QueryError message={report.error.message} onRetry={() => { void report.refetch() }} />}
      {scope === 'all' && <DashboardServices scope={`${me.id}:${[...me.permissions].sort().join(',')}`} enabled={canView} />}
      {data && <>
        <article className="data-panel p-4"><h2 className="font-semibold">Cần xử lý hiện tại</h2><p className="mt-1 text-xs text-slate-500">Không theo bộ lọc thời gian. Hàng đợi review/phản hồi là hôm nay ({data.end}); lỗi email là mọi ngày để đối chiếu.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{data.pending.map((item) => <div key={item.feature} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700"><p className="text-xs text-slate-500">{label(item.feature)} · hôm nay</p><p className="my-2 text-2xl font-semibold">{number(item.count)}</p>{scope === 'own' && item.count > 0 && <Link className="text-xs text-sky-600 hover:underline" to={item.href}>Mở hàng đợi</Link>}</div>)}{['failed_deliveries', 'unknown_deliveries'].filter((key) => key in data.metrics).map((key) => <div key={key} className={`rounded-lg border p-3 ${data.metrics[key] ? 'border-amber-400' : 'border-slate-200 dark:border-slate-700'}`}><p className="text-xs text-slate-500">{metricLabels[key]}</p><p className="my-2 text-2xl font-semibold">{number(data.metrics[key] ?? 0)}</p><p className="text-xs text-slate-500">Mọi ngày · {key === 'unknown_deliveries' ? 'Cần đối soát, không tự gửi lại.' : 'Kiểm tra tại công việc gốc.'}</p></div>)}</div>
          {!data.pending.length && !('failed_deliveries' in data.metrics) && <p className="mt-3 text-sm text-slate-500">Không có hàng đợi thuộc chức năng được phép xem.</p>}
          {data.features.includes('provider_replies') && <p className="mt-3 text-xs text-slate-500">Đồng bộ phản hồi NCC: {data.last_mail_sync ? formatTime(data.last_mail_sync) : 'chưa được ghi nhận'}. Dashboard không tự đọc mailbox.</p>}
        </article>
        <div><h2 className="mb-3 font-semibold">Kết quả trong kỳ</h2><p className="mb-3 text-xs text-slate-500">{data.start} — {data.end} · Check/Cloudflare/Netcraft theo ngày nghiệp vụ; email theo thời điểm xác nhận gửi trong múi giờ {data.timezone}.</p><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Object.entries(data.metrics).filter(([key]) => !key.endsWith('_deliveries')).map(([key, value]) => <article className="data-panel p-4" key={key}><p className="text-xs text-slate-500">{metricLabels[key] ?? key}</p><p className="mt-2 text-3xl font-semibold tracking-tight">{number(value)}</p><p className="mt-2 text-[11px] text-slate-500">{descriptions[key]}</p></article>)}</div></div>
        {Object.keys(data.metrics).length === 0 && <p className="data-panel p-4 text-sm text-slate-500">Chưa có nguồn thống kê được cấp quyền.</p>}
        <article className="data-panel p-4"><h2 className="font-semibold">Công việc đang hoạt động</h2><p className="mt-1 text-xs text-slate-500">Trạng thái hiện tại, không theo kỳ. Danh sách tối đa 20 job và 20 batch Cloudflare; đã xử lý không đồng nghĩa thành công.</p>
          {activity && <div className="my-3 flex flex-wrap gap-3 text-sm"><span>Đang chờ: <strong>{number(activity.queued_jobs)}</strong></span><span>Đang chạy / dừng: <strong>{number(activity.running_jobs)}</strong></span><span>Tạm dừng / chờ phiên: <strong>{number(activity.paused_jobs)}</strong></span><span>Tổng: <strong>{number(activity.active_jobs)}</strong></span></div>}
          {data.workers_truncated && <p className="my-2 text-xs text-amber-600">Danh sách đang rút gọn. Tổng công việc phía trên vẫn tính đầy đủ; admin có thể lọc từng người.</p>}
          <div className="mt-3 grid gap-3 lg:grid-cols-2">{data.workers.map((worker) => <div key={worker.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700"><div className="flex flex-wrap justify-between gap-2 text-xs"><span className="font-medium">{worker.kind === 'browser_evidence' ? 'Chụp evidence' : label(worker.feature)} · {worker.owner_name}</span><StatusBadge value={worker.stale ? 'stale' : worker.state} /></div><progress className="mt-2 h-1.5 w-full accent-sky-500" max={Math.max(1, worker.total)} value={worker.completed} aria-label={`${label(worker.feature)} ${String(worker.completed)}/${String(worker.total)}`} /><p className="mt-1 text-xs">Đã xử lý {worker.completed}/{worker.total} · Lỗi: {worker.failed ?? 0} · Chưa rõ: {worker.unknown ?? 0}</p><div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-slate-500">{worker.updated_at && <time dateTime={worker.updated_at}>Cập nhật {formatTime(worker.updated_at)}</time>}{worker.href && <Link to={worker.href} className="text-sky-600 hover:underline">Mở công việc</Link>}</div></div>)}</div>
          {!data.workers.length && <p className="mt-3 text-sm text-slate-500">Không có công việc đang hoạt động.</p>}
        </article>
        {scope === 'own' && <DashboardServices scope={`${me.id}:${[...me.permissions].sort().join(',')}`} enabled={canView} />}
        <DashboardChart data={data} />
        {scope === 'all' && <article className="data-panel p-4"><h2 className="font-semibold">Hoạt động theo người dùng</h2><p className="mt-1 text-xs text-slate-500">URL, email, Cloudflare: trong kỳ. Công việc, lỗi, chưa rõ: hiện tại, mọi ngày. Chỉ xem tổng hợp, không mở dữ liệu riêng.</p>
          <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); const value = new FormData(event.currentTarget).get('search'); change({ search: typeof value === 'string' ? value.trim() : '' }) }}><label className="field">Tìm người dùng<input key={search} name="search" defaultValue={search} maxLength={100} placeholder="Nhập tên người dùng" /></label><Button type="submit" className="secondary-button">Tìm kiếm</Button>{search && <Button className="secondary-button" onClick={() => { change({ search: '' }) }}>Xóa tìm kiếm</Button>}<label className="field">Sắp xếp<AppSelect aria-label="Sắp xếp" value={sort} onValueChange={(value) => { change({ sort: value }) }}>{Object.entries(sortLabels).map(([key, value]) => <AppSelectItem key={key} value={key}>{value}</AppSelectItem>)}</AppSelect></label></form>
          <div className="mt-3 overflow-x-auto"><table className="data-table w-full"><thead><tr><th>Người dùng</th><th>Trạng thái</th>{'checked_urls' in data.metrics && <th>URL duy nhất</th>}{'sent_emails' in data.metrics && <th>Email đã gửi</th>}{'cloudflare_submitted' in data.metrics && <th>CF tiếp nhận</th>}<th>Công việc hiện tại</th>{'sent_emails' in data.metrics && <><th>Email lỗi</th><th>Email chưa rõ</th></>}<th>Thống kê</th></tr></thead><tbody>{data.users.map((person) => <tr key={person.id}><td>{person.name}</td><td><StatusBadge value={person.status} /></td>{'checked_urls' in data.metrics && <td>{number(person.checked_urls ?? 0)}</td>}{'sent_emails' in data.metrics && <td>{number(person.sent_emails ?? 0)}</td>}{'cloudflare_submitted' in data.metrics && <td>{number(person.cloudflare_submitted ?? 0)}</td>}<td><span className="whitespace-nowrap">{number(person.active_jobs ?? 0)} tổng</span><span className="mt-1 block whitespace-nowrap text-[11px] text-slate-500">{person.queued_jobs ?? 0} chờ · {person.running_jobs ?? 0} chạy · {person.paused_jobs ?? 0} tạm dừng</span></td>{'sent_emails' in data.metrics && <><td>{number(person.failed_deliveries ?? 0)}</td><td>{number(person.unknown_deliveries ?? 0)}</td></>}<td><Button className="secondary-button" onClick={() => { change({ user_id: person.id, search: '' }); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Xem thống kê</Button></td></tr>)}</tbody></table></div>
          {!data.users.length && <p className="mt-3 text-sm text-slate-500">Không có người dùng khớp bộ lọc.</p>}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-slate-500">{data.users.length ? `${String(offset + 1)}–${String(offset + data.users.length)}` : '0'} / {number(totalUsers)} người dùng{search && ` · tên chứa “${search}”`}</p><div className="flex gap-2"><Button className="secondary-button" disabled={offset === 0} onClick={() => { change({ offset: String(Math.max(0, offset - 50)) }) }}>Trước</Button><Button className="secondary-button" disabled={offset + data.users.length >= totalUsers} onClick={() => { change({ offset: String(offset + 50) }) }}>Tiếp</Button></div></div>
        </article>}
        {scope === 'all' && !user && <article className="data-panel flex flex-wrap items-center justify-between gap-3 p-4"><div><h2 className="font-semibold">Tài khoản hệ thống</h2><p className="mt-2 text-sm">{number(data.user_total ?? 0)} tài khoản · {number(data.pending_users ?? 0)} chờ kích hoạt · Không theo bộ lọc thời gian/chức năng</p></div>{me.permissions.includes('users.view') && <Link className="text-sm text-sky-600 hover:underline" to="/admin/users">Quản lý người dùng</Link>}</article>}
        {data.events.length > 0 && <article className="data-panel p-4"><div className="flex justify-between"><h2 className="font-semibold">Hoạt động gần đây</h2><Link className="text-xs text-sky-600 hover:underline" to="/audit-log">Mở Audit Log</Link></div><p className="mt-1 text-xs text-slate-500">Trong kỳ và phạm vi đã chọn; không lọc theo chức năng.</p><ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-700">{data.events.map((event) => <li key={event.id} className="flex flex-wrap justify-between gap-2 py-2 text-xs"><span className="inline-flex flex-wrap items-center gap-2"><Activity size={13} />{event.actor_name && <strong>{event.actor_name}</strong>}<span title={event.action}>{dashboardAction(event.action)}</span> <StatusBadge value={event.outcome} /></span><time dateTime={event.at} className="text-slate-500">{formatTime(event.at)}</time></li>)}</ul></article>}
        <p className="text-xs text-slate-500">Gửi thành công hoặc nhà cung cấp tiếp nhận không đồng nghĩa đã takedown. Form đã điền chưa xác nhận đã gửi. Check Link Status không lưu lịch sử nên không được tính.</p>
      </>}
    </>}
    {!canView && <p className="data-panel p-4 text-sm text-slate-500">Bạn chưa được cấp quyền xem thống kê Dashboard. Các công cụ được phép sử dụng vẫn hiển thị bên dưới.</p>}
    <div><h2 className="mb-3 font-semibold">Truy cập nhanh</h2><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{visibleTools.map((tool) => <Link key={tool.to} to={tool.to} className="data-panel group flex items-center justify-between gap-3 p-3 transition-colors hover:border-sky-400"><span className="flex items-center gap-3"><span className="workspace-icon"><tool.icon size={18} /></span><span className="text-sm font-medium">{tool.label}</span></span><ArrowUpRight size={15} className="shrink-0 text-slate-400 group-hover:text-sky-500" /></Link>)}</div>{!visibleTools.length && <p className="mt-3 text-sm text-slate-500">Chưa có chức năng được cấp quyền. Vui lòng liên hệ quản trị viên.</p>}</div>
  </section>
}
