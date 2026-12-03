# Thuật ngữ TechCoop Academy

## 3S
aka: Sustainable Supply Chain Service, CRM3S
area: Nghiệp vụ
see: FDA, CRM3S
Dịch vụ tư vấn FDA/3S cho doanh nghiệp nông nghiệp, kết hợp năng lực thị trường, sản xuất, tài chính, công nghệ và phát triển đội ngũ.

## 4C
area: Nghiệp vụ
Bốn cây trồng ưu tiên của TechCoop: điều, cà phê, sắn, dừa (cashew, coffee, cassava, coconut).

## A (Area)
aka: Khu vực, A1–A16
area: Nghiệp vụ
see: R (Region)
Khu vực bán hàng, đơn vị nhỏ hơn vùng R; ví dụ A1 gồm Hà Nội, Bắc Ninh, Lạng Sơn, Hưng Yên, Hải Phòng, Quảng Ninh, A10 là TP.HCM.

## A100
aka: ASEAN 100 Suppliers
area: Nghiệp vụ
see: Hạng khách, Chương trình phát triển
Ba thứ cùng một chuỗi: chương trình phát triển 100 đối tác cung ứng ở ASEAN; hạng khách cao nhất do bộ phân hạng tính (`TierA100`); và tên một khối bán hàng cạnh R1–R4. Hỏi "A100" luôn phải nói rõ nghĩa nào.

## A2A
aka: agent-to-agent
area: Kiến trúc
see: Groot
Giao thức giữa Groot và các agent domain.

## AC1000
aka: 10,000 ASEAN & China Trusted Supplier
area: Nghiệp vụ
see: Chương trình phát triển
Chương trình phát triển 10.000 nhà cung cấp ở ASEAN và Trung Quốc.

## Account Manager
aka: AM, NVKD, nhân viên kinh doanh
area: Nghiệp vụ
see: Biz Ops, FarmHub
Chủ quan hệ với khách: mang đơn về, gom hồ sơ, theo dõi công nợ. Trong tc-services là `am_uuid` / `account_manager_id`; trong FarmHub là vai trò RBAC `account_manager`.

## Ack
aka: Acknowledged, ack status
area: Kỹ thuật
see: Tài khoản ảo
Đã tiếp nhận. Trong bank-service, ack status là phán quyết của gateway được ánh xạ sang mã trả lời riêng của từng ngân hàng.

## ACR
aka: Azure Container Registry
area: Hạ tầng
Registry image `techcoop.azurecr.io`.

## Active export
aka: Đơn Active, inhouse
area: FarmGate
see: Passive export, Kênh bán
Đơn xuất khẩu do TechCoop tự làm; giá trị `inhouse` của `sale_channels` trên SO FarmGate.

## AgentCore
aka: AWS Bedrock AgentCore
area: Hạ tầng
see: Groot
Runtime AWS chạy graph của Groot (endpoint `/ping`, `/invocations`), image ARM64, deploy bằng Jenkins.

## ai-service
area: Kiến trúc
see: Extraction job, Pipeline (AI)
Service gRPC viết bằng Python làm trích xuất tài liệu, chấm chất lượng và đọc trường cho hồ sơ khách hàng.

## Alignment
aka: Job → Approach → Details
area: Quy trình
see: Smoke test
Thống nhất theo thứ tự việc cần làm, cách làm rồi mới chi tiết trước mọi thay đổi không tầm thường.

## am1 / am2 / ceo
aka: bậc duyệt
area: FarmGate
see: Checker, Làn duyệt
Các bậc duyệt đơn FarmGate: `am2` Head of Exim, `am1` Head of Global Trade, `ceo` CEO. Đơn Cam/Đỏ leo tuần tự am2 → am1 → ceo sau khi qua cổng Checker.

## Anchor
aka: anchor partner, AnchorApp
area: Nghiệp vụ
see: TechCoop Connect
Nhiều nghĩa: khách có hoặc có thể có hạn mức (báo cáo cho vay); tên cũ của app TechCoop Connect (`anchor-app-v2`, `anchor-server`); giá trị `anchor` (Passive export) trong `sale_channels` của FarmGate.

## archlint
aka: archlint baseline, ratchet
area: Kỹ thuật
see: Ports and adapters
Linter ranh giới import trong service Go (`cmd/archlint`): tc-services rule T1–T5, FarmHub R1–R7. Cerify giữ baseline nợ phụ thuộc mà CI chỉ cho giảm (ratchet).

## Association
aka: customer_contact_associations
area: Kiến trúc
see: TechCoop Connect, WriteGuard
Dòng trong TechCoop Connect nối một người dùng phía khách với một khách hàng; nguồn sự thật cho ai được xem khách nào, kèm access level `full` hoặc `read_only`.

## At-least-once
area: Kỹ thuật
see: Outbox, Idempotency
Cam kết giao sự kiện ít nhất một lần, có thể trùng; bên nhận phải idempotent.

## Azure Service Bus
aka: ASB, Service Bus
area: Hạ tầng
see: Envelope, DLQ, Outbox
Message broker giữa các service; topic như `order-events`, `customer-events`, `document-events`, mỗi bên nhận có subscription riêng (ví dụ `farmhub-sub`).

## B/L
aka: Bill of Lading, vận đơn
area: Nghiệp vụ
see: Nhờ thu D/P
Vận đơn đường biển: biên nhận hàng, bằng chứng hợp đồng vận chuyển và giấy sở hữu hàng; ai cầm vận đơn thì nhận hàng.

## B100
aka: Trusted 100 Buyers
area: Nghiệp vụ
see: Hạng khách, Chương trình phát triển
Chương trình phát triển 100 tập đoàn đa quốc gia là khách của TechCoop; cũng là hạng khách chỉ gán tay, bộ phân hạng không tự sinh.

## B1000
aka: Trusted Global 1,000 Buyers
area: Nghiệp vụ
see: B100
Mục tiêu chiến lược 2026–2028: mạng lưới 1.000 người mua toàn cầu đáng tin cậy; là mục tiêu, không phải số hiện có.

## B2B
aka: Business-to-Business
area: Nghiệp vụ
Quan hệ mua bán giữa hai doanh nghiệp.

## bank-service
aka: VA gateway
area: FarmNet và FarmLink
see: Tài khoản ảo, Observation, Đối soát
Service cấp tài khoản ảo, nhận báo tiền về từ ngân hàng qua nhiều kênh, lưu inbox/outbox và đối soát với file ngân hàng và với FarmLink.

## Bank transaction
aka: BT, giấy báo có, giấy báo nợ
area: FarmGate
see: Đối soát
`farmdigital_sales.bank_transaction`: một báo có hoặc báo nợ ngân hàng được khớp với phiếu thu hoặc phiếu chi. Giấy báo nợ là tài khoản bị trừ tiền, không phải "mình đang nợ ngân hàng".

## BCTC
aka: Báo cáo tài chính
area: Nghiệp vụ
see: Extraction job
Báo cáo tài chính của khách; một loại tài liệu trong luồng trích xuất hồ sơ.

## Bên bảo lãnh
aka: Guarantor, Guarantor Partner
area: Tiền và rủi ro
see: Commission, Total Shared Profit
Bên mang thương vụ xuất khẩu tới, cam kết bù lỗ trong hạn mức của mình, đổi lại hưởng phần lợi nhuận sau phí của TechCoop.

## BFF
aka: Backend for Frontend
area: Kiến trúc
see: FarmHub, tc-services
API Go của FarmHub, gọi tc-services rồi định hình dữ liệu cho web app; FarmHub không sở hữu dữ liệu nghiệp vụ.

## Biz Ops
aka: BO, BizOps, Business Operations
area: Nghiệp vụ
see: Credit Ops, Fin Ops
Bộ phận điều phối thực thi giao dịch: soạn hợp đồng, đơn mua, đơn bán, tạo phiếu chi. BO không phải "back office". Trong FarmNet là nhóm `biz_ops`, trong tc-services là `biz_ops_uuid`.

## BL1–BL4
aka: Business Line
area: Nghiệp vụ
Bốn dòng kinh doanh: BL1 thương mại nội địa (FarmNet), BL2 xuất nhập khẩu (FarmGate), BL3 gia công OEM, BL4 công nghệ và dịch vụ.

## Bộ nhóm quá hạn
aka: aging buckets, aging_txt
area: Tiền và rủi ro
see: DPD, PAR30
Cách xếp khoản quá hạn theo số ngày. Có ít nhất bốn bộ: nội bộ (1–10, 11–30, 31–60, 61–90, >90), ngân hàng (Thông tư 31/2024), nhà đầu tư và phải thu xuất khẩu; không cộng nhóm của hai bộ.

## BOD
aka: Board of Directors, BOM
area: Tiền và rủi ro
see: Phiếu chi
Hội đồng quản trị / ban điều hành. Trong FarmGate, "BOD approve" là bước duyệt thêm khi phiếu chi gắn SO vượt hạn mức khả dụng của đối tác.

## Broker
area: FarmGate
see: Kênh bán
Giá trị `broker` của `sale_channels`: đơn qua môi giới.

## buf
area: Kỹ thuật
see: Protobuf
Công cụ lint, kiểm breaking change và sinh code cho file `.proto` trong tc-api.

## Build gate
area: Dữ liệu
see: Dagster
Asset Dagster `dbt/build_gate` làm run thất bại sau khi chạy hết các stage nếu có node nào lỗi.

## Buzz
area: Quy trình
see: n8n
Bot chat nội bộ của TechCoop; dùng n8n webhook cho thao tác GitHub, preview deploy và lệnh như `deploy dbt patch`.

## C/O
aka: Certificate of Origin
area: Nghiệp vụ
Giấy chứng nhận xuất xứ, để người mua hưởng thuế ưu đãi; ví dụ C/O mẫu E cho hàng đi Trung Quốc.

## Capability
aka: quyền, capability path
area: Kỹ thuật
see: RBAC
Mã quyền như `payment.submit` (FarmGate, gắn group `farmdigital_access.group_payment_submit`) hoặc đường dẫn quyền chấm như `sections.qcOrders...` trong Cerify.

## CCC
aka: Cash Conversion Cycle
area: Tiền và rủi ro
see: Vốn lưu động
Số ngày tiền bị kẹt: CCC = DIO + DSO − DPO.

## CCCD
aka: Căn cước công dân
area: Nghiệp vụ
see: KYC
Thẻ căn cước công dân, một loại giấy tờ trong E-KYC.

## Cerify
area: Kiến trúc
see: QC Portal, Lot, Workspace (Cerify)
Nền tảng đa tenant cho QC và truy xuất nguồn gốc: workspace, đơn, quy trình QC, lô hàng, trang chia sẻ công khai; API GraphQL.

## Checker
aka: biz_ops, fin_ops, credit_ops
area: FarmGate
see: am1 / am2 / ceo, Làn duyệt
Ba ghế duyệt đầu tiên của đơn FarmGate (Biz Ops, Fin Ops, Credit Ops), chạy song song cùng Head of Exim; Credit Ops từ chối thì trả về người lập.

## Chính ngạch / tiểu ngạch
area: Nghiệp vụ
see: Thông quan
Chính ngạch: xuất qua hợp đồng, tờ khai, kiểm dịch, mã vùng trồng, ổn định. Tiểu ngạch: trao đổi cư dân biên giới, nhanh, ít giấy, rủi ro cao.

## Chương trình phát triển
area: Nghiệp vụ
see: A100, B100, S100, TP10
Các mã mục tiêu tăng trưởng (A100, AC1000, B100, B1000, S100, S500, TP10); không phải các bậc của một thang hạng.

## CI Gate
aka: Detect Changes, lane CI
area: Hạ tầng
see: Jenkins
Stage cuối của Jenkins; tới được nó nghĩa là mọi lane được Detect Changes chọn đều đã pass. Mỗi lane báo status `ci/<lane>`.

## CIF
aka: Cost, Insurance and Freight
area: Nghiệp vụ
see: Incoterms
Người bán trả cước và bảo hiểm tới cảng đến; rủi ro sang người mua khi hàng lên tàu ở cảng đi.

## Close Request
aka: sale.order.close.request
area: FarmNet và FarmLink
see: Sale Order
Yêu cầu của AM đóng một SO đã duyệt, OM quyết; trạng thái `pending`/`approved`/`refused`/`cancelled`. FarmHub kiểm điều kiện trước bằng `EvaluateCloseEligibility`.

## Cọc
aka: tiền cọc, advance
area: Tiền và rủi ro
Tiền trả trước cho nhà cung cấp, hoặc nhận trước từ người mua, để giữ đơn.

## Collection case
area: Tiền và rủi ro
see: DPD, Disbursement Request
Hồ sơ thu nợ theo khách trong tc-services, theo dõi các DR sắp đến hạn hoặc quá hạn; link có trạng thái `near_due`/`overdue`/`paid`.

## Commission
aka: hoa hồng
area: FarmGate
see: Total Shared Profit, Bên bảo lãnh
Gom Total Shared Profit của các GD đã đóng, chi cho người hưởng bằng Payment hoặc thu lại bằng Receipt.

## Compose stack
aka: appName
area: Hạ tầng
see: Dokploy
Đơn vị deploy của Dokploy; `appName` là tên compose project và là tiền tố của volume.

## Composite repository
area: Kiến trúc
see: Source ID, tc-services
Repository trong tc-services đọc song song từ nguồn FarmNet và FarmGate rồi gộp kết quả.

## CQT
aka: Cơ quan thuế
area: Nghiệp vụ
see: E-invoice
Cơ quan thuế; nơi phát hành và đồng bộ hoá đơn điện tử.

## Credit Ops
aka: CO, BO2, Credit Operations
area: Tiền và rủi ro
see: HMCN, Biz Ops
Bộ phận vận hành tín dụng: kiểm hạn mức, quá hạn, quản lý HMCN. Trong FarmNet là nhóm `biz_ops_2`, trong FarmGate là ghế `credit_ops`.

## CRM3S
area: Kiến trúc
see: 3S
SPA CRM dịch vụ ở `/3s` trên People, cho đội 3S; dữ liệu engagement đọc qua tc-services và hiện trên trang khách của FarmHub.

## Cron
area: Kỹ thuật
see: Outbox
Việc chạy theo lịch: `ir.cron` trong Odoo, scheduler trong Frappe.

## CTV
aka: Cộng tác viên
area: Nghiệp vụ
see: S100
Hai nghĩa: cộng tác viên bán hàng (cá nhân, không phải AM có lương) hoặc cộng tác viên QC (người kiểm hàng trong báo cáo Cerify).

## Dagster
area: Dữ liệu
see: dbt, dlt, warehouse-v2
Bộ điều phối chạy pipeline kho dữ liệu theo lịch, chia run thành các stage dbt.

## Data Vault
aka: hub / link / sat
area: Dữ liệu
see: warehouse-v2
Mô hình bảng trong kho: hub giữ khoá nghiệp vụ (`h_id = md5(id)`), link giữ quan hệ, sat giữ thuộc tính có phiên bản.

## dataservice
area: Dữ liệu
see: tc-services
Schema Postgres do tc-services sở hữu; nằm cùng DB với bảng FarmNet, có bảng tên `farmlink_*` di sản từ FarmLink.

## db1
aka: techcoop-db1
area: Hạ tầng
see: warehouse-v2
Azure Postgres Flexible Server dùng chung sau private endpoint, chứa phần lớn database sản phẩm.

## dbt
area: Dữ liệu
see: Dagster
Công cụ biến đổi SQL trong kho: model chia lớp raw stage, raw vault, data mart, data report.

## Delta export
aka: seal
area: Dữ liệu
see: techcoop_v2
Ghi từng bảng dạng Delta sang ADLS, bỏ qua khi fingerprint ở `public.delta_export_seal` không đổi.

## DEV_SLOT
aka: slot
area: Hạ tầng
see: Worktree
Số 0–9 cộng vào cổng local để nhiều worktree chạy stack cùng lúc không đụng nhau.

## DIO
aka: Days Inventory Outstanding
area: Tiền và rủi ro
see: CCC
Số ngày hàng nằm trong kho.

## Disbursement Request
aka: DR, giải ngân, sale.disbursement
area: FarmNet và FarmLink
see: Giải ngân, Handover, DPD
Bản ghi giải ngân của một đơn nội địa, model `sale.disbursement` trong FarmNet, số như `DR050262`; sau khi `confirmed` thì FarmLink nắm vòng đời. Trong Connect gọi là "payment".

## DLQ
aka: dead-letter queue
area: Kỹ thuật
see: Azure Service Bus
Hàng đợi chứa message mà subscription xử lý thất bại quá số lần; đọc và replay bằng `DeadLetterReader` trong `shared/queue`.

## dlt
area: Dữ liệu
see: Landing table
Thư viện nạp dữ liệu từ db1 vào bảng landing của kho.

## DocType
area: Kỹ thuật
see: Frappe
Model trong Frappe (schema JSON + controller); DocType "Single" chỉ có một dòng, ví dụ `TC API Settings`.

## Đối soát
aka: reconciliation
area: Tiền và rủi ro
see: bank-service
So từng dòng sổ với sao kê ngân hàng. bank-service có đối soát settlement (file ngân hàng với sổ của mình) và đối soát nội bộ (sổ của mình với FarmLink).

## Dokploy
area: Hạ tầng
see: Compose stack
Control plane deploy tự host, quản lý các Compose stack và Traefik trên từng máy Azure VM.

## Đồng tiền ghi sổ
aka: tiền sổ sách
area: Tiền và rủi ro
see: Pháp nhân, Tiền báo cáo, Tiền giao dịch
Đồng tiền hạch toán của pháp nhân: `farmgatevn`, `farmnetvn` ghi VND, `farmgatesg` ghi USD. Field đuôi `_vnd` trong FarmGate thực chất là tiền sổ sách.

## DPD
aka: Days Past Due, số ngày quá hạn, aging
area: Tiền và rủi ro
see: Bộ nhóm quá hạn, PAR30
Hôm nay trừ ngày đến hạn, đổi lúc nửa đêm giờ Việt Nam. Trường `aging` của FarmLink có dấu (âm là chưa đến hạn); kho dữ liệu chỉ giữ giá trị > 0.

## DPO
aka: Days Payable Outstanding
area: Tiền và rủi ro
see: CCC
Số ngày mình được nợ người bán.

## DSO
aka: Days Sales Outstanding
area: Tiền và rủi ro
see: CCC
Số ngày chờ người mua trả tiền.

## Dư nợ
aka: outstanding, O/S, OS
area: Tiền và rủi ro
see: Max O/S, Giải ngân
Số khách còn nợ TechCoop. Có nhiều nghĩa tuỳ người hỏi; trong kho, sổ đang chạy là `outstanding` của `b_farmlink_disbursement_customer` với `status='active'`. Luôn hỏi "của ai, gồm loại nào".

## E-invoice
aka: Hóa đơn điện tử, invoice-service
area: Kiến trúc
see: CQT
Hoá đơn điện tử thu từ nhiều nguồn (VNPT, Viettel, MISA, email...) vào invoice-service; trạng thái vòng đời ORIGIN/REPLACE/ADJUST/CANCEL...

## EAS / OTA
aka: Expo Application Services
area: Hạ tầng
see: TechCoop Connect
Build app mobile qua EAS và cập nhật JS over-the-air; force-update floor đặt phiên bản tối thiểu.

## Effective Date
aka: disbursement_date
area: FarmNet và FarmLink
see: Disbursement Request
Ngày hiệu lực của DR, copy một lần từ SO; khác `interest_date` của FarmLink là ngày giải ngân thật.

## Entity View Config
aka: EVC
area: Kiến trúc
see: Workspace (Cerify)
Cấu hình layout/schema theo workspace cho một entity trong Cerify (`entity_view_configs`).

## Envelope
area: Kỹ thuật
see: Azure Service Bus, Outbox
Khuôn JSON chung của mọi sự kiện TechCoop: `{id, type, version, source, occurred_at, payload}` (`services/shared/queue/event.go`).

## ETA / ETD
aka: Estimated Time of Arrival / Departure
area: Nghiệp vụ
Thời gian dự kiến hàng tới / khởi hành.

## ETag
aka: If-Match
area: Kỹ thuật
Phiên bản lạc quan trên API chi tiết và cập nhật của FarmGate: gửi `If-Match` sai phiên bản thì bị từ chối.

## EXIM
aka: Export Import, xuất nhập khẩu
area: Nghiệp vụ
see: FarmGate
Xuất nhập khẩu; cũng là tên bàn giao dịch như `EXIM COFFEE` trong dữ liệu xuất khẩu.

## Extraction job
area: Kiến trúc
see: ai-service
Việc trích xuất AI một tài liệu khách hàng được xếp hàng trong tc-services, trạng thái `pending`/`running`/`succeeded`/`failed`.

## Factoring
aka: debt transfer, debt offset
area: Tiền và rủi ro
see: Disbursement Request
Một loại DR từ `farmnet_debt`, theo dõi riêng: không tính vào quá hạn chuẩn và không được nối vào collection case.

## FarmGate
aka: FG
area: FarmGate
see: FarmGate ERP, FarmNet
Tên dùng cho nhiều thứ: hai công ty FarmGate (Việt Nam, Singapore), hệ thống ERP xuất khẩu, web app cho nhân viên, thương hiệu với người mua quốc tế.

## FarmGate ERP
aka: salefarmgate, farmgate
area: FarmGate
see: Pháp nhân
Odoo 16 cho giao dịch xuyên biên giới ở `services/farmgate`, ghi sổ cho ba công ty `farmgatevn`, `farmnetvn`, `farmgatesg`; tc-services đọc DB này chỉ đọc.

## FarmHub
aka: Farmhub
area: Kiến trúc
see: BFF, tc-services
Web app nội bộ (BFF Go + frontend Remix) để AM quản lý khách, đơn và công nợ; caller chính của tc-services.

## FarmLink
aka: FL
area: FarmNet và FarmLink
see: Handover, Disbursement Request
Odoo core banking: nắm vòng đời DR sau handover, lịch trả, quá hạn; ghi ngược sang FarmNet qua XML-RPC.

## FarmNet
aka: FN
area: FarmNet và FarmLink
see: Sale Order
Công ty FarmNet Vietnam hoặc Odoo ERP cho thương mại nội địa; sở hữu SO nội địa, bảng chung DB với `dataservice`.

## FDA
aka: Farmnet Digital Advisory
area: Nghiệp vụ
see: 3S
Công ty TNHH Farmnet Digital Advisory, cung cấp dịch vụ tư vấn 3S; không ghi sổ trong FarmGate ERP.

## Feature flag
aka: cờ
area: Hạ tầng
Biến môi trường bật/tắt tính năng theo môi trường, ví dụ `FEATURE_PLANNING_OS_FLOOR`.

## Field (Odoo)
aka: stored field
area: Kỹ thuật
see: Model (Odoo)
Thuộc tính `fields.X(...)` trên model; có cột DB trừ khi là compute/related không `store=True` hoặc One2many.

## FileAsset
area: Kỹ thuật
see: SAS URL
Dòng metadata của mọi file lưu trong Cerify (workspace, driver, object key).

## Fin Ops
aka: FinOps, Financial Operations
area: Tiền và rủi ro
see: Treasury, Checker
Bộ phận tài chính vận hành, cùng kế toán: kiểm hoá đơn, biên bản giao, tài khoản đúng tên NCC trước khi chi. Trong FarmNet, nhóm `fin_ops` là vai trò OM.

## Fixture
area: Kỹ thuật
see: Frappe
Bản ghi xuất cùng app Frappe (Role, Workflow, Custom Field...).

## FKYC
aka: F-KYC, Field KYC, FKYC 5
area: Tiền và rủi ro
see: KYC
KYC thực địa: tới tận xưởng xem. F-KYC 5 đánh giá năng lực xuất khẩu của NCC cho RTE; trong code là các bản ghi `fkyc_extractions` và DocType `FKYC 5`.

## Frappe
aka: Desk, People
area: Kỹ thuật
see: DocType, People
Framework Python của site People (`people.techcoop.vn`); Desk là giao diện admin ở `/app`.

## Freeze snapshot
aka: lock snapshot
area: Tiền và rủi ro
see: OrderRisk
Phân loại rủi ro được ghi lại lúc duyệt và phát lại ở những lần đọc sau, để màu đơn không đổi khi dữ liệu thay đổi.

## Genie
area: Dữ liệu
see: techcoop_v2
Không gian hỏi đáp ngôn ngữ tự nhiên của Databricks, dựa trên mart lớp l3.

## Giải ngân
aka: disbursement, DR
area: Tiền và rủi ro
see: Disbursement Request, Dư nợ
Lần TechCoop trả tiền cho NCC trong một đơn trả chậm ("trả thay khách"). Repayment là số phải trả (gốc + phí), paid là tiền đã về.

## Goods Delivery
aka: GD, phiếu xuất
area: FarmGate
see: Goods Receipt, Total Shared Profit
`farmdigital_stock.move` với `move_type = "xuat"`; đơn vị quyết toán lợi nhuận chia sẻ.

## Goods Receipt
aka: GR, phiếu nhập
area: FarmGate
see: Goods Delivery
`farmdigital_stock.move` với `move_type = "nhap"`.

## GraphQL
area: Kỹ thuật
see: Cerify
Kiểu API của Cerify; quyền gắn bằng directive `@requireAction`.

## Groot
area: Kiến trúc
see: AgentCore, A2A
Trợ lý Slack của công ty: chọn domain (HR, FarmHub) rồi chuyển câu hỏi cho agent của domain đó.

## Groot handbook
aka: handbook
area: Quy trình
see: Groot
Các trang handbook trong `techcoop_frappe` mà Groot dùng làm nguồn; code vẫn là nguồn sự thật khi lệch.

## gRPC
area: Kỹ thuật
see: Protobuf, mTLS
Giao thức RPC dùng giữa sản phẩm và tc-services, hợp đồng viết bằng Protobuf.

## grpcurl
area: Kỹ thuật
see: gRPC, mTLS
CLI gọi thử method gRPC; với tc-services phải kèm chứng chỉ client mTLS.

## Hạn mức
aka: tổng, khả dụng, credit limit
area: Tiền và rủi ro
see: HMCN, Max O/S
Tổng: trần tiền khách được nợ. Khả dụng = tổng − dư nợ (gồm phí); khách đang quá hạn thì khả dụng về 0.

## Handover
area: FarmNet và FarmLink
see: FarmLink
Lúc DR tới `confirmed`; từ đó FarmLink sở hữu vòng đời của nó.

## Hạng khách
aka: tier, tier override
area: Tiền và rủi ro
see: A100, B100
Hạng do bộ phân hạng tc-services tính: A100, VIP+, VIP, PRO, STANDARD, STARTER. B100 và VIP MANUFACTURING chỉ gán tay (override có bằng chứng); khách thiếu dữ liệu là "chưa xếp hạng", không phải STARTER.

## HĐNT
aka: hợp đồng nguyên tắc
area: FarmNet và FarmLink
see: PL (phụ lục)
Hợp đồng khung với khách (`is_hdnt`); các đơn cụ thể đi kèm phụ lục.

## HMCN
aka: Hạn mức công nợ, Payment Credit Limit
area: Tiền và rủi ro
see: Hạn mức, Hạng khách, KYC
Hạn mức công nợ thanh toán tối đa đã duyệt cho một đối tác. Hạng đối tác xác định trần; HMCN chỉ có hiệu lực khi được phê duyệt và ghi nhận.

## HS Code
aka: Mã HS
area: Nghiệp vụ
Mã phân loại hàng hoá quốc tế do WCO ban hành, dùng để áp thuế và quản lý xuất nhập khẩu.

## HTX
aka: Hợp tác xã
area: Nghiệp vụ
see: NCC
Tổ chức của các hộ cùng góp vốn; một người một phiếu, thu nhập chia theo mức dùng dịch vụ.

## Hub / spoke
aka: hub_
area: Nghiệp vụ
see: Data Vault
Ba nghĩa: điểm vật lý của TechCoop ở một vùng (hub chính, spoke vệ tinh, hồ sơ ở Frappe); bàn giao dịch xuất khẩu; tiền tố bảng `hub_*` của Data Vault.

## Idempotency
aka: idempotent, idempotency key
area: Kỹ thuật
see: At-least-once
Chạy lại cùng yêu cầu không gây thêm tác dụng; thường dùng một khoá idempotency (ví dụ `clientMutationId` ở Cerify, delivery key ở Connect).

## Inbox
aka: inbox_messages
area: Kỹ thuật
see: Outbox
Bảng `gateway.inbox_messages` của bank-service: lưu mọi request thô trước khi xử lý.

## Incoterms
aka: International Commercial Terms
area: Nghiệp vụ
see: CIF
Bộ điều kiện giao hàng quốc tế: rủi ro chuyển ở đâu, ai trả cước. Không nói khi nào trả tiền.

## Intraday selector
area: Dữ liệu
see: Monthly report set
Selection dbt chạy mọi model trừ `tag:monthly_report`.

## Jenkins
area: Hạ tầng
see: CI Gate
Hệ thống CI kiểm PR của tc-api và chạy job deploy dev (`infra-jobs/deploy-dev`).

## Kênh bán
aka: sale_channels
area: FarmGate
see: Active export, Passive export, Broker
Trường `sale_channels` trên SO FarmGate: `inhouse` Active export, `anchor` Passive export, `broker` Broker, `passive_import` Passive import.

## KPI
aka: Key Performance Indicator
area: Nghiệp vụ
Chỉ số đánh giá hiệu quả công việc then chốt.

## Ký gửi
area: Nghiệp vụ
Gửi hàng ở kho đại lý rồi chốt giá sau; thực chất cho đại lý mượn hàng, không giấy tờ.

## KYC
aka: Know Your Customer, KYC 1–4, E-KYC
area: Tiền và rủi ro
see: FKYC, KYP, HMCN
Xác minh và đánh giá khách hoặc đối tác theo cấp. E-KYC thu và đọc giấy tờ (căn cước, đăng ký kinh doanh, báo cáo tài chính). Kết quả hỗ trợ quyết định nhưng không tự xác lập HMCN.

## KYP
aka: Know Your Partner
area: Tiền và rủi ro
see: KYC
Thẩm định đối tác mua hàng ở nước ngoài; trong FarmGate có bản ghi `farmdigital_partner_coop.rate_kyp`.

## L/C
aka: Letter of Credit, thư tín dụng
area: Nghiệp vụ
see: Nhờ thu D/P
Phương thức thanh toán quốc tế: ngân hàng bên mua cam kết trả người bán nếu xuất trình đủ chứng từ đúng điều kiện.

## Làn duyệt
aka: Lane, xanh/vang/cam/do
area: FarmGate
see: OrderRisk, Checker
Màu rủi ro của đơn: `xanh` Green, `vang` Yellow, `cam` Orange, `do` Red; mỗi làn tương ứng bậc duyệt cao nhất cần có.

## Landing table
area: Dữ liệu
see: dlt, Tombstone
Bảng `public.<name>` do dlt ghi: cột `content` jsonb, `created_at`, khoá và cursor, các cột `_dlt_*`.

## LNCS
aka: Lợi Nhuận Chia Sẻ, Shared Profit
area: Tiền và rủi ro
see: Total Shared Profit
Phần lợi nhuận TechCoop thực nhận, bằng chi phí khách hàng/đối tác thực trả khi dùng dịch vụ. Trên GD là `fee_lncs` (tỷ lệ %) và `fee_lncs_days` (kỳ hạn).

## Login as
aka: X-Login-As-Email
area: Kỹ thuật
see: View as
Header FarmHub để nhận trọn danh tính người khác; cần quyền toàn cục `users:login_as`.

## Lot
aka: lô, lineage
area: Kiến trúc
see: Cerify
Lô hàng được đúc tại một Work Step có `MintsLot`, mã bất biến, trạng thái `ACTIVE`/`VOID`; quan hệ cha con giữa lô lưu ở `lot_relationship`.

## Max O/S
aka: Maximum outstanding
area: Tiền và rủi ro
see: Dư nợ, Planning
Trần dư nợ AM được phân cho một khách trong tháng.

## Migration
area: Kỹ thuật
Thay đổi schema hoặc dữ liệu có phiên bản: file SQL trong service Go, script migrate trong Odoo, patch trong Frappe.

## Model (Odoo)
aka: _name
area: Kỹ thuật
see: ORM, Record
Class Odoo có `_name`; ORM lưu thành một bảng có tên là `_name` đổi dấu chấm thành gạch dưới.

## Monthly report set
aka: monthly_report, frozen
area: Dữ liệu
see: warehouse-v2
60 model `tag:monthly_report` (ngân quỹ, nhà đầu tư, vận hành) không chạy trong chu kỳ intraday và được phục vụ dạng đóng băng.

## mTLS
aka: mutual TLS, CN
area: Kỹ thuật
see: tc-services
Hai bên cùng xuất trình chứng chỉ; tc-services đọc CN (Common Name) của chứng chỉ client làm danh tính caller.

## n8n
area: Hạ tầng
see: Buzz
Nền tảng tự động hoá workflow: lệnh Slack `/deploy`, `/devenv`, thread release.

## NCC
aka: Nhà cung cấp, supplier
area: Nghiệp vụ
see: HTX
Bên bán cho TechCoop, được trả khi đã giao. Một HTX có thể là NCC ở đơn này, khách hàng ở đơn khác.

## Nhờ thu D/P
aka: Documents against Payment
area: Nghiệp vụ
see: B/L, L/C
Ngân hàng chỉ giao bộ chứng từ cho người mua khi người mua trả tiền; người bán chịu rủi ro nếu người mua bỏ hàng.

## NPL
aka: nợ xấu
area: Tiền và rủi ro
see: Bộ nhóm quá hạn
Trong kho: dư nợ ở nhóm `61 - 90` và `> 90`; là quy ước báo cáo, luôn nói rõ mẫu số.

## Observation
area: FarmNet và FarmLink
see: bank-service
Một lần ngân hàng báo một dòng tiền qua một kênh (webhook, sao kê); nhiều observation xác nhận một movement.

## Odoo
area: Kỹ thuật
see: ORM, Model (Odoo)
Framework ERP Python dùng cho FarmGate, FarmNet và FarmLink.

## OEM
aka: Original Equipment Manufacturing
area: Nghiệp vụ
see: BL1–BL4
Nhà máy đối tác làm hàng theo quy cách và nhãn của người mua (BL3).

## OM
aka: Operations Manager
area: Nghiệp vụ
see: Close Request
Quản lý vận hành: duyệt cấp quản lý theo màu đơn và quyết Close Request; trong FarmNet là nhóm `fin_ops`.

## Opportunity
aka: OP, crm.lead
area: FarmGate
see: Sales Order (FarmGate)
Cơ hội bán trong pipeline FarmGate, model `crm.lead`.

## OrderRisk
aka: classification, phân loại rủi ro
area: Tiền và rủi ro
see: Làn duyệt, Freeze snapshot
Service tc-services xếp đơn hoặc lead vào màu rủi ro theo chính sách; `system_code` cho biết nguồn `farmnet` hay `farmgate`.

## ORM
area: Kỹ thuật
see: Odoo
Lớp ánh xạ model sang bảng; trong Odoo, quyền truy cập và rule chỉ áp khi đi qua ORM, không áp với SQL thô.

## Outbox
aka: outbox_events, relay, pruner
area: Kỹ thuật
see: Envelope, At-least-once
Mẫu ghi sự kiện cùng transaction với thay đổi rồi publish sau. tc-services dùng `dataservice.outbox_events` với relay và pruner; FarmGate dùng `farmgate.event.outbox` + cron; bank-service dùng `gateway.outbox`.

## P&G
aka: PG, Politics and Government
area: Nghiệp vụ
Khối bán hàng cho khu vực công và doanh nghiệp nhà nước, đứng cạnh R1–R4; không phải Procter & Gamble.

## PAR30
aka: Portfolio at Risk 30, PAR90
area: Tiền và rủi ro
see: DPD
Dư nợ của các khoản quá hạn trên 30 ngày chia tổng dư nợ (tính cả khoản, không chỉ phần quá hạn). PAR90 tương tự với ngưỡng 90.

## Passive export
aka: Đơn Passive, anchor
area: FarmGate
see: Active export, Bên bảo lãnh
Đơn xuất khẩu do đối tác mang tới và bảo lãnh; giá trị `anchor` của `sale_channels`.

## Payment Request
aka: PR, payment.request
area: FarmNet và FarmLink
see: Phiếu chi
Yêu cầu thanh toán: `payment.request` trong FarmNet, `farmlink_payment_request.payment_request` trong FarmLink.

## People
aka: techcoop_frappe, HR portal
area: Kiến trúc
see: Frappe
Site Frappe nhân sự của công ty: HR portal `/portal`, CRM3S `/3s`, Glossary, nghỉ phép, yêu cầu thanh toán duyệt qua Slack.

## pgtest
area: Kỹ thuật
see: Testcontainers
Helper Postgres dùng chung (`services/shared/pgtest`): migrate một database template rồi clone cho từng test.

## Phải thu / phải trả
aka: AR, AP, trade AR
area: Tiền và rủi ro
Phải thu: người khác còn nợ mình. Phải trả: mình còn nợ người khác. Trade AR là phải thu xuất khẩu của FarmGate, tách khỏi sổ cho vay.

## Pháp nhân
aka: legal entity
area: Tiền và rủi ro
see: Đồng tiền ghi sổ
Công ty đăng ký, có tên pháp lý và mã số riêng, là bên ký hợp đồng và xuất hoá đơn; mỗi pháp nhân có sổ riêng. Không cộng sổ hai pháp nhân khi chưa quy đổi.

## Phí tài trợ
aka: financing fee
area: Tiền và rủi ro
see: LNCS
Khoản TechCoop thu cho việc bỏ tiền trước. Nội địa: theo điểm khách, khoảng 2,0–2,5%/30 ngày nằm sẵn trong giá bán. Xuất khẩu: theo tiền nằm ngoài và số ngày.

## Phiếu chi
aka: payment, phieuchi
area: FarmGate
see: BOD, Bank transaction
Payment trong FarmGate theo loại: `phieuchimuahang` Vendor Payment, `phieuchitamung` Vendor Advance, `phieuchihoanung` Vendor Repayment, `phieuchihoahong` Other Payment.

## Pipeline (AI)
area: Kiến trúc
see: ai-service
Prompt + schema + cấu hình model của một loại tài liệu (`version.yaml`), nhãn như `br-v1`; eval champion/challenger quyết bản mới.

## PL (phụ lục)
aka: agreement.appendix
area: FarmNet và FarmLink
see: HĐNT
Phụ lục hợp đồng, tiền tố `PL`.

## Plane
area: Quy trình
Công cụ quản lý ticket của TechCoop; nguồn sự thật cho tiến độ công việc.

## Planning
aka: allocation, OS floor
area: Tiền và rủi ro
see: Max O/S
Ngân sách phân bổ dư nợ cho AM trong `PlanningService` của tc-services; cờ `FEATURE_PLANNING_OS_FLOOR` lấy sàn phân bổ từ sự kiện giải ngân.

## Ports and adapters
aka: consumer-owned port
area: Kiến trúc
see: archlint
Module khai báo interface hẹp nó cần (port); adapter ở tầng app cài đặt nó. archlint giữ các ranh giới này.

## Preprod
aka: staging
area: Hạ tầng
Môi trường gần production để kiểm trước khi release; truy cập qua staff VPN.

## production-gate
area: Hạ tầng
see: Release tag
Environment GitHub được bảo vệ, giữ người duyệt deploy production (ví dụ `farmgate-production-gate`).

## Protobuf
aka: proto
area: Kỹ thuật
see: gRPC, buf
Định nghĩa hợp đồng gRPC (`.proto`); đổi field phải giữ tương thích ngược.

## Public share link
aka: page key
area: Kiến trúc
see: Cerify
Token (lưu dạng hash) cho phép truy cập ẩn danh một trang công khai Cerify như `public_traceability`.

## Purchase Order (FarmGate)
aka: PO, farmdigital_buy.purchase
area: FarmGate
see: Sales Order (FarmGate)
Đơn mua trong FarmGate, model `farmdigital_buy.purchase`.

## QAC
aka: Quality Assurance & Control
area: Nghiệp vụ
Bộ phận đảm bảo và kiểm soát chất lượng; trong FarmHub là vai trò `qac` xem dashboard hoạt động hôm nay và collections.

## QC
aka: Quality Control
area: Nghiệp vụ
see: QC Portal
Kiểm hàng trước khi đi: độ ẩm, hạt lỗi, ảnh, phiếu cân.

## QC Portal
aka: assignment, step entry
area: Kiến trúc
see: Cerify
Tính năng QC của Cerify: workflow template có phiên bản, assignment trên các dòng PO, step entry bất biến (sửa bằng entry mới), work session check-in/out.

## Quyết toán
aka: settlement
area: FarmGate
see: Total Shared Profit
Đóng một thương vụ: khoá lợi nhuận, tách phí TechCoop giữ và phần chia cho bên bảo lãnh.

## R&C
aka: Risk & Compliance, LRC, RC
area: Tiền và rủi ro
Khối rà soát rủi ro, tuân thủ (cấm vận, rửa tiền, gian lận) và điều phối ngoại lệ; RC là Ủy ban Rủi ro, LRC là Legal, Risk & Compliance.

## R (Region)
aka: Vùng, R1–R4
area: Nghiệp vụ
see: A (Area)
Vùng bán hàng: R1 Bắc Bộ, R2 Trung Bộ và Tây Nguyên, R3 Đông Nam Bộ, R4 Tây Nam Bộ; trong kho là `level_2_name`.

## RBAC
aka: role-based access control
area: Kỹ thuật
see: Capability, Scoped access context
Phân quyền theo vai trò. FarmHub trả `allowed_paths` lúc đăng nhập; Cerify gắn `@requireAction` lên field GraphQL.

## Record
area: Kỹ thuật
see: Model (Odoo)
Một dòng của bảng của model, khoá chính `id`.

## Release tag
area: Hạ tầng
see: production-gate
Tag `<product>/vX.Y.Z` (ví dụ `farmhub/`, `farmgate/`) kích hoạt pipeline release.

## reportfx
aka: REPORT_FX_RATES
area: Tiền và rủi ro
see: Tiền báo cáo
Tỷ giá quản trị theo năm, neo VND, trong tc-services (`REPORT_FX_*`); dùng để cộng báo cáo, không phải tỷ giá kế toán.

## Return to maker
area: FarmGate
see: Checker
Credit Ops từ chối: request về `returned`, đơn quay lại Negotiation.

## RTE
aka: Ready-to-export
area: Nghiệp vụ
see: FKYC
Dịch vụ tài trợ xuất khẩu cho NCC.

## S100
aka: 100 Global Sales Partner, S500
area: Nghiệp vụ
see: CTV, Chương trình phát triển
Chương trình đối tác bán hàng toàn cầu: cá nhân giới thiệu mua bán cho đơn quốc tế, gồm AM và CTV; không phải hạng khách. S500 là mục tiêu 500.

## Saga
area: FarmNet và FarmLink
see: Write-back
Poller XML-RPC đã ngừng dùng, từng để FarmLink kéo dữ liệu từ FarmNet.

## Sale Order
aka: SO, sale.order, đơn bán
area: FarmNet và FarmLink
see: Close Request
Đơn bán nội địa trong FarmNet (`sale.order`), FarmNet sở hữu.

## Sales Order (FarmGate)
aka: SO, farmdigital_sales.sales
area: FarmGate
see: Kênh bán
Đơn bán FarmGate, model `farmdigital_sales.sales`, hiển thị bằng `sales_id` (ví dụ SO00983); không phải `sale.order` của Odoo.

## SAS URL
aka: shared access signature
area: Hạ tầng
see: FileAsset
URL Azure Blob ký sẵn để tải lên/xuống trực tiếp; Cerify dùng user-delegation SAS ký bằng khoá Entra.

## Scoped access context
aka: SAC
area: Kỹ thuật
see: RBAC
Đối tượng RBAC theo request trong FarmHub: vai trò, quyền, phạm vi đơn vị tổ chức và người dùng đích.

## SigNoz
area: Hạ tầng
Backend quan sát (trace, log, metric theo OpenTelemetry); alert lưu dạng code.

## SLA / SOP
aka: Service Level Agreement, Standard Operating Procedure
area: Quy trình
SLA: mức dịch vụ hoặc thời gian phản hồi được cam kết. SOP: các bước chuẩn để làm một việc. Hai khái niệm riêng.

## SME
aka: doanh nghiệp vừa và nhỏ
area: Nghiệp vụ
Cơ sở chế biến, nhà máy, công ty thu mua cỡ vừa và nhỏ; một nhóm khách chính của TechCoop.

## Smoke test
area: Quy trình
Chạy app thật trên dữ liệu dạng production, thao tác như người dùng, kể cả ghi, để chứng minh một PR chạy trước khi merge.

## Source ID
aka: source, source_deployment
area: Kiến trúc
see: Composite repository
Nguồn của một dòng trong tc-services: `farmnet` hoặc `farmgate`; ID trên dây là `123` (FarmNet) hoặc `farmgate:123`.

## Staff VPN
area: Hạ tầng
see: Preprod
VPN Azure cho DNS và định tuyến riêng tới Jenkins, Dokploy, dev/preprod, database.

## Superset
aka: dashboards as code
area: Dữ liệu
see: warehouse-v2
Công cụ dashboard của kho; dashboard lưu dạng YAML trong `superset-assets/`, import mỗi lần release.

## Tài khoản ảo
aka: VA, VAN, virtual account
area: Tiền và rủi ro
see: bank-service
Số tài khoản riêng cho một khách trên một tài khoản thu, do bank-service cấp từ `va_prefix` của tài khoản gốc, để tiền về tự biết ai trả.

## Tài trợ thương mại
aka: trade finance
area: Tiền và rủi ro
see: CCC
Bên có vốn trả người bán khi giao, người mua trả bên có vốn sau; khoảng chờ chuyển sang bên có vốn.

## TBCN
aka: Thông báo công nợ đến hạn
area: FarmNet và FarmLink
Email kèm PDF hướng dẫn khách trả khoản sắp đến hạn.

## tc-services
area: Kiến trúc
see: dataservice, Composite repository
Service dữ liệu lõi viết bằng Go, gọi qua gRPC + mTLS: khách hàng, đơn, tổ chức, planning, collection, giải ngân, rủi ro đơn.

## TechCoop
aka: TC
area: Nghiệp vụ
Công ty Cổ phần Hợp tác đầu tư & Công nghệ TechCoop; dưới TechCoop Singapore là công ty mẹ của nhóm.

## TechCoop Connect
aka: Connect, AnchorApp
area: Kiến trúc
see: Association, WriteGuard
App mobile cho khách (Expo) + backend Go: xem đơn, thanh toán, tải hồ sơ, nhận thông báo qua Zalo.

## techcoop_v2
area: Dữ liệu
see: Genie
Catalog Databricks Unity Catalog trên bản export Delta của kho.

## Terraform
area: Hạ tầng
Hạ tầng dạng code trong `techcoop-infrastructure`; drift check chạy plan chỉ đọc và báo khác biệt.

## Testcontainers
area: Kỹ thuật
see: pgtest
Thư viện khởi container thật (Postgres...) cho integration test.

## Thông quan
area: Nghiệp vụ
see: Chính ngạch / tiểu ngạch
Hải quan cho hàng đi qua cửa khẩu.

## Thương lái
area: Nghiệp vụ
Người mua tận vườn, trả tiền mặt ngay, thường không có hoá đơn.

## Tiền báo cáo
aka: report currency
area: Tiền và rủi ro
see: reportfx, Đồng tiền ghi sổ
Đồng tiền dùng để cộng KPI, do `report_currency` của tc-services quyết; quy đổi bằng reportfx; field `cal_*` của `ListOrders` là số đã quy đổi.

## Tiền giao dịch
aka: transaction currency
area: Tiền và rủi ro
see: Đồng tiền ghi sổ
Đồng tiền ghi trên chứng từ (SO, invoice), người lập chọn; ví dụ `sum_all`, `amount_due`.

## Tombstone
aka: odoo_tombstone
area: Dữ liệu
see: Landing table
Khoá đã bị xoá ở nguồn, ghi ở `public.odoo_tombstone` và lọc bằng `not_tombstoned`.

## Total Shared Profit
aka: settlement amount
area: FarmGate
see: LNCS, Commission
Số quyết toán của một GD, đóng băng lúc đóng; nguồn của commission.

## TP10
aka: 10 Cross-Border Trade Points
area: Nghiệp vụ
see: Chương trình phát triển
Chương trình 2026 hướng tới 10 điểm giao thương cửa khẩu biên giới; là mục tiêu, không có danh sách cố định.

## Trade Facilitation Costs
aka: financial_cost
area: FarmGate
see: LNCS
`financial_cost` của GD = phần LNCS + phí VAT; không thuộc Trade OPEX.

## Traefik
area: Hạ tầng
see: Dokploy
Reverse proxy trên từng máy do Dokploy quản lý.

## Treasury
aka: ngân quỹ
area: Tiền và rủi ro
see: Fin Ops
Người bấm lệnh chuyển tiền rồi khớp với sao kê.

## View as
aka: X-View-As-Email, login_as_any_user
area: Kỹ thuật
see: Login as
Xem như người khác. FarmHub: đọc dưới danh nghĩa người khác nhưng giữ RBAC của người gọi, ghi bị từ chối. FarmGate: IT admin dùng `login_as_any_user`.

## VIP / PRO / STANDARD / STARTER
aka: VIP+, VIP-P, VIP-TM
area: Nghiệp vụ
see: Hạng khách
Các nhãn phân loại khách; trong code tc-services là các bậc của bộ phân hạng.

## Vốn lưu động
aka: Working Capital, WC
area: Tiền và rủi ro
see: CCC
Tiền mua hàng hằng ngày, quay vòng; khác vốn đầu tư dùng nhiều năm.

## VTNN
aka: Vật tư nông nghiệp
area: Nghiệp vụ
Vật tư nông nghiệp: phân bón, thuốc, giống.

## warehouse-v2
aka: kho dữ liệu, datawarehouse
area: Dữ liệu
see: dlt, dbt, Dagster
Pipeline kho dữ liệu production: dlt nạp từ db1, dbt biến đổi, Dagster điều phối, export Delta sang ADLS, Superset hiển thị.

## Workspace (Cerify)
aka: tenant
area: Kiến trúc
see: Cerify
Tenant của Cerify: một công ty khách với dữ liệu, thành viên, vai trò và cấu hình riêng.

## Worktree
area: Quy trình
see: DEV_SLOT
Git worktree dưới `.worktrees/`, mỗi cái một slot cổng 0–9, để làm nhiều nhánh song song.

## Write-back
area: FarmNet và FarmLink
see: FarmLink
FarmLink gọi XML-RPC `write` lên `sale.disbursement` của FarmNet để cập nhật trạng thái.

## WriteGuard
area: Kỹ thuật
see: Association
Middleware deny-by-default của TechCoop Connect, phân route thành đọc, tự ghi hoặc ghi cho khách.

## XML-RPC
area: Kỹ thuật
see: Write-back
Giao thức RPC có sẵn của Odoo; FarmLink dùng để gọi FarmNet.

## Zalo OA
aka: Official Account, ZNS
area: Kiến trúc
see: TechCoop Connect
Tài khoản chính thức Zalo của TechCoop; ZNS là tin nhắn mẫu. Gọi Zalo đi qua vng-proxy (IP Việt Nam).
