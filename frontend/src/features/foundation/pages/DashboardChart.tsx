import { useState } from 'react'
import { AppSelect, AppSelectItem } from '../../../components/shared/AppSelect'
import type { Dashboard } from '../api/dashboardApi'

import { metricLabels } from './dashboardLabels'

const keys = ['checked_urls', 'check_runs', 'sent_emails', 'cloudflare_submitted', 'netcraft_submitted', 'forms_created', 'forms_filled'] as const
export function DashboardChart({ data }: { data: Dashboard }) {
  const available = keys.filter((key) => key in data.metrics)
  const [choice, setChoice] = useState<string>('checked_urls')
  const selected = available.find((key) => key === choice) ?? available[0]
  const [selectedDate, setSelectedDate] = useState('')
  if (!selected) return null
  const maximum = Math.max(1, ...data.trend.map((point) => point[selected] ?? 0))
  const ceiling = Math.max(1, Math.ceil(maximum / 4) * 4)
  const point = data.trend.find((item) => item.date === selectedDate) ?? data.trend.at(-1)
  return <article className="data-panel p-4">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-semibold">Xu hướng hoạt động</h2><p className="mt-1 text-xs text-slate-500">Mỗi biểu đồ dùng một đơn vị. Chạm hoặc chọn cột để xem giá trị.</p></div>
      <label className="field">Chỉ số biểu đồ<AppSelect aria-label="Chỉ số biểu đồ" value={selected} onValueChange={setChoice}>{available.map((key) => <AppSelectItem key={key} value={key}>{metricLabels[key]}</AppSelectItem>)}</AppSelect></label></div>
    <p className="mt-3 text-xs text-slate-500">{selected === 'checked_urls' ? 'URL duy nhất mỗi ngày; tổng các ngày có thể khác số URL duy nhất trong kỳ.' : selected === 'check_runs' ? 'Mỗi bản ghi kiểm tra thành công là một lượt, có thể lặp URL.' : selected === 'sent_emails' ? 'Mỗi delivery thành công tính một lần, không cộng retry.' : selected.startsWith('forms_') ? 'Theo ngày nghiệp vụ của tác vụ; điền form không xác nhận đã gửi.' : 'Chỉ tính SUBMITTED theo ngày nghiệp vụ; không đồng nghĩa đã takedown.'}</p>
    {maximum === 1 && data.trend.every((item) => !item[selected]) ? <p className="my-8 text-center text-sm text-slate-500">Chưa có dữ liệu cho chỉ số này trong kỳ.</p> : <>
      <div className="mt-4 flex gap-2"><div aria-hidden="true" className="flex h-48 shrink-0 flex-col justify-between text-right text-[10px] text-slate-500">{[ceiling, Math.round(ceiling / 2), 0].map((value, index) => <span key={index}>{value.toLocaleString('vi-VN')}</span>)}</div>
        <div className="flex h-48 min-w-0 flex-1 items-end gap-1 border-b border-l border-slate-300 px-1 dark:border-slate-600" role="group" aria-label={`Biểu đồ ${metricLabels[selected] ?? ''}`}>
          {data.trend.map((item) => <button type="button" key={item.date} aria-label={`${item.date}: ${String(item[selected] ?? 0)}`} aria-pressed={point?.date === item.date} onClick={() => { setSelectedDate(item.date) }} onFocus={() => { setSelectedDate(item.date) }} title={`${item.date}: ${String(item[selected] ?? 0)}`} className="flex h-full min-w-0 flex-1 items-end justify-center rounded-t focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"><span className={`w-full max-w-10 rounded-t ${point?.date === item.date ? 'bg-sky-700' : 'bg-sky-500'}`} style={{ height: `${String(item[selected] ? Math.max(2, (item[selected] ?? 0) / ceiling * 100) : 0)}%` }} /></button>)}
        </div></div><div className="ml-8 mt-2 flex justify-between text-[10px] text-slate-500"><span>{data.start}</span>{data.days > 1 && <span>{data.end}</span>}</div>
      {point && <p role="status" className="mt-3 text-sm">{point.date} · {metricLabels[selected]}: <strong>{(point[selected] ?? 0).toLocaleString('vi-VN')}</strong></p>}
    </>}
    {data.days === 1 && <p className="mt-2 text-xs text-slate-500">Tổng hôm nay theo ngày nghiệp vụ; chưa có chuỗi dữ liệu giờ thống nhất.</p>}
    <details className="mt-3 text-xs"><summary className="cursor-pointer text-sky-600">Xem số liệu theo ngày</summary><div className="mt-2 overflow-x-auto"><table className="data-table w-full"><thead><tr><th>Ngày</th>{available.map((key) => <th key={key}>{metricLabels[key]}</th>)}</tr></thead><tbody>{data.trend.map((item) => <tr key={item.date}><td>{item.date}</td>{available.map((key) => <td key={key}>{(item[key] ?? 0).toLocaleString('vi-VN')}</td>)}</tr>)}</tbody></table></div></details>
  </article>
}
