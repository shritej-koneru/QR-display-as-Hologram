# Frontend Documentation

## Overview

The frontend of QR Display GIF consists of static HTML, CSS, and JavaScript files served from the `public` directory. The application uses vanilla JavaScript (no frameworks) and relies on AR.js for marker-based augmented reality.

## File Structure

```
public/
├── account-nav.js       # Account navigation UI (login/logout links)
├── admin.html           # Admin panel for user and upload management
├── admin.js             # Logic for admin panel
├── creator.js           # Logic for creator page (upload + QR display)
├── gallery.html         # Gallery page to view user's uploads
├── gallery.js           # Logic for gallery page
├── hologram-3d.js       # Core AR/hologram logic (marker detection, rendering)
├── index.html           # Creator page (redirects to public/index.html via root index.html)
├── marker.html          # Printable marker page for AR
├── styles.css           # Shared stylesheets
├── viewer.html          # Viewer page (AR experience)
└── viewer.js            # Logic for viewer page
```

## HTML Pages

### `index.html` (in `public/`)

The main creator page where users upload a GIF and optional overlay text, then receive a QR code and viewer URL.

#### Key Elements
- Upload form (file input for GIF, text input for overlay)
- QR code display area (shows generated QR code as image)
- Viewer URL display (text that can be copied)
- Links to marker page and gallery
- Account navigation (loaded via `account-nav.js`)

#### Associated JavaScript: `creator.js`

### `viewer.html`

The page that renders the AR experience. It is served for routes `/v/:id`, `/g/:groupId`, and `/scan`.

#### Key Elements
- Video element for camera feed
- Canvas for rendering the hologram effect
- UI overlay with status badges and fallback button
- Fallback panel shown when camera/marker detection is not available

#### Associated JavaScript: `viewer.js` and `hologram-3d.js`

### `gallery.html`

Displays a grid of the user's uploads (or all uploads if admin) with thumbnails and options.

#### Key Elements
- Grid of upload cards (each shows GIF thumbnail, overlay text, QR code, actions)
- Pagination controls (if implemented)
- Upload metadata (date, scan count)
- Actions: view, delete, edit (if owner/admin)

#### Associated JavaScript: `gallery.js`

### `admin.html`

Admin panel for managing users and viewing system statistics.

#### Key Elements
- Table of users with username, role, upload count, creation date
- Actions: reset password, delete user (cannot delete self)
- Links to upload management (if extended)

#### Associated JavaScript: `admin.js`

### `marker.html`

A simple page displaying a large QR code that serves as the AR marker (`HOLO_MARKER_V1`).

#### Key Elements
- Large QR code image (the marker)
- Instructions for using the marker with the viewer

## JavaScript Modules

### `account-nav.js`

Dynamically inserts login/logout links and user info into the page based on authentication state.
- Checks for JWT in localStorage.
- Updates UI to show login/register links or user profile/logout link.

### `creator.js`

Handles the creator page logic:
- Handles GIF file upload via drag-and-drop or file input.
- Validates file type and size.
- Sends upload request to `/api/upload` endpoint.
- Displays returned QR code (as image) and viewer URL.
- Handles errors and UI state (loading, success, error).

### `viewer.js`

Main logic for the viewer page:
- Extracts the `target` parameter from URL (either `v:<id>` or `g:<groupId>`).
- Fetches item(s) data from `/api/item/:id` or `/api/group/:groupId` (which increments scan count).
- Initializes AR.js context for marker detection.
- Sets up video texture and hologram rendering.
- Manages UI states: loading, scanning, detecting, fallback, error.
- Handles manual fallback button click to show static hologram.
- Renders the GIF as a hologram overlay on detected marker.

### `hologram-3d.js`

Core AR and rendering logic (likely uses AR.js and three.js under the hood, though the code may be custom or simplified):
- Sets up the AR.js source (webcam feed).
- Defines the marker pattern (`HOLO_MARKER_V1`).
- Creates a three.js scene, camera, renderer.
- Loads the GIF as a texture (using a GIF loader or video element).
- Applies the texture to a plane that floats above the detected marker.
- Implements smoothing (lerp) for position updates to reduce jitter.
- Provides functions to start/stop AR session, reset, and render fallback.

### `gallery.js`

Handles the gallery page logic:
- Fetches uploads from `/api/items` (requires auth).
- Renders each upload as a card with:
  - GIF thumbnail (from `gifUrl`)
  - Overlay text
  - QR code (small version)
  - Metadata (date, scan count)
  - Action buttons (view, delete, edit if applicable)
- Handles deletion confirmation and API calls.
- May include search/filter/sort controls.

### `admin.js`

Handles the admin panel logic:
- Fetches users from `/api/admin/users`.
- Displays in a table with actions.
- Handles password reset and deletion via API calls.
- Includes confirmation dialogs and error handling.

## CSS: `styles.css`

Contains shared styling for the application:
- Layouts (flexbox/grid for responsive design)
- Color scheme (cyan hologram on dark background per DESIGN.md)
- Typography (Syne for headings, Space Grotesk for body)
- Components: buttons, cards, modals, navbars
- AR-specific styles: video container, hologram canvas, fallback panel
- Responsive breakpoints for mobile/tablet/desktop
- Animations: float animation for hologram card, loading spinners
- Utility classes (hidden, visible, etc.)

## How the Frontend Works

### Authentication
- On login/register, the JWT token is stored in `localStorage`.
- `account-nav.js` reads this token to update UI.
- Protected routes (like gallery, creator upload) check for token and redirect to login if missing.
- API requests include the token in the `Authorization: Bearer <token>` header.

### Data Flow
1. **Creator**: User selects GIF and enters text → `creator.js` validates and sends `POST /api/upload` → receives upload ID and viewer URL → displays QR code (as image) and URL.
2. **Viewer**: User scans QR → browser loads `/v/:id` → `viewer.js` extracts ID → fetches item data from `/api/item/:id` → initializes AR → camera attempts to detect marker → if detected, renders GIF hologram; if not, shows fallback.
3. **Gallery**: Authenticated user visits `/gallery` → `gallery.js` fetches `/api/items` → renders grid of cards.
4. **Admin**: Authenticated admin visits `/admin` → `admin.js` fetches `/api/admin/users` → renders user table.

### AR Experience
- The viewer uses `hologram-3d.js` to set up AR.js with a known marker pattern (`HOLO_MARKER_V1`).
- When the marker is detected, the GIF is rendered as a texture on a plane that matches the marker's position and orientation.
- The hologram has a subtle float animation (using lerp/smoothing) to reduce jitter from noisy marker detection.
- If the marker is not detected after a timeout, or if the user clicks the fallback button, a static hologram is shown centered on the screen.

### Extensibility
- To change the UI: modify the relevant HTML file and its associated JavaScript, and update `styles.css` as needed.
- To change AR behavior: adjust parameters in `hologram-3d.js` (marker pattern, smoothing factor, float amplitude/speed).
- To add new features: create new HTML/JS pairs and link them via routes in `server.js`.

## Mobile Considerations
- The viewer layout stacks UI elements vertically on small screens.
- Camera feed uses `object-fit: cover` to fill the viewport.
- Touch interactions are handled where applicable (e.g., button clicks).
- The fallback panel is especially important on mobile where camera permissions may be denied or AR performance may vary.

## Browser Compatibility
- Requires a browser with `getUserMedia` support for camera access.
- AR.js requires WebGL support for rendering.
- Tested on modern desktop and mobile browsers (Chrome, Firefox, Safari).

## Conclusion

The frontend is designed to be simple, dependency-light, and focused on delivering the core AR experience. By keeping the code in vanilla JavaScript and separating concerns (structure, style, behavior), it remains approachable for modification and extension while maintaining the hologram GIF viewer functionality.