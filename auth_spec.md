# Authentication System Specification

## 1. Overview

This document defines the authentication system architecture for the OC project, including security requirements, API definitions, and implementation guidelines.

---

## 2. Security Requirements

### 2.1 Password Hashing

| Requirement | Specification |
|-------------|---------------|
| Algorithm | **Argon2id** (preferred) or BCrypt |
| Work Factor | Argon2id: memory=64MB, iterations=3, parallelism=4 |
| Salt | Automatically generated per password (16 bytes) |
| Minimum Length | 8 characters |
| Complexity | At least 1 uppercase, 1 lowercase, 1 number, 1 special char |

### 2.2 Token Strategy

**Dual Token Mechanism:**

```
┌─────────────────────────────────────────────────────────┐
│  Access Token (JWT)         Refresh Token               │
│  - Expiry: 15 minutes       - Expiry: 7 days            │
│  - Sent in Authorization    - HttpOnly Cookie           │
│    header                   - Secure flag               │
│  - Stateless validation     - Stored in Redis           │
└─────────────────────────────────────────────────────────┘
```

### 2.3 Session Management

- Refresh tokens stored in Redis with TTL
- Logout adds token to Redis blacklist
- Concurrent session limit: 5 per user

---

## 3. API Endpoints

### 3.1 POST /api/auth/register

**Request Payload:**
```json
{
  "username": "string (3-20 chars, alphanumeric)",
  "email": "string (valid email format)",
  "password": "string (min 8 chars, meets complexity)",
  "company": "string (optional)"
}
```

**Response (201 Created):**
```json
{
  "code": 201,
  "success": true,
  "message": "Registration successful",
  "data": {
    "userId": "uuid",
    "username": "string"
  }
}
```

**Response (400 Bad Request):**
```json
{
  "code": 400,
  "success": false,
  "message": "Validation failed",
  "data": {
    "errors": [
      {"field": "password", "message": "Password too weak"}
    ]
  }
}
```

---

### 3.2 POST /api/auth/login

**Request Payload:**
```json
{
  "username": "string",
  "password": "string",
  "rememberMe": "boolean (optional)"
}
```

**Response (200 OK):**
```json
{
  "code": 200,
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "jwt_token_string",
    "expiresIn": 900,
    "tokenType": "Bearer",
    "user": {
      "id": "uuid",
      "username": "string",
      "email": "string"
    }
  }
}
```

**Set-Cookie Header:**
```
Refresh-Token=<token>; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800
```

**Response (401 Unauthorized):**
```json
{
  "code": 401,
  "success": false,
  "message": "Invalid credentials"
}
```

> **Note:** Generic error messages to prevent username enumeration

---

### 3.3 POST /api/auth/refresh

**Request:** No body (Refresh Token from HttpOnly Cookie)

**Response (200 OK):**
```json
{
  "code": 200,
  "success": true,
  "data": {
    "accessToken": "new_jwt_token",
    "expiresIn": 900,
    "tokenType": "Bearer"
  }
}
```

**Response (401 Unauthorized):**
```json
{
  "code": 401,
  "success": false,
  "message": "Invalid or expired refresh token"
}
```

---

### 3.4 POST /api/auth/logout

**Request:** Bearer token in Authorization header

**Response (200 OK):**
```json
{
  "code": 200,
  "success": true,
  "message": "Logout successful"
}
```

**Side Effects:**
- Access token added to Redis blacklist
- Refresh Token cookie cleared
- Redis session deleted

---

### 3.5 GET /api/auth/me

**Request:** Bearer token in Authorization header

**Response (200 OK):**
```json
{
  "code": 200,
  "success": true,
  "data": {
    "id": "uuid",
    "username": "string",
    "email": "string",
    "company": "string",
    "createdAt": "ISO8601 timestamp"
  }
}
```

---

## 4. Database Schema

### 4.1 users Table

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    company VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
```

### 4.2 refresh_tokens Table (Redis)

```
Key: refresh_token:{token_id}
Value: {
  "user_id": "uuid",
  "expires_at": "timestamp",
  "created_at": "timestamp"
}
TTL: 7 days
```

---

## 5. Rate Limiting

### 5.1 Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| /api/auth/login | 5 attempts | 15 minutes |
| /api/auth/register | 3 requests | 1 hour |
| /api/auth/refresh | 10 requests | 1 minute |

### 5.2 Implementation

- In-memory for development (HashMap with TTL)
- Redis for production (INCR + EXPIRE)
- Return 429 Too Many Requests when exceeded

---

## 6. Frontend Requirements

### 6.1 Form Validation (Zod Schema)

```typescript
const loginSchema = z.object({
  username: z.string().min(3).max(20),
  password: z.string().min(8),
  rememberMe: z.boolean().optional()
});

const registerSchema = z.object({
  username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9]+$/),
  email: z.string().email(),
  password: z.string()
    .min(8)
    .regex(/[A-Z]/, "Must contain uppercase")
    .regex(/[a-z]/, "Must contain lowercase")
    .regex(/[0-9]/, "Must contain number")
    .regex(/[^A-Za-z0-9]/, "Must contain special char"),
  company: z.string().optional()
});
```

### 6.2 Token Handling

```typescript
// Access Token - stored in memory (React Context/State)
// NEVER store in localStorage or sessionStorage

// Refresh Token - handled automatically by browser via HttpOnly Cookie
axios.defaults.withCredentials = true;
```

### 6.3 Auth Flow

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   Login     │────▶│  Get Tokens  │────▶│  Store JWT  │
│   Page      │     │  (Cookie)    │     │  (Memory)   │
└─────────────┘     └──────────────┘     └─────────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │  API Calls   │
                    │  + JWT       │
                    └──────────────┘
                           │
                    (401 Expired)
                           ▼
                    ┌──────────────┐
                    │  Refresh     │
                    │  Token API   │
                    └──────────────┘
```

---

## 7. Error Handling

### 7.1 Standard Error Response

```json
{
  "code": 400,
  "success": false,
  "message": "Human-readable message",
  "errors": []  // Optional validation errors
}
```

### 7.2 Error Codes

| Code | Meaning |
|------|---------|
| 400 | Bad Request (validation failed) |
| 401 | Unauthorized (invalid credentials/token) |
| 403 | Forbidden (account locked/insufficient permissions) |
| 409 | Conflict (username/email exists) |
| 429 | Too Many Requests (rate limit exceeded) |
| 500 | Internal Server Error |

---

## 8. Implementation Checklist

### Backend (Java/Spring)

- [ ] Add Argon2id dependency
- [ ] Create User entity and repository
- [ ] Implement password hashing utility
- [ ] Create JWT utility (generate, validate, refresh)
- [ ] Implement Redis integration for refresh tokens
- [ ] Add rate limiting filter
- [ ] Create auth controllers
- [ ] Add exception handlers
- [ ] Configure CORS for frontend
- [ ] Add audit logging

### Frontend (React/TypeScript)

- [ ] Add Zod for validation
- [ ] Create AuthContext for token management
- [ ] Implement login form with loading state
- [ ] Implement registration form
- [ ] Add axios interceptor for JWT injection
- [ ] Handle 401 responses with token refresh
- [ ] Add Toast notifications for errors
- [ ] Create protected route wrapper

---

## 9. Approval

**This specification requires approval before implementation begins.**

Please review and confirm:
1. Security requirements are adequate
2. API design matches frontend needs
3. Token strategy is appropriate for use case
