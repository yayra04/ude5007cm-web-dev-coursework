# Notes (day 1)

1. Flask: преподаватель рекомендовал, Node.js тоже разрешён. Выбрала Flask: Python проще, на курсе помогут.
2. Сервер (Flask) принимает запросы и отвечает. База (PostgreSQL в Neon) только хранит данные. База в интернете, чтобы опубликованный сайт мог до неё достучаться.
3. Таблицы: users (пользователи), shelves (полки-жанры), books (книги), loans (выдачи книг).
4. Связи: loans.user_id → users, loans.book_id → books, books.shelf_id → shelves. Это foreign key (ссылка по номеру строки).
5. Пароль хранится как хеш (scrypt): отпечаток в одну сторону, расшифровать нельзя. При входе сравниваются отпечатки.
6. Токен (JWT) как браслет в аквапарке: выдаётся при входе, внутри id и роль, подписан секретным ключом, живёт 2 часа.
7. Защита от SQL-инъекций: данные передаются отдельно от запроса (:email).


# Notes (day 2, 7 Dec)

8. Middleware (декораторы): token_required проверяет токен в заголовке Authorization: Bearer ...; librarian_required пускает только роль librarian.
9. 401 = не вошла (нет токена, поддельный или просрочен). 403 = вошла, но нет прав на это действие.
10. При регистрации роль всегда reader. Библиотекаря назначают вручную в базе. Это принцип наименьших привилегий (least privilege).
11. Книги и полки: смотреть может любой (GET), добавлять/менять/удалять только библиотекарь (POST/PUT/DELETE). Это CRUD.
12. Поиск: /api/books?search=... ищет по названию и автору (ILIKE, без учёта регистра).
13. Время чтения = страницы × 2 минуты (считается, а не хранится в базе).
14. Нельзя удалить полку с книгами или книгу с историей выдач (409), чтобы не потерять данные.

## 8 December
- Built the pages with Jinja templates (base.html is shared by all pages) and Bootstrap 5.
- The bookshelf loads shelves and books from my API with fetch() and draws each book as a spine.
- Shelves use the Bootstrap Carousel. The next shelf comes in from the left (I reversed it with CSS).
- Hover shows a card with author, genre, pages, reading time and my progress. On a phone you tap instead.
- Text from the database is added with textContent, not innerHTML, to prevent XSS.
- My books page: progress = current page / total pages x 100. The page number is checked in the browser and again on the server.
- Problem: Neon's pooled connection broke parallel requests with pg8000 ("unnamed prepared statement does not exist"). Fix: use the direct connection (removed "-pooler" from DATABASE_URL locally and on Render).
- AI helped generate the CSS and JavaScript for the pages; I tested them, changed the design to my idea and fixed the bugs.