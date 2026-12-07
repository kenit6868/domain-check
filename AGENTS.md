# Domain Check Tool — hướng dẫn dự án

- 2026-12-07 — Dashboard separates period results/current backlog/service heartbeat, URL-backed filters and explicit return from selected user to all. SQL roster search/sort before paging; full activity totals independent of bounded details. Chart uses one unit, accessible value selection and daily table. Form FILLED is not submission/takedown; preserve owner/permission/day boundaries. See docs/technical-guide.md#dashboard-statistics.

- 2026-11-10 — Quick Report giữ danh sách cuộn và bố cục cũ; tải dữ liệu gần
  viewport, nội dung đối chiếu tự hiện, draft tối đa 2 request đồng thời.
  Netcraft gộp tối đa 50 ID/request chạy lần lượt theo client/
  owner; giữ cache từng check, khóa gửi và owner/day scope server. Cần BE + FE.

- 2026-11-10 — Hai GET trạng thái Netcraft dùng lại session request/auth để tránh
  giữ một pool slot rồi đợi slot thứ hai khi reload nhiều kết quả. get/find vẫn
  hỗ trợ standalone transaction; giữ owner/day/lock/UNKNOWN và intent gửi.
  Test PostgreSQL cô lập có burst 16 request/pool 1. Không cần migration/env/FE.

- 2026-11-10 — Extension 3.1.7 tự kết nối exact production tool-check.camellrp.com
  và localhost/127.0.0.1 cổng 5173; tự tạo device ID, giữ ID/custom origin cũ.
  Options chỉ thêm origin ngoài mặc định. Task giữ apiOrigin riêng, không nhận
  origin từ payload. FE 200/200, build/typecheck/lint đạt; một lượt trung gian
  timeout Audit Log, chạy lại đạt. Không sửa env/profile, restart hoặc deploy.

## Phạm vi

Bản được hỗ trợ chỉ gồm backend FastAPI/worker và frontend React. Người dùng đã xác nhận các tính năng cần thiết đều có trong web; ứng dụng Streamlit/desktop/CLI cũ và chức năng chỉ có ở đó đã được gỡ. Không giữ hoặc khôi phục một bản ứng dụng cũ song song.

## Bản đồ

- backend/src/domaincheck/{api,application,core,domain,infrastructure,workers}: web và worker.
- backend/src/domaincheck/engine/: 7 engine chia sẻ được backend sử dụng; import đầy đủ namespace, không bare import/root wrapper/compat.
- backend/tests/: toàn bộ unittest hiện tại, gồm characterization Browser Evidence/cloaking và fixture nội dung mail.
- backend/migrations/, backend/scripts/, backend/run_worker.bat, backend/compose.yaml: vận hành.
- frontend/src/, frontend/tests/, frontend/extensions/: React và Web Form Assistant; Vite tạo ZIP.
- docs/technical-guide.md và docs/testing/: vận hành và bằng chứng kiểm thử.
- config.ini/data/runtime/build/dist cũ local là dữ liệu giữ nguyên, không phải source hay cấu hình của web.

## Lệnh

Từ backend:
```powershell
.venv/Scripts/python.exe -m pip install -e ".[test]"
.venv/Scripts/python.exe -m alembic upgrade head
.venv/Scripts/python.exe -m unittest discover -s tests -v
.venv/Scripts/python.exe -m pip check
```

Từ frontend: npm ci; npm test -- --maxWorkers=2; npm run build; npm run lint.
Từ root: python -m compileall -q backend/src backend/tests.
Hạ tầng: docker compose -f backend/compose.yaml up -d.
Worker: backend/run_worker.bat --job-type all; runner Cloudflare: backend/scripts/run_cloudflare_worker.bat.

## Quy tắc

- config.ini là secret giữ nguyên tại chỗ: không đọc giá trị để hiển thị, sửa, commit, copy vào artifact hoặc upload. Web dùng backend/.env và cấu hình mail owned trong DB. Không xóa/chuyển data, reports, logs, artifact hay Chrome profile ngoài phạm vi explicit.
- Không gửi email/report, truy cập IMAP hoặc probe URL nghi vấn thật nếu chưa được yêu cầu; test bằng mock/dry-run/fixture.
- Chỉ mục đích phòng thủ; không thêm khai thác, thu thập credential hay né tránh.
- Mọi request có timeout; API tin cậy dùng TLS verification.
- Auth/RBAC/CSRF và owner/day/account scope giữ tại backend; FE guard bổ sung trải nghiệm, không thay kiểm tra server.
- Không đổi engine/policy version đang bind dữ liệu lịch sử khi chỉ di chuyển code.
- Engine không đọc config.ini hoặc tự tạo/migrate JSON/CSV runtime. Không tái thêm root import fallback.
- SMTP dùng exact preview/evidence/profile, intent/checkpoint và ledger; UNKNOWN/sent không resend mù. Sent copy không được retry SMTP.
- Cloaking phải HTTP đa profile trước, capture thụ động; case cần duyệt không gửi tự động. Normal Browser Evidence và cloaking evidence tách biệt.
- Extension nằm trong FE; bản sao chrome_extension/ ignored có thể giữ để profile đang cài không đổi ID. Đây là bản sinh của extension hiện tại, không source/app cũ.
- URLScan không được sử dụng. Draft tiếng Anh; không leak body/token/Cookie/password trong log/audit.
- Seed đăng ký catalog dưới lock, không reset/grant quyền cũ trừ explicit rollout. Đổi quyền giữ phiên hợp lệ, không hồi sinh phiên đã revoke/expire.
- Khi làm nghiệp vụ check/report/SMTP/IMAP/evidence/worker, đọc .agents/skills/phishing-takedown-tool/SKILL.md.
- Không khởi chạy/restart worker đang có job để kiểm thử.

## Hoàn thành

Chạy test trực tiếp và toàn bộ backend unittest cho thay đổi engine/worker/mail/parser; dùng PostgreSQL/Redis cô lập và wheel mới cho refactor kiến trúc. Chạy FE test/build/lint khi ảnh hưởng giao diện/build; compileall và pip check phù hợp. Báo rõ test fail/skip, không che baseline. Cập nhật README khi đổi cách dùng, CLAUDE khi đổi invariant, technical guide khi đổi vận hành và skill khi workflow thay đổi. Không đưa secret vào tài liệu.

## Trạng thái thay đổi gần đây

- 2026-10-23 — Link Status sửa module subprocess cố định, không dùng `__name__`
  khi tiến trình đang chạy dưới `__main__`. WHOIS fallback trong lượt check tổng
  nhận lại trạng thái đăng ký/hold. Test dùng hai tầng subprocess thật và fixture
  offline; giữ độc lập DNS/HTTP. Không cần migration/build FE, chưa restart API.

- 2026-10-23 — Link Status dùng PSL PRIVATE offline để giữ tên đăng ký như
  `ten.radio.am`/`ten.africa.com`. WHOIS private tra đúng tên tại route cố định,
  xác thực Domain Name; không dùng RDAP public hoặc trạng thái domain cha để
  kết luận cho tên con. Không có nguồn phù hợp thì UNKNOWN; DNS/HTTP vẫn dùng
  URL/host gốc. Không cần migration/build FE, nạp lại API khi triển khai.

- 2026-10-23 — Sửa contact registrar: WHOIS chỉ giữ email được ghi rõ là abuse,
  không lấy email admin/registrant. `.radio.am`/`.radio.fm` tra đúng tên đăng ký
  tại CentralNic, không tra domain cha hoặc gán một registrar cho cả suffix.
  Quick Report giữ registrar từ RDAP và hỏi RDAP trước bảng email tĩnh khi thiếu
  contact. Check mới dùng cache policy v2; không đổi lịch sử hoặc delivery.
  Không cần migration/build FE; nạp code BE/worker sau khi job hiện tại hoàn tất.

- 2026-10-22 — Domain Worker có nút xóa cache không có email trong ngày của owner.
  Chỉ invalidate provenance, giữ kết quả/lịch sử và khóa delivery sent/unknown.
  Dùng quyền clear_cache có sẵn, CSRF và batch lock; không reset khi còn batch
  active/paused/awaiting-send. Không cần migration hoặc đổi grant.

- 2026-10-21 — Domain Worker nhận URL có fragment như `/wap/#/register`,
  giữ route trong identity/precheck/review và browser navigation. Egress vẫn chặn
  userinfo/private host; giữ redaction URL evidence. Không cần migration hoặc
  build FE; worker đang chạy cần nạp lại code sau khi hoàn tất job.

- 2026-10-20 — Cloudflare Worker chống trùng kết quả đã gửi theo owner/ngày/cache epoch.
  Sang ngày mới hoặc xóa cache hôm nay cho phép check mới và xác nhận gửi lại;
  giữ nguyên lịch sử. UNKNOWN/SUBMITTING vẫn khóa xuyên ngày/reset để đối soát.
  Migration 0007 thêm cache epoch; không chạy migration hoặc restart worker thật.

- 2026-10-18 — Gỡ ứng dụng cũ theo phạm vi web hiện có; 7 module đang dùng vào domaincheck.engine; bỏ root wrappers/compat/Streamlit/CLI desktop/PyInstaller/test legacy. Giữ 50 characterization browser/cloaking và fixture nội dung mail. Extension 3.1.0 bỏ bridge local/auto-submit, giữ task web fill_only. Backend PostgreSQL/Redis sạch + fresh wheel 374/374, frontend 154/154; build/typecheck/lint/compileall/pip check đạt. Hai cây source build độc lập, wheel khớp SHA; không đổi DB production, secret/runtime hoặc profile. Báo cáo docs/testing/web-only-cutover-2026-10-18.md.

## Recent change ? 2026-10-18

Added backend/run_all_workers.bat: one launch starts all-job worker and Cloudflare runner in minimized consoles; dry-run starts no processes. API/FE remain separate; do not launch twice or interrupt active jobs. Validated dry-run and compileall; no real jobs started.

## Recent change ? unified backend startup, 2026-10-18

Standard BE command: python -m domaincheck from backend, or backend/run_backend.bat. Supervisor owns API/all-job worker/Cloudflare runner; API-only reload, local singleton guard, fail-fast child exits and signal-based shutdown without forced kill. Raw uvicorn is API-only for separate deployments. Do not run standalone workers alongside supervisor or restart active deliveries. Tests use mocked child processes and dry-run; no real queued jobs started.

Validation: launcher 6/6, full backend 380 tests OK with 173 skipped; fresh-wheel packaging 3/3 and standalone launcher dry-run passed. compileall/pip check passed. Details: docs/testing/backend-supervisor-2026-10-18.md.

## Recent change — team worker capacity, 2026-10-18

Source startup remains python -m domaincheck, now with per-type worker processes. Bounded slots default 2/2/2/2/1 (Quick Report/Check Domain/precheck/send/evidence); evidence requires capture enabled. `all` includes evidence with independent loops. Each turn handles 1 URL and requeues pending work; fairness uses the owner's last-service history across batches. Cloudflare runner bounds concurrent per-URL steps to 2 and releases capacity while paused/delayed. Claims use a short advisory transaction lock and migration 0006 queue indexes; drain preserves current-item checkpoints. DB pools are bounded at 5+2 per process.

Production: backend/compose.production.yaml + compose.yaml, backend/Dockerfile, frontend/Dockerfile/deploy/Caddyfile, and backend/scripts/deploy_team.py (deploy.bat). Separate services restart independently; DB/cache/private artifact volume and original project names are preserved. No live deploy/data copy is authorized by a source change alone. health/ready checks DB/cache; authenticated health/workers returns permission-filtered group/state/count via Redis TTL, with a FE warning. Deployment and limits: docs/team-deployment.md. Worker slots are not a global throttle for direct review/mail/capture actions; no live-provider throughput claim.

Runtime httpx is now a required package dependency (OIDC uses it), not just a test extra. Linux planning baseline for up to 30 people is 8 vCPU/32 GB RAM/500 GB SSD, subject to real latency/evidence-retention measurements; see the team guide. No hardware-capacity guarantee is derived from mock probes.

Final validation: clean PostgreSQL/Redis + fresh wheel backend 402/402 (zero skipped), FE 160/160, build/typecheck/lint/compileall/pip check passed. Linux container startup, worker restart isolation, Redis outage/readiness recovery and desktop/mobile fixture passed; no live sends or deployment. Report: docs/testing/team-capacity-2026-10-18.md.

- 2026-10-18 — Chuyển hướng dẫn deploy team và báo cáo kiểm thử tải sang tiếng Việt;
  giữ nguyên lệnh, tên cấu hình, số liệu và giới hạn kiểm thử. Chỉ đổi tài liệu,
  không thay đổi code hoặc cấu hình runtime.

- 2026-10-18 — Bổ sung quy trình cài mới, seed và bootstrap admin vào hướng dẫn
  deploy: catalog 54, admin 54/user 47; đăng nhập pending trước rồi CLI cấp admin.
  Chỉ làm rõ hành vi hiện có, không đổi grant hoặc seed dữ liệu thật.

- 2026-10-18 — Thêm docs/dev-guide.md cho Windows/Linux: cấu hình và tạo khóa
  lần đầu, migration, bootstrap admin, lệnh chạy hằng ngày và cập nhật. Bổ sung
  lệnh kiểm tra/log/dừng/mở lại/restart worker và cập nhật production vào
  docs/team-deployment.md; README liên kết runbook. Chỉ đổi tài liệu, không chạy
  dịch vụ, migration hoặc sửa secret/runtime.

- 2026-11-06 ? Extension 3.1.4 th?m Dynadot Phishing fill-only, n?i registrar routing v? task API/FE. Official Website v? VPN/Proxy/user-agent ?i?n N/A; domain l? hostname, Full Domain Path gi? URL ??y ??. Ch? t? ch?n native Phishing option duy nh?t; dropdown t?y bi?n ch? ch?n th? c?ng v? ch?a c? markup x?c minh. Kh?ng ch?m CAPTCHA/upload/Submit ho?c profile Chrome; kh?ng migration/restart worker.
- 2026-11-07 — Registrar contact `.africa.com` dùng HTTPS Gateway SRS; `.hk.com` tra tự động qua `whois.udr.hk.com` cổng 43, web CAPTCHA chỉ fallback thủ công. Xác thực đúng Domain Name, không lấy contact domain cha. Marcaria có email fallback chính thức theo registrar thực tế khi WHOIS abuse trống. Hai domain ví dụ đã tra đúng contact. Quick Report mới dùng policy v3; giữ lịch sử/delivery. Không migration hoặc restart dịch vụ.

- 2026-11-10 — Extension 3.1.5 thêm Verisign DNS Abuse fill-only, hỗ trợ redirect /ReportAbuse/ và Lightning shadow DOM. Chọn DNS Abuse/Phishing/TLD, Today cho hai ngày; registrar từ check, email/draft từ hồ sơ. Giữ giá trị người dùng; Next/CAPTCHA/upload/Submit thủ công. Task thêm registrar/target_domain với mặc định tương thích; không migration hoặc restart worker.

- 2026-11-10 — Extension 3.1.6 sửa Verisign: chờ field phishingDetails sau Phishing để điền brand_name; trả registrar/target_domain từ background cho content script. Datepicker tìm qua parentElement và shadow host để hỗ trợ Lightning synthetic light DOM trong isolated world. Đã tái hiện lỗi và xác minh bốn field trên form thật bằng dữ liệu mẫu, không Next/Submit. Không đổi backend/restart dịch vụ.

- 2026-11-10 — Quick Report đồng bộ nhãn tải extension bằng import manifest (Vite HMR). Cảnh báo bản cũ, kiểm tra version tối thiểu theo provider và giữ link mở thủ công cho form chưa tương thích; Verisign cần 3.1.6. Bấm Kiểm tra lại sau cập nhật để bật form. Không đổi API/worker/quyền hoặc tự reload extension.

- 2026-11-10 — Thống nhất cấu hình FE local/VPS trong frontend/.env, gồm VITE_FORM_ASSISTANT_EXTENSION_ID. Deploy helper đọc cả backend/.env và frontend/.env; kiểm tra file trước gọi Docker. ID truyền qua build arg, không đóng gói env. Cập nhật runbook; không sửa env thật hoặc deploy/restart dịch vụ.

- 2026-11-10 — Deploy thêm --aapanel và compose.aapanel.yaml: Nginx giữ HTTPS, web bind 127.0.0.1:8088 HTTP, bỏ host port DB/Redis để tránh dịch vụ aaPanel có sẵn. Dùng override cho mọi lệnh deploy/vận hành; runbook docs/aapanel-deployment.md. 8/8 test deploy và dry-run đạt; không chạy stack thật hoặc sửa env/runtime.


Extension 3.1.8 pins a committed manifest public key and shared unpacked ID aaodigjnbngpggpgkphmeaakpfhehcpb. Never regenerate/change this key on updates. No private key is stored. FE falls back to bundledExtensionId when env is empty; an existing env override must be changed once by the operator before building for the shared package. Users migrating from path-based IDs may need to remove/reload the old extension and create fresh tasks. Do not modify actual env files or Chrome profiles automatically. The key/ID is public identity, not authorization. Chrome Web Store migration requires a separate key/ID transition plan.
