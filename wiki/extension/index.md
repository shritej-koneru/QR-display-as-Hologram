# Extension Guide

This document explains how to extend and modify the QR Display GIF project to add new features, change existing behavior, or adapt it to new requirements.

## Overview

The project is structured to allow extensions in several areas:
- **Backend**: Add new API endpoints, modify business logic, extend persistence.
- **Frontend**: Add new pages, modify UI components, extend AR functionality.
- **Database**: Add new fields or tables, modify the persistence abstraction.
- **Configuration**: Add new environment variables or configuration files.

Before making changes, ensure you understand the existing codebase by reading the relevant documentation in this wiki.

## Backend Extensions

### Adding New API Endpoints

1. **Choose the appropriate location**: Open `server.js` and find the section where routes are defined (look for comments like `// Authentication Routes`, `// Admin Routes`, etc.).
2. **Add your route**: Follow the pattern of existing routes. For example, to add a new GET endpoint:
   ```javascript
   app.get("/api/new-endpoint", requireAuth, asyncHandler(async (req, res) => {
     // Your logic here
     res.json({ message: "Success" });
   }));
   ```
   - Use `requireAuth` for protected endpoints, `optionalAuth` for endpoints that work with or without auth, or no middleware for public endpoints.
   - Use `asyncHandler` to wrap async functions and automatically catch errors.
3. **Implement the logic**: Add your business logic inside the route handler. You can call functions from the persistence provider (`persistenceProvider`) or create helper functions.
4. **Test**: Restart the server and test the endpoint using a tool like `curl` or Postman.

### Modifying Persistence Layer

If you need to add new data fields or change how data is stored:

1. **Local Mode (`lib/persistence.js` in `createLocalProvider`)**:
   - Add the new field to the objects returned by the read functions and accepted by the write functions.
   - Ensure the field is included when reading/writing the JSON arrays.
   - If adding a new table (e.g., for a new entity), create new JSON files in the `data/` directory and add corresponding CRUD functions.

2. **Supabase Mode (`lib/persistence.js` in `createSupabaseProvider`)**:
   - Add the new column to the Supabase table (via SQL migration).
   - Update the mapping functions (`mapUserRowToDomain`, `mapUploadDomainToRow`, etc.) to include the new field.
   - Ensure the field is included in the insert/upsert/select operations.

3. **Update the Abstraction Interface**:
   - If you added a new entity (e.g., `comments`), add the corresponding methods to both providers (e.g., `createComment`, `getCommentById`, etc.).
   - Ensure the interface remains consistent between local and Supabase providers.

### Adding New Business Logic

1. **Where to put it**:
   - For logic related to a specific entity (e.g., processing uploads), consider adding it in `lib/persistence.js` as a method on the provider.
   - For logic that orchestrates multiple operations (e.g., a multi-step process), consider creating a new service file in a `lib/services/` directory.
   - For logic that is specific to a route, you can keep it in the route handler if it's simple, but consider extracting it if it's complex or reused.

2. **Example: Adding a new processing step for uploads**:
   - In `lib/persistence.js`, add a method to the provider objects (both local and Supabase) that processes the GIF (e.g., extracts a frame, creates a thumbnail).
   - Call this method from the `/api/upload` route after storing the file but before creating the upload record.

### Changing Authentication or Authorization

1. **Adding new roles**:
   - Update the `isValidUsername` function or create a new validation function if needed.
   - In the user object, add a `role` field (already exists, but you can add more roles like `moderator`).
   - Update the `requireAuth` and `requireAdmin` middleware to check for the new roles, or create new middleware (e.g., `requireModerator`).

2. **Changing JWT behavior**:
   - To change the token expiration, modify the `JWT_EXPIRES_IN` environment variable or the hardcoded default.
   - To change the signing algorithm, modify the `jwt.sign` and `jwt.verify` calls in `server.js`.

3. **Adding new auth methods** (e.g., OAuth):
   - This would require significant changes. You would need to:
     1. Add new routes for OAuth initiation and callback.
     2. Store OAuth tokens securely (e.g., in the user object or a separate table).
     3. Modify the login/registration flow to include OAuth options.

## Frontend Extensions

### Adding New Pages

1. **Create the HTML file**: Add a new file in the `public/` directory (e.g., `public/newpage.html`).
2. **Create the JavaScript file**: Add a corresponding logic file (e.g., `public/newpage.js`).
3. **Add the route**: In `server.js`, add a new route to serve the HTML file:
   ```javascript
   app.get("/newpage", (_req, res) => {
     res.sendFile(path.join(__dirname, "public", "newpage.html"));
   });
   ```
4. **Link to it**: Add links to the new page in the navigation (e.g., in `account-nav.js` or directly in other HTML files).

### Modifying Existing UI Components

1. **Identify the file**: Determine which HTML, CSS, and JavaScript files control the component you want to change.
   - For example, the creator page is controlled by `public/index.html`, `public/creator.js`, and `public/styles.css`.
2. **Make your changes**:
   - **HTML**: Update the structure in the HTML file.
   - **CSS**: Add or modify rules in `styles.css` (or create a new CSS file and link it in the HTML).
   - **JavaScript**: Update the logic in the corresponding JS file.
3. **Test**: Reload the page in your browser and verify the changes.

### Extending AR/Hologram Functionality

The AR experience is primarily controlled by:
- `public/hologram-3d.js`: Core AR logic (marker detection, rendering).
- `public/viewer.js`: Manages the viewer state and calls into `hologram-3d.js`.
- `public/viewer.html`: The structure of the viewer page.
- `public/styles.css`: Styles for the viewer.

#### Examples of Extensions

1. **Change the marker**:
   - Update the marker pattern in `hologram-3d.js` (look for where the AR.js source is set up).
   - Update `/marker.html` to display the new marker.
   - Ensure the new marker pattern is compatible with AR.js.

2. **Add 3D model support**:
   - In `hologram-3d.js`, instead of loading a GIF as a texture, load a 3D model (using a GLTF loader, for example).
   - You would need to change the upload handling to accept 3D model files and store them appropriately.
   - Modify the viewer to render the 3D model instead of a flat GIF.

3. **Add interactive controls**:
   - In `viewer.js` or `hologram-3d.js`, add event listeners for touch/click events to manipulate the hologram (e.g., scale, rotate).
   - Update the UI to show controls.

4. **Improve the fallback experience**:
   - Modify `viewer.js` to show a different fallback (e.g., a video player) when AR is not available.
   - Update `hologram-3d.js` to support rendering different types of content.

### Changing Styles

1. **Edit `styles.css`**: This file contains all shared styles.
2. **Use the existing classes**: The HTML files use classes defined in `styles.css` (e.g., `.button`, `.card`, `.upload-item`).
3. **Add new classes**: If you add new elements, define new classes in `styles.css`.
4. **Responsive design**: Use media queries in `styles.css` to adjust styles for different screen sizes.

## Database Extensions

### Adding New Fields to Existing Tables

1. **Local Mode**:
   - Simply add the new field to the objects in the JSON arrays.
   - Ensure the field is initialized with a default value when creating new records.
   - Update any read/write functions to handle the new field (though if you just add it to the object, the existing JSON read/write will include it).

2. **Supabase Mode**:
   - Run a SQL `ALTER TABLE` statement to add the column to the table.
   - Update the mapping functions in `lib/persistence.js` to include the new field.
   - Ensure the field is included in the insert/upsert/select operations.

### Adding New Tables

1. **Local Mode**:
   - Create a new JSON file in the `data/` directory (e.g., `data/comments.json`).
   - Add CRUD functions for the new entity in `createLocalProvider` (similar to the existing uploads/users functions).
   - Export the functions if needed by other parts of the code.

2. **Supabase Mode**:
   - Create the table in Supabase via SQL (or the Supabase dashboard).
   - Add the table mapping functions in `createSupabaseProvider`.
   - Add CRUD methods for the new entity.
   - Ensure the new provider methods are accessible via the persistence provider interface.

### Changing the Persistence Abstraction

If you need to significantly change how data is stored (e.g., add a caching layer), you would:
1. Modify the `createPersistenceProvider` function to return a new provider type.
2. Implement the new provider with the same interface as the existing ones.
3. Update the rest of the code to use the new provider (though ideally, the interface remains the same so no other changes are needed).

## Configuration Extensions

### Adding New Environment Variables

1. **Choose a name**: Follow the existing convention (uppercase with underscores).
2. **Add it to `server.js`**: Access it via `process.env.VARIABLE_NAME` and provide a default if appropriate.
3. **Update validation**: If the variable is required in production, add a check in `validateStartupEnv()`.
4. **Document it**: Add the variable to the `Configuration and Environment Variables` documentation in this wiki.
5. **Use it**: Reference the variable in your code where needed.

### Adding New Configuration Files

If you prefer to use configuration files (e.g., for feature flags or non-secret settings):
1. **Choose a format**: JSON, YAML, etc.
2. **Add a loading mechanism**: At the top of `server.js`, load and parse the file (e.g., `const config = require("./config.json");`).
3. **Provide defaults**: Ensure the application can run if the file is missing.
4. **Avoid secrets**: Do not store secrets in configuration files that might be committed to version control.
5. **Update documentation**: Explain how to use the configuration file in the deployment guide.

## Testing Your Extensions

### Backend Testing

1. **Manual Testing**:
   - Restart the server.
   - Use `curl`, Postman, or a browser to test the new endpoints.
   - Verify that the database is updated correctly (check the JSON files or Supabase dashboard).

2. **Automated Testing** (if you decide to add tests):
   - Consider adding a test suite using a framework like Jest or Mocha.
   - Write unit tests for helper functions and integration tests for API endpoints.
   - Place tests in a new `test/` directory.

### Frontend Testing

1. **Manual Testing**:
   - Open the new or modified page in a browser.
   - Check the layout, functionality, and responsiveness.
   - Test on different devices and browsers if possible.

2. **Automated Testing**:
   - Consider using tools like Selenium or Cypress for end-to-end tests.
   - This is more complex to set up but can catch regressions.

## Deployment Considerations

1. **Environment Variables**:
   - Remember to set any new environment variables in your deployment environment (e.g., in Render's environment variables section).
   - If the variable has a default, consider whether the default is appropriate for production.

2. **Database Migrations**:
   - If you changed the database schema (added columns, tables), you need to apply these changes to your production database.
   - For Local Mode: Ensure the new JSON structure is handled gracefully (the code should work with missing fields by providing defaults).
   - For Supabase Mode: Run the necessary SQL `ALTER TABLE` statements on your production database. You can do this via the Supabase dashboard or by using a migration tool.

3. **Asset Updates**:
   - If you added new HTML, CSS, JavaScript, or image files, ensure they are included in your deployment.
   - When deploying to Render (or similar), the entire repository is deployed, so new files will be included automatically.

4. **Cache Busting**:
   - If you change CSS or JavaScript files, users may need to refresh their cache to see the changes.
   - Consider implementing a cache-busting strategy (e.g., adding a version query string to asset URLs) if you make frequent changes.

5. **Rollback Plan**:
   - Before deploying, ensure you have a way to rollback if something goes wrong.
   - For Render: You can redeploy a previous version from the Events/Deploys tab.
   - For database changes: Consider making migrations backward-compatible or have a plan to revert.

## Best Practices

1. **Keep changes small and focused**: Make one change at a time and test thoroughly.
2. **Follow existing patterns**: Look at how similar functionality is implemented and follow the same patterns.
3. **Maintain consistency**: Keep the code style consistent with the rest of the project (use tools like ESLint/Prettier if available).
4. **Document your changes**: Update the relevant documentation in this wiki as you make changes.
5. **Consider backward compatibility**: If possible, make changes that do not break existing clients or data.
6. **Test in a staging environment**: If possible, test your changes in a staging environment that mirrors production before deploying to production.

## Example: Adding a "Description" Field to Uploads

Let's walk through a simple example of adding a new optional text field for upload descriptions.

### Backend Changes

1. **Update the Upload Object**:
   - In `server.js`, when creating an upload entry (in the `/api/upload` route), add a `description` field:
     ```javascript
     const entry = {
       // ... existing fields
       description: sanitizeText(req.body.description || ""), // new field
       // ...
     };
     ```
   - Add a `sanitizeText` call for the description (similar to `overlayText`).

2. **Update Local Persistence**:
   - In `lib/persistence.js` (`createLocalProvider`), the `description` field will be automatically included when reading/writing the JSON arrays because we are adding it to the object.
   - No further changes needed in the provider methods.

3. **Update Supabase Persistence**:
   - Run SQL: `ALTER TABLE uploads ADD COLUMN description TEXT DEFAULT '';`
   - Update `mapUploadRowToDomain` and `mapUploadDomainToRow` to include the description field.
   - Ensure the field is included in the insert/upsert/select operations.

4. **Update the API Response**:
   - In `toItemResponse` (in `server.js`), add the description to the returned object:
     ```javascript
     return {
       // ... existing fields
       description: item.description,
       // ...
     };
     ```

5. **Update Validation**:
   - Add a check for the description length if needed (the `sanitizeText` function already truncates to 60 characters, but you might want a different limit).

### Frontend Changes

1. **Creator Page**:
   - In `public/index.html`, add a textarea input for the description.
   - In `public/creator.js`, include the description in the form data sent to `/api/upload`.

2. **Viewer Page**:
   - In `public/viewer.html`, add a place to display the description (e.g., below the hologram).
   - In `public/viewer.js`, fetch the description from the API response and display it.

3. **Gallery Page**:
   - In `public/gallery.html`, add a description field to the upload card.
   - In `public/gallery.js`, include the description when rendering each card.

4. **Admin Page** (if applicable):
   - In `public/admin.html` and `public/admin.js`, add the description to the user/upload tables if desired.

### Testing

1. **Local Test**:
   - Start the server locally.
   - Upload a GIF with a description via the creator page.
   - Check that the description appears in the viewer, gallery, and API response.

2. **Supabase Test**:
   - Set `PERSISTENCE_MODE=supabase` and set the Supabase environment variables.
   - Repeat the test above, checking that the description is stored in the Supabase database.

### Deployment

1. **Set environment variables** (if any were added; in this example, none were needed beyond the existing ones).
2. **Deploy the code** to your hosting platform (e.g., Render).
3. **Run the database migration** (for Supabase: run the `ALTER TABLE` command).
4. **Verify** that the new feature works in production.

By following this guide, you can systematically extend the QR Display GIF project while maintaining its integrity and functionality.