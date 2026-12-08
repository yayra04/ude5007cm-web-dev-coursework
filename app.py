import logging
import os

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template

load_dotenv()

from auth import auth_bp  # noqa: E402
from books import books_bp  # noqa: E402
from loans import loans_bp  # noqa: E402

if not os.getenv('JWT_SECRET') or not os.getenv('DATABASE_URL'):
    raise RuntimeError('JWT_SECRET and DATABASE_URL must be set')

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024

app.register_blueprint(auth_bp)
app.register_blueprint(books_bp)
app.register_blueprint(loans_bp)


@app.after_request
def add_security_headers(response):
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options'] = 'DENY'
    response.headers['Referrer-Policy'] = 'no-referrer'
    return response


@app.route('/')
def shelf_page():
    return render_template('shelf.html')


@app.route('/login')
def login_page():
    return render_template('login.html')


@app.route('/register')
def register_page():
    return render_template('register.html')


@app.route('/my-books')
def my_books_page():
    return render_template('my_books.html')


@app.route('/librarian')
def librarian_page():
    return render_template('librarian.html')


@app.route('/api/health')
def health():
    return jsonify(status='ok'), 200


@app.errorhandler(404)
def not_found(error):
    return jsonify(error='Not found'), 404


@app.errorhandler(413)
def too_large(error):
    return jsonify(error='Request is too large'), 413


@app.errorhandler(500)
def server_error(error):
    return jsonify(error='Internal server error'), 500


if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    app.run(port=port, debug=True)