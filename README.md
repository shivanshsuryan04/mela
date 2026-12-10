<div align="center">

<img src="public/img/logo.svg" alt="Mela logo" width="90">

# Mela

**Event pages and free registrations for clubs, colleges and small organizations.**

Create an event, build its public landing page without code, collect sign-ups with your own form, and manage every participant from one dashboard.

![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-database-003B57?logo=sqlite&logoColor=white)
![EJS](https://img.shields.io/badge/EJS-templates-B4CA65)
![License](https://img.shields.io/badge/status-assignment%20project-d6336c)

[Live demo](#live-demo-and-video) | [Screenshots](#screenshots) | [Setup](#getting-started) | [Database](#database-design) | [Features](#features)

</div>

---

## Table of contents

1. [About the project](#about-the-project)
2. [Screenshots](#screenshots)
3. [Features](#features)
4. [Tech stack and why](#tech-stack-and-why)
5. [How it works](#how-it-works)
6. [Getting started](#getting-started)
7. [Test credentials](#test-credentials)
8. [Database design](#database-design)
9. [Main routes](#main-routes)
10. [Security](#security)
11. [Project structure](#project-structure)
12. [Assumptions](#assumptions)
13. [Skipped features](#skipped-features)
14. [Known issues](#known-issues)
15. [Deployment notes](#deployment-notes)
16. [Live demo and video](#live-demo-and-video)

---

## About the project

Mela (Hindi for a fair or festival) is a full-stack web app built for the Addon Shareware hiring assignment, *Event Management and Registration Platform*.

Organizations sign up, create events, design a public page for each event, decide which questions the registration form asks, set ticket categories with seat limits, and publish a shareable link. Visitors open the link without logging in, fill the form, pick a ticket and get a registration ID, a confirmation page and an email. All registrations are free, so there is no payment gateway.

I chose a small feature set that works end to end over a large one that breaks. Modules 1 to 9 of the assignment are complete.

## Screenshots

| Home | Organizer dashboard |
| --- | --- |
| ![Home page](docs/screenshots/01-home.png) | ![Dashboard](docs/screenshots/02-dashboard.png) |

| Landing page builder | Registration form builder |
| --- | --- |
| ![Page builder](docs/screenshots/03-page-builder.png) | ![Form builder](docs/screenshots/04-form-builder.png) |

| Ticket categories and limits | Event overview and publishing |
| --- | --- |
| ![Tickets](docs/screenshots/05-tickets.png) | ![Event overview](docs/screenshots/08-event-overview.png) |

| Public event page | Confirmation page |
| --- | --- |
| ![Public page](docs/screenshots/06-public-page.png) | ![Confirmation](docs/screenshots/07-confirmation.png) |

| Participants, search and export | Mobile view |
| --- | --- |
| ![Participants](docs/screenshots/09-participants.png) | <img src="docs/screenshots/10-mobile-public-page.png" width="260" alt="Mobile public page"> |

## Features

### Assignment modules

| # | Module | Status | What is built |
| --- | --- | --- | --- |
| 1 | Organization registration and authentication | Done | Sign-up with name, email, phone, password, logo, description. Login, logout, bcrypt-hashed passwords, ownership enforced on the server |
| 2 | Organization dashboard | Done | Totals, active events, upcoming and past events, recent registrations, quick create button |
| 3 | Event creation | Done | Name, description, category, date, start and end time, online or offline, venue, organizer, contact details, banner, logo |
| 4 | Landing page builder | Done | Two layouts, colour and font, headline, highlights, banner, seven section types, add, remove and reorder, image per section, preview |
| 5 | Dynamic registration form builder | Done | Nine field types, required or optional, custom options, quick-add presets, reorder, validation on client and server |
| 6 | Ticket categories and capacity | Done | Multiple categories, quantity per category, event-wide maximum, start and end dates, live seats left, automatic stop |
| 7 | Publishing and public link | Done | Readable URL like `/event/techfest-2027`, publish, unpublish, close, reopen, cancel, delete |
| 8 | Participant registration | Done | Every answer saved, unique registration ID, chosen ticket stored, confirmation page, confirmation email |
| 9 | Event management dashboard | Done | Stats per ticket, search by name, email or phone, filter by ticket and date, participant details, CSV export, event actions |
| 10 | Admin panel | Skipped | See [Skipped features](#skipped-features) |
| 11 | UI/UX | Done | Responsive layout, buttons lock and show a waiting label while a form is sending, clear error messages, empty states, step-by-step event setup |

### Bonus items included

- A second landing page layout (Classic and Bold)
- Registrations-per-day bar chart on the event overview
- An optional image for every landing page section
- Duplicate-email protection per event
- Submit buttons lock and show a waiting label, which prevents double submissions

### Landing page section types

| Section | How the organizer writes it |
| --- | --- |
| About the Event | Plain text, each line becomes a paragraph |
| Event Schedule | `10:00 AM \| Opening talk`, one per line |
| Speakers and Guests | `Riya Sharma \| Engineer at Zoho`, one per line |
| Sponsors | `Acme Labs \| Gold`, one per line |
| Venue Details | Free text: address, directions, meeting link |
| FAQs | `Is food provided? \| Yes, lunch is included` |
| Contact Information | Free text |

### Registration form field types

Short text, long text, email, phone, number, dropdown, radio buttons, checkboxes and date. Name and email are always collected.

## Tech stack and why

| Part | Choice | Why |
| --- | --- | --- |
| Runtime and server | Node.js and Express 4 | Small and readable, one route file per feature |
| Pages | EJS templates (server-rendered) | The server builds the HTML, so no separate frontend app or API layer is needed |
| Database | SQLite through better-sqlite3 | The data is relational (organization, event, tickets, registrations). SQLite needs no database server, so setup is only `npm install`. The library is synchronous, which lets a transaction protect the last seat |
| Passwords | bcryptjs | Salted hashes, pure JavaScript, installs everywhere |
| Sessions | express-session | Login state in a signed, httpOnly cookie |
| File uploads | multer, stored in `uploads/` | Local storage is allowed and needs no account |
| Email | Nodemailer | Works with Mailtrap, Gmail SMTP and similar. Prints to the terminal when no SMTP is configured |
| Styling | Plain CSS | One stylesheet, no framework, easy to explain |

## How it works

Mela is **full stack in a single server**. The backend and frontend are separate parts of the code, and `npm start` runs both.

| Part | Files | Responsibility |
| --- | --- | --- |
| Backend | `server.js`, `routes/`, `db.js`, `helpers.js`, `middleware.js`, `upload.js`, `mailer.js` | Authentication, sessions, access control, validation, database queries, uploads, email |
| Frontend | `views/` (EJS), `public/css/`, `public/img/` | The HTML, CSS and images the browser shows |

```mermaid
flowchart LR
    A[Browser] -->|HTTP request| B[Express server.js]
    B --> C{Logged in?<br/>requireLogin}
    C -->|no| D[Redirect to login]
    C -->|yes| E{Owns this event?<br/>loadEvent}
    E -->|no| F[404 page]
    E -->|yes| G[Route in routes/]
    G <-->|SQL| H[(SQLite mela.db)]
    G --> I[EJS view]
    I -->|finished HTML| A
```

The database file `mela.db` is created automatically the first time the server starts. It is ignored by git.

### Registration flow

```mermaid
sequenceDiagram
    participant V as Visitor
    participant S as Server
    participant D as Database
    participant M as Mailer
    V->>S: Open /event/techfest-2027
    S->>D: Load event, sections, form fields, seats
    S-->>V: Landing page with live seats left
    V->>S: Submit form and ticket choice
    S->>S: Validate every field
    S->>D: Transaction: check seats, check duplicate email, insert
    S->>M: Send confirmation email
    S-->>V: Redirect to confirmation page with registration ID
```

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) 22 or newer (LTS)
- Git (only to clone the repo)

### Installation

```bash
git clone https://github.com/<your-username>/mela.git
cd mela
npm install
cp .env.example .env
npm run seed
npm start
```

On Windows Command Prompt use `copy .env.example .env` instead of `cp`.

Open **http://localhost:3000**.

`npm run seed` is optional. It creates a demo organization with one published event and three registrations. To start again from scratch, stop the server, delete `mela.db` and run `npm run seed`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Runs the server |
| `npm run dev` | Runs the server and restarts it when files change |
| `npm run seed` | Adds the demo organization, event and registrations |

### Environment variables

Copy `.env.example` to `.env`. Never commit `.env`.

| Name | Default | Meaning |
| --- | --- | --- |
| `PORT` | `3000` | Port the server listens on |
| `SESSION_SECRET` | none | Long random string used to sign the session cookie. Change it |
| `BASE_URL` | `http://localhost:3000` | Used for the link inside confirmation emails |
| `DB_FILE` | `mela.db` | SQLite file name |
| `SMTP_HOST` | empty | Leave empty to print emails in the terminal |
| `SMTP_PORT` | `2525` | SMTP port |
| `SMTP_USER`, `SMTP_PASS` | empty | SMTP login |
| `MAIL_FROM` | `Mela <no-reply@mela.test>` | Sender shown on emails |

To send real emails with [Mailtrap](https://mailtrap.io), create a free inbox, copy its SMTP host, port, user and password into `.env`, and restart the server.

## Test credentials

After running `npm run seed`:

| Account | Email | Password |
| --- | --- | --- |
| Organization | `demo@mela.test` | `demo1234` |

- Demo public event page: http://localhost:3000/event/techfest-2027
- There is no admin account, because the admin panel is not built.

## Database design

```mermaid
erDiagram
    organizations ||--o{ events : creates
    events ||--o{ sections : has
    events ||--o{ form_fields : asks
    events ||--o{ tickets : offers
    events ||--o{ registrations : receives
    tickets ||--o{ registrations : "chosen in"

    organizations {
        int id PK
        text name
        text email UK
        text phone
        text password_hash
        text logo
        text description
    }
    events {
        int id PK
        int org_id FK
        text slug UK
        text name
        text category
        text event_date
        text start_time
        text end_time
        text mode
        text venue
        text status
        int max_registrations
        text reg_start
        text reg_end
        text template
        text theme_color
        text font
    }
    sections {
        int id PK
        int event_id FK
        text type
        text title
        text body
        text image
        int position
    }
    form_fields {
        int id PK
        int event_id FK
        text label
        text type
        int required
        text options
        int position
    }
    tickets {
        int id PK
        int event_id FK
        text name
        int quantity
    }
    registrations {
        int id PK
        text reg_code UK
        int event_id FK
        int ticket_id FK
        text name
        text email
        text answers
    }
```

### Design decisions

| Decision | Reason |
| --- | --- |
| `position` on `sections` and `form_fields` | Reordering is just swapping positions, no extra tables |
| `registrations.answers` stored as JSON | The questions differ for every event, so a fixed set of columns would not fit. Name and email are real columns because every event needs them |
| Seats left are calculated, never stored | `quantity - registrations` cannot drift out of sync after deletes or edits |
| `events.status` has four values | `draft`, `published`, `closed` (page visible, form off) and `cancelled` |
| `ON DELETE CASCADE` from events | Deleting an event removes its sections, form, tickets and registrations in one step |
| Dates as `YYYY-MM-DD`, times as `HH:MM` text | Easy to compare and sort as strings |

## Main routes

### Public (no login)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/` | Home page with upcoming public events |
| GET | `/event/:slug` | Public landing page |
| POST | `/event/:slug/register` | Submit a registration |
| GET | `/event/:slug/confirmation/:code` | Confirmation page |
| GET, POST | `/signup`, `/login` | Create account, log in |
| POST | `/logout` | Log out |

### Organizer (login required, own events only)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/dashboard` | Dashboard |
| GET, POST | `/events/new`, `/events` | Create an event |
| GET | `/events/:id` | Overview, stats and publishing |
| GET, POST | `/events/:id/edit` | Edit event details |
| POST | `/events/:id/status` | Publish, unpublish, close, reopen, cancel |
| POST | `/events/:id/delete` | Delete the event |
| GET | `/events/:id/preview` | Preview the landing page |
| GET, POST | `/events/:id/page/...` | Appearance and sections |
| GET, POST | `/events/:id/form/...` | Registration form fields |
| GET, POST | `/events/:id/tickets/...` | Ticket categories, limits and dates |
| GET | `/events/:id/participants` | Search and filter participants |
| GET | `/events/:id/participants/export` | Download CSV |
| GET | `/events/:id/participants/:rid` | One participant's full details |

## Security

| Concern | How it is handled |
| --- | --- |
| Passwords | Hashed and salted with bcrypt, never stored in plain text |
| Access control | `loadEvent` looks events up by id **and** the logged-in organization id. Child records (sections, fields, tickets, participants) are always looked up with the event id too. A different organization gets a 404, enforced on the server |
| SQL injection | Every query uses placeholders (`?` or `@name`) |
| Cross-site scripting | EJS escapes output with `<%= %>`. User text is never printed raw |
| Input validation | Checked in the browser (`required`, `type`, `pattern`) and again on the server for every form |
| Session cookie | `httpOnly`, `sameSite=lax`, expires after 8 hours. The session id is regenerated on login |
| File uploads | Images only (PNG, JPG, GIF, WEBP), 2 MB maximum, random file names |
| Overbooking | Seat check and insert run inside one database transaction |
| Secrets | Kept in `.env`, which is git-ignored. `.env.example` is committed instead |

## Project structure

```
mela/
├── server.js            App setup, middleware, route mounting
├── db.js                SQLite connection and table creation
├── helpers.js           Validation, formatting, seat counting, utilities
├── middleware.js        requireLogin and loadEvent (ownership check)
├── upload.js            Multer settings for image uploads
├── mailer.js            Confirmation email with console fallback
├── seed.js              Demo organization, event and registrations
├── routes/
│   ├── auth.js          Sign-up, login, logout
│   ├── dashboard.js     Organizer dashboard
│   ├── events.js        Create an event
│   ├── manage.js        Overview, edit, status, delete, preview
│   ├── page.js          Landing page appearance and sections
│   ├── form.js          Registration form builder
│   ├── tickets.js       Ticket categories, limits, dates
│   ├── participants.js  List, search, filter, detail, CSV
│   └── public.js        Home, public event page, registration
├── views/               EJS templates and partials
├── public/
│   ├── css/style.css    The only stylesheet
│   ├── js/app.js        Submit button loading state (the only browser script)
│   └── img/             Logo and favicon
├── docs/screenshots/    Images used in this README
└── uploads/             Uploaded images (ignored by git)
```

## Assumptions

- "Active event" means published and not yet past its date.
- Every registration form always asks for full name and email. All other questions are configurable.
- One email address can register once per event.
- A new event starts with an About section, a Venue section, a required phone question and a General ticket of 100 seats, so the page is usable straight away.
- Registration closes on whichever limit is reached first: the category quantity, the event-wide maximum, the end date, or the organizer closing it.
- Image uploads are limited to 2 MB and to PNG, JPG, GIF or WEBP.
- Dates are stored as `YYYY-MM-DD` and times as `HH:MM`.
- Each organization account represents one club or company. There are no team members or roles inside an organization.

## Skipped features

| Feature | Why skipped |
| --- | --- |
| Admin panel (module 10) | Bonus item, time was spent on getting modules 1 to 9 right |
| QR code ticket download | Bonus item |
| Drag and drop reordering | Up and down buttons are allowed by the assignment |
| File upload form fields | Bonus item |
| Custom validation rules (min and max length) | Bonus item |
| Multiple event images and promo video link | Bonus item |
| Automated tests | Features were checked by hand and with scripted requests |

## Known issues

- Sessions are stored in memory, so everyone is logged out when the server restarts.
- There are no CSRF tokens. The session cookie uses `sameSite=lax` as a partial defence.
- No rate limiting on login and no password reset or email verification.
- Uploaded images stay on disk after an event is deleted.
- "Registered at" times are shown in UTC.
- Searching a participant by phone number searches the saved answers text, so it is a simple text match.
- SQLite and `uploads/` live on the server disk. See the next section.

## Deployment notes

The database and uploaded images are stored on disk. Choose a host that offers a **persistent volume** (for example Railway with a volume, or Render with a disk). On a host that wipes its disk on every deploy, data will reset.

Set these in the host's environment settings: `SESSION_SECRET` (a long random string), `BASE_URL` (the live site address), and the `SMTP_*` values if you want real emails. Use `npm start` as the start command.

## Live demo and video

- Live site: *add the link here after deploying*
- Demo video (3 to 5 minutes): *add the Loom or YouTube link here*

The video walks through: organization sign-up, create event, build the landing page, build the form, set ticket categories, publish, register as a visitor, view participants and export.

---

<div align="center">

Made by **Your Name** | [GitHub](https://github.com/your-username) | [LinkedIn](https://www.linkedin.com/in/your-profile)

</div>
