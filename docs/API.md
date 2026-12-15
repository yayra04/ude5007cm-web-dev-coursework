# API documentation
Base URL (live): `https://yayra-library.onrender.com`
Base URL (local): `http://127.0.0.1:5000`
All requests and responses use JSON (`Content-Type: application/json`).
Errors always look like this: `{"error": "Message"}`.
## Authentication
Protected routes need a JWT token in the header:
```
Authorization: Bearer <token>
```
You get the token from `POST /api/auth/login`. It is valid for 2 hours.
| Access | Meaning |
|--------|---------|
| Public | No token needed |
| Reader | Any logged-in user (reader or librarian) |
| Librarian | Logged-in user with the role `librarian` |
Common errors: **401** = no token, invalid or expired token. **403** = logged in, but not a librarian.
---
## Auth
| Method | URL | Access | Body | Success | Errors |
|--------|-----|--------|------|---------|--------|
| POST | `/api/auth/register` | Public | `{"name", "email", "password"}` (password at least 8 characters) | **201** `{id, name, email, role: "reader"}` | 400 missing or invalid data, 409 email already registered |
| POST | `/api/auth/login` | Public | `{"email", "password"}` | **200** `{token, user: {id, name, role}}` | 400 missing data, 401 wrong email or password, 429 too many failed logins (5 per minute) |
| GET | `/api/auth/me` | Reader | – | **200** `{id, role}` | 401 |
## Shelves
| Method | URL | Access | Body | Success | Errors |
|--------|-----|--------|------|---------|--------|
| GET | `/api/shelves` | Public | – | **200** list of `{id, name}` | – |
| POST | `/api/shelves` | Librarian | `{"name"}` | **201** `{id, name}` | 400 no name, 409 shelf already exists |
| PUT | `/api/shelves/<id>` | Librarian | `{"name"}` | **200** `{id, name}` | 400, 404 shelf not found |
| DELETE | `/api/shelves/<id>` | Librarian | – | **204** (empty) | 404, 409 shelf still has books |
## Books
| Method | URL | Access | Body | Success | Errors |
|--------|-----|--------|------|---------|--------|
| GET | `/api/books?search=text` | Public | – | **200** list of books (search in title and author is optional) | – |
| GET | `/api/books/<id>` | Public | – | **200** one book | 404 book not found |
| POST | `/api/books` | Librarian | `{"title", "author", "pages", "shelf_id", "total_copies"}` | **201** new book | 400 missing data or shelf does not exist |
| PUT | `/api/books/<id>` | Librarian | same as POST | **200** updated book | 400, 404, 409 fewer copies than are borrowed now |
| DELETE | `/api/books/<id>` | Librarian | – | **204** (empty) | 404, 409 book has loan history |
A book looks like this:
```json
{"id": 28, "title": "Flowers for Algernon", "author": "Daniel Keyes", "pages": 311,
 
"shelf_id": 3, "shelf": "Dystopia and Science Fiction",
 
"total_copies": 2, "available_copies": 1, "reading_minutes": 622}
```
`reading_minutes` is not stored. The server calculates it as pages × 2.
## Loans
A loan goes through these statuses: `pending` → `active` → `returned`, or `pending` → `rejected`.
| Method | URL | Access | Body | Success | Errors |
|--------|-----|--------|------|---------|--------|
| POST | `/api/loans` | Reader | `{"book_id"}` | **201** `{id, book_id, status: "pending"}` | 400, 404 book not found, 409 already requested or no copies |
| GET | `/api/loans/my` | Reader | – | **200** list of my loans | 401 |
| PATCH | `/api/loans/<id>/progress` | Reader (own active loan) | `{"current_page"}` | **200** `{id, current_page, progress_percent}` | 400 page out of range, 404 |
| GET | `/api/loans/requests` | Librarian | – | **200** list of pending requests | 401, 403 |
| POST | `/api/loans/<id>/approve` | Librarian | – | **200** loan is active, 1 copy taken, due in 14 days | 404 no pending request, 409 no copies |
| POST | `/api/loans/<id>/reject` | Librarian | – | **200** loan is rejected | 404 |
| POST | `/api/loans/<id>/return` | Librarian | – | **200** loan is returned, copy is back, fine £0.50 per late day | 404 no active loan |
| GET | `/api/loans` | Librarian | – | **200** list of active loans (who has which book, `overdue`, `fine`) | 401, 403 |
## Other
| Method | URL | Access | Success |
|--------|-----|--------|---------|
| GET | `/api/health` | Public | **200** (the server is running) |
Unknown URLs return **404** JSON. Request bodies over 100 KB return **413**.
