# BlogSphere Frontend

Modern Angular frontend for **BlogSphere**, a full-stack blogging platform backed by Spring Boot, JWT authentication, and PostgreSQL.

This app is designed as a production-style SaaS blogging experience: editorial home feed, authenticated writing workflows, comments, and an ADMIN taxonomy console.

---

## Features

- JWT login / registration with route guards (`auth`, `guest`, `role`)
- Public home feed with search, category/tag filters, sorting, and pagination
- Bookmarkable filter URLs (query params)
- Post details with ownership-aware actions
- Comments: add / edit / delete own comments
- Create / edit posts (draft + publish/unpublish)
- My Posts management (drafts vs published)
- Admin dashboard for categories and tags (ADMIN only)
- Light/dark theme with persisted preference
- Toast notifications + confirmation dialogs (no `alert()` / `confirm()` for app flows except unsaved-navigation fallback)
- Responsive layout and accessibility basics (skip link, focus, Escape on dialogs)

---

## Technology stack

| Area | Choice |
|------|--------|
| Framework | Angular 19 (standalone components) |
| Language | TypeScript (strict) |
| Styling | SCSS + design tokens |
| Forms | Reactive Forms |
| HTTP | Angular `HttpClient` + functional interceptor |
| State | Signals (UI) + RxJS (HTTP streams) |
| Icons | `lucide-angular` |
| Testing | Jasmine + Karma |

Backend (separate repo/folder `blog/`):

- Java 21, Spring Boot, Spring Security (JWT), Spring Data JPA, PostgreSQL

API contracts are documented in [`../API_CONTRACTS.md`](../API_CONTRACTS.md).

---

## Prerequisites

- Node.js **20.11+** (this project was built on Node 20.12.2)
- npm 10+
- Running BlogSphere backend on `http://localhost:8080`
- PostgreSQL available to the backend (see backend `application.properties`)

---

## Installation

```bash
cd Blog-Frontend
npm install
```

---

## Environment configuration

| File | Purpose |
|------|---------|
| `src/environments/environment.development.ts` | Local `ng serve` — `apiBaseUrl: '/api'` (proxy) |
| `src/environments/environment.ts` | Production build — `apiBaseUrl: 'http://localhost:8080/api'` |
| `proxy.conf.json` | Proxies `/api` → `http://localhost:8080` during development |

**Local development recommendation:** use `npm start` so requests go through the Angular proxy. Backend CORS is also enabled for `http://localhost:4200` for direct API calls.

Do not put secrets in environment files. JWT secrets stay on the backend only.

---

## Start the Angular app

Terminal 1 — backend:

```bash
cd ../blog
# start Spring Boot (port 8080)
```

Terminal 2 — frontend:

```bash
cd Blog-Frontend
npm start
```

Open [http://localhost:4200](http://localhost:4200).

---

## Backend configuration notes

- Default API base: `http://localhost:8080/api`
- Auth: `Authorization: Bearer <jwt>`
- Registration returns `token: null` — user must log in afterward
- Create post always saves as `DRAFT`; publish via `PATCH /api/posts/{id}/publish`
- Draft posts are visible on `GET /api/posts/{id}` only to the owner
- Category/tag mutations require `ADMIN` (`ROLE_ADMIN` in JWT)

See [`../API_CONTRACTS.md`](../API_CONTRACTS.md) for full request/response shapes.

---

## Authentication flow

1. **Register** → `POST /api/auth/register` → redirect to login  
2. **Login** → `POST /api/auth/login` → store JWT + user profile  
3. **Remember me**  
   - checked → `localStorage`  
   - unchecked → `sessionStorage`  
4. **Interceptor** attaches `Bearer` token to backend API calls  
5. **401** (non-auth endpoints) clears session and redirects to login  
6. **Logout** clears token/user and navigates to login  

### Token storage trade-offs

The backend uses Bearer JWT (not HttpOnly cookies), so the SPA must store the token client-side.

- **localStorage**: survives browser restarts (Remember me)
- **sessionStorage**: cleared when the tab/session ends
- Neither is immune to XSS — mitigate with Angular sanitization, no unsafe HTML rendering of post content, and never logging tokens

---

## Application screenshots

> Placeholders — add real screenshots when preparing your portfolio.

| Screen | Path | Screenshot |
|--------|------|------------|
| Home feed | `/` | `docs/screenshots/home.png` |
| Post details | `/posts/:id` | `docs/screenshots/post-details.png` |
| Login | `/auth/login` | `docs/screenshots/login.png` |
| Create post | `/posts/new` | `docs/screenshots/create-post.png` |
| My posts | `/posts/mine` | `docs/screenshots/my-posts.png` |
| Admin | `/admin` | `docs/screenshots/admin.png` |

Create the folder if needed:

```bash
mkdir -p docs/screenshots
```

---

## Folder structure

```text
src/app/
  core/
    auth/                 # TokenService, AuthService, guards, interceptor
    models/               # DTO-aligned TypeScript interfaces
    services/             # Theme, notifications, error handling
  features/
    auth/                 # Login / register
    posts/                # Home, details, create/edit, my-posts
    comments/             # Comment form/list + CommentService
    categories/           # CategoryService
    tags/                 # TagService
    admin/                # Dashboard, manage categories/tags
    shell/                # 404 page
  layouts/                # Public, authenticated, admin shells
  shared/                 # Navbar, footer, toast, dialogs, pipes
  app.config.ts
  app.routes.ts
```

---

## Testing

Run the interactive Karma runner:

```bash
npm test
```

CI / headless:

```bash
npm run test:ci
```

### Current meaningful coverage includes

- `AuthService`, auth interceptor, auth guard
- Login / register form validation
- `PostService`, post editor validation, filter query utils
- `CommentService`, comment form validation
- `CategoryService`, `TagService`, slug helper
- `ErrorHandlerService`, excerpt pipe

---

## Build

Development:

```bash
npm run build -- --configuration=development
```

Production:

```bash
npm run build
```

Output: `dist/blogsphere/`

---

## Assumptions / known backend behaviors

1. Register does **not** return a JWT (`token` is `null`).
2. Login role is typically `ROLE_USER` / `ROLE_ADMIN`; register response uses `USER` without prefix — frontend normalizes both.
3. Public listings only include `PUBLISHED` posts.
4. Tag update requires `PUT /api/tags/{id}` (added during frontend integration).
5. Invalid sort fields may return a plain-text `400` body (not always `ErrorResponse` JSON).
6. Admin overview shows live category/tag counts only — no fabricated analytics.

---

## License

Private / portfolio project unless otherwise specified.
