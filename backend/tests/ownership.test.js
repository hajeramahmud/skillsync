const mongoose = require("mongoose");
const request = require("supertest");

const Application = require("../models/Application");
const Project = require("../models/Project");
const { app, auth, createUser, useTestDatabase } = require("./helpers/testApp");

useTestDatabase();

let owner, member, project;

beforeEach(async () => {
  owner = await createUser("Owner");
  member = await createUser("Member");
  project = await Project.create({
    title: "Original",
    description: "D",
    owner: owner._id,
    members: [member._id],
  });
});

const send = (method, path, user, body) => {
  const req = request(app)[method](path);
  if (user) req.set("Authorization", auth(user));
  return req.send(body);
};

describe.each([
  ["put", (id) => `/api/projects/${id}`],
  ["delete", (id) => `/api/projects/${id}`],
  ["get", (id) => `/api/projects/${id}/applications`],
])("requireProjectOwner on %s %p", (method, path) => {
  test("rejects a logged-out user with 401", async () => {
    expect((await send(method, path(project._id))).status).toBe(401);
  });

  test("rejects a team member who is not the owner with 403", async () => {
    const res = await send(method, path(project._id), member, { title: "Hacked" });
    expect(res.status).toBe(403);
    expect((await Project.findById(project._id)).title).toBe("Original");
  });

  test("returns 400 for a bad id and 404 for a missing project", async () => {
    expect((await send(method, path("nope"), owner)).status).toBe(400);
    expect((await send(method, path(new mongoose.Types.ObjectId()), owner)).status).toBe(404);
  });

  test("allows the owner", async () => {
    expect((await send(method, path(project._id), owner, { title: "New" })).status).toBe(200);
  });
});

test("the owner's update and delete are saved", async () => {
  await send("put", `/api/projects/${project._id}`, owner, { title: "New title" });
  expect((await Project.findById(project._id)).title).toBe("New title");

  await send("delete", `/api/projects/${project._id}`, owner);
  expect(await Project.findById(project._id)).toBeNull();
});

test("only the owner can accept an application", async () => {
  const applicant = await createUser("Applicant");
  const application = await Application.create({
    project: project._id,
    applicant: applicant._id,
  });
  const accept = (user) =>
    send("put", `/api/projects/status/${application._id}`, user, { status: "accepted" });
  const isMember = async () =>
    (await Project.findById(project._id)).members.some((m) => m.equals(applicant._id));

  expect((await accept(applicant)).status).toBe(403);
  expect(await isMember()).toBe(false);

  expect((await accept(owner)).status).toBe(200);
  expect(await isMember()).toBe(true);
});
