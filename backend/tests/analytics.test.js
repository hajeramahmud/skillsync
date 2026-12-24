// Runs the real aggregation pipelines against an in-memory MongoDB.
// The first run downloads a MongoDB binary, hence the long setup timeout.
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server-core");

const Project = require("../models/Project");
const Task = require("../models/Task");
const User = require("../models/User");

process.env.JWT_SECRET = "test-secret";

const app = express();
app.use(express.json());
app.use("/api/projects", require("../routes/analyticsRoutes"));
app.use("/api/tasks", require("../routes/taskRoutes").taskRouter);

const DAY = 24 * 60 * 60 * 1000;
const auth = (user) => `Bearer ${jwt.sign({ id: user._id }, process.env.JWT_SECRET)}`;
const analytics = (id, user) =>
  request(app).get(`/api/projects/${id}/analytics`).set("Authorization", auth(user));

let mongod, owner, member, idle, outsider, project;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  // Jest cannot run the import("os") the MongoDB driver uses by default
  await mongoose.connect(mongod.getUri(), {
    runtimeAdapters: { os: require("os") },
    serverSelectionTimeoutMS: 5000,
  });
}, 300000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod?.stop();
});

beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  [owner, member, idle, outsider] = await User.create(
    ["Owner", "Member", "Idle", "Outsider"].map((name) => ({
      name,
      email: `${name}@example.com`,
      password: "x",
    }))
  );
  project = await Project.create({
    title: "P",
    description: "D",
    owner: owner._id,
    members: [member._id, idle._id],
    createdAt: new Date(Date.now() - 365 * DAY),
  });
});

const addTask = (fields) =>
  Task.create({ title: "T", project: project._id, createdBy: owner._id, ...fields });

describe("GET /api/projects/:id/analytics", () => {
  test("computes completion rate, velocity and contributions", async () => {
    const now = new Date();
    await addTask({ status: "done", completedBy: member._id, completedAt: now });
    await addTask({ status: "done", completedBy: member._id, completedAt: now });
    await addTask({
      status: "done",
      completedBy: owner._id,
      completedAt: new Date(now - 14 * DAY),
    });
    // Outside the 8-week window: counts towards completion, not velocity
    await addTask({
      status: "done",
      completedBy: owner._id,
      completedAt: new Date(now - 100 * DAY),
    });
    await addTask({ status: "inprogress", createdBy: member._id });
    await addTask({ status: "todo" });

    const other = await Project.create({ title: "O", description: "D", owner: owner._id });
    await addTask({ project: other._id, status: "done", completedBy: owner._id, completedAt: now });

    const { status, body } = await analytics(project._id, member);

    expect(status).toBe(200);
    expect(body.summary).toEqual({
      total: 6, todo: 1, inProgress: 1, done: 4, completionRate: 66.7,
    });
    expect(body.velocity.weekly).toHaveLength(8);
    expect(body.velocity.weekly.map((w) => w.completed)).toEqual([0, 0, 0, 0, 0, 1, 0, 2]);
    expect(body.velocity.averagePerWeek).toBe(0.4);
    expect(
      body.contributions.map(({ name, role, created, completed, share }) => [
        name, role, created, completed, share,
      ])
    ).toEqual([
      ["Owner", "owner", 5, 2, 50],
      ["Member", "member", 1, 2, 50],
      ["Idle", "member", 0, 0, 0],
    ]);
    expect(body.unattributedCompleted).toBe(0);
  });

  test("returns zeroes for a project without tasks", async () => {
    const { status, body } = await analytics(project._id, owner);
    expect(status).toBe(200);
    expect(body.summary).toEqual({
      total: 0, todo: 0, inProgress: 0, done: 0, completionRate: 0,
    });
    expect(body.velocity.averagePerWeek).toBe(0);
    expect(body.contributions).toHaveLength(3);
  });

  test("averages velocity over the lifetime of a young project", async () => {
    const young = await Project.create({ title: "Y", description: "D", owner: owner._id });
    await addTask({ project: young._id, status: "done", completedBy: owner._id, completedAt: new Date() });
    const { body } = await analytics(young._id, owner);
    expect(body.velocity.weeksCounted).toBe(1);
    expect(body.velocity.averagePerWeek).toBe(1);
  });

  test("handles tasks completed before completedAt/completedBy existed", async () => {
    await Task.collection.insertOne({
      title: "Legacy",
      status: "done",
      project: project._id,
      createdBy: owner._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const { body } = await analytics(project._id, owner);
    expect(body.unattributedCompleted).toBe(1);
    expect(body.velocity.weekly[7].completed).toBe(1);
    expect(body.contributions.every((c) => c.completed === 0)).toBe(true);
  });

  test("rejects bad ids, missing projects, outsiders and bad tokens", async () => {
    expect((await analytics("nope", owner)).status).toBe(400);
    expect((await analytics(new mongoose.Types.ObjectId(), owner)).status).toBe(404);
    expect((await analytics(project._id, outsider)).status).toBe(403);

    const url = `/api/projects/${project._id}/analytics`;
    expect((await request(app).get(url)).status).toBe(401);
    expect((await request(app).get(url).set("Authorization", "Bearer bad")).status).toBe(401);
    expect((await analytics(project._id, { _id: new mongoose.Types.ObjectId() })).status).toBe(401);
  });
});

test("moving a task to done records the completer; moving it back clears it", async () => {
  const task = await addTask({});
  const move = (status, user) =>
    request(app)
      .put(`/api/tasks/${task._id}/status`)
      .set("Authorization", auth(user))
      .send({ status });

  const done = await move("done", member);
  expect(done.body.completedBy).toBe(member._id.toString());
  expect(done.body.completedAt).toBeTruthy();
  expect(done.body.createdBy.name).toBe("Owner");

  // Re-sending "done" must not transfer credit
  expect((await move("done", owner)).body.completedBy).toBe(member._id.toString());

  const reopened = await move("inprogress", owner);
  expect(reopened.body.completedBy).toBeNull();
  expect(reopened.body.completedAt).toBeNull();
});
