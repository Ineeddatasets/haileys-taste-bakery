# Hailey's Taste Bakery

All four roles from the architecture diagram: the public site and customer storefront, plus the cashier, store staff and manager consoles. Built as a translation of [waabi.ai](https://waabi.ai) into a bakery.

## Running it

The frontend runs against the FastAPI + MySQL backend in [backend/](backend/README.md). Start that first (MySQL, seed, uvicorn on port 8000), then:

```bash
npm install && npm run dev
```

Opens on http://localhost:5178. To run the frontend alone with in-browser mock data, set `VITE_USE_MOCK=true` in `.env`.

To put the whole system online, see [Deploying](backend/README.md#deploying). On Render with a TiDB Cloud database, [render.yaml](render.yaml) sets everything up as a Blueprint; on any Docker server, `cd deploy`, fill in `.env`, then `docker compose up -d --build`.

## The four roles

Each role lands on its own page. Accounts sign in with the role on their record, and suspended staff are refused. The [backend README](backend/README.md#demo-accounts) lists the seeded accounts. The sign-in page is a plain email and password form. Its demo account cards only appear when `VITE_SHOW_DEMO_ACCOUNTS=true`, for a demo server; the seeded accounts and their password are listed in the backend README. Public sign-up only creates customer accounts. Anyone can browse and fill a cart, but checkout needs a customer account: guests are sent to sign in, and come back to checkout with their cart intact.

The site opens on its own landing page at `/`, separate from the customer storefront, which starts at `/shop`. Signed-in customers land on `/home`: what is out of the oven right now, the live status of an order in progress, their last order to repeat in one tap, their most-ordered item, and how pickup works.

Customers do not choose a time at checkout. Store staff set each order's pickup or delivery time from the prep queue, and the manager can from the dashboard. The customer gets the time by email and text and sees it on their order page.

| Role | Lands on | Covers |
|---|---|---|
| Customer | `/home` | A personal home page, plus browsing, ordering and tracking |
| Cashier | `/pos` | Process sales, payments, receipts |
| Store staff | `/staff` | Manage inventory, update stock, prepare orders |
| Manager | `/admin` | Dashboard, reports and analytics, manage employees |

Managers can also open the cashier and staff consoles. [RequireRole](src/components/auth/RequireRole.jsx) gates each route: signed out sends you to sign-in and returns you afterwards; the wrong role gets an explanation rather than a silent redirect.

The public site keeps the floating pill nav and Lenis smooth scroll. The consoles drop both for a fixed ink rail, because they are tools people stand in front of for a whole shift and hijacked scrolling gets in the way of long tables.

## Stack

React 19, Vite 8, Tailwind 4 (CSS-first, no config file), Motion 13, Lenis 1.3, React Router 7.

## Design system

Structure and metrics are lifted from the reference site and measured from its live CSS. The palette is re-pitched from cold industrial to oven-warm. Everything lives in an `@theme` block in [index.css](src/index.css).

| | Reference | Here |
|---|---|---|
| Display type | 150px / 0.85 / -0.043em | same metrics, fluid via `clamp()` |
| Ink | `#191818` | `#1B1512` espresso |
| Ground | `#E8E6E3` | `#F4EFE6` warm cream |
| Accent | `#FF2C6B` | `#C8452F` baked crust |
| Section rhythm | 120px | `--spacing-band` |
| Card radius | 12px | `--radius-card` |

Type is Schibsted Grotesk for display and interface, with Instrument Serif italic on a single emphasised word per headline. That one substitution is what keeps a cold grotesque from reading as a tech company.

## Photography and artwork

Products carry real photographs from Unsplash, requested from `images.unsplash.com` at the size each surface needs. That is the one external dependency in the build: no key, no SDK, but the images do come from a third-party CDN, so an offline demo will not have them.

Which is why the hand-drawn art is still here. [ProductImage](src/components/art/ProductImage.jsx) layers the photo directly over the matching illustration, in CSS rather than through a `load` handler. An image that has not arrived paints nothing, so the drawing below simply shows through, and a blocked CDN degrades to the illustrated look instead of to grey boxes. Swapping `photo` out of a product in [products.js](src/api/mock/products.js) falls back the same way.

Each photo was checked by eye rather than trusted from its caption. Unsplash's auto-generated alt text put a street scene under "purple cake" and a lightning bolt under "eclair", so every one of the eighteen was rendered and reviewed before it shipped.

The authored vector art underneath:

- [PastryArt](src/components/art/PastryArt.jsx) renders twelve pastry shapes from one geometry set, re-coloured by eight palettes, so eighteen products do not mean eighteen drawings.
- [HeroScene](src/components/art/HeroScene.jsx) layers a gradient mesh, drifting colour blobs, rising steam, a wheat horizon, and pastry forms across four parallax planes.
- [GrainOverlay](src/components/art/GrainOverlay.jsx) is a turbulence layer that stops large flat cream fields from looking like default CSS.

## The backend connection

`.env` settings, all optional:

```
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_MOCK=false
VITE_SHOW_DEMO_ACCOUNTS=false
```

`VITE_SHOW_DEMO_ACCOUNTS=true` shows the demo account cards and their shared password on the sign-in page. It is off unless set, so a live shop never advertises a manager login. The Docker build turns it on only with `SEED_DEMO=true`.

`npm run preview` serves a production build the way the deployed site works, with `/api` forwarded to the backend on port 8000. Build it with `VITE_API_BASE_URL=/api` to try that.

[endpoints.js](src/api/endpoints.js) holds the route map. [client.js](src/api/client.js) is a fetch wrapper that attaches the JWT bearer token, normalises FastAPI's error shapes, and signs the visitor out when a token expires. [api/index.js](src/api/index.js) exposes one `api` object. With `VITE_USE_MOCK=true` it swaps in [mock/server.js](src/api/mock/server.js), which returns the same shapes. The full route list is in the [backend README](backend/README.md#endpoints).

Prices are integers in centavos. `formatPrice` in [cn.js](src/lib/cn.js) renders them as pesos; change it there if the currency is wrong.

## Motion

Lenis drives smooth scrolling. Reveals are a short rise plus a fade on a stagger, headlines clip-reveal per word, primary buttons pull toward the cursor, and the process timeline draws its spine from scroll progress.

Every one of these checks `prefers-reduced-motion` through [useReducedMotion](src/lib/useReducedMotion.js) and renders its finished state instead. A global CSS block clamps any remaining durations.

Three deliberate constraints, all learned the hard way during the build:

- Route changes and the checkout stepper are **not** wrapped in `AnimatePresence`. Its `mode="wait"` gates mounting the next view on the previous one's exit animation, so a stalled animation can strand the user on the wrong page. Both are keyed and animate in only.
- Overlays that own their own dismissal (cart drawer, mobile sheet, console drawer) do keep exit animations, since a stall there cannot block the rest of the page.
- Lists where a stale copy would be *wrong* rather than just ugly, the prep queue columns and the point-of-sale ticket above all, mount and unmount immediately. A ticket showing in two columns at once is worse on a prep board than no fade at all.

## Charts

Chart colour is computed, not picked. The five category hues in [tokens.js](src/components/charts/tokens.js) were run through a palette validator against the chart surface and pass all six checks clean, including colourblind separation under simulated protanopia and deuteranopia. Re-run it before changing any value there.

The forms follow from what each number has to do. Real-time sales are stat tiles rather than a one-bar chart. Revenue by day is a single-hue column chart, because height already carries the magnitude. Top products uses one hue for every bar rather than a value ramp, which would spend the identity channel re-encoding bar length. Category share is a stacked bar with a legend, direct labels where a segment can hold them, and a table view for anyone the colours fail. Status colours are reserved for state and always ship with an icon and a word.

## Accessibility

Skip link, semantic landmarks, focus trap and Escape handling in the cart drawer and mobile sheet, labelled fields with inline validation wired through `aria-describedby`, visible focus rings tuned for the cream ground, and a `clamp()` type scale that takes the 150px display down to 52px on a 375px screen without horizontal overflow.
