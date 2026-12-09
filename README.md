# Khademni — Freelance Marketplace (Microservices)

[![CI](https://github.com/horamine/khademni/actions/workflows/ci.yml/badge.svg)](https://github.com/horamine/khademni/actions/workflows/ci.yml)

## Architecture

```
Angular (4200)  →  API Gateway (8080)  →  user-service (8081)
                                       →  project-service (8082)
```

## Default Ports

| Service          | Port |
|------------------|------|
| API Gateway      | 8080 |
| user-service     | 8081 |
| project-service  | 8082 |
| PostgreSQL       | 5432 |
| Angular frontend | 4200 |

## How to Run (Docker Compose)

```bash
docker-compose up --build
```

This starts everything: PostgreSQL, the 3 Spring services and the Angular frontend.
Then open `http://localhost:4200` in your browser.

On Windows you can also just double-click `start.bat` (and `stop.bat` to stop).

To reset the database (deletes all data):

```bash
docker compose down -v
```

Default admin account: `admin@khademni.com` / `Admin@123` (change it with the `DEFAULT_ADMIN_EMAIL` / `DEFAULT_ADMIN_PASSWORD` env vars). Public registration only allows `CLIENT` and `FREELANCER` accounts.

## API documentation (Swagger)

Once the stack is running, each service documents its own endpoints:

| Service         | Swagger UI                                   | OpenAPI JSON                          |
|-----------------|----------------------------------------------|---------------------------------------|
| user-service    | http://localhost:8081/swagger-ui.html        | http://localhost:8081/v3/api-docs     |
| project-service | http://localhost:8082/swagger-ui.html        | http://localhost:8082/v3/api-docs     |

The pages are public. To call a protected endpoint, log in with `POST /api/auth/login`, click **Authorize** and paste the returned `token`.

## Running the tests

No PostgreSQL is needed: the service tests run on an in-memory H2 database (Spring profile `test`).

With Java 17 and Maven installed, from a service folder:

```bash
cd project-service   # or user-service, api-gateway
mvn test
```

Without Java on the machine, run Maven in Docker (PowerShell, from the repository root):

```powershell
docker run --rm -v "${PWD}/project-service:/app" -w /app maven:3.9-eclipse-temurin-17 mvn -B test
```

Frontend (Vitest):

```bash
cd frontend
npm ci
npx ng test --watch=false
```

GitHub Actions (`.github/workflows/ci.yml`) runs the same tests on every push and pull request: `mvn verify` for the 3 services, then `ng test` and the production build for the frontend.

## Error format

Every API error returns the same JSON body, which the frontend displays as-is:

```json
{ "status": 403, "message": "Ce projet ne vous appartient pas.", "timestamp": "..." }
```

To stop:

```bash
docker-compose down
```

---

## AuthResponse DTO

Returned by `POST /api/auth/login` and `POST /api/auth/register`:

```json
{
  "token": "eyJ...",
  "userId": 42,
  "email": "user@example.com",
  "role": "FREELANCER",
  "name": "John Doe"
}
```

---

## Exposed Endpoints (via API Gateway at port 8080)

### 🔐 Authentication

| Method | URL                    | Auth     | Description               |
|--------|------------------------|----------|---------------------------|
| POST   | `/api/auth/register`   | Public   | Register a new user       |
| POST   | `/api/auth/login`      | Public   | Login, returns AuthResponse |
| GET    | `/api/auth/me`         | JWT      | Get current user email    |

### 👤 Users

| Method | URL               | Auth     | Description           |
|--------|-------------------|----------|-----------------------|
| GET    | `/api/users`      | JWT      | List all users        |
| GET    | `/api/users/{id}` | JWT      | Get user by ID        |
| PUT    | `/api/users/{id}` | JWT      | Update user           |
| DELETE | `/api/users/{id}` | JWT      | Delete user           |

### 🧑‍💻 Freelancers

| Method | URL                                    | Auth | Description                  |
|--------|----------------------------------------|------|------------------------------|
| GET    | `/api/freelancers`                     | JWT  | List all freelancers         |
| GET    | `/api/freelancers/{id}`                | JWT  | Get freelancer by ID         |
| PUT    | `/api/freelancers/{id}`                | JWT  | Update freelancer profile    |
| GET    | `/api/freelancers/{id}/profile-complete` | JWT | Check profile completeness |

### 🏢 Clients

| Method | URL                  | Auth | Description          |
|--------|----------------------|------|----------------------|
| GET    | `/api/clients`       | JWT  | List all clients     |
| GET    | `/api/clients/{id}`  | JWT  | Get client by ID     |
| PUT    | `/api/clients/{id}`  | JWT  | Update client        |

### 📁 Projects

| Method | URL                          | Auth          | Description                          |
|--------|------------------------------|---------------|--------------------------------------|
| GET    | `/api/projects`              | Public        | List all projects                    |
| GET    | `/api/projects/open`         | Public        | List open projects                   |
| GET    | `/api/projects/{id}`         | Public        | Get project by ID                    |
| POST   | `/api/projects`              | JWT (CLIENT)  | Create a project                     |
| GET    | `/api/projects/my`           | JWT (CLIENT)  | Get authenticated client's projects  |
| GET    | `/api/projects/client/{clientId}` | JWT           | Get projects by client id            |
| PUT    | `/api/projects/{id}`         | JWT (CLIENT/ADMIN) | Update a project                |
| DELETE | `/api/projects/{id}`         | JWT (CLIENT/ADMIN) | Delete a project                |
| PUT    | `/api/projects/{id}/status`  | JWT (CLIENT/ADMIN) | Update project status (`OPEN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`) |

### 📝 Applications

| Method | URL                                   | Auth | Description                        |
|--------|---------------------------------------|------|------------------------------------|
| POST   | `/api/applications`                   | JWT  | Apply to a project                 |
| GET    | `/api/applications/project/{id}`      | JWT  | Get applications for a project     |
| GET    | `/api/applications/freelancer/{id}`   | JWT  | Get applications by freelancer     |
| PUT    | `/api/applications/{id}/status`       | JWT  | Update application status          |

### 📜 Contracts

| Method | URL                    | Auth | Description          |
|--------|------------------------|------|----------------------|
| POST   | `/api/contracts`       | JWT  | Create a contract    |
| GET    | `/api/contracts/{id}`  | JWT  | Get contract by ID   |

### ⭐ Ratings

| Method | URL                                      | Auth | Description                         |
|--------|------------------------------------------|------|-------------------------------------|
| POST   | `/api/ratings`                           | JWT  | Submit a rating                     |
| GET    | `/api/ratings/freelancer/{id}`           | JWT  | Get ratings for a freelancer        |
| GET    | `/api/ratings/freelancer/{id}/average`   | JWT  | Get average rating for a freelancer |
