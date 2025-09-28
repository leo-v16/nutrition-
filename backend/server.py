from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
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
from datetime import datetime, timezone
from passlib.context import CryptContext
import jwt
from typing import Dict, Any
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
security = HTTPBearer()
SECRET_KEY = "nutrition-plus-secret-key-2024"
ALGORITHM = "HS256"

# Create the main app without a prefix
app = FastAPI(title="nutrition+ API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Ensure upload directory exists
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

# Models
class UserBase(BaseModel):
    name: str
    age: int
    gender: str
    location: str
    email: EmailStr

class UserCreate(UserBase):
    password: str
    role: str = "user"  # user or doctor

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    role: str = "user"
    verification_status: str = "pending"  # pending, verified, rejected
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QuestionCreate(BaseModel):
    title: str
    description: str
    category: Optional[str] = "general"

class Question(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    category: str = "general"
    user_id: str
    user_name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    response_count: int = 0

class ResponseCreate(BaseModel):
    response_text: str

class Response(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    question_id: str
    doctor_id: str
    doctor_name: str
    response_text: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DoctorDocument(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    document_url: str
    document_type: str  # degree, marksheet, student_id
    verification_status: str = "pending"
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: Dict[str, Any]

# Helper functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.PyJWTError:
        return None

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = verify_token(token)
    if payload is None:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = await db.users.find_one({"id": payload.get("user_id")})
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    
    return User(**user)

# Helper function to prepare documents for MongoDB
def prepare_for_mongo(data):
    if isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, datetime):
                data[key] = value.isoformat()
    return data

# Helper function to parse documents from MongoDB
def parse_from_mongo(item):
    if isinstance(item, dict):
        for key, value in item.items():
            if isinstance(value, str) and key.endswith('_at'):
                try:
                    item[key] = datetime.fromisoformat(value)
                except:
                    pass
    return item

# Authentication Routes
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    hashed_password = get_password_hash(user_data.password)
    user_dict = user_data.dict()
    user_dict.pop("password")
    
    user = User(**user_dict)
    user_mongo = prepare_for_mongo(user.dict())
    user_mongo["password_hash"] = hashed_password  # Add password_hash after User model conversion
    
    await db.users.insert_one(user_mongo)
    
    # Create access token
    access_token = create_access_token({"user_id": user.id})
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user.dict()
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(login_data: UserLogin):
    # Find user
    user_doc = await db.users.find_one({"email": login_data.email})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Debug: Check what fields exist in user_doc
    print(f"User doc fields: {list(user_doc.keys())}")
    
    # Verify password - check if password_hash field exists
    if "password_hash" not in user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(login_data.password, user_doc["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user_doc = parse_from_mongo(user_doc)
    user = User(**user_doc)
    
    # Create access token
    access_token = create_access_token({"user_id": user.id})
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user.dict()
    )

# User Routes
@api_router.get("/user/profile", response_model=User)
async def get_profile(current_user: User = Depends(get_current_user)):
    return current_user

# Question Routes
@api_router.post("/questions", response_model=Question)
async def create_question(question_data: QuestionCreate, current_user: User = Depends(get_current_user)):
    question = Question(
        **question_data.dict(),
        user_id=current_user.id,
        user_name=current_user.name
    )
    
    question_mongo = prepare_for_mongo(question.dict())
    await db.questions.insert_one(question_mongo)
    
    return question

@api_router.get("/questions", response_model=List[Question])
async def get_questions(skip: int = 0, limit: int = 20):
    questions = await db.questions.find().sort("created_at", -1).skip(skip).limit(limit).to_list(length=limit)
    return [Question(**parse_from_mongo(q)) for q in questions]

@api_router.get("/questions/{question_id}", response_model=Question)
async def get_question(question_id: str):
    question = await db.questions.find_one({"id": question_id})
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    return Question(**parse_from_mongo(question))

# Response Routes
@api_router.post("/questions/{question_id}/responses", response_model=Response)
async def create_response(question_id: str, response_data: ResponseCreate, current_user: User = Depends(get_current_user)):
    # Check if user is a doctor
    if current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can provide responses")
    
    # Check if question exists
    question = await db.questions.find_one({"id": question_id})
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    # Create response
    response = Response(
        question_id=question_id,
        doctor_id=current_user.id,
        doctor_name=current_user.name,
        response_text=response_data.response_text
    )
    
    response_mongo = prepare_for_mongo(response.dict())
    await db.responses.insert_one(response_mongo)
    
    # Update question response count
    await db.questions.update_one(
        {"id": question_id},
        {"$inc": {"response_count": 1}}
    )
    
    return response

@api_router.get("/questions/{question_id}/responses", response_model=List[Response])
async def get_responses(question_id: str):
    responses = await db.responses.find({"question_id": question_id}).sort("created_at", -1).to_list(length=None)
    return [Response(**parse_from_mongo(r)) for r in responses]

# Document Upload Routes
@api_router.post("/doctor/upload-document")
async def upload_document(
    file: UploadFile = File(...),
    document_type: str = Form(...),
    current_user: User = Depends(get_current_user)
):
    # Check if user is trying to become a doctor
    if current_user.role != "doctor" and current_user.role != "user":
        raise HTTPException(status_code=403, detail="Invalid user role")
    
    # Validate document type
    if document_type not in ["degree", "marksheet", "student_id"]:
        raise HTTPException(status_code=400, detail="Invalid document type")
    
    # Save file
    file_extension = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    filename = f"{current_user.id}_{document_type}_{uuid.uuid4().hex[:8]}.{file_extension}"
    file_path = UPLOAD_DIR / filename
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Create document record
    document = DoctorDocument(
        user_id=current_user.id,
        document_url=str(file_path),
        document_type=document_type
    )
    
    document_mongo = prepare_for_mongo(document.dict())
    await db.doctor_documents.insert_one(document_mongo)
    
    # Update user role to doctor if they're uploading documents
    if current_user.role == "user":
        await db.users.update_one(
            {"id": current_user.id},
            {"$set": {"role": "doctor"}}
        )
    
    return {"message": "Document uploaded successfully", "document_id": document.id}

@api_router.get("/doctor/documents", response_model=List[DoctorDocument])
async def get_doctor_documents(current_user: User = Depends(get_current_user)):
    if current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can access this endpoint")
    
    documents = await db.doctor_documents.find({"user_id": current_user.id}).to_list(length=None)
    return [DoctorDocument(**parse_from_mongo(d)) for d in documents]

# Health check
@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "app": "nutrition+"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
