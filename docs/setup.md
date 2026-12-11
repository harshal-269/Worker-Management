# Local development

Prerequisites: Java 21, Node.js compatible with the frontend package, npm, Git and MySQL. Use IntelliJ for backend and VS Code for frontend.

```cmd
git clone https://github.com/harshal-269/Worker-Management.git
cd Worker-Management
```

## Backend
Create a local database and configure a private local profile or environment variables. Inspect `application.properties` for required settings. Configuration keys include DB_URL, DB_USERNAME, DB_PASSWORD, JWT_SECRET, FRONTEND_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and SPRING_MAIL_* settings. Use your own authorized development credentials; never commit them.

```cmd
cd backend
mvnw.cmd clean package -DskipTests
mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=local
```

## Frontend
In a separate terminal from the repository root:

```cmd
cd frontend
npm ci
npm run dev
```

The Axios client defaults to `http://localhost:8080/api`. If needed, set `VITE_API_BASE_URL` in an ignored local environment file. Use the actual Vite URL printed by the terminal and match backend CORS configuration.

```cmd
npm run lint
npm run build
```

Use fictional test accounts and test payment records only.
