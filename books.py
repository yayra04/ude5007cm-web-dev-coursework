from flask import Blueprint, request, jsonify

from auth import librarian_required
from db import get_connection

books_bp = Blueprint('books', __name__, url_prefix='/api')


def to_dicts(conn, rows):
    names = [column['name'] for column in conn.columns]
    return [dict(zip(names, row)) for row in rows]


def read_book_data(data):
    title = (data.get('title') or '').strip()
    author = (data.get('author') or '').strip()
    try:
        pages = int(data.get('pages'))
        shelf_id = int(data.get('shelf_id'))
        copies = int(data.get('total_copies', 1))
    except (TypeError, ValueError):
        return None, 'pages, shelf_id and total_copies must be numbers'
    if not title or not author or pages <= 0 or copies <= 0:
        return None, 'Title, author, pages and copies are required'
    return {'title': title, 'author': author, 'pages': pages,
            'shelf_id': shelf_id, 'copies': copies}, None


# ---------- Shelves ----------

@books_bp.route('/shelves')
def list_shelves():
    conn = get_connection()
    try:
        shelves = to_dicts(conn, conn.run('SELECT id, name FROM shelves ORDER BY id'))
    finally:
        conn.close()
    return jsonify(shelves), 200


@books_bp.route('/shelves', methods=['POST'])
@librarian_required
def create_shelf():
    name = ((request.get_json(silent=True) or {}).get('name') or '').strip()
    if not name:
        return jsonify(error='Shelf name is required'), 400
    conn = get_connection()
    try:
        if conn.run('SELECT id FROM shelves WHERE name = :name', name=name):
            return jsonify(error='Shelf already exists'), 409
        rows = conn.run('INSERT INTO shelves (name) VALUES (:name) RETURNING id', name=name)
    finally:
        conn.close()
    return jsonify(id=rows[0][0], name=name), 201


@books_bp.route('/shelves/<int:shelf_id>', methods=['PUT'])
@librarian_required
def update_shelf(shelf_id):
    name = ((request.get_json(silent=True) or {}).get('name') or '').strip()
    if not name:
        return jsonify(error='Shelf name is required'), 400
    conn = get_connection()
    try:
        rows = conn.run('UPDATE shelves SET name = :name WHERE id = :id RETURNING id',
                        name=name, id=shelf_id)
    finally:
        conn.close()
    if not rows:
        return jsonify(error='Shelf not found'), 404
    return jsonify(id=shelf_id, name=name), 200


@books_bp.route('/shelves/<int:shelf_id>', methods=['DELETE'])
@librarian_required
def delete_shelf(shelf_id):
    conn = get_connection()
    try:
        if conn.run('SELECT id FROM books WHERE shelf_id = :id LIMIT 1', id=shelf_id):
            return jsonify(error='Shelf still has books'), 409
        rows = conn.run('DELETE FROM shelves WHERE id = :id RETURNING id', id=shelf_id)
    finally:
        conn.close()
    if not rows:
        return jsonify(error='Shelf not found'), 404
    return '', 204


# ---------- Books ----------

BOOK_COLUMNS = ('SELECT b.id, b.title, b.author, b.pages, b.shelf_id, s.name AS shelf, '
                'b.total_copies, b.available_copies '
                'FROM books b JOIN shelves s ON s.id = b.shelf_id ')


def add_reading_time(book):
    book['reading_minutes'] = book['pages'] * 2
    return book


@books_bp.route('/books')
def list_books():
    search = (request.args.get('search') or '').strip()
    conn = get_connection()
    try:
        rows = conn.run(BOOK_COLUMNS +
                        'WHERE b.title ILIKE :q OR b.author ILIKE :q ORDER BY s.id, b.title',
                        q=f'%{search}%')
        books = [add_reading_time(book) for book in to_dicts(conn, rows)]
    finally:
        conn.close()
    return jsonify(books), 200


@books_bp.route('/books/<int:book_id>')
def get_book(book_id):
    conn = get_connection()
    try:
        rows = conn.run(BOOK_COLUMNS + 'WHERE b.id = :id', id=book_id)
        books = to_dicts(conn, rows)
    finally:
        conn.close()
    if not books:
        return jsonify(error='Book not found'), 404
    return jsonify(add_reading_time(books[0])), 200


@books_bp.route('/books', methods=['POST'])
@librarian_required
def create_book():
    book, error = read_book_data(request.get_json(silent=True) or {})
    if error:
        return jsonify(error=error), 400
    conn = get_connection()
    try:
        if not conn.run('SELECT id FROM shelves WHERE id = :id', id=book['shelf_id']):
            return jsonify(error='Shelf does not exist'), 400
        rows = conn.run(
            'INSERT INTO books (title, author, pages, shelf_id, total_copies, available_copies) '
            'VALUES (:title, :author, :pages, :shelf_id, :copies, :copies) RETURNING id',
            **book)
    finally:
        conn.close()
    return jsonify(id=rows[0][0], **book), 201


@books_bp.route('/books/<int:book_id>', methods=['PUT'])
@librarian_required
def update_book(book_id):
    book, error = read_book_data(request.get_json(silent=True) or {})
    if error:
        return jsonify(error=error), 400
    conn = get_connection()
    try:
        current = conn.run('SELECT total_copies, available_copies FROM books WHERE id = :id',
                           id=book_id)
        if not current:
            return jsonify(error='Book not found'), 404
        borrowed = current[0][0] - current[0][1]
        if book['copies'] < borrowed:
            return jsonify(error='Cannot have fewer copies than are currently borrowed'), 409
        if not conn.run('SELECT id FROM shelves WHERE id = :id', id=book['shelf_id']):
            return jsonify(error='Shelf does not exist'), 400
        conn.run(
            'UPDATE books SET title = :title, author = :author, pages = :pages, '
            'shelf_id = :shelf_id, total_copies = :copies, available_copies = :available '
            'WHERE id = :id',
            available=book['copies'] - borrowed, id=book_id, **book)
    finally:
        conn.close()
    return jsonify(id=book_id, **book), 200


@books_bp.route('/books/<int:book_id>', methods=['DELETE'])
@librarian_required
def delete_book(book_id):
    conn = get_connection()
    try:
        if conn.run('SELECT id FROM loans WHERE book_id = :id LIMIT 1', id=book_id):
            return jsonify(error='Book has loan history and cannot be deleted'), 409
        rows = conn.run('DELETE FROM books WHERE id = :id RETURNING id', id=book_id)
    finally:
        conn.close()
    if not rows:
        return jsonify(error='Book not found'), 404
    return '', 204