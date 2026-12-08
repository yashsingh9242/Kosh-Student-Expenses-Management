# Kosh – Student Expense Management (MERN Stack)

Full-stack student personal finance & expense management application built on the **MERN stack** (MongoDB, Express, React + Vite, Node.js).

## Project Structure

- `client/` – Vite + React frontend (`http://localhost:5173`)
- `server/` – Express + Mongoose REST API (`http://localhost:5000`)

## Running Locally

1. **Install dependencies**:
   ```bash
   npm run install:all
   ```

2. **Start both Backend & Frontend together**:
   ```bash
   npm run dev
   ```
   (Or run `cd server && npm run dev` and `cd client && npm run dev` in two separate terminals.)

3. Open `http://localhost:5173` in your browser.

> If no local MongoDB daemon is running on `127.0.0.1:27017`, the server automatically launches a persistent embedded MongoDB instance stored in `server/.data/mongodb`.
