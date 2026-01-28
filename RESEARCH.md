# Research: Real-Time Location Tracking Architecture

## 1. Technology Comparison

### Option A: WebSockets (e.g., Socket.io)
Bi-directional, persistent communication channel over a single TCP connection.
*   **How it works:** Client initiates a handshake, upgrades HTTP to WebSocket. Server and client can push data anytime.
*   **Pros:** Truly real-time (ms latency), low overhead per message (no headers), widely supported.
*   **Cons:** Requires maintaining persistent connections (server memory load), difficult to scale horizontally (requires Sticky Sessions + Redis Adapter).
*   **Best for:** Chat apps, gaming, stock tickers where bi-directional flow is needed.

### Option B: Server-Sent Events (SSE)
Standard mechanism for servers to push data to web pages over HTTP/2.
*   **How it works:** Client opens a connection; Server keeps it open and streams text data ("events").
*   **Pros:** Native browser support (EventSource), automatic reconnection, simpler than WebSockets (standard HTTP), works well through firewalls.
*   **Cons:** Mono-directional (Server -> Client only), limits on concurrent connections per browser domain (HTTP/1.1), sending binary data is checking.
*   **Best for:** Live news feeds, scoreboards, dashboard updates.

### Option C: Managed Services (Firebase Realtime DB / Firestore)
Backend-as-a-Service providing real-time data syncing.
*   **How it works:** SDK handles connection management (using Long Polling or WebSockets under the hood). You just listen to database paths.
*   **Pros:** Almost zero backend code, massive scalability out-of-the-box, offline support included.
*   **Cons:** Vendor lock-in, "Pay as you grow" pricing can get expensive with high write volume (10k updates/30s is high!).
*   **Best for:** MVP/Startup speed, teams with no DevOps resources.

## 2. Recommendation: WebSockets (Socket.io)

For Unolo's startup context, I recommend **WebSockets (specifically Socket.io)**.

### Justification:
*   **Battery & Bandwidth:** 10,000 devices sending updates every 30s is a high write load. WebSockets have the lowest packet overhead compared to HTTP/Long Polling, conserving battery and mobile data.
*   **Reliability:** Socket.io has built-in heartbeats and fallback mechanisms (Long Polling) if WebSockets fail on flaky networks.
*   **Cost:** "Limited budget" rules out Firebase for high-frequency writes (28 million writes/day). A self-hosted Node.js cluster is much cheaper.
*   **Scale:** While stateful, 10k connections is manageable on a modest Node.js cluster with a Redis adapter.

## 3. Trade-offs

*   **Complexity vs. Managed Service:** By choosing self-hosted WebSockets over Firebase, we increase DevOps burden (load balancing, auto-scaling).
*   **Reconsider if:** If the team has *zero* backend scaling experience, the operational risk might outweigh the cost savings, making Firebase a safer short-term bet.
*   **Breaking Point:** At >50k-100k concurrent connections, a single server architecture will definitely break. We must design for horizontal scaling (Redis Pub/Sub) from Day 1.

## 4. High-Level Implementation

**Architecture:**
MOBILE (Emitter) --> LOAD BALANCER --> NODE.JS CLUSTER (Socket.io) --> REDIS (Pub/Sub) --> DASHBOARD (Listener)

**Changes Needed:**
1.  **Mobile:** Use `socket.io-client`. On location update -> `socket.emit('location_update', { lat, lng })`.
2.  **Infrastructure:** Set up a Redis instance. This is crucial. It acts as the "glue" between Node.js processes.
3.  **Backend:**
    *   Install `socket.io` and `@socket.io/redis-adapter`.
    *   Listen for `location_update`.
    *   Validate data.
    *   Broadcast to "manager rooms" (`socket.to('manager_123').emit(...)`).
4.  **Frontend Dashboard:** Listen for events and update a Leaflet/Google Map marker.
