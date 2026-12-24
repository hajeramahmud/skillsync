const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server-core");

process.env.JWT_SECRET = "test-secret";

const app = require("../../app");
const User = require("../../models/User");

const auth = (user) => `Bearer ${jwt.sign({ id: user._id }, process.env.JWT_SECRET)}`;

const createUser = (name, skills = []) =>
  User.create({ name, email: `${name.toLowerCase()}@example.com`, password: "x", skills });

// Gives a test file its own real, temporary MongoDB, emptied before each test.
// The first run downloads a MongoDB binary, hence the long setup timeout.
const useTestDatabase = () => {
  let mongod;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    // Jest cannot run the import("os") the MongoDB driver uses by default
    await mongoose.connect(mongod.getUri(), {
      runtimeAdapters: { os: require("os") },
      serverSelectionTimeoutMS: 5000,
    });
  }, 300000);

  beforeEach(async () => {
    await mongoose.connection.dropDatabase();
    await User.init(); // dropping the database also drops the unique email index
    await User.createIndexes();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod?.stop();
  });
};

module.exports = { app, auth, createUser, useTestDatabase };
