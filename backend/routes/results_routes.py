"""
Results Routes

Handles retrieval of scan results and history.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime

from db.database import get_db
from db.models import ScanResult, Vulnerability
from core.utils import format_datetime

router = APIRouter(prefix="/results", tags=["Results"])


class ScanSummary(BaseModel):
    """Summary model for scan list"""
    scan_id: int
    created_at: str
    language: str
    total_issues: int
    high: int
    medium: int
    low: int
    filename: Optional[str] = None
    user_id: Optional[int] = None
    status: str = "Completed"


class VulnerabilityDetail(BaseModel):
    """Detailed vulnerability model"""
    id: int
    type: str
    severity: str
    line: Optional[int]
    snippet: Optional[str]
    description: str
    suggested_fix: str
    
    class Config:
        from_attributes = True


class ScanDetail(BaseModel):
    """Detailed scan result model"""
    scan_id: int
    created_at: str
    language: str
    original_code: str
    summary: Dict[str, int]
    vulnerabilities: List[Dict[str, Any]]


@router.get("", response_model=List[ScanSummary])
def get_all_scans(
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db)
):
    """
    Get list of all scan results (most recent first).
    
    Args:
        limit: Maximum number of results to return (default: 50)
        offset: Number of results to skip (for pagination)
        db: Database session
    
    Returns:
        List of ScanSummary objects
    """
    scans = (
        db.query(ScanResult)
        .order_by(ScanResult.created_at.desc())
        .limit(limit)
        .offset(offset)
        .all()
    )
    
    return [
        ScanSummary(
            scan_id=scan.id,
            created_at=format_datetime(scan.created_at),
            language=scan.language,
            total_issues=scan.total_issues,
            high=scan.high_issues,
            medium=scan.medium_issues,
            low=scan.low_issues,
            filename=scan.filename,
            user_id=scan.user_id,
            status="Completed"
        )
        for scan in scans
    ]


@router.get("/{scan_id}", response_model=ScanDetail)
def get_scan_detail(scan_id: int, db: Session = Depends(get_db)):
    """
    Get detailed results for a specific scan.
    
    Args:
        scan_id: ID of the scan to retrieve
        db: Database session
    
    Returns:
        ScanDetail with full scan information and vulnerabilities
    
    Raises:
        HTTPException: If scan not found
    """
    scan = db.query(ScanResult).filter(ScanResult.id == scan_id).first()
    
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Scan with id {scan_id} not found"
        )
    
    # Get all vulnerabilities for this scan
    vulnerabilities = db.query(Vulnerability).filter(
        Vulnerability.scan_id == scan_id
    ).all()
    
    vuln_list = [
        {
            "id": v.id,
            "type": v.type,
            "severity": v.severity,
            "line": v.line,
            "snippet": v.snippet,
            "description": v.description,
            "suggested_fix": v.suggested_fix
        }
        for v in vulnerabilities
    ]
    
    return ScanDetail(
        scan_id=scan.id,
        created_at=format_datetime(scan.created_at),
        language=scan.language,
        original_code=scan.original_code,
        summary={
            "total": scan.total_issues,
            "high": scan.high_issues,
            "medium": scan.medium_issues,
            "low": scan.low_issues
        },
        vulnerabilities=vuln_list
    )


@router.delete("/{scan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scan_result(scan_id: int, db: Session = Depends(get_db)):
    """Delete a scan result and all associated vulnerabilities."""
    scan = db.query(ScanResult).filter(ScanResult.id == scan_id).first()
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Scan with id {scan_id} not found"
        )
    db.delete(scan)
    db.commit()
    return None
