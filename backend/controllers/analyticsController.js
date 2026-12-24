const mongoose = require("mongoose");

const Project = require("../models/Project");
const Task = require("../models/Task");
const User = require("../models/User");

const VELOCITY_WEEKS = 8;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// Monday 00:00 UTC, matching $dateTrunc with startOfWeek "monday"
const startOfWeek = (date) => {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d;
};

const roundTo1 = (n) => Math.round(n * 10) / 10;

const countWhen = (status) => ({
  $sum: { $cond: [{ $eq: ["$status", status] }, 1, 0] },
});

const buildAnalyticsPipeline = (projectId, since) => [
  { $match: { project: projectId } },
  {
    // Tasks finished before completedAt existed fall back to their last update
    $addFields: {
      finishedAt: {
        $cond: [
          { $eq: ["$status", "done"] },
          { $ifNull: ["$completedAt", "$updatedAt"] },
          null,
        ],
      },
    },
  },
  {
    $facet: {
      summary: [
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            todo: countWhen("todo"),
            inProgress: countWhen("inprogress"),
            done: countWhen("done"),
          },
        },
      ],
      velocity: [
        { $match: { finishedAt: { $gte: since } } },
        {
          $group: {
            _id: {
              $dateTrunc: { date: "$finishedAt", unit: "week", startOfWeek: "monday" },
            },
            completed: { $sum: 1 },
          },
        },
      ],
      created: [{ $group: { _id: "$createdBy", count: { $sum: 1 } } }],
      completed: [
        { $match: { status: "done" } },
        { $group: { _id: { $ifNull: ["$completedBy", null] }, count: { $sum: 1 } } },
      ],
    },
  },
];

const getProjectAnalytics = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id))
    return res.status(400).json({ message: "Invalid project ID" });

  const project = await Project.findById(id);
  if (!project) return res.status(404).json({ message: "Project not found" });

  const teamIds = [...new Set([project.owner, ...project.members].map(String))];
  if (!teamIds.includes(req.user._id.toString()))
    return res.status(403).json({ message: "Not authorized" });

  const currentWeek = startOfWeek(new Date());
  const firstWeek = new Date(currentWeek.getTime() - (VELOCITY_WEEKS - 1) * WEEK_MS);

  const [facets] = await Task.aggregate(buildAnalyticsPipeline(project._id, firstWeek));

  const { total = 0, todo = 0, inProgress = 0, done = 0 } = facets.summary[0] || {};

  // $group returns only weeks with completions; fill the gaps with zeroes
  const completedByWeek = new Map(
    facets.velocity.map((w) => [w._id.getTime(), w.completed])
  );
  const weekly = Array.from({ length: VELOCITY_WEEKS }, (_, i) => {
    const weekStart = new Date(firstWeek.getTime() + i * WEEK_MS);
    return {
      weekStart: weekStart.toISOString().slice(0, 10),
      completed: completedByWeek.get(weekStart.getTime()) || 0,
    };
  });

  // A project younger than the window is averaged over its own lifetime only
  const projectAge =
    Math.round((currentWeek - startOfWeek(project.createdAt)) / WEEK_MS) + 1;
  const weeksCounted = Math.min(VELOCITY_WEEKS, Math.max(1, projectAge));
  const completedInWindow = weekly.reduce((sum, w) => sum + w.completed, 0);

  const createdBy = new Map(facets.created.map((c) => [String(c._id), c.count]));
  const completedBy = new Map(facets.completed.map((c) => [String(c._id), c.count]));
  const unattributedCompleted = completedBy.get("null") || 0;
  completedBy.delete("null");

  // Whole team (including members with no activity), plus anyone else with activity
  const memberIds = [...new Set([...teamIds, ...createdBy.keys(), ...completedBy.keys()])];
  const users = await User.find({ _id: { $in: memberIds } }).select("name");
  const names = new Map(users.map((u) => [u._id.toString(), u.name]));

  const contributions = memberIds
    .map((userId) => {
      const completed = completedBy.get(userId) || 0;
      return {
        userId,
        name: names.get(userId) || "Deleted user",
        role: userId === project.owner.toString() ? "owner" : "member",
        created: createdBy.get(userId) || 0,
        completed,
        share: done ? roundTo1((completed / done) * 100) : 0,
      };
    })
    .sort(
      (a, b) =>
        b.completed - a.completed || b.created - a.created || a.name.localeCompare(b.name)
    );

  res.json({
    projectId: project._id,
    summary: {
      total,
      todo,
      inProgress,
      done,
      completionRate: total ? roundTo1((done / total) * 100) : 0,
    },
    velocity: {
      averagePerWeek: roundTo1(completedInWindow / weeksCounted),
      weeksCounted,
      weekly,
    },
    contributions,
    unattributedCompleted,
  });
};

module.exports = { getProjectAnalytics };
