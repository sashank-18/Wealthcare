import datetime
from typing import List, Optional, Any
from pydantic import BaseModel, EmailStr, Field

# User Schemas
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)

class UserResponse(BaseModel):
    id: int
    email: EmailStr
    created_at: datetime.datetime

    class Config:
        from_attributes = True

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# Document Schemas
class DocumentResponse(BaseModel):
    id: int
    filename: str
    company: Optional[str]
    fiscal_year: Optional[int]
    quarter: Optional[str]
    file_size: int
    uploaded_at: datetime.datetime
    status: str

    class Config:
        from_attributes = True

# Financial Metric Schemas
class FinancialMetricBase(BaseModel):
    company: str
    year: int
    quarter: str
    revenue: Optional[float] = None
    operating_income: Optional[float] = None
    gross_margin: Optional[float] = None
    net_margin: Optional[float] = None
    ebitda: Optional[float] = None
    eps: Optional[float] = None
    cash_flow: Optional[float] = None
    total_debt: Optional[float] = None
    operating_expenses: Optional[float] = None
    yoy_growth: Optional[float] = None
    qoq_growth: Optional[float] = None

class FinancialMetricCreate(FinancialMetricBase):
    document_id: int

class FinancialMetricResponse(FinancialMetricBase):
    id: int
    document_id: int
    created_at: datetime.datetime

    class Config:
        from_attributes = True

# Chat Schemas
class ChatQuery(BaseModel):
    message: str
    session_id: Optional[str] = None

class SourceCitation(BaseModel):
    filename: str
    page: Optional[int] = None
    snippet: str
    company: Optional[str] = None

class ChatResponse(BaseModel):
    session_id: str
    role: str = "assistant"
    content: str
    sources: List[SourceCitation] = []
    route: str
    timestamp: datetime.datetime

# Query Log Response
class QueryLogResponse(BaseModel):
    id: int
    query: str
    route: str
    response: str
    timestamp: datetime.datetime

    class Config:
        from_attributes = True

# Session response
class ChatSessionResponse(BaseModel):
    id: str
    title: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True

# Portfolio Analysis Schemas
class PortfolioRecommendationResponse(BaseModel):
    company: str
    year: int
    quarter: str
    bullish_factors: List[str]
    bearish_factors: List[str]
    risk_assessment: str
    suggested_allocation: float  # Percentage, e.g. 5.0
    confidence_score: float     # 0.0 to 10.0
    key_evidence: str
    disclaimer: str

# Dashboard Stats Schema
class DashboardStats(BaseModel):
    total_reports: int
    companies_tracked: int
    avg_portfolio_score: float
    latest_recommendation: Optional[str]
    recent_queries: List[QueryLogResponse]
    market_sentiment: str  # Bullish, Neutral, Bearish
