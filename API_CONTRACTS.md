# BlogSphere — API Integration Reference

> Derived from the Spring Boot backend in `blog/` on Phase 1 inspection.  
> Base URL (default): `http://localhost:8080`  
> Context path: none  
> Auth scheme: `Authorization: Bearer <jwt>`

**Do not invent endpoints.** This document reflects the actual controllers, DTOs, and security rules.

---

## 1. Environment

| Setting | Value |
|--------|--------|
| Spring Boot | 4.1.2 (parent) |
| Java | 21 |
| DB | PostgreSQL at `localhost:5433/blog_db` |
| Server port | **not set** → defaults to **8080** |
| JWT expiration | `3600000` ms (1 hour) |
| CORS | Enabled for `http://localhost:4200` and `http://127.0.0.1:4200`; `OPTIONS /**` permitted for preflight |
| DataInitializer | Commented out (no seed data) |

---

## 2. Roles & Post Status

### Roles (stored on `User.role`)

| Stored value | Spring authority | Notes |
|--------------|------------------|--------|
| `USER` | `ROLE_USER` | Default on registration |
| `ADMIN` | `ROLE_ADMIN` | Required for category/tag mutations |

**Important:** Login `AuthResponse.role` returns the Spring authority with `ROLE_` prefix (e.g. `ROLE_USER`). Register response returns the raw DB value without prefix (e.g. `USER`) and `token: null`.

### PostStatus enum

- `DRAFT`
- `PUBLISHED`

Create always saves as `DRAFT`. Publish/unpublish are separate endpoints.

---

## 3. Authentication

### `POST /api/auth/register` — public  
Status: `201 Created`

**Request (`RegisterRequest`):**
```json
{
  "name": "string (required, max 100)",
  "email": "string (required, email, max 255)",
  "password": "string (required, min 8, max 100)"
}
```

**Response (`AuthResponse`):**
```json
{
  "token": null,
  "userId": 1,
  "name": "Jane Doe",
  "email": "jane@example.com",
  "role": "USER"
}
```

> Registration does **not** issue a JWT. Client must call login afterward.

### `POST /api/auth/login` — public  
Status: `200 OK`

**Request (`LoginRequest`):**
```json
{
  "email": "string (required, email)",
  "password": "string (required)"
}
```

Backend authenticates with `email.trim().toLowerCase()`.

**Response (`AuthResponse`):**
```json
{
  "token": "<jwt>",
  "userId": 1,
  "name": "Jane Doe",
  "email": "jane@example.com",
  "role": "ROLE_USER"
}
```

JWT claims: `sub` = email, `userId`, `role` (e.g. `ROLE_USER`), `iat`, `exp`.

---

## 4. Posts — `/api/posts`

| Method | Path | Auth | Response | Notes |
|--------|------|------|----------|--------|
| GET | `/api/posts` | Public | `Page<PostResponse>` | Published only. Params: `page`(0), `size`(10, max 50), `sortBy`(`publishedAt`\|`createdAt`\|`title`), `direction`(`ASC`\|`DESC`) |
| GET | `/api/posts/published` | Public | `Page<PostResponse>` | Same as above |
| GET | `/api/posts/filter` | Public | `Page<PostResponse>` | Spec filter: optional `title`, `categoryId`, `tagId` + pagination/sort as above. Always published only |
| GET | `/api/posts/search?title=` | Public | `List<PostResponse>` | Title contains, published only, **not paginated** |
| GET | `/api/posts/category/{categoryId}` | Public | `List<PostResponse>` | Published only, **not paginated** |
| GET | `/api/posts/tag/{tagId}` | Public | `List<PostResponse>` | Published only, **not paginated** |
| GET | `/api/posts/my-posts` | Authenticated | `List<PostResponse>` | Current user's posts (draft + published), **not paginated** |
| GET | `/api/posts/{id}` | Public (drafts: owner only) | `PostResponse` | Published posts are public. **Drafts** are returned only when the JWT owner matches the author; otherwise 404 |
| POST | `/api/posts` | Authenticated | `PostResponse` `201` | Always creates `DRAFT`. Author from JWT |
| PUT | `/api/posts/{id}` | Authenticated (owner) | `PostResponse` | Owner-only; others → 403 |
| DELETE | `/api/posts/{id}` | Authenticated (owner) | `204` | Owner-only |
| PATCH | `/api/posts/{id}/publish` | Authenticated (owner) | `PostResponse` | Sets `PUBLISHED` + `publishedAt` |
| PATCH | `/api/posts/{id}/unpublish` | Authenticated (owner) | `PostResponse` | Sets `DRAFT`, clears `publishedAt` |

### `PostRequest`
```json
{
  "title": "string (required, max 200)",
  "content": "string (required)",
  "categoryId": 1,
  "tagIds": [1, 2]
}
```

- `categoryId` is `@NotNull` on the DTO.
- Do **not** send `authorId`.
- No status field — create is always draft; use publish endpoint.

### `PostResponse`
```json
{
  "id": 1,
  "title": "...",
  "content": "...",
  "status": "DRAFT | PUBLISHED",
  "authorId": 1,
  "authorName": "...",
  "categoryId": 1,
  "categoryName": "...",
  "tags": [{ "id": 1, "name": "...", "slug": "..." }],
  "createdAt": "2026-01-01T00:00:00Z",
  "updatedAt": "2026-01-01T00:00:00Z",
  "publishedAt": "2026-01-01T00:00:00Z"
}
```

Timestamps are Java `Instant` → ISO-8601 strings.

### Spring Data `Page` shape (expected JSON)
```json
{
  "content": [],
  "totalElements": 0,
  "totalPages": 0,
  "size": 10,
  "number": 0,
  "numberOfElements": 0,
  "first": true,
  "last": true,
  "empty": true,
  "pageable": { "...": "..." },
  "sort": { "...": "..." }
}
```

Invalid `page`/`size` on some endpoints returns empty `400` with no body. Invalid `sortBy`/`direction` throws `IllegalArgumentException` → plain text body (see errors).

---

## 5. Comments — `/api`

| Method | Path | Auth | Response |
|--------|------|------|----------|
| GET | `/api/posts/{postId}/comments` | Public | `List<CommentResponse>` |
| POST | `/api/posts/{postId}/comments` | Authenticated | `CommentResponse` `201` |
| PUT | `/api/comments/{commentId}` | Authenticated (owner) | `CommentResponse` |
| DELETE | `/api/comments/{commentId}` | Authenticated (owner) | `204` |

### `CommentRequest`
```json
{ "content": "string (required, max 1000)" }
```

Do **not** send `authorId`.

### `CommentResponse`
```json
{
  "commentId": 1,
  "content": "...",
  "postId": 1,
  "authorId": 1,
  "authorName": "...",
  "createdAt": "...",
  "updatedAt": "..."
}
```

---

## 6. Categories — `/api/categories`

| Method | Path | Auth | Response |
|--------|------|------|----------|
| GET | `/api/categories` | Public | `List<CategoryResponse>` |
| GET | `/api/categories/{id}` | Public | `CategoryResponse` |
| POST | `/api/categories` | ADMIN | `CategoryResponse` `201` |
| PUT | `/api/categories/{id}` | ADMIN | `CategoryResponse` |
| DELETE | `/api/categories/{id}` | ADMIN | `204` |

### `CategoryRequest`
```json
{
  "name": "string (required, max 100)",
  "slug": "string (required, max 120)"
}
```

### `CategoryResponse`
```json
{ "id": 1, "name": "...", "slug": "..." }
```

Duplicates → `409` (`DuplicateResourceException`).

---

## 7. Tags — `/api/tags`

| Method | Path | Auth | Response |
|--------|------|------|----------|
| GET | `/api/tags` | Public | `List<TagResponse>` |
| GET | `/api/tags/{id}` | Public | `TagResponse` |
| POST | `/api/tags` | ADMIN | `TagResponse` `201` |
| PUT | `/api/tags/{id}` | ADMIN | `TagResponse` |
| DELETE | `/api/tags/{id}` | ADMIN | `200` (empty) |

### `TagRequest`
```json
{
  "name": "string (required, max 50)",
  "slug": "string (required, max 60)"
}
```

### `TagResponse`
```json
{ "id": 1, "name": "...", "slug": "..." }
```

---

## 8. Misc

| Method | Path | Auth | Response |
|--------|------|------|----------|
| GET | `/api/hello` | Authenticated (`anyRequest`) | plain string |

---

## 9. Error Responses

### Standard `ErrorResponse` (most handlers)
```json
{
  "status": 400,
  "message": "title: Title is required",
  "timestamp": "2026-01-01T00:00:00Z"
}
```

| Status | Source | Typical message |
|--------|--------|-----------------|
| 400 | Bean validation | `"field: message"` (first field error only) |
| 400 | ConstraintViolation | exception message |
| 400 | IllegalArgumentException | **plain text string**, not `ErrorResponse` |
| 404 | ResourceNotFoundException | e.g. `"Category not found"` |
| 404 | Controller `notFound()` | empty body |
| 403 | ForbiddenException / AccessDeniedHandler | ownership or `"You don't have permission to access this resource"` |
| 409 | DuplicateResourceException | e.g. `"Email already exists"` |
| 500 | Generic Exception | exception message |

Unauthenticated access to protected routes typically yields Spring Security **401** (no custom entry-point body verified in source).

---

## 10. Frontend Integration Notes

1. Prefer `GET /api/posts/filter` for home search/filter/sort/pagination (single paginated endpoint).
2. Prefer `GET /api/posts/published` or `GET /api/posts` for unfiltered latest posts.
3. Draft editing: owners can load drafts via `GET /api/posts/{id}` with a valid JWT. Guests and non-owners still get 404 for drafts.
4. “Save as draft” = `POST /api/posts`. “Publish” = `PATCH .../publish`. There is no publish-on-create flag.
5. After register → redirect to login (or auto-login by calling login).
6. Normalize role checks to accept both `ADMIN` / `ROLE_ADMIN`.
7. CORS is enabled for the Angular dev origin; `proxy.conf.json` remains useful as a fallback for local development.
