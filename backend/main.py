from datetime import date, timedelta

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from auth import create_access_token, get_current_user, hash_password, verify_password
from database import Base, engine, get_db
from models import Assignment, Course, User
from schemas import AssignmentCreate, AssignmentOut, CourseCreate, CourseOut, TokenOut, UserCreate, UserLogin, UserOut

Base.metadata.create_all(bind=engine)

app = FastAPI(title="StudySync API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "StudySync API is running"}


@app.post("/auth/register", response_model=TokenOut)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(User.email == payload.email).first()

    if existing_user:
        raise HTTPException(status_code=400, detail="Email is already registered.")

    user = User(
        name=payload.name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id)})

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user,
    }


@app.post("/auth/login", response_model=TokenOut)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()

    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_access_token({"sub": str(user.id)})

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user,
    }


@app.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user


@app.get("/courses", response_model=list[CourseOut])
def get_courses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Course).filter(Course.user_id == current_user.id).all()


@app.post("/courses", response_model=CourseOut)
def create_course(
    payload: CourseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    course = Course(
        title=payload.title,
        code=payload.code,
        color=payload.color,
        user_id=current_user.id,
    )

    db.add(course)
    db.commit()
    db.refresh(course)

    return course


@app.delete("/courses/{course_id}")
def delete_course(
    course_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    course = db.query(Course).filter(
        Course.id == course_id,
        Course.user_id == current_user.id,
    ).first()

    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")

    db.delete(course)
    db.commit()

    return {"message": "Course deleted."}


@app.get("/assignments", response_model=list[AssignmentOut])
def get_assignments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Assignment).filter(Assignment.user_id == current_user.id).order_by(Assignment.due_date.asc()).all()


@app.post("/assignments", response_model=AssignmentOut)
def create_assignment(
    payload: AssignmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.course_id:
        course = db.query(Course).filter(
            Course.id == payload.course_id,
            Course.user_id == current_user.id,
        ).first()

        if not course:
            raise HTTPException(status_code=404, detail="Course not found.")

    assignment = Assignment(
        title=payload.title,
        due_date=payload.due_date,
        priority=payload.priority,
        course_id=payload.course_id,
        user_id=current_user.id,
    )

    db.add(assignment)
    db.commit()
    db.refresh(assignment)

    return assignment


@app.patch("/assignments/{assignment_id}/toggle", response_model=AssignmentOut)
def toggle_assignment(
    assignment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assignment = db.query(Assignment).filter(
        Assignment.id == assignment_id,
        Assignment.user_id == current_user.id,
    ).first()

    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found.")

    assignment.completed = not assignment.completed

    db.commit()
    db.refresh(assignment)

    return assignment


@app.delete("/assignments/{assignment_id}")
def delete_assignment(
    assignment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assignment = db.query(Assignment).filter(
        Assignment.id == assignment_id,
        Assignment.user_id == current_user.id,
    ).first()

    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found.")

    db.delete(assignment)
    db.commit()

    return {"message": "Assignment deleted."}


@app.get("/dashboard")
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assignments = db.query(Assignment).filter(Assignment.user_id == current_user.id).all()

    today = date.today()
    week_from_today = today + timedelta(days=7)

    total = len(assignments)
    completed = len([a for a in assignments if a.completed])
    overdue = len([a for a in assignments if not a.completed and a.due_date < today])
    due_this_week = len([
        a for a in assignments
        if not a.completed and today <= a.due_date <= week_from_today
    ])

    completion_rate = round((completed / total) * 100) if total else 0

    return {
        "total_assignments": total,
        "completed_assignments": completed,
        "overdue_assignments": overdue,
        "due_this_week": due_this_week,
        "completion_rate": completion_rate,
    }
