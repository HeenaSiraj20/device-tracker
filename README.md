# DeviceTrack – Device Management System

A full-stack Device Management System designed to help administrators register, monitor, manage, and track company devices through a centralized dashboard.

## Project Overview

DeviceTrack is a web-based application that allows administrators to maintain device inventory, monitor security compliance, manage device returns, and view device activity history.

The application uses React for the frontend, Node.js and Express.js for the backend, and PostgreSQL for database management.

## Features

- **Admin Authentication:** Secure administrator login using JWT authentication.
- **Dashboard:** Centralized device inventory and management dashboard.
- **Device Registration:** Register devices with details such as device name, type, serial number, and assigned employee.
- **Device Inventory:** View and manage registered devices.
- **Security Monitoring:** Track disk encryption, screen lock, and antivirus status.
- **Device Return Management:** Record returned devices and return notes.
- **Device History:** View historical device activities and changes.
- **Search and Filtering:** Find devices using available search and filter options.
- **Protected APIs:** Restrict device management endpoints to authenticated administrators.
- **Security Enhancements:** Helmet security headers and login rate limiting.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| API Communication | Axios, REST APIs |
| Authentication | JWT, bcryptjs |
| Security | Helmet, express-rate-limit |
| Development Tools | VS Code, Thunder Client, pgAdmin |

## Project Structure

```text
device-tracker/
│
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── server.js
│   ├── create-admin.js
│   ├── reset-admin.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── Login.jsx
│   │   └── api.js
│   └── package.json
│
├── .env
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd device-tracker
```

### 2. Configure the Database

Create a PostgreSQL database named:

```sql
CREATE DATABASE device_tracker;
```

Create the required tables using the project's database schema.

### 3. Configure Environment Variables

Create a `.env` file in the backend directory with the following configuration:

```env
DB_USER=your_postgres_username
DB_HOST=localhost
DB_NAME=device_tracker
DB_PASSWORD=your_database_password
DB_PORT=5432
JWT_SECRET=your_secure_random_secret
```

Never commit actual credentials or secrets to GitHub.

### 4. Start the Backend

```bash
cd backend
npm install
npm start
```

Backend runs at:

`http://localhost:5000`

### 5. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## Authentication

DeviceTrack uses JSON Web Token (JWT) authentication.

- Administrators log in using registered credentials.
- Passwords are stored as bcrypt hashes.
- JWT tokens are used to authenticate protected API requests.
- Unauthorized users cannot access device management endpoints.
- Login attempts are rate-limited.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Administrator login |
| GET | `/api/auth/me` | Verify authenticated user |
| GET | `/api/devices` | Retrieve all devices |
| POST | `/api/devices` | Register a device |
| PUT | `/api/devices/:id/security` | Update device security |
| GET | `/api/devices/:id/history` | Retrieve device history |
| PUT | `/api/devices/:id/return` | Mark a device as returned |

Device endpoints require administrator authentication.

## Future Enhancements

- Role-based access control for multiple administrator types.
- Export device inventory reports.
- Email notifications for security issues.
- Advanced analytics and reporting.
- Device assignment and employee management.

## Author

Developed as a full-stack web development project.

**Project:** DeviceTrack – Device Management System

**Technologies:** React.js, Node.js, Express.js, PostgreSQL

---

*This project demonstrates full-stack development, REST API integration, database management, authentication, and application security.*