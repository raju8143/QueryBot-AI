from pathlib import Path

from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings


ENCRYPTED_PREFIX = "enc:v1:"

KEY_PATH = (
    Path(settings.BASE_DIR)
    / "private"
    / "database_password.key"
)


def get_fernet():
    if not KEY_PATH.exists():
        raise RuntimeError("Database encryption key not found.")

    key = KEY_PATH.read_bytes().strip()

    return Fernet(key)


def encrypt_password(password):
    if not password:
        return password

    if password.startswith(ENCRYPTED_PREFIX):
        return password

    encrypted = get_fernet().encrypt(password.encode("utf-8"))

    return ENCRYPTED_PREFIX + encrypted.decode("utf-8")


def decrypt_password(password):
    if not password:
        return password

    # Support passwords saved before encryption was introduced.
    if not password.startswith(ENCRYPTED_PREFIX):
        return password

    encrypted_value = password[len(ENCRYPTED_PREFIX):]

    try:
        decrypted = get_fernet().decrypt(
            encrypted_value.encode("utf-8")
        )

        return decrypted.decode("utf-8")

    except InvalidToken as error:
        raise RuntimeError(
            "Database password could not be decrypted. "
            "Check the encryption key."
        ) from error