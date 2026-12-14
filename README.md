# 🚧 Tollgate

**A policy-driven control layer for AI agents.** Every action an agent wants to take passes through Tollgate first: it is checked against rules, allowed, blocked, or sent to a human for approval, and everything is logged.

> **Status:** 🛠️ In active development. The checklist in [Roadmap](#roadmap) shows what is built and what is planned.

---

## Why Tollgate?

AI agents don't just chat. They call tools: send emails, issue refunds, query databases. Agents make mistakes, and some actions are too risky to run unchecked. Tollgate sits between the agent and its tools, like a toll booth on a highway:

```mermaid
flowchart LR
    A[AI Agent] -->|wants to call a tool| G{Tollgate}
    G -->|allow| T[Tool runs]
    G -->|needs approval| H[Human reviewer]
    H -->|approve| T
    H -->|reject| X[Blocked]
    G -->|deny| X
    G -.->|every step| L[(Audit log)]
```

The model only **proposes** an action. Deterministic code decides whether it runs. Rules live in code, never in the prompt.

## Features

**Core**
- Role-based auth (admin and reviewer) with JWT access and refresh tokens
- Agents, tools and policies managed through a REST API
- Policy gate with three decisions: `allow`, `deny`, `needs_approval`
- Run engine (LLM tool-calling loop) with a per-run tool-call budget
- Approval inbox for human review
- Append-only audit timeline for every run

**Intermediate**
- Live updates with Server-Sent Events (SSE)
- Approval expiry (unanswered approvals auto-reject)
- Policies that check tool arguments (e.g. `amount > 5000`)
- Sensitive-data masking in logs

**Advanced**
- **Evals:** test scenarios with a dev set and a held-out set, pass/fail reports
- **Policy dry-run/replay:** see how a new policy would have changed past decisions
- **Prompt-injection detection** on user text and tool results

## How the gate decides

1. Tool disabled → **deny**
2. Tool in the `blocked` risk tier → **deny**
3. Collect all active policies whose conditions match the call's arguments. **deny beats needs_approval beats allow**; ties go to the lower priority number.
4. No policy matched → `high` risk needs approval, `low` and `medium` are allowed

The gate is a pure function with no database code inside, so it is easy to unit test and reuse in evals. See `src/services/gate.service.ts`.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB (Mongoose) |
| Validation | Zod |
| Auth | JWT (access + refresh), bcrypt, httpOnly cookies |
| AI | Gemini API behind a swappable `LLMProvider` interface |
| Realtime | Server-Sent Events |
| Frontend | React, Vite, TypeScript, Tailwind CSS |

## Project structure

```
tollgate/
├── backend/
│   └── src/
│       ├── db/            # database connection
│       ├── models/        # user, tool, agent, policy, run, event, ...
│       ├── controllers/   # request handlers
│       ├── routes/        # route definitions
│       ├── middlewares/   # auth, roles, error handler
│       ├── services/      # gate, audit, run engine, evals
│       ├── tools/         # mock tool implementations
│       ├── utils/         # ApiError, ApiResponse, asyncHandler
│       ├── app.ts
│       └── index.ts
└── frontend/              # React dashboard (planned)
```

## Getting started

**Prerequisites:** Node.js 18+, a MongoDB Atlas (or local) database, a Gemini API key.

```bash
git clone https://github.com/Dhruvsaxena673/tollgate.git
cd tollgate/backend
npm install
```

Create `backend/.env`:

```env
PORT=8000
MONGODB_URI=your_mongodb_uri
CORS_ORIGIN=http://localhost:5173
ACCESS_TOKEN_SECRET=change_me
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=change_me_too
REFRESH_TOKEN_EXPIRY=10d
GEMINI_API_KEY=your_key
```

Run:

```bash
npm run dev          # start the dev server
npx tsx --test src/services/gate.service.test.ts   # run gate tests
```

Health check: `GET http://localhost:8000/api/v1/health`

## API (so far)

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/v1/users/register` | public (first user becomes admin) |
| POST | `/api/v1/users/login` | public |
| POST | `/api/v1/users/refresh-token` | public |
| POST | `/api/v1/users/logout` | logged in |
| GET | `/api/v1/users/me` | logged in |
| GET / POST | `/api/v1/tools` | read: logged in, write: admin |
| PATCH / DELETE | `/api/v1/tools/:id` | admin |
| GET / POST | `/api/v1/agents` | read: logged in, write: admin |
| GET / PATCH / DELETE | `/api/v1/agents/:id` | read: logged in, write: admin |
| GET / POST | `/api/v1/policies` | read: logged in, write: admin |
| PATCH / DELETE | `/api/v1/policies/:id` | admin |

Example policy:

```json
{
  "name": "Big refunds need approval",
  "tool": "<toolId>",
  "conditions": [{ "field": "amount", "operator": "gt", "value": 5000 }],
  "decision": "needs_approval"
}
```

## Roadmap

- [x] Project setup, error/response utilities, DB connection
- [x] Auth with roles (register, login, logout, refresh)
- [x] Tool, agent and policy CRUD
- [x] Gate service with unit tests
- [x] Run and event models, audit service
- [ ] Mock tools with Zod input schemas
- [ ] LLM provider interface + Gemini implementation
- [ ] Run engine (tool-calling loop with budget)
- [ ] Approvals (create, resolve, expiry)
- [ ] Live updates (SSE)
- [ ] React dashboard (runs, timeline, approval inbox)
- [ ] Sensitive-data masking, prompt-injection detection
- [ ] Evals (dev + held-out sets) and policy dry-run/replay
- [ ] Deployment

**Possible later:** Slack/email notifications, analytics page, policy versioning, tamper-evident audit log, MCP proxy mode, multi-tenant organizations.

## Author

**Dhruv Saxena**
[GitHub](https://github.com/Dhruvsaxena673) · [LinkedIn](https://linkedin.com/in/dhruv-saxena-246673394/)

## License

This project is licensed under the [MIT License](LICENSE).