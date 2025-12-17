from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
import bcrypt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from database import get_db
import models

# Security configuration
SECRET_KEY = "your-secret-key-change-in-production-gpu-cluster-2025"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

def verify_password(plain_password, hashed_password):
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def get_password_hash(password):
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(models.User).filter(models.User.email == email).first()
    if user is None:
        raise credentials_exception
    return user

def get_current_active_user(current_user: models.User = Depends(get_current_user)):
    if current_user.status != "active":
        raise HTTPException(status_code=400, detail="Inactive user")
    return current_user

def authenticate_user(db: Session, email: str, password: str):
    """Authenticate a user with email and password"""
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        return False
    if not verify_password(password, user.hashed_password):
        return False
    return user

# Dashboard permission dependencies
def require_monitoring_access(current_user: models.User = Depends(get_current_user)):
    """Require monitoring dashboard access"""
    if not current_user.can_access_monitoring:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access to Monitoring Dashboard denied"
        )
    return current_user

def require_training_access(current_user: models.User = Depends(get_current_user)):
    """Require training portal access"""
    if not current_user.can_access_training:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access to Training Portal denied"
        )
    return current_user

def require_inference_access(current_user: models.User = Depends(get_current_user)):
    """Require inference portal access"""
    if not current_user.can_access_inference:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access to Inference Portal denied"
        )
    return current_user

def require_rlhf_access(current_user: models.User = Depends(get_current_user)):
    """Require RLHF studio access"""
    if not current_user.can_access_rlhf:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access to RLHF Studio denied"
        )
    return current_user

def require_admin_access(current_user: models.User = Depends(get_current_user)):
    """Require admin center access"""
    if not current_user.can_access_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access to Admin Center denied"
        )
    return current_user
