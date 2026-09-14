# API Reference

This document describes all API endpoints provided by the QR Display GIF backend.

## Base URL

All endpoints are relative to the base URL of the server (e.g., `http://localhost:3000` or your deployed URL).

## Authentication

Most endpoints require authentication via a JWT token in the `Authorization` header:
```
Authorization: Bearer <token>
```
Tokens are obtained from `/api/auth/register` or `/api/auth/login`.

Endpoints marked as `optionalAuth` will still process the request if no token is provided, but `req.user` will be `null`.

Endpoints marked as `requireAuth` will return `401` if no valid token is provided.

Endpoints marked as `requireAdmin` will return `403` if the authenticated user is not an admin.

## Response Format

Successful responses are JSON objects. Error responses are JSON objects with an `error` field (and sometimes additional fields).

HTTP status codes:
- `200`: OK
- `201`: Created
- `400`: Bad Request (client error, e.g., validation failure)
- `401`: Unauthorized (missing or invalid authentication)
- `403`: Forbidden (authenticated but insufficient permissions)
- `404`: Not Found
- `409`: Conflict (e.g., username already taken)
- `413`: Payload Too Large (file exceeds size limit)
- `500`: Internal Server Error

## Endpoints

### Authentication

#### POST /api/auth/register
Register a new user.

**Request Body**
- `username` (string, required): 3-24 characters, lowercase letters, numbers, `.`, `_`, `-`.
- `password` (string, required): At least 8 characters.

**Responses**
- `201`: 
  ```json
  {
    "user": {
      "id": "string",
      "username": "string",
      "role": "string",
      "createdAt": "string (ISO 8601)"
    },
    "token": "string (JWT)"
  }
  ```
- `400`: Invalid username or password format.
- `409`: Username already taken.
- `500`: Registration failed.

#### POST /api/auth/login
Log in an existing user.

**Request Body**
- `username` (string, required)
- `password` (string, required)

**Responses**
- `200`: 
  ```json
  {
    "user": {
      "id": "string",
      "username": "string",
      "role": "string",
      "createdAt": "string (ISO 8601)"
    },
    "token": "string (JWT)"
  }
  ```
- `401`: Invalid credentials.
- `500`: Login failed.

#### GET /api/auth/me
Get the currently authenticated user's public data.

**Authentication**: Required (`requireAuth`)

**Responses**
- `200`: 
  ```json
  {
    "user": {
      "id": "string",
      "username": "string",
      "role": "string",
      "createdAt": "string (ISO 8601)"
    }
  }
  ```
- `401`: Not authenticated.
- `500`: Internal error.

#### POST /api/auth/logout
Log out (client-side token removal).

**Authentication**: Optional (but typically used with auth)

**Responses**
- `200`: 
  ```json
  {
    "success": true
  }
  ```

#### POST /api/auth/password/change
Change the password for the authenticated user.

**Authentication**: Required (`requireAuth`)

**Request Body**
- `currentPassword` (string, required)
- `newPassword` (string, required): At least 8 characters.

**Responses**
- `200`: 
  ```json
  {
    "success": true,
    "message": "Password updated successfully."
  }
  ```
- `400`: Missing current password or new password too short.
- `401`: Current password incorrect.
- `500`: Password update failed.

#### POST /api/auth/reset/request
Request a password reset token (returns token in response for this prototype).

**Authentication**: None

**Request Body**
- `username` (string, required): Must be a valid username format.

**Responses**
- `200`: 
  ```json
  {
    "success": true,
    "message": "If this account exists, a reset token has been generated.",
    "resetToken": "string (hex token)"
  }
  ```
- `400`: Invalid username format.
- `500`: Internal error.

#### POST /api/auth/reset/confirm
Confirm a password reset with token and new password.

**Authentication**: None

**Request Body**
- `username` (string, required): Valid username format.
- `token` (string, required): Reset token.
- `newPassword` (string, required): At least 8 characters.

**Responses**
- `200`: 
  ```json
  {
    "success": true,
    "message": "Password updated successfully."
  }
  ```
- `400`: Invalid username, missing token, token mismatch, token expired, or new password too short.
- `500`: Password reset failed.

### Admin Endpoints

#### GET /api/admin/users
Get a list of all users with their upload counts.

**Authentication**: Admin only (`requireAdmin`)

**Responses**
- `200`: Array of user objects, each with:
  ```json
  {
    "id": "string",
    "username": "string",
    "role": "string",
    "createdAt": "string (ISO 8601)",
    "uploadsCount": "number"
  }
  ```
- `401`: Not authenticated.
- `403`: Not an admin.
- `500`: Internal error.

#### PATCH /api/admin/users/:id/password
Change a user's password (admin only).

**Authentication**: Admin only (`requireAdmin`)

**URL Parameters**
- `id` (string, required): The user's ID.

**Request Body**
- `newPassword` (string, required): At least 8 characters.

**Responses**
- `200`: 
  ```json
  {
    "success": true,
    "user": {
      "id": "string",
      "username": "string",
      "role": "string",
      "createdAt": "string (ISO 8601)"
    }
  }
  ```
- `400`: New password too short.
- `404`: User not found.
- `403`: Not an admin.
- `500`: Password update failed.

#### DELETE /api/admin/users/:id
Delete a user and all their uploads.

**Authentication**: Admin only (`requireAdmin`)

**URL Parameters**
- `id` (string, required): The user's ID (cannot be the authenticated user's own ID).

**Responses**
- `200`: 
  ```json
  {
    "success": true,
    "removedUserId": "string",
    "removedUploads": "number"
  }
  ```
- `400`: Attempting to delete own account.
- `404`: User not found.
- `403`: Not an admin.
- `500`: Internal error.

### Upload Endpoints

#### POST /api/upload
Upload a GIF file and create an upload record.

**Authentication**: Required (`requireAuth`)

**Headers**
- `Content-Type`: multipart/form-data

**Form Data**
- `gif` (file, required): GIF image, max 25 MB.
- `overlayText` (string, optional): Text to overlay on the GIF, sanitized and limited to 60 characters.
- `groupId` (string, optional): Group identifier, sanitized and limited to 40 characters (only alphanumeric, underscore, hyphen allowed).
- `qrDark` (string, optional): Custom dark color for QR code (hex format, e.g., `#221D23`).
- `qrLight` (string, optional): Custom light color for QR code (hex format, e.g., `#D0E37F`).
- `dark` (string, optional): Alias for `qrDark`.
- `light` (string, optional): Alias for `qrLight`.

**Responses**
- `200`: 
  ```json
  {
    "id": "string (upload ID, e.g., 'holo-abc123')",
    "viewerPath": "string (path to viewer, e.g., '/scan?target=v:holo-abc123')",
    "viewerUrl": "string (full URL to viewer)",
    "expiresAt": null,
    "customization": {
      "colors": {
        "dark": "string (hex)",
        "light": "string (hex)"
      }
    }
  }
  ```
- `400`: No GIF file provided, or file validation failed (not GIF, too large).
- `401`: Not authenticated.
- `500`: Upload failed (e.g., storage error).
- `413`: File too large (exceeds 25 MB).

#### GET /api/item/:id
Get metadata for a specific upload and increment its scan count.

**Authentication**: Optional (`optionalAuth`)

**URL Parameters**
- `id` (string, required): The upload ID.

**Responses**
- `200`: 
  ```json
  {
    "id": "string",
    "groupId": "string",
    "overlayText": "string",
    "gifUrl": "string (URL to the GIF file)",
    "createdAt": "string (ISO 8601)",
    "expiresAt": "string | null",
    "scanCount": "number",
    "customization": {
      "colors": {
        "dark": "string (hex)",
        "light": "string (hex)"
      }
    },
    "isOwned": "boolean (true if the authenticated user owns this upload)",
    "canManage": "boolean (true if the authenticated user is the owner or an admin)"
  }
  ```
- `404`: Upload not found.
- `500`: Internal error.

#### GET /api/group/:groupId
Get all uploads in a group and increment each's scan count.

**Authentication**: Optional (`optionalAuth`)

**URL Parameters**
- `groupId` (string, required): The group ID.

**Responses**
- `200`: 
  ```json
  {
    "groupId": "string",
    "createdAt": "string (ISO 8601, creation time of the first upload in the group)",
    "items": [
      {
        // same structure as individual item from /api/item/:id
        "id": "...",
        "groupId": "...",
        "overlayText": "...",
        "gifUrl": "...",
        "createdAt": "...",
        "expiresAt": "...",
        "scanCount": ...,
        "customization": { ... },
        "isOwned": ...,
        "canManage": ...
      }
    ]
  }
  ```
- `400`: Invalid group ID (empty after sanitization).
- `404`: Group not found (no uploads with this groupId).
- `500`: Internal error.

#### GET /api/items
Get a list of uploads for the authenticated user, or all uploads if admin.

**Authentication**: Required (`requireAuth`)

**Query Parameters**
- None.

**Responses**
- `200`: Array of upload objects (same structure as in `/api/item/:id` response, but without `isOwned` and `canManage`? Actually the `toItemResponse` function includes them based on `req.user`):
  ```json
  [
    {
      "id": "...",
      "groupId": "...",
      "overlayText": "...",
      "gifUrl": "...",
      "createdAt": "...",
      "expiresAt": "...",
      "scanCount": ...,
      "customization": { ... },
      "isOwned": "...",
      "canManage": "..."
    }
  ]
  ```
  - For a regular user: returns only uploads where `userId` matches the authenticated user's ID.
  - For an admin: returns all uploads.
- `401`: Not authenticated.
- `500`: Internal error.

#### PATCH /api/items/:id
Update an upload's overlay text or QR customization.

**Authentication**: Required (`requireAuth`)

**URL Parameters**
- `id` (string, required): The upload ID.

**Request Body** (JSON)
- `overlayText` (string, optional): New overlay text (sanitized, max 60 chars).
- `qrDark` (string, optional): New dark color for QR code.
- `qrLight` (string, optional): New light color for QR code.
- `dark` (string, optional): Alias for `qrDark`.
- `light` (string, optional): Alias for `qrLight`.

**Responses**
- `200`: 
  ```json
  {
    // same structure as /api/item/:id response
    "id": "...",
    "groupId": "...",
    "overlayText": "...",
    "gifUrl": "...",
    "createdAt": "...",
    "expiresAt": "...",
    "scanCount": ...,
    "customization": { ... },
    "isOwned": "...",
    "canManage": "..."
  }
  ```
- `400`: Invalid input (e.g., overlay text too long after sanitization? Actually sanitization just truncates, so unlikely).
- `403`: Not the owner and not an admin.
- `404`: Upload not found.
- `500`: Internal error.

#### DELETE /api/items/:id
Delete an upload and its associated GIF file.

**Authentication**: Required (`requireAuth`)

**URL Parameters**
- `id` (string, required): The upload ID.

**Responses**
- `200`: 
  ```json
  {
    "success": true
  }
  ```
- `403`: Not the owner and not an admin.
- `404`: Upload not found.
- `500`: Internal error (e.g., database error; file deletion errors are ignored).

### QR Code Endpoints

#### GET /api/qr/:id
Generate a PNG QR code for an upload's viewer URL.

**Authentication**: None (public)

**URL Parameters**
- `id` (string, required): The upload ID.

**Query Parameters**
- `base` (string, optional): Base URL to use for the viewer URL (overrides the resolved public base URL). If provided, it is normalized (trailing slash removed).

**Responses**
- `200`: 
  - `Content-Type`: image/png
  - Body: PNG image data.
- `404`: Upload not found.
- `500`: Internal error (e.g., QR generation failed).

#### GET /api/group-qr/:groupId
Generate a PNG QR code for a group viewer URL.

**Authentication**: None (public)

**URL Parameters**
- `groupId` (string, required): The group ID.

**Query Parameters**
- `base` (string, optional): Base URL to use for the group viewer URL.

**Responses**
- `200`: 
  - `Content-Type`: image/png
  - Body: PNG image data.
- `400`: Invalid group ID.
- `404`: Group not found.
- `500`: Internal error.

### Viewer Routes (HTML Pages)

These routes serve HTML pages and are not JSON API endpoints, but are included for completeness.

#### GET /v/:id
Serve the viewer page for a single upload.

**Authentication**: None

**URL Parameters**
- `id` (string, required): The upload ID.

**Response**: HTML page (`public/viewer.html`).

#### GET /g/:groupId
Serve the viewer page for a group of uploads.

**Authentication**: None

**URL Parameters**
- `groupId` (string, required): The group ID.

**Response**: HTML page (`public/viewer.html`).

#### GET /scan
Serve the viewer page (used as the target of QR codes).

**Authentication**: None

**Query Parameters**
- `target` (string, required): Either `v:<id>` or `g:<groupId>`.

**Response**: HTML page (`public/viewer.html`).

#### GET /gallery
Serve the gallery page.

**Authentication**: None

**Response**: HTML page (`public/gallery.html`).

#### GET /marker
Serve the marker page (printable AR marker).

**Authentication**: None

**Response**: HTML page (`public/marker.html`).

#### GET /admin
Serve the admin panel page.

**Authentication**: None (but the page itself checks for auth via JS and redirects to login if needed)

**Response**: HTML page (`public/admin.html`).

## Error Responses

All JSON error responses follow this format:
```json
{
  "error": "string (human-readable error message)"
}
```
Some endpoints may include additional fields (e.g., `resetToken` in the reset request endpoint).

## Notes

- The `customization.colors` object always contains `dark` and `light` hex colors (validated to be in the format `#RRGGBB`).
- The `gifUrl` returned in item responses is a relative path in local mode (e.g., `/uploads/filename.gif`) or a public URL in Supabase mode.
- Scan counts are incremented each time an item is fetched via `/api/item/:id` or when a group is fetched via `/api/group/:groupId`.
- Uploads do not automatically expire; the `expiresAt` field is currently always `null`. The code includes the field for future use.
- In local mode, uploaded GIF files are stored in the `uploads/` directory with a filename like `<timestamp>-<random>.gif`.
- In Supabase mode, uploaded GIF files are stored in the configured bucket under a path like `live/YYYY-MM/<uploadId>/<sanitized_filename>.gif`.