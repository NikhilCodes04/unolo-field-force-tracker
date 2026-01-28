# Bug Fixes

## 1. Authentication Security Flaw
- **Location:** `backend/routes/auth.js` line 28
- **Issue:** The code `const isValidPassword = bcrypt.compare(password, user.password);` was missing the `await` keyword. Since `bcrypt.compare` returns a Promise, `isValidPassword` was always an object (truthy), allowing login with incorrect passwords.
- **Fix:** Added `await`: `const isValidPassword = await bcrypt.compare(password, user.password);`.
- **Reason:** Ensures the promise resolves to the actual boolean result of the password comparison.

## 2. Check-in SQL Syntax Errors
- **Location:** `backend/routes/checkin.js` line 57 and 88
- **Issue:** 
    1. The `INSERT` statement used column names `lat` and `lng`, but the database usage requires `latitude` and `longitude`.
    2. The `UPDATE` statement used `NOW()`, which is a MySQL function, not supported in SQLite.
- **Fix:**
    1. Changed `lat, lng` to `latitude, longitude` in the SQL Query.
    2. Replaced `NOW()` with `datetime('now')`.
- **Reason:** Aligning column names with the schema and using SQLite-compatible date functions. kept as UTC for consistency.

## 3. Dashboard Statistics SQL Error
- **Location:** `backend/routes/dashboard.js` line 80
- **Issue:** The query used `DATE_SUB(NOW(), INTERVAL 7 DAY)`, which is MySQL syntax.
- **Fix:** Replaced with `datetime('now', '-7 days')`.
- **Reason:** SQLite uses the `datetime` function with modifiers for date arithmetic.

## 4. SQL Injection in History Endpoint
- **Location:** `backend/routes/checkin.js` lines 112-117
- **Issue:** The `start_date` and `end_date` query parameters were directly interpolated into the SQL string (`'${start_date}'`).
- **Fix:** Changed to use parameterized queries (`?`) and pushed values to the `params` array.
- **Reason:** Prevent SQL injection attacks.

## 5. History Page Crash
- **Location:** `frontend/src/pages/History.jsx` line 45
- **Issue:** The code attempted to run `.reduce()` on `checkins` state which is initialized to `null`. This caused a runtime error before the data fetch completed.
- **Fix:** Changed to `(checkins || []).reduce(...)`.
- **Reason:** Safely handle the initial null state.

## 6. Check-in Form Location Issues
- **Location:** `frontend/src/pages/CheckIn.jsx`
- **Issue:** If geolocation failed or timed out, the user was stuck with "Getting location..." and a disabled submit button.
- **Fix:** Added a "Retry" button to manually trigger location fetching again.
- **Reason:** Improved user experience and recovery from ephemeral errors.

## 7. API Status Codes
- **Location:** `backend/routes/checkin.js` line 30
- **Issue:** Returned status `200 OK` when Client ID was missing, which should be a validation error.
- **Fix:** Changed to status `400 Bad Request`.
- **Reason:** Adhering to REST/HTTP standards.

## 8. History Filter Clear Bug
- **Location:** `frontend/src/pages/History.jsx`
- **Issue:** Clicking "Clear" reset the state but fetched data using the *old* state values due to closure/async state updates.
- **Fix:** Updated `fetchHistory` to accept optional arguments and passed empty strings directly from the Clear button handler.
- **Reason:** Ensure the data is refreshed immediately with cleared filters.

## 9. Manager Client List Empty
- **Location:** `backend/routes/checkin.js`
- **Issue:** Managers could not see any clients in the check-in dropdown because the query filtered by `employee_clients` table, where managers had no assignments.
- **Fix:** Updated `GET /clients` and `POST /` (checkin) to allow managers to see/check-in to ALL clients.
- **Reason:** Managers should have global access to clients for check-ins.

## 10. Check-in SQL Quote Error
- **Location:** `backend/routes/checkin.js` line 56
- **Issue:** Using double quotes (`"checked_in"`) for a string literal caused a "no such column" error in SQLite.
- **Fix:** Changed to single quotes (`'checked_in'`).
- **Reason:** SQLite treats double quotes as identifiers (columns/tables) and single quotes as string literals.

## 11. Timezone Display
- **Location:** `frontend/src/pages/CheckIn.jsx` & `frontend/src/pages/History.jsx`
- **Issue:** The browser interpreted the backend's UTC timestamps as local time because the 'Z' (UTC designator) was missing from the string passed to the `Date` constructor.
- **Fix:** Appended `'Z'` to the date strings (e.g., `new Date(timestamp + 'Z')`).
- **Reason:** Correctly parses the server time as UTC so `toLocaleString()` displays the user's correct local time.

## 12. Backend Crash on Startup
- **Location:** `backend/routes/reports.js`
- **Issue:** `Route.get()` threw an error because `authenticateToken` middleware was imported from the wrong path (`../routes/auth` instead of `../middleware/auth`), causing it to be `undefined`.
- **Fix:** Corrected the import path to `require('../middleware/auth')`.
- **Reason:** Ensured middleware functions are correctly loaded.
