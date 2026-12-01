# QR Display GIF - Documentation Wiki

This wiki contains comprehensive documentation for the QR Display GIF project, covering the codebase, architecture, functionality, and how to modify or extend the system.

## Table of Contents

- [Backend Documentation](./backend/)
- [Frontend Documentation](./frontend/)
- [Database & Persistence](./database/)
- [API Reference](./api/)
- [Deployment Guide](./deployment/)
- [Configuration & Environment Variables](./configuration/)
- [Extending the Project](./extension/)

## Project Overview

QR Display GIF is a prototype web application that allows users to:
1. Upload a GIF file with optional overlay text
2. Generate a QR code linking to a viewer URL
3. Display the GIF as a hologram-style overlay when the QR is scanned via browser camera (with marker-based AR fallback)
4. Manage uploads through a gallery and admin interface

The application supports two persistence modes:
- **Local**: Stores data in JSON files and uploads in the local filesystem
- **Supabase**: Uses Supabase for PostgreSQL database and storage

## Key Features

- GIF upload with validation (25MB limit, GIF-only)
- Customizable QR code colors
- Marker-based AR viewing using AR.js
- Automatic fallback to static hologram when camera/marker detection fails
- User authentication (registration, login, password change, admin password reset)
- Role-based access control (admin/user)
- Upload expiration (30 days)
- Grouping of uploads via groupId
- Admin panel for user and content management
- Migration scripts for moving from local to Supabase persistence

## Getting Started

See the [Deployment Guide](./deployment/) for instructions on running the application locally or deploying to production.

## Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct and the process for submitting pull requests.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.