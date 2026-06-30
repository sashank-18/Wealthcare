# Wealth Management: Multimodal Financial Intelligence & Earnings Analyst

An enterprise-grade, AI-powered Retrieval-Augmented Generation (RAG) system built with **FastAPI**, **SentenceTransformers**, and **Groq**. This portal helps portfolio managers and wealth analysts parse financial PDFs (earnings transcripts, reports, filings), run automatic structured SQL metric updates, and execute qualitative query routing for regulatory-compliant investment summaries.

## Core Architecture Features

1. **Secure JWT Sessions:** Stateless, cookie-backed token storage with `HttpOnly` and `SameSite` protections.
2. **Double-Engine RAG Database:**
   - **Structured Relational SQL:** SQLite/SQLAlchemy schema storing normalized indicators (revenue, operating income, margins, debt, EBITDA, EPS).
   - **Unstructured Vector Store:** Local NumPy/SQLite-backed high-speed vector retrieval using SentenceTransformers embeddings (`all-MiniLM-L6-v2`), with a fallback module for Pinecone.
3. **Intelligent Query Router:** Programmatic regex keyword classifier merged with a Groq Llama-3 model classifier to split query flows (SQL, Vector, or Hybrid).
4. **Advisory Compliance Middleware:** Automatic parsing constraints checking and disclaimer insertions on investment-related output.
5. **High-Fidelity UI:** Premium white glassmorphic design featuring custom css transitions and live financial charts powered by Chart.js.

---

## File Directory Structure

```text
/Wealthcare
│
├── backend/
│   ├── app.py                      # FastAPI Application config & routes
│   ├── config.py                   # Pydantic-settings & secret key handles
│   ├── database.py                 # SQLAlchemy engine & session generators
│   ├── models.py                   # SQLAlchemy schema mapping (User, Metric, etc.)
│   ├── schemas.py                  # Pydantic request/response validation schemas
│   │
│   ├── routers/
│   │   ├── auth.py                 # User signup, secure cookie logins, & signout
│   │   ├── upload.py               # File checks, secure paths & parsing pipeline
│   │   ├── chat.py                 # Context builders, history tracking & chat
│   │   ├── portfolio.py            # AI financial analysts advisory card generator
│   │   └── analytics.py            # Financial charts feed & dashboard stats
│   │
│   └── services/
│       ├── pdf_parser.py           # Table extracts (pdfplumber) & Hierarchical chunking
│       ├── embedding_service.py    # Local SentenceTransformer embeddings generator
│       ├── vector_store.py         # NumPy vector search indexer & Pinecone connector
│       ├── sql_engine.py           # NLP parsing & dynamic database metrics retrieval
│       ├── groq_service.py         # Groq LLM completions gateway (Llama-3/Mixtral)
│       ├── router_engine.py        # Ambiguity classifier routing logic
│       └── compliance_service.py   # Automated disclaimer appender
│
├── frontend/
│   ├── index.html                  # Sleek glassmorphism sign-in terminal
│   ├── dashboard.html              # Central dashboard views, chatbot workspace
│   ├── css/
│   │   └── style.css               # Premium light CSS theme styling
│   └── js/
│       └── app.js                  # UI controllers, chart setups & validations
│
├── requirements.txt                # System packages
├── .env.example                    # Environmental configuration templates
└── README.md                       # Comprehensive guide
```

---

## Quick Setup Instructions

### 1. Prerequisites
- **Python 3.9 - 3.11** installed on your Windows system.
- A **Groq API Key** (Get one at [console.groq.com](https://console.groq.com/)).

### 2. Environment Setup
Create the virtual environment and install all packages:
```powershell
# Create venv
python -m venv venv

# Activate venv
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt
```

### 3. Key Configuration
Create a `.env` file in the root workspace (copied from `.env.example` template) and configure your Groq key:
```env
SECRET_KEY=949f28a7e0e7a2df2f7c0302b1fdb5b64bcbe31df95bc9be0d3db7bebe8ab9f9
GROQ_API_KEY=your_actual_groq_api_key_here
DATABASE_URL=sqlite:///./wealthcare.db
```

### 4. Running the Application
Start the FastAPI uvicorn development server:
```powershell
uvicorn backend.app:app --reload --host 127.0.0.1 --port 8000
```
Open a browser and navigate to **`http://127.0.0.1:8000`** to access the login terminal.

---

## Technical Verification Guidelines

1. **User Auth Flow:** Click "Register" to create a test user (e.g. `analyst@firm.com`), then log in. The application sets an `HttpOnly` session cookie named `auth_token`.
2. **Document Parsing Pipeline:** Go to **Upload Documents** and select/drag a financial PDF (e.g., an Apple Q3 earnings statement). The upload screen shows progress while the backend:
   - Checks the magic bytes `%PDF-`.
   - Renames the file to a secure UUID to prevent directory traversal attacks.
   - Extracts tables and text, running the hierarchical chunker.
   - Computes vectors locally via SentenceTransformers and stores them in the vector db index.
   - Dynamically scans for KPIs and populates the SQLite metrics database.
3. **Dashboard KPI Refresh:** After uploading, go back to **Dashboard**. The KPIs for Uploaded Reports and Tracked Companies will increment. You will see interactive line, bar, and pie charts reflecting the newly extracted data.
4. **Intelligent Chat Queries:**
   - *SQL Route (Calculations/Comparisons):* Ask "What was the revenue and EPS?" or "Compare companies." The router chooses the SQL route, queries the SQLite DB, and provides the exact metrics.
   - *Vector Route (Qualitative Outlook):* Ask "What does management say about AI investments?" or "What are the risk factors?" The router fetches relevant text paragraphs from the vector index and explains the sentiment.
5. **Portfolio Assessment:** Click **Run Portfolio Assessment** under *Portfolio Analysis* to generate AI advisory recommendations (bullish, bearish, allocation weights, confidence values) with compliance disclaimers automatically appended.
