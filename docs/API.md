# API Overview

Base URL:

```text
http://localhost:3000/api
```

Use:

```http
Authorization: Bearer <jwt>
```

for every endpoint except `POST /auth/login` and `GET /health`.

## Auth

- `POST /auth/login`
- `GET /auth/me`

## Dashboard

- `GET /dashboard`

## Employees

Admin only.

- `GET /employees`
- `POST /employees`
- `GET /employees/:id`
- `PUT /employees/:id`
- `PATCH /employees/:id/disable`
- `PATCH /employees/:id/reset-password`

## Products

Authenticated users can read products. Admins manage them.

- `GET /products`
- `POST /products`
- `GET /products/:id`
- `PUT /products/:id`
- `PATCH /products/:id/disable`
- `POST /products/:id/image`

## Customers

- `GET /customers`
- `POST /customers`
- `GET /customers/:id`
- `GET /customers/:id/history`
- `PUT /customers/:id`
- `DELETE /customers/:id` admin only

## Sales

- `GET /sales`
- `POST /sales`
- `GET /sales/:id`
- `GET /sales/:id/invoice`
- `POST /sales/:id/return` admin only

Sale creation validates stock and deducts inventory in a transaction. Returning a sale restores stock and writes movement/audit records.

## Orders

- `GET /orders`
- `POST /orders`
- `GET /orders/:id`
- `PUT /orders/:id`
- `PATCH /orders/:id/status`

Statuses:

```text
pending, confirmed, shipped, delivered, returned, cancelled
```

Confirmed, shipped, and delivered orders reserve/deduct stock. Returned and cancelled orders release applied stock.

## Inventory

- `GET /inventory/movements`
- `GET /inventory/low-stock`
- `POST /inventory/adjustments` admin only

## Reports

Admin only.

- `GET /reports/daily_sales`
- `GET /reports/monthly_sales`
- `GET /reports/top_products`
- `GET /reports/employee_performance`
- `GET /reports/inventory`
- `GET /reports/returned_sales`
- `GET /reports/revenue`

Query options:

```text
start_date=YYYY-MM-DD
end_date=YYYY-MM-DD
format=csv
```

## Settings

- `GET /settings`
- `PUT /settings` admin only

## Backups

Admin only.

- `GET /backups`
- `POST /backups`
- `POST /backups/restore`
