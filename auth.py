import os
from datetime import datetime, timedelta, timezone

import jwt
from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash

from db import get_connection

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')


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
        return jsonify(error='Invalid email or password'), 401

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