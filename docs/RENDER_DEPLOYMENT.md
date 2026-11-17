# 🚀 Render Deployment Guide — Personal Assistant Email Management

This guide provides step-by-step instructions to deploy the **AI-Powered Personal Assistant Email Management** platform to [Render](https://render.com).

---

## 📑 Table of Contents
1. [Architecture Overview](#-architecture-overview)
2. [Prerequisites & Free Cloud Services](#-prerequisites--free-cloud-services)
3. [Method 1: 1-Click Blueprint (Recommended)](#-method-1-1-click-blueprint-render-blueprint)
4. [Method 2: Manual Dashboard Setup (Decoupled Services)](#-method-2-manual-dashboard-setup)
5. [Method 3: Single Unified Web Service](#-method-3-single-unified-web-service)
6. [Method 4: Docker Container Deployment](#-method-4-docker-container-deployment)
7. [Environment Variables Reference](#-environment-variables-reference)
8. [Post-Deployment Verification](#-post-deployment-verification)
9. [Troubleshooting Common Issues](#-troubleshooting-common-issues)

---

## 🏛 Architecture Overview

Render supports two primary production deployment patterns for this repository:

```mermaid
flowchart TD
    subgraph Client ["User Browser"]
        SPA["React 19 SPA (Vite)"]
    end

    subgraph Render ["Render Cloud Platform"]
        subgraph StaticSite ["Frontend Static Site (Global CDN)"]
            Assets["HTML / CSS / JS Chunks"]
            Rewrite["Rewrite: /* -> /index.html"]
        end
        subgraph WebService ["Backend Web Service (Node.js)"]
            Express["Express 4 Server (Port 10000)"]
            HealthCheck["/api/v1/health"]
            AI["Gemini 2.5 Flash Triage Engine"]
        end
    end

    subgraph External ["External Managed Services"]
        Atlas[("MongoDB Atlas (Database)")]
        GeminiCloud["Google Gemini AI API"]
    end

    SPA -->|Load Static Assets| StaticSite
    SPA -->|API Requests Bearer JWT| Express
    Express -->|Read/Write Threads & Users| Atlas
    Express -->|Analyze & Draft Responses| GeminiCloud
    Express -->|Health Check 200 OK| HealthCheck
```

| Component | Render Service Type | Root Directory | Free Tier Compatible? |
| :--- | :--- | :--- | :--- |
| **Backend API** | Web Service (`node`) | `backend` | ✅ Yes (750 free instance hrs/mo) |
| **Frontend Web** | Static Site (`static`) | `frontend` | ✅ Yes (100% Free, Global CDN, SSL) |
| **Database** | External (MongoDB Atlas M0) | N/A | ✅ Yes (Free 512MB Cluster) |

---

## 🔑 Prerequisites & Free Cloud Services

### 1. MongoDB Atlas Free Cluster
Render does not host managed MongoDB natively. You can create a free, permanent MongoDB database on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas):
1. Sign up or log into MongoDB Atlas.
2. Click **Create Deployment** → Select the **M0 Free** cluster.
3. In **Database Access**: Create a database user (e.g. `pa_admin`) with a strong password.
4. In **Network Access**: Add IP Access List entry `0.0.0.0/0` (*Allow Access from Anywhere*) so Render’s dynamic cloud IPs can reach your cluster.
5. In **Clusters** → Click **Connect** → **Drivers** (Node.js).
6. Copy your connection string. It will look like:
   ```text
   mongodb+srv://pa_admin:<password>@cluster0.abcde.mongodb.net/pa_email_dashboard?retryWrites=true&w=majority
   ```
   *(Replace `<password>` with your database user password and specify `/pa_email_dashboard` before the `?`)*.

### 2. Google Gemini API Key (Optional but Recommended)
For AI triage classification, thread summarization, and draft suggestion generation:
1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Click **Create API Key**.
3. Keep this key handy to paste into your Render environment variables. *(The backend automatically falls back to rule-based triage if omitted).*

---

## ⚡ Method 1: 1-Click Blueprint (Render Blueprint)

The repository includes a production-grade `render.yaml` blueprint that provisions both the Backend API and Frontend Static Site automatically.

1. Push this repository to your **GitHub** or **GitLab** account.
2. Open the [Render Dashboard](https://dashboard.render.com).
3. Click **New +** → Select **Blueprint**.
4. Connect your Git repository.
5. Render will detect `render.yaml` and display the blueprint plan:
   - **pa-email-dashboard-api** (Web Service)
   - **pa-email-dashboard-web** (Static Site)
6. Supply the required environment variables prompted by Render:
   - `MONGO_URI`: Your MongoDB Atlas connection string.
   - `GEMINI_API_KEY`: Your Google Gemini API key (optional).
   - `VITE_API_URL`: Set this to `https://<backend-service-name>.onrender.com/api/v1` *(Render will suggest the backend URL)*.
7. Click **Apply**.
8. Render will provision both services in parallel, run builds, and deploy!

---

## 🛠 Method 2: Manual Dashboard Setup

If you prefer to configure the services manually in the Render dashboard:

### Step A: Deploy Backend Web Service
1. In Render Dashboard, click **New +** → **Web Service**.
2. Connect your Git repository.
3. Configure the following fields:
   - **Name**: `pa-email-dashboard-api`
   - **Region**: Any (e.g. `Oregon (US West)` or `Frankfurt (EU Central)`)
   - **Branch**: `main`
   - **Root Directory**: `backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Instance Type**: `Free`
4. Expand **Advanced** and set:
   - **Health Check Path**: `/api/v1/health`
5. Under **Environment Variables**, add:
   | Key | Value | Notes |
   | :--- | :--- | :--- |
   | `NODE_ENV` | `production` | Enables production optimizations |
   | `PORT` | `10000` | Port listened to by Render's proxy |
   | `MONGO_URI` | `mongodb+srv://...` | Your MongoDB Atlas connection string |
   | `JWT_SECRET` | *(Generate a 32+ char random string)* | Used to sign auth JWTs |
   | `JWT_EXPIRES_IN` | `7d` | Token lifetime |
   | `CLIENT_ORIGIN` | `*` | Or specify your frontend URL once deployed |
   | `GEMINI_API_KEY` | *(Your Gemini API key)* | Optional for live AI capabilities |
6. Click **Create Web Service**. Wait for the initial deployment to report `Live`.
7. Note down your backend URL (e.g., `https://pa-email-dashboard-api.onrender.com`).

---

### Step B: Deploy Frontend Static Site
1. In Render Dashboard, click **New +** → **Static Site**.
2. Connect the same Git repository.
3. Configure the following fields:
   - **Name**: `pa-email-dashboard-web`
   - **Branch**: `main`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
4. Under **Redirects/Rewrites**, add an SPA routing rewrite rule:
   - **Type**: `Rewrite`
   - **Source**: `/*`
   - **Destination**: `/index.html`
   *(⚠️ Critical: This ensures that reloading on `/dashboard` or `/client` does not trigger 404 errors)*.
5. Under **Environment Variables**, add:
   | Key | Value |
   | :--- | :--- |
   | `VITE_API_URL` | `https://pa-email-dashboard-api.onrender.com/api/v1` |
   *(Ensure you replace with your actual backend URL from Step A)*.
6. Click **Create Static Site**.

---

## 📦 Method 3: Single Unified Web Service

If you wish to deploy the entire application (frontend + backend) within a **single Web Service** on Render:

1. In Render Dashboard, click **New +** → **Web Service**.
2. Leave **Root Directory** blank (uses repository root).
3. Set:
   - **Runtime**: `Node`
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/v1/health`
4. Environment Variables:
   - `NODE_ENV`: `production`
   - `PORT`: `10000`
   - `MONGO_URI`: `mongodb+srv://...`
   - `JWT_SECRET`: *(32+ character random secret)*
   - `GEMINI_API_KEY`: *(optional)*
   - `CLIENT_ORIGIN`: `*`
   - `VITE_API_URL`: `/api/v1` *(or leave unset; in unified mode Vite automatically defaults to `/api/v1`)*
5. The backend Express server will automatically detect the built assets in `frontend/dist` and serve the React Single Page Application on root `/` while routing `/api/v1/*` to the REST API!

---

## 🐳 Method 4: Docker Container Deployment

The repository includes a multi-stage `Dockerfile`.

1. In Render Dashboard, click **New +** → **Web Service**.
2. Select **Docker** as the environment (Render detects the root `Dockerfile`).
3. Set your environment variables (`MONGO_URI`, `JWT_SECRET`, etc.).
4. Render will build the optimized 3-stage container and deploy it automatically.

---

## 📋 Environment Variables Reference

### Backend Service (`backend`)
| Variable | Required? | Default | Description |
| :--- | :---: | :--- | :--- |
| `PORT` | No | `5000` (Render injects `10000`) | Network port to listen on. |
| `NODE_ENV` | No | `development` | Set to `production` on Render. |
| `MONGO_URI` | **Yes** | — | MongoDB Atlas SRV URI. |
| `JWT_SECRET` | **Yes** | — | Random signing string (min 12 characters). |
| `JWT_EXPIRES_IN` | No | `7d` | Token expiration period. |
| `GEMINI_API_KEY` | No | — | Google Gemini API key for live AI triage. |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | Allowed CORS origins. Accepts comma-separated URLs or `*`. Subdomains ending in `.onrender.com` are permitted automatically. |

### Frontend Static Site (`frontend`)
| Variable | Required? | Default | Description |
| :--- | :---: | :--- | :--- |
| `VITE_API_URL` | **Yes** (Decoupled) | `http://localhost:5000/api/v1` | Full URL to backend API ending in `/api/v1`. In unified single-service mode, automatically defaults to `/api/v1`. |

---

## 🧪 Post-Deployment Verification

1. **Verify Backend Health**:
   Visit: `https://<your-backend>.onrender.com/api/v1/health`  
   Expected JSON response:
   ```json
   {
     "success": true,
     "data": {
       "status": "OK",
       "timestamp": "2026-11-18T00:00:00.000Z",
       "uptime": 42,
       "service": "pa-email-dashboard-api",
       "environment": "production"
     }
   }
   ```

2. **Verify Frontend UI & Routing**:
   - Open your frontend URL: `https://<your-frontend>.onrender.com`
   - You should see the **Onboarding & Login** screen.
   - Register a new account (or log in).
   - Upon registration, sample workspace inbox threads are automatically seeded!
   - Refresh the page while viewing `/dashboard` or `/client` to confirm SPA routing works.

3. **Verify AI Capabilities**:
   - Navigate to an email thread with responsibility `CLIENT_TO_REPLY` or `ASSISTANT_TO_REPLY`.
   - Click **Generate Draft** or **Regenerate Analysis**.
   - If `GEMINI_API_KEY` is provided, live AI responses will populate; otherwise, intelligent fallback responses are generated.

---

## 🔍 Troubleshooting Common Issues

### 1. `MongooseServerSelectionError: connection timed out`
- **Cause**: MongoDB Atlas is blocking incoming connections from Render's cloud servers.
- **Fix**: Go to MongoDB Atlas → **Network Access** → Click **Add IP Address** → Choose **Allow Access from Anywhere (`0.0.0.0/0`)** → Save and wait 1 minute.

### 2. CORS Error (`Access to fetch at ... blocked by CORS policy`)
- **Cause**: Backend does not permit the origin of your frontend static site.
- **Fix**: 
  1. Our updated CORS middleware automatically allows all `*.onrender.com` subdomains!
  2. If using a custom domain (e.g. `https://myassistant.com`), add it to the backend's `CLIENT_ORIGIN` environment variable in the Render Dashboard:
     ```text
     CLIENT_ORIGIN=https://myassistant.com,https://pa-email-dashboard-web.onrender.com
     ```
  3. Redeploy the backend.

### 3. Blank Screen or 404 on Page Refresh in Frontend
- **Cause**: React Router uses client-side routing. When refreshing on `/dashboard`, Render searches for a physical `/dashboard/index.html` file.
- **Fix**: In your Render Static Site settings → **Redirects/Rewrites**:
  - Add Rule: **Source**: `/*`, **Destination**: `/index.html`, **Type**: `Rewrite`.

### 4. Render Free Tier Cold Starts
- **Behavior**: Render's free Web Services sleep after 15 minutes of inactivity. The first request after sleep may take ~30-50 seconds to boot the container.
- **Tip**: This is normal behavior on Render's free tier. Static sites do not sleep (they are served via global CDN). For zero-downtime, upgrade the Web Service to the Starter plan ($7/mo) or use a free uptime monitor (e.g., UptimeRobot) pinging `/api/v1/health` every 10 minutes.
