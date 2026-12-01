# Database & Persistence Documentation

## Overview

QR Display GIF supports two persistence modes:
1. **Local**: Stores data in JSON files on the filesystem.
2. **Supabase**: Uses Supabase for PostgreSQL database and file storage.

The application uses an abstraction layer (`lib/persistence.js`) to switch between these modes seamlessly by changing the `PERSISTENCE_MODE` environment variable.

## Local Persistence (Default)

When `PERSISTENCE_MODE=local`, data is stored as follows:

### File Structure
- `data/uploads.json`: Array of upload objects.
- `data/users.json`: Array of user objects.
- `uploads/`: Directory containing uploaded GIF files.

### Schema

#### Upload Object
```json
{
  "id": "string (unique identifier, e.g., 'holo-abc123')",
  "userId": "string | null (references user.id, nullable for anonymous uploads in legacy data)",
  "groupId": "string (default: empty string, used for grouping uploads)",
  "overlayText": "string (sanitized, max 60 characters)",
  "gifPath": "string (relative path from project root, e.g., 'uploads/abc123.gif')",
  "createdAt": "string (ISO 8601 timestamp)",
  "expiresAt": "string | null (ISO 8601 timestamp, null for no expiration)",
  "scanCount": "number (integer, defaults to 0)",
  "customization": {
    "colors": {
      "dark": "string (hex color, e.g., '#221D23')",
      "light": "string (hex color, e.g., '#D0E37F')"
    }
  }
}
```

#### User Object
```json
{
  "id": "string (unique identifier, e.g., 'user-abc123')",
  "username": "string (lowercase, 3-24 chars, allowed: a-z, 0-9, ., _, -)",
  "passwordHash": "string (bcrypt hash)",
  "role": "string (either 'user' or 'admin', defaults to 'user')",
  "createdAt": "string (ISO 8601 timestamp)",
  "resetToken": "string | null (legacy, no longer issued)",
  "resetExpiresAt": "string | null (legacy, no longer issued)"
}
```

### How It Works
- On startup, the local provider ensures `data/uploads.json` and `data/users.json` exist (creating them with empty arrays if missing).
- All read/write operations are synchronous filesystem operations (using `fs.readFileSync` and `fs.writeFileSync`).
- The `storeUploadedGif` method returns a relative path (e.g., `uploads/filename.gif`) which is used by the route to save the file via Multer.
- The `resolveGifUrl` method converts a relative path to a URL path (e.g., `/uploads/filename.gif`) for serving via the static middleware.

## Supabase Persistence

When `PERSISTENCE_MODE=supabase`, data is stored in a Supabase PostgreSQL database and file storage.

### Setup Steps (as per README)
1. Create a Supabase project.
2. Run the SQL schema in `supabase/schema.sql`.
3. Create a storage bucket named `gifs` (or configure via `SUPABASE_BUCKET`).
4. Set the bucket to public (or adjust the `getPublicUrl` usage if private).
5. Set environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_BUCKET` (defaults to `gifs`)
   - `SUPABASE_USERS_TABLE` (defaults to `users`)
   - `SUPABASE_UPLOADS_TABLE` (defaults to `uploads`)

### Schema

#### `users` Table
| Column | Type | Notes |
|--------|------|-------|
| id | text | Primary key |
| username | text | Unique |
| password_hash | text | bcrypt hash |
| role | text | Default: 'user' |
| created_at | timestamp with time zone | Default: now() |
| reset_token | text | Nullable; legacy, no longer issued |
| reset_expires_at | timestamp with time zone | Nullable; legacy, no longer issued |

#### `uploads` Table
| Column | Type | Notes |
|--------|------|-------|
| id | text | Primary key |
| user_id | text | Nullable, foreign key to users.id |
| group_id | text | Default: empty string |
| overlay_text | text | Default: empty string |
| gif_storage_key | text | Path in Supabase storage bucket |
| created_at | timestamp with time zone | Default: now() |
| expires_at | timestamp with time zone | Nullable |
| scan_count | integer | Default: 0 |
| customization | jsonb | Default: `{ "colors": { "dark": "#221D23", "light": "#D0E37F" } }` |

### How It Works
- The Supabase provider uses the `@supabase/supabase-js` client with the service role key (bypassing RLS for administrative operations).
- All methods map between domain objects and database rows using helper functions (`mapUserRowToDomain`, `mapUploadDomainToRow`, etc.).
- File storage:
  - `storeUploadedGif`: Uploads the file to the Supabase bucket under a path like `live/YYYY-MM/<uploadId>/<sanitized_filename>.gif`.
  - `resolveGifUrl`: Uses `supabase.storage.from(bucket).getPublicUrl(path)` to get a public URL.
  - `deleteStoredGif`: Removes the file from the bucket.
- Query methods use Supabase's query builder (e.g., `.select("*").eq("id", id).maybeSingle()`).
- Mutations use `.insert()`, `.upsert()`, `.delete()` with appropriate options.
- The `incrementScanByUploadId` and `incrementScanByGroupId` methods fetch the record(s), increment the count, and save via `replaceUpload` (which uses upsert).

## Migration from Local to Supabase

The script `scripts/migrate-to-supabase.js` performs a one-time migration:
1. Reads local `data/uploads.json` and `data/users.json`.
2. Reads GIF files from the `uploads/` directory.
3. Inserts users into the `users` table.
4. For each upload:
   - Reads the GIF file from disk.
   - Calls `storeUploadedGif` to upload to Supabase storage.
   - Creates an upload record in the `uploads` table with the returned storage key.
5. Preserves all fields including `userId`, `groupId`, `overlayText`, `customization`, `createdAt`, `expiresAt`, `scanCount`.

Note: The migration script must be run with the Supabase environment variables set.

## Abstraction Layer: `lib/persistence.js`

This file provides a consistent interface regardless of the underlying storage.

### Interface Methods
- `listUsers()`: Returns array of user objects.
- `upsertUsers(users)`: Replaces the entire users list.
- `getUserById(userId)`: Returns a single user or null.
- `getUserByUsername(username)`: Returns a single user or null.
- `createUser(user)`: Creates a new user.
- `replaceUser(user)`: Updates an existing user.
- `deleteUserById(userId)`: Deletes a user, returns the deleted user or null.
- `listUsersWithUploadCounts()`: Returns users with a count of their uploads.
- `listUploads()`: Returns array of upload objects.
- `upsertUploads(uploads)`: Replaces the entire uploads list.
- `getUploadById(uploadId)`: Returns a single upload or null.
- `listUploadsByGroupId(groupId)`: Returns uploads in a group, sorted by creation date ascending.
- `groupExists(groupId)`: Boolean indicating if any uploads have the given groupId.
- `listAllUploads()`: Alias for `listUploads()`.
- `listUploadsByUserId(userId)`: Returns uploads belonging to a user.
- `replaceUpload(upload)`: Updates an existing upload.
- `deleteUploadById(uploadId)`: Deletes an upload, returns the deleted upload or null.
- `deleteUploadsByUserId(userId)`: Deletes all uploads for a user, returns the deleted uploads.
- `incrementScanByUploadId(uploadId)`: Increments scan count for an upload and returns the updated upload.
- `incrementScanByGroupId(groupId)`: Increments scan count for all uploads in a group and returns the updated uploads.
- `storeUploadedGif(file, uploadId)`: Stores the uploaded file and returns the storage key/path.
- `resolveGifUrl(gifPath)`: Returns a URL to access the stored GIF.
- `deleteStoredGif(gifPath)`: Deletes the stored GIF file.

### Consistency
Both the local and Supabase providers implement all of these methods with the same signatures and return types, allowing the rest of the application (`server.js` route handlers) to remain unchanged when switching modes.

## Choosing a Persistence Mode

- **Local**: Simpler to set up, good for development, testing, or small-scale personal use. Data is lost if the `data/` and `uploads/` directories are not backed up.
- **Supabase**: Production-ready, durable, scalable, and offers built-in authentication (though this app uses its own JWT auth), real-time subscriptions, and better performance under load. Requires a Supabase account and project.

Switching between modes is as simple as changing the `PERSISTENCE_MODE` environment variable and ensuring the required configuration is present (for Supabase: URL and service role key).

## Data Longevity and Cleanup
- Uploads do not automatically expire; the `expiresAt` field is currently always null in the code. The documentation mentions expiration after 30 days, but this is not implemented in the provided code. To implement expiration, a background job would be needed to periodically remove uploads where `expiresAt` is in the past.
- The `expiresAt` field is present in the schema for future use.

## Security Considerations
- In Supabase mode, the service role key has bypass all RLS policies. It should be kept secret and never exposed to the client.
- The local mode stores password hashes in JSON files; ensure the `data/` directory is not accessible via the web server (it is not, as only `public/` is served statically).
- Consider encrypting sensitive fields at rest if required by compliance standards.

## Performance
- Local: Reading/writing the entire JSON array on every change can become slow with large datasets (thousands of records). Suitable for small to moderate scale.
- Supabase: Leverages PostgreSQL's performance and indexing. Proper indexing (e.g., on `user_id`, `group_id`, `created_at`) is important for query performance as data grows.

## Backup and Restore
- Local: Backup by copying the `data/` and `uploads/` directories.
- Supabase: Use Supabase's built-in backup tools or export via `pg_dump`. Storage bucket contents can be backed up via the Supabase dashboard or API.

## Conclusion
The persistence abstraction allows QR Display GIF to run in multiple environments with minimal configuration changes. The local mode is ideal for getting started, while Supabase offers robustness for production deployments.