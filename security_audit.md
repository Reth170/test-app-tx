# Security Audit Report - Login System

## 1. Current State Analysis

### Frontend (test-app-tx)

#### Existing Components
- `LoginPage.tsx` - Basic login form with Material-UI
- `component/SignIn.tsx` - Alternative login component
- `api/request.ts` - Axios-based HTTP client with session management
- `component/utils/APIClient.tsx` - Fetch-based API client

#### Security Issues Identified

| Issue | Severity | Description |
|-------|----------|-------------|
| **Hardcoded Credentials** | CRITICAL | Database password visible in `application.properties` (line 8) |
| **Weak Session Management** | HIGH | JSESSIONID stored in localStorage (vulnerable to XSS) |
| **No Password Validation** | HIGH | No password strength requirements enforced |
| **Missing HTTPS** | HIGH | Backend runs on HTTP (port 8081) without TLS |
| **No Rate Limiting** | HIGH | No protection against brute force attacks |
| **Plain Text Password** | CRITICAL | Password appears to be stored/compared without hashing |
| **SQL Injection Risk** | MEDIUM | Search queries use string concatenation |
| **No CSRF Protection** | MEDIUM | No CSRF tokens implemented |
| **Verbose Error Messages** | LOW | Detailed errors could aid attackers |

### Backend (oc-backend-web)

#### Existing Configuration
- Spring Boot 2.x with Apache Shiro for authentication
- PostgreSQL database
- Session-based authentication (JSESSIONID)

#### Security Issues

1. **MyRealm.java** - Authentication bypass risk
   - Password verification is commented out/omitted
   - Relies solely on session-stored username

2. **application.properties**
   - Database credentials hardcoded
   - No SSL configuration for database connection

3. **Missing Security Headers**
   - No CSP (Content-Security-Policy)
   - No HSTS (HTTP Strict Transport Security)
   - No X-Frame-Options

## 2. Recommendations

### Immediate Actions Required

1. **Remove hardcoded credentials** - Move to environment variables
2. **Implement password hashing** - Use Argon2id or BCrypt
3. **Add rate limiting** - Implement Redis-based or in-memory limiting
4. **Secure session storage** - Use HttpOnly cookies, not localStorage
5. **Enable HTTPS** - Configure TLS for production

### Architecture Improvements

1. **Dual Token System** - Access Token (JWT) + Refresh Token
2. **Parameterized Queries** - Prevent SQL injection
3. **Input Validation** - Server-side validation for all inputs
4. **Audit Logging** - Log all authentication events

## 3. Compliance Requirements

- OWASP Top 10 compliance required
- GDPR considerations for user data
- Japanese APPI compliance for personal information

## 4. Next Steps

Before proceeding with implementation, the `auth_spec.md` must be reviewed and approved.
