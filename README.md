# WealthPilot — Personal Wealth Management Advisor

A full-stack personal finance / wealth management web app built with **Java 17 + Spring Boot 3** on the backend and a hand-built **HTML/CSS/JavaScript** single-page frontend (with Chart.js visualizations) — no external DB server or Node.js required.

---

## Features

- **Secure authentication** — registration & login with BCrypt password hashing and JWT tokens
- **Dashboard** — net worth, total assets/liabilities, monthly savings, income vs. expense chart, expense-by-category doughnut chart, investment performance chart, goal progress bars
- **Accounts** — track bank, investment, credit card, cash and loan accounts
- **Transactions** — record income/expenses, categorize them, optionally link to an account (auto-updates account balance)
- **Investments** — track stocks, mutual funds, ETFs, crypto, bonds, gold, real estate with automatic gain/loss calculation
- **Goals** — set savings goals with target amounts, deadlines, and visual progress tracking
- **Responsive design** — works on desktop, tablet, and mobile
- **Persistent storage** — embedded H2 file database (data survives restarts), zero setup

---

## Tech Stack

| Layer      | Technology                                              |
|------------|-----------------------------------------------------------|
| Backend    | Java 17, Spring Boot 3.3, Spring Security, Spring Data JPA |
| Auth       | JWT (jjwt), BCrypt                                         |
| Database   | H2 (embedded, file-based — no install needed)               |
| Frontend   | Vanilla HTML5, CSS3, JavaScript (ES6), Chart.js (via CDN)   |
| Build tool | Maven                                                       |

---

## Prerequisites

Install these before running the project:

1. **Java Development Kit (JDK) 17 or higher**
   Check with: `java -version`
   Download: https://adoptium.net/ (Eclipse Temurin is a good free option)

2. **Apache Maven 3.8+**
   Check with: `mvn -version`
   Download: https://maven.apache.org/download.cgi

   > Tip: if you use IntelliJ IDEA, VS Code (with the Java Extension Pack), or Eclipse, Maven usually comes bundled — you can open and run the project directly from the IDE instead of the command line.

No Node.js, no database server, and no other dependencies are needed — everything else (Spring Boot, H2, JWT libraries, Chart.js) is fetched automatically or loaded via CDN.

---

## Step-by-Step: How to Run

### 1. Unzip the project
Extract `wealth-manager.zip` to a folder of your choice, then open a terminal in that folder:

```bash
cd wealth-manager
```

### 2. Build the project
This downloads all dependencies and compiles the code:

```bash
mvn clean install
```

You should see `BUILD SUCCESS` at the end.

### 3. Run the application

**Option A — using Maven (recommended for development):**
```bash
mvn spring-boot:run
```

**Option B — using the built JAR file:**
```bash
java -jar target/wealth-manager.jar
```

### 4. Open the app in your browser

Go to:

```
http://localhost:8080
```

You'll land on the sign-in screen. Click **"Create Account"**, fill in your name/email/password, and you'll be taken straight into the dashboard.

### 5. Stop the application
Press `Ctrl + C` in the terminal where it's running.

---

## Where your data is stored

The app uses an embedded H2 database saved to a `data/` folder created next to where you run the app (`./data/wealthdb.mv.db`). Your accounts, transactions, goals, and investments will still be there the next time you start the app. Delete the `data/` folder if you ever want to start completely fresh.

You can also inspect the database directly via the built-in H2 web console:
```
http://localhost:8080/h2-console
```
- JDBC URL: `jdbc:h2:file:./data/wealthdb`
- Username: `sa`
- Password: *(leave blank)*

---

## Changing the port

By default the app runs on port `8080`. To use a different port, edit `src/main/resources/application.properties`:

```properties
server.port=9090
```

or run with an override:
```bash
mvn spring-boot:run -Dspring-boot.run.arguments=--server.port=9090
```

---

## Project Structure

```
wealth-manager/
├── pom.xml                          # Maven build file & dependencies
├── src/main/java/com/wealthmanager/
│   ├── WealthManagerApplication.java
│   ├── config/SecurityConfig.java   # Spring Security + CORS setup
│   ├── security/                    # JWT utilities & filter
│   ├── model/                       # JPA entities (User, Account, Transaction, Goal, Investment)
│   ├── repository/                  # Spring Data JPA repositories
│   ├── service/                     # Business logic
│   ├── controller/                  # REST API endpoints
│   ├── dto/                         # Request/response objects
│   └── exception/                   # Global error handling
├── src/main/resources/
│   ├── application.properties       # DB, JWT, server config
│   └── static/                      # Frontend (served automatically by Spring Boot)
│       ├── index.html
│       ├── css/style.css
│       └── js/app.js
```

---

## REST API Overview

All endpoints (except `/api/auth/**`) require an `Authorization: Bearer <token>` header, obtained from login/register.

| Method | Endpoint                  | Description                  |
|--------|----------------------------|-------------------------------|
| POST   | `/api/auth/register`       | Create a new account          |
| POST   | `/api/auth/login`          | Sign in, returns JWT          |
| GET    | `/api/accounts`            | List your accounts            |
| POST   | `/api/accounts`            | Create an account             |
| PUT    | `/api/accounts/{id}`       | Update an account              |
| DELETE | `/api/accounts/{id}`       | Delete an account              |
| GET    | `/api/transactions`        | List your transactions         |
| POST   | `/api/transactions`        | Add a transaction              |
| DELETE | `/api/transactions/{id}`   | Delete a transaction           |
| GET    | `/api/investments`         | List your investments          |
| POST   | `/api/investments`         | Add an investment              |
| PUT    | `/api/investments/{id}`    | Update an investment           |
| DELETE | `/api/investments/{id}`    | Delete an investment           |
| GET    | `/api/goals`                | List your goals                |
| POST   | `/api/goals`                | Add a goal                     |
| PUT    | `/api/goals/{id}`           | Update a goal                  |
| DELETE | `/api/goals/{id}`           | Delete a goal                  |
| GET    | `/api/dashboard/summary`    | Aggregated dashboard data       |

---

## Troubleshooting

- **`mvn: command not found`** → Maven isn't installed or isn't on your PATH. Reinstall and make sure the `bin` folder is added to PATH.
- **Port 8080 already in use** → Either stop the other process using it, or change `server.port` as shown above.
- **Build fails on Java version** → Run `java -version` and confirm it's 17 or higher; set `JAVA_HOME` to a JDK 17+ installation if you have multiple JDKs.
- **Blank page / styling missing** → Do a hard refresh (Ctrl+Shift+R) — the browser may be caching an older version.
- **Forgot your password** → There's no password-reset flow in this version; simplest fix is to register a new account, or open the H2 console and manually inspect/update the `app_user` table.

---

## Possible Next Steps (ideas for extending the project)

- Password reset via email
- Recurring transactions / budgets per category
- CSV import/export of transactions
- Multi-currency support
- Real-time stock price lookups via a market data API
- Charts for net worth trend over time (would require periodic snapshots)

Enjoy managing your wealth! 💰
