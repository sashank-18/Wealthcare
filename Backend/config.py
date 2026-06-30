import os
import secrets
import logging
from pydantic_settings import BaseSettings

# Setup logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("config")

def get_fallback_secret_key() -> str:
    # First check environment or .env
    val = os.getenv("SECRET_KEY")
    if val:
        return val
    # Next check a local file
    secret_file = os.path.join(os.path.dirname(__file__), "jwt_secret.txt")
    if os.path.exists(secret_file):
        try:
            with open(secret_file, "r", encoding="utf-8") as f:
                return f.read().strip()
        except Exception:
            pass
    # Generate ephemeral key and log warning
    logger.warning("Generating ephemeral JWT SECRET_KEY. Instance-isolated! Use environment variable for horizontal scalability.")
    ephemeral = secrets.token_hex(32)
    try:
        with open(secret_file, "w", encoding="utf-8") as f:
            f.write(ephemeral)
    except Exception as e:
        logger.error(f"Failed to write ephemeral secret key to file: {e}")
    return ephemeral

class Settings(BaseSettings):
    SECRET_KEY: str = ""
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120  # 2 hours session expiry

    GROQ_API_KEY: str = ""
    DATABASE_URL: str = "sqlite:///./wealthcare.db"
    UPLOAD_DIR: str = "./uploads"
    VECTOR_DB_PATH: str = "./vector_db.json"

    # Optional Pinecone Settings
    PINECONE_API_KEY: str = ""
    PINECONE_ENV: str = ""
    PINECONE_INDEX: str = ""

    model_config = {
        "env_file": os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"),
        "env_file_encoding": "utf-8",
        "extra": "ignore"
    }

# Load Settings
settings = Settings()

# Validate and set JWT Secret Key fallback
if not settings.SECRET_KEY:
    settings.SECRET_KEY = get_fallback_secret_key()

# Create Upload Directory if it doesn't exist
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
