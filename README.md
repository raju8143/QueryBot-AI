# QueryBot AI – Natural Language to SQL

QueryBot AI is a full-stack AI-powered web application that converts natural-language questions into SQL queries and executes them against connected databases.

Users can ask questions in simple English, explore database schemas, generate SQL, view query results, understand SQL explanations, and download results.

## Features

- **JWT Authentication:** User registration, login, profile management and protected routes.
- **Database Management:** Add, edit, test and delete database connections.
- **Schema Explorer:** Explore database tables, columns, primary keys and relationships.
- **AI Query Assistant:** Convert natural-language questions into SQL using Google Gemini.
- **SQL Validation:** Validate SQL queries and restrict unsafe operations.
- **SQL Execution:** Execute validated queries against connected MySQL databases.
- **SQL Explanation:** Understand generated SQL in simple language.
- **Query History:** View previous queries and reuse them.
- **Data Visualization:** Display query results through charts.
- **Data Export:** Download results in CSV and JSON formats.
- **Dashboard:** View database connections, query statistics and recent activity.
- **Security:** JWT authentication, encrypted database connection passwords, query limits and execution timeouts.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML, CSS |
| UI | Lucide React, Recharts |
| Backend | Python, Django |
| API | Django REST Framework |
| Authentication | JWT, SimpleJWT |
| Database | MySQL |
| AI Integration | Google Gemini API |
| SQL Validation | SQLGlot |
| Encryption | Python Cryptography (Fernet) |
| API Testing | Postman |

## Project Architecture

```text
QueryBot-AI/
│
├── backend/
│   ├── accounts/
│   ├── ai_engine/
│   ├── connections/
│   ├── queries/
│   ├── config/
│   ├── private/
│   ├── requirements.txt
│   └── manage.py
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   └── services/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Application Workflow

1. User registers and logs in.
2. User adds a MySQL database connection.
3. Backend verifies the database connection.
4. Schema Explorer retrieves database structure.
5. User enters a question in natural language.
6. Gemini generates an SQL query using the available schema.
7. Backend validates the SQL query.
8. The validated query executes against the selected database.
9. Results are displayed in the React interface.
10. Users can explain, visualize, export and reuse queries.

## Local Setup

### Prerequisites

- Python
- Node.js and npm
- MySQL Server
- Google Gemini API key

### Backend Setup

```bash
cd backend

pip install -r requirements.txt
```

Create the application database in MySQL:

```sql
CREATE DATABASE querybot_ai;
```

Configure your private database settings in:

`backend/config/local_settings.py`

Configure your Gemini API key as a Windows environment variable:

```powershell
$env:GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

Run migrations:

```bash
python manage.py migrate
```

Start Django:

```bash
python manage.py runserver
```

Backend runs at:

`http://127.0.0.1:8000/`

### Frontend Setup

Open another terminal:

```bash
cd frontend

npm install

npm run dev
```

Frontend runs at:

`http://localhost:5173/`

## Security

- Database connection passwords are encrypted using Fernet.
- Encryption keys and private settings are excluded from Git.
- JWT authentication protects private API endpoints.
- SQL validation restricts destructive database operations.
- Query execution includes row limits and timeouts.
- Read-only database credentials are recommended for connected databases.

**Important:** This project includes security controls suitable for its current development stage. Additional security review, testing and configuration are required before production deployment.

## Future Improvements

- Support for PostgreSQL and SQLite.
- Advanced AI-generated charts.
- More advanced SQL analytics.
- Improved database query optimization.
- Cloud deployment and production monitoring.

## Project Status

Core full-stack functionality implemented and tested.

