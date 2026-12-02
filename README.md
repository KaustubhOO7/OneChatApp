# ChatApp – Real-Time Messaging Application

A full-stack real-time chat application with secure authentication, live online/offline presence, and instant messaging.

**🔗 Live Demo:** [OneChat](https://onechatcloud.org/)

**Demo account (no sign-up needed):**
- Email: sharma.kaustubh.05@gmail.com
- Password: 12345
---
Running locally: The app depends on MongoDB, Redis, an SMTP email account (for OTP) and a Cloudflare R2 bucket, so the easiest way to try it is the live demo above.
---

## Features

- **Real-time messaging** using Socket.IO with instant delivery
- **Online/offline presence** updates for contacts
- **Contact management** to add and manage your contacts
- **Secure authentication** with JWT access and refresh tokens stored in HTTP-only cookies
- **Password hashing** for secure credential storage
- **Redis session management** for session control and token handling
- **Duplicate-login detection** so the same account can't run unnoticed in multiple places
- **OTP-based password recovery** via email
- **Profile Image** with media stored on Cloudflare R2

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, HTML5, CSS3 |
| Backend | Node.js, Express.js, REST APIs |
| Real-time | Socket.IO |
| Databases | MongoDB (users, contacts, messages), Redis (sessions) |
| Auth | JWT, HTTP-only cookies, password hashing |
| Storage | Cloudflare R2 |
| Deployment | Vercel (frontend), Render (backend) |

---

## Architecture

```
┌─────────────┐   REST (HTTPS)     ┌──────────────────┐      ┌───────────┐
│  React App  │ ─────────────────▶ │  Express.js API  │ ───▶ │  MongoDB  │
│  (Vercel)   │                    │    (Render)      │      └───────────┘
│             │ ◀───────────────── │                  │      ┌───────────┐
│             │   Socket.IO (WS)   │   Socket.IO      │ ───▶ │   Redis   │
└─────────────┘                    │   server         │      └───────────┘
                                   │                  │      ┌───────────┐
                                   └──────────────────┘ ───▶ │ Cloudflare│
                                                             │    R2     │
                                                             └───────────┘
```

---

## Authentication Flow

1. User registers or logs in; the password is verified against its stored hash.
2. The server issues a short-lived **access token** and a longer-lived **refresh token**, both set as **HTTP-only cookies** (not accessible from JavaScript, which reduces XSS risk).
3. A session record is stored in **Redis**, which allows the server to detect duplicate logins and invalidate sessions.
4. When the access token expires, the refresh token is used to get a new one.
5. Socket.IO connections are authenticated using the same session before real-time events are accepted.

---

## API Overview

| Area | Purpose |
|---|---|
| Auth | Register, login, logout, refresh token |
| Password recovery | Request OTP, verify OTP, reset password |
| Contacts | Add, list and manage contacts |
| Messages | Fetch chat history, send messages, upload images |

## Key Design Decisions

- **HTTP-only cookies over localStorage** for tokens, to reduce exposure to XSS attacks.
- **Redis for sessions** to get fast lookups and simple invalidation, which makes duplicate-login detection straightforward.
- **Socket.IO for real-time** with automatic reconnection and fallback handling.
- **Cloudflare R2 for media** to keep binary files out of the database.

---

## Future Improvements

<!-- Only list things you actually plan to build, for example: -->
- Group chats
- Message read receipts
- Files/Image Sharing
- Audio Message

---

## Author

**Kaustubh Sharma**
[GitHub](https://github.com/KaustubhOO7) · [LinkedIn](https://linkedin.com/in/kaustubhsharma007) · sharma.kaustubh.777@gmail.com
