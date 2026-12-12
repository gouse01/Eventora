# Eventora — Event Ticket Booking System

Eventora is a full-stack event ticket booking application that allows users to discover upcoming events, book tickets and manage their reservations. Administrators can create and manage events and control ticket availability.

## Features

### User Features
- User registration and secure login.
- Browse upcoming events.
- Search by event name, venue, category, date and price.
- Book tickets based on seat availability.
- View personal booking history.
- Cancel bookings before the event starts.
- Automatic seat restoration after cancellation.

### Admin Features
- Create, update and delete eligible events.
- Manage unique event codes.
- Add available seats.
- View event and seat availability statistics.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Tailwind CSS, Vite |
| Backend | Node.js, Express, TypeScript |
| Database | SQLite |
| Authentication | JWT, bcrypt |
| Testing | Node.js Test Runner, tsx |
| Version Control | Git |

## Architecture

The application follows a client-server architecture. The React frontend communicates with the Express backend through REST APIs. SQLite provides persistent storage for users, events and bookings.

JWT authentication protects application endpoints, while role-based authorization restricts administrative operations.

## Local Setup

### Prerequisites

- Node.js 22.13 or later
- npm
- Git

### Installation

Open the project folder in a terminal and run:

```powershell
npm install
```

Start the application using Windows PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

Enter your preferred local administrator email and password when prompted.

Open the frontend URL displayed by Vite, normally:

- Frontend: http://localhost:5173
- Backend: http://localhost:4000

Sign in as an administrator, create future events, and register a regular user to explore and book tickets.

The SQLite database persists in `backend/eventora.db`.

## Business Rules

- Event codes must be unique.
- Ticket quantities must be positive whole numbers.
- Bookings cannot exceed available seats.
- Past events cannot be booked.
- Booking prices are preserved even when event prices change.
- Users can access only their own bookings.
- Cancelled bookings cannot be cancelled again.
- Booking and cancellation operations use database transactions.
- Prices are stored as integer paise to avoid floating-point currency errors.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Authenticate user |
| GET | /api/events | List upcoming events |
| GET | /api/events/search | Search events |
| POST | /api/events | Create event |
| PUT | /api/events/:id | Update event |
| DELETE | /api/events/:id | Delete eligible event |
| POST | /api/events/:id/add-seats | Add seats |
| POST | /api/bookings | Book tickets |
| GET | /api/bookings/me | View personal bookings |
| POST | /api/bookings/:id/cancel | Cancel booking |

## Testing

Run automated tests:

```powershell
npm test
```

Create a production frontend build:

```powershell
npm run build
```

### Test Results

| Metric | Result |
|---|---|
| Total tests | 16 |
| Passed | 16 |
| Failed | 0 |
| Line coverage | 95.95% |
| Branch coverage | 84.72% |
| Function coverage | 96.30% |
| Production build | Successful |

See `TEST-REPORT.md` and `coverage-report.txt` for additional details.

## Test-Driven Development

The initial application was created with AI assistance alongside its initial integration test. Subsequent malformed JSON error handling improvements followed a verified Red-Green-Refactor cycle.

- RED: `3fa9ffa` — Define the expected malformed JSON error response.
- GREEN: `275f915` — Implement the required error handling.
- REFACTOR: `ca74ef0` — Extract centralized API error handling.

Additional tests were introduced to verify authentication, authorization, event management, booking rules and concurrent booking requests.

## Design Decisions and Limitations

- Events with booking history cannot be deleted to preserve booking records.
- Event listings currently display only upcoming events.
- Automated testing primarily focuses on backend integration.
- Production deployment would require HTTPS, restricted CORS and secure environment configuration.

## Screenshots

Application screenshots will be added before final submission.
## Screenshots

### Home Page
![Home Page](screenshots/HomePage.png)

### Login Page
![Login](screenshots/login.png)

### Explore Events
![Explore Events](screenshots/Explore.png)

### Search and Filters
![Search](screenshots/Search.png)

### Ticket Booking
![Booking Popup](screenshots/BookingPopup.png)

### My Bookings
![My Bookings](screenshots/MyBooking.png)

### Admin Dashboard
![Admin Dashboard](screenshots/Admin.png)

### Mobile Responsive View
![Mobile View](screenshots/MobileView.png)

## My AI Usage

I used ChatGPT as a development assistant for initial application implementation, technical guidance, test generation, debugging, refactoring and frontend improvements.

My personal contributions included setting up the development environment, applying source code changes, executing automated tests, manually verifying application functionality, measuring code coverage and managing Git commits.

I validated AI-assisted changes through local execution and testing. The initial implementation was not developed through a verified test-first process, but subsequent error handling improvements followed a genuine Red-Green-Refactor cycle.

AI assistance helped me explore full-stack development, REST APIs, authentication, database transactions and software testing.

AI-assisted commits include a ChatGPT co-author trailer. The project-related AI conversation history is documented in the `prompts/` directory.