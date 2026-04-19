# Question Paper Archive

A secure document management system for BVRIT Hyderabad students to upload, search, and access question papers.

**Features:**

- Google OAuth authentication (BVRIT domain only)
- Upload and organize question papers by regulation, branch, year, and exam type
- Full-text search and filtering
- Community voting system for paper quality

---

## Authentication Flow

```
User                          App                        Google
 │                             │                          │
 ├───────── "Login" ──────────>│                          │
 │                             │                          │
 │                             ├───── OAuth Request ─────>│
 │                             │                          │
 │<────────── Redirect ───────────────────────────────────┤
 │                             │                          │
 ├─────── "Authorize" ────────>│                          │
 │                             │                          │
 │                             ├───── Exchange Code ─────>│
 │                             │                          │
 │                             │<────── ID Token ─────────┤
 │                             │                          │
 │<────── Logged In ───────────┤                          │
 │       (Set Cookie)          │                          │
```
