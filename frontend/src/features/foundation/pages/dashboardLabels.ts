export const metricLabels: Record<string, string> = {
  checked_urls: 'URL duy nhất đã kiểm tra', check_runs: 'Lượt kiểm tra thành công',
  sent_emails: 'Email gửi thành công', cloudflare_submitted: 'Cloudflare tiếp nhận',
  netcraft_submitted: 'Netcraft tiếp nhận', forms_created: 'Tác vụ form đã tạo', forms_filled: 'Form đã điền',
  failed_deliveries: 'Email gửi thất bại', unknown_deliveries: 'Email chưa rõ kết quả',
}
const actions: Record<string, string> = {
  'auth.login_success': 'Đăng nhập thành công', 'auth.login_failed': 'Đăng nhập thất bại',
  'auth.logout': 'Đăng xuất', 'auth.session_expired': 'Phiên hết hạn', 'auth.session_revoked': 'Thu hồi phiên',
  'security.access_denied': 'Truy cập bị từ chối', 'delivery.intent': 'Ghi nhận yêu cầu gửi email',
  'delivery.outcome': 'Ghi nhận kết quả gửi email', 'jobs.create': 'Tạo công việc',
  'domain_worker.request_start': 'Yêu cầu chạy Domain Worker', 'provider_replies.sync': 'Đồng bộ phản hồi NCC',
  'cloudflare_worker.checkpoint': 'Cập nhật xử lý Cloudflare',
}
const verbs: Record<string, string> = { create: 'Tạo', start: 'Bắt đầu', request_start: 'Yêu cầu bắt đầu',
  stop: 'Dừng', pause: 'Tạm dừng', resume: 'Tiếp tục', sync: 'Đồng bộ', update: 'Cập nhật',
  preview: 'Xem trước', submit: 'Yêu cầu gửi', checkpoint: 'Ghi nhận tiến độ', clear_cache: 'Xóa cache',
  request_send: 'Yêu cầu gửi', send: 'Yêu cầu gửi', cancel: 'Hủy', delete: 'Xóa' }
const features: Record<string, string> = { quick_report: 'Quick Report', check_domain: 'Check Domain',
  domain_worker: 'Domain Worker', cloudflare_worker: 'Cloudflare Worker', provider_replies: 'phản hồi NCC',
  users: 'người dùng', roles: 'role và quyền', mail_accounts: 'tài khoản mail', jobs: 'công việc', previews: 'bản xem trước' }
export function dashboardAction(action: string) {
  if (actions[action]) return actions[action]
  const [feature, verb] = action.split('.')
  return feature && verb && features[feature] && verbs[verb] ? `${verbs[verb]} ${features[feature]}` : 'Thao tác được ghi nhận'
}
