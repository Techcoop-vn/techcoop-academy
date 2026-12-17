---
id: lab-frontend-bizapp
title: Một route trong bizapp_next từ đầu đến cuối
level: practice
kind: lab
minutes: 32
roles: [frontend]
prereq: [svc-farmhub, lab-setup-tc-api]
summary: Workspace Bun của bizapp_next, cấu trúc app farmhub-remix, route module với loader và action qua withApiClient, client sinh từ OpenAPI, luật giao diện TechCoop, và cổng kiểm tra cục bộ. Đọc route Nhóm đối tác có thật rồi viết test cho loader và action của nó.
owner_team: farmhub
verified: 2026-12-02
goals:
  - Chỉ ra bốn chỗ phải sửa khi thêm một route FarmHub mới và nói vì sao role-access.ts không phải lớp bảo mật
  - Giải thích loader và action của routes/partner-groups.tsx đi qua withApiClient, client sinh ra và FarmHub BFF thế nào
  - Viết và chạy một file test bun:test cho loader và action đó mà không cần backend
  - Chạy typecheck, lint và cổng check:farmhub, và nêu ba luật giao diện mà ESLint hoặc review sẽ chặn
sources:
  - services/bizapp_next/CLAUDE.md
  - services/bizapp_next/apps/farmhub-remix/CLAUDE.md
  - services/bizapp_next/apps/farmhub-remix/PATTERNS.md
  - services/bizapp_next/apps/farmhub-remix/app/routes/partner-groups.tsx
  - services/bizapp_next/apps/farmhub-remix/app/utils/with-api-client.ts
  - services/bizapp_next/package.json
---

## Khởi động

```reveal
title: Web app gửi gì kèm request để chứng minh người dùng?
`Authorization: Bearer <Firebase ID token>` từ cookie `firebase_token`, cùng `X-Correlation-ID` mới (`services/bizapp_next/apps/farmhub-remix/app/farmhub-core/api-client-factory.ts:212`).
```

## Hiểu

```tree
title: Phần của workspace bài này chạm tới
services/bizapp_next | workspace Bun 1.4.5, một bun.lock
  apps/farmhub-remix | web app FarmHub, React Router 7 SSR
    app/routes.ts | khai báo route
    app/config/routes.ts | ROUTES, dựng đường dẫn
    app/config/role-access.ts | allowed_paths, chỉ cho menu
    app/routes/ | loader, action, component
    app/features/<domain>/ | logic, schema của một miền
    app/utils/with-api-client.ts | bọc loader, action
  packages/api-client | client sinh từ spec, không vào Git
  packages/shared-ui | component dùng chung
```

Ví dụ: trang Nhóm đối tác (nhóm khách doanh nghiệp liên quan).

```seq
title: Mở trang Nhóm đối tác
actors: br=Trình duyệt | rt=Route module | wac=withApiClient | cl=api-client | bff=FarmHub BFF
br -> rt: GET /customers/partner-groups @ services/bizapp_next/apps/farmhub-remix/app/routes.ts:15 :: Đoạn tĩnh xếp trên customers/:slug.
rt -> wac: loader chạy trên server @ services/bizapp_next/apps/farmhub-remix/app/routes/partner-groups.tsx:20-29
wac -> wac: thiếu cookie thì về /login @ services/bizapp_next/apps/farmhub-remix/app/utils/with-api-client.ts:40-43
wac -> cl: createServerApiClient(request) @ services/bizapp_next/apps/farmhub-remix/app/utils/with-api-client.ts:45-53
cl -> bff: GET /api/v2/partner-groups @ services/farmhub/api-specs/api-gateway.v2.yaml:6977-6983
bff -> bff: lọc theo khách của AM @ services/farmhub/internal/modules/partnergroup/service_impl.go:157-181 :: Ngoài Credit Ops chỉ nhận nhóm có khách mình.
bff --> cl: data, meta.canCreate, meta.seesAllGroups
cl --> wac: kết quả có kiểu
wac --> rt: data(result)
rt --> br: HTML, rồi useLoaderData
== Ghi ==
br -> rt: action: tạo nhóm @ services/bizapp_next/apps/farmhub-remix/app/routes/partner-groups.tsx:31-42 :: Sai schema Zod thì trả intent invalid, không gọi API.
rt -> bff: POST /api/v2/partner-groups @ services/bizapp_next/apps/farmhub-remix/app/features/partner-groups/partner-group-actions.ts:24-36
```

| Luật | Nguồn |
|---|---|
| Đọc ở loader, ghi ở action | `services/bizapp_next/apps/farmhub-remix/CLAUDE.md:27-38` |
| Client sinh, không sửa tay | `services/bizapp_next/apps/farmhub-remix/PATTERNS.md:73-80` |
| `check:farmhub` là cổng CI | `services/bizapp_next/package.json:27` |
| Dùng `bun`, `bun:test`; không pnpm, Vitest | `services/bizapp_next/CLAUDE.md:62-70` |

### Thêm route mới chạm file nào (`services/bizapp_next/apps/farmhub-remix/PATTERNS.md:50-71`)

| File | Thêm gì |
|---|---|
| `app/config/routes.ts` | Mục trong `ROUTES` |
| `app/routes.ts` | Đăng ký dưới đúng layout |
| `app/routes/<tên>.tsx` | `loader`, `action`, component |
| `app/config/role-access.ts` | Mục `ROUTE_MAP` nếu có khoá mới |
| `app/locales/{en,vi}/translation.json` | Chuỗi đủ hai ngôn ngữ |

> [!rule] `role-access.ts` chỉ chọn menu (`services/bizapp_next/apps/farmhub-remix/app/config/role-access.ts:56-65`); quyền thật ở backend.

### Luật giao diện (`services/bizapp_next/apps/farmhub-remix/CLAUDE.md:96-112`)

| Luật | Cụ thể |
|---|---|
| Một họ chữ | Inter |
| Màu qua token | `app-primary` teal `#008282`; không `bg-red-500` |
| Cỡ chữ theo thang | Không `text-[11px]` |
| Component dùng chung | Không override `className` trên `Button` (ESLint chặn) |
| Chữ qua i18n | `t(...)`, khoá ở `en` và `vi` |

## Làm

### Đọc route có thật

| # | Về `services/bizapp_next/apps/farmhub-remix/app/routes/partner-groups.tsx` |
|---|---|
| 1 | Dòng nào trong loader lọc theo AM? |
| 2 | Tắt cờ PostHog, API còn được gọi? |
| 3 | `ROUTE_MAP` không có Nhóm đối tác. Sao AM vào được? |
| 4 | Server từ chối tạo nhóm. Action ném lỗi hay trả dữ liệu? |

```reveal
title: Đáp án phần đọc route
| # | Đáp án | Code |
|---|---|---|
| 1 | Không dòng nào; backend lọc | `services/farmhub/internal/modules/partnergroup/service_impl.go:157-181` |
| 2 | Có; cờ chỉ quyết vẽ gì | `services/bizapp_next/apps/farmhub-remix/app/features/partner-groups/use-partner-group-flag.ts:4-24` |
| 3 | Khoá `customers` cho qua mọi `/customers/` | `services/bizapp_next/apps/farmhub-remix/app/config/role-access.ts:62-65` |
| 4 | Trả `{ intent, ok: false, code }` | `services/bizapp_next/apps/farmhub-remix/app/features/partner-groups/partner-group-actions.ts:13-22` |
```

### Viết test cho loader và action

| `app/routes/partner-groups.test.ts` | Mong đợi |
|---|---|
| Mẫu mock `withApiClient` | `services/bizapp_next/apps/farmhub-remix/app/routes/customer-fkyc5-report-detail.test.ts:1-15` |
| loader | `groups`, `canCreate`, `seesAllGroups` như API |
| action, không phải JSON | `{ intent: "invalid", ok: false }` |
| action, một thành viên | `invalid`; cần ≥ 2 (`services/bizapp_next/apps/farmhub-remix/app/features/partner-groups/partner-group-schemas.ts:18-23`) |
| action hợp lệ | tên đã trim, `{ intent: "createGroup", ok: true, id }` |

```lab
title: Từ cài đặt tới test xanh và cổng check:farmhub
env: Đã xong [Dựng máy (3/3)](#l-lab-setup-tc-api), có bun 1.4.5, Node 22 và Java; đứng trong worktree, không cần secret hay stack
1. Cài phụ thuộc của workspace frontend
$ cd services/bizapp_next
$ bun install --frozen-lockfile
= Cài xong, không sửa bun.lock
? Đây là lệnh make setup TARGET=farmhub chạy cho workspace (`tc-api:Makefile:399-403`).
2. Sinh client từ spec FarmHub
$ bun run generate:openapi
= Có thư mục packages/api-client/src, trong đó có PartnerGroupsApi; file stamp .gen-stamps/farmhub-api.stamp được ghi
? Lỗi java: not found: cài Java theo [Dựng máy (1/3)](#l-lab-setup-tools).
3. Tạo apps/farmhub-remix/app/routes/partner-groups.test.ts với bốn ca ở trên, rồi chạy riêng file đó
$ bun run --cwd apps/farmhub-remix test ./app/routes/partner-groups.test.ts
= 4 pass, 0 fail
? Lỗi "Cannot find module '@bizapp/api-client'": chưa làm bước 2.
4. Kiểm kiểu và lint cho app
$ bun run --cwd apps/farmhub-remix typecheck
$ bun run --cwd apps/farmhub-remix lint
= Không lỗi. typecheck chạy react-router typegen rồi tsc
? Lỗi no-explicit-any: dùng unknown rồi ép kiểu một lần ở chỗ gọi.
5. Chạy cổng đầy đủ của FarmHub như CI
$ bun run check:farmhub
= Mọi nhóm app, i18n, tokens, format, knip, endpoints, provinces báo xong, mã thoát 0
? Prettier báo file test: chạy bun run format rồi chạy lại.
6. Dọn hoặc giữ lại
= Xoá file test nếu chỉ tập; giữ trên nhánh lab nếu mentor muốn review. Không mở PR từ lab
```


### Lời giải mẫu

Đọc sau khi bước 3 xanh hoặc đã kẹt quá 15 phút.

```ts
import { describe, expect, it, vi } from "bun:test";
import { action, loader } from "./partner-groups";

vi.mock("~/utils/with-api-client", () => ({
  withApiClient: (handler: unknown) => handler,
}));

type PartnerGroupsApiStub = {
  listPartnerGroups?: ReturnType<typeof vi.fn>;
  createPartnerGroup?: ReturnType<typeof vi.fn>;
};
type Args = { request?: Request; context: { partnerGroupsApi: PartnerGroupsApiStub } };

const runLoader = loader as unknown as (args: Args) => Promise<unknown>;
const runAction = action as unknown as (args: Args) => Promise<unknown>;

const customerA = "123e4567-e89b-42d3-a456-426614174000";
const customerB = "223e4567-e89b-42d3-a456-426614174000";

function post(body: string): Request {
  return new Request("http://localhost/customers/partner-groups", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

describe("partner groups loader", () => {
  it("passes the list and the server-decided flags through", async () => {
    const listPartnerGroups = vi.fn(async () => ({
      data: [{ id: "g1" }],
      meta: { canCreate: false, seesAllGroups: true },
    }));
    const result = await runLoader({ context: { partnerGroupsApi: { listPartnerGroups } } });
    expect(result).toEqual({ groups: [{ id: "g1" }], canCreate: false, seesAllGroups: true });
  });
});

describe("partner groups action", () => {
  it("returns invalid for a body that is not JSON, without calling the API", async () => {
    const createPartnerGroup = vi.fn();
    const result = await runAction({ request: post("not json"), context: { partnerGroupsApi: { createPartnerGroup } } });
    expect(result).toEqual({ intent: "invalid", ok: false });
    expect(createPartnerGroup).not.toHaveBeenCalled();
  });

  it("returns invalid for a group with one member", async () => {
    const createPartnerGroup = vi.fn();
    const body = JSON.stringify({ intent: "createGroup", name: "Nhóm A", members: [{ customerId: customerA }] });
    const result = await runAction({ request: post(body), context: { partnerGroupsApi: { createPartnerGroup } } });
    expect(result).toEqual({ intent: "invalid", ok: false });
    expect(createPartnerGroup).not.toHaveBeenCalled();
  });

  it("creates a valid group with a trimmed name", async () => {
    const createPartnerGroup = vi.fn(async () => ({ data: { id: "g9" } }));
    const members = [{ customerId: customerA }, { customerId: customerB }];
    const body = JSON.stringify({ intent: "createGroup", name: "  Nhóm A ", members });
    const result = await runAction({ request: post(body), context: { partnerGroupsApi: { createPartnerGroup } } });
    expect(result).toEqual({ intent: "createGroup", ok: true, id: "g9" });
    expect(createPartnerGroup).toHaveBeenCalledWith({
      createPartnerGroupRequest: { name: "Nhóm A", members },
    });
  });
});
```


## Kiểm tra

```quiz
? Đặt lời gọi API cho danh sách nhóm ở đâu?
- useEffect, createApiClient() rồi state
+ Loader, bọc withApiClient
- Hook chung ở packages/shared-core
! `useEffect` cộng `createApiClient()` là dấu hiệu xấu (`services/bizapp_next/apps/farmhub-remix/CLAUDE.md:29-32`).

? Spec thêm trường. Làm sao TypeScript thấy?
+ bun run generate:openapi
- Sửa model trong api-client/src
- Khai interface mới rồi ép kiểu
! Code sinh ra, không sửa tay (`services/bizapp_next/apps/farmhub-remix/PATTERNS.md:73-80`).

? Route mới ẩn khỏi menu. Reviewer hỏi gì trước?
- Đã có khoá dịch en, vi chưa
- Đã dùng MetricCard chưa
+ Backend đã tự kiểm quyền chưa
! Quyền ở module backend (`services/farmhub/internal/modules/partnergroup/service_impl.go:157-181`).

? Action đổi tên, thêm thành viên, xoá nhóm. Viết sao?
- switch trên formData.get("intent")
- Ba action ở ba route
+ z.discriminatedUnion("intent", ...)
! Như `partnerGroupDetailActionSchema` (`services/bizapp_next/apps/farmhub-remix/app/features/partner-groups/partner-group-schemas.ts:51-79`).
```

## Đọc thêm

- `services/bizapp_next/apps/farmhub-remix/PATTERNS.md`: tám mẫu cấu trúc.
- `services/bizapp_next/apps/farmhub-remix/CLAUDE.md`: luật đầy đủ.
