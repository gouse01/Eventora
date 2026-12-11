# Eventora
React/Tailwind SPA and Express TypeScript REST API with persistent SQLite (Node built-in SQLite). Prices are stored in integer paise. Booking and cancellation use database transactions. Public registration always creates a regular user; admin is provisioned through environment variables. Events with booking history cannot be deleted to preserve records. Event listing only includes upcoming events.

## Local setup (Windows PowerShell)
Install Node.js 22.13+ and open the single Eventora folder in VS Code. In PowerShell at the root:
```powershell
npm install
powershell -ExecutionPolicy Bypass -File .\start.ps1
```
Enter your local admin email and password when prompted. Both servers start in one terminal. Existing database users retain their original passwords. To migrate your existing data, stop the old server and copy its backend/eventora.db into this project's backend folder before starting. Keep a backup.

Open the localhost URL printed by Vite. Sign in as admin with your configured credentials, create future events, log out and register a normal user to book tickets. The database persists in backend/eventora.db. Never commit credentials or database files. Set VITE_API_URL if hosting the frontend separately. Restrict CORS and use HTTPS for production.

## Tests
From the project root run `npm test` and `npm run build`. The integration test uses a temporary on-disk SQLite database and covers authentication, authorization, unique codes, invalid ticket counts, booking, cancellation and past events. Add independent tests for search, update, add-seats, concurrency and frontend behavior using genuine red-green-refactor cycles. See TEST-REPORT.md.

## Screenshots
Pending: capture actual running login, events, admin and bookings screens and embed them here before submission.

## My AI Usage
ChatGPT generated this initial scaffold, API, frontend, integration test and setup documentation from the assessment requirements. The initial scaffold was generated together with tests, not through a verified test-first workflow. The candidate must review, run and improve it, and add their own truthful reflection about AI's impact and their actual development process. Preserve every complete AI session in prompts/ or as public share links. Use the co-author trailer `Co-authored-by: ChatGPT <AI@users.noreply.github.com>` for AI-assisted commits. Do not claim unperformed tests or fabricated TDD history.

ChatGPT also merged the frontend update, improved the edit form navigation, added root workspace commands and changed Express to version 5 for thrown route errors. These changes require local verification.
