import os
import ssl
from urllib.parse import urlparse

import pg8000.native
from dotenv import load_dotenv

load_dotenv()


def get_connection():
    url = urlparse(os.getenv('DATABASE_URL'))
    return pg8000.native.Connection(
        user=url.username,
        password=url.password,
        host=url.hostname,
        port=url.port or 5432,
        database=url.path.lstrip('/'),
        ssl_context=ssl.create_default_context(),
    )