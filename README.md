# Chitchat 💬

A full-stack real-time messaging app built with React, Node.js, Express, Socket.io and MongoDB, load-tested and tuned for performance.

**[Live demo](https://chitchat-723h.onrender.com)** · hosted on Render's free tier, so the first load can take 30–60 seconds while the server wakes up.

![Chitchat screenshot](docs/screenshot.png)

![React](https://img.shields.io/badge/React-20232a?style=flat&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-6DA55F?style=flat&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-404d59?style=flat&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-4ea94b?style=flat&logo=mongodb&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-010101?style=flat&logo=socket.io&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)

---

## Performance

I load-tested the API and the chat-history query, found the bottlenecks, and fixed them. The scripts used are in [`backend/src/scripts`](backend/src/scripts), so the results can be reproduced.

### 1. Chat history: compound index + cursor-based pagination

Opening a chat used to fetch the **entire** conversation. I added a compound index on `{ senderId, receiverId, createdAt }` and changed the endpoint to return the latest 50 messages, with older ones loaded on demand via `?before=<timestamp>`.

Measured on a seeded dataset of **50,000 messages** (average of 5 runs):

| Metric | Before | After |
|---|---|---|
| Documents scanned per load | 50,042 | **50** |
| Load time | 1.47 s | **0.26 s** (5.6× faster) |
| Response size | 2.3 MB | **11 KB** |

### 2. Auth middleware: in-memory user cache

Every authenticated request was looking up the user in MongoDB. I added an in-memory cache (60 s TTL, invalidated when the profile changes), which halves the database calls per request.

Load-tested with [autocannon](https://github.com/mcollina/autocannon) at **100 concurrent connections**:

| Metric | Before | After |
|---|---|---|
| Throughput | 44 req/s | **75 req/s** (+72%) |
| Median latency | 1.9 s | **1.0 s** (−47%) |

> These absolute numbers are limited by the free-tier MongoDB Atlas cluster (capped at 100 operations/second), which is exactly why cutting database calls had such a large effect.

### 3. Chats list: indexed `distinct` queries

The sidebar's chat list used to load **every message** a user had ever sent or received, just to work out who they had talked to. It now asks MongoDB for the unique partner ids directly with two `distinct` queries, one per direction. A second index on `{ receiverId, senderId }` means both are answered from an index, so no messages are read.

### Reproduce it

```bash
cd backend
node src/scripts/seed.js      # creates test users + 50,000 messages
node src/scripts/measure.js   # times the chat-history query and prints docs examined / size
node src/scripts/cleanup.js   # removes all the test data
```

`node src/scripts/lowercase-emails.js --dry-run` is a one-off migration that lowercases emails stored before they were normalised (drop `--dry-run` to apply it).

<!-- TODO: add the exact autocannon command you used, e.g.
npx autocannon -c 100 -d 30 -H "Cookie: jwt=<token>" http://localhost:3000/api/... -->
Set `DISABLE_ARCJET=true` while load-testing, otherwise rate limiting blocks the test traffic.

---

## Features

- **Real-time messaging** over Socket.io, with live online/offline presence
- **Multiple tabs and devices**: messages reach every open tab, including your own other tabs, and you stay online until the last one closes
- **Optimistic sending**: messages appear instantly and are swapped for the saved copy, never shown twice
- **Media sharing**: image uploads stored on Cloudinary
- **Audio notifications** for incoming messages and keystrokes
- **Authentication**: JWT stored in HTTP-only cookies, passwords hashed with bcrypt, case-insensitive emails
- **Abuse protection**: Arcjet shield, rate limiting and bot detection on the API (blocking in production, log-only in development)
- **Onboarding emails** sent through Resend on signup
- **Responsive UI** built with Tailwind CSS, with Zustand for state management

## Architecture

```
React (Vite) + Zustand  ──REST (axios)──▶  Express API ──▶ MongoDB (Mongoose)
        ▲                                      │
        └──────────── Socket.io ◀──────────────┘   newMessage, getOnlineUsers
```

- The REST API handles auth, contacts and message history. Sending a message saves it, then pushes it over Socket.io to every tab the receiver has open, and to the sender's other tabs.
- Each socket joins a room named after its user id, so one emit reaches all of a user's tabs and devices (an empty room means they're offline).
- Presence counts each user's open connections: the online list is only broadcast when someone's first tab connects or their last tab closes.

### Reliability and security

- Malformed user ids in the URL are rejected with `400` before reaching the database
- Signup returns a clear `400` for a taken username or email, even when two signups race (MongoDB duplicate-key errors are handled)
- Emails are trimmed and lowercased, which also stops query objects such as `{ "$gt": "" }` being passed in as an email
- Client-side routes (`/login`, `/register`) are served correctly in production, so refreshing them works

### API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Create an account (sends welcome email) |
| POST | `/api/auth/login` | Log in, sets JWT cookie |
| POST | `/api/auth/logout` | Clear the session |
| PUT | `/api/auth/update-profile` | Update profile picture |
| GET | `/api/auth/check` | Return the logged-in user |
| GET | `/api/messages/contacts` | All users you can chat with |
| GET | `/api/messages/chats` | Users you have chatted with |
| GET | `/api/messages/chats/:userId` | Paginated history (`?before=`, `?limit=` up to 100) |
| POST | `/api/messages/send/:userId` | Send a text and/or image message |

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, Zustand, Tailwind CSS, Socket.io client, Axios |
| Backend | Node.js, Express, Socket.io, Mongoose, JWT, bcrypt |
| Database | MongoDB Atlas |
| Services | Cloudinary (media), Arcjet (rate limiting), Resend (email) |
| Deployment | Render |

## Getting started

**Prerequisites:** Node.js 20+, a MongoDB connection string, and accounts for Cloudinary, Arcjet and Resend.

```bash
git clone https://github.com/HiteshBajajft9/chitchat.git
cd chitchat
npm install --prefix backend
npm install --prefix frontend
```

Create `backend/.env`:

```env
PORT=3000
NODE_ENV=development
MONGO_URL=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

ARCJET_KEY=your_arcjet_key
ARCJET_ENV=development

RESEND_API_KEY=your_resend_api_key
EMAIL_FROM=onboarding@yourdomain.com
EMAIL_FROM_NAME=Chitchat
```

Arcjet only blocks requests when `NODE_ENV=production`; in development it logs what it would have blocked. Set `DISABLE_ARCJET=true` to switch it off completely, for example while load-testing.

Run both servers in separate terminals:

```bash
cd backend && npm run dev
cd frontend && npm run dev
```

The app runs at `http://localhost:5173`.

---

Built by **Hitesh Bajaj** · [LinkedIn](https://www.linkedin.com/in/hitesh-bajaj-8b6520328) · [GitHub](https://github.com/HiteshBajajft9)
