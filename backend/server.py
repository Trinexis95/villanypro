from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
from emergentintegrations.llm.chat import LlmChat, UserMessage
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'default_secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRATION_HOURS = int(os.environ.get('JWT_EXPIRATION_HOURS', 24))

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Security
security = HTTPBearer()

app = FastAPI(title="VillanyPro - Villanyszerelő Cégirányítási Rendszer")
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============ MODELS ============

class UserRole:
    ADMIN = "admin"
    WORKER = "worker"
    CUSTOMER = "customer"

class UserBase(BaseModel):
    email: EmailStr
    name: str
    phone: Optional[str] = None
    role: str = UserRole.CUSTOMER

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: Optional[str] = None
    role: str = UserRole.CUSTOMER

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    phone: Optional[str] = None
    role: str
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class CustomerCreate(BaseModel):
    name: str
    email: Optional[str] = None
    phone: str
    address: str
    city: str
    postal_code: Optional[str] = None
    notes: Optional[str] = None

class CustomerResponse(BaseModel):
    id: str
    name: str
    email: Optional[str] = None
    phone: str
    address: str
    city: str
    postal_code: Optional[str] = None
    notes: Optional[str] = None
    created_at: str
    user_id: Optional[str] = None

class JobStatus:
    PENDING = "pending"
    SCHEDULED = "scheduled"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"

class JobCreate(BaseModel):
    title: str
    description: str
    customer_id: str
    address: str
    scheduled_date: Optional[str] = None
    scheduled_time: Optional[str] = None
    estimated_hours: Optional[float] = None
    assigned_worker_id: Optional[str] = None
    priority: str = "normal"

class JobResponse(BaseModel):
    id: str
    title: str
    description: str
    customer_id: str
    customer_name: Optional[str] = None
    address: str
    status: str
    scheduled_date: Optional[str] = None
    scheduled_time: Optional[str] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    assigned_worker_id: Optional[str] = None
    assigned_worker_name: Optional[str] = None
    priority: str
    created_at: str
    completed_at: Optional[str] = None

class JobUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    address: Optional[str] = None
    status: Optional[str] = None
    scheduled_date: Optional[str] = None
    scheduled_time: Optional[str] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    assigned_worker_id: Optional[str] = None
    priority: Optional[str] = None

class QuoteItemCreate(BaseModel):
    description: str
    quantity: float
    unit: str
    unit_price: float

class QuoteCreate(BaseModel):
    customer_id: str
    job_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    items: List[QuoteItemCreate] = []
    labor_hours: Optional[float] = None
    hourly_rate: Optional[float] = None
    valid_until: Optional[str] = None

class QuoteResponse(BaseModel):
    id: str
    customer_id: str
    customer_name: Optional[str] = None
    job_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    items: List[dict]
    labor_hours: Optional[float] = None
    hourly_rate: Optional[float] = None
    labor_cost: float
    materials_cost: float
    total_cost: float
    status: str
    valid_until: Optional[str] = None
    created_at: str

class InvoiceCreate(BaseModel):
    customer_id: str
    job_id: Optional[str] = None
    quote_id: Optional[str] = None
    title: str
    items: List[QuoteItemCreate] = []
    labor_hours: Optional[float] = None
    hourly_rate: Optional[float] = None
    due_date: Optional[str] = None

class InvoiceResponse(BaseModel):
    id: str
    invoice_number: str
    customer_id: str
    customer_name: Optional[str] = None
    job_id: Optional[str] = None
    quote_id: Optional[str] = None
    title: str
    items: List[dict]
    labor_hours: Optional[float] = None
    hourly_rate: Optional[float] = None
    labor_cost: float
    materials_cost: float
    total_cost: float
    status: str
    due_date: Optional[str] = None
    paid_date: Optional[str] = None
    created_at: str

class InventoryItemCreate(BaseModel):
    name: str
    description: Optional[str] = None
    category: str
    quantity: float
    unit: str
    unit_price: float
    min_quantity: Optional[float] = None
    supplier: Optional[str] = None

class InventoryItemResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    category: str
    quantity: float
    unit: str
    unit_price: float
    min_quantity: Optional[float] = None
    supplier: Optional[str] = None
    created_at: str
    updated_at: str

class TimeEntryCreate(BaseModel):
    job_id: str
    date: str
    hours: float
    description: Optional[str] = None

class TimeEntryResponse(BaseModel):
    id: str
    worker_id: str
    worker_name: Optional[str] = None
    job_id: str
    job_title: Optional[str] = None
    date: str
    hours: float
    description: Optional[str] = None
    created_at: str

class AIQuoteRequest(BaseModel):
    job_description: str
    customer_id: Optional[str] = None

class DashboardStats(BaseModel):
    total_jobs: int
    pending_jobs: int
    in_progress_jobs: int
    completed_jobs: int
    total_customers: int
    total_revenue: float
    pending_invoices: float
    total_workers: int
    low_stock_items: int

# ============ AUTH HELPERS ============

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Érvénytelen token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="Felhasználó nem található")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token lejárt")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Érvénytelen token")

def require_role(allowed_roles: List[str]):
    async def role_checker(current_user: dict = Depends(get_current_user)):
        if current_user["role"] not in allowed_roles:
            raise HTTPException(status_code=403, detail="Nincs jogosultság")
        return current_user
    return role_checker

# ============ AUTH ROUTES ============

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Ez az email már regisztrálva van")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "name": user_data.name,
        "phone": user_data.phone,
        "role": user_data.role,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    access_token = create_access_token({"sub": user_id, "role": user_data.role})
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=user_id,
            email=user_data.email,
            name=user_data.name,
            phone=user_data.phone,
            role=user_data.role,
            created_at=user_doc["created_at"]
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Hibás email vagy jelszó")
    
    access_token = create_access_token({"sub": user["id"], "role": user["role"]})
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            phone=user.get("phone"),
            role=user["role"],
            created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        name=current_user["name"],
        phone=current_user.get("phone"),
        role=current_user["role"],
        created_at=current_user["created_at"]
    )

# ============ CUSTOMER ROUTES ============

@api_router.post("/customers", response_model=CustomerResponse)
async def create_customer(customer: CustomerCreate, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    customer_id = str(uuid.uuid4())
    customer_doc = {
        "id": customer_id,
        **customer.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "user_id": None
    }
    await db.customers.insert_one(customer_doc)
    return CustomerResponse(**{k: v for k, v in customer_doc.items() if k != "_id"})

@api_router.get("/customers", response_model=List[CustomerResponse])
async def get_customers(current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    customers = await db.customers.find({}, {"_id": 0}).to_list(1000)
    return [CustomerResponse(**c) for c in customers]

@api_router.get("/customers/{customer_id}", response_model=CustomerResponse)
async def get_customer(customer_id: str, current_user: dict = Depends(get_current_user)):
    customer = await db.customers.find_one({"id": customer_id}, {"_id": 0})
    if not customer:
        raise HTTPException(status_code=404, detail="Ügyfél nem található")
    if current_user["role"] == UserRole.CUSTOMER and customer.get("user_id") != current_user["id"]:
        raise HTTPException(status_code=403, detail="Nincs jogosultság")
    return CustomerResponse(**customer)

@api_router.put("/customers/{customer_id}", response_model=CustomerResponse)
async def update_customer(customer_id: str, customer: CustomerCreate, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    result = await db.customers.update_one(
        {"id": customer_id},
        {"$set": customer.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Ügyfél nem található")
    updated = await db.customers.find_one({"id": customer_id}, {"_id": 0})
    return CustomerResponse(**updated)

@api_router.delete("/customers/{customer_id}")
async def delete_customer(customer_id: str, current_user: dict = Depends(require_role([UserRole.ADMIN]))):
    result = await db.customers.delete_one({"id": customer_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ügyfél nem található")
    return {"message": "Ügyfél sikeresen törölve"}

# ============ JOB ROUTES ============

@api_router.post("/jobs", response_model=JobResponse)
async def create_job(job: JobCreate, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    customer = await db.customers.find_one({"id": job.customer_id}, {"_id": 0})
    worker = None
    if job.assigned_worker_id:
        worker = await db.users.find_one({"id": job.assigned_worker_id}, {"_id": 0})
    
    job_id = str(uuid.uuid4())
    job_doc = {
        "id": job_id,
        **job.model_dump(),
        "status": JobStatus.PENDING,
        "customer_name": customer["name"] if customer else None,
        "assigned_worker_name": worker["name"] if worker else None,
        "actual_hours": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "completed_at": None
    }
    await db.jobs.insert_one(job_doc)
    return JobResponse(**{k: v for k, v in job_doc.items() if k != "_id"})

@api_router.get("/jobs", response_model=List[JobResponse])
async def get_jobs(status: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if current_user["role"] == UserRole.WORKER:
        query["assigned_worker_id"] = current_user["id"]
    elif current_user["role"] == UserRole.CUSTOMER:
        customer = await db.customers.find_one({"user_id": current_user["id"]}, {"_id": 0})
        if customer:
            query["customer_id"] = customer["id"]
        else:
            return []
    
    if status:
        query["status"] = status
    
    jobs = await db.jobs.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [JobResponse(**j) for j in jobs]

@api_router.get("/jobs/{job_id}", response_model=JobResponse)
async def get_job(job_id: str, current_user: dict = Depends(get_current_user)):
    job = await db.jobs.find_one({"id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Munka nem található")
    return JobResponse(**job)

@api_router.put("/jobs/{job_id}", response_model=JobResponse)
async def update_job(job_id: str, job_update: JobUpdate, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    update_data = {k: v for k, v in job_update.model_dump().items() if v is not None}
    
    if "assigned_worker_id" in update_data:
        worker = await db.users.find_one({"id": update_data["assigned_worker_id"]}, {"_id": 0})
        update_data["assigned_worker_name"] = worker["name"] if worker else None
    
    if update_data.get("status") == JobStatus.COMPLETED:
        update_data["completed_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.jobs.update_one({"id": job_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Munka nem található")
    
    updated = await db.jobs.find_one({"id": job_id}, {"_id": 0})
    return JobResponse(**updated)

@api_router.delete("/jobs/{job_id}")
async def delete_job(job_id: str, current_user: dict = Depends(require_role([UserRole.ADMIN]))):
    result = await db.jobs.delete_one({"id": job_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Munka nem található")
    return {"message": "Munka sikeresen törölve"}

# ============ QUOTE ROUTES ============

@api_router.post("/quotes", response_model=QuoteResponse)
async def create_quote(quote: QuoteCreate, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    customer = await db.customers.find_one({"id": quote.customer_id}, {"_id": 0})
    
    items = [item.model_dump() for item in quote.items]
    materials_cost = sum(item["quantity"] * item["unit_price"] for item in items)
    labor_cost = (quote.labor_hours or 0) * (quote.hourly_rate or 0)
    total_cost = materials_cost + labor_cost
    
    quote_id = str(uuid.uuid4())
    quote_doc = {
        "id": quote_id,
        "customer_id": quote.customer_id,
        "customer_name": customer["name"] if customer else None,
        "job_id": quote.job_id,
        "title": quote.title,
        "description": quote.description,
        "items": items,
        "labor_hours": quote.labor_hours,
        "hourly_rate": quote.hourly_rate,
        "labor_cost": labor_cost,
        "materials_cost": materials_cost,
        "total_cost": total_cost,
        "status": "draft",
        "valid_until": quote.valid_until,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.quotes.insert_one(quote_doc)
    return QuoteResponse(**{k: v for k, v in quote_doc.items() if k != "_id"})

@api_router.get("/quotes", response_model=List[QuoteResponse])
async def get_quotes(current_user: dict = Depends(get_current_user)):
    query = {}
    if current_user["role"] == UserRole.CUSTOMER:
        customer = await db.customers.find_one({"user_id": current_user["id"]}, {"_id": 0})
        if customer:
            query["customer_id"] = customer["id"]
        else:
            return []
    
    quotes = await db.quotes.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [QuoteResponse(**q) for q in quotes]

@api_router.get("/quotes/{quote_id}", response_model=QuoteResponse)
async def get_quote(quote_id: str, current_user: dict = Depends(get_current_user)):
    quote = await db.quotes.find_one({"id": quote_id}, {"_id": 0})
    if not quote:
        raise HTTPException(status_code=404, detail="Ajánlat nem található")
    return QuoteResponse(**quote)

@api_router.put("/quotes/{quote_id}/status")
async def update_quote_status(quote_id: str, status: str, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    result = await db.quotes.update_one({"id": quote_id}, {"$set": {"status": status}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Ajánlat nem található")
    return {"message": "Státusz frissítve"}

@api_router.delete("/quotes/{quote_id}")
async def delete_quote(quote_id: str, current_user: dict = Depends(require_role([UserRole.ADMIN]))):
    result = await db.quotes.delete_one({"id": quote_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ajánlat nem található")
    return {"message": "Ajánlat sikeresen törölve"}

# ============ AI QUOTE GENERATION ============

@api_router.post("/quotes/generate-ai")
async def generate_ai_quote(request: AIQuoteRequest, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    try:
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            raise HTTPException(status_code=500, detail="AI szolgáltatás nem elérhető")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"quote-{str(uuid.uuid4())}",
            system_message="""Te egy tapasztalt villanyszerelő vagy, aki árajánlatokat készít. 
            A válaszodat JSON formátumban add meg a következő struktúrában:
            {
                "title": "Munka címe",
                "description": "Rövid leírás",
                "items": [
                    {"description": "Anyag neve", "quantity": 1, "unit": "db", "unit_price": 1000}
                ],
                "labor_hours": 4,
                "hourly_rate": 8000,
                "notes": "Megjegyzések"
            }
            Magyar nyelven válaszolj, magyar árakkal (HUF).
            """
        ).with_model("openai", "gpt-4o")
        
        user_message = UserMessage(text=f"Készíts árajánlatot a következő munkára: {request.job_description}")
        response = await chat.send_message(user_message)
        
        import json
        try:
            start_idx = response.find('{')
            end_idx = response.rfind('}') + 1
            if start_idx != -1 and end_idx > start_idx:
                json_str = response[start_idx:end_idx]
                quote_data = json.loads(json_str)
            else:
                quote_data = {"raw_response": response}
        except json.JSONDecodeError:
            quote_data = {"raw_response": response}
        
        return {"generated_quote": quote_data}
    except Exception as e:
        logger.error(f"AI quote generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI hiba: {str(e)}")

# ============ INVOICE ROUTES ============

async def get_next_invoice_number():
    last_invoice = await db.invoices.find_one({}, {"_id": 0}, sort=[("created_at", -1)])
    if last_invoice and "invoice_number" in last_invoice:
        try:
            last_num = int(last_invoice["invoice_number"].split("-")[1])
            return f"SZ-{last_num + 1:05d}"
        except:
            pass
    return "SZ-00001"

@api_router.post("/invoices", response_model=InvoiceResponse)
async def create_invoice(invoice: InvoiceCreate, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    customer = await db.customers.find_one({"id": invoice.customer_id}, {"_id": 0})
    
    items = [item.model_dump() for item in invoice.items]
    materials_cost = sum(item["quantity"] * item["unit_price"] for item in items)
    labor_cost = (invoice.labor_hours or 0) * (invoice.hourly_rate or 0)
    total_cost = materials_cost + labor_cost
    
    invoice_number = await get_next_invoice_number()
    invoice_id = str(uuid.uuid4())
    invoice_doc = {
        "id": invoice_id,
        "invoice_number": invoice_number,
        "customer_id": invoice.customer_id,
        "customer_name": customer["name"] if customer else None,
        "job_id": invoice.job_id,
        "quote_id": invoice.quote_id,
        "title": invoice.title,
        "items": items,
        "labor_hours": invoice.labor_hours,
        "hourly_rate": invoice.hourly_rate,
        "labor_cost": labor_cost,
        "materials_cost": materials_cost,
        "total_cost": total_cost,
        "status": "pending",
        "due_date": invoice.due_date,
        "paid_date": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.invoices.insert_one(invoice_doc)
    return InvoiceResponse(**{k: v for k, v in invoice_doc.items() if k != "_id"})

@api_router.get("/invoices", response_model=List[InvoiceResponse])
async def get_invoices(status: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if current_user["role"] == UserRole.CUSTOMER:
        customer = await db.customers.find_one({"user_id": current_user["id"]}, {"_id": 0})
        if customer:
            query["customer_id"] = customer["id"]
        else:
            return []
    
    if status:
        query["status"] = status
    
    invoices = await db.invoices.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [InvoiceResponse(**i) for i in invoices]

@api_router.get("/invoices/{invoice_id}", response_model=InvoiceResponse)
async def get_invoice(invoice_id: str, current_user: dict = Depends(get_current_user)):
    invoice = await db.invoices.find_one({"id": invoice_id}, {"_id": 0})
    if not invoice:
        raise HTTPException(status_code=404, detail="Számla nem található")
    return InvoiceResponse(**invoice)

@api_router.put("/invoices/{invoice_id}/status")
async def update_invoice_status(invoice_id: str, status: str, current_user: dict = Depends(require_role([UserRole.ADMIN]))):
    update_data = {"status": status}
    if status == "paid":
        update_data["paid_date"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.invoices.update_one({"id": invoice_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Számla nem található")
    return {"message": "Státusz frissítve"}

@api_router.delete("/invoices/{invoice_id}")
async def delete_invoice(invoice_id: str, current_user: dict = Depends(require_role([UserRole.ADMIN]))):
    result = await db.invoices.delete_one({"id": invoice_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Számla nem található")
    return {"message": "Számla sikeresen törölve"}

# ============ INVENTORY ROUTES ============

@api_router.post("/inventory", response_model=InventoryItemResponse)
async def create_inventory_item(item: InventoryItemCreate, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    item_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    item_doc = {
        "id": item_id,
        **item.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    await db.inventory.insert_one(item_doc)
    return InventoryItemResponse(**{k: v for k, v in item_doc.items() if k != "_id"})

@api_router.get("/inventory", response_model=List[InventoryItemResponse])
async def get_inventory(category: Optional[str] = None, low_stock: Optional[bool] = None, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    query = {}
    if category:
        query["category"] = category
    
    items = await db.inventory.find(query, {"_id": 0}).to_list(1000)
    
    if low_stock:
        items = [i for i in items if i.get("min_quantity") and i["quantity"] <= i["min_quantity"]]
    
    return [InventoryItemResponse(**i) for i in items]

@api_router.get("/inventory/{item_id}", response_model=InventoryItemResponse)
async def get_inventory_item(item_id: str, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    item = await db.inventory.find_one({"id": item_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Tétel nem található")
    return InventoryItemResponse(**item)

@api_router.put("/inventory/{item_id}", response_model=InventoryItemResponse)
async def update_inventory_item(item_id: str, item: InventoryItemCreate, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    update_data = item.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.inventory.update_one({"id": item_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Tétel nem található")
    
    updated = await db.inventory.find_one({"id": item_id}, {"_id": 0})
    return InventoryItemResponse(**updated)

@api_router.delete("/inventory/{item_id}")
async def delete_inventory_item(item_id: str, current_user: dict = Depends(require_role([UserRole.ADMIN]))):
    result = await db.inventory.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Tétel nem található")
    return {"message": "Tétel sikeresen törölve"}

# ============ WORKER/EMPLOYEE ROUTES ============

@api_router.get("/workers", response_model=List[UserResponse])
async def get_workers(current_user: dict = Depends(require_role([UserRole.ADMIN]))):
    workers = await db.users.find({"role": UserRole.WORKER}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return [UserResponse(**w) for w in workers]

@api_router.post("/workers", response_model=UserResponse)
async def create_worker(user_data: UserCreate, current_user: dict = Depends(require_role([UserRole.ADMIN]))):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Ez az email már regisztrálva van")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "name": user_data.name,
        "phone": user_data.phone,
        "role": UserRole.WORKER,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    return UserResponse(
        id=user_id,
        email=user_data.email,
        name=user_data.name,
        phone=user_data.phone,
        role=UserRole.WORKER,
        created_at=user_doc["created_at"]
    )

@api_router.delete("/workers/{worker_id}")
async def delete_worker(worker_id: str, current_user: dict = Depends(require_role([UserRole.ADMIN]))):
    result = await db.users.delete_one({"id": worker_id, "role": UserRole.WORKER})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Dolgozó nem található")
    return {"message": "Dolgozó sikeresen törölve"}

# ============ TIME TRACKING ROUTES ============

@api_router.post("/time-entries", response_model=TimeEntryResponse)
async def create_time_entry(entry: TimeEntryCreate, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    job = await db.jobs.find_one({"id": entry.job_id}, {"_id": 0})
    
    entry_id = str(uuid.uuid4())
    entry_doc = {
        "id": entry_id,
        "worker_id": current_user["id"],
        "worker_name": current_user["name"],
        "job_id": entry.job_id,
        "job_title": job["title"] if job else None,
        "date": entry.date,
        "hours": entry.hours,
        "description": entry.description,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.time_entries.insert_one(entry_doc)
    return TimeEntryResponse(**{k: v for k, v in entry_doc.items() if k != "_id"})

@api_router.get("/time-entries", response_model=List[TimeEntryResponse])
async def get_time_entries(worker_id: Optional[str] = None, job_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if current_user["role"] == UserRole.WORKER:
        query["worker_id"] = current_user["id"]
    elif worker_id:
        query["worker_id"] = worker_id
    
    if job_id:
        query["job_id"] = job_id
    
    entries = await db.time_entries.find(query, {"_id": 0}).sort("date", -1).to_list(1000)
    return [TimeEntryResponse(**e) for e in entries]

@api_router.delete("/time-entries/{entry_id}")
async def delete_time_entry(entry_id: str, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    query = {"id": entry_id}
    if current_user["role"] == UserRole.WORKER:
        query["worker_id"] = current_user["id"]
    
    result = await db.time_entries.delete_one(query)
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Bejegyzés nem található")
    return {"message": "Bejegyzés sikeresen törölve"}

# ============ DASHBOARD ROUTES ============

@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    total_jobs = await db.jobs.count_documents({})
    pending_jobs = await db.jobs.count_documents({"status": JobStatus.PENDING})
    in_progress_jobs = await db.jobs.count_documents({"status": JobStatus.IN_PROGRESS})
    completed_jobs = await db.jobs.count_documents({"status": JobStatus.COMPLETED})
    total_customers = await db.customers.count_documents({})
    total_workers = await db.users.count_documents({"role": UserRole.WORKER})
    
    paid_invoices = await db.invoices.find({"status": "paid"}, {"_id": 0, "total_cost": 1}).to_list(1000)
    total_revenue = sum(i.get("total_cost", 0) for i in paid_invoices)
    
    pending_invoices_list = await db.invoices.find({"status": "pending"}, {"_id": 0, "total_cost": 1}).to_list(1000)
    pending_invoices = sum(i.get("total_cost", 0) for i in pending_invoices_list)
    
    inventory_items = await db.inventory.find({}, {"_id": 0}).to_list(1000)
    low_stock_items = len([i for i in inventory_items if i.get("min_quantity") and i["quantity"] <= i["min_quantity"]])
    
    return DashboardStats(
        total_jobs=total_jobs,
        pending_jobs=pending_jobs,
        in_progress_jobs=in_progress_jobs,
        completed_jobs=completed_jobs,
        total_customers=total_customers,
        total_revenue=total_revenue,
        pending_invoices=pending_invoices,
        total_workers=total_workers,
        low_stock_items=low_stock_items
    )

@api_router.get("/dashboard/recent-jobs", response_model=List[JobResponse])
async def get_recent_jobs(limit: int = 5, current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.WORKER]))):
    jobs = await db.jobs.find({}, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return [JobResponse(**j) for j in jobs]

@api_router.get("/dashboard/revenue-chart")
async def get_revenue_chart(current_user: dict = Depends(require_role([UserRole.ADMIN]))):
    invoices = await db.invoices.find({"status": "paid"}, {"_id": 0}).to_list(1000)
    
    monthly_revenue = {}
    for inv in invoices:
        if "paid_date" in inv and inv["paid_date"]:
            month = inv["paid_date"][:7]
            monthly_revenue[month] = monthly_revenue.get(month, 0) + inv.get("total_cost", 0)
    
    chart_data = [{"month": k, "revenue": v} for k, v in sorted(monthly_revenue.items())]
    return chart_data

# ============ CALENDAR ROUTES ============

@api_router.get("/calendar/events")
async def get_calendar_events(start_date: Optional[str] = None, end_date: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {"scheduled_date": {"$ne": None}}
    
    if current_user["role"] == UserRole.WORKER:
        query["assigned_worker_id"] = current_user["id"]
    elif current_user["role"] == UserRole.CUSTOMER:
        customer = await db.customers.find_one({"user_id": current_user["id"]}, {"_id": 0})
        if customer:
            query["customer_id"] = customer["id"]
        else:
            return []
    
    if start_date:
        query["scheduled_date"] = {"$gte": start_date}
    if end_date:
        if "scheduled_date" in query:
            query["scheduled_date"]["$lte"] = end_date
        else:
            query["scheduled_date"] = {"$lte": end_date}
    
    jobs = await db.jobs.find(query, {"_id": 0}).to_list(1000)
    
    events = []
    for job in jobs:
        events.append({
            "id": job["id"],
            "title": job["title"],
            "date": job["scheduled_date"],
            "time": job.get("scheduled_time"),
            "status": job["status"],
            "customer_name": job.get("customer_name"),
            "address": job["address"],
            "type": "job"
        })
    
    return events

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
