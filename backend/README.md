
# MediConnect backend

Spring Boot REST API for the MediConnect frontend.

## Run locally

Requirements: Java 21+, PostgreSQL, and a database named `mediconnect`.

Configure database credentials in the terminal used to start the backend, then run:

```powershell
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "<your PostgreSQL password>"
.\mvnw.cmd spring-boot:run
```

By default, the API listens on `http://localhost:8080`. The local CORS origin is
`http://localhost:5500`; override it with `CORS_ORIGIN` if your frontend server uses
a different origin. `JWT_SECRET` must be at least 32 characters outside the
local-development default.

Serve `frontend` over HTTP (for example, with VS Code Live Server on port 5500),
then open `login.html` or `register.html`. Do not open the HTML files as `file://`
URLs. The frontend defaults to `http://localhost:8080/api`; set
`window.MEDICONNECT_API_URL` before loading `assets/js/api.js` to use another API
address.

## API currently available

- `POST /api/auth/register` and `POST /api/auth/login` return a JWT.
- `GET /api/doctors`, `GET /api/doctors/me`, `GET /api/doctors/{id}`, and
  `PUT /api/doctors/me`
- `GET /api/posts`, `POST /api/posts`, and `PUT`/`DELETE /api/posts/{id}/like`
- `GET /api/connections`, `GET /api/connections/pending`, and connection
  request/accept/reject endpoints

Use the JWT as `Authorization: Bearer <token>` for protected endpoints.
Password recovery, messaging, notifications, bookmarks, and post comments do
not have backend endpoints yet.
