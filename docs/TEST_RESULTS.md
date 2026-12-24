# Test Results

Output of a real run on 24 December 2026 (Windows 11, Node.js 24.0.2). Warnings and expected error logs are left out.

| Part | Tools | Result |
|---|---|---|
| Backend | Jest, Supertest | 50 of 50 passed |
| Frontend | Vitest, React Testing Library | 7 of 7 passed |

GitHub Actions runs the same tests on every push to `main`: https://github.com/hajeramahmud/skillsync/actions

## What is covered

| Area | Test file | Database |
|---|---|---|
| Register, login and token checks | `backend/tests/auth.test.js` | Real, temporary |
| Ownership-check middleware | `backend/tests/ownership.test.js` | Real, temporary |
| Recommendation and leaderboard aggregations | `backend/tests/aggregation.test.js` | Real, temporary |
| Analytics aggregation and demo data | `backend/tests/analytics.test.js` | Real, temporary |
| Recommendation endpoint edge cases | `backend/tests/recommendation.test.js` | Mocked |
| Skill-matching score | `backend/tests/skillMatcher.test.js` | Not needed |
| Login page | `frontend/src/tests/Login.test.jsx` | API mocked |
| Project page access and suggestions | `frontend/src/tests/ProjectDetail.test.jsx` | API mocked |

The task board is only partly covered, and the notification, endorsement and profile-editing features have no automated tests yet. The analytics charts are replaced with a placeholder in the frontend tests.

## Backend

`npm test -- --verbose` in `backend/`

```text
PASS tests/auth.test.js (6.407 s)
  POST /api/auth/register
    √ creates the user, hashes the password and returns a working token (594 ms)
    √ rejects an email that is already used (269 ms)
    √ rejects a missing name (56 ms)
    √ rejects a missing email (55 ms)
    √ rejects a missing password (50 ms)
  POST /api/auth/login
    √ returns a working token for the right password (482 ms)
    √ gives the same error for a wrong password and an unknown email (439 ms)
    √ rejects missing fields and query objects (274 ms)
  protect middleware
    √ rejects missing, invalid, expired and wrongly signed tokens (79 ms)

PASS tests/ownership.test.js
  √ the owner's update and delete are saved (101 ms)
  √ only the owner can accept an application (191 ms)
  requireProjectOwner on put [Function anonymous]
    √ rejects a logged-out user with 401 (256 ms)
    √ rejects a team member who is not the owner with 403 (119 ms)
    √ returns 400 for a bad id and 404 for a missing project (99 ms)
    √ allows the owner (105 ms)
  requireProjectOwner on delete [Function anonymous]
    √ rejects a logged-out user with 401 (76 ms)
    √ rejects a team member who is not the owner with 403 (91 ms)
    √ returns 400 for a bad id and 404 for a missing project (103 ms)
    √ allows the owner (94 ms)
  requireProjectOwner on get [Function anonymous]
    √ rejects a logged-out user with 401 (99 ms)
    √ rejects a team member who is not the owner with 403 (108 ms)
    √ returns 400 for a bad id and 404 for a missing project (98 ms)
    √ allows the owner (82 ms)

PASS tests/analytics.test.js
  √ moving a task to done records the completer; moving it back clears it (208 ms)
  √ user projects include that user's contribution (144 ms)
  √ demo seed is repeatable and leaves other data alone (739 ms)
  GET /api/projects/:id/analytics
    √ computes completion rate, velocity and contributions (343 ms)
    √ returns zeroes for a project without tasks (130 ms)
    √ averages velocity over the lifetime of a young project (121 ms)
    √ handles tasks completed before completedAt/completedBy existed (118 ms)
    √ rejects bad ids, missing projects, outsiders and bad tokens (138 ms)

PASS tests/aggregation.test.js
  √ recommendations rank matching students and leave out the team (330 ms)
  √ stats count skills, team sizes and active members (117 ms)

PASS tests/recommendation.test.js
  Project Recommendation API Tests
    √ should return ranked recommendations successfully (11 ms)
    √ should return 404 when project does not exist (5 ms)
    √ should return 400 for an invalid project ID (4 ms)
    √ should return an empty list when no candidates are available (5 ms)
    √ should sort candidates alphabetically when scores are equal (6 ms)
    √ should return empty recommendations when project has no required skills (6 ms)
    √ should return 500 when candidate aggregation fails (36 ms)
    √ should exclude project owner and existing members from candidates (5 ms)

PASS tests/skillMatcher.test.js
  Skill Matcher Unit Tests
    √ should normalize skills to lowercase and remove duplicates (3 ms)
    √ should calculate Jaccard similarity correctly
    √ should return zero when project has no required skills (1 ms)
    √ should return matched skills only (1 ms)
    √ should ignore non-string and empty skills
    √ should use empty arrays when skills are undefined (1 ms)
    √ should return zero when there are no common skills (1 ms)
    √ should return zero when both skill lists are empty (1 ms)
    √ should handle duplicate skills correctly (1 ms)

Test Suites: 6 passed, 6 total
Tests:       50 passed, 50 total
Time:        19.032 s, estimated 22 s
```

## Frontend

`npm test -- --reporter=verbose` in `frontend/`

```text
 ✓ src/tests/ProjectDetail.test.jsx > the owner sees suggested teammates, the task board and analytics 612ms
 ✓ src/tests/ProjectDetail.test.jsx > the owner is told when nobody matches 108ms
 ✓ src/tests/ProjectDetail.test.jsx > a member sees the task board but not the suggestions 49ms
 ✓ src/tests/ProjectDetail.test.jsx > another user cannot see the task board 60ms
 ✓ src/tests/ProjectDetail.test.jsx > a logged-out visitor cannot see the task board 46ms
 ✓ src/tests/Login.test.jsx > saves the token and opens the dashboard 1304ms
 ✓ src/tests/Login.test.jsx > shows the server's error and stays on the page 633ms
 Test Files  2 passed (2)
      Tests  7 passed (7)
   Duration  8.32s (transform 449ms, setup 0ms, collect 2.73s, tests 2.82s, environment 7.36s, prepare 685ms)
```
