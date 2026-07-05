# NITTendance

NITTendance is a full-stack attendance management platform developed for students and Class Representatives (CRs) at NIT Tiruchirappalli. It provides a centralized system for viewing attendance, managing class records, accessing timetables and academic calendars, and making class announcements.

## Features

Students can securely log in using DAuth to view their overall and subject-wise attendance, access their timetable and academic calendar, and receive announcements from their Class Representative.

Class Representatives can securely log in, verify themselves using a CR passkey, mark attendance, manage absentees, and publish announcements for their class.

## Tech Stack

The frontend is built using Next.js, React, and TypeScript. The backend is developed using FastAPI and Python. PostgreSQL, hosted on Supabase, is used as the database. User authentication is handled through DAuth, and the application is deployed using Vercel for the frontend and Railway for the backend.

## Setup Instructions

Clone the repository and navigate to the backend folder.

```bash
git clone <repository-url>
cd attendance-backend
```

Create and activate a virtual environment.

```bash
python -m venv venv
```

Windows:

```bash
venv\Scripts\activate
```

Linux/macOS:

```bash
source venv/bin/activate
```

Install the required dependencies.

```bash
pip install -r requirements.txt
```

Create a `.env` file and add the required environment variables for Supabase and DAuth.

Start the backend server.

```bash
uvicorn main:app --reload
```

For the frontend, navigate to the frontend directory.

```bash
cd attendance-frontend
```

Install the dependencies.

```bash
npm install
```

Start the development server.

```bash
npm run dev
```

The frontend will be available at `http://localhost:3000` and the backend at `http://localhost:8000`.

## API Endpoints

Authentication
- `GET /auth/login` – Redirects the user to DAuth login.
- `GET /auth/callback` – Handles the DAuth callback.
- `POST /auth/verify-cr` – Verifies a CR using a passkey.

Attendance
- `GET /attendance/summary/{roll_no}` – Returns attendance summary.
- `GET /attendance/announcements/{roll_no}` – Returns announcements for a student.
- `POST /attendance/mark` – Marks attendance.

Timetable
- `POST /timetable/upload` – Uploads a timetable.
- `GET /timetable/{roll_no}` – Retrieves a student's timetable.

Calendar
- `POST /calendar/upload` – Uploads the academic calendar.
- `GET /calendar` – Retrieves the academic calendar.

CR
- `GET /cr/classlist` – Returns the class list.
- `GET /cr/absentees` – Returns the list of absentees.
- `POST /cr/announcement` – Publishes an announcement.

Utility
- `GET /health` – Health check endpoint.
- `GET /test-db` – Tests the database connection.

