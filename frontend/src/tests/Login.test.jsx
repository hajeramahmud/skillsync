import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import Login from "../pages/Login";

vi.mock("axios");

const logIn = async () => {
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<p>Dashboard page</p>} />
      </Routes>
    </MemoryRouter>
  );
  await userEvent.type(screen.getByPlaceholderText("Email"), "sadia@example.com");
  await userEvent.type(screen.getByPlaceholderText("Password"), "secret");
  await userEvent.click(screen.getByRole("button", { name: "Login" }));
};

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
});

test("saves the token and opens the dashboard", async () => {
  axios.post.mockResolvedValue({ data: { token: "abc" } });
  await logIn();

  expect(await screen.findByText("Dashboard page")).toBeTruthy();
  expect(axios.post).toHaveBeenCalledWith("/api/auth/login", {
    email: "sadia@example.com",
    password: "secret",
  });
  expect(localStorage.getItem("token")).toBe("abc");
});

test("shows the server's error and stays on the page", async () => {
  axios.post.mockRejectedValue({
    response: { data: { message: "Invalid email or password" } },
  });
  await logIn();

  expect(await screen.findByText("Invalid email or password")).toBeTruthy();
  expect(localStorage.getItem("token")).toBeNull();
});
