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
