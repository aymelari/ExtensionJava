# MyExtension — Fashion Wishlist & Outfit Pack Backend

A Spring Boot REST API that powers a browser extension for fashion shoppers. Users can save products from supported e-commerce stores to a personal wishlist, organize saved items into named outfit packs, and manage their account — all secured with JWT authentication.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Domain Model](#domain-model)
- [API Reference](#api-reference)
- [Security](#security)
- [Supported Stores (CORS)](#supported-stores-cors)
- [Configuration](#configuration)
- [Running Locally](#running-locally)
- [Docker](#docker)
- [CI/CD Pipeline](#cicd-pipeline)
- [Known Issues & Notes](#known-issues--notes)

---

## Overview

**MyExtension** is the backend service for a Chrome browser extension that lets users:

1. **Save products** from fashion retailer websites directly to a personal wishlist.
2. **Organize products** into "Outfit Packs" — named collections with a calculated total price.
3. **Manage their account** (register, login, view profile).

The API is designed to be called by both the Chrome extension (cross-origin requests) and standard HTTP clients.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Language | Java 17 |
| Framework | Spring Boot 3.1.3 |
| Build Tool | Gradle 8.7 |
| Database | PostgreSQL 15 (production), H2 (available for testing) |
| ORM | Spring Data JPA / Hibernate |
| Security | Spring Security + JWT (jjwt 0.11.5) |
| Mapping | ModelMapper 3.2.0 |
| HTTP Client | Spring Cloud OpenFeign |
| API Docs | SpringDoc OpenAPI (Swagger UI) |
| Containerization | Docker (multi-stage build) |
| CI/CD | GitHub Actions |

---

## Project Structure

```
src/main/java/org/example/myextension/
├── MyExtensionApplication.java       # Entry point
├── Security/                         # JWT auth, filters, user details
│   ├── AuthController.java           # /api/v1/auth endpoints
│   ├── AuthService.java
│   ├── JwtService.java
│   ├── JwtAuthenticationFilter.java
│   ├── SecurityConfig.java
│   ├── ApplicationConfig.java
│   └── CustomUserDetailsService.java
├── config/
│   ├── CorsConfig.java               # CORS configuration
│   └── ModelMapperConfig.java
├── controller/
│   ├── WishListController.java       # /api/wishList
│   ├── OutfitPackController.java     # /api/outfit
│   ├── ProductController.java        # /products
│   └── UserController.java           # /api/users
├── service/
│   ├── WishListService.java
│   ├── OutfitPackService.java
│   ├── ProductService.java
│   └── UserService.java
├── entity/
│   ├── UserEntity.java
│   ├── WishListEntity.java
│   ├── ProductEntity.java
│   └── OutfitPackEntity.java
├── dto/                              # Request/response transfer objects
├── repository/                       # Spring Data JPA repositories
├── enums/
│   ├── Role.java                     # USER role
│   └── SizeType.java
└── exceptions/
    ├── GlobalExceptionHandler.java
    ├── UserNotFoundException.java
    ├── ProductNotFoundException.java
    └── UserException.java
```

---

## Domain Model

```
UserEntity
 ├── 1:1 → WishListEntity
 │           └── 1:N → ProductEntity
 └── 1:N → OutfitPackEntity
               └── N:M → ProductEntity  (join table: outfit_products)
```

- A **User** is created with a **Wishlist** automatically on registration.
- **Products** are saved to a user's wishlist (scraped from the store page by the extension).
- **OutfitPacks** are named groupings of wishlist products belonging to a user, with a computed total price.

---

## API Reference

### Authentication — `/api/v1/auth` (public)

| Method | Endpoint | Description | Body |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Register a new user | `{ username, email, password }` |
| POST | `/api/v1/auth/authenticate` | Login and receive JWT | `{ username, password }` |

Both endpoints return:
```json
{
  "token": "<JWT>",
  "userId": 1
}
```

---

### Wishlist — `/api/wishList` (authenticated)

| Method | Endpoint | Description | Body / Params |
|---|---|---|---|
| PUT | `/api/wishList/add` | Add a product to the user's wishlist | `{ userId, productURL, productName, price, storeName, link }` |
| GET | `/api/wishList/get/{userId}` | Get the full wishlist for a user | Path: `userId` |
| GET | `/api/wishList/{productId}` | Get details of a single product | Path: `productId` |
| PUT | `/api/wishList/{productId}` | Update a product in the wishlist | Path: `productId`, Body: product fields |
| DELETE | `/api/wishList/{userId}/{productId}` | Remove a product from the wishlist | Path: `userId`, `productId` |

> **Note:** `PUT /api/wishList/add` is also open to unauthenticated requests (permitted in SecurityConfig) to allow the Chrome extension to add products before login flow completes.

---

### Outfit Packs — `/api/outfit` (authenticated)

| Method | Endpoint | Description | Body / Params |
|---|---|---|---|
| POST | `/api/outfit/create` | Create a new outfit pack | `{ userId, outfitName, productIds: [] }` |
| GET | `/api/outfit/get-all{userId}` | Get all outfit packs for a user | Path: `userId` |
| GET | `/api/outfit/get{outfitId}` | Get a single outfit pack | Path: `outfitId` |
| PUT | `/api/outfit/edit` | Update an outfit pack | `{ outfitId, outfitName, productIds: [] }` |
| DELETE | `/api/outfit/delete` | Delete an outfit pack | `{ outfitId, userId }` |

---

### Users — `/api/users` (authenticated)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users/get/{id}` | Get user details by ID |

---

## Security

- **Stateless JWT authentication** — no server-side sessions.
- All endpoints require a valid Bearer token except:
  - `/api/v1/auth/**` (register, login)
  - `/api/wishList/add` (to support unauthenticated product saves from the extension)
- JWT is generated and validated by `JwtService` using the `jjwt` library.
- Passwords are stored BCrypt-encoded via Spring Security's `PasswordEncoder`.
- Users implement Spring Security's `UserDetails` interface directly on `UserEntity`.

**Request header format:**
```
Authorization: Bearer <your_jwt_token>
```

---

## Supported Stores (CORS)

The backend explicitly allows cross-origin requests from the following origins:

- `http://localhost:8081`
- `chrome-extension://oilfjkdlapocgipffjnkpkpmloefbpkf`
- `https://www.zara.com`
- `https://www.bershka.com`
- `https://www.pullandbear.com`
- `https://shop.mango.com`
- `https://www.trendyol.com`
- `https://www.temu.com`
- `https://www.stradivarius.com`

To support a new store, add its origin to `SecurityConfig.corsConfigurationSource()`.

---

## Configuration

Edit `src/main/resources/application.properties`:

```properties
# Application
spring.application.name=MyExtension
server.port=8081

# Database
spring.datasource.url=jdbc:postgresql://localhost:5432/EXTENSION
spring.datasource.username=postgres
spring.datasource.password=12345
spring.datasource.driver-class-name=org.postgresql.Driver

# JPA / Hibernate
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.PostgreSQLDialect
spring.jpa.properties.hibernate.format_sql=true

# Logging
logging.level.org.hibernate.SQL=DEBUG
logging.level.org.springframework.security.authentication=DEBUG
```

> For production, externalize secrets (DB password, JWT secret) via environment variables or a secrets manager.

---

## Running Locally

### Prerequisites

- Java 17+
- PostgreSQL 15 running locally
- A database named `EXTENSION` with user `postgres` / password `12345` (or update `application.properties`)

### Steps

```bash
# Clone the repository
git clone <repo-url>
cd ExtensionJava-master

# Build
./gradlew clean build

# Run
./gradlew bootRun
```

The server starts on **port 8081**. Swagger UI is available at:
```
http://localhost:8081/swagger-ui/index.html
```

---

## Docker

### Build image

```bash
docker build -t my-spring-app .
```

The Dockerfile uses a **two-stage build**:
1. **Stage 1** — Gradle 8.7 / JDK 17 builds the fat JAR (tests skipped).
2. **Stage 2** — Eclipse Temurin 17 JRE runs the JAR.

### Run container

```bash
docker run -p 8080:8080 \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://<db-host>:5432/EXTENSION \
  -e SPRING_DATASOURCE_USERNAME=postgres \
  -e SPRING_DATASOURCE_PASSWORD=yourpassword \
  my-spring-app
```

---

## CI/CD Pipeline

The GitHub Actions workflow (`.github/workflows/ci-cd.yml`) runs on every push or pull request to `master`:

**`build` job:**
1. Spins up a PostgreSQL 15 service container.
2. Sets up JDK 17 (Temurin).
3. Builds with Gradle and runs tests.
4. Builds the Docker image.
5. Pushes the image to DockerHub as `<DOCKERHUB_USERNAME>/my-spring-app:latest`.

**`deploy` job** (runs after `build`):
1. SSH into the production server.
2. Pulls the latest Docker image.
3. Stops and removes the old container.
4. Runs the new container on port 8080.

### Required GitHub Secrets

| Secret | Description |
|---|---|
| `DOCKERHUB_USERNAME` | DockerHub account username |
| `DOCKERHUB_PASSWORD` | DockerHub access token |
| `SERVER_HOST` | Production server IP / hostname |
| `SERVER_USER` | SSH username |
| `SSH_PRIVATE_KEY` | Private SSH key for server access |

---

## Known Issues & Notes

- **`/api/outfit/get-all{userId}` and `/api/outfit/get{outfitId}`** — The path variable syntax is missing a `/` separator (e.g., should be `/get-all/{userId}`). This is a bug in the current routing.
- **`ProductController`** — Most product management endpoints are commented out; product lifecycle is handled entirely through `WishListController` and `WishListService`.
- **`WishListController.getWishList`** — Uses both `@PathVariable` and `@RequestBody` on the same parameter, which is non-standard. Only the path variable is needed.
- The `SizeType` enum is defined but not currently used in any entity.
- The `StoreEntity`, `StoreRequestDto`, and `StoreResponseDto` classes exist but are not wired into any controller or service yet, suggesting store management is planned but not yet implemented.
