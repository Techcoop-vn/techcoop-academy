---
id: adv-incident
title: Khi production có sự cố
level: advanced
kind: concept
minutes: 10
roles: [backend, odoo, devops, qa]
prereq: [lab-observability, environments-runtime]
summary: Tín hiệu sự cố tới từ đâu và vì sao không có gì gọi điện cho người trực, triage từ ngoài vào trong theo skill incident-triage, giữ bằng chứng trước khi redeploy, lùi theo đúng đường của từng sản phẩm, ai được quyết định việc gì, kiểm lại bằng deploy-watch, và viết lại sự cố theo tinh thần trách quy trình, không trách người.
owner_team: platform
verified: 2026-12-14
goals:
  - Triage một sự cố theo thứ tự triệu chứng, tín hiệu SigNoz, lỗi gốc, code hoặc cấu hình, host và database, và giải thích vì sao không bắt đầu từ host
  - Nêu được bằng chứng nào mất khi redeploy và cách giữ nó trước khi lùi
  - Với một thao tác cụ thể (đọc log, restart, force migration, lùi FarmHub production), nói được ai phải đồng ý trước
  - Viết một bản ghi sự cố có Evidence, Mechanism, Prevention, Rollout, tách điều đo được khỏi điều suy luận
sources:
  - plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md
  - plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md
  - infra:docs/deployment-operations.md
  - infra:docs/incidents/2026-10-14-farmgate-dev1-acr.md
---

## Khởi động

```reveal
title: Service Go gọi log.Printf khi lỗi. Tìm dòng đó ở đâu?
Không ở SigNoz (`tc-api:CLAUDE.md:113`); chỉ trong log container trên Dokploy, tới lần redeploy kế tiếp.
```

```reveal
title: Thử lại thao tác gây lỗi trên preprod được không?
Cẩn thận: preprod chưa tách khỏi production, dùng chung `:latest`; chỉ đọc thì được, ghi thì hỏi (`infra:docs/cloud-setup.md:552`).
```

## Hiểu

```facts
title: Tín hiệu sự cố tới từ đâu
3 :: đường: SigNoz về Slack, deploy hỏng, người dùng báo
! 1 :: thứ gọi được người trực: database
! 0 :: file rule cảnh báo của FarmHub
```

| Rule cảnh báo trong repo | Bằng chứng |
|---|---|
| Có cho FarmNet, FarmLink, bank-service, Groot, ai-service | `services/farmnet/observability/alerts.production.json:51-53` |
| Rule ai-service không gửi về kênh nào | `services/ai-service/observability/alerts.production.json:112` |
| Ngoài database, mọi thứ dừng ở Slack | `infra:docs/cloud-setup.md:549` |

```layers
title: Triage từ ngoài vào trong (skill incident-triage)
Triệu chứng :: Service, môi trường ~ từ lúc nào | Một request lỗi ~ tái hiện | Deploy gần đây ~ giờ, ref
Tín hiệu :: Lỗi ~ log | Độ trễ ~ metric | Một request ~ trace
Lỗi gốc :: Lần ngược chuỗi lỗi ~ dòng đầu thường là hệ quả
Code, cấu hình :: Đúng chỗ lỗi chỉ tới ~ code cộng schema thật
Host, database :: Container ~ trạng thái, restart | Database chỉ đọc ~ version migration, cờ dirty
```

| Khái niệm | Điều phải nhớ | Bằng chứng |
|---|---|---|
| Ngoài vào trong | Bắt đầu ở host thì tốn giờ, dễ sai | `plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md:17-58` |
| Đo được và suy luận | Truy vấn rỗng không chứng minh "không lỗi" | `plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md:43-48` |

### Ai quyết định việc gì

| Thao tác | Ai làm, cần gì trước | Bằng chứng |
|---|---|---|
| Đọc SigNoz, log, SELECT | Không cần hỏi | `infra:AGENTS.md:140` |
| Ghi database, restart, migration | Đề xuất, chờ một người đồng ý | `plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md:58` |
| `force` migration dirty | Không force mù; soi schema thật trước | `infra:docs/deployment-operations.md:144-151` |
| Lùi FarmHub production | Người duyệt ký lệnh lùi trên Buzz | `infra:jenkins/release-lib/CONTRACT.md:362-367` |
| Đổi rule cảnh báo SigNoz | Xin phép trước, ghi xong đọc lại | `docs/observability-alerts.md:15-29` |

### Lùi: chọn đúng đường, nhớ ba giới hạn

| Sản phẩm | Đường lùi |
|---|---|
| FarmHub | Lệnh lùi Buzz về bản trước ([scene](#l-flow-change-to-prod-story)) |
| FarmNet, FarmLink | Job Jenkins của sản phẩm, lùi qua Buzz |
| FarmGate | `services/farmgate/docs/release-rollback.md` |
| Groot | Quản trị viên chạy job, tag cũ |
| Dev slot | Jenkins `deploy-dev` (`tc-api:Jenkinsfile.dev-deploy:1-15`) |

Nguồn: `tc-api:README.md:243-245`.

| Giới hạn | Bằng chứng |
|---|---|
| Lùi image không lùi schema: chỉ `migrate up` | `services/tc-services/scripts/docker-entrypoint.sh:54-61` |
| Không sửa tay tag image trên Dokploy production | `infra:jenkins/release-lib/CONTRACT.md:382-384` |
| Không build image vá trên laptop; chỉ từ CI | `tc-api:README.md:178` |
| Lùi xong, `deploy-watch` kiểm đang phục vụ | `plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md:16-22` |

### Viết lại sau sự cố

"Trách quy trình, không trách người": bản ghi tìm chỗ quy trình để lỗi lọt qua.

| Phần (`infra:docs/incidents/2026-10-14-farmgate-dev1-acr.md:1-90`) | Viết gì |
|---|---|
| Evidence | Sự kiện có giờ UTC và nguồn |
| Mechanism | Vì sao chuỗi đó xảy ra |
| Prevention and validation | Thay đổi gì, test nào chứng minh |
| Rollout | Đã làm gì, còn gì chờ duyệt |

## Làm

Tình huống dựng từ các bẫy trong tài liệu, giờ là minh hoạ.

```seq
title: Sự cố minh hoạ
actors: wf=Workflow | fh=FarmHub prod | am=AM | you=Bạn
wf -> fh: 09:40 UTC farmhub/v0.50.4, health 200 :: Bản này có một migration tc-services.
am -> you: 10:05 màn hình FarmHub trắng
```

```reveal
title: 1. Việc đầu tiên là gì, việc gì chưa làm?
Ghim triệu chứng và tag lần deploy 09:40; chưa redeploy, restart, SSH (`plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md:23-27`).
```

```reveal
title: 2. SigNoz không có log farmhub từ 09:41. Kết luận gì?
Chưa kết luận: có thể sai tên service, sai giờ, hoặc service không lên; kiểm chéo trên Dokploy (`plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md:31-35`).
```

```reveal
title: 3. Deploy log chỉ ghi "tc-services ... is unhealthy". Lỗi thật ở đâu?
Trong log container tc-services: `Dirty database version N`, redeploy xoá nó; lưu trước (`infra:docs/deployment-operations.md:138-143`).
```

```reveal
title: 4. Dirty database version 69. Có người đề xuất force về 68.
Không force mù: soi schema thật từng đối tượng migration 69 đụng, rồi đề xuất kèm bằng chứng (`infra:docs/deployment-operations.md:144-151`).
```

```reveal
title: 5. Lùi về v0.50.3 có giải quyết được không?
Có thể không: bản cũ cũng `migrate up` trên database có cờ dirty (`services/tc-services/scripts/docker-entrypoint.sh:54-61`).
```

### Bài tập: viết bản ghi sự cố

Viết theo bốn phần ở trên; mỗi dòng Evidence có giờ UTC và nguồn, không tên người.

```reveal
title: Mentor chấm theo gì
Evidence chỉ điều đo được, chỗ chưa kiểm ghi "not checked"; "X đã quên..." viết thành "quy trình không có bước..." (`plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md:60-71`).
```

## Kiểm tra

```quiz
? Rule cảnh báo FarmNet bắn lúc 2 giờ sáng. Ai được báo?
- Người trực, qua cuộc gọi
+ Chỉ kênh Slack của rule
- Người merge PR gần nhất, qua email
! "Nothing but the database can page you" (`infra:docs/cloud-setup.md:549`).

? Vì sao đọc log container trước khi redeploy?
+ Redeploy xoá container cũ, mất dòng lỗi
- Redeploy chạy migrate down
- Dokploy chặn redeploy khi chưa đọc log
! Dòng dirty chỉ nằm trong log container (`infra:docs/deployment-operations.md:138-143`).

? Sửa nhanh tag image trong env FarmHub production. Vấn đề chính?
- Dokploy không cho sửa env khi chạy
- Chỉ hiệu lực sau restart host
+ Đi vòng qua bước duyệt Buzz
! Production chỉ đổi qua job phát hành có duyệt (`infra:jenkins/release-lib/CONTRACT.md:382-384`).

? Câu nào đúng tinh thần bản ghi sự cố?
- Kỹ sư A quên kiểm migration
- Không rõ nguyên nhân, mọi người cẩn thận hơn
+ Quy trình release không kiểm migration dirty
! Bản ghi tìm chỗ quy trình để lỗi lọt qua.
```

## Đọc thêm

- `plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md`: thứ tự triage, trước ca trực đầu.
- `infra:docs/incidents/2026-10-14-farmgate-dev1-acr.md`: một bản ghi sự cố thật.
- Deck onboarding nội bộ (Google Drive), slide văn hoá Tech: "Blame processes, not people".
