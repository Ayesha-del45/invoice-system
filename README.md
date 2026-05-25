# Offline-First Field Visit & Auto Sync System

A comprehensive, production-ready, offline-first field visit tracking and synchronization system. Designed to keep field agents fully operational without internet access by queueing database modifications in a local storage layer (IndexedDB) and automatically syncing changes back to the MongoDB-backed Node.js server via an intelligent bulk-sync reconciliation engine when connectivity is restored.

---

## Table of Contents
1. [Tech Stack](#tech-stack)
2. [Project Architecture](#project-architecture)
3. [Core Features](#core-features)
4. [Offline First Queue Architecture](#offline-first-queue-architecture)
5. [Sync Flow Diagram](#sync-flow-diagram)
6. [Conflict Handling & Reconciliation](#conflict-handling--reconciliation)
7. [Edge Cases Handled](#edge-cases-handled)
8. [API Documentation](#api-documentation)
9. [Postman Collection Guide](#postman-collection-guide)
10. [Setup & Running Guide](#setup--running-guide)

---

## Tech Stack

### Frontend
- **Framework**: React.js (Vite)
- **State & Context**: Context API (Auth, Sync)
- **Local Storage Layer**: Native IndexedDB (optimistic updates and offline queue)
- **HTTP Client**: Axios (configured with token refresh interceptors)
- **Icons**: Lucide React

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB + Mongoose ORM
- **Authentication**: JSON Web Token (JWT) with secure access/refresh token rotation
- **Validations**: Zod

---

## Project Architecture

The workspace is organized cleanly into two independent subdirectories separating concerns completely:

```
├── backend/
│   ├── config/             # DB and system configurations
│   ├── controllers/        # Express handlers (deliberate slim wrappers)
│   ├── data/               # Seed scripts
│   ├── middleware/         # Auth, role authorization, and error handling
│   ├── models/             # Mongoose schemas (User, Visit, SyncLog)
│   ├── repositories/       # Direct DB queries database abstraction layer
│   ├── routes/             # Route declarations
│   ├── services/           # Reusable business logic layers
│   ├── sync-engine/        # Bulk sync processing, conflicts, and idempotency
│   └── validators/         # Request validation logic (Zod)
│
├── frontend/
│   ├── src/
│   │   ├── components/     # Layout, Sidebar, and Common theme toggles
│   │   ├── context/        # Auth and Sync React contexts
│   │   ├── hooks/          # Custom hooks for online/offline management
│   │   ├── pages/          # Screens (Dashboard, Admin, Agent, Queue, Sync logs)
│   │   ├── queue-manager/  # Front-end offline FIFO queue tracker
│   │   ├── storage-layer/  # Native IndexedDB storage adapter wrapper
│   │   ├── styles/         # Styled themes and design configurations
│   │   └── sync-manager/   # Network listener and auto-sync executor
```

---

## Core Features

### 1. Authentication & JWT Rotation
- Secure login and JWT generation.
- Access tokens expire frequently (`15m`), and refresh tokens (`7d`) are used to automatically request a new access token without interrupting the user.
- If refresh token expires or is cleared, the system triggers an automatic logout to protect the application's integrity.

### 2. Multi-Role Capability
- **Admin Coordinator**: Has access to all recorded field visits, active field agent performance logs, and real-time synchronization log telemetries.
- **Field Agent**: Create visits, edit details, append notes, check connection statuses, and manage the offline queue.

### 3. Visit Records
Each visit tracking report manages:
```json
{
  "customerName": "ACME Corporation",
  "purpose": "Routine System Checkup",
  "notes": "No anomalies found during review.",
  "visitStatus": "pending/completed/cancelled",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "address": "123 Broadway St, New York, NY",
  "attachments": [],
  "createdBy": "ObjectId",
  "lastUpdatedBy": "ObjectId"
}
```

---

## Offline First Queue Architecture

When the user goes offline, or is in an area with poor connectivity, all modifications are saved instantly to a local IndexedDB instance.

```
[User Action] ➔ [Offline State Detected] ➔ [IndexedDB: Save Cache & Queue] ➔ [Optimistic UI Render]
```

### Queue Item Structure:
```json
{
  "id": "temp-visit-uuid-12345",
  "actionType": "CREATE_VISIT",
  "payload": {
    "customerName": "ACME Corp",
    "purpose": "Hardware upgrade",
    "clientTempId": "temp-visit-uuid-12345"
  },
  "retryCount": 0,
  "synced": false,
  "createdAt": "2026-05-25T09:12:00.000Z"
}
```

- **Enqueue**: Any `create` or `update` action offline generates a unique UUID (or relies on clientTempId) and saves the action to the `queue` store in IndexedDB.
- **Optimistic Updates**: The local visit is cached in the `visits` store of IndexedDB, and the UI immediately renders this visit without waiting for a server response.
- **Dequeue**: Once the server successfully processes an action, it is removed from the IndexedDB queue, and the visit's local cache is updated with the MongoDB Server ID (`_id`) and version.

---

## Sync Flow Diagram

The following flowchart describes the workflow from network connection state changes through to partial sync success resolution on the server:

```mermaid
graph TD
    A[Connection State Change: Online] --> B{Is Queue Empty?}
    B -- Yes --> C[Stop: Nothing to sync]
    B -- No --> D[Collect Payload: Map queue items]
    D --> E[Call POST /api/sync with Bearer JWT]
    E --> F[Sync Engine: Parse bulk array]
    F --> G{For Each Queue Action}
    
    G --> H[Action: CREATE_VISIT]
    H --> I{Is clientTempId already in MongoDB?}
    I -- Yes --> J[Idempotent Skip: Return Success]
    I -- No --> K[Create Visit Document in MongoDB: Set version=1]
    K --> L[Return Success & Server ID]
    
    G --> M[Action: UPDATE_VISIT]
    M --> N[Retrieve server document by ID]
    N --> O{Does clientVersion >= serverVersion?}
    O -- Yes --> P[Apply Update: Increment version by 1]
    P --> Q[Return Success]
    O -- No --> R{Is clientUpdatedAt > serverUpdatedAt?}
    R -- Yes --> P
    R -- No --> S[Conflict Resolution: Reject update, return Server State]
    
    L & J & Q --> T[Result Array: Success Items]
    S --> U[Result Array: Failed Items]
    
    T --> V[Client Handler: Delete from Queue, update local IndexedDB ID & version]
    U --> W{Is retryable?}
    W -- Yes --> X[Increment Retry Count, leave in Queue]
    W -- No --> Y[Remove from Queue, Rollback UI cache to serverState/mark failed]
    
    V & Y & X --> Z[Sync Logs recorded in MongoDB SyncLogs collection]
```

---

## Conflict Handling & Reconciliation

To address situations where multiple agents or administrators make edits to the same visit record concurrently, the sync engine adopts a hybrid **version numbers + timestamp comparison** strategy:

1. **Version Verification**: When a client performs an update offline, it records its current cached `clientVersion`. When syncing, the server checks the document's version in MongoDB.
2. **Reconciliation Logic**:
   - If `clientVersion >= serverVersion`, the modification is applied safely.
   - If `clientVersion < serverVersion` (indicating another user updated this document on the server in the meantime), the engine compares the timestamps (`clientUpdatedAt` vs. `serverUpdatedAt`):
     - **Latest Wins**: If the client's local edit time is newer, the client's fields are saved, and the version is incremented.
     - **Server Wins**: If the server's modification is newer, the client's update is rejected. The API returns a `409` conflict status with the server's newer state, allowing the client to overwrite its local cache and resolve the UI representation.

---

## Edge Cases Handled

- **Duplicate Sync Processing**: The sync manager prevents multiple concurrent sync runs by using an `isSyncing` flag lock.
- **Idempotency Protection**: `clientTempId` checks are run on the database before creating visits to prevent duplicate records if a sync is retried.
- **App Interruption**: If the app is closed mid-sync, the queue remains in IndexedDB and runs again on the next application mount.
- **Partial Sync Success**: If one item fails, the remaining items continue processing, and the server returns detailed successes, retryables, and failures separately.
- **Network / JWT Expiry**: If a token expires during synchronization, the Axios interceptor refreshes the token in the background and transparently retries the sync request.

---

## API Documentation

### 1. Authentication
#### `POST /api/auth/login`
- **Request Body**:
  ```json
  {
    "email": "admin@fieldvisit.com",
    "password": "adminpassword123"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "user": { "id": "123", "name": "Admin Coordinator", "role": "admin" },
    "accessToken": "ey...",
    "refreshToken": "ey..."
  }
  ```

#### `POST /api/auth/refresh`
- **Request Body**: `{ "refreshToken": "ey..." }`
- **Response (200 OK)**: `{ "accessToken": "ey..." }`

---

### 2. Visits
#### `GET /api/visits`
- **Query Params**: `limit=10`, `page=1`, `search=ACME`, `status=pending`
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "page": 1,
    "limit": 10,
    "data": [...]
  }
  ```

#### `GET /api/visits/analytics` *(Admin Only)*
- **Response (200 OK)**:
  ```json
  {
    "metrics": {
      "totalVisits": 23,
      "pendingVisits": 12,
      "completedVisits": 10,
      "cancelledVisits": 1
    }
  }
  ```

#### `POST /api/visits`
- **Request Body**:
  ```json
  {
    "customerName": "John Doe Enterprises",
    "purpose": "On-site assessment",
    "latitude": 34.0522,
    "longitude": -118.2437,
    "address": "Los Angeles, CA"
  }
  ```

---

### 3. Sync Endpoints
#### `POST /api/sync`
- **Headers**: `Authorization: Bearer <accessToken>`, `x-device-id: <deviceId>`
- **Request Body** *(Array of queued actions)*:
  ```json
  [
    {
      "id": "temp-visit-101",
      "actionType": "CREATE_VISIT",
      "payload": {
        "customerName": "Waystar Royco",
        "purpose": "Site Audit",
        "clientTempId": "temp-visit-101"
      }
    }
  ]
  ```
- **Response (200 OK)**:
  ```json
  {
    "status": "success",
    "results": {
      "success": [
        { "queueItemId": "temp-visit-101", "visitId": "664e...", "status": "created", "version": 1 }
      ],
      "failed": [],
      "retryable": []
    }
  }
  ```

---

## Postman Collection Guide

A complete Postman collection containing pre-configured requests is available at the root of the project:
`FieldVisitSyncSystem.postman_collection.json`

### Import Instructions:
1. Open Postman.
2. Click **Import** in the upper-left corner.
3. Select and upload the `FieldVisitSyncSystem.postman_collection.json` file from the workspace.
4. Set up an environment variable for your Postman workspace:
   - `baseUrl`: `http://localhost:5000`
5. Run the **Login Admin** or **Login Agent** requests. The test scripts inside the collection will automatically capture the returned `accessToken` and `refreshToken` and configure them for all other requests.

---

## Setup & Running Guide

### 1. Prerequisites
- Node.js (version 18 or above recommended)
- MongoDB Connection (defaults to a cloud Atlas instance configured in `.env`)

### 2. Installation
Install all dependencies in both folders:

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Running the Project
Start the development servers for both applications:

```bash
# Start backend (starts on port 5000)
cd backend
npm run dev

# Start frontend (starts on port 5173 / 5174)
cd ../frontend
npm run dev
```

### 4. Default Seed Accounts
To populate mock user accounts, run the seed script:
```bash
cd backend
node data/seed.js
```

Credentials populated by the seed script:
1. **Admin Coordinator**: `admin@fieldvisit.com` / `adminpassword123`
2. **Field Agent A**: `agent@fieldvisit.com` / `agentpassword123`
