# Authentication Microservice API Documentation

## Overview

This is a production-grade authentication microservice built with Node.js, Express, TypeScript, PostgreSQL, Prisma, and Redis.

## Base URL

```
http://localhost:3000/api/v1
```

## Authentication

The API uses JWT (JSON Web Tokens) for authentication.
- **Access Token**: Short-lived (15 minutes), used for API requests
- **Refresh Token**: Long-lived (7 days), used to obtain new access tokens

### Token Delivery

Tokens can be delivered via:
1. **HTTP-only Cookies** (recommended for web apps)
2. **JSON Response Body** (for mobile apps)

## Endpoints

### Health Check

```
GET /health
```

Returns the health status of the service including database and Redis connectivity.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": 3600,
  "checks": {
    "database": "healthy",
    "redis": "healthy"
  }
}
```

---

### Sign Up

```
POST /api/v1/auth/signup
```

Create a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Password Requirements:**
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "isEmailVerified": false,
      "isActive": true,
      "createdAt": "2024-01-15T10:30:00.000Z"
    },
    "tokens": {
      "accessToken": "eyJhbG...",
      "refreshToken": "eyJhbG..."
    }
  }
}
```

---

### Login

```
POST /api/v1/auth/login
```

Authenticate a user and receive tokens.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { ... },
    "tokens": {
      "accessToken": "eyJhbG...",
      "refreshToken": "eyJhbG..."
    }
  }
}
```

---

### Google OAuth

```
POST /api/v1/auth/google
```

Authenticate or register using Google OAuth.

**Request Body:**
```json
{
  "idToken": "google-id-token-from-client"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { ... },
    "tokens": { ... },
    "isNewUser": false
  }
}
```

---

### Refresh Tokens

```
POST /api/v1/auth/refresh
```

Get new access and refresh tokens using a valid refresh token.

**Request Body:**
```json
{
  "refreshToken": "eyJhbG..."
}
```

**Note:** If using cookies, the refresh token will be automatically read from the cookie.

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Tokens refreshed",
  "data": {
    "tokens": {
      "accessToken": "eyJhbG...",
      "refreshToken": "eyJhbG..."
    }
  }
}
```

---

### Get Current User

```
GET /api/v1/auth/me
```

Get the currently authenticated user's information.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "User retrieved",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "isEmailVerified": true,
      "isActive": true,
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  }
}
```

---

### Logout

```
POST /api/v1/auth/logout
```

Logout from the current session.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body (optional):**
```json
{
  "refreshToken": "eyJhbG..."
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Logout successful"
}
```

---

### Logout All Devices

```
POST /api/v1/auth/logout-all
```

Logout from all sessions/devices.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Logged out from all devices"
}
```

---

### Change Password

```
POST /api/v1/auth/change-password
```

Change the current user's password.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "currentPassword": "OldPass123!",
  "newPassword": "NewPass456!"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Password changed successfully. Please log in again."
}
```

---

### Forgot Password

```
POST /api/v1/auth/forgot-password
```

Request a password reset email.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "If the email exists, a password reset link will be sent"
}
```

---

### Reset Password

```
POST /api/v1/auth/reset-password
```

Reset password using the token from the email.

**Request Body:**
```json
{
  "token": "reset-token-from-email",
  "newPassword": "NewPass789!"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Password reset successful. Please log in with your new password."
}
```

---

### Verify Email

```
POST /api/v1/auth/verify-email
```

Verify email address using the token from the verification email.

**Request Body:**
```json
{
  "token": "verification-token"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Email verified successfully"
}
```

---

### Resend Verification Email

```
POST /api/v1/auth/resend-verification
```

Resend the verification email.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Verification email sent"
}
```

---

## Error Responses

All errors follow a consistent format:

```json
{
  "success": false,
  "message": "Error description",
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z",
    "code": "ERROR_CODE"
  }
}
```

### Common Error Codes

| Code | Description |
|------|-------------|
| `AUTH_001` | Invalid credentials |
| `AUTH_002` | Invalid token |
| `AUTH_003` | Token expired |
| `AUTH_004` | Token revoked |
| `AUTH_005` | Token reuse detected |
| `AUTH_006` | Unauthorized |
| `AUTH_007` | Forbidden |
| `USER_001` | User not found |
| `USER_002` | User already exists |
| `USER_003` | User locked |
| `USER_004` | User inactive |
| `USER_005` | Email not verified |
| `PASS_001` | Invalid password |
| `PASS_002` | Password too weak |
| `VAL_001` | Validation error |
| `RATE_001` | Rate limit exceeded |

---

## Rate Limiting

The API implements rate limiting:

| Endpoint | Window | Max Requests |
|----------|--------|--------------|
| General | 15 min | 100 |
| Login | 1 hour | 5 (failed only) |
| Signup | 1 hour | 5 |
| Password Reset | 1 hour | 3 |

---

## Security Features

- Passwords hashed with bcrypt (12 rounds)
- JWT tokens with short expiration
- Refresh token rotation
- Token reuse detection
- Account lockout after failed attempts
- Rate limiting
- CORS protection
- Helmet security headers
- HTTP-only cookies for tokens
