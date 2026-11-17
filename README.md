# 📬 AI-Powered Personal Assistant (PA) Email Management Platform

A high-craft, AI-orchestrated email triage and client collaboration workspace built with Node.js, Express, MongoDB, React 19, and Google Gemini AI.

---

## 🚀 Quick Deploy to Render

This codebase is 100% prepared and optimized for seamless deployment on [Render](https://render.com).

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

For full step-by-step instructions (including free MongoDB Atlas and Gemini setup), see the **[Render Deployment Guide](docs/RENDER_DEPLOYMENT.md)**.

### Deployment Options at a Glance
| Option | Method | Details |
| :--- | :--- | :--- |
| **Blueprint (Recommended)** | `render.yaml` | 1-Click IaC deploying Backend Web Service + Frontend Static Site with CDN. |
| **Manual Dashboard** | Render Web UI | Follow [Method 2 in the Deployment Guide](docs/RENDER_DEPLOYMENT.md#-method-2-manual-dashboard-setup). |
| **Unified Single Service** | Node Web Service | Backend automatically serves the pre-built React SPA from `frontend/dist`. |
| **Docker** | Render Web Service | Multi-stage production container built from `Dockerfile`. |

---

## 🛠 Local Development Setup

### 1. Prerequisites
- **Node.js** v18.0.0 or higher
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a remote MongoDB Atlas URI

### 2. Install Dependencies
```bash
# Install root, backend, and frontend packages
npm run install:all
```

### 3. Configure Environment Variables
Copy the example environment files:
```bash
# Backend configuration
cp backend/.env.example backend/.env

# Frontend configuration
cp frontend/.env.example frontend/.env
```

Ensure your `backend/.env` has at least:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/pa_email_dashboard
JWT_SECRET=your_super_secret_jwt_key_at_least_12_chars
CLIENT_ORIGIN=http://localhost:5173
```

### 4. Start the Application
Run backend and frontend concurrently in development mode:

**Terminal 1 (Backend API):**
```bash
npm run dev:backend
# Runs on http://localhost:5000
```

**Terminal 2 (Frontend Client):**
```bash
npm run dev:frontend
# Runs on http://localhost:5173
```

---

## 📦 Production Build

To test a unified production build locally:
```bash
# Builds frontend assets to frontend/dist
npm run build

# Starts production Express server serving both API and frontend
npm start
```

---

## 📂 Repository Structure

```text
├── backend/
│   ├── src/
│   │   ├── config/          # DB, Environment, and Gemini LLM configuration
│   │   ├── controllers/     # Route controllers
│   │   ├── middlewares/     # Auth, validation, and error middlewares
│   │   ├── models/          # Mongoose data models (User, Thread, EmailMessage, etc.)
│   │   ├── routes/          # Express route definitions
│   │   └── services/        # AI triage, seed data, and business logic
│   ├── server.js            # Server entrypoint (binds to 0.0.0.0)
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # Modular UI components
│   │   ├── context/         # Auth and global state
│   │   ├── pages/           # Assistant dashboard, Client portal, Onboarding
│   │   └── services/        # API client with production relative URL fallback
│   ├── index.html
│   ├── vite.config.js       # Vite configuration with Tailwind CSS v4
│   ├── package.json
│   └── .env.example
├── docs/
│   └── RENDER_DEPLOYMENT.md # Complete Render.com deployment manual
├── Dockerfile               # Multi-stage production container
├── .dockerignore
├── render.yaml              # Render Infrastructure-as-Code Blueprint
├── package.json             # Root monorepo scripts & engine requirements
└── .gitignore
```

---

## 📄 License
ISC
