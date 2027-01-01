# Agent context

This repository is the **frontend** for the Social & Sports Club Management Platform.

The matching **backend** is a separate repository:

|                  |                                                                       |
| ---------------- | --------------------------------------------------------------------- |
| Local path       | `C:\Users\Andy\Documents\GitHub\social-club`                          |
| Sibling checkout | `../social-club` when both repos live under the same parent directory |
| GitHub           | `https://github.com/andres-fernandez-fuks/social-club`                |

This repo (`social-club-fe`) is the UI. `social-club` is the API and database. Do not add Flask, SQLAlchemy, or other backend code here. Do not add a second frontend in the backend repo unless asked.

## Read the backend before API or product work

When a change touches API contracts, domain models, auth, membership, or product behavior, read these files in the backend repo:

1. `AGENTS.md` — backend working rules
2. `PRODUCT.md` — intended product, domain rules, roadmap, and open decisions
3. `README.md` — how to run the API, endpoints, pagination, and error format

Treat `PRODUCT.md` as the product source of truth. The current UI is still an admin template over placeholder library resources.

## How the two apps connect

The backend serves a Flask REST API on `http://127.0.0.1:5000`.

| Surface    | URL                                |
| ---------- | ---------------------------------- |
| API        | `http://127.0.0.1:5000/api/v1`     |
| Swagger UI | `http://127.0.0.1:5000/swagger-ui` |
| Liveness   | `http://127.0.0.1:5000/healthz`    |
| Readiness  | `http://127.0.0.1:5000/readyz`     |

In development, leave `VITE_API_URL` empty. Vite then proxies `/api`, `/healthz`, and `/readyz` to `http://127.0.0.1:5000` (see `vite.config.ts`). The API client lives in `src/api`.

If the browser calls the API origin directly, the backend `CORS_ORIGINS` value must include that frontend origin. The backend default is `http://localhost:3000`.

Start the backend from `social-club` (`docker compose up --build` or the local uv setup in its README), then start this app with `npm run dev`.

## Current API mapping

The admin UI talks to these backend resources:

- Persons → `/api/v1/persons`
- Memberships → `/api/v1/memberships`
- Facilities → `/api/v1/facilities`
- Bookings → `/api/v1/bookings`
- Facility prices → `/api/v1/facility-prices`

Facility prices are catalog windows keyed by membership category and facility type. `GET /api/v1/facility-prices/?current=true` returns the open price for each pair. Creating a price with `POST /api/v1/facility-prices/` closes the previous open window. There is no update or delete endpoint; a price change is a new window.

List endpoints return a JSON array. Pagination metadata is in the `X-Pagination` header. Errors use RFC 9457 Problem Details (`application/problem+json`). Match those contracts when adding or changing API calls.

List endpoints accept model-field filters and `sort`. A bare field name is equality (`status=confirmed`). Lookups use `field__ne`, `field__gt`, `field__gte`, `field__lt`, `field__lte`, and `field__isnull`. `sort` is a field name, a leading `-` for descending, or a comma-separated list (`sort=-start_at`). `page` starts at 1. The Bookings page requests `page_size=20` and keeps filtering, sorting, and pagination on the server.

## Working rules

- Keep this repo a Vite + React + TypeScript admin UI. Follow existing patterns in `src/api`, `src/app/routes.tsx`, and `src/theme`.
- `legacy/` is the previous Create React App. It is reference only and is not part of this app.
- Do not invent backend fields, endpoints, or persistence. If the UI needs data the API does not provide, check the backend repo first.
- Admin CRUD for persons, memberships, facilities, and prices lives in `src/pages`. Keep enum values aligned with the backend models.
- Reservation conflicts, membership history, and similar integrity rules belong in the backend, not only in UI checks.
- Single club vs multi-tenant SaaS is undecided in the backend. Ask before designing tenancy, auth, or the top-level data model around either choice.
- Generic facility photos are frontend assets keyed by `facility_type`. Store them in `src/assets/facilities/` and look them up through `facilityTypePhotos` in `src/club/facilityPhotos.ts`. Do not add photo fields, uploads, or storage to the backend for these category images. Per-facility photos of a specific court would be a different feature.
- This admin UI is for desktop. Do not add device or mobile layout work, checks, or tests unless asked.
