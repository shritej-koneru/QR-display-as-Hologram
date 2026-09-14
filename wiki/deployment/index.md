# Deployment Guide

This guide explains how to deploy the QR Display GIF application in various environments, including local development and production platforms like Render.

## Table of Contents
- [Local Development](#local-development)
- [Production Deployment on Render](#production-deployment-on-render)
- [Environment Variables](#environment-variables)
- [Persistence Modes](#persistence-modes)
- [Troubleshooting](#troubleshooting)

## Local Development

### Prerequisites
- Node.js (version >=18, as specified in `package.json`)
- npm or yarn
- Git (optional, for cloning the repository)

### Steps
1. **Clone the repository** (if you haven't already):
   ```bash
   git clone <repository-url>
   cd QR-Display-GIF
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   Create a `.env` file in the root directory (the same level as `server.js`). You can copy the example from `.env` or `QR-Display-GIF.env` if provided, or create one from scratch.

   Minimum required for local development (using local persistence):
   ```
   PORT=3000
   JWT_SECRET=your-secret-key-change-in-production
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=abc123456789
   NODE_ENV=development
   PERSISTENCE_MODE=local
   ```

   > **Note**: For local development, you can leave `PUBLIC_BASE_URL` empty or set it to `http://localhost:3000` (though it's not used in development mode validation).

4. **Start the application**:
   ```bash
   npm run dev
   ```
   or
   ```bash
   npm start
   ```
   Both scripts run `node server.js`.

5. **Access the application**:
   Open your browser and go to `http://localhost:3000` (or the port specified in the `PORT` environment variable).

### Local Development Notes
- The application will use local JSON storage (`data/uploads.json`, `data/users.json`) and store uploaded GIFs in the `uploads/` directory.
- Admin credentials are set by `ADMIN_USERNAME` and `ADMIN_PASSWORD` (change these in production!).
- The application will automatically create the necessary data files and directories on first run.
- To reset the local data, delete the `data/` and `uploads/` directories and restart the application.

## Production Deployment on Render

The README provides exact steps for deploying on Render. Here's a summary with additional notes.

### Prerequisites
- A GitHub repository containing the code.
- A Supabase project (if using `PERSISTENCE_MODE=supabase`).

### Steps
1. **Push the repository to GitHub** (if not already there).
2. **In Render**:
   - Click **New** -> **Web Service**.
   - Connect your GitHub repository.
3. **Configure the service**:
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free (or paid as needed)
4. **Add environment variables** (under the "Environment" section):
   - `NODE_ENV=production`
   - `PERSISTENCE_MODE=supabase` (or `local` if you prefer, but note the free tier limitations)
   - `SUPABASE_URL` (from your Supabase project settings)
   - `SUPABASE_SERVICE_ROLE_KEY` (from your Supabase project settings)
   - `SUPABASE_BUCKET=gifs` (or your bucket name)
   - `SUPABASE_USERS_TABLE=users` (default)
   - `SUPABASE_UPLOADS_TABLE=uploads` (default)
   - `PUBLIC_BASE_URL=https://<your-render-service>.onrender.com` (replace with your actual Render service URL)
   - `JWT_SECRET=<strong random secret>` (generate a strong secret, e.g., using `openssl rand -hex 32`)
   - `ADMIN_USERNAME=<non-default username>` (e.g., `adminuser`)
   - `ADMIN_PASSWORD=<strong password>` (at least 12 characters, not the default)
5. **Deploy the service**:
   - Click **Create Web Service**.
   - Render will build and deploy your application.

### Post-Deployment Verification (as per README)
1. Open the homepage and confirm it loads over HTTPS.
2. Log in to admin and confirm authentication works.
3. Upload one GIF and confirm viewer URL opens correctly.
4. Open gallery and verify uploaded item is listed.
5. Restart service in Render and verify same data still exists.
6. Confirm one migrated legacy viewer link still resolves (if you migrated data).

### Rollback Procedure (as per README)
If a new deploy breaks production:
1. In Render, open the service -> Events/Deploys -> select last successful deploy -> Redeploy.
2. If issue is env-related, revert changed env vars and redeploy.
3. Emergency fallback:
   - Set `PERSISTENCE_MODE=local`
   - Redeploy
   - App will run from local JSON/files (not durable on free tier).
4. Keep Supabase data intact; no destructive rollback is required.

## Environment Variables

Here is a complete list of environment variables used by the application:

| Variable | Description | Default | Required? |
|----------|-------------|---------|-----------|
| `PORT` | Port for the server to listen on | `3000` | No |
| `NODE_ENV` | Environment mode (`development` or `production`) | `development` | No (but affects validation) |
| `PERSISTENCE_MODE` | Storage mode: `local` or `supabase` | `local` | No |
| `JWT_SECRET` | Secret for signing JWT tokens | `dev-only-secret-change-in-production` | Yes in production |
| `JWT_EXPIRES_IN` | Expiration time for JWT tokens | `7d` | No |
| `ADMIN_USERNAME` | Username for the admin account | `admin` | Yes (must be non-default in production) |
| `ADMIN_PASSWORD` | Password for the admin account | `abc123456789` | Yes (must be non-default and >=12 chars in production) |
| `PUBLIC_BASE_URL` | Base URL for the application (used in QR codes and emails) | `` (empty) | Yes in production (must start with `https://`) |
| `MAX_FILE_SIZE_BYTES` | Maximum upload size in bytes | `25 * 1024 * 1024` (25 MB) | No |
| `SUPABASE_URL` | Supabase project URL | `` (empty) | Yes when `PERSISTENCE_MODE=supabase` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | `` (empty) | Yes when `PERSISTENCE_MODE=supabase` |
| `SUPABASE_BUCKET` | Supabase storage bucket for GIFs | `gifs` | No |
| `SUPABASE_USERS_TABLE` | Supabase table for users | `users` | No |
| `SUPABASE_UPLOADS_TABLE` | Supabase table for uploads | `uploads` | No |

> **Note**: In production (`NODE_ENV=production`), the application validates that:
> - `PUBLIC_BASE_URL` is set and starts with `https://`
> - `JWT_SECRET` is not the default value
> - `ADMIN_USERNAME` is not `admin` and is valid (3-24 chars, lowercase letters, numbers, `._-`)
> - `ADMIN_PASSWORD` is set, at least 12 characters, and not the default value
> - If `PERSISTENCE_MODE=supabase`, then `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set

## Persistence Modes

### Local Mode (`PERSISTENCE_MODE=local`)
- **Storage**: JSON files in the `data/` directory and files in the `uploads/` directory.
- **Pros**: Simple to set up, no external dependencies, good for development and testing.
- **Cons**: Not durable across server restarts in some environments (e.g., Render free tier sleeps and may wipe the disk), not suitable for multi-instance deployments, limited scalability.
- **Backup**: Copy the `data/` and `uploads/` directories.

### Supabase Mode (`PERSISTENCE_MODE=supabase`)
- **Storage**: 
  - Users and metadata in a Supabase PostgreSQL database.
  - GIF files in a Supabase storage buckets (default bucket: `gifs`).
- **Pros**: Durable, scalable, supports multiple instances, built-in backups, suitable for production.
- **Cons**: Requires a Supabase account and project, slightly more complex setup.
- **Setup**:
  1. Create a Supabase project at [supabase.com](https://supabase.com).
  2. In the Supabase dashboard, go to SQL Editor and run the schema from `supabase/schema.sql`.
  3. Go to Storage and create a bucket named `gifs` (or use the name set in `SUPABASE_BUCKET`).
  4. Set the bucket to public (or adjust the code if you want private buckets and signed URLs).
  5. Obtain the project URL and service role key from the project settings (API -> Project URL and API -> Service Role Key).
  6. Set the environment variables as described above.

## Troubleshooting

### Common Issues

#### 1. Application fails to start with "Invalid startup configuration"
- **Cause**: Missing or invalid environment variables, especially in production mode.
- **Solution**: Check the error message for specifics. Ensure all required variables are set correctly according to the [Environment Variables](#environment-variables) section. Remember that production mode has stricter validation.

#### 2. Uploads fail with "Only GIF uploads are allowed"
- **Cause**: The uploaded file is not a GIF (wrong MIME type or extension).
- **Solution**: Ensure you are uploading a file with a `.gif` extension and that it is a valid GIF image. The application checks both the MIME type (`image/gif`) and the file extension.

#### 3. QR code generation fails or returns a broken image
- **Cause**: The upload ID does not exist, or there is an error generating the QR code.
- **Solution**: Verify that the upload ID in the URL corresponds to an existing upload. Check the server logs for more details.

#### 4. Viewer page shows "Marker not found" or camera issues
- **Cause**: 
  - Camera not permitted (browser blocked access).
  - Marker not visible or not in frame.
  - Using HTTPS is required for camera access on most browsers (except localhost).
- **Solution**: 
  - Ensure you are accessing the site via HTTPS (or localhost).
  - Allow camera access when prompted by the browser.
  - Print or display the marker from `/marker` page and ensure it is clearly visible to the camera.
  - Try the fallback button to see the static hologram.

#### 5. Admin login fails after changing credentials
- **Cause**: The admin account in the database still has the old password hash.
- **Solution**: In this prototype, the admin account password is synced with the environment variable on startup (see `ensureAdminAccount()` in `server.js`). Restart the application after changing `ADMIN_USERNAME` or `ADMIN_PASSWORD` in the environment. If you are using Supabase mode and have existing data, you may need to update the password in the database directly or delete the user and let it be recreated.

#### 6. Deployment to Render fails during build
- **Cause**: Missing dependencies or Node version mismatch.
- **Solution**: 
  - Ensure you have a `package.json` with correct dependencies.
  - Check the build logs in Render for specific errors.
  - Make sure you are using a Node version >=18 (as specified in the `engines` field of `package.json`). You can set the Node version in Render via the environment or by specifying it in `package.json`.

#### 7. Data loss after redeploy on Render free tier
- **Cause**: Render free tier services have an ephemeral filesystem; data written to disk is lost when the service sleeps or is redeployed.
- **Solution**: Use `PERSISTENCE_MODE=supabase` for durable storage. If you must use local mode, be aware that data is not guaranteed to persist.

### Getting Help
- Check the application logs (stdout/stderr) for error messages.
- Review the code in `server.js` and `lib/persistence.js` for the specific operation that is failing.
- If you are using Supabase, check the Supabase dashboard for any errors or connection issues.