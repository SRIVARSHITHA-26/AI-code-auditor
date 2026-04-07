"""
Activity Tracking Middleware

Tracks user activity for real-time monitoring:
- Updates last_active timestamp on each request
- Tracks IP addresses for security monitoring
- Enables live traffic analytics in admin dashboard
"""

from fastapi import Request
from datetime import datetime
from sqlalchemy.orm import Session
from db.database import SessionLocal
from db.models import User


async def track_user_activity(request: Request, call_next):
    """
    Middleware to track user activity.
    
    Updates user's last_active timestamp and IP address
    for authenticated requests.
    
    This enables:
    - Real-time active user monitoring
    - Live traffic analytics
    - Security audit trails
    
    Args:
        request: FastAPI request object
        call_next: Next middleware in chain
    
    Returns:
        Response from next middleware
    """
    # Process the request first
    response = await call_next(request)
    
    # Track activity only for successful authenticated requests
    if response.status_code < 400:
        # Check if user_id is in headers (set by frontend after login)
        user_id = request.headers.get('X-User-ID')
        
        if user_id:
            try:
                # Get client IP address
                client_ip = request.client.host if request.client else "unknown"
                
                # Prefer X-Forwarded-For for proxied requests
                forwarded_for = request.headers.get('X-Forwarded-For')
                if forwarded_for:
                    client_ip = forwarded_for.split(',')[0].strip()
                
                # Update user activity in database
                db: Session = SessionLocal()
                try:
                    user = db.query(User).filter(User.id == int(user_id)).first()
                    if user:
                        user.last_active = datetime.utcnow()
                        user.ip_address = client_ip
                        db.commit()
                except Exception as e:
                    print(f"Activity tracking error: {e}")
                    db.rollback()
                finally:
                    db.close()
                    
            except Exception as e:
                # Don't break the request flow for tracking errors
                print(f"Activity tracker middleware error: {e}")
    
    return response
