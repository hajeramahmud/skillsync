import { render, screen } from "@testing-library/react";
import axios from "axios";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import ProjectDetail from "../pages/ProjectDetail";

vi.mock("axios");
// Recharts needs a real layout engine; the numbers are covered by the backend tests
vi.mock("../components/ProjectAnalytics", () => ({ default: () => <p>Analytics panel</p> }));

const project = {
  _id: "p1",
  title: "Campus App",
  description: "D",
  skillsNeeded: ["React", "Go"],
  owner: { _id: "owner", name: "Owner" },
  members: [{ _id: "member", name: "Member" }],
};

const openAs = (userId, recommendations = []) => {
  if (userId) localStorage.setItem("token", `x.${btoa(JSON.stringify({ id: userId }))}.x`);
  axios.get.mockImplementation(async (url) => {
    if (url.endsWith("/recommendations")) return { data: { recommendations } };
    if (url.endsWith("/tasks")) return { data: [] };
    return { data: project };
  });
  render(
    <MemoryRouter initialEntries={["/projects/p1"]}>
      <Routes>
        <Route path="/projects/:id" element={<ProjectDetail />} />
      </Routes>
    </MemoryRouter>
  );
};

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
});

test("the owner sees suggested teammates, the task board and analytics", async () => {
  openAs("owner", [
    { userId: "u1", name: "Sadia", score: 50, matchedSkills: ["react"] },
  ]);

  expect((await screen.findByText("Sadia")).getAttribute("href")).toBe("/users/u1");
  expect(screen.getByText("50% match")).toBeTruthy();
  expect(screen.getByText("Matches: react")).toBeTruthy();
  expect(screen.getByText("Task Board")).toBeTruthy();
  expect(await screen.findByText("Analytics panel")).toBeTruthy();
});

test("the owner is told when nobody matches", async () => {
  openAs("owner");
  expect(await screen.findByText(/No students match/)).toBeTruthy();
});

test("a member sees the task board but not the suggestions", async () => {
  openAs("member");
  expect(await screen.findByText("Task Board")).toBeTruthy();
  expect(screen.queryByText("Suggested Teammates")).toBeNull();
});

test.each([
  ["another user", "stranger", /must be a member/],
  ["a logged-out visitor", null, /Log in and join/],
])("%s cannot see the task board", async (_, userId, message) => {
  openAs(userId);
  expect(await screen.findByText(message)).toBeTruthy();
  expect(screen.queryByText("Task Board")).toBeNull();
  expect(screen.queryByText("Suggested Teammates")).toBeNull();
});
