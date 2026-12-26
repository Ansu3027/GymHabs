# Security Policy — GymHabs

## Reporting a Vulnerability
If you discover a security vulnerability in **GymHabs** (authentication, Row-Level Security policies, data exposure, or client-side validation), please report it responsibly by emailing:

**`angeloplazolaase@gmail.com`**

Please include:
- A clear description of the issue and steps to reproduce.
- Affected files or endpoints.
- Any suggested remediation.

We will acknowledge receipt within 72 hours and work on a fix promptly. Please do not open public GitHub issues for sensitive security vulnerabilities.

## Security Practices Implemented
- **Row-Level Security (RLS)** enforced across all user tables and private storage buckets in Supabase.
- **k-Anonymity password breach verification** (Have I Been Pwned range API) during signup.
- **6-digit OTP email verification** and strict deep-link scheme validation.
- **Client & server MIME/size validation** for exercise media uploads (max 50 MB).
- **Schema & prototype-pollution validation** on JSON backup imports.
- **Zero hardcoded secrets** in source control (`.env` excluded via `.gitignore`).

