from datetime import date
from typing import Optional

from pydantic import BaseModel, EmailStr


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr

    class Config:
        from_attributes = True


class TokenOut(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


class CourseCreate(BaseModel):
    title: str
    code: str
    color: str = "#4f46e5"


class CourseOut(BaseModel):
    id: int
    title: str
    code: str
    color: str

    class Config:
        from_attributes = True


class AssignmentCreate(BaseModel):
    title: str
    due_date: date
    priority: str = "Medium"
    course_id: Optional[int] = None


class AssignmentOut(BaseModel):
    id: int
    title: str
    due_date: date
    priority: str
    completed: bool
    course_id: Optional[int] = None

    class Config:
        from_attributes = True
