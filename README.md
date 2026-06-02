# StudySync

StudySync is a full-stack academic productivity platform for managing courses, assignments, deadlines, and progress.

## Features

- User registration and login
- JWT authentication
- Course creation and deletion
- Assignment creation, completion tracking, and deletion
- Dashboard stats for total, completed, overdue, and upcoming assignments
- Responsive React interface
- FastAPI backend
- SQLite database for easy local setup

## Tech Stack

Frontend:
- React
- Vite
- CSS

Backend:
- Python
- FastAPI
- SQLite
- SQLAlchemy
- JWT authentication
- bcrypt password hashing

## Project Structure

```txt
studysync/
  backend/
  frontend/
```

## Backend Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Backend runs at:

```txt
http://127.0.0.1:8000
```

## Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

```txt
http://localhost:5173
```

## How to Use

1. Register a new account
2. Log in
3. Add courses
4. Add assignments with due dates and priorities
5. Mark assignments as complete
6. View progress on the dashboard

## Resume Bullet

Developed a full-stack academic productivity platform with JWT authentication, SQLite database integration, RESTful APIs, and real-time assignment tracking.
