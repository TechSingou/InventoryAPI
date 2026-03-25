# Inventory API

A production-ready NestJS REST API for inventory management with JWT authentication (access + refresh tokens), Swagger documentation, and Docker support.

## Tech stack

- **Framework** — NestJS 11 + Express
- **Database** — MySQL 8 via TypeORM
- **Auth** — JWT (access token 15 min + refresh token 7 days with rotation)
- **Docs** — Swagger UI at `/api/docs`
- **Validation** — `class-validator` + global `ValidationPipe`
- **Rate limiting** — `@nestjs/throttler` (20 req/min global, 5–10 req/min on auth)

## Project structure

```
src/
├── auth/
│   ├── dto/               # LoginDto, AuthResponseDto
│   ├── entities/          # RefreshToken entity
│   ├── guards/            # AccessTokenGuard, RefreshTokenGuard
│   ├── auth.controller.ts # register, login, refresh, logout, profile
│   ├── auth.module.ts
│   └── auth.service.ts    # token issuance, rotation, reuse detection
├── users/
│   ├── dto/               # CreateUserDto
│   ├── user.entity.ts
│   ├── users.module.ts
│   └── users.service.ts   # bcrypt hashing, DB-backed
├── products/
│   ├── dto/               # CreateProductDto, UpdateProductDto, PaginateProductsDto
│   ├── products.entity.ts # soft delete, decimal price, Category relation
│   ├── products.controller.ts
│   ├── products.module.ts
│   └── products.service.ts
├── categories/
│   ├── dto/               # CreateCategoryDto, UpdateCategoryDto
│   ├── category.entity.ts
│   ├── categories.controller.ts
│   ├── categories.module.ts
│   └── categories.service.ts
├── common/
│   └── filters/           # HttpExceptionFilter — consistent error shape
├── app.module.ts          # ConfigModule, TypeORM, Throttler
└── main.ts                # Swagger, ValidationPipe, CORS, global prefix
```

## Quick start

### Local development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env — set real secrets for JWT_ACCESS_SECRET and JWT_REFRESH_SECRET

# 3. Start MySQL (or use Docker — see below)
# Make sure DB_HOST / DB_PORT / DB_USERNAME / DB_PASSWORD / DB_NAME match your .env

# 4. Run in watch mode
npm run start:dev

# API:     http://localhost:3000/api/v1
# Swagger: http://localhost:3000/api/docs
```

### Docker (full stack)

```bash
# Copy and fill in real secrets
cp .env.example .env

docker compose up --build
# API:     http://localhost:3000/api/v1
# Swagger: http://localhost:3000/api/docs
```

## API endpoints

### Auth  (`/api/v1/auth`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/register` | Public | Register a new user |
| POST | `/login` | Public | Login — returns access + refresh tokens |
| POST | `/refresh` | Refresh token | Rotate refresh token, get new pair |
| POST | `/logout` | Access token | Revoke current refresh token |
| POST | `/logout-all` | Access token | Revoke all sessions for this user |
| GET  | `/profile` | Access token | Return current user payload |

### Products  (`/api/v1/products`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/` | Public | List products (paginated: `?page=1&limit=20`) |
| GET | `/:id` | Public | Get a product |
| POST | `/` | Required | Create a product |
| PATCH | `/:id` | Required | Update a product |
| DELETE | `/:id` | Required | Soft-delete a product |

### Categories  (`/api/v1/categories`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/` | Public | List all categories |
| GET | `/:id` | Public | Get category with its products |
| POST | `/` | Required | Create a category |
| PATCH | `/:id` | Required | Update a category |
| DELETE | `/:id` | Required | Soft-delete a category |

### Health  (`/api/v1/health`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Returns `{ status: "ok", timestamp }` |

## Authentication flow

```
POST /auth/register  →  201 { id, username, email }
POST /auth/login     →  200 { accessToken, refreshToken }

# Use access token in Authorization header:
Authorization: Bearer <accessToken>

# When access token expires (15 min), use refresh token:
POST /auth/refresh
Authorization: Bearer <refreshToken>
→ 200 { accessToken, refreshToken }  (old refresh token is revoked)
```

## Environment variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | `development` or `production` | `development` |
| `PORT` | API port | `3000` |
| `DB_HOST` | MySQL host | `localhost` |
| `DB_PORT` | MySQL port | `3306` |
| `DB_USERNAME` | MySQL user | — |
| `DB_PASSWORD` | MySQL password | — |
| `DB_NAME` | Database name | `inventory_db` |
| `JWT_ACCESS_SECRET` | Secret for access tokens | — |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens | — |
| `JWT_ACCESS_EXPIRES_IN` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `7d` |
| `CORS_ORIGIN` | Allowed CORS origin | `http://localhost:4200` |

## Running tests

```bash
# Unit tests
npm test

# Unit tests with coverage
npm run test:cov

# E2E tests
npm run test:e2e
```
