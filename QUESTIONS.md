# Technical Questions

### 1. If this app had 10,000 employees checking in simultaneously, what would break first? How would you fix it?

**What would break first:**
The SQLite database would likely be the primary bottleneck. SQLite is designed for light-to-medium loads and single-writer concurrency. 10,000 concurrent writes would cause massive locking contention (`database is locked` errors), leading to request timeouts and failures. The Node.js single thread might also get blocked if the synchronous DB driver waits for locks.

**How to fix it:**
1.  **Migrate to PostgreSQL/MySQL:** Move to a robust client-server RDBMS (like PostgreSQL) that handles concurrent writes efficiently using MVCC (Multi-Version Concurrency Control).
2.  **Connection Pooling:** Implement connection pooling to manage DB connections efficiently.
3.  **Horizontal Scaling:** Run multiple instances of the Node.js backend behind a Load Balancer (e.g., NGINX).
4.  **Queueing:** For check-ins, implement a message queue (RabbitMQ/Kafka). The API basically acknowledges the request, pushes it to a queue, and a worker process effectively drains the queue to the DB, smoothing out the write spikes.

### 2. The current JWT implementation has a security issue. What is it and how would you improve it?

**Issues:**
1.  **Secret Management:** It uses a weak or hardcoded secret (or falls back to `'default-secret-key'`). If this leaks, anyone can forge tokens.
2.  **No Refresh Token:** The token expires in 24h. If compromised, it's valid for a long time. There is no mechanism to revoke it (stateless).
3.  **Algorithm:** Uses `HS256` (symmetric).

**Improvements:**
1.  **Environment Variables:** Enforce strong secrets loaded strictly from `.env`. Fail startup if missing.
2.  **Refresh Token Rotation:** Implement short-lived Access Tokens (e.g., 15 mins) and long-lived HTTP-only Refresh Tokens.
3.  **Token Revocation:** Maintain a "blocklist" (in Redis) for revoked tokens to allow immediate logout.

### 3. How would you implement offline check-in support? (Employee has no internet, checks in, syncs later)

1.  **Local Storage (PWA/Mobile):** Store check-in data (client ID, timestamp, coordinates) in the device's local storage (IndexedDB or AsyncStorage).
2.  **Service Worker/Background Sync:** Use a Service Worker to detect network availability.
3.  **Sync Logic:**
    *   When offline: Save request to local queue.
    *   When online: Iterate through the queue and send `POST /checkin` requests to the server.
4.  **Backend Handling:** The backend needs to accept a `checkin_time` in the payload (trusting the device time, or flagging it) rather than incorrectly using `NOW()`.

### 4. Explain the difference between SQL and NoSQL databases. For this Field Force Tracker application, which would you recommend and why?

**Differences:**
*   **SQL (Relational):** Strict schema, tables, ACID compliance, powerful joins. Best for structured data with relationships.
*   **NoSQL (Non-Relational):** Flexible schema, documents/key-values, eventual consistency, easy horizontal scaling. Best for unstructured data or massive write loads.

**Recommendation: SQL (PostgreSQL)**
*   **Reason:** The data (Users, Clients, Check-ins) is highly structured and relational. We need to join Check-ins with Users and Clients for reports. We need ACID guarantees for business data (attendance is payroll-related). SQL is the standard choice here.

### 5. What is the difference between authentication and authorization? Identify where each is implemented in this codebase.

**Authentication (AuthN):** Verifying *who* you are.
*   **Implementation:** `backend/routes/auth.js` (`POST /login` verifies email/password).

**Authorization (AuthZ):** Verifying *what* you are allowed to do.
*   **Implementation:** `backend/middleware/auth.js` (`requireManager` middleware checks `req.user.role`).

### 6. Explain what a race condition is. Can you identify any potential race conditions in this codebase? How would you prevent them?

**Race Condition:** When the system's behavior depends on the uncontrolled ordering of events (e.g., two threads modifying the same data simultaneously).

**Potential Race Codebase:**
In `backend/routes/checkin.js` (`POST /` check-in):
```javascript
// Check for existing active check-in
const [activeCheckins] = await pool.execute("SELECT ... status = 'checked_in'");
if (activeCheckins.length > 0) { return error; }
// ... then INSERT
```
If a user sends two requests simultaneously:
1.  Req A checks DB -> No active check-in found.
2.  Req B checks DB -> No active check-in found.
3.  Req A INSERTS check-in.
4.  Req B INSERTS check-in.
**Result:** User has TWO active check-ins, violating business logic.

**Prevention:**
1.  **Database Constraint:** Add a unique partial index on `(employee_id)` where `status = 'checked_in'`. The DB will reject the second insert.
2.  **Transactions:** Wrap the Select and Insert in a Serializable Transaction.
