"""
Scan Routes

Handles code scanning requests.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import datetime

from db.database import get_db
from db.models import ScanResult, Vulnerability, User
from core.scanner import scan_code
import config

router = APIRouter(prefix="/scan", tags=["Scanning"])


class ScanRequest(BaseModel):
    """Request model for code scanning"""
    language: str = Field(..., description="Programming language")
    code: str = Field(..., description="Source code to analyze")
    user_id: Optional[int] = Field(default=None, description="User ID (optional)")
    filename: Optional[str] = Field(default=None, description="Original filename (optional)")


class VulnerabilityResponse(BaseModel):
    """Response model for a single vulnerability"""
    id: int
    type: str
    severity: str
    line: int = None
    snippet: str = None
    description: str
    suggested_fix: str


class ScanResponse(BaseModel):
    """Response model for scan results"""
    scan_id: int
    summary: Dict[str, int]
    vulnerabilities: List[Dict[str, Any]]


@router.post("", response_model=ScanResponse, status_code=status.HTTP_201_CREATED)
def create_scan(request: ScanRequest, db: Session = Depends(get_db)):
    """
    Scan code for vulnerabilities.
    
    This endpoint:
    1. Checks if user is restricted (if user_id provided)
    2. Validates the language
    3. Runs vulnerability detection (rules + ML)
    4. Saves results to database
    5. Returns scan results with unique scan_id
    
    Args:
        request: ScanRequest with language, code, and optional user_id
        db: Database session
    
    Returns:
        ScanResponse with scan_id, summary, and vulnerabilities
    
    Raises:
        HTTPException: If user is restricted or language is not supported
    """
    # Check if user is restricted (if user_id provided)
    if request.user_id:
        user = db.query(User).filter(User.id == request.user_id).first()
        if user and user.status == "restricted":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your account has been restricted by admin. Please contact support."
            )
    
    # Validate language
    if request.language.lower() not in config.SUPPORTED_LANGUAGES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported language. Supported: {', '.join(config.SUPPORTED_LANGUAGES)}"
        )
    
    # Run the scanner
    scan_results = scan_code(request.language.lower(), request.code, db)
    
    # Create ScanResult record
    scan_record = ScanResult(
        language=request.language.lower(),
        original_code=request.code,
        created_at=datetime.utcnow(),
        total_issues=scan_results["summary"]["total"],
        high_issues=scan_results["summary"]["high"],
        medium_issues=scan_results["summary"]["medium"],
        low_issues=scan_results["summary"]["low"],
        user_id=request.user_id,
        filename=request.filename
    )
    
    db.add(scan_record)
    db.flush()  # Get the scan_id
    
    # Create Vulnerability records
    vulnerability_responses = []
    
    for vuln in scan_results["vulnerabilities"]:
        vuln_record = Vulnerability(
            scan_id=scan_record.id,
            type=vuln["type"],
            severity=vuln["severity"],
            line=vuln["line"],
            snippet=vuln["snippet"],
            description=vuln["description"],
            suggested_fix=vuln["suggested_fix"]
        )
        db.add(vuln_record)
        db.flush()  # Get the vulnerability id
        
        # Add id to response
        vuln_response = {**vuln, "id": vuln_record.id}
        vulnerability_responses.append(vuln_response)
    
    db.commit()
    
    return ScanResponse(
        scan_id=scan_record.id,
        summary=scan_results["summary"],
        vulnerabilities=vulnerability_responses
    )


@router.delete("/{scan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scan(scan_id: int, db: Session = Depends(get_db)):
    """Delete a scan and all its vulnerabilities."""
    scan = db.query(ScanResult).filter(ScanResult.id == scan_id).first()
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Scan with id {scan_id} not found"
        )
    db.delete(scan)
    db.commit()
    return None
