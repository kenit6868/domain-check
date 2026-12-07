"""Offline built-UI checks. All API requests use dummy data; no real backend."""
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'docs/testing/dashboard-2026-12-07'


def run():
    OUTPUT.mkdir(exist_ok=True)
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / 'frontend/dist'))
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    Thread(target=server.serve_forever, daemon=True).start()
    origin = f'http://127.0.0.1:{server.server_port}'
    results = []
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True)
            for role, width, height in [('admin', 1440, 1000), ('admin', 390, 844), ('user', 390, 844)]:
                context = browser.new_context(viewport={'width': width, 'height': height}, reduced_motion='reduce')
                errors = []
                page = context.new_page()
                page.on('pageerror', lambda error: errors.append(str(error)))
                permissions = ['dashboard.view', 'quick_report.view', 'check_domain.view', 'domain_worker.view',
                    'cloudflare_worker.view', 'cloaking_review.view', 'provider_replies.view']
                if role == 'admin': permissions += ['dashboard.view_all', 'users.view', 'audit_logs.view', 'audit_logs.view_all']

                def route_request(route):
                    parsed = urlparse(route.request.url)
                    if not route.request.url.startswith(origin):
                        route.abort()
                        return
                    if not parsed.path.startswith('/api/'):
                        route.continue_()
                        return
                    if parsed.path == '/api/v1/me':
                        payload = {'id': 'fixture-owner', 'display_name': 'Operator Fixture', 'telegram_username': 'fixture',
                            'status': 'active', 'timezone': 'Asia/Bangkok', 'permissions': permissions, 'roles': [role]}
                    elif parsed.path == '/api/v1/health/workers':
                        payload = {'services': [{'name': name, 'state': 'ready', 'slots': 2} for name in ['quick_report', 'check_domain', 'domain_worker_precheck', 'domain_worker_send', 'cloudflare_runner']]}
                    elif parsed.path == '/api/v1/dashboard':
                        params = parse_qs(parsed.query)
                        selected = params.get('user_id', [''])[0]
                        users = [{'id': 'fixture-other', 'name': 'Người dùng mẫu', 'status': 'active', 'checked_urls': 300,
                            'sent_emails': 12, 'cloudflare_submitted': 4, 'active_jobs': 3, 'queued_jobs': 1,
                            'running_jobs': 1, 'paused_jobs': 1, 'failed_deliveries': 2, 'unknown_deliveries': 1}]
                        payload = {'scope': params.get('scope', ['own'])[0], 'days': 7, 'timezone': 'Asia/Bangkok',
                            'start': '2026-12-01', 'end': '2026-12-07', 'updated_at': '2026-12-07T06:00:00Z',
                            'features': ['domain_worker', 'quick_report', 'check_domain', 'cloudflare_worker', 'provider_replies'],
                            'metrics': {'checked_urls': 1000, 'check_runs': 1200, 'sent_emails': 25, 'cloudflare_submitted': 7,
                                'netcraft_submitted': 4, 'forms_created': 16, 'forms_filled': 12, 'failed_deliveries': 2, 'unknown_deliveries': 1},
                            'trend': [{'date': f'2026-12-{n:02}', 'checked_urls': n*40, 'check_runs': n*50, 'sent_emails': n,
                                'cloudflare_submitted': 1, 'netcraft_submitted': 0, 'forms_created': n, 'forms_filled': n} for n in range(1, 8)],
                            'pending': [{'feature': 'provider_replies', 'count': 2, 'href': '/provider-replies'}],
                            'workers': [{'id': 'fixture-job', 'owner_name': 'Người dùng mẫu', 'feature': 'domain_worker',
                                'state': 'running', 'total': 100, 'completed': 80, 'failed': 2, 'unknown': 1,
                                'stale': False, 'updated_at': '2026-12-07T06:00:00Z', 'href': None}],
                            'activity': {'active_jobs': 3, 'queued_jobs': 1, 'running_jobs': 1, 'paused_jobs': 1},
                            'users': users if role == 'admin' else [], 'users_filtered_total': 1, 'user_total': 30,
                            'pending_users': 2, 'users_offset': 0, 'last_mail_sync': None, 'events': [],
                            'selected_user': {'id': selected, 'name': 'Người dùng mẫu'} if selected else None}
                    else:
                        raise AssertionError(f'Unexpected API: {parsed.path}')
                    route.fulfill(status=200, content_type='application/json', body=json.dumps(payload))

                page.route('**/*', route_request)
                page.goto(origin)
                page.get_by_role('heading', name='Kết quả trong kỳ', exact=True).wait_for()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'Overflow {role} {width}'
                page.screenshot(path=str(OUTPUT / f'{role}-{width}.png'), full_page=True)
                chart = page.get_by_role('group', name='Biểu đồ URL duy nhất đã kiểm tra', exact=True)
                chart.scroll_into_view_if_needed()
                chart.get_by_role('button', name='2026-12-01: 40', exact=True).click()
                assert chart.get_by_role('button', name='2026-12-01: 40', exact=True).get_attribute('aria-pressed') == 'true'
                page.get_by_label('Chỉ số biểu đồ', exact=True).click()
                page.get_by_role('option', name='Email gửi thành công', exact=True).click()
                page.get_by_role('group', name='Biểu đồ Email gửi thành công', exact=True).wait_for()
                if role == 'admin':
                    page.get_by_role('button', name='Xem thống kê', exact=True).click()
                    page.get_by_role('heading', name='Thống kê: Người dùng mẫu', exact=True).wait_for()
                    assert page.get_by_role('button', name='Quay lại toàn hệ thống', exact=True).is_visible()
                    page.reload()
                    page.get_by_role('heading', name='Thống kê: Người dùng mẫu', exact=True).wait_for()
                    page.get_by_role('button', name='Quay lại toàn hệ thống', exact=True).click()
                    page.get_by_role('heading', name='Tổng quan toàn hệ thống', exact=True).wait_for()
                else:
                    assert page.get_by_role('heading', name='Hoạt động theo người dùng', exact=True).count() == 0
                assert not errors, errors
                results.append({'role': role, 'width': width, 'overflow': False, 'page_errors': errors, 'passed': True})
                context.close()
            browser.close()
        (OUTPUT / 'results.json').write_text(json.dumps(results, indent=2), encoding='utf-8')
        print(json.dumps(results))
    finally:
        server.shutdown()
        server.server_close()


if __name__ == '__main__':
    run()
