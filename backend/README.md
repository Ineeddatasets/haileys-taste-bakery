# Hailey's Taste Bakery — Backend

The FastAPI service from the architecture diagram: authentication, order processing, inventory, sales, and reports, stored in MySQL. The React app in the parent folder talks to it by default.

## Running it locally

The API expects MySQL on `127.0.0.1:3306`. XAMPP's MariaDB works as it comes: user `root`, no password. Start MySQL from the XAMPP control panel first.

```bash
python -m venv .venv
.venv/Scripts/pip install -r requirements-dev.txt
.venv/Scripts/python -m app.seed
.venv/Scripts/uvicorn app.main:app --reload --port 8000
```

- The seed step creates the `haileys_bakery` database if it is missing, then fills it. Other databases on the server are left alone.
- `python -m app.seed --reset` drops and rebuilds the tables. Stop the API first, or MySQL may wait on its open connections.
- `python -m app.seed --catalogue-only` loads the menu and pantry without any demo accounts, sales or orders.
- Interactive docs are at http://localhost:8000/docs, and `GET /health` reports whether the database answers.

Then start the frontend from the parent folder with `npm run dev`. It calls `http://localhost:8000` unless `VITE_API_BASE_URL` says otherwise. `VITE_USE_MOCK=true` runs it with no backend at all.

## Demo accounts

Every seeded account uses the password `haileys2026`.

| Role | Email |
|---|---|
| Manager | hailey@haileystaste.ph |
| Cashier | rico@haileystaste.ph, mira@haileystaste.ph |
| Store staff | paolo@haileystaste.ph, bea@haileystaste.ph |
| Customer | elena.roxas@example.com |

`nico@haileystaste.ph` is seeded as suspended, so it is refused at sign-in. The seed also adds 14 days of counter sales and five open orders, which give the dashboard and prep queue real data.

Never load these on a live site. Anyone who has read this file could sign in as the manager.

## Tests

```bash
.venv/Scripts/python -m pytest
```

The tests run against in-memory SQLite, with the shop clock fixed at 10:00 AM Manila time, so they never touch MySQL. There are 62 of them:

- `test_api.py` covers each module on its own:
  - sign-in and roles
  - prices and stock
  - scheduling pickups and deliveries
  - the order status flow
  - VAT and change at the till
  - stock alerts
  - report exports
  - employee rules
- `test_integration.py` covers how the modules work together:
  - emails sent only after an order saves, even through a mail outage
  - cancellation emails
  - profile updates from checkout
  - ingredient alerts
  - the customers report
- It also covers the deployment safeguards:
  - the sign-in lockout
  - refusing the default secret in production
  - hiding internal errors
  - the startup script

## How the modules connect

```
              Authentication (JWT, roles, sign-in lockout)
                               │ guards every route
    ┌──────────────┬───────────┴──┬──────────────┬──────────────┐
 Products ──► Order processing ──► Sales ──► Report generation  Employees
    │            │      │          ▲                ▲              │
    │            │      └──────────┘ a completed    │              │
    ▼            ▼        order becomes a sale      │              │
 Inventory ◄─────┘ takes stock on order,            │              │
    │              returns it on cancel             │              │
    │                                               │              │
    └───────► Notifications (email, SMS) ◄──────────┴──────────────┘
              stock and ingredient alerts, order emails and texts, staff welcome
```

- **Orders → Inventory:** placing an order takes the stock it needs, counted in pieces. A box of 6 takes six. Cancelling puts the stock back, and every change is written to `stock_movements` with who made it.
- **Orders → Sales:** an order handed over becomes an online sale beside the counter sales. Stepping it back from complete removes that sale.
- **Orders → Customers:** a signed-in customer has one profile. Checkout saves their latest phone number and delivery address to it, and copies the phone to the account if the account had none. Confirmations always go to the account's email.
- **Sales, Orders, Customers → Reports:**
  - the dashboard shows today's sales, top sellers, stock and open orders
  - there are sales, products, inventory and customers reports
  - every report is exportable as CSV, Excel or PDF
  - each view and export is recorded in `reports`
- **Everything → Notifications:** customers get an email confirming each order, an email and a text when staff set or change its time, an email if it is cancelled, and a text when it is ready or out for delivery. Managers get an email when a product or ingredient first runs low, and new hires get a welcome email.
- **Employees → Authentication:** suspending someone ends their sessions on their next request. A role change takes effect at once, because roles are read from the database rather than trusted from the token.

### How messages are sent

Each email or text is written to the `notifications` table in the same transaction as the change that caused it. It is sent in the background only once that transaction commits. As a result:

- A request never waits on a slow mail server.
- An order that fails to save never sends a confirmation.
- A mail outage never undoes an order. The message is marked `failed`, with the error.
- Messages left queued by a restart are sent when the API starts again.
- Several workers never send the same message twice.

With no SMTP or SMS provider configured, messages are marked `logged` instead of sent. Managers can read them all at the bottom of the Reports page.

## Configuration

Settings come from environment variables or `backend/.env`. See [.env.example](.env.example). Everything has a working local default.

`ENVIRONMENT=production` turns on the safeguards for a live server:

- It refuses to start unless `JWT_SECRET` is a random value of at least 32 characters.
- It hides `/docs` and the OpenAPI schema. Set `ENABLE_DOCS=true` to keep them.
- It leaves table creation to `python -m app.prestart`, so several workers never race to create the same table.
- It adds `Strict-Transport-Security`.

These protections are always on:

- Sign-in locks out an address for 15 minutes after 5 wrong passwords. A single network client gets 20. See `LOGIN_ATTEMPTS` and `LOGIN_WINDOW_MINUTES`.
- Every response carries `nosniff`, `X-Frame-Options: DENY` and `Cache-Control: no-store`.
- An unexpected error is logged in full for you, while the visitor sees a plain sentence, never a stack trace.
- Passwords are limited to 72 bytes, since bcrypt ignores anything after that.
- Report exports neutralise cells that start with `=`, `+`, `-` or `@`, so a customer name cannot run as a formula in Excel.

## Deploying

The [deploy/](../deploy) folder runs the whole system on any server with Docker. That's three containers: MySQL, this API, and nginx serving the built website. Nginx also forwards `/api` to the API, so the browser only ever talks to one address.

```bash
cd deploy
cp .env.example .env
docker compose up -d --build
```

Fill in `deploy/.env` first:

- `DB_PASSWORD` and `DB_ROOT_PASSWORD`. Use letters and digits only.
- `JWT_SECRET`. Generate one with `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
- `PUBLIC_URL`
- `INITIAL_MANAGER_EMAIL` and `INITIAL_MANAGER_PASSWORD`. This first manager is created on the first start. Sign in with it and hire the rest of the team from the Employees page.
- `SMTP_*` and `SMS_*`, if the shop has a mail server or SMS gateway.

Each time the API container starts, it runs `python -m app.prestart` before the workers:

1. It waits for the database.
2. It creates any missing tables. Existing data is never touched.
3. It loads the menu and pantry on a fresh database.
4. It creates the first manager.

It is safe to run on every deploy.

`SEED_DEMO=true` loads the demo accounts and data instead, and shows the demo cards on the sign-in page. Use it only for a demo server. Otherwise the sign-in page never shows them.

### On Render with TiDB Cloud

[render.yaml](../render.yaml) at the repository root sets up two Render services:

- **`haileys-api`:** the FastAPI backend, as a Python web service on the free plan.
- **`haileys-web`:** the website, as a static site. It forwards `/api` to the backend, so the browser talks to one address.

The database is a TiDB Cloud Starter instance. TiDB speaks MySQL, so the code is the same as with XAMPP. The app turns on encrypted, certificate-checked connections automatically for TiDB addresses, which TiDB requires.

1. **Create the database.** In TiDB Cloud, create a Starter instance, choosing a region near your Render region. Click **Connect**, pick **SQLAlchemy** or **General**, and generate a password. Note the host, the user (it has a prefix, like `2aB3cD.root`) and the password.
2. **Build the connection string** from those, using `haileys_bakery` as the database name. The startup step creates it on first boot.
   ```
   mysql+pymysql://2aB3cD.root:PASSWORD@gateway01.REGION.prod.aws.tidbcloud.com:4000/haileys_bakery?charset=utf8mb4
   ```
   If the password contains `@`, `:`, `/` or `#`, URL-encode those characters, or generate a new password.
3. **Push this project to GitHub**, then in Render choose **New > Blueprint** and select the repository.
4. **Fill in what Render asks for:**
   - `DATABASE_URL` is the string from step 2.
   - `INITIAL_MANAGER_EMAIL` and `INITIAL_MANAGER_PASSWORD` are your first manager account; use 8 or more characters for the password.
   - Leave the email and SMS settings blank until you have providers.
   - `JWT_SECRET` is generated by Render.
5. **Check the API's address.** If Render gives the API an address other than `https://haileys-api.onrender.com`, update the `/api/*` rewrite under the website's **Redirects/Rewrites** in Render, and in `render.yaml`.
6. **Open the website's `onrender.com` address** and sign in as the manager. Then hire the team from the Employees page.

Each time the API starts, it runs the startup step: it creates any missing tables and loads the menu, all without touching existing data.

**Things to know on the free plans:**

- **Slow first visit.** Render puts a free API to sleep after about 15 minutes without visits. The first visit after that takes up to a minute while it wakes. A paid instance stays awake.
- **Messages after a restart.** Emails queued when the API goes to sleep are sent when it next starts.
- **TiDB's free tier** has monthly usage limits that a small shop is unlikely to reach. TiDB Cloud backs the database up automatically.
- **Sign-in lockout.** Because the sign-in lockout lives in memory, a sleeping or restarted API forgets recent failed attempts.

### Without Docker

Any host that runs Python 3.13 and MySQL will do:

```bash
pip install -r requirements.txt
ENVIRONMENT=production JWT_SECRET=... DATABASE_URL=... python -m app.prestart
ENVIRONMENT=production JWT_SECRET=... DATABASE_URL=... uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2 --proxy-headers
```

Build the website with `VITE_API_BASE_URL` set to wherever the API is reachable, using `npm run build` in the parent folder. Then serve `dist/` with any web server that sends unknown paths to `index.html`. [deploy/nginx.conf](../deploy/nginx.conf) shows how. Add the site's address to `CORS_ORIGINS` if the site and API are on different domains.

### Admin tasks on the server

```bash
python -m app.manage create-manager --email owner@example.com --name "Hailey Marquez"
python -m app.manage reset-password --email rico@example.com
python -m app.manage list-staff
```

In Docker, prefix each one with `docker compose exec api`. Passwords are asked for at the prompt, never typed on the command line.

### Before going live

- **HTTPS.** The containers serve plain HTTP on port 80. Put them behind something that adds HTTPS, such as your host's load balancer, Cloudflare or Caddy. Sign-in tokens should never cross the internet unencrypted.
- **Backups.** With Docker Compose, the database lives in the `db-data` Docker volume. Back it up regularly, for example `docker compose exec db mysqldump -u root -p haileys_bakery > backup.sql`.
- **Schema changes.** Startup creates missing tables but never alters existing ones. If a later version adds a column to an existing table, apply it with a migration tool such as Alembic, or by hand, before deploying.
- **The sign-in lockout counts per worker.** It lives in each worker's memory. That is enough to stop password guessing on one server. Several servers behind a load balancer would move it to a shared store such as Redis.

## How it is organised

```
app/
  main.py            app, security headers, error handlers, routers
  config.py          settings and production checks
  database.py        engine and sessions
  models.py          tables
  schemas.py         request and response shapes (camelCase on the wire)
  security.py        bcrypt passwords, JWT tokens
  deps.py            current user and role guards
  ratelimit.py       sign-in lockout
  services.py        business rules shared by the routers
  notifications.py   email and SMS, sent after commit
  routers/           auth, products, inventory, orders, sales, employees, reports
  prestart.py        one-time setup before the workers start
  manage.py          admin command line
  seed.py            the menu, the pantry and demo data
Dockerfile           the API image
```

### Tables

These are the tables from the diagram:

- `users`
- `customers`
- `products`
- `inventory`, stored as the `stock` column on products plus a `stock_movements` ledger
- `orders`
- `sales`
- `reports`

Supporting tables: `product_sizes`, `order_items`, `sale_items`, `ingredients`, `notifications`.

## Endpoints

| Area | Routes | Who |
|---|---|---|
| Auth | `POST /auth/login`, `POST /auth/register`, `GET /auth/me`, `POST /auth/logout` | anyone; `me` needs a token |
| Products | `GET /products`, `GET /products/{slug}` | anyone |
| | `GET /products/manage`, `POST /products`, `PATCH /products/{id}` | manager |
| Orders | `POST /orders` | signed-in customers only |
| | `GET /orders/{ref}` | the customer who placed it, or any staff member |
| | `GET /orders`, `POST /orders/{ref}/cancel` | the customer who placed it |
| | `GET /orders/queue`, `PATCH /orders/{ref}/status`, `PATCH /orders/{ref}/schedule` | store staff, manager |
| Inventory | `GET /inventory`, `POST /inventory/{id}/adjust`, `PUT /inventory/{id}`, `POST /inventory/{id}/restock`, `GET /inventory/ingredients`, `POST /inventory/ingredients/{id}/adjust` | store staff, manager |
| Sales | `POST /sales`, `GET /sales`, `GET /sales/{ref}` | cashier, manager |
| Employees | `GET /employees`, `POST /employees`, `PATCH /employees/{id}` | manager |
| Reports | `GET /reports/dashboard`, `GET /reports/{sales\|products\|inventory\|customers}`, `GET /reports/{kind}/export?format=csv\|xlsx\|pdf`, `GET /reports/notifications/recent` | manager |
| Health | `GET /health` | anyone; 200 only when the database answers |

## Business rules

**Money and stock**

- Money is stored in whole centavos, never floats.
- The till accepts only the discounts it offers: none, 5%, 10% or 20%.
- Prices include 12% VAT.
- Delivery costs ₱80, and is free on orders of ₱1,000 or more.
- The server prices every order from the database and ignores any totals the browser sends.
- Stock is counted in single pieces. A box of 6 takes six, and an order that would oversell is refused.
- Managers get an email once, when a product or ingredient first drops to half its par level. It goes to `MANAGER_EMAIL`, or to every active manager if that is blank.

**Orders**

- Only signed-in customer accounts can place an order. Guests can browse and fill a cart, then sign in to check out.
- Customers do not pick a time at checkout. Store staff (from the prep queue) or a manager (from the dashboard) set when each order will be ready or delivered, and can change it until the order is handed over.
  - The time has to be in the future, within the next 30 days, and inside opening hours. Those are 6:00 AM to 6:00 PM by default; see `OPENING_TIME` and `CLOSING_TIME`.
  - The customer is emailed and texted each time it is set or moved, and sees it on their order page.
  - The website's scheduling form suggests 6:00 AM to 6:00 PM too. If you change the hours, change `OPENS` and `CLOSES` in `src/components/ui/ScheduleControl.jsx` to match.
- Status moves one step at a time:
  - Pickup: received → baking → ready → complete.
  - Delivery: the same, with an extra "out for delivery" step before complete.
- Customers can cancel their own order while it is still received. Staff can also cancel once it is baking. Either way the stock goes back and the customer is emailed. The email mentions a refund only if something was paid online.
- Completing an order records it as an online sale.
- An order page is visible only to the customer who placed it and to staff. It holds a name, phone and address, and order numbers are short enough to guess.

**Staff**

- A manager cannot suspend or demote themselves.
- A suspended account cannot sign in, and any token it still holds stops working.
- New hires get a welcome email. It never includes their password.
