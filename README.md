# BlogSphere

**BlogSphere** is a full-stack AI-powered blogging platform built with **Spring Boot, Angular, PostgreSQL, Redis, and Google Gemini**.

It provides a complete blogging experience with JWT authentication, role-based authorization, rich-text editing, image management, search and filtering, Redis caching, Docker deployment, and an AI Writing Assistant powered by **Spring AI + Gemini**.

---

## 🚀 Features

### 🔐 Authentication & Authorization

- User registration and login
- JWT-based authentication
- BCrypt password hashing
- Role-based access control
- USER and ADMIN roles
- Protected API endpoints
- Resource ownership validation
- Stateless Spring Security configuration

### 📝 Blog Management

- Create, edit, delete and publish posts
- Publish/unpublish posts
- Draft management
- Rich-text blog editor using TipTap
- Blog post categories
- Blog post tags
- Author information
- Created and published timestamps

### 🖼️ Image Management

- Upload blog cover images
- Upload inline images inside blog content
- Supported formats:
    - JPEG
    - PNG
    - WebP
- Maximum file size validation
- Secure file path handling
- Image metadata stored in PostgreSQL
- Image files stored on the filesystem
- Docker volume support for persistent uploads

### 🔎 Search, Filtering & Pagination

- Search posts by title
- Filter by category
- Filter by tag
- Pagination
- Sorting by:
    - Title
    - Created date
    - Published date

### 💬 Comments

- Add comments to published posts
- View comments
- Delete comments according to authorization rules
- JWT-protected comment operations

### ⚡ Redis Caching

Redis is used to improve performance for frequently accessed data.

Currently cached:

- Categories
- Tags

Cache entries use a configurable TTL and are invalidated when relevant data is modified.

### 🤖 AI Writing Assistant

BlogSphere includes an AI Writing Assistant powered by **Spring AI + Google Gemini**.

Available AI operations:

| Operation | Description |
|---|---|
| Improve | Improves clarity, readability and writing quality |
| Grammar | Corrects grammar, spelling and punctuation |
| Concise | Removes unnecessary words and repetition |
| Expand | Expands short content with useful explanations |
| Title | Generates a relevant blog title |
| Summary | Generates a concise article summary |
| Tags | Suggests relevant blog tags |

For selected text, users can improve, correct, shorten or expand the content directly from the TipTap editor.

AI-generated content is previewed before being applied, allowing the user to accept or cancel the change.

The Gemini API key is kept securely on the backend and is never exposed to the Angular application.

### 📚 API Documentation

Swagger/OpenAPI documentation is available for the backend APIs.

The API documentation includes:

- Request/response models
- Authentication requirements
- AI endpoints
- Validation information
- Protected API operations

### 🛡️ Global Error Handling

The backend includes centralized exception handling for:

- Validation errors
- Authentication/authorization failures
- Resource-not-found errors
- Duplicate resources
- Invalid requests
- File upload errors
- AI service failures

Internal implementation details and sensitive information are not exposed through API responses.

### 🐳 Docker

The complete application can be run using Docker Compose.

Docker services include:

- Angular frontend
- Spring Boot backend
- PostgreSQL
- Redis
- Nginx

The Angular application is served through Nginx and API requests are reverse-proxied to the Spring Boot backend.

---

# 🏗️ Architecture

```text
                         ┌─────────────────────┐
                         │      Angular        │
                         │      Frontend       │
                         │                     │
                         │  TipTap Editor      │
                         │  AI Assistant       │
                         │  JWT Interceptor    │
                         └──────────┬──────────┘
                                    │
                                    │ HTTP / REST
                                    ▼
                         ┌─────────────────────┐
                         │       Nginx         │
                         │   Reverse Proxy     │
                         └──────────┬──────────┘
                                    │
                                    ▼
                    ┌────────────────────────────┐
                    │       Spring Boot API      │
                    │                            │
                    │ Controllers                │
                    │ Services                   │
                    │ Spring Security + JWT      │
                    │ Spring Data JPA             │
                    │ Spring AI                  │
                    └──────┬──────────┬──────────┘
                           │          │
                 ┌─────────┘          └─────────────┐
                 ▼                                   ▼
        ┌─────────────────┐                 ┌──────────────┐
        │   PostgreSQL    │                 │    Redis     │
        │                 │                 │              │
        │ Users           │                 │ Categories   │
        │ Posts           │                 │ Tags         │
        │ Comments        │                 │ Cache        │
        │ Categories      │                 └──────────────┘
        │ Tags            │
        │ Image Metadata  │
        └─────────────────┘

                         Spring AI
                            │
                            ▼
                    ┌───────────────┐
                    │ Google Gemini │
                    └───────────────┘
```

---

# 🛠️ Technology Stack

## Backend

- Java 21
- Spring Boot 4.1.2
- Spring Web MVC
- Spring Data JPA
- Spring Security
- JWT
- Spring Validation
- Spring AI
- Google Gemini
- Spring Data Redis
- PostgreSQL
- Maven
- Swagger/OpenAPI
- JUnit
- Mockito

## Frontend

- Angular 19.2
- TypeScript
- RxJS
- TipTap
- Reactive Forms
- SCSS

## DevOps

- Docker
- Docker Compose
- Nginx
- GitHub Actions
- PostgreSQL Docker image
- Redis Docker image

---

# 📂 Project Structure

```text
BlogSphere/
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   └── java/com/application/blog/
│   │   │       ├── ai/
│   │   │       ├── config/
│   │   │       ├── controller/
│   │   │       ├── dto/
│   │   │       ├── entity/
│   │   │       ├── exception/
│   │   │       ├── repository/
│   │   │       ├── security/
│   │   │       └── service/
│   │   └── resources/
│   │       └── application.properties
│   │
│   ├── Dockerfile
│   └── pom.xml
│
├── frontend/
│   ├── src/
│   │   └── app/
│   │       ├── core/
│   │       ├── features/
│   │       └── shared/
│   │
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
│
├── uploads/
│
└── docker-compose.yml
```

---

# 🔑 Environment Variables

The Gemini API key must **not** be committed to GitHub.

Set the following environment variable before starting the backend:

```bash
GEMINI_API_KEY=your_gemini_api_key
```

For PowerShell:

```powershell
$env:GEMINI_API_KEY="your_gemini_api_key"
```

The Spring Boot application reads the key using:

```properties
spring.ai.google.genai.api-key=${GEMINI_API_KEY}
```

---

# ▶️ Running Locally

## Prerequisites

Install:

- Java 21
- Maven
- Node.js
- Angular CLI
- PostgreSQL
- Redis
- Docker Desktop
- Gemini API key

---

## 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd BlogSphere
```

---

## 2. Configure Gemini

Set the environment variable:

### Windows PowerShell

```powershell
$env:GEMINI_API_KEY="your_gemini_api_key"
```

### Linux/macOS

```bash
export GEMINI_API_KEY="your_gemini_api_key"
```

---

# 🐳 Run with Docker Compose

The recommended way to run BlogSphere is using Docker Compose.

From the project root:

```bash
docker compose up --build
```

This starts:

| Service | Port |
|---|---:|
| Angular + Nginx | 4200 |
| Spring Boot | 8080 |
| PostgreSQL | 5432 |
| Redis | 6379 |

Open the application:

```text
http://localhost:4200
```

Backend:

```text
http://localhost:8080
```

Swagger:

```text
http://localhost:8080/swagger-ui/index.html
```

Stop the application:

```bash
docker compose down
```

To stop containers and remove the database volume:

```bash
docker compose down -v
```

> Removing the volume deletes the PostgreSQL data stored by Docker.

---

# 🔌 API Overview

## Authentication

```text
POST /api/auth/register
POST /api/auth/login
```

## Posts

```text
GET    /api/posts
GET    /api/posts/{id}
POST   /api/posts
PUT    /api/posts/{id}
DELETE /api/posts/{id}
PATCH  /api/posts/{id}/publish
PATCH  /api/posts/{id}/unpublish
```

## Categories

```text
GET    /api/categories
POST   /api/categories
PUT    /api/categories/{id}
DELETE /api/categories/{id}
```

## Tags

```text
GET    /api/tags
POST   /api/tags
PUT    /api/tags/{id}
DELETE /api/tags/{id}
```

## Comments

```text
GET    /api/posts/{postId}/comments
POST   /api/posts/{postId}/comments
DELETE /api/comments/{commentId}
```

## AI Writing Assistant

```text
POST /api/ai/generate
```

Example:

```json
{
  "text": "Spring Boot is framework used for developing backend applications.",
  "operation": "IMPROVE"
}
```

Possible operations:

```text
IMPROVE
GRAMMAR
CONCISE
EXPAND
TITLE
SUMMARY
TAGS
```

Example response:

```json
{
  "result": "Spring Boot is a powerful framework for developing backend applications."
}
```

---

# 🔐 Authentication

Protected endpoints require a JWT token.

```text
Authorization: Bearer <JWT_TOKEN>
```

The Angular application automatically attaches the token through its HTTP interceptor.

---

# 🧪 Testing

The backend includes unit tests using JUnit and Mockito.

Run:

```bash
./mvnw test
```

On Windows:

```powershell
.\mvnw.cmd test
```

The AI tests mock the external AI service and do not require a real Gemini API key.

---

# 📊 Key Engineering Highlights

BlogSphere demonstrates more than basic CRUD development.

### Backend

- RESTful API design
- Layered architecture
- DTO-based API responses
- JWT authentication
- Role-based authorization
- Ownership-based authorization
- Global exception handling
- Bean validation
- JPA/Hibernate
- Pagination and sorting
- Dynamic filtering
- File upload handling
- Secure file path validation
- Redis caching
- External AI integration using Spring AI

### Frontend

- Angular feature-based architecture
- Reactive forms
- Route guards
- HTTP interceptors
- RxJS
- TipTap rich-text editing
- Image upload and insertion
- Responsive UI
- AI-assisted content editing

### DevOps

- Dockerized frontend
- Dockerized backend
- Docker Compose
- Nginx reverse proxy
- PostgreSQL container
- Redis container
- GitHub Actions CI/CD

---

# 🤖 AI Architecture

BlogSphere uses **Spring AI** instead of directly coupling the application to the Gemini SDK.

```text
Angular
   │
   │ AI Request
   ▼
Spring Boot
   │
   ▼
AiController
   │
   ▼
AiService
   │
   ▼
AiPromptService
   │
   ▼
Spring AI ChatClient
   │
   ▼
Google Gemini
   │
   ▼
AI Response
   │
   ▼
Angular TipTap Editor
```

This keeps the AI integration separated from the rest of the application and makes it easier to change AI providers in the future.

---

# 🔒 Security Considerations

- JWT authentication
- BCrypt password hashing
- Stateless authentication
- Role-based authorization
- Protected AI endpoints
- API key stored outside source code
- Input validation
- Secure file path normalization
- File type validation
- File size validation
- Centralized exception handling
- No sensitive information exposed through API responses

---

# 🚀 Future Improvements

Potential future enhancements include:

- AI-generated article outlines
- AI-assisted cover image generation
- Streaming AI responses
- AI usage/rate limiting
- Post recommendations
- Semantic search using embeddings
- RAG-based blog search
- Email notifications
- Cloud deployment
- Object storage for uploaded images
- Monitoring and observability

---

# 👩‍💻 Author

**Poojitha Sai Sri Lalitha**

Full-Stack Developer | Java | Spring Boot | Angular | .NET

This project was built to explore modern full-stack development and AI integration using Spring AI and Google Gemini.