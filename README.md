# SkillSync

**A Skill-Based Team Formation and Collaboration Platform for Students**

| | |
|---|---|
| **Course** | Web Programming Lab |
| **University** | Metropolitan University |
| **Team** | Hajera, Jarin Tahsin Trina, Afroz256 |
| **Live website** | https://skillsync-skill-sync2.vercel.app |
| **Source code** | https://github.com/hajeramahmud/skillsync |

---

## Project Overview

SkillSync is a skill-based team formation and collaboration platform designed for students.

The platform helps students create profiles, showcase their skills, discover suitable projects, find teammates, and collaborate effectively on projects.

SkillSync brings team formation, project collaboration, task management, notifications, and team contribution tracking together in one platform.

---

## Key Features

## User Profile

- Create and manage a personal profile
- Add and showcase skills
- Add a profile picture
- Update personal information and bio

## Team Formation

- Showcase individual skills
- Find suitable teammates
- Form teams for different projects
- View team members and their contributions
- Project owners see suggested teammates, ranked by how well their skills match the project

##  Project Management

- Create and manage projects
- Add project descriptions
- Specify required skills
- Manage project members
- View project information

## Project Applications

- Students can apply to join projects
- Project owners can manage applications
- Manage project members

## Task Management

- Create and manage project tasks
- Move tasks between To Do, In Progress and Done

##  Notifications

- Receive notifications for important project activities
- Stay updated about applications and team activities

## Skill Endorsement

- Team members can endorse each other's skills
- Showcase skills and contributions within the platform

##  Team Contribution

- See each member's completed and created tasks on their profile
- Compare contributions across the team on the project page

## Project Analytics

Project owners and members see an analytics section below the task board:

- **Completion rate:** finished tasks as a share of all tasks
- **Task velocity:** average tasks finished per week, over the last 8 weeks or the project's lifetime if shorter
- **Contribution per member:** tasks completed and tasks created

A task is credited to the member who moves it to Done. Tasks finished before this feature existed count towards the completion rate and velocity, but are not credited to anyone.

---

## User Roles

## Student

Students can:

- Create and manage their profiles
- Add their skills
- Explore available projects
- Apply to join projects
- Join project teams
- Create and complete project tasks
- View notifications
- Receive skill endorsements

## Project Owner

Project owners can:

- Create projects
- Define required skills
- View project applicants
- Manage team members
- Create and manage project tasks
- Monitor team contributions

---

##  Technology Stack

## Frontend

- React.js
- React Router
- Recharts
- JavaScript
- CSS

## Backend

- Node.js
- Express.js

## Database

- MongoDB
- Mongoose

## Tools & Deployment

- Git
- GitHub
- Vercel (frontend)
- Render (backend)
- Jest and Supertest (backend tests)
- Vitest and React Testing Library (frontend tests)
- GitHub Actions

---

##  System Architecture

SkillSync follows a client-server architecture. The React frontend communicates with the Node.js and Express backend through REST APIs. The backend handles application logic and communicates with MongoDB using Mongoose.

### Architecture Flow

```text
┌──────────────────────┐
│    React Frontend    │
│  Pages / Components  │
│    React Router      │
└──────────┬───────────┘
           │
           │ REST API
           ▼
┌──────────────────────┐
│   Node.js + Express  │
│        Routes        │
│          ↓           │
│     Controllers      │
│          ↓           │
│       Models         │
└──────────┬───────────┘
           │
           │ Mongoose
           ▼
┌──────────────────────┐
│       MongoDB        │
│       Database       │
└──────────────────────┘

```

---

## How SkillSync Works


```text

Student
   ↓
Register / Login
   ↓
Create Profile
   ↓
Add Skills
   ↓
Explore Projects
   ↓
Find Suitable Project
   ↓
Apply to Join
   ↓
Project Owner Reviews Application
   ↓
Join Team
   ↓
Work on Tasks
   ↓
Track Team Contribution
   ↓
Collaborate with Team Members

```
---

## Why SkillSync?

Finding the right teammates for a project can be difficult for students, especially when they do not know who has the required skills.

SkillSync addresses this problem by providing a platform where students can showcase their skills, discover projects, find suitable teammates, and collaborate in an organized environment.

---

##  Current Limitations

Although SkillSync provides several features for student collaboration and team formation, the current version has some limitations:

- Skill matching compares skill names (Jaccard similarity), so different names for the same skill, such as "React" and "React.js", do not match.
- Real-time chat or messaging is not currently available.
- Video conferencing and online meeting features are not included.
- Tasks cannot be assigned to a specific member.
- Project analytics cannot be exported or filtered by date.
- The notification system currently focuses on platform-related activities.

---

##  Local Installation

You need Node.js 20.19 or newer, npm, Git, and a MongoDB database (version 5 or newer, local or Atlas).

1. Clone the repository

```bash
git clone https://github.com/hajeramahmud/skillsync.git
cd skillsync
```

2. Start the backend

```bash
cd backend
npm install
cp .env.example .env
```

Set `JWT_SECRET` in `.env`, and `MONGO_URI` if you are not using a local database. Then:

```bash
npm run seed   # optional: adds the demo accounts
npm run dev    # http://localhost:5000
```

3. Start the frontend in another terminal

```bash
cd frontend
npm install
npm run dev    # http://localhost:5173
```

4. Run the tests

```bash
cd backend && npm test
cd ../frontend && npm test
```

The first backend run downloads a temporary MongoDB, so it takes a few minutes. See the [latest test results](docs/TEST_RESULTS.md).

---

## Demo Accounts

`npm run seed` creates these accounts and one demo project in the database set by `MONGO_URI`. Running it again resets them and leaves all other data alone.

| Role | Email | Password |
|---|---|---|
| Project owner | demo.owner@example.com | `SkillSync#Demo1` |
| Team member | demo.member@example.com | `SkillSync#Demo1` |
| Applicant | demo.applicant@example.com | `SkillSync#Demo1` |

These passwords are public. Never reuse them for a real account.

---

## Recommendation API

`GET /api/projects/:id/recommendations` requires a login token. A MongoDB aggregation finds users who share at least one required skill, leaving out the owner and current members. Each one is then scored with Jaccard similarity:

```text
score = skills in common / all different skills across the project and the student
```

For a project needing React, Node.js and MongoDB, a student with exactly those skills scores 100%, and a student with those plus Go scores 75%.

---

## Analytics API

`GET /api/projects/:id/analytics` requires a login token and is limited to the project's owner and members.

```json
{
  "projectId": "…",
  "summary": { "total": 10, "todo": 1, "inProgress": 2, "done": 7, "completionRate": 70 },
  "velocity": {
    "averagePerWeek": 0.9,
    "weeksCounted": 8,
    "weekly": [{ "weekStart": "2026-12-14", "completed": 1 }]
  },
  "contributions": [
    { "userId": "…", "name": "Demo Member", "role": "member", "created": 4, "completed": 4, "share": 57.1 }
  ],
  "unattributedCompleted": 0
}
```

| Status | Meaning |
|---|---|
| 400 | Invalid project ID |
| 401 | Missing, invalid or expired token |
| 403 | Not the owner or a member |
| 404 | Project not found |

---

##  Project Structure

```text
skillsync/
│
├── backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── scripts/        # demo data
│   ├── tests/
│   └── server.js
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── ...
│   └── ...
│
├── docs/
│   ├── SMOKE_TEST.md
│   └── TEST_RESULTS.md
│
├── package.json
├── package-lock.json
└── README.md
 ```
---


##  Deployment

| Part | Host | URL |
|---|---|---|
| Frontend | Vercel | https://skillsync-skill-sync2.vercel.app |
| Backend | Render | https://skillsync-backend-esw0.onrender.com |

https://skillsync-lac-nu.vercel.app serves the same frontend.

| Variable | Set on | Value |
|---|---|---|
| `VITE_API_URL` | Vercel | The backend URL, without a trailing slash |
| `MONGO_URI` | Render | MongoDB connection string |
| `JWT_SECRET` | Render | A long random string |

**The backend sleeps when idle.** The first visit can take 20 seconds or more to load data. The site shows a "server is waking up" message when a request takes longer than 4 seconds.

Deploy the backend before the frontend, then work through the [smoke-test checklist](docs/SMOKE_TEST.md).

---

## Team Contributions

Based on the repository's commit history.

| Member | Main contributions |
|---|---|
| Hajera | Backend setup, core frontend pages, skill-based recommendation API, automated tests, SEO, production deployment |
| Jarin Tahsin Trina | Skill-based project matching, application management, talent discovery, project search and filters, UI redesign |
| Afroz256 | Task board, notifications, skill endorsements, leaderboard fixes, profile pictures, team contribution section, README |

---


## License

This project was created for academic learning and practical implementation as part of the Web Programming Lab course at Metropolitan University.

---


