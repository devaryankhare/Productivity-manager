<h1 align="center">
  🚀 LifeOS — AI-Powered Productivity Manager
</h1>

<p align="center">
  <em>Set a goal. Get an AI-generated roadmap. Track your progress.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript" />
  <img src="https://img.shields.io/badge/Express-4-000000?style=for-the-badge&logo=express" />
  <img src="https://img.shields.io/badge/MongoDB-mongoose-47A248?style=for-the-badge&logo=mongodb" />
  <img src="https://img.shields.io/badge/Google%20Gemini-AI-4285F4?style=for-the-badge&logo=google" />
</p>

---

## ✨ Overview

**LifeOS** is a full-stack AI productivity manager that helps users set meaningful goals and instantly generates personalized, milestone-based roadmaps powered by **Google Gemini AI**. Track tasks, monitor deep-work time, maintain streaks, and chat with an AI assistant — all in one premium dashboard.

---

## 🎯 Features

- 🤖 **AI Roadmap Generation** — Describe your goal; Gemini generates a structured roadmap with milestones and tasks
- 📊 **Productivity Dashboard** — At-a-glance stats: tasks completed, productivity score, deep-work time, and streaks
- 🗺️ **Roadmaps & Milestones** — View and manage AI-generated roadmaps with milestone tracking (`pending`, `in_progress`, `completed`)
- 💬 **AI Chat Assistant** — Embedded chat interface for on-demand guidance
- 🔐 **JWT Authentication** — Secure sign-up / login with hashed passwords (bcrypt)
- 📱 **Responsive UI** — Built with Tailwind CSS v4, Framer Motion animations, and Radix UI primitives

---

## 🏗️ Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| [Next.js 16](https://nextjs.org/) (App Router) | React framework & routing |
| [React 19](https://react.dev/) | UI library |
| [TypeScript 5](https://www.typescriptlang.org/) | Type safety |
| [Tailwind CSS v4](https://tailwindcss.com/) | Styling |
| [Framer Motion](https://www.framer.com/motion/) | Animations |
| [Zustand](https://zustand-demo.pmnd.rs/) | Client-side state management |
| [Recharts](https://recharts.org/) | Data visualization |
| [Lucide React](https://lucide.dev/) | Icons |
| [Radix UI](https://www.radix-ui.com/) | Accessible UI primitives |

### Backend
| Technology | Purpose |
|---|---|
| [Express 4](https://expressjs.com/) | REST API server |
| [TypeScript 5](https://www.typescriptlang.org/) | Type safety |
| [MongoDB + Mongoose](https://mongoosejs.com/) | Database & ODM |
| [Google Gemini (`@google/genai`)](https://ai.google.dev/) | AI roadmap generation |
| [JSON Web Tokens](https://jwt.io/) | Authentication |
| [bcryptjs](https://github.com/dcodeIO/bcrypt.js) | Password hashing |
| [Zod](https://zod.dev/) | Request validation |

---

## 📁 Project Structure

```
Productivity-manager/
├── frontend/                  # Next.js App Router frontend
│   └── src/
│       ├── app/
│       │   ├── page.tsx       # Main dashboard page
│       │   ├── auth/          # Login & Register pages
│       │   ├── goals/         # Goal creation page
│       │   └── roadmaps/      # Roadmaps listing & detail
│       ├── components/
│       │   ├── ai-chat/       # AI chat interface
│       │   ├── dashboard/     # Hero section & stats
│       │   ├── goals/         # Goal form components
│       │   ├── roadmaps/      # Roadmap & milestone cards
│       │   ├── layout/        # Sidebar & navigation
│       │   └── ui/            # Shared UI primitives
│       ├── lib/               # API client & utilities
│       └── store/             # Zustand state stores
│
└── backend/                   # Express REST API
    └── src/
        ├── index.ts           # Server entry point
        ├── routes/
        │   ├── auth.ts        # /api/auth — register, login
        │   ├── goals.ts       # /api/goals — AI roadmap generation
        │   └── roadmaps.ts    # /api/roadmaps — CRUD operations
        ├── models/
        │   ├── User.ts        # User schema
        │   └── Roadmap.ts     # Roadmap + Milestone + Task schemas
        ├── middleware/
        │   └── auth.ts        # JWT verification middleware
        └── lib/
            ├── mongodb.ts     # DB connection
            └── gemini.ts      # Gemini AI integration
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18+
- **MongoDB** (local instance or [MongoDB Atlas](https://www.mongodb.com/atlas))
- **Google Gemini API Key** (optional for local plans) — get one at [Google AI Studio](https://aistudio.google.com/)

---

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/Productivity-manager.git
cd Productivity-manager
```

---

### 2. Setup the Backend

```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` directory. Replace the JWT placeholder with a unique random secret. Leave the Gemini key blank for template-based roadmaps. To enable chat and AI planning, set the key and restart the API. You can override the default model with `GEMINI_MODEL`.

Run `npm test` from `backend/` with MongoDB running on localhost port 27017. This creates and removes a temporary database and uses a simulated chat reply.

```env
PORT=4000
MONGODB_URI=mongodb://localhost:27017/lifeos
GEMINI_API_KEY=
JWT_SECRET=your_long_random_secret_here
FRONTEND_URL=http://localhost:3000
```

Start the backend dev server:

```bash
npm run dev
```

The API will be running at **http://localhost:4000**.  
Health check: `GET http://localhost:4000/health`

---

### 3. Setup the Frontend

```bash
cd ../frontend
npm install
```

Create a `.env.local` file in the `frontend/` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

Start the frontend dev server:

```bash
npm run dev
```

The app will be running at **http://localhost:3000**.

---

## 🔌 API Reference

All protected routes require an `Authorization: Bearer <token>` header.

### Auth

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/auth/register` | Create a new user | ❌ |
| `POST` | `/api/auth/login` | Login & receive JWT | ❌ |

### Goals

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/chat` | Send a conversation to Gemini | ? |
| `POST` | `/api/goals/generate` | Generate and save a roadmap | ✅ |

### Using your schedule

Sign in and create a goal, or ask the dashboard assistant for a plan and click **Save as goal & schedule tasks**. Each saved reply creates one goal. Reopening the same reply takes you back to that roadmap. New chat messages are stored per account.

Dates start on your local day. Older roadmaps without scheduled dates are distributed across the original timeframe from their creation date. Change dates or check off tasks in Tasks, Calendar or the roadmap. Analytics counts completed tasks by the local day of completion. Reopening removes that completion from the chart and streak.

| Method | Authenticated endpoint | Action |
| --- | --- | --- |
| GET | /api/chat | Load saved messages |
| POST | /api/goals/chat/:id | Schedule a saved reply using startDate (YYYY-MM-DD) |
| PATCH | /api/roadmaps/:id/tasks/:taskId | Set completed or dueDate (YYYY-MM-DD) |

**Request body for `/api/goals/generate`:**
```json
{
  "monthGoal": "Learn React and Next.js",
  "dailyGoal": "1 hour of coding practice",
  "timeframe": "1 month"
}
```
> `timeframe` accepts: `"1 week"` | `"1 month"` | `"3 months"` | `"6 months"`

### Roadmaps

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/roadmaps` | Fetch all roadmaps for the user | ✅ |
| `GET` | `/api/roadmaps/:id` | Get a single roadmap | ✅ |
| `PATCH` | `/api/roadmaps/:id` | Update milestone/task progress | ✅ |
| `DELETE` | `/api/roadmaps/:id` | Delete a roadmap | ✅ |

---

## 🗄️ Data Models

### Roadmap
```
Roadmap
├── userId          (ref: User)
├── title           (string)
├── timeframe       (string)
├── dailyCommitment (string)
├── summary         (string)
└── milestones[]
    ├── id
    ├── title
    ├── status    ("pending" | "in_progress" | "completed")
    └── tasks[]
        ├── id
        ├── title
        └── completed (boolean)
```

---

## 🛠️ Available Scripts

### Backend
| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with hot reload (`ts-node-dev`) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled production build |

### Frontend
| Command | Description |
|---------|-------------|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'feat: add your feature'`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License**.

---

<p align="center">
  Built with ❤️ using Next.js, Express, and Google Gemini AI
</p>
