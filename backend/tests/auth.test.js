const jwt = require("jsonwebtoken");
const request = require("supertest");

const User = require("../models/User");
const { app, useTestDatabase } = require("./helpers/testApp");

useTestDatabase();

const account = { name: "Sadia", email: "sadia@example.com", password: "correct-horse" };
const register = (body) => request(app).post("/api/auth/register").send(body);
const login = (body) => request(app).post("/api/auth/login").send(body);
const profile = (token) =>
  request(app).get("/api/users/profile").set("Authorization", `Bearer ${token}`);

describe("POST /api/auth/register", () => {
  test("creates the user, hashes the password and returns a working token", async () => {
    const res = await register(account);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: account.name, email: account.email });
    expect(res.body.password).toBeUndefined();

    const saved = await User.findOne({ email: account.email });
    expect(saved.password).not.toBe(account.password);

    const me = await profile(res.body.token);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe(account.email);
    expect(me.body.password).toBeUndefined();
  });

  test("rejects an email that is already used", async () => {
    await register(account);
    const res = await register({ ...account, name: "Someone else" });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Email already used");
    expect(await User.countDocuments()).toBe(1);
  });

  test.each(["name", "email", "password"])("rejects a missing %s", async (field) => {
    const res = await register({ ...account, [field]: "" });
    expect(res.status).toBe(400);
    expect(await User.countDocuments()).toBe(0);
  });
});

describe("POST /api/auth/login", () => {
  beforeEach(() => register(account));

  test("returns a working token for the right password", async () => {
    const res = await login(account);
    expect(res.status).toBe(200);
    expect((await profile(res.body.token)).status).toBe(200);
  });

  test("gives the same error for a wrong password and an unknown email", async () => {
    const wrongPassword = await login({ ...account, password: "wrong" });
    const unknownEmail = await login({ ...account, email: "nobody@example.com" });
    expect(wrongPassword.status).toBe(400);
    expect(unknownEmail.status).toBe(400);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  test("rejects missing fields and query objects", async () => {
    expect((await login({ email: account.email })).status).toBe(400);
    expect((await login({ email: { $gt: "" }, password: account.password })).status).toBe(400);
  });
});

describe("protect middleware", () => {
  test("rejects missing, invalid, expired and wrongly signed tokens", async () => {
    const { _id: id } = await User.create({ ...account });
    const expired = jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: -10 });
    const forged = jwt.sign({ id }, "another-secret");

    expect((await request(app).get("/api/users/profile")).status).toBe(401);
    expect((await profile("not-a-token")).status).toBe(401);
    expect((await profile(expired)).status).toBe(401);
    expect((await profile(forged)).status).toBe(401);
  });
});
