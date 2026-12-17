---
id: lab-farmgate-frontend
title: "FarmGate web app: chạy với Odoo local và sửa giao diện đúng DESIGN.md"
level: practice
kind: lab
minutes: 30
roles: [frontend]
prereq: [svc-farmgate]
summary: Chạy FarmGate v2 (React, dưới /v2) qua Vite trỏ tới Odoo của worktree, đăng nhập bằng persona seed, bật tắt cờ PostHog page-<page> và app-v2 ở máy, viết một test bun:test, chạy typecheck:local và bun run check, rồi review một diff theo DESIGN.md và luật "UI không giữ luật nghiệp vụ".
owner_team: farmgate
verified: 2026-12-02
goals:
  - Chạy frontend FarmGate trỏ tới Odoo local, đăng nhập bằng persona seed và nói được vì sao cookie phiên dùng chung được
  - Giải thích SDK sinh từ farmgate-v1.yaml đến từ đâu, khi nào được sinh lại, và vì sao component không gọi fetch
  - Dùng VITE_FEATURE_FLAGS_OVERRIDE để thấy một trang bị ẩn bởi cờ page-<page> và cả app bị chặn bởi app-v2
  - Viết và chạy một test cho isPageEnabled, rồi qua typecheck:local, lint và bun run check
  - Chỉ ra ít nhất năm lỗi DESIGN.md và một chỗ UI tự tính luật nghiệp vụ trong một diff
sources:
  - services/farmgate/frontend/README.md
  - services/farmgate/DESIGN.md
  - services/farmgate/PRODUCT.md
  - services/farmgate/frontend/vite.config.ts
  - services/farmgate/frontend/src/lib/feature-flags/flags.ts
  - services/farmgate/Makefile
---

## Khởi động

```reveal
title: FarmGate v2 gọi backend nào, quyền dựa vào đâu?
Chính Odoo qua `/api/v1`, theo phiên `request.session.uid`; không token nào trong trình duyệt (`services/farmgate/frontend/README.md:459-474`).
```

```reveal
title: Giao diện có tự kiểm "đơn đủ điều kiện duyệt"?
Không: luật thuộc Odoo, giao diện hỏi API rồi hiện (`services/farmgate/PRODUCT.md:39`).
```

## Hiểu

FarmGate v2 là app React dưới `/v2`, cùng host với Odoo.

```seq
title: Một trang FarmGate v2 trên máy bạn
actors: br=Trình duyệt | vite=Vite :4173 | app=React app | odoo=Odoo của worktree
br -> vite: mở /web/login?redirect=/v2/parties @ services/farmgate/frontend/README.md:309-312 :: Odoo đặt cookie HttpOnly trên localhost:4173.
vite -> odoo: proxy /web, /api, /websocket @ services/farmgate/frontend/vite.config.ts:14-23 :: Đích là VITE_ODOO_ORIGIN, không thì cổng trong .env, mặc định 8077.
br -> vite: GET /v2/parties
vite --> br: bundle React, basename /v2 @ services/farmgate/frontend/vite.config.ts:33-35
app -> app: đọc cờ: checking, open hay blocked @ services/farmgate/frontend/src/app/app-shell-route.tsx:17
app -> vite: SDK gọi /api/v1/... kèm cookie @ services/farmgate/frontend/openapi-ts.config.ts:1-7 :: SDK sinh từ farmgate-v1.yaml trước mỗi lần dev, build, test.
vite -> odoo: /api/v1/... @ services/farmgate/frontend/openapi/farmgate-v1.yaml:6-11
note odoo: Quyền, phạm vi công ty, luật nghiệp vụ ở đây
odoo --> app: DTO đã lọc theo quyền
```

| Khái niệm | Nghĩa | Nguồn |
|---|---|---|
| SDK sinh | Ra `src/lib/api/generated`, Git bỏ qua | `services/farmgate/frontend/README.md:337-339` |
| | Component không gọi `fetch` | `services/farmgate/frontend/README.md:355-356` |
| Cờ `page-<page>` | Mất khỏi sidebar, "Page not available" | `services/farmgate/frontend/src/lib/feature-flags/flags.ts:3-20` |
| Cờ `app-v2` | Chặn cả app, API vẫn trả lời | `services/farmgate/frontend/README.md:388-391` |
| Ở máy | `bun run dev` bật mọi cờ trừ khi đặt `VITE_FEATURE_FLAGS_OVERRIDE` | `services/farmgate/frontend/src/lib/feature-flags/mode.ts:1-16` |

```states
title: Truy cập cả app theo cờ app-v2
flow: checking > open
labels: checking=Đang đọc cờ | open=Mở app | blocked=Trang đang xây dựng
notes: checking=Quá 3 giây thì coi như tắt. | open=Sidebar, tìm kiếm, route đều có. | blocked=Chỉ có link mở Odoo; API không bị chặn.
side: checking > blocked = app-v2 tắt hoặc không tải được
```

> [!rule] Cờ là công cụ phát hành, không phải kiểm soát truy cập.

### Luật DESIGN.md hay bị vi phạm nhất

| Luật | Nguồn |
|---|---|
| Xanh `#07689F` tối đa 10% màn hình | `services/farmgate/DESIGN.md:135-140` |
| Màu trạng thái luôn kèm chữ, icon | `services/farmgate/DESIGN.md:161` |
| Không bóng đổ rộng, không thẻ lồng thẻ | `services/farmgate/DESIGN.md:218` |
| Bấm cả dòng, không nút Open riêng | `services/farmgate/DESIGN.md:303-314` |
| Không ký tự `· … — & ≤ →`, không class thô, lỗi lưu vào toast | `services/farmgate/DESIGN.md:398` |
| Không lưới thẻ số liệu, gradient, màu tím | `services/farmgate/DESIGN.md:425-431` |

## Làm

```lab
title: FarmGate v2 trên Odoo local, cờ, test và cổng kiểm tra
env: macOS, Docker, bun 1.4.5, Node 22.22 trở lên; worktree FarmGate đã build và nạp seed-foundation theo [Chạy FarmGate local](#l-lab-odoo-farmgate)
1. Ở services/farmgate của worktree, bật stack và xem cổng Odoo
$ make run
$ make info
= Odoo ở http://localhost:<cổng>, cổng trong 8148–8167 nếu là worktree; Vite tự đọc cổng từ .env
? Image chưa có: make build trước (cần artifact mentor cấp).
2. Cài phụ thuộc frontend
$ cd frontend
$ bun install --frozen-lockfile
= Cài xong, bun.lock không đổi
3. Chạy dev server; predev sinh SDK trước
$ bun run dev
= Vite phục vụ ở cổng 4173; có thư mục src/lib/api/generated
? Cổng 4173 bận: strictPort làm Vite dừng (`services/farmgate/frontend/vite.config.ts:28-30`); tắt tiến trình giữ cổng.
4. Mở http://localhost:4173/web/login?redirect=/v2/parties rồi đăng nhập farmgate-it-admin@example.test với mật khẩu đã đặt qua FARMGATE_E2E_PASSWORD khi seed
= Trang Organizations & people hiện đối tác của seed; sidebar có Your work, Purchase orders, Products
? Về lại trang đăng nhập liên tục: Odoo chưa chạy hoặc Vite trỏ sai cổng; kiểm make info và VITE_ODOO_ORIGIN.
5. Ctrl+C, chạy lại chỉ bật app-v2 và page-products
$ VITE_FEATURE_FLAGS_OVERRIDE=app-v2,page-products bun run dev
= Sidebar còn Products, mất Your work và Purchase orders; http://localhost:4173/v2/purchases thấy "Page not available"
6. Chạy lại không có app-v2
$ VITE_FEATURE_FLAGS_OVERRIDE=page-products,page-purchase-orders bun run dev
= Trang "FarmGate v2 is under construction" có link mở Odoo, không sidebar, không route nào mở được
7. Tạo src/lib/feature-flags/flags.test.ts (ba ca bên dưới), chạy riêng file đó
$ bun run test src/lib/feature-flags/flags.test.ts
= 3 pass, 0 fail
? Từ services/farmgate: make test-fe FILES="src/lib/feature-flags/flags.test.ts" (`services/farmgate/Makefile:554-556`).
8. Kiểm kiểu nhanh và lint
$ bun run typecheck:local
$ bun run lint
= Không lỗi; lint dùng --max-warnings 0 nên một cảnh báo cũng đỏ
9. Chạy cổng đầy đủ như CI trước khi nói "xong"
$ bun run check
= format, lint, typecheck, test runtime, test, build đều qua
? Prettier đỏ thì chạy bun run format.
10. Dừng dev server, giữ stack cho bài sau
$ cd ..
$ make stop
= Các container dừng, dữ liệu giữ nguyên
```


| Ca test bước 7 (`isPageEnabled`) | Mong đợi |
|---|---|
| `parties`, mọi cờ tắt | luôn hiện |
| `products`, cờ tắt | ẩn |
| `purchase_orders` | hỏi cờ `page-purchase-orders` |
| Dòng đầu file | `// @farmgate-test-project logic` (`services/farmgate/frontend/README.md:330-333`) |

```reveal
title: Đáp án flags.test.ts
| Lời gọi (`services/farmgate/frontend/src/lib/feature-flags/flags.ts:17-20`) | Phải ra |
|---|---|
| `isPageEnabled("parties", () => false)` | `true` |
| `isPageEnabled("products", () => false)` | `false` |
| `"purchase_orders"`, ghi tên cờ được hỏi | `["page-purchase-orders"]` |
```

### Review một diff theo DESIGN.md

Tìm ≥ 5 lỗi DESIGN.md và một chỗ giao diện giữ luật nghiệp vụ.

```tsx
<header className="bg-gradient-to-r from-purple-600 to-sky-500 p-6 shadow-2xl">
  <div className="grid grid-cols-4 gap-4">
    <MetricCard label="Guarantors" value={rows.length} />
    <MetricCard label="Exposure" value={totalExposure} />
    <MetricCard label="Overdue" value={overdue} />
    <MetricCard label="Pending" value={pending} />
  </div>
</header>
<DataTable
  rows={rows}
  onRowClick={(row) => navigate(`/parties/${row.id}`)}
  columns={[
    { id: "name", cell: (row) => <RecordCell name={row.name} /> },
    { id: "status", cell: (row) => <span className={row.active ? "h-2 w-2 rounded-full bg-success" : "h-2 w-2 rounded-full bg-danger"} /> },
    { id: "available", cell: (row) => formatMoney(row.limit - row.outstanding) },
    { id: "open", cell: (row) => <Button className="text-xs bg-blue-600">Open →</Button> },
  ]}
/>
{saveError && <InlineMessage variant="banner" title="Save failed" />}
```

```reveal
title: Đáp án review
| Chỗ | Vi phạm | Nguồn |
|---|---|---|
| Gradient tím, `shadow-2xl` | Gradient, tím, bóng rộng | `services/farmgate/DESIGN.md:429` |
| Lưới bốn `MetricCard` | Dashboard lưới thẻ số liệu | `services/farmgate/DESIGN.md:428` |
| Chấm xanh đỏ ở status | Màu thiếu chữ, icon | `services/farmgate/DESIGN.md:161` |
| `limit - outstanding` | Giao diện tự tính hạn mức | `services/farmgate/frontend/README.md:479-481` |
| Nút `Open →` | Nút Open riêng, ký tự `→` | `services/farmgate/DESIGN.md:312` |
| `className="text-xs bg-blue-600"` | Class thô thay variant | `services/farmgate/DESIGN.md:398` |
| Banner "Save failed" | Lỗi lưu phải vào toast | `services/farmgate/DESIGN.md:394` |
```

## Kiểm tra

```quiz
? Vite ở 4173, Odoo ở 8150. Sao dùng được cookie Odoo?
- Cookie SameSite=None cho mọi origin
- App gắn session id từ localStorage
+ Vite proxy, trình duyệt thấy một origin
! Proxy ở `services/farmgate/frontend/vite.config.ts:14-23`.

? Thêm trường vào farmgate-v1.yaml. Làm gì để TypeScript thấy?
+ Không gì: dev, build, test tự sinh SDK
- Sửa types.gen.ts rồi commit
- make update-module để Odoo sinh SDK
! Các script `pre*` đều chạy `generate:api` (`services/farmgate/frontend/README.md:337-339`).

? Cờ page-products tắt với Biz Ops. Điều gì đúng?
- Không đọc được product qua API
+ Products mất khỏi sidebar
- Odoo trả 403 cho product
! Cờ trang chỉ quyết giao diện (`services/farmgate/frontend/README.md:360-362`).

? Kiểm kiểu nhanh nhiều lần khi đang sửa?
- bun run check
- bun run typecheck
+ bun run typecheck:local
! `typecheck` và `check` build lại từ đầu, để cho cổng cuối (`services/farmgate/CLAUDE.md:64`).
```

## Đọc thêm

- `services/farmgate/frontend/README.md`: Development, Feature flags, security boundary.
- `services/farmgate/DESIGN.md`: chuẩn review frontend của FarmGate.
