# Eventora — Test Report

## Automated Test Results

Test execution date: December 11, 2026

Testing framework: Node.js Test Runner with tsx.

| Metric | Result |
|---|---|
| Total tests | 16 |
| Passed | 16 |
| Failed | 0 |
| Skipped | 0 |
| Execution time | 5.43 seconds |

## Test Cases

| ID | Test Case | Status |
|---|---|---|
| TC01 | Booking lifecycle and authorization | PASS |
| TC02 | Reject invalid email registration | PASS |
| TC03 | Reject weak password registration | PASS |
| TC04 | Reject incorrect login password | PASS |
| TC05 | Reject login for unknown user | PASS |
| TC06 | Reject invalid JWT token | PASS |
| TC07 | Prevent unauthorized admin registration | PASS |
| TC08 | Admin can update event details | PASS |
| TC09 | Admin can delete an unbooked event | PASS |
| TC10 | Add seats and reject invalid counts | PASS |
| TC11 | Search by name, venue, category and price | PASS |
| TC12 | Preserve original booking price | PASS |
| TC13 | Prevent access to another user's bookings | PASS |
| TC14 | Prevent deletion of events with booking history | PASS |
| TC15 | Prevent overselling during concurrent bookings | PASS |
| TC16 | Return a clear HTTP 400 response for malformed JSON | PASS |

## Code Coverage

| Coverage Type | Percentage |
|---|---|
| Line coverage | 95.95% |
| Branch coverage | 84.72% |
| Function coverage | 96.30% |

The coverage report was measured after expanding the backend test suite to 16 tests.

## Manual Functionality Testing

The following scenarios were manually verified during development:

- Admin event creation.
- Display of upcoming events.
- Event price filtering.
- Clearing search filters.
- Opening the booking dialog.
- Booking multiple tickets.
- Cancelling a booking.
- Restoring seats after cancellation.

## Production Build

Command: `npm run build`

- Build tool: Vite 6.4.6
- Build duration: 2.19 seconds
- Result: Successful

## Reproducing Test Results

From the project root:

```powershell
npm test
npm run build
```

To generate the backend coverage report:

```powershell
cd backend
node --import tsx --experimental-test-coverage --test tests/*.test.ts
```

## Testing Limitations

Automated tests primarily cover backend functionality. Dedicated frontend automated tests, broader date-filter testing and database restart persistence tests have not been included.

The reported results describe the executed test scenarios and do not guarantee the absence of all software defects.