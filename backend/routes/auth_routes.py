"""
Authentication Routes

Handles user authentication endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from db.database import get_db
from db.models import User

router = APIRouter(prefix="/auth", tags=["Authentication"])


class LoginRequest(BaseModel):
    """Request model for login"""
    username: str
    password: str


class LoginResponse(BaseModel):
    """Response model for login"""
    status: str
    message: str = None
    username: str = None
    role: str = None
    user_id: int = None


class RegisterRequest(BaseModel):
    """Request model for registration"""
    username: str
    email: str
    password: str


class UserResponse(BaseModel):
    """Response model for user data"""
    id: int
    username: str
    email: str
    role: str
    created_at: str
    last_login: str = None


@router.post("/login", response_model=LoginResponse)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    """
    User login endpoint.
    
    Validates username and password against database.
    For simplicity, no JWT tokens are used (suitable for final year project demo).
    
    Args:
        request: LoginRequest with username and password
        db: Database session
    
    Returns:
        LoginResponse with status and message
    
    Raises:
        HTTPException: If credentials are invalid
    """
    # Find user by username
    user = db.query(User).filter(User.username == request.username).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )
    
    # Verify password
    if not user.verify_password(request.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )
    
    # Check if user is restricted
    if user.status == "restricted":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been restricted by admin. Please contact support."
        )
    
    # Update last login
    from datetime import datetime
    user.last_login = datetime.utcnow()
    db.commit()
    
    # Successful login
    return LoginResponse(
        status="success",
        message="Login successful",
        username=user.username,
        role=user.role,
        user_id=user.id
    )


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(request: RegisterRequest, db: Session = Depends(get_db)):
    """
    User registration endpoint.
    
    Creates a new user account with the provided credentials.
    
    Args:
        request: RegisterRequest with username, email, and password
        db: Database session
    
    Returns:
        Success message
    
    Raises:
        HTTPException: If username or email already exists
    """
    # Check if username already exists
    existing_user = db.query(User).filter(User.username == request.username).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    
    # Check if email already exists
    existing_email = db.query(User).filter(User.email == request.email).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Validate password strength
    if len(request.password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 6 characters long"
        )
    
    # Create new user
    new_user = User(
        username=request.username,
        email=request.email,
        password_hash=User.hash_password(request.password),
        role="user"
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    return {
        "status": "success",
        "message": "User registered successfully",
        "username": new_user.username
    }


@router.get("/users")
def get_users(db: Session = Depends(get_db)):
    """
    Get all users (admin only in production).
    
    Returns:
        List of all users
    """
    users = db.query(User).all()
    return [
        {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "created_at": user.created_at.isoformat(),
            "last_login": user.last_login.isoformat() if user.last_login else None
        }
        for user in users
    ]


@router.post("/users", status_code=status.HTTP_201_CREATED)
def create_user(request: RegisterRequest, role: str = "user", db: Session = Depends(get_db)):
    """
    Create a new user (admin function).
    
    Args:
        request: RegisterRequest with username, email, and password
        role: User role (admin/user)
        db: Database session
    
    Returns:
        Created user data
    
    Raises:
        HTTPException: If username or email already exists
    """
    # Check if username already exists
    existing_user = db.query(User).filter(User.username == request.username).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    
    # Check if email already exists
    existing_email = db.query(User).filter(User.email == request.email).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create new user
    new_user = User(
        username=request.username,
        email=request.email,
        password_hash=User.hash_password(request.password),
        role=role if role in ["admin", "user"] else "user"
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    return {
        "id": new_user.id,
        "username": new_user.username,
        "email": new_user.email,
        "role": new_user.role,
        "created_at": new_user.created_at.isoformat()
    }


@router.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db)):
    """
    Delete a user by ID.
    
    Args:
        user_id: User ID to delete
        db: Database session
    
    Returns:
        Success message
    
    Raises:
        HTTPException: If user not found
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    db.delete(user)
    db.commit()
    
    return {"status": "success", "message": "User deleted successfully"}


@router.post("/logout")
def logout():
    """Logout endpoint — client must clear its own localStorage/sessionStorage."""
    return {"status": "success", "message": "Logged out successfully"}
