# Smoke-Test Checklist

Run this after every production deployment. It takes about five minutes.

- Frontend: https://skillsync-skill-sync2.vercel.app
- Backend: https://skillsync-backend-esw0.onrender.com

## 1. Wake the backend

The backend sleeps when idle, so the first request can take 20 seconds or more. Wait for this to answer before testing anything else:

```bash
curl https://skillsync-backend-esw0.onrender.com/
```

- [ ] Returns `SkillSync API Running...`

## 2. API

```bash
API=https://skillsync-backend-esw0.onrender.com
curl -s -o /dev/null -w "%{http_code}\n" $API/api/stats
curl -s -o /dev/null -w "%{http_code}\n" $API/api/users/profile
curl -s -o /dev/null -w "%{http_code}\n" -H "Authorization: Bearer bad" $API/api/users/profile
curl -s -o /dev/null -w "%{http_code}\n" $API/api/projects/000000000000000000000000/analytics
```

- [ ] `/api/stats` returns `200`
- [ ] Profile without a token returns `401`
- [ ] Profile with an invalid token returns `401` (a `500` means an old backend is still live)
- [ ] Analytics without a token returns `401` (a `404` means an old backend is still live)

## 3. Frontend

- [ ] The landing page loads and shows the student, project and skill counts
- [ ] If the backend was asleep, a "server is waking up" message appears after about 4 seconds and disappears once data loads
- [ ] Refreshing `/projects` directly does not give a 404
- [ ] The browser console shows no errors, and `/api` requests go to the backend URL above

## 4. Main user journey

Use the demo accounts from the README.

- [ ] Log in as the demo owner
- [ ] Open the demo project: the task board and Project Analytics both appear
- [ ] Move a task to Done: completion rate and contribution update without a page reload
- [ ] Move it back: the numbers return to their earlier values
- [ ] My Applicants shows the pending application from the demo applicant
- [ ] The owner's profile shows task counts under Team Contributions
- [ ] Log in as the demo applicant: the demo project's task board and analytics are locked
- [ ] Log out

## Before a presentation

- [ ] Re-run `npm run seed` so the demo dates fall within the 8-week velocity chart
- [ ] Open the site a few minutes early so the backend is awake
