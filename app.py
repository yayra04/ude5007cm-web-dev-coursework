import os
from dotenv import load_dotenv
from flask import Flask, jsonify
from db import get_connection

load_dotenv()

app = Flask(__name__)

@app.route('/api/health')
def health():
    return jsonify(status='ok'), 200

@app.route('/api/db-check')
def db_check():
    conn = get_connection()
    result = conn.run('SELECT version()')
    conn.close()
    return jsonify(database=result[0][0]), 200

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    app.run(port=port, debug=True)