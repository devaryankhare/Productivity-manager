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


## What LifeOS does

Ask the dashboard assistant for a plan such as **"Teach me React in 14 days with 30 minutes of practice each day."** Click **Save as goal & schedule tasks** to turn the reply into a roadmap. Saving the same reply again opens the existing goal.

| View | What you can do |
| --- | --- |
| Dashboard | See today's tasks, overdue work, completion totals and your streak. Chat with Gemini and revisit saved replies. |
| Goals and Roadmaps | Create a goal, review milestones and see each plan's progress. |
| Tasks | Filter by goal or status, change due dates, complete tasks and reopen them. |
| Calendar | Browse months, select a day and see completed versus scheduled tasks. |
| Analytics | Filter by goal and review overall progress, streaks and completions over the last seven days. |

MongoDB stores accounts, chat exchanges, roadmaps and tasks. Sign in with the same account to recover your work after a refresh. The browser keeps the login token in local storage. When AI is enabled, the app sends chat context and goal details to Gemini for generation.

The app starts plans on your local date. Calendar counts use due dates. Analytics uses the local day you completed each task. Reopening a task removes its completion from analytics. A streak counts consecutive active days ending today or yesterday.

## How AI planning and coaching work

LifeOS uses the Google GenAI SDK directly. Both goal creation and **Save as goal** run the same supervisor when a Gemini key is configured.

1. The [supervisor](backend/src/agents/supervisor.ts) uses Gemini function calling in a bounded ReAct-style loop. It selects one action, receives the tool result, and can request revisions or finish. It allows up to six decisions. Only an approved result reaches the database.
2. The [Planning Agent](backend/src/agents/planner.ts) turns the goal or saved exchange into milestones and tasks. Zod checks the generated structure.
3. The [Scheduling Agent](backend/src/agents/scheduler.ts) proposes dates using the timeframe, daily commitment, available weekdays and existing open task counts. The server enforces task order and available days. Select days under **New goal**, or describe your availability in chat. The weekly view groups tasks by Monday. Multiple tasks may share a date. The app does not reserve hourly time slots.

Each AI plan normally uses five Gemini requests, with additional calls possible for revisions. Without a key, the manual goal form still supports local templates.

The coach streams replies over authenticated Server-Sent Events (SSE). Along with recent messages, Gemini receives a snapshot of up to 15 recently updated roadmaps from the signed-in account, including progress totals, due dates, up to 20 open tasks and up to 10 completed tasks per plan. The coach can propose adding, renaming, rescheduling, completing, reopening or deleting tasks. Review the exact list in chat and click **Confirm** or **Cancel**. For example, `delete all task of React` lists every nonempty roadmap matching React in its title or goal. Confirm or cancel each roadmap separately. Deleting tasks retains roadmap headings. You can also use Delete beside an individual task. If the roadmap changes before confirmation, request a fresh preview. New tasks without a roadmap go into Personal tasks. The API saves completed exchanges to MongoDB.

## Run locally

Use Node.js 22 with npm and a running MongoDB instance. The frontend uses Next.js 16, React 19 and Tailwind CSS. The backend uses Express 4, TypeScript and Mongoose.

### 1. Clone and install

Run these commands from a terminal. Run subsequent commands from the repository root.

```sh
git clone https://github.com/devaryankhare/Productivity-manager.git
cd Productivity-manager
npm ci --prefix backend
npm ci --prefix frontend
```

### 2. Configure the API

Create `backend/.env` if it does not exist. Keep existing secrets when updating a working installation.

```dotenv
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/lifeos
JWT_SECRET=replace_with_a_random_secret
FRONTEND_URL=http://localhost:3000
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
```

Generate a JWT secret with the following command. Copy its output into `JWT_SECRET`. Changing the secret invalidates existing login tokens.

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Leave `GEMINI_API_KEY` blank to create template-based roadmaps through **Goals > New goal**. Chat, saving chat replies as goals and AI planning require a [Gemini key](https://aistudio.google.com/). Restart the API after editing the file.

### 3. Start both servers

Run each command in a separate terminal from the repository root.

```sh
npm --prefix backend run dev
```

```sh
npm --prefix frontend run dev
```

Open [LifeOS](http://localhost:3000) and register. Check [API health](http://localhost:4000/health) if the frontend cannot reach the backend. For a different API address, set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` and restart Next.js.

## Tests and production builds

```sh
npm --prefix backend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

The API test compiles the backend, creates an isolated database on MongoDB at `127.0.0.1:27017` and removes it afterward. It tests account isolation, chat history, saving a goal twice, scheduling, completion and reopening tasks. It also checks streamed responses, tool retries, scheduling constraints and supervisor limits. It simulates Gemini responses, so it does not verify your live key.

For a production build without tests, run `npm --prefix backend run build` and the frontend build above. After building, start each server in its own terminal with `npm --prefix backend start` and `npm --prefix frontend start`.

## Hosting and environment variables

**Deployment status:** Local builds and the main user flow have been tested. A hosted deployment has not been verified.

A straightforward setup is a Vercel frontend, a Node.js service for the API and MongoDB Atlas. Set up a [database user and network access](https://www.mongodb.com/docs/atlas/connect-to-cluster/) for the API host. A new Atlas database starts empty. Migrate local data separately if needed.

| Service | Root directory | Build | Start |
| --- | --- | --- | --- |
| Next.js on Vercel | `frontend` | Next.js defaults | Managed by Vercel |
| Node.js API | `backend` | `npm ci && npm run build` | `npm start` |

In Vercel, import this repository and select the [frontend root directory](https://vercel.com/docs/monorepos). Under **Project > Settings > Environment Variables**, select **Production** and add the frontend variable below. Set the backend variables on the API host. Use the actual HTTPS origins without trailing slashes.

| Where | Variable | Production value |
| --- | --- | --- |
| Frontend | `NEXT_PUBLIC_API_URL` | API origin, e.g. `https://api.example.com`, without `/api` |
| Backend | `FRONTEND_URL` | Exact frontend origin, e.g. `https://your-project.vercel.app` |
| Backend | `MONGODB_URI` | Atlas connection string including the database name |
| Backend | `JWT_SECRET` | A separate random production secret |
| Backend | `GEMINI_API_KEY` | Server-side Gemini key for AI features |
| Backend | `GEMINI_MODEL` | Optional model override supported by your key |

Keep secrets out of Git and all `NEXT_PUBLIC_` variables. [Redeploy after changing Vercel variables](https://vercel.com/docs/environment-variables/managing-environment-variables). The API allows one configured frontend origin, so preview domains need separate configuration.

To host the API on Vercel too, use a separate project rooted at `backend`. First adapt and test the [Express entry point](https://vercel.com/docs/frameworks/backend/express). The current server connects to MongoDB and starts listening only when executed directly. A function importing the app needs a supported export and database initialization before handling requests.

Before sharing the link, test registration, chat, saving a goal and completing a task from the hosted site. Reload and verify persistence. Add request limits for authentication and AI generation and configure provider quotas before opening registration to the public.

## API reference

Send JSON request bodies. Protected routes require `Authorization: Bearer <token>`.

| Method | Path | Login required | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | No | Check the API process |
| POST | `/api/auth/register` | No | Register with name, email and password |
| POST | `/api/auth/login` | No | Exchange email and password for a token |
| GET | `/api/auth/me` | Yes | Read the current profile |
| GET | `/api/chat` | Yes | Read saved exchanges |
| POST | `/api/chat` | Yes | Send an array of role and text objects ending with a user message |
| POST | `/api/chat/:id/decision` | Yes | Confirm or cancel a pending task preview with `{"decision":"confirm"}` or `{"decision":"cancel"}` |
| POST | `/api/goals/generate` | Yes | Create a roadmap from a goal |
| POST | `/api/goals/chat/:id` | Yes | Save a chat exchange as a roadmap with `startDate` |
| GET | `/api/roadmaps` | Yes | List the user's roadmaps and tasks |
| GET | `/api/roadmaps/:id` | Yes | Read one roadmap |
| DELETE | `/api/roadmaps/:id/tasks/:taskId` | Yes | Delete one task from your roadmap |
| PATCH | `/api/roadmaps/:id/tasks/:taskId` | Yes | Set `completed`, `dueDate` or both using the task's MongoDB `_id` |

For streaming chat, POST the same JSON message array to `/api/chat` with `Accept: text/event-stream`, a bearer token and optional `X-Local-Date` (YYYY-MM-DD). Each `delta` event contains text. A `replace` event replaces draft text with a task preview message. The `done` event returns the saved exchange ID and any proposed action. An `error` event terminates a failed stream. Omitting the SSE header returns the complete JSON exchange.

Example request body for `POST /api/goals/generate`

```json
{
  "monthGoal": "Learn React and Next.js",
  "dailyGoal": "1 hour of coding practice",
  "weekdays": [1, 3, 5],
  "timeframe": "1 month"
}
```

Optional `weekdays` uses Sunday 0 through Saturday 6. The goal form accepts `1 week`, `1 month`, `3 months` or `6 months`. Supply dates as `YYYY-MM-DD`.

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
