# Admin

Vite + React + TypeScript template. The previous Create React App is in `legacy/` as reference and is not part of this app.

This repository is the frontend. The matching backend is [`social-club`](https://github.com/andres-fernandez-fuks/social-club), usually checked out at `../social-club`. Agent context for that split lives in [AGENTS.md](AGENTS.md).

`npm run dev` opens the dashboard at `/admin/dashboard`. Add a page by appending it to `src/app/routes.tsx`. In development, leave `VITE_API_URL` empty so the Vite server proxies `/api`, `/healthz`, and `/readyz` to `http://127.0.0.1:5000`.

The sidebar has Dashboard, Persons, Memberships, Facilities, Books, and Loans. Persons, memberships, and facilities use the matching Flask APIs. Books still use the template books API. A loan is a member signing out or buying a book; those records stay in the browser until the API has a loans resource. The dashboard charts memberships by category and status, facilities by type, and memberships started over the last seven days.

Colors live in `src/theme/palette.ts`. The MUI theme turns those roles into CSS variables, and the shell reads the same variables. Light and dark schemes share the same roles. The light scheme uses a blue top bar and a white sidebar. The dark scheme uses a navy canvas and a blue sidebar. The top bar can switch modes.

The API client lives in `src/api`. `ApiClient` owns request logic. `personsService`, `membershipsService`, `facilitiesService`, `usersService`, and `booksService` call that client for the versioned `/api/v1` resources. `healthService` calls `/healthz` and `/readyz`. List methods return the JSON array plus pagination metadata from `X-Pagination`. Failed responses throw `ApiError` with the RFC 9457 problem payload when the API sends one.

`npm install` enables the pre-commit hook. The hook formats and lints staged files, then runs the tests.

GitHub Actions runs lint, format check, test, and build on pushes and pull requests to `main`. The Node version is in `.nvmrc`. This project is MIT licensed.

```bash
npm install
npm run dev
```

| Script                 | What it does                                 |
| ---------------------- | -------------------------------------------- |
| `npm run dev`          | Start the Vite dev server                    |
| `npm run build`        | Typecheck and build for production           |
| `npm run lint`         | Run Oxlint, including type-aware rules       |
| `npm run format`       | Format files with Oxfmt                      |
| `npm run format:check` | Check formatting without writing files       |
| `npm run test`         | Run the shell, API, loan, and contrast tests |
| `npm run preview`      | Serve the production build                   |
