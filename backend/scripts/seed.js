// Creates (or resets) the demo accounts and demo project. Safe to re-run: it only
// touches the demo users and the demo owner's demo project.
//   npm run seed
require("dotenv").config({ quiet: true });
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const Application = require("../models/Application");
const Project = require("../models/Project");
const Task = require("../models/Task");
const User = require("../models/User");

const DEMO_PASSWORD = "SkillSync#Demo1";
const DEMO_PROJECT_TITLE = "Campus Event Finder (Demo)";
const DAY_MS = 24 * 60 * 60 * 1000;

const DEMO_USERS = [
  {
    name: "Demo Owner",
    email: "demo.owner@example.com",
    bio: "Demo account: owns the demo project.",
    skills: ["React", "Node.js"],
  },
  {
    name: "Demo Member",
    email: "demo.member@example.com",
    bio: "Demo account: member of the demo project.",
    skills: ["MongoDB", "Express"],
  },
  {
    name: "Demo Applicant",
    email: "demo.applicant@example.com",
    bio: "Demo account: has a pending application to the demo project.",
    skills: ["React", "Figma"],
  },
];

// [title, status, creator, completer, created N days ago, completed N days ago]
const DEMO_TASKS = [
  ["Write project proposal", "done", "owner", "owner", 48, 44],
  ["Design database schema", "done", "owner", "member", 45, 37],
  ["Set up Express server", "done", "member", "member", 40, 35],
  ["Build login page", "done", "owner", "owner", 36, 29],
  ["Event listing API", "done", "member", "member", 28, 21],
  ["Event listing page", "done", "owner", "owner", 24, 15],
  ["Search and filter events", "done", "member", "member", 18, 9],
  ["Add event reminders", "inprogress", "member", null, 10, null],
  ["Improve mobile layout", "inprogress", "owner", null, 6, null],
  ["Write user guide", "todo", "owner", null, 4, null],
];

const seedDemo = async () => {
  const password = await bcrypt.hash(DEMO_PASSWORD, 10);
  const [owner, member, applicant] = await Promise.all(
    DEMO_USERS.map((user) =>
      User.findOneAndUpdate(
        { email: user.email },
        { $set: { ...user, password } },
        { upsert: true, returnDocument: "after" }
      )
    )
  );
  const people = { owner, member };
  const daysAgo = (days) => new Date(Date.now() - days * DAY_MS);

  const project = await Project.findOneAndUpdate(
    { owner: owner._id, title: DEMO_PROJECT_TITLE },
    {
      $set: {
        description: "A web app that helps students discover and follow events on campus.",
        skillsNeeded: ["React", "Node.js", "MongoDB"],
        members: [member._id],
        createdAt: daysAgo(50),
      },
    },
    { upsert: true, returnDocument: "after", timestamps: false }
  );

  await Promise.all(
    [
      [member, "accepted"],
      [applicant, "pending"],
    ].map(([user, status]) =>
      Application.findOneAndUpdate(
        { project: project._id, applicant: user._id },
        { $set: { status } },
        { upsert: true }
      )
    )
  );

  await Task.deleteMany({ project: project._id });
  await Task.insertMany(
    DEMO_TASKS.map(([title, status, creator, completer, created, completed]) => ({
      title,
      status,
      project: project._id,
      createdBy: people[creator]._id,
      completedBy: completer ? people[completer]._id : null,
      completedAt: completer ? daysAgo(completed) : null,
      createdAt: daysAgo(created),
      updatedAt: daysAgo(completed ?? created),
    })),
    { timestamps: false }
  );

  return { project, users: { owner, member, applicant } };
};

const run = async () => {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set");
  await mongoose.connect(process.env.MONGO_URI);
  const { project } = await seedDemo();
  console.log(`Seeded "${project.title}" (${project._id}) in database "${mongoose.connection.name}"`);
  DEMO_USERS.forEach((u) => console.log(`  ${u.email} / ${DEMO_PASSWORD}`));
};

if (require.main === module) {
  run()
    .catch((err) => {
      console.error("Seeding failed:", err.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}

module.exports = { seedDemo, DEMO_PASSWORD, DEMO_USERS };
