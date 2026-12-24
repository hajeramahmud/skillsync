// Recommendation and leaderboard pipelines, run against a real MongoDB
const request = require("supertest");

const Project = require("../models/Project");
const { app, auth, createUser, useTestDatabase } = require("./helpers/testApp");

useTestDatabase();

test("recommendations rank matching students and leave out the team", async () => {
  const owner = await createUser("Owner", ["React", "Node.js", "MongoDB"]);
  const member = await createUser("Member", ["React"]);
  await createUser("OneSkill", ["React"]);
  await createUser("Exact", ["react", " NODE.JS ", "MongoDB"]);
  await createUser("ExtraSkill", ["React", "Node.js", "MongoDB", "Go"]);
  await createUser("NoMatch", ["Python"]);
  await createUser("NoSkills");
  const project = await Project.create({
    title: "P",
    description: "D",
    skillsNeeded: ["React", "Node.js", "MongoDB"],
    owner: owner._id,
    members: [member._id],
  });

  const res = await request(app)
    .get(`/api/projects/${project._id}/recommendations`)
    .set("Authorization", auth(owner));

  expect(res.status).toBe(200);
  expect(res.body.recommendations.map((r) => [r.name, r.score])).toEqual([
    ["Exact", 100],
    ["ExtraSkill", 75],
    ["OneSkill", 33],
  ]);
  expect(res.body.recommendations.every((r) => r.password === undefined)).toBe(true);
});

test("stats count skills, team sizes and active members", async () => {
  const [a, b] = [await createUser("Ayesha", ["React"]), await createUser("Bilal")];
  const base = { description: "D", owner: a._id };
  await Project.create([
    { ...base, title: "Big", skillsNeeded: ["React", "Go"], members: [a._id, b._id] },
    { ...base, title: "Small", skillsNeeded: ["React"], members: [b._id] },
  ]);

  const { status, body } = await request(app).get("/api/stats");

  expect(status).toBe(200);
  expect(body.totals).toEqual({ users: 2, projects: 2 });
  expect(body.topSkills).toEqual([
    { skill: "React", count: 2 },
    { skill: "Go", count: 1 },
  ]);
  expect(body.topProjects.map((p) => [p.title, p.memberCount, p.ownerName])).toEqual([
    ["Big", 2, "Ayesha"],
    ["Small", 1, "Ayesha"],
  ]);
  expect(body.topMembers.map((m) => [m.name, m.projectCount])).toEqual([
    ["Bilal", 2],
    ["Ayesha", 1],
  ]);
});
