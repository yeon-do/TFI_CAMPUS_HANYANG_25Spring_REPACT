from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from domain.user_schema import ScoreUpdate, UserCreate, UserLogin
from models import User
from security import create_access_token, hash_password, verify_password

router = APIRouter()


def find_user(db: Session, username: str) -> User | None:
    return db.query(User).filter(User.username == username).first()


@router.post("/signup")
def signup(data: UserCreate, db: Session = Depends(get_db)):
    if find_user(db, data.username):
        raise HTTPException(status_code=400, detail="이미 존재하는 ID입니다.")

    db.add(
        User(
            name=data.name,
            username=data.username,
            hashed_password=hash_password(data.password),
            phone=data.phone,
            email=data.email,
        )
    )
    db.commit()
    return {"message": "회원가입이 완료되었습니다."}


@router.post("/login")
def login(data: UserLogin, db: Session = Depends(get_db)):
    user = find_user(db, data.username)
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="아이디 또는 비밀번호가 틀렸습니다.")

    return {"access_token": create_access_token(user.username), "token_type": "bearer"}


# 추후 확장 가능성을 위해 만들어둔 API. 아직 프론트엔드에서 호출하지 않고, 토큰 검증도 없음
@router.post("/update-score")
def update_score(data: ScoreUpdate, db: Session = Depends(get_db)):
    user = find_user(db, data.username)
    if not user:
        raise HTTPException(status_code=404, detail="유저를 찾을 수 없습니다.")

    user.total_score += data.score  # 점수 누적
    db.commit()
    return {"username": user.username, "total_score": user.total_score}
