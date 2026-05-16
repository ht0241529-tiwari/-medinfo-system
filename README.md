# Medinfo System

## 🏥 Full-Stack Healthcare Support Platform

A production-ready MERN stack application featuring:
- 🔍 **Medicine Search** — powered by OpenFDA API with local caching
- 📍 **Pharmacy Locator** — Haversine distance + Leaflet maps
- 💊 **Smart Ranking** — by availability, distance, and rating
- 📦 **Stock Management** — for medical stores
- 🔐 **JWT Auth** — customer + medical_store roles
- ❤️ **Saved Medicines** — personal medicine library

---

## 📁 Project Structure

```
medinfo-system/
├── client/          # React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/   # Navbar, Footer, MedicineCard, etc.
│   │   ├── context/      # AuthContext
│   │   ├── pages/        # All page components
│   │   └── services/     # Axios API service
│   └── .env
├── server/          # Node.js + Express + MongoDB
│   ├── config/       # DB connection
│   ├── controllers/  # Route logic
│   ├── middleware/   # JWT auth, role check
│   ├── models/       # Mongoose schemas
│   ├── routes/       # Express routes
│   └── seeds/        # Sample data seeder
└── README.md
```

---

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- npm

### 1. Clone & Navigate
```bash
cd medinfo-system
```

### 2. Set Up Backend
```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MONGO_URI and JWT_SECRET
```

### 3. Set Up Frontend
```bash
cd ../client
npm install
cp .env.example .env
```

### 4. Environment Variables

**Server** (`server/.env`):
```env
MONGO_URI=mongodb://localhost:27017/medinfo
JWT_SECRET=your_super_secret_key_here
PORT=5000
```

**Client** (`client/.env`):
```env
VITE_API_URL=http://localhost:5000/api
```

### 5. Seed Sample Data
```bash
cd server
node seeds/seedData.js
```
Creates 3 users, 10 medicines, 2 pharmacies with stock.

**Demo Credentials:**
- Customer: `rahul@example.com` / `password123`
- Medical Store 1: `medplus@example.com` / `password123`
- Medical Store 2: `apollo@example.com` / `password123`

### 6. Run the Application

**Terminal 1 — Backend:**
```bash
cd server
npm run dev        # with nodemon (auto-reload)
# or
npm start          # production
```

**Terminal 2 — Frontend:**
```bash
cd client
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api

---

## 📡 API Endpoints

### Authentication
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/signup` | No | Register new user |
| POST | `/api/auth/login` | No | Login |
| GET | `/api/auth/me` | Yes | Get current user |

### Medicines
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/medicines/search?name=<query>` | Optional | Search via OpenFDA |
| GET | `/api/medicines/categories` | No | Get category list |
| GET | `/api/medicines?category=<cat>` | No | Filter by category |
| GET | `/api/medicines/:id` | No | Get by ID |

### Pharmacies
| Method | Endpoint | Auth | Role |
|--------|----------|------|------|
| GET | `/api/pharmacies/nearby?lat=&lon=&medicine=` | No | - |
| GET | `/api/pharmacies/my` | Yes | medical_store |
| POST | `/api/pharmacies` | Yes | medical_store |
| PUT | `/api/pharmacies/:id` | Yes | medical_store |

### Stock
| Method | Endpoint | Auth | Role |
|--------|----------|------|------|
| GET | `/api/stock/pharmacy/:pharmacyId` | No | - |
| POST | `/api/stock` | Yes | medical_store |
| PUT | `/api/stock/:id` | Yes | medical_store |
| DELETE | `/api/stock/:id` | Yes | medical_store |

### Saved Medicines (Customer Only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/saved` | Get saved list |
| POST | `/api/saved` | Save medicine |
| DELETE | `/api/saved/:id` | Unsave |

### Search History (Auth Required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/history` | Get last 10 searches |
| DELETE | `/api/history` | Clear history |

---

## 🎨 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS v4 |
| Routing | React Router v6 |
| HTTP Client | Axios |
| Maps | React-Leaflet + Leaflet |
| Notifications | React-Toastify |
| Backend | Node.js + Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcryptjs |
| External API | OpenFDA |

---

## ⚠️ Important Notes

- This platform provides **informational content only**. Always consult a licensed healthcare professional.
- OpenFDA API is rate-limited. Common medicines are cached in MongoDB after first search.
- Map requires geolocation permission for nearby pharmacy search.
