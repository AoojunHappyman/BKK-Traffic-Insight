"""Shared MySQL configuration. No credentials are logged or returned by APIs."""
import os
import ssl
from pathlib import Path

from dotenv import dotenv_values
import pymysql

ROOT = Path(__file__).resolve().parents[1]


def settings():
    values = {**dotenv_values(ROOT / '.env'), **os.environ}
    if not values.get('DB_USER'):
        raise ValueError('Set DB_USER and DB_PASSWORD in the local .env file')
    database = values.get('DB_NAME', 'bangkok_traffic')
    if database != 'bangkok_traffic':
        raise ValueError('This schema currently supports DB_NAME=bangkok_traffic only')
    config = dict(host=values.get('DB_HOST', '127.0.0.1'), port=int(values.get('DB_PORT', '3306')),
                  user=values['DB_USER'], password=values.get('DB_PASSWORD') or '',
                  database=database, charset='utf8mb4', connect_timeout=5,
                  read_timeout=30, write_timeout=30, autocommit=False,
                  cursorclass=pymysql.cursors.DictCursor)
    if values.get('DB_SSL_CA') == 'system':
        config['ssl'] = ssl.create_default_context()
    elif values.get('DB_SSL_CA_PEM'):
        config['ssl'] = ssl.create_default_context(cadata=values['DB_SSL_CA_PEM'])
    elif values.get('DB_SSL_CA'):
        config['ssl'] = ssl.create_default_context(cafile=values['DB_SSL_CA'])
    return config


def connect(with_database=True):
    config = settings()
    if not with_database:
        config.pop('database')
    return pymysql.connect(**config)
