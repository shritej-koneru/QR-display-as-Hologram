# Configuration and Environment Variables

This document explains how to configure the QR Display GIF application through environment variables and other configuration mechanisms.

## Environment Variables

The application uses environment variables for configuration. These can be set in a `.env` file in the project root (which is loaded by `dotenv` implicitly via the Node.js process, though note: the code does not explicitly call `dotenv.config()`; however, the deployment platforms like Render and local tools like `dotenv-cli` can load them). In the provided code, environment variables are accessed directly via `process.env`.

If you are running locally and want to use a `.env` file, you may need to install and use `dotenv` or a similar mechanism. However, the code as written does not include `dotenv`; it assumes the environment is already set. For local development, you can set variables in your shell or use a tool like `dotenv-cli`.

### Required Variables

The following variables are used throughout the application. Defaults are shown where applicable.

| Variable | Description | Default | Notes |
|----------|-------------|---------|-------|
| `PORT` | The port on which the server listens. | `3000` | Can be any valid port number. |
| `NODE_ENV` | The environment mode. Set to `production` to enable production validation; any other value (including unset) is treated as development. | `development` | Affects startup validation. |
| `PERSISTENCE_MODE` | The storage mode to use. Either `local` or `supabase`. | `local` | Determines whether data is stored in JSON/files or Supabase. |
| `JWT_SECRET` | Secret used to sign and verify JSON Web Tokens for authentication. | `dev-only-secret-change-in-production` | **Must be changed to a strong, secret value in production.** |
| `JWT_EXPIRES_IN` | Expiration time for JWT tokens. Can be a string understood by `ms` (e.g., `"7d"`, `"12h"`). | `7d` |  |
| `ADMIN_USERNAME` | Username for the default admin account. | `admin` | **Must be changed to a non-default value in production.** Must be 3-24 characters, lowercase letters, numbers, `.`, `_`, `-`. |
| `ADMIN_PASSWORD` | Password for the default admin account. | `abc123456789` | **Must be changed to a strong, non-default password of at least 12 characters in production.** |
| `PUBLIC_BASE_URL` | The base URL of the deployed application (used in QR codes and password reset links). | `` (empty string) | **Required in production mode.** Must start with `https://`. In development, it can be empty, and the server will use the request's origin. |
| `MAX_FILE_SIZE_BYTES` | Maximum allowed size for uploaded GIF files, in bytes. | `25 * 1024 * 1024` (25 MB) |  |
| `SUPABASE_URL` | The URL of your Supabase project (e.g., `https://xyzcompany.supabase.co`). | `` (empty) | **Required when `PERSISTENCE_MODE=supabase`.** |
| `SUPABASE_SERVICE_ROLE_KEY` | The service role key for your Supabase project (provides bypass of RLS). | `` (empty) | **Required when `PERSISTENCE_MODE=supabase`.** |
| `SUPABASE_BUCKET` | The name of the Supabase storage bucket used to store GIF files. | `gifs` |  |
| `SUPABASE_USERS_TABLE` | The name of the Supabase table storing user data. | `users` |  |
| `SUPABASE_UPLOADS_TABLE` | The name of the Supabase table storing upload metadata. | `uploads` |  |

### Validation in Production Mode

When `NODE_ENV` is set to `production`, the application runs the following checks during startup (see `validateStartupEnv()` in `server.js`):

1. `PERSISTENCE_MODE` must be either `"local"` or `"supabase"`.
2. If `PERSISTENCE_MODE` is `"supabase"`:
   - `SUPABASE_URL` must be set and non-empty.
   - `SUPABASE_SERVICE_ROLE_KEY` must be set and non-empty.
3. `PUBLIC_BASE_URL` must be set and non-empty.
4. `PUBLIC_BASE_URL` must start with `https://` (case-insensitive).
5. `JWT_SECRET` must be set and must not equal the default value (`"dev-only-secret-change-in-production"`).
6. `ADMIN_USERNAME` must be set, must be a valid username (per `isValidUsername`: `/^[a-z0-9_.-]{3,24}$/`), and must not be exactly `"admin"`.
7. `ADMIN_PASSWORD` must be set, must be at least 12 characters long, and must not equal the default value (`"abc123456789"`).

If any of these checks fail, the application will throw an error and exit.

### Example `.env` File

Here is an example `.env` file for local development (using local persistence):

```env
PORT=3000
NODE_ENV=development
PERSISTENCE_MODE=local
JWT_SECRET=my-super-secret-key-change-me
JWT_EXPIRES_IN=7d
ADMIN_USERNAME=adminuser
ADMIN_PASSWORD=averyStrongPassword123!
PUBLIC_BASE_URL=http://localhost:3000
```

And for production with Supabase:

```env
PORT=3000
NODE_ENV=production
PERSISTENCE_MODE=supabase
JWT_SECRET=4f3a2b1c0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1
JWT_EXPIRES_IN=7d
ADMIN_USERNAME=prodadmin
ADMIN_PASSWORD=StrongProdPassword!456
PUBLIC_BASE_URL=https://my-qr-display-gif.onrender.com
SUPABASE_URL=https://mycompany.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_BUCKET=gifs
SUPABASE_USERS_TABLE=users
SUPABASE_UPLOADS_TABLE=uploads
```

> **Warning**: Never commit your `.env` file to version control. Add it to `.gitignore`.

## Other Configuration Mechanisms

### Code-Based Constants

Some values are hardcoded in the source code and would require modifying the source to change:

- **Marker pattern**: The AR marker used is hardcoded as `HOLO_MARKER_V1` in `hologram-3d.js` (or referenced from there). To change the marker, you would need to update the marker pattern and ensure the corresponding marker image is used in `/marker.html`.
- **Default QR colors**: The default dark (`#221D23`) and light (`#D0E37F`) colors for QR codes are defined as constants in `server.js` (`DEFAULT_QR_DARK`, `DEFAULT_QR_LIGHT`) and also in `lib/persistence.js`. To change the defaults, update these constants.
- **Upload expiration**: The code includes an `expiresAt` field in the upload schema, but it is always set to `null`. To enable automatic expiration after a certain period, you would need to:
  1. Set `expiresAt` to a future timestamp when creating an upload (e.g., `nowIso()` plus 30 days).
  2. Implement a background job (e.g., using `node-cron` or a cloud scheduler) to periodically delete uploads where `expiresAt` is in the past.
- **Maximum upload size**: Defined by `MAX_FILE_SIZE_BYTES` in `server.js`. To change the limit, modify this value.
- **Allowed file types**: The multer filter in `server.js` only allows GIFs (by MIME type or extension). To allow other types, update the filter and adjust validation elsewhere (e.g., in `storeUploadedGif` if needed).
- **Session/JWT settings**: The JWT expiration (`JWT_EXPIRES_IN`) and secret (`JWT_SECRET`) are configurable via env, but the algorithm (`HS256`) is hardcoded. To change the algorithm, modify the `jwt.sign` and `jwt.verify` calls.

### Configuration Files

The project does not currently use any configuration files (like `config.json` or `.yaml`). All configuration is expected to come from environment variables. If you wish to introduce a configuration file, you would need to:
1. Add a configuration loading mechanism (e.g., using `dotenv` for `.env`, or `config` package for JSON/YAML).
2. Update the code to read from the configuration object instead of directly from `process.env` where appropriate.
3. Ensure the configuration file is not committed to source control if it contains secrets.

## Changing Behavior via Environment Variables

Many aspects of the application's behavior can be toggled or adjusted via environment variables without changing code:

- **Persistence mode**: Switch between local JSON/files and Supabase by setting `PERSISTENCE_MODE`.
- **Admin credentials**: Set `ADMIN_USERNAME` and `ADMIN_PASSWORD` to control the default admin account.
- **JWT settings**: Change the secret and expiration to control authentication security and session length.
- **Base URL**: Set `PUBLIC_BASE_URL` to ensure QR codes and links point to the correct domain (especially important when behind a proxy or using a custom domain).
- **File size limit**: Adjust `MAX_FILE_SIZE_BYTES` to allow larger or smaller uploads.
- **Supabase configuration**: Point to different Supabase projects, buckets, or tables by changing the respective variables.
- **Port**: Change `PORT` to run the application on a different port (useful for running multiple instances locally).
- **Node environment**: Set `NODE_ENV=production` to enable strict validation; any other value for development.

## Best Practices

1. **Never hardcode secrets**: Always use environment variables for secrets like `JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, and passwords.
2. **Use strong, unique passwords**: For the admin account and any other credentials.
3. **Use HTTPS in production**: Ensure `PUBLIC_BASE_URL` uses `https://` and that your deployment provides TLS (e.g., Render provides automatic HTTPS for `*.onrender.com` domains).
4. **Restart after env changes**: Environment variables are read only at startup (when the server boots). To apply changes, restart the application.
5. **Validate before deploying**: Use a checklist to ensure all required variables are set correctly, especially when moving to production.
6. **Limit environment variable scope**: On hosting platforms, set environment variables at the service level, not globally, to avoid leaking secrets to other services.

## Advanced: Dynamic Configuration

If you need to change configuration at runtime without restarting the server (e.g., to toggle a feature flag), you would need to:
1. Introduce a configuration service that reads from a mutable source (e.g., a database table, a remote config service).
2. Cache the configuration and provide a way to reload it (e.g., on a specific endpoint or periodically).
3. Update the relevant parts of the code to read from this service instead of `process.env`.

This is not implemented in the current codebase but could be added as an extension.

## Conclusion

The QR Display GIF application is designed to be configurable primarily through environment variables, making it suitable for deployment across different environments (local, staging, production) and different persistence backends. By following the guidelines above, you can securely and effectively configure the application for your needs.