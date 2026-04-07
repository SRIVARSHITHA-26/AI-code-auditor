"""
Admin Routes

Complete admin functionality including:
- Vulnerability definitions management (CRUD)
- User management (list, restrict, unrestrict, delete)
- Dashboard data aggregation
- Real-time analytics
- Activity monitoring
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta

from db.database import get_db
from db.models import VulnerabilityDefinition, User, ScanResult, Vulnerability

router = APIRouter(prefix="/admin", tags=["Admin"])


# ============================================================
# VULNERABILITY DEFINITIONS - Models
# ============================================================

class VulnDefinitionCreate(BaseModel):
    """Request model for creating vulnerability definition"""
    type: str
    severity: str
    default_description: str
    default_fix: str


class VulnDefinitionUpdate(BaseModel):
    """Request model for updating vulnerability definition"""
    severity: Optional[str] = None
    default_description: Optional[str] = None
    default_fix: Optional[str] = None


class VulnDefinitionResponse(BaseModel):
    """Response model for vulnerability definition"""
    id: int
    type: str
    severity: str
    default_description: str
    default_fix: str
    
    class Config:
        from_attributes = True


# ============================================================
# USER MANAGEMENT - Models
# ============================================================

class UserResponse(BaseModel):
    """Response model for user data"""
    id: int
    username: str
    email: str
    role: str
    status: str
    created_at: str
    last_login: Optional[str] = None
    
    class Config:
        from_attributes = True


class UserUpdateResponse(BaseModel):
    """Response for user update operations"""
    status: str
    message: str
    user: UserResponse


# ============================================================
# VULNERABILITY DEFINITIONS - Routes
# ============================================================

@router.get("/vuln-definitions", response_model=List[VulnDefinitionResponse])
def get_all_definitions(db: Session = Depends(get_db)):
    """
    Get all vulnerability definitions.
    
    Args:
        db: Database session
    
    Returns:
        List of vulnerability definitions
    """
    definitions = db.query(VulnerabilityDefinition).all()
    return definitions


@router.get("/vuln-definitions/{vuln_id}", response_model=VulnDefinitionResponse)
def get_definition(vuln_id: int, db: Session = Depends(get_db)):
    """
    Get a specific vulnerability definition.
    
    Args:
        vuln_id: ID of the definition
        db: Database session
    
    Returns:
        VulnDefinitionResponse
    
    Raises:
        HTTPException: If definition not found
    """
    definition = db.query(VulnerabilityDefinition).filter(
        VulnerabilityDefinition.id == vuln_id
    ).first()
    
    if not definition:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Vulnerability definition with id {vuln_id} not found"
        )
    
    return definition


@router.post("/vuln-definitions", response_model=VulnDefinitionResponse, status_code=status.HTTP_201_CREATED)
def create_definition(
    request: VulnDefinitionCreate,
    db: Session = Depends(get_db)
):
    """
    Create a new vulnerability definition.
    
    Args:
        request: VulnDefinitionCreate data
        db: Database session
    
    Returns:
        Newly created VulnDefinitionResponse
    
    Raises:
        HTTPException: If type already exists
    """
    # Check if type already exists
    existing = db.query(VulnerabilityDefinition).filter(
        VulnerabilityDefinition.type == request.type
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Vulnerability definition with type '{request.type}' already exists"
        )
    
    # Create new definition
    new_def = VulnerabilityDefinition(
        type=request.type,
        severity=request.severity,
        default_description=request.default_description,
        default_fix=request.default_fix
    )
    
    db.add(new_def)
    db.commit()
    db.refresh(new_def)
    
    return new_def


@router.put("/vuln-definitions/{vuln_id}", response_model=VulnDefinitionResponse)
def update_definition(
    vuln_id: int,
    request: VulnDefinitionUpdate,
    db: Session = Depends(get_db)
):
    """
    Update an existing vulnerability definition.
    
    Args:
        vuln_id: ID of the definition to update
        request: VulnDefinitionUpdate data
        db: Database session
    
    Returns:
        Updated VulnDefinitionResponse
    
    Raises:
        HTTPException: If definition not found
    """
    definition = db.query(VulnerabilityDefinition).filter(
        VulnerabilityDefinition.id == vuln_id
    ).first()
    
    if not definition:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Vulnerability definition with id {vuln_id} not found"
        )
    
    # Update fields if provided
    if request.severity is not None:
        definition.severity = request.severity
    if request.default_description is not None:
        definition.default_description = request.default_description
    if request.default_fix is not None:
        definition.default_fix = request.default_fix
    
    db.commit()
    db.refresh(definition)
    
    return definition


@router.delete("/vuln-definitions/{vuln_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_definition(vuln_id: int, db: Session = Depends(get_db)):
    """
    Delete a vulnerability definition.
    
    Args:
        vuln_id: ID of the definition to delete
        db: Database session
    
    Raises:
        HTTPException: If definition not found
    """
    definition = db.query(VulnerabilityDefinition).filter(
        VulnerabilityDefinition.id == vuln_id
    ).first()
    
    if not definition:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Vulnerability definition with id {vuln_id} not found"
        )
    
    db.delete(definition)
    db.commit()
    
    return None


# ============================================================
# USER MANAGEMENT - Routes
# ============================================================

@router.get("/users", response_model=List[UserResponse])
def get_all_users(db: Session = Depends(get_db)):
    """
    Get all users in the system.
    
    Returns list of all users with their details including role and status.
    This endpoint should only be accessible to admin users.
    
    Args:
        db: Database session
    
    Returns:
        List of UserResponse objects
    """
    users = db.query(User).all()
    
    # Format the response
    result = []
    for user in users:
        result.append({
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "status": user.status,
            "created_at": user.created_at.isoformat() if user.created_at else None,
            "last_login": user.last_login.isoformat() if user.last_login else None
        })
    
    return result


@router.put("/users/{user_id}/restrict")
def restrict_user(user_id: int, db: Session = Depends(get_db)):
    """
    Restrict a user account.
    
    Sets the user's status to 'restricted', preventing them from:
    - Logging in (if logged out)
    - Performing scans (if logged in)
    
    Admin users cannot restrict themselves.
    
    Args:
        user_id: ID of the user to restrict
        db: Database session
    
    Returns:
        UserUpdateResponse with updated user data
    
    Raises:
        HTTPException: If user not found or trying to restrict admin
    """
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User with id {user_id} not found"
        )
    
    # Prevent restricting admin users
    if user.role == "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot restrict admin users"
        )
    
    # Update user status
    user.status = "restricted"
    db.commit()
    db.refresh(user)
    
    return {
        "status": "success",
        "message": f"User '{user.username}' has been restricted",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "status": user.status,
            "created_at": user.created_at.isoformat() if user.created_at else None,
            "last_login": user.last_login.isoformat() if user.last_login else None
        }
    }


@router.put("/users/{user_id}/unrestrict")
def unrestrict_user(user_id: int, db: Session = Depends(get_db)):
    """
    Unrestrict a user account.
    
    Sets the user's status back to 'active', allowing them to:
    - Log in
    - Perform scans
    
    Args:
        user_id: ID of the user to unrestrict
        db: Database session
    
    Returns:
        UserUpdateResponse with updated user data
    
    Raises:
        HTTPException: If user not found
    """
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User with id {user_id} not found"
        )
    
    # Update user status
    user.status = "active"
    db.commit()
    db.refresh(user)
    
    return {
        "status": "success",
        "message": f"User '{user.username}' has been unrestricted",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "status": user.status,
            "created_at": user.created_at.isoformat() if user.created_at else None,
            "last_login": user.last_login.isoformat() if user.last_login else None
        }
    }


@router.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db)):
    """
    Delete a user account.
    
    Permanently removes a user from the system.
    Admin users cannot delete themselves.
    
    Args:
        user_id: ID of the user to delete
        db: Database session
    
    Returns:
        Success message
    
    Raises:
        HTTPException: If user not found or trying to delete admin
    """
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User with id {user_id} not found"
        )
    
    # Prevent deleting admin users
    if user.role == "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete admin users"
        )
    
    username = user.username
    db.delete(user)
    db.commit()
    
    return {
        "status": "success",
        "message": f"User '{username}' has been deleted"
    }


# ============================================================
# DASHBOARD DATA AGGREGATION - Real-time Analytics
# ============================================================

@router.get("/dashboard-data")
def get_dashboard_data(db: Session = Depends(get_db)):
    """
    Comprehensive dashboard data aggregator.
    
    Fetches all necessary data for admin dashboard in a single request:
    - Total users, active users (last 15 min)
    - Total scans, running scans
    - Vulnerabilities found, critical issues
    - Recent scans (latest 5)
    - Traffic analytics
    
    Returns:
        Complete dashboard data object
    """
    now = datetime.utcnow()
    
    # Calculate active users (last 15 minutes)
    active_threshold = now - timedelta(minutes=15)
    active_users = db.query(User).filter(
        User.last_active >= active_threshold
    ).count()
    
    # Total users
    total_users = db.query(User).count()
    
    # Total scans
    total_scans = db.query(ScanResult).count()
    
    # Total vulnerabilities
    total_vulnerabilities = db.query(Vulnerability).count()
    
    # Critical issues (High severity)
    critical_issues = db.query(Vulnerability).filter(
        Vulnerability.severity == "High"
    ).count()
    
    # Recent scans (latest 5 with details)
    recent_scans = db.query(ScanResult).order_by(
        desc(ScanResult.created_at)
    ).limit(5).all()
    
    recent_scans_data = []
    for scan in recent_scans:
        recent_scans_data.append({
            "id": scan.id,
            "date": scan.created_at.strftime("%b %d, %Y %H:%M"),
            "language": scan.language.capitalize(),
            "filename": scan.filename or f"code.{scan.language}",
            "total_issues": scan.total_issues,
            "high_issues": scan.high_issues,
            "medium_issues": scan.medium_issues,
            "low_issues": scan.low_issues,
            "status": "Completed"
        })
    
    # Get severity distribution percentages
    total_vuln = total_vulnerabilities if total_vulnerabilities > 0 else 1
    high_count = db.query(Vulnerability).filter(Vulnerability.severity == "High").count()
    medium_count = db.query(Vulnerability).filter(Vulnerability.severity == "Medium").count()
    low_count = db.query(Vulnerability).filter(Vulnerability.severity == "Low").count()
    
    severity_distribution = {
        "high": round((high_count / total_vuln) * 100, 1),
        "medium": round((medium_count / total_vuln) * 100, 1),
        "low": round((low_count / total_vuln) * 100, 1)
    }
    
    return {
        "total_users": total_users,
        "active_users": active_users,
        "total_scans": total_scans,
        "total_vulnerabilities": total_vulnerabilities,
        "critical_issues": critical_issues,
        "recent_scans": recent_scans_data,        "severity_distribution": severity_distribution,
        "last_updated": now.isoformat()
    }


@router.get("/stats")
def get_admin_stats(db: Session = Depends(get_db)):
    """
    Get admin dashboard statistics.
    
    Simplified stats endpoint for quick metrics.
    Used by dashboard auto-refresh.
    
    Returns:
        Core statistics object
    """
    now = datetime.utcnow()
    active_threshold = now - timedelta(minutes=15)

    total_users = db.query(User).count()
    total_scans = db.query(ScanResult).count()
    total_vulnerabilities = db.query(Vulnerability).count()
    high = db.query(Vulnerability).filter(Vulnerability.severity == "High").count()
    medium = db.query(Vulnerability).filter(Vulnerability.severity == "Medium").count()
    low = db.query(Vulnerability).filter(Vulnerability.severity == "Low").count()

    # Keep legacy fields for backward compatibility while adding the required fields.
    return {
        "total_users": total_users,
        "total_scans": total_scans,
        "total_vulnerabilities": total_vulnerabilities,
        "high": high,
        "medium": medium,
        "low": low,
        "active_users": db.query(User).filter(User.last_active >= active_threshold).count(),
        "critical_issues": high
    }


@router.get("/recent-scans")
def get_recent_scans(db: Session = Depends(get_db)):
    """
    Get the latest 5 scans for the admin dashboard.

    Returns:
        List of objects with id, language, total_issues, and timestamp
    """
    recent = db.query(ScanResult).order_by(desc(ScanResult.created_at)).limit(5).all()

    return [
        {
            "id": scan.id,
            "language": scan.language,
            "total_issues": scan.total_issues,
            "timestamp": scan.created_at.isoformat() if scan.created_at else None
        }
        for scan in recent
    ]


@router.get("/traffic")
def get_live_traffic(db: Session = Depends(get_db)):
    """
    Get live traffic analytics.
    
    Returns number of users active in different time windows:
    - Last 5 minutes (active now)
    - Last 15 minutes
    - Last hour
    - Last 24 hours
    
    Returns:
        Traffic analytics object
    """
    now = datetime.utcnow()
    
    traffic_data = {
        "active_now": db.query(User).filter(
            User.last_active >= now - timedelta(minutes=5)
        ).count(),
        "last_15_min": db.query(User).filter(
            User.last_active >= now - timedelta(minutes=15)
        ).count(),
        "last_hour": db.query(User).filter(
            User.last_active >= now - timedelta(hours=1)
        ).count(),
        "last_24_hours": db.query(User).filter(
            User.last_active >= now - timedelta(hours=24)
        ).count(),
        "timestamp": now.isoformat()
    }
    
    return traffic_data


@router.get("/me")
def get_current_admin(db: Session = Depends(get_db)):
    """
    Get current admin user info.
    
    This is a simplified endpoint for demo purposes.
    In production, this should verify JWT token.
    
    For now, it returns the first admin user found.
    
    Returns:
        Admin user object
    """
    admin = db.query(User).filter(User.role == "admin").first()
    
    if not admin:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No admin user found"
        )
    
    return {
        "id": admin.id,
        "username": admin.username,
        "email": admin.email,
        "role": admin.role
    }


# ============================================================
# ANALYTICS APIs
# ============================================================

@router.get("/analytics/trends")
def get_vulnerability_trends(days: int = 7, db: Session = Depends(get_db)):
    """
    Get vulnerability trends over the last N days.
    
    Returns daily vulnerability counts for charting.
    
    Args:
        days: Number of days to include (default: 7)
        db: Database session
    
    Returns:
        Array of daily vulnerability counts
    """
    now = datetime.utcnow()
    start_date = now - timedelta(days=days)
    
    # Get scans from the last N days
    scans = db.query(ScanResult).filter(
        ScanResult.created_at >= start_date
    ).order_by(ScanResult.created_at).all()
    
    # Group by date
    daily_data = {}
    for i in range(days):
        date = (now - timedelta(days=days-i-1)).strftime("%b %d")
        daily_data[date] = 0
    
    for scan in scans:
        date_key = scan.created_at.strftime("%b %d")
        if date_key in daily_data:
            daily_data[date_key] += scan.total_issues
    
    return {
        "labels": list(daily_data.keys()),
        "data": list(daily_data.values())
    }


@router.get("/analytics/severity")
def get_severity_analytics(db: Session = Depends(get_db)):
    """
    Get severity distribution analytics.
    
    Returns:
        Severity counts and percentages
    """
    total = db.query(Vulnerability).count()
    
    if total == 0:
        return {
            "high": {"count": 0, "percentage": 0},
            "medium": {"count": 0, "percentage": 0},
            "low": {"count": 0, "percentage": 0}
        }
    
    high = db.query(Vulnerability).filter(Vulnerability.severity == "High").count()
    medium = db.query(Vulnerability).filter(Vulnerability.severity == "Medium").count()
    low = db.query(Vulnerability).filter(Vulnerability.severity == "Low").count()
    
    return {
        "high": {
            "count": high,
            "percentage": round((high / total) * 100, 1)
        },
        "medium": {
            "count": medium,
            "percentage": round((medium / total) * 100, 1)
        },
        "low": {
            "count": low,
            "percentage": round((low / total) * 100, 1)
        }
    }


@router.get("/analytics/languages")
def get_language_analytics(db: Session = Depends(get_db)):
    """
    Get scan distribution by programming language.
    
    Returns:
        Language distribution data
    """
    # Group scans by language
    language_data = db.query(
        ScanResult.language,
        func.count(ScanResult.id).label('count')
    ).group_by(ScanResult.language).all()
    
    total = db.query(ScanResult).count()
    
    result = {}
    for language, count in language_data:
        percentage = round((count / total) * 100, 1) if total > 0 else 0
        result[language] = {
            "count": count,
            "percentage": percentage
        }
    
    return result


# ============================================================
# ADDITIONAL USER MANAGEMENT ENDPOINTS
# ============================================================

class UserCreateRequest(BaseModel):
    username: str
    email: str
    password: str
    role: Optional[str] = "user"


class UserRoleRequest(BaseModel):
    role: str


@router.post("/users", status_code=status.HTTP_201_CREATED)
def admin_create_user(request: UserCreateRequest, db: Session = Depends(get_db)):
    """Create a new user from the admin panel."""
    existing = db.query(User).filter(
        (User.username == request.username) | (User.email == request.email)
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already taken"
        )
    if len(request.password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 6 characters"
        )
    new_user = User(
        username=request.username,
        email=request.email,
        password_hash=User.hash_password(request.password),
        role=request.role or "user",
        status="active"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {
        "status": "success",
        "message": f"User '{new_user.username}' created",
        "user": {
            "id": new_user.id,
            "username": new_user.username,
            "email": new_user.email,
            "role": new_user.role,
            "status": new_user.status,
            "created_at": new_user.created_at.isoformat(),
            "last_login": None
        }
    }


@router.put("/users/{user_id}/role")
def update_user_role(user_id: int, request: UserRoleRequest, db: Session = Depends(get_db)):
    """Change a user's role (e.g. promote to admin)."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if request.role not in ("admin", "user"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Role must be 'admin' or 'user'")
    user.role = request.role
    db.commit()
    db.refresh(user)
    return {
        "status": "success",
        "message": f"User '{user.username}' role updated to '{user.role}'",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "status": user.status,
            "created_at": user.created_at.isoformat(),
            "last_login": user.last_login.isoformat() if user.last_login else None
        }
    }


@router.put("/users/{user_id}/promote")
def promote_user(user_id: int, db: Session = Depends(get_db)):
    """Promote a user to admin role."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    user.role = "admin"
    db.commit()
    db.refresh(user)
    return {
        "status": "success",
        "message": f"User '{user.username}' promoted to admin",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "status": user.status,
            "created_at": user.created_at.isoformat(),
            "last_login": user.last_login.isoformat() if user.last_login else None
        }
    }


@router.post("/users/{user_id}/force-logout")
def force_logout_user(user_id: int, db: Session = Depends(get_db)):
    """Force a user to log out by clearing their last_active timestamp."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    # Clear activity so session appears expired
    user.last_active = None
    db.commit()
    return {"status": "success", "message": f"User '{user.username}' has been logged out"}


@router.get("/risk-score")
def get_risk_score(db: Session = Depends(get_db)):
    """
    Calculate overall system risk score (0-100).
    
    Algorithm:
    - Base score: 0 (no risk)
    - Add points for high severity: 15 points each (max 45)
    - Add points for medium severity: 5 points each (max 30)
    - Add points for low severity: 2 points each (max 25)
    - Normalize to 0-100 scale
    
    Returns:
        Risk score object with score and severity level
    """
    high = db.query(Vulnerability).filter(Vulnerability.severity == "High").count()
    medium = db.query(Vulnerability).filter(Vulnerability.severity == "Medium").count()
    low = db.query(Vulnerability).filter(Vulnerability.severity == "Low").count()
    
    # Calculate weighted score
    score = min(100, (high * 15) + (medium * 5) + (low * 2))
    
    # Determine severity level
    if score >= 70:
        severity = "Critical"
        color = "red"
    elif score >= 40:
        severity = "High"
        color = "orange"
    elif score >= 20:
        severity = "Medium"
        color = "yellow"
    else:
        severity = "Low"
        color = "green"
    
    return {
        "score": score,
        "severity": severity,
        "color": color,
        "breakdown": {
            "high": high,
            "medium": medium,
            "low": low
        }
    }
