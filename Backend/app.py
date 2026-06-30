import os
import logging
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from backend.config import settings
from backend.database import engine, Base
from backend.routers import auth, upload, chat, portfolio, analytics
from backend.services.embedding_service import EmbeddingService

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("app")

# Initialize SQLite database tables
try:
    logger.info("Initializing database schemas...")
    Base.metadata.create_all(bind=engine)
    logger.info("Database schemas initialized.")
    
    # Pre-load embedding model to avoid first-query delays
    logger.info("Pre-loading SentenceTransformers local embedding model...")
    EmbeddingService.get_model()
    logger.info("Embedding model pre-loaded successfully.")
except Exception as e:
    logger.critical(f"Database initialization failed: {e}")


# Create FastAPI instance
app = FastAPI(
    title="Wealth Management: Multimodal Financial Intelligence & Earnings Analyst",
    description="Enterprise-grade AI-powered RAG system for quarterly financial analysis.",
    version="1.0.0"
)

# CORS Configuration - Restrict to localhost development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:8000", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "PUT", "OPTIONS"],
    allow_headers=["*"],
)

# Custom Security Headers Middleware
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response: Response = await call_next(request)
    
    # Secure HTTP Headers (as per OWASP and mandatory secure web guidelines)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://unpkg.com; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com; "
        "img-src 'self' data:; "
        "connect-src 'self';"
    )

    return response

# Register API routers under /api namespace
app.include_router(auth.router, prefix="/api")
app.include_router(upload.router, prefix="/api")
app.include_router(chat.router, prefix="/api")
app.include_router(portfolio.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")

# Define frontend static paths
FRONTEND_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend")
os.makedirs(FRONTEND_DIR, exist_ok=True)
os.makedirs(os.path.join(FRONTEND_DIR, "css"), exist_ok=True)
os.makedirs(os.path.join(FRONTEND_DIR, "js"), exist_ok=True)

# Mount CSS & JS static resources
app.mount("/css", StaticFiles(directory=os.path.join(FRONTEND_DIR, "css")), name="css")
app.mount("/js", StaticFiles(directory=os.path.join(FRONTEND_DIR, "js")), name="js")

# Route root requests to index page
@app.get("/")
def get_index():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))

# Route dashboard view
@app.get("/dashboard")
def get_dashboard():
    return FileResponse(os.path.join(FRONTEND_DIR, "dashboard.html"))
