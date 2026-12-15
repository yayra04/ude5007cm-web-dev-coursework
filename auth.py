import logging
import os
import time
from collections import defaultdict, deque
from functools import wraps
from flask import g
from datetime import datetime, timedelta, timezone

import jwt
from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash

from db import get_connection

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')
logger = logging.getLogger(__name__)


# Rate limiting: at most 5 failed logins per minute from one IP address.
LOGIN_LIMIT = 5
LOGIN_WINDOW = 60
failed_logins = defaultdict(deque)


def client_ip():
    # On Render the real address is in X-Forwarded-For (Render is a proxy).
    forwarded = request.headers.get('X-Forwarded-For', '')
    return forwarded.split(',')[0].strip() or request.remote_addr


def too_many_attempts(ip):
    attempts = failed_logins[ip]
    now = time.time()
    while attempts and now - attempts[0] > LOGIN_WINDOW:
        attempts.popleft()
    return len(attempts) >= LOGIN_LIMIT


def token_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        header = request.headers.get('Authorization', '')
        if not header.startswith('Bearer '):
            return jsonify(error='Missing token'), 401
        try:
            payload = jwt.decode(header[7:], os.getenv('JWT_SECRET'), algorithms=['HS256'])
        except jwt.ExpiredSignatureError:
            return jsonify(error='Token expired'), 401
        except jwt.InvalidTokenError:
            return jsonify(error='Invalid token'), 401
        g.user_id = int(payload['sub'])
        g.role = payload['role']
        return view(*args, **kwargs)
    return wrapper


def librarian_required(view):
    @wraps(view)
    @token_required
    def wrapper(*args, **kwargs):
        if g.role != 'librarian':
            return jsonify(error='Librarian access only'), 403
        return view(*args, **kwargs)
    return wrapper


@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip()
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not name or not email or len(password) < 8:
        return jsonify(error='Name, email and a password of at least 8 characters are required'), 400
    if '@' not in email:
        return jsonify(error='Invalid email address'), 400

    conn = get_connection()
    try:
        if conn.run('SELECT id FROM users WHERE email = :email', email=email):
            return jsonify(error='This email is already registered'), 409

        password_hash = generate_password_hash(password)
        rows = conn.run(
            'INSERT INTO users (name, email, password_hash) '
            'VALUES (:name, :email, :password_hash) RETURNING id',
            name=name, email=email, password_hash=password_hash,
        )
    finally:
        conn.close()

    return jsonify(id=rows[0][0], name=name, email=email, role='reader'), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    ip = client_ip()
    if too_many_attempts(ip):
        return jsonify(error='Too many failed logins. Please wait a minute and try again.'), 429

    if not email or not password:
        return jsonify(error='Email and password are required'), 400

    conn = get_connection()
    try:
        rows = conn.run(
            'SELECT id, name, password_hash, role FROM users WHERE email = :email',
            email=email,
        )
    finally:
        conn.close()

    if not rows or not check_password_hash(rows[0][2], password):
        failed_logins[ip].append(time.time())
        logger.warning('Failed login for %s', email)
        return jsonify(error='Invalid email or password'), 401

    failed_logins.pop(ip, None)
    logger.info('Successful login for %s', email)
    user_id, name, _, role = rows[0]
    token = jwt.encode(
        {
            'sub': str(user_id),
            'role': role,
            'exp': datetime.now(timezone.utc) + timedelta(hours=2),
        },
        os.getenv('JWT_SECRET'),
        algorithm='HS256',
    )
    return jsonify(token=token, user={'id': user_id, 'name': name, 'role': role}), 200


@auth_bp.route('/me')
@token_required
def me():
    return jsonify(id=g.user_id, role=g.role), 200