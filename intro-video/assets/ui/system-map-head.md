# System map

Facts link to their evidence in code. Ownership and boundaries describe how the
system should be; where the code does not yet match, it is listed under Known
deviations.

Repository shorthand: `tc-api:` is `Techcoop-vn/tc-api` (the monorepo that holds
most services), `infra:` is `Techcoop-vn/techcoop-infrastructure`, `frappe:` is
`techcoop_frappe`, `dwh:` is `datawarehouse`.

## Products and the systems behind them

| Product | User-facing system | Backend systems |
|---|---|---|
| FarmHub (account managers, collections, orders, planning) | `tc-api:services/bizapp_next/apps/farmhub-remix` | farmhub (BFF) -> tc-services |
| FarmNet (B2B agri trade ERP) | Odoo UI | farmnet (Odoo) -> tc-services, Service Bus, NetSuite |
| FarmLink (core banking: lending, accounts, money movement) | Odoo UI | farmlink (Odoo) -> tc-services, Service Bus, bank-service |
| FarmGate (cross-border trade ERP) | FarmGate web app (`tc-api:services/farmgate/frontend`); Odoo UI for administrators | farmgate (Odoo) -> tc-services |
| TechCoop Connect / Anchor (customer transparency app, used by external customers) | TechCoop Connect mobile app (`anchor-app-v2`); zalo-admin for staff | anchor-server -> tc-services; vng-proxy and webhook-proxy for Zalo |
| Cerify (supply-chain operations, QC and traceability; used by external customers as well as TechCoop) | `bizapp_next/apps/cerify` (per-workspace subdomains), qc-app (mobile, field QC), public traceability pages | cerify (GraphQL) -> tc-services (AI capabilities, which tc-services forwards to ai-service) |
| Banking (virtual accounts, bank webhooks, reconciliation) | `bizapp_next/apps/bank-dashboard` | bank-service, called by FarmLink |
| Purchase e-invoices (invoices issued to TechCoop companies) | invoice-service dashboard | invoice-service |
| People: HR, internal operations, CRM3S, learning (internal) | HR portal (`/portal`), CRM3S (`/3s`), Frappe Desk, LMS, Wiki | frappe on Frappe Cloud -> tc-services |
| Reporting and analytics | Superset (report.techcoop.vn), Databricks Genie | datawarehouse |
| Groot (company assistant in Slack) | Slack, Groot Reviewer (groot.techcoop.dev) | groot -> domain agents in Frappe (HR) and FarmHub |
| AI capabilities (document extraction, photo quality) | none; used by other services | ai-service, called by tc-services |
| Internal chat tools | Slack | n8n chat tools (`workflow-automation`) |

## Services

Each service has its own file under `services/`: what it is for, the data it
owns, what it exposes and consumes, and what must not live in it. Read the files
for the services a change touches and for the services those call or are called
by.

- [tc-services](services/tc-services.md): the core data service: customers, orders, products, org and users, scoring, documents; gRPC hub for every product.
- [farmhub](services/farmhub.md): FarmHub backend for frontend: orchestrates tc-services for account managers, collections, orders and planning.
- [anchor-server](services/anchor-server.md): TechCoop Connect backend: app API, admin API, Zalo channels and notifications.
- [TechCoop Connect mobile app](services/techcoop-connect-app.md): customer-facing mobile app and the Zalo webhook proxy.
- [zalo-admin](services/zalo-admin.md): staff console for TechCoop Connect, over anchor-server's admin API.
- [cerify](services/cerify.md): multi-tenant supply-chain, QC and traceability platform used by external customers; includes qc-app.
- [farmnet](services/farmnet.md): Odoo ERP for Vietnam domestic trade; owns domestic orders.
- [farmlink](services/farmlink.md): Odoo core banking: lending, accounts, execution of disbursements and repayments.
- [farmgate](services/farmgate.md): Odoo engine and web app for cross-border trade; owns cross-border orders.
- [bank-service](services/bank-service.md): bank integrations and virtual accounts underneath FarmLink, plus bank-dashboard.
- [invoice-service](services/invoice-service.md): collects and verifies e-invoices issued to TechCoop companies.
- [ai-service](services/ai-service.md): stateless AI capabilities (document extraction, photo quality) behind gRPC.
- [groot](services/groot.md): company assistant in Slack, routing questions to domain agents.
- [frappe](services/frappe.md): People and internal operations on Frappe Cloud: HR, expenses, CDO, sales partners, CRM3S, LMS.
- [datawarehouse](services/datawarehouse.md): company-wide reporting: dbt, Superset, Databricks.
- [bizapp_next](services/bizapp-next.md): shared UI workspace and packages for internal web apps (FarmHub, zalo-admin, bank-dashboard).

Small supporting pieces:

- **vng-proxy:** pass-through for Zalo APIs that require a Vietnamese IP. No logic.
- **shared (`tc-api:services/shared`):** Go libraries for logging, telemetry and
  the Service Bus client. No business, auth or identity logic.
- **workflow-automation:** n8n workflows (deploy automation, alerts, chat tools
  that read revenue, orders, DPD and customers through tc-api).

## Shared domains: who is authoritative

| Concept | Owner | Others |
|---|---|---|
| Customer / partner | **tc-services owns the master list** (TechCoop's own business). Cerify workspaces own their customers, except the FarmGate-managed Cerify workspace: its companies follow the tc-services master list through FarmGate; FarmGate-owned fields are locked in Cerify. | Each system may keep its own additional data about a customer (FarmNet and FarmGate `res.partner` fields, FarmLink credit profile, Anchor app data) but not a competing master. |
| Sale and trade orders | **FarmNet** owns Vietnam domestic trade orders; **FarmGate** owns cross-border trade orders. | tc-services and anchor-server hold views or references, not the order of record. |
| Disbursements and payment requests | **Record:** the system that owns the order (FarmNet for domestic, FarmGate for cross-border), always linked to that order. **Execution:** FarmLink, as core banking. | FarmNet and FarmLink keep domestic records in sync. FarmGate does not go through FarmLink yet (Known deviations). |
| Credit, scoring, order risk | **tc-services.** No local fallback anywhere. | FarmLink and FarmGate call it. |
| Company org and employees | **tc-services** owns company org and employee records. | Frappe owns HR data about each employee and syncs the needed parts to tc-services. |
| Login and authorization | **Each service** owns its own login and RBAC. | No shared identity provider is intended. |
| Product, category, HS code | **tc-services owns the master list.** Cerify workspaces own their own products, except the FarmGate-managed workspace: its products follow tc-services' master list through FarmGate; FarmGate-owned fields are locked in Cerify. | Each system may keep its own additional product data, as with customers. |
| Revenue, AR, DPD metrics | No single owner. | Warehouse and application numbers should match; a difference is a defect to fix, not two valid answers. |

## Integration patterns in use

- **Synchronous:** gRPC with mutual TLS to tc-services; HTTP/JSON for app APIs
  (OpenAPI specs above); Odoo RPC between FarmNet and FarmLink.
- **Asynchronous:** Azure Service Bus topics `customer-events`, `user-events`,
  `order-events`, `document-events`, FarmGate's id-only change events for the
  planned FarmGate → Cerify sync
  (`tc-api:services/farmgate/docs/farmgate-sync-events.md`), and the anchor
  webhook queue
  (`infra:terraform/environments/azure-prod/servicebus.tf`). Used to announce
  that something happened to whichever systems react to it; a system that needs
  another to act calls that system's API directly when one exists.
- **Files: Azure Blob Storage.** Every service reaches Blob through its own
  object-storage port (`ObjectStorage` in tc-services, `objstore` in FarmHub,
  `ObjectStorageClient` in anchor-server); the S3-style bucket and key names in
  that code are kept from the AWS era and map to container and blob name.
  - **Files never pass through the Go and GraphQL APIs.** tc-services, FarmHub,
    anchor-server and Cerify issue short-lived pre-signed (SAS) URLs and the
    client uploads or downloads directly. tc-services then checks what arrived
    (size, leading bytes) before accepting it
    (`tc-api:services/tc-services/internal/document/domain/storage.go`).
  - **Customer documents belong to tc-services' Document service** (container
    `tc-document-service`): KYC files, registrations, contracts. anchor-server
    and other products create and read them through the Document gRPC contract,
    not by writing to that container; ai-service receives SAS URLs to read a
    document for extraction and stores nothing. Document changes are announced
    on `document-events`.
  - **Each system's own files stay in its own container:** FarmHub uploads,
    anchor-server app files, Cerify workspace files. One system does not read
    another's container; it asks the owner.
  - **The Odoo apps are different.** FarmNet stores attachments in VNG vStorage,
    an S3-compatible store in Vietnam (`tc-api:services/farmnet/src/attachment_vstorage`,
    `base_attachment_object_storage`); FarmLink and FarmGate keep the Odoo
    filestore on a local volume. In all three, files go through the Odoo server,
    not through signed URLs. Their use of Blob is limited to database backups,
    CI dumps and build artifacts.
  - **Containers are declared in Terraform**
    (`infra:terraform/environments/azure-prod/storage.tf`, `cerify-storage.tf`)
    and are private. The preferred access model is Cerify's: one identity per
    service and environment, scoped to its own container, signing
    user-delegation SAS URLs, with no account key in the app. A service that
    holds a storage account key or connection string can reach every container
    in that account.
  - **Tenant files (Cerify)** are keyed by workspace and checked against the
    requesting workspace before they are served; see `services/cerify.md`.
  - **Also on Blob, outside the application flow:** the data warehouse's Delta
    export to Azure Data Lake (read by Databricks) and encrypted backups in a
    separate storage account.
- **Database reads across owners:** only tc-services may read another system's
  database (it reads FarmGate's). The data warehouse may also read other systems'
  databases, read-only and for reporting only. Everyone else uses a contract.
- **External:** NetSuite, banks, Zalo, Firebase, Slack, Gemini, Viettel and VNPT
  e-invoicing.

## Runtime

Where each system runs (hosts, domains, environments, data stores) is maintained
in `infra:docs/cloud-setup.md` and `infra:docs/deployment-operations.md`; this map
does not repeat it. In short: production apps run on Azure VMs deployed through
Dokploy, with `techcoop-db1` (managed Postgres) holding most product databases;
Groot runs on AWS; Frappe on Frappe Cloud.

## Planned integrations

Agreed next steps. A change in these areas should move toward them.

- **FarmGate and FarmLink.** FarmGate will request cross-border payments and
  disbursements from FarmLink, as FarmNet does for domestic trade, instead of
  handling money movement itself.
- **FarmGate and Cerify.** The planned integration covers one FarmGate-managed
  Cerify workspace. FarmGate will push partners and products to tc-services
  and publish an id-only master-data event only after each push succeeds. For
  orders it publishes an id-only event from its outbox; tc-services reads the
  order from FarmGate's database. Cerify subscribes and reads current state
  through tc-services; it never writes back. FarmGate-owned fields are locked
  in Cerify, and other workspaces stay independent. The integration goes
  through contracts, not shared databases (`cerify/cmd/merge-farmgate` is an
