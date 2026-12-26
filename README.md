# Expense Tracker

Full-stack INR expense and budget tracking application built with Spring Boot, React (Vite), and MySQL.

## Tech Stack
- **Backend:** Java, Spring Boot, Maven (`expense-tracker/`)
- **Frontend:** React, Vite, CSS (`frontend/`)
- **Database:** MySQL (environment-configured, e.g., Aiven MySQL)

## Project Structure
- `expense-tracker/` — Spring Boot REST API (`Expense`, `ExpenseController`, `ExpenseRepository`, `application.properties`)
- `frontend/` — React + Vite client (`src/`, `public/`)

## Environment Variables (Backend)
Configure these before running the Spring Boot app (never commit real secrets):
- `DB_URL`
- `DB_USERNAME`
- `DB_PASSWORD`

## Running Locally
1. **Backend:** Open `expense-tracker/`, configure env variables, and run via Maven (`./mvnw spring-boot:run` or `mvnw.cmd spring-boot:run`).
2. **Frontend:** Open `frontend/`, run `npm install`, then `npm run dev`.
