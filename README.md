# The Enchanted Library
An online catalogue for a real library. Readers can browse the books, see how long a book takes to read, request a book and track their reading progress. The librarian approves or rejects requests, marks books as returned and adds new books.
## Live site
https://yayra-library.onrender.com
The site runs on Render's free plan, so the first visit after a quiet period can take 1–2 minutes to load.
## Features
**Reader**
- 
Browse the books on genre shelves (swipe or use the arrows to change shelf)
- 
Search books by title or author
- 
See basic information about a book: author, number of pages and estimated reading time
- 
Request a book and see its status: Waiting for approval, Currently reading, Returned or Rejected
- 
Save the current page and see reading progress in %

**Librarian**
- 
Approve or reject book requests
- 
See who has which book, the due dates and overdue fines
- 
Mark a book as returned with one click
- 
See which books have no free copies (To order list)
- 
Add new books
## Tech stack
- 
Backend: Python 3.12, Flask (REST API, Blueprints)
- 
Database: PostgreSQL on Neon (pg8000)
- 
Frontend: HTML (Jinja templates), Bootstrap 5, JavaScript
- 
Authentication: hashed passwords (werkzeug) and JWT tokens
- 
Deployment: Render with gunicorn
## Installation (run locally)
1. 
Clone the repository:
   
```
   
git clone https://github.com/yayra04/ude5007cm-web-dev-coursework.git
   
cd ude5007cm-web-dev-coursework
   
```
2. 
Create and activate a virtual environment (Windows PowerShell):
   
```
   
py -3.12 -m venv venv
   
.\venv\Scripts\Activate.ps1
   
```
3. 
Install the libraries:
   
```
   
python -m pip install -r requirements.txt
   
```
4. 
Copy `.env.example` to `.env` and fill in your own values (see Environment variables).
5. 
Create the database: in the Neon SQL Editor run these files in order:
   
`database/schema.sql`, `database/seed.sql`, `database/seed_more.sql`, `database/migration_loan_status.sql`
6. 
Start the server:
   
```
   
python app.py
   
```
7. 
Open http://127.0.0.1:5000 in the browser.
## Environment variables
| Name | What it is |
|------|------------|
| `DATABASE_URL` | Connection string of the PostgreSQL database (use the direct Neon connection, not the pooler) |
| `JWT_SECRET` | Long random secret used to sign login tokens |
The real values are never committed. `.env` is listed in `.gitignore`. On Render they are set as environment variables.
## Test accounts
| Role | Email | Password |
|------|-------|----------|
| Reader | yayra@example.com | secret123 |
| Librarian | librarian@example.com | library123 |
## Database
The database has four related tables: `users`, `shelves`, `books` and `loans`. One shelf has many books, and `loans` links users to the books they request and borrow.
![ER diagram](docs/er-diagram.png)
