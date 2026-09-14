# Backend Documentation

## Overview

The backend of QR Display GIF is built with Node.js and Express. It handles:
- HTTP requests and routing
- User authentication and authorization
- File upload processing (GIFs)
- QR code generation
- Persistence layer abstraction (local JSON or Supabase)
- Business logic for managing uploads, users, and groups

## File Structure

- `server.js`: Main application entry point, sets up Express, middleware, routes, and startup logic.
- `lib/persistence.js`: Abstracts the persistence layer, providing a consistent interface for both local and Supabase modes.
- `data/`: Directory for local JSON storage (uploads.json, users.json) - used when `PERSISTENCE_MODE=local`.
- `uploads/`: Directory for storing uploaded GIF files - used when `PERSISTENCE_MODE=local`.
- `supabase/`: Contains SQL schema for Supabase setup.
- `scripts/`: Contains migration scripts (e.g., migrate-to-supabase.js).

## server.js Explained

### Imports and Setup

The server begins by importing required modules and setting up constants:

```javascript
const express = require("express");
const cors = require("cors");
const multer = require("multer");
// ... other imports
```

Key constants include:
- `PORT`: Server port from environment or default 3000.
- `MAX_FILE_SIZE_BYTES`: 25MB limit for uploads.
- Paths for data storage (`DB_PATH`, `USERS_PATH`, `UPLOAD_DIR`).
- JWT configuration (`JWT_SECRET`, `JWT_EXPIRES_IN`).
- Default QR code colors.
- Environment variables for Supabase and other services.

### Environment Validation

The `validateStartupEnv()` function checks that required environment variables are set correctly, especially in production mode. It ensures:
- `PERSISTENCE_MODE` is either "local" or "supabase".
- Supabase credentials are present when using supabase mode.
- In production: `PUBLIC_BASE_URL` is set and HTTPS, `JWT_SECRET` is changed, admin credentials are non-default and strong.

### Persistence Provider Initialization

The `initializePersistenceProvider()` function creates a persistence provider based on the mode:
- Local: Uses JSON files in the `data/` directory.
- Supabase: Uses the Supabase client for database and storage operations.

### Middleware

- `app.set("trust proxy", true)`: Trusts the proxy header for determining the protocol and host (important for deployments behind a reverse proxy like Render).
- `app.use(cors())`: Enables Cross-Origin Resource Sharing.
- `app.use(express.json())`: Parses JSON request bodies.
- `app.use(express.static(path.join(__dirname, "public")))`: Serves static files from the `public` directory.
- `app.use("/uploads", express.static(UPLOAD_DIR))`: Serves uploaded files directly from the uploads directory.

### Multer Configuration

Configures file upload handling:
- Storage: Saves files to `UPLOAD_DIR` with a unique filename (timestamp + random string).
- File filter: Only allows files with `.gif` extension or `image/gif` MIME type.
- Limits: Restricts file size to `MAX_FILE_SIZE_BYTES`.

### Helper Functions

Several helper functions are defined for:
- Ensuring JSON files exist (`ensureFile`).
- Reading and writing JSON arrays (`readJsonArray`, `writeJsonArray`).
- Generating timestamps (`nowIso`).
- Sanitizing inputs (text, group ID, username, hex colors, customization).
- Normalizing URLs and extracting header values.
- Creating and verifying JWT tokens.
- Public user representation (hiding sensitive data like password hash).
- Authentication middleware (`optionalAuth`, `requireAuth`, `requireAdmin`).
- Async handler wrapper for route handlers.

### Migration Functions

- `migrateUploads()` and `migrateUsers()`: Ensure data structures have required fields (like `userId`, `customization`, `groupId`, `createdAt`, `role`) when starting up, adding defaults if missing.
- `ensureAdminAccount()`: Creates an admin user if one doesn't exist, or ensures the existing admin user has the correct role and password (syncing with the environment variable for recoverability in this prototype).

### Response Formatting

The `toItemResponse()` function converts an internal upload item to a response object, including:
- Basic metadata (id, groupId, overlayText, gifUrl, timestamps, scanCount).
- Customization (QR colors).
- Ownership and management flags based on the requesting user.

### Route Definitions

#### Authentication Routes
- `POST /api/auth/register`: Registers a new user.
- `POST /api/auth/login`: Logs in a user.
- `GET /api/auth/me`: Returns the currently authenticated user's public data.
- `POST /api/auth/logout`: Logs out (client should remove token).
- `POST /api/auth/password/change`: Changes the password for the authenticated user.
- `POST /api/auth/reset/request`: Requests a password reset token (returns it in response for this prototype).
- `POST /api/auth/reset/confirm`: Confirms a password reset with token and new password.

#### Admin Routes
- `GET /api/admin/users`: Returns a list of all users with their upload counts (admin only).
- `PATCH /api/admin/users/:id/password`: Changes a user's password (admin only).
- `DELETE /api/admin/users/:id`: Deletes a user and their uploads (admin only, cannot delete self).

#### Upload Routes
- `POST /api/upload`: (Authenticated) Uploads a GIF file, creates an upload record, returns QR and viewer URL.
- `GET /api/item/:id`: Increments scan count for an upload and returns its metadata.
- `GET /api/group/:groupId`: Increments scan count for all uploads in a group and returns them.
- `GET /api/items`: (Authenticated) Returns all uploads for the user, or all uploads if admin.
- `PATCH /api/items/:id`: (Owner or admin) Updates an upload's overlay text or QR customization.
- `DELETE /api/items/:id`: (Owner or admin) Deletes an upload and its associated GIF file.

#### QR Code Routes
- `GET /api/qr/:id`: Generates a PNG QR code for the viewer URL of an upload, with optional custom base URL and customization colors.
- `GET /api/group-qr/:groupId`: Generates a PNG QR code for a group viewer URL.

#### Viewer Routes
- `GET /v/:id`, `GET /g/:groupId`, `GET /scan`: All serve the `viewer.html` file for different viewing contexts.
- `GET /gallery`: Serves the `gallery.html` file.
- `GET /marker`: Serves the `marker.html` file (printable marker for AR).
- `GET /admin`: Serves the `admin.html` file.

#### Error Handling
A final middleware catches errors and formats them as JSON responses, with special handling for Multer file size errors.

### Bootstrap Function

The `bootstrap()` function orchestrates startup:
1. Validates environment.
2. Initializes persistence provider.
3. Ensures local JSON files exist (if in local mode).
4. Runs migration functions to update data schemas.
5. Ensures an admin account exists.
6. Starts the Express server on the specified port.

## lib/persistence.js Explained

This file provides an abstraction layer for data persistence, allowing the same application logic to work with either local JSON files or a Supabase backend.

### Exported Functions
- `createPersistenceProvider(options)`: Factory function that returns a provider based on the `mode` option.
- `ensureCustomization(item)`: Ensures an item has valid QR customization colors, applying defaults if invalid or missing.

### Local Provider (`createLocalProvider`)
When `mode` is "local", this provider uses the filesystem:
- **Storage**: JSON files for users and uploads, and a directory for GIF files.
- **Methods**:
  - `listUsers()`, `upsertUsers()`: Read/write the entire users array.
  - `listUploads()`, `upsertUploads()`: Read/write the entire uploads array.
  - CRUD operations for users and uploads by ID or username.
  - `listUsersWithUploadCounts()`: Joins users and uploads to count uploads per user.
  - `createUpload()`: Appends a new upload to the array.
  - `getUploadById()`, `replaceUpload()`, `deleteUploadById()`: Standard operations.
  - `listUploadsByGroupId()`, `groupExists()`: Filter uploads by groupId.
  - `listUploadsByUserId()`: Filter by userId.
  - `incrementScanByUploadId()`, `incrementScanByGroupId()`: Increment scan count and persist.
  - `storeUploadedGif(file, uploadId)`: Returns the relative path where the GIF should be stored (actual file handling is done by Multer in the route).
  - `resolveGifUrl(gifPath)`: Returns a URL path for serving the GIF (e.g., `/uploads/filename.gif`).
  - `deleteStoredGif(gifPath)`: Deletes the physical file from the uploads directory.

### Supabase Provider (`createSupabaseProvider`)
When `mode` is "supabase", this provider uses the Supabase client:
- **Setup**: Initializes a Supabase client with the provided URL and service role key.
- **Table Mapping**: Functions map between domain objects and database rows (e.g., `mapUserRowToDomain`, `mapUploadDomainToRow`).
- **Methods**:
  - All methods mirror the local provider but use Supabase queries.
  - Uses Supabase's `select`, `insert`, `upsert`, `delete` with appropriate filters.
  - For storage: `storeUploadedGif` uploads the file to a Supabase bucket, `resolveGifUrl` gets a public URL, `deleteStoredGif` removes the file.
  - Scan increment operations fetch, update, and replace the record.
  - Group existence checks use a `head` query for efficiency.

### Consistency
Both providers implement the same interface, allowing the rest of the application to remain agnostic to the underlying storage mechanism.

## Conclusion

The backend is designed to be modular and configurable, with a clear separation between:
- HTTP handling and routing (`server.js`).
- Persistence abstraction (`lib/persistence.js`).
- Business logic (distributed across route handlers and helper functions).

This structure makes it straightforward to:
- Switch between local and supabase persistence by changing an environment variable.
- Extend functionality by adding new routes or modifying existing ones.
- Understand data flow from request to response.