# BorrowBuddy — Smart Campus Rental and Resource Sharing System

A full-stack campus rental and peer-to-peer resource sharing web application built with **React.js (Vite)**, **Node.js**, **Express.js**, and **MongoDB** — designed with **zero online payments** (in-person campus settlement or free sharing).

## Features

- **JWT Authentication & Campus Profiles**: Register, login, and manage student ID, department, phone, and campus pickup location.
- **Marketplace & Smart Filters**: Search by keyword, filter by category, condition, max daily rate, Free Campus Share (`₹0/day`), or availability, and sort by newest, popularity, rating, or price.
- **Listing Management & Image Uploads**: Upload product photos directly via `multer` (stored in `backend/uploads/`), edit listings, or toggle availability.
- **Rental Booking & Approval Lifecycle**: Request dates with automatic overlap protection, then track `pending → approved → active (picked up) → returned` (or `rejected` / `cancelled`).
- **Ratings & Peer Reviews**: Borrowers can rate and review items, updating each listing's average rating and review count automatically.
- **User & Admin Dashboards**: Students manage bookings, incoming lender requests, and listings; campus admins monitor platform analytics, moderate listings, and manage user accounts.

## Project Structure

```text
borrow-buddy/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── tests/api.test.js
│   ├── uploads/
│   ├── app.js
│   ├── seed.js
│   └── server.js
└── frontend/
    ├── src/
    │   ├── api/
    │   ├── components/
    │   ├── context/
    │   ├── pages/
    │   └── utils/
    └── vite.config.js
```

## Quick Start (Local Development)

### 1. Backend Setup

```bash
cd backend
npm install
# Ensure MongoDB is running locally on mongodb://127.0.0.1:27017
npm run seed
npm run dev
```

Backend runs on `http://localhost:5001`.

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`.

## Demo Credentials (Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@campus.edu` | `Admin@123` |
| **Student** | `aarav@campus.edu` | `Student@123` |
| **Student** | `priya@campus.edu` | `Student@123` |
| **Student** | `rohan@campus.edu` | `Student@123` |

## Running Tests

```bash
cd backend
npm test
```

## GitHub Upload & Free Deployment Guide

### Phase 19: Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: BorrowBuddy campus rental platform"
git branch -M main
git remote add origin https://github.com/<your-username>/borrow-buddy.git
git push -u origin main
```

### Phase 20: Free Website Deployment

1. **Database**: Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas) and copy your connection string.
2. **Backend (Render / Railway)**: Deploy the `backend/` folder with environment variables `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL` (your deployed frontend URL).
3. **Frontend (Vercel / Netlify)**: Deploy the `frontend/` folder with build command `npm run build`, output directory `dist`, and environment variables `VITE_API_URL=https://<your-backend-url>/api` and `VITE_ASSET_URL=https://<your-backend-url>`.
