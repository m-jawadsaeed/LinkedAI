# Authentication Microservice

A production-grade authentication microservice built with Node.js, Express.js, TypeScript, PostgreSQL, Prisma ORM, and Redis.

## Features

-  **JWT Authentication** with Access & Refresh Tokens
-  **Refresh Token Rotation** with Reuse Detection
-  **Google OAuth** (Continue with Google)
-  **RBAC** (Role-Based Access Control)
-  **Audit Logging** for Security Events
-  **Security Features**: Rate Limiting, Helmet, CORS
-  **Zod Validation** with TypeScript Inference
-  **Docker** Support with Multi-stage Builds

## Architecture

```
src/
├── config/          # Configuration (env, database, redis)
├── controllers/     # Request handlers
├── services/        # Business logic
├── repositories/    # Data access layer
├── middleware/      # Express middleware
├── validators/      # Zod schemas
├── types/           # TypeScript types
├── interfaces/      # TypeScript interfaces
├── utils/           # Utility functions
├── errors/          # Custom errors
├── routes/          # Express routes
├── constants/       # Application constants
├── docs/            # API documentation
└── app.ts           # Application entry point
```

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 7+
- Docker (optional)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd auth-microservice

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your settings
```

### Database Setup

```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database (creates roles and admin user)
npx ts-node prisma/seed.ts
```

### Running

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

### Docker

```bash
# Start all services
docker-compose up -d

# Run migrations
docker-compose run migrate

# View logs
docker-compose logs -f auth-service
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /health | Health check |
| POST | /api/v1/auth/signup | Register new user |
| POST | /api/v1/auth/login | Login |
| POST | /api/v1/auth/google | Google OAuth |
| POST | /api/v1/auth/refresh | Refresh tokens |
| POST | /api/v1/auth/logout | Logout |
| POST | /api/v1/auth/logout-all | Logout all devices |
| GET | /api/v1/auth/me | Get current user |
| POST | /api/v1/auth/change-password | Change password |
| POST | /api/v1/auth/forgot-password | Request password reset |
| POST | /api/v1/auth/reset-password | Reset password |
| POST | /api/v1/auth/verify-email | Verify email |
| POST | /api/v1/auth/resend-verification | Resend verification |

See [API Documentation](src/docs/api.md) for detailed information.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| NODE_ENV | Environment | development |
| PORT | Server port | 3000 |
| DATABASE_URL | PostgreSQL connection string | - |
| REDIS_URL | Redis connection string | redis://localhost:6379 |
| JWT_ACCESS_SECRET | Access token secret | - |
| JWT_REFRESH_SECRET | Refresh token secret | - |
| JWT_ACCESS_EXPIRATION | Access token expiry | 15m |
| JWT_REFRESH_EXPIRATION | Refresh token expiry | 7d |
| GOOGLE_CLIENT_ID | Google OAuth client ID | - |
| GOOGLE_CLIENT_SECRET | Google OAuth secret | - |
| FRONTEND_URL | Frontend URL for CORS | http://localhost:3001 |

## Security Features

- **Password Hashing**: bcrypt with 12 rounds
- **JWT Tokens**: Short-lived access tokens, rotating refresh tokens
- **Token Reuse Detection**: Invalidates entire token family on reuse
- **Rate Limiting**: Configurable per endpoint
- **Account Lockout**: After 5 failed login attempts
- **Audit Logging**: All security events logged
- **HTTP-only Cookies**: Secure token storage
- **Helmet**: Security headers
- **CORS**: Configurable origin

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

MIT
