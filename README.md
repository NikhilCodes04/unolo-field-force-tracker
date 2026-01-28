# Unolo Field Force Tracker

A web application for tracking field employee check-ins at client locations.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router
- **Backend:** Node.js, Express.js, SQLite
- **Authentication:** JWT

## Quick Start

### 1. Backend Setup

```bash
cd backend
npm run setup    # Installs dependencies and initializes database
cp .env.example .env
npm run dev
```

Backend runs on: `http://localhost:3001`

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on: `http://localhost:5173`

### Test Credentials

| Role     | Email              | Password    |
|----------|-------------------|-------------|
| Manager  | manager@unolo.com | password123 |
| Employee | rahul@unolo.com   | password123 |
| Employee | priya@unolo.com   | password123 |

## Project Structure

```
├── backend/
│   ├── config/          # Database configuration
│   ├── middleware/      # Auth middleware
│   ├── routes/          # API routes
│   ├── scripts/         # Database init scripts
│   └── server.js        # Express app entry
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable components
│   │   ├── pages/       # Page components
│   │   └── utils/       # API helpers
│   └── index.html
└── database/            # SQL schemas (reference only)
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Check-ins
- `GET /api/checkin/clients` - Get assigned clients
- `POST /api/checkin` - Create check-in (Now accepts `latitude`, `longitude` for distance calc)
- `PUT /api/checkin/checkout` - Checkout
- `GET /api/checkin/history` - Get check-in history
- `GET /api/checkin/active` - Get active check-in

### Dashboard
- `GET /api/dashboard/stats` - Manager stats
- `GET /api/dashboard/employee` - Employee stats

### Reports (New)
- `GET /api/reports/daily-summary?date=YYYY-MM-DD` - Get daily team summary (Manager only)

## Features Implemented

### Feature A: Real-time Distance Calculation
- **Logic:** Uses Haversine formula to calculate distance between employee's live location and client's fixed coordinates.
- **Frontend:** Displays real-time distance on the Check-in form. Shows a warning icon if the distance exceeds 0.5 km.
- **Backend:** Validates and stores the distance in the `checkins` table.
- **History:** Distance is now visible in the attendance history table.

### Feature B: Daily Summary Report API
- **Endpoint:** `GET /api/reports/daily-summary`
- **Functionality:** Provides a consolidated view of team activity for a specific date.
- **Data Points:** Total check-ins, unique active employees, and a detailed per-employee breakdown including clients visited and working hours.

## Architecture Decisions

1.  **Timezone Handling:** The backend stores all timestamps in UTC. The frontend is responsible for converting these to the user's local time (appending 'Z' ensures correct parsing).
2.  **Distance Calculation:** Performed on both Frontend (for immediate UI feedback) and Backend (for verification/storage).
3.  **Authentication:** Unified `JWT_SECRET` usage across all modules to prevent verification errors. Middleware strictly enforces Role-Based Access Control (RBAC) for Manager-only routes.
