import { Theme } from '@radix-ui/themes'
import { chooseSelect } from './selectHelper'
import { QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { AppRouter } from '../src/app/router/AppRouter'
import { createQueryClient } from '../src/lib/query/client'
import { queryKeys } from '../src/lib/query/keys'
import { installApiMock } from './httpMock'

const me = { id: 'owner', display_name: 'Dashboard Reader', telegram_username: 'reader', status: 'active', timezone: 'Asia/Bangkok', roles: ['Reviewer'], permissions: ['dashboard.view', 'domain_worker.view'] }
const fixture = { scope: 'own', days: 7, timezone: me.timezone, start: '2026-10-12', end: '2026-10-18', updated_at: '2026-10-18T06:00:00Z',
  features: ['domain_worker'], metrics: { checked_urls: 12, sent_emails: 4, failed_deliveries: 1, unknown_deliveries: 0 },
  trend: [{ date: '2026-10-18', checked_urls: 12, sent_emails: 4 }], pending: [], workers: [], users: [], user_total: null, pending_users: null, users_offset: 0, last_mail_sync: null, events: [] }

function NavigationProbe() {
  const location = useLocation()
  const navigate = useNavigate()
  return <><output aria-label="Current URL">{location.search}</output><button onClick={() => { void navigate(-1) }}>Browser Back</button></>
}
function mount(permissions = me.permissions, entry = '/') {
  const client = createQueryClient()
  client.setQueryData(queryKeys.me, { ...me, permissions })
  render(<QueryClientProvider client={client}><Theme><MemoryRouter initialEntries={[entry]}><NavigationProbe /><AppRouter /></MemoryRouter></Theme></QueryClientProvider>)
  return client
}
afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('shows only authorized personal statistics and tools', async () => {
  const calls: string[] = []
  const restore = installApiMock((config) => { if (config.url === '/health/workers') return { services: [] }; calls.push(config.url ?? ''); return fixture })
  const client = mount()
  try {
    expect(await screen.findByText('Xu hướng hoạt động')).toBeVisible()
    expect(screen.queryByLabelText('Phạm vi')).not.toBeInTheDocument()
    expect(screen.queryByText('Cloudflare tiếp nhận')).not.toBeInTheDocument()
    expect(screen.queryByText('Cần xử lý hôm nay')).not.toBeInTheDocument()
    expect(calls[0]).toContain('scope=own')
    expect(within(screen.getByRole('main')).queryByRole('link', { name: 'Cloudflare Worker' })).not.toBeInTheDocument()
    await chooseSelect(screen.getByLabelText('Khoảng thời gian'), '30')
    await waitFor(() => { expect(calls.some((url) => url.includes('days=30'))).toBe(true) })
  } finally { cleanup(); client.clear(); restore() }
})

it('defaults authorized admins to system scope and supports user filters', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const calls: string[] = []
  const restore = installApiMock((config) => { if (config.url === '/health/workers') return { services: [] }; calls.push(config.url ?? ''); return { ...fixture, scope: 'all', user_total: 2, pending_users: 1, users: [{ id: 'other', name: 'Other Operator', status: 'active', checked_urls: 7, sent_emails: 2, attention: 0 }], workers: [{ id: 'job', owner_name: 'Other Operator', feature: 'domain_worker', state: 'running', total: 10, completed: 3, stale: false, href: null }], events: [{ id: 'event', action: 'domain_worker.request_start', outcome: 'accepted', at: fixture.updated_at }] } })
  const client = mount(['dashboard.view', 'dashboard.view_all'])
  try {
    expect(await screen.findByText('Other Operator', { selector: 'td' })).toBeVisible()
    expect(screen.getByText('Đang hoạt động', { selector: 'td .status' })).toHaveClass('status-badge', 'status-active')
    expect(screen.getByText('Đang chạy')).toHaveClass('status-badge', 'status-info')
    expect(screen.getByText('Đã nhận yêu cầu')).toHaveClass('status-badge', 'status-info')
    expect(screen.getByLabelText('Phạm vi')).toHaveTextContent('Toàn hệ thống')
    expect(calls[0]).toContain('scope=all')
    await userEvent.click(screen.getByRole('button', { name: 'Xem thống kê' }))
    await waitFor(() => { expect(calls.some((url) => url.includes('user_id=other'))).toBe(true) })
    await chooseSelect(screen.getByLabelText('Phạm vi'), 'own')
    await waitFor(() => { expect(calls.at(-1)).toContain('scope=own'); expect(calls.at(-1)).not.toContain('user_id') })
  } finally { cleanup(); client.clear(); restore() }
})

it('restores URL filters and returns to all users while preserving range and workflow', async () => {
  const calls: string[] = []
  const restore = installApiMock((config) => {
    if (config.url === '/health/workers') return { services: [] }
    calls.push(config.url ?? '')
    return { ...fixture, selected_user: config.url?.includes('user_id=other') ? { id: 'other', name: 'Other Operator' } : null }
  })
  const client = mount(['dashboard.view', 'dashboard.view_all'], '/?scope=all&days=30&feature=domain_worker&user_id=other')
  try {
    expect(await screen.findByRole('heading', { name: 'Thống kê: Other Operator' })).toBeVisible()
    expect(screen.queryByText('Tài khoản hệ thống')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Quay lại toàn hệ thống' }))
    await screen.findByRole('heading', { name: 'Tổng quan toàn hệ thống' })
    await waitFor(() => { expect(calls.at(-1)).toContain('days=30'); expect(calls.at(-1)).toContain('feature=domain_worker'); expect(calls.at(-1)).not.toContain('user_id') })
    await userEvent.click(screen.getByRole('button', { name: 'Browser Back' }))
    expect(await screen.findByRole('heading', { name: 'Thống kê: Other Operator' })).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Đặt lại bộ lọc' }))
    expect(screen.getByLabelText('Current URL')).toHaveTextContent('')
    expect(screen.getByLabelText('Khoảng thời gian')).toHaveTextContent('7 ngày')
  } finally { cleanup(); client.clear(); restore() }
})

it('shows one chart unit at a time and exact values on touch or keyboard selection', async () => {
  const restore = installApiMock((config) => config.url === '/health/workers' ? { services: [] } : { ...fixture,
    metrics: { checked_urls: 1000, sent_emails: 2, cloudflare_submitted: 0 },
    trend: [{ date: '2026-10-17', checked_urls: 900, sent_emails: 1, cloudflare_submitted: 0 }, { date: '2026-10-18', checked_urls: 100, sent_emails: 1, cloudflare_submitted: 0 }] })
  const client = mount()
  try {
    const chart = await screen.findByRole('group', { name: 'Biểu đồ URL duy nhất đã kiểm tra' })
    await userEvent.click(within(chart).getByRole('button', { name: '2026-10-17: 900' }))
    expect(screen.getByText('2026-10-17 · URL duy nhất đã kiểm tra:')).toBeVisible()
    await chooseSelect(screen.getByLabelText('Chỉ số biểu đồ'), 'sent_emails')
    expect(screen.getByRole('group', { name: 'Biểu đồ Email gửi thành công' })).toBeVisible()
    expect(screen.queryByRole('group', { name: 'Biểu đồ URL duy nhất đã kiểm tra' })).not.toBeInTheDocument()
    await chooseSelect(screen.getByLabelText('Chỉ số biểu đồ'), 'cloudflare_submitted')
    expect(screen.getByText('Chưa có dữ liệu cho chỉ số này trong kỳ.')).toBeVisible()
  } finally { cleanup(); client.clear(); restore() }
})

it('searches and sorts the complete roster on server and paginates using the exact total', async () => {
  const calls: string[] = []
  const restore = installApiMock((config) => {
    if (config.url === '/health/workers') return { services: [] }
    calls.push(config.url ?? '')
    return { ...fixture, users_filtered_total: 51, users: Array.from({ length: config.url?.includes('offset=50') ? 1 : 50 }, (_, i) => ({ id: `user-${String(i)}`, name: `Operator ${String(i)}`, status: 'active' })) }
  })
  const client = mount(['dashboard.view', 'dashboard.view_all'])
  try {
    await screen.findByText('Operator 0')
    await userEvent.click(screen.getByRole('button', { name: 'Tiếp' }))
    await waitFor(() => { expect(calls.at(-1)).toContain('offset=50') })
    await waitFor(() => { expect(screen.getByRole('button', { name: 'Tiếp' })).toBeDisabled() })
    await userEvent.type(screen.getByLabelText('Tìm người dùng'), 'Operator')
    await userEvent.click(screen.getByRole('button', { name: 'Tìm kiếm' }))
    await waitFor(() => { expect(calls.at(-1)).toContain('search=Operator'); expect(calls.at(-1)).toContain('offset=0') })
    await chooseSelect(screen.getByLabelText('Sắp xếp'), 'attention')
    await waitFor(() => { expect(calls.at(-1)).toContain('sort=attention') })
  } finally { cleanup(); client.clear(); restore() }
})

it('does not let a user restore system scope or another owner using the URL', async () => {
  const calls: string[] = []
  const restore = installApiMock((config) => { if (config.url === '/health/workers') return { services: [] }; calls.push(config.url ?? ''); return fixture })
  const client = mount(me.permissions, '/?scope=all&user_id=other&feature=cloudflare_worker&days=999')
  try {
    await screen.findByRole('heading', { name: 'Thống kê của tôi' })
    await waitFor(() => { expect(calls[0]).toContain('scope=own'); expect(calls[0]).toContain('days=7') })
    expect(calls[0]).not.toMatch(/user_id|feature=/)
    expect(screen.queryByRole('button', { name: 'Quay lại toàn hệ thống' })).not.toBeInTheDocument()
  } finally { cleanup(); client.clear(); restore() }
})

it('keeps period results separate from backlog and shows service health without a fixed healthy badge', async () => {
  const restore = installApiMock((config) => config.url === '/health/workers' ? { services: [{ name: 'quick_report', state: 'offline', slots: 0 }] } : { ...fixture,
    workers: [{ id: 'job', owner_name: 'Reader', feature: 'domain_worker', state: 'running', total: 10, completed: 8, failed: 2, unknown: 1, stale: false, href: '/domain-worker' }],
    activity: { active_jobs: 1, queued_jobs: 0, running_jobs: 1, paused_jobs: 0 } })
  const client = mount()
  try {
    await screen.findByRole('heading', { name: 'Kết quả trong kỳ' })
    expect(screen.getByRole('heading', { name: 'Cần xử lý hiện tại' })).toBeVisible()
    expect(screen.getByText(/Không có heartbeat · 0 slot/)).toBeVisible()
    expect(screen.getByText('Đã xử lý 8/10 · Lỗi: 2 · Chưa rõ: 1')).toBeVisible()
    expect(screen.queryByText('Đang hoạt động', { selector: '.page-heading .status' })).not.toBeInTheDocument()
  } finally { cleanup(); client.clear(); restore() }
})

it('removes cached system statistics immediately after dashboard access is removed', async () => {
  const calls: string[] = []
  const restore = installApiMock((config) => { if (config.url === '/health/workers') return { services: [] }; calls.push(config.url ?? ''); return { ...fixture, scope: 'all', user_total: 54321 } })
  const client = mount(['dashboard.view', 'dashboard.view_all', 'domain_worker.view'])
  try {
    await screen.findByText('Tài khoản hệ thống')
    const before = calls.length
    act(() => { client.setQueryData(queryKeys.me, { ...me, permissions: ['domain_worker.view'] }) })
    expect(await screen.findByText(/Bạn chưa được cấp quyền xem thống kê Dashboard/)).toBeVisible()
    expect(screen.queryByText('Tài khoản hệ thống')).not.toBeInTheDocument()
    expect(screen.queryByText('Xu hướng hoạt động')).not.toBeInTheDocument()
    expect(calls).toHaveLength(before)
  } finally { cleanup(); client.clear(); restore() }
})

it('keeps useful tool shortcuts without fetching unauthorized statistics', async () => {
  const calls: string[] = []
  const restore = installApiMock((config) => { if (config.url === '/health/workers') return { services: [] }; calls.push(config.url ?? ''); throw new Error('Unexpected protected request') })
  const client = mount(['mail_accounts.view_own'])
  try {
    expect(await screen.findByRole('heading', { name: 'Truy cập nhanh' })).toBeVisible()
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Cấu hình mail' })).toBeVisible()
    expect(calls).toEqual([])
  } finally { cleanup(); client.clear(); restore() }
})

it('switches immediately to own scope when view_all is revoked without displaying cached other users', async () => {
  const restore = installApiMock((config) => config.url === '/health/workers' ? { services: [] } : { ...fixture,
    users: config.url?.includes('scope=all') ? [{ id: 'other', name: 'Private Other', status: 'active' }] : [] })
  const client = mount(['dashboard.view', 'dashboard.view_all', 'domain_worker.view'])
  try {
    await screen.findByText('Private Other')
    await act(async () => {
      client.setQueryData(queryKeys.me, { ...me, permissions: me.permissions })
      await Promise.resolve()
    })
    expect(await screen.findByRole('heading', { name: 'Thống kê của tôi' })).toBeVisible()
    expect(screen.queryByText('Private Other')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Phạm vi')).not.toBeInTheDocument()
  } finally { cleanup(); client.clear(); restore() }
})

it('retains the last successful summary and identifies stale data after a background failure', async () => {
  let fail = false
  const restore = installApiMock((config) => {
    if (config.url === '/health/workers') return { services: [] }
    if (fail) throw new Error('Fixture unavailable')
    return fixture
  })
  const client = mount()
  client.setDefaultOptions({ queries: { retry: false } })
  try {
    await screen.findByRole('heading', { name: 'Kết quả trong kỳ' })
    fail = true
    await act(async () => { await client.invalidateQueries({ queryKey: ['dashboard'] }) })
    expect(await screen.findByText(/Chưa cập nhật được — dữ liệu lúc/)).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Kết quả trong kỳ' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Làm mới' })).toBeEnabled()
  } finally { cleanup(); client.clear(); restore() }
})
