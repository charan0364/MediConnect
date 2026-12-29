
# MediConnect

A professional networking platform for doctors. This is a static HTML/CSS/JavaScript
frontend that talks to the Spring Boot API in `../backend`.

## Project Structure

- frontend: Website interface
- backend: Java Spring Boot API
- docs: Project documentation

## Run locally

1. Start PostgreSQL and the backend using the instructions in
   [`backend/README.md`](../backend/README.md).
2. Serve this folder over HTTP at `http://localhost:5500` (VS Code Live Server
   works) and open `login.html` or `register.html`.
3. If the backend is hosted elsewhere, set `window.MEDICONNECT_API_URL` in a
   script before `assets/js/api.js` loads. The default is
   `http://localhost:8080/api`.

Authentication, doctor search/profile, posts, and connection requests use the
backend API. Password recovery, messaging, notifications, bookmarks, and post
comments are not implemented by the backend yet.
