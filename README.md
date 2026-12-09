# Chatty — Full-Stack Realtime Chat Application

Chatty is a real-time messaging application built with the MERN stack (MongoDB, Express, React, Node.js), Socket.IO, Zustand, Tailwind CSS, and DaisyUI.

## Features

- **Authentication & Security**
  - JWT authentication stored in `HttpOnly`, `SameSite=Strict` cookies (`/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/check`)
  - Password hashing with `bcryptjs` and request validation with `Joi`
  - API and auth rate limiting with `express-rate-limit`
  - Automatic session-expiration (`401`) handling on the frontend
- **Real-Time Messaging (Socket.IO)**
  - Cookie-authenticated Socket.IO handshakes
  - Multi-session/multi-tab online presence tracking (`getOnlineUsers`)
  - Instant message delivery (`newMessage`) with duplicate prevention
  - Live typing indicators (`typing` / `stopTyping` -> `userTyping` / `userStopTyping`)
  - Real-time read/seen receipts (`markMessagesAsSeen` -> `messagesSeen`) persisted in MongoDB
- **Media & Rich Chat UI**
  - Profile avatar updates and chat image attachments uploaded to Cloudinary (5 MB limit, JPEG/PNG/WebP/GIF validation, automatic local temp-file cleanup)
  - Full-viewport image attachment preview modal
  - In-conversation message search with match highlighting & navigation, plus sidebar contact search
  - Built-in emoji picker popover
  - Responsive mobile, tablet, and desktop layouts with mobile contact/chat view switching
  - Offline network status banner and retryable loading/error states
  - Calendar date separators, hover timestamp tooltips, and floating jump-to-latest button
  - Live signup password requirement checklist and inline login field validation
  - 32 selectable DaisyUI themes with instant filter search persisted in `localStorage`

## Tech Stack

- **Frontend:** React 18, Vite, React Router, Zustand, Axios, Socket.IO Client, Tailwind CSS, DaisyUI, Lucide React, React Hot Toast
- **Backend:** Node.js, Express, MongoDB, Mongoose, Socket.IO, JSON Web Token (`jsonwebtoken`), `bcryptjs`, Joi, Multer, Cloudinary, `express-rate-limit`, `cookie-parser`, `cors`

## Project Structure

```text
chatty/
├── package.json                 # Root build and production start scripts
├── backend/
│   ├── .env.example             # Environment variable template
│   ├── package.json
│   ├── tests/
│   │   └── regression.test.js   # Backend unit & regression tests (node --test)
│   └── src/
│       ├── index.js             # Express server, middleware, API routes, prod static serving
│       ├── controllers/         # Auth and message route handlers
│       ├── lib/                 # MongoDB connection, Socket.IO server, Cloudinary, JWT cookies
│       ├── middleware/          # Auth guard, Joi validation, Multer upload, rate limiters
│       ├── models/              # User and Message Mongoose schemas
│       ├── routes/              # /api/auth and /api/messages routers
│       ├── schemas/             # Joi validation schemas
│       └── seeds/               # Optional sample user seed script
└── frontend/
    ├── index.html
    ├── package.json
    └── src/
        ├── App.jsx              # Routing, theme sync, offline indicator
        ├── components/          # ChatContainer, ChatHeader, MessageInput, Sidebar, Navbar, skeletons
        ├── constants/           # DaisyUI theme list
        ├── lib/                 # Axios instance + 401 interceptor, time formatting
        ├── pages/               # HomePage, LoginPage, SignUpPage, ProfilePage, SettingsPage
        └── store/               # Zustand stores (useAuthStore, useChatStore, useThemeStore)
```

## Environment Variables

Create `backend/.env` (see [backend/.env.example](./backend/.env.example)):

```env
MONGODB_URI=your_mongodb_connection_string
PORT=5001
JWT_SECRET=your_jwt_secret

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

NODE_ENV=development
# Optional: comma-free origin URL if serving frontend from a separate domain in production
# FRONTEND_URL=https://your-frontend-domain.com
```

## Getting Started

### Prerequisites

- **Node.js** 18+ and npm
- **MongoDB** (local instance or MongoDB Atlas URI)
- **Cloudinary** account (for profile avatars and chat image attachments)

### 1. Install Dependencies

From the project root (`chatty/`):

```shell
npm install --prefix backend
npm install --prefix frontend
```

Or run the root build command (installs dependencies for both `backend` and `frontend` and builds `frontend/dist`):

```shell
npm run build
```

### 2. Run in Development

Start the backend and frontend servers in separate terminals from `chatty/`:

```shell
# Terminal 1 — Backend API & Socket.IO (http://localhost:5001)
npm run dev --prefix backend

# Terminal 2 — Frontend Vite dev server (http://localhost:5173)
npm run dev --prefix frontend
```

### 3. Run in Production

Set `NODE_ENV=production` in `backend/.env`, build the frontend, and start the Express server (serves `frontend/dist` and `/api` on `PORT`):

```shell
npm run build
npm start
```

## Keyboard Shortcuts & Chat UX

- **In-Conversation Search:** Press `Enter` to jump to the next match, `Shift+Enter` for the previous match, and `Escape` to close search.
- **Contact Search:** Press `Escape` inside the sidebar search field to clear the current filter.
- **Image Preview Modal:** Click any chat image attachment to view full size; press `Escape` or click outside to close.
- **Calendar Date Dividers & Jump-to-Latest:** Messages are grouped by day (`Today`, `Yesterday`, or date) with a floating scroll-to-bottom button when scrolled up.

## Testing & Linting

```shell
# Backend unit & regression tests
npm test --prefix backend

# Frontend ESLint check
npm run lint --prefix frontend

# Frontend production bundle check
npm run build --prefix frontend
```

| Scope | Command | Purpose |
| :--- | :--- | :--- |
| Root | `npm run build` | Install backend/frontend deps and build `frontend/dist` |
| Root | `npm start` | Start Express server in production mode |
| Backend | `npm run dev --prefix backend` | Run backend with `nodemon` hot reload |
| Backend | `npm test --prefix backend` | Run `node --test` unit and regression suite |
| Frontend | `npm run dev --prefix frontend` | Run Vite dev server on port 5173 |
| Frontend | `npm run lint --prefix frontend` | Run ESLint checks across `frontend/src` |

## API & Socket.IO Overview

### REST Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | No | Server health, DB state, uptime, and ISO timestamp |
| `POST` | `/api/auth/signup` | No | Register account (`fullName`, `email`, `password`) and set JWT cookie |
| `POST` | `/api/auth/login` | No | Authenticate user and set JWT cookie |
| `POST` | `/api/auth/logout` | No | Clear JWT cookie |
| `GET` | `/api/auth/check` | Yes | Return authenticated user profile |
| `PUT` | `/api/auth/update-profile` | Yes | Upload profile picture (`multipart/form-data` field `profilePic`) |
| `GET` | `/api/messages/users` | Yes | List contacts excluding current user |
| `GET` | `/api/messages/search/:id?q=` | Yes | Search messages inside conversation with user `:id` |
| `GET` | `/api/messages/:id` | Yes | Fetch conversation history and mark incoming messages as seen |
| `POST` | `/api/messages/send/:id` | Yes | Send text and/or base64 image message |
| `PUT` | `/api/messages/seen/:id` | Yes | Mark messages from sender `:id` as seen |

### Socket.IO Events

- **Server -> Client:** `getOnlineUsers`, `newMessage`, `userTyping`, `userStopTyping`, `messagesSeen`
- **Client -> Server:** `typing`, `stopTyping`, `markMessagesAsSeen`

## Security & Reliability

- **Cookie-Based JWT Auth:** Tokens are stored in `HttpOnly`, `SameSite=Strict` cookies with `Secure` enabled automatically for HTTPS production origins.
- **Rate Limiting & Validation:** General API traffic (300 req / 15 min) and auth endpoints (20 req / 15 min) are rate-limited; payloads are validated with Joi and bounded in Mongoose.
- **HTTP Hardening:** Express sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `X-Permitted-Cross-Domain-Policies`, and `Permissions-Policy` headers.
- **Graceful Shutdown:** `SIGINT` and `SIGTERM` close active Socket.IO connections, stop the HTTP server, and disconnect Mongoose cleanly.

## Contributing & Code Conventions

- Keep React components accessible (`aria-label`, `aria-live`, keyboard dismissal) and avoid unused exports or variables caught by `npm run lint --prefix frontend`.
- Document exported backend helpers, middleware, and Zustand store actions with concise JSDoc comments.
- Run `npm test --prefix backend` and `npm run build --prefix frontend` before submitting changes.

## Troubleshooting

- **MongoDB connection fails on startup:** Verify `MONGODB_URI` in `backend/.env` and ensure your IP is allowlisted in Atlas (or local `mongod` is running).
- **Image uploads return 503 or fail:** Ensure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are all populated in `backend/.env`.
- **Auth cookies ignored across domains:** When deploying frontend and backend on separate domains in production, set `FRONTEND_URL` in `backend/.env` and serve over HTTPS.
