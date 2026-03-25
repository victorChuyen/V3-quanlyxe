# FleetPro V3 — Architecture (1-ONLINE, Multi-tenant)

## Overview

- Backend: Google Apps Script Web App (`backend-gas.js`).
- Storage: Google Sheets theo mô hình hybrid bridge/silo.
- Frontend bridge: `src/services/googleSheetsService.ts`.
- Runtime tenant state: `src/contexts/TenantContext.tsx`.

## Core runtime flow

1. Frontend gửi request kèm `tenant_id` (domain hoặc tenant key).
2. `resolveTenantContext()` đọc `Tenants` để xác định tenant active.
3. Router quyết định target spreadsheet:
   - bridge sheet cho metadata (`Tenants`, `FeatureFlags`, `PlanLimits`, `AuditLog`)
   - silo sheet theo `Tenants.spreadsheet_id` cho dữ liệu vận hành (`trips`, `expenses`, `maintenance`)
4. CRUD handler áp dụng tenant guard trước khi truy cập row.
5. Mọi mutation ghi `AuditLog` với before/after snapshot rút gọn.

## Data isolation strategy

- Bridge shared: cấu hình hệ thống và metadata.
- Row-isolated shared: `vehicles`, `drivers`, `customers`, `routes` (lọc theo `tenant_id`).
- Silo: `trips`, `expenses`, `maintenance` (sheet riêng theo tenant khi cần scale/secure).

## Security + authorization

- `ADMIN_TOKEN` cho admin endpoint (`setSpreadsheetId`).
- `API_KEYS` hỗ trợ role + tenant scope (`token:role:tenant_scope:subject`).
- Role chuẩn: `admin_global`, `admin_tenant`, `editor_tenant`, `user_tenant`.
- Guard cứng:
  - từ chối tenant không hợp lệ
  - từ chối thao tác cross-tenant
  - cưỡng chế uniqueness theo tenant qua `upsert` key.

## Business guard

- `closeTrip` có integrity check: tổng `expenses` > 120% `Cước vận chuyển` thì reject nếu không `forceOverride=true`.

## Enum normalization strategy

Normalization policy (shared across docs): persistence may contain runtime VN labels, but integrations and reporting must normalize to canonical values.

- Canonical enum set dùng cho tài liệu hợp đồng và QA parity:
  - Tenant status: `active|trial|pilot`
  - Trip status: `draft|confirmed|closed`
- Runtime Apps Script hiện ghi trực tiếp trip status theo nhãn VN:
  - `Mới`, `Đã xác nhận`, `Đã đóng`
- Tầng integration/frontend phải hỗ trợ alias mapping:
  - `Mới` -> `draft`, `Đã xác nhận` -> `confirmed`, `Đã đóng`/`completed` -> `closed`
- Mục tiêu trung hạn: giữ backward compatibility cho dữ liệu cũ nhưng chuẩn hóa báo cáo theo canonical values.

## QA and release gate architecture

- 2-tenant smoke bắt buộc (Tenant A/B).
- Ma trận test gồm isolation, auth scope, business flow, fallback behavior.
- Release gate: `0` critical leak + `0` auth bypass + pass full closeTrip flow.

## Operational constraints

- Online runtime isolation is mandatory: all running online code stays under `d:/AI-KILLS/V3-quanlyxe/1-ONLINE`.
- Offline tree is reference-only (mapping/spec), không import runtime trực tiếp.

## Blog main menu information architecture (SEO)

- Main menu taxonomy cho Blog được chuẩn hóa theo intent ngành vận tải, tham chiếu pattern: vấn đề -> chức năng -> lợi ích -> CTA.
- Cấu hình dùng lại cho frontend:
  - `src/config/blogMainMenu.ts`
- Quy chuẩn triển khai và SEO guideline:
  - `docs/BLOG_MENU_GUIDE.md`
