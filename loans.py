from datetime import date, timedelta

from flask import Blueprint, request, jsonify, g

from auth import token_required, librarian_required
from books import to_dicts
from db import get_connection

loans_bp = Blueprint('loans', __name__, url_prefix='/api')

LOAN_DAYS = 14
FINE_PER_DAY = 0.50

# A loan goes: pending (reader asked) -> active (librarian approved) -> returned.
# The librarian can also reject a pending request.
LOAN_COLUMNS = (
    'SELECT l.id, l.book_id, b.title, b.author, b.pages, u.name AS reader, '
    'l.status, l.borrowed_at, l.due_date, l.returned_at, l.current_page, l.fine, '
    'l.current_page * 100 / b.pages AS progress_percent '
    'FROM loans l JOIN books b ON b.id = l.book_id JOIN users u ON u.id = l.user_id '
)


def calculate_fine(due_date, returned_at=None):
    end = returned_at or date.today()
    return max((end - due_date).days, 0) * FINE_PER_DAY


def serialize(loan):
    active = loan['status'] == 'active'
    loan['overdue'] = active and date.today() > loan['due_date']
    if active:
        loan['fine'] = calculate_fine(loan['due_date'])
    else:
        loan['fine'] = float(loan['fine'] or 0)
    for key in ('borrowed_at', 'due_date', 'returned_at'):
        if loan[key] is not None:
            loan[key] = loan[key].isoformat()
    return loan


@loans_bp.route('/loans', methods=['POST'])
@token_required
def request_book():
    """A reader asks for a book. No copy is taken until the librarian approves."""
    data = request.get_json(silent=True) or {}
    try:
        book_id = int(data.get('book_id'))
    except (TypeError, ValueError):
        return jsonify(error='book_id must be a number'), 400

    conn = get_connection()
    try:
        if conn.run("SELECT id FROM loans WHERE user_id = :u AND book_id = :b "
                    "AND status IN ('pending', 'active')", u=g.user_id, b=book_id):
            return jsonify(error='You already asked for this book'), 409

        book = conn.run('SELECT available_copies FROM books WHERE id = :b', b=book_id)
        if not book:
            return jsonify(error='Book not found'), 404
        if book[0][0] < 1:
            return jsonify(error='No copies available'), 409

        rows = conn.run("INSERT INTO loans (user_id, book_id, status) "
                        "VALUES (:u, :b, 'pending') RETURNING id", u=g.user_id, b=book_id)
    finally:
        conn.close()
    return jsonify(id=rows[0][0], book_id=book_id, status='pending'), 201


@loans_bp.route('/loans/my')
@token_required
def my_loans():
    conn = get_connection()
    try:
        rows = conn.run(LOAN_COLUMNS + 'WHERE l.user_id = :u '
                        'ORDER BY l.returned_at IS NOT NULL, l.borrowed_at DESC', u=g.user_id)
        loans = [serialize(loan) for loan in to_dicts(conn, rows)]
    finally:
        conn.close()
    return jsonify(loans), 200


@loans_bp.route('/loans/<int:loan_id>/progress', methods=['PATCH'])
@token_required
def update_progress(loan_id):
    data = request.get_json(silent=True) or {}
    try:
        page = int(data.get('current_page'))
    except (TypeError, ValueError):
        return jsonify(error='current_page must be a number'), 400

    conn = get_connection()
    try:
        rows = conn.run("SELECT b.pages FROM loans l JOIN books b ON b.id = l.book_id "
                        "WHERE l.id = :id AND l.user_id = :u AND l.status = 'active'",
                        id=loan_id, u=g.user_id)
        if not rows:
            return jsonify(error='Active loan not found'), 404
        pages = rows[0][0]
        if page < 0 or page > pages:
            return jsonify(error=f'Page must be between 0 and {pages}'), 400
        conn.run('UPDATE loans SET current_page = :p WHERE id = :id', p=page, id=loan_id)
    finally:
        conn.close()
    return jsonify(id=loan_id, current_page=page, progress_percent=page * 100 // pages), 200


@loans_bp.route('/loans/<int:loan_id>/approve', methods=['POST'])
@librarian_required
def approve_loan(loan_id):
    """The librarian gives the book out: one copy is taken and the 14 days start."""
    due_date = date.today() + timedelta(days=LOAN_DAYS)
    conn = get_connection()
    try:
        rows = conn.run("SELECT book_id FROM loans WHERE id = :id AND status = 'pending'",
                        id=loan_id)
        if not rows:
            return jsonify(error='Pending request not found'), 404
        book_id = rows[0][0]

        conn.run('START TRANSACTION')
        taken = conn.run('UPDATE books SET available_copies = available_copies - 1 '
                         'WHERE id = :b AND available_copies > 0 RETURNING id', b=book_id)
        if not taken:
            conn.run('ROLLBACK')
            return jsonify(error='No copies available'), 409
        conn.run("UPDATE loans SET status = 'active', borrowed_at = CURRENT_DATE, "
                 "due_date = :due WHERE id = :id", due=due_date, id=loan_id)
        conn.run('COMMIT')
    finally:
        conn.close()
    return jsonify(id=loan_id, status='active', due_date=due_date.isoformat()), 200


@loans_bp.route('/loans/<int:loan_id>/reject', methods=['POST'])
@librarian_required
def reject_loan(loan_id):
    conn = get_connection()
    try:
        rows = conn.run("UPDATE loans SET status = 'rejected' "
                        "WHERE id = :id AND status = 'pending' RETURNING id", id=loan_id)
    finally:
        conn.close()
    if not rows:
        return jsonify(error='Pending request not found'), 404
    return jsonify(id=loan_id, status='rejected'), 200


@loans_bp.route('/loans/<int:loan_id>/return', methods=['POST'])
@librarian_required
def return_book(loan_id):
    """The reader brings the book to the desk and the librarian marks it as returned."""
    conn = get_connection()
    try:
        rows = conn.run("SELECT book_id, due_date FROM loans "
                        "WHERE id = :id AND status = 'active'", id=loan_id)
        if not rows:
            return jsonify(error='Active loan not found'), 404
        book_id, due_date = rows[0]

        fine = calculate_fine(due_date)
        conn.run('START TRANSACTION')
        conn.run("UPDATE loans SET status = 'returned', returned_at = CURRENT_DATE, "
                 "fine = :fine WHERE id = :id", fine=fine, id=loan_id)
        conn.run('UPDATE books SET available_copies = available_copies + 1 WHERE id = :b',
                 b=book_id)
        conn.run('COMMIT')
    finally:
        conn.close()
    return jsonify(id=loan_id, returned_at=date.today().isoformat(), fine=fine), 200


@loans_bp.route('/loans/requests')
@librarian_required
def pending_requests():
    conn = get_connection()
    try:
        rows = conn.run(LOAN_COLUMNS + "WHERE l.status = 'pending' ORDER BY l.borrowed_at")
        loans = [serialize(loan) for loan in to_dicts(conn, rows)]
    finally:
        conn.close()
    return jsonify(loans), 200


@loans_bp.route('/loans')
@librarian_required
def active_loans():
    conn = get_connection()
    try:
        rows = conn.run(LOAN_COLUMNS + "WHERE l.status = 'active' ORDER BY l.due_date")
        loans = [serialize(loan) for loan in to_dicts(conn, rows)]
    finally:
        conn.close()
    return jsonify(loans), 200