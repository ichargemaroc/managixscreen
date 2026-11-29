import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

const navigate = vi.fn();

const SCREENS = [
  { id: "a1", name: "TV SALLE", status: "online", groupId: null, playlistId: null },
  { id: "b2", name: "TV TERRASSE", status: "offline", groupId: "g1", playlistId: null },
];
const GROUPS = [{ id: "g1", name: "Vitrines", location: "" }];

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({
    ...options,
    useSearch: () => ({}),
    useParams: () => ({}),
  }),
  Link: ({ to, className, children }: { to: string; className?: string; children: ReactNode }) => (
    <a href={to} className={className} onClick={(event) => event.preventDefault()}>{children}</a>
  ),
  useNavigate: () => navigate,
}));

vi.mock("@/lib/store", () => ({
  useStore: () => ({ screens: SCREENS, groups: GROUPS, media: [], playlists: [] }),
}));

vi.mock("@/components/app-shell", () => ({
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

vi.mock("@/components/screen-monitoring", () => ({
  ScreenMonitoring: () => null,
}));

import { Dashboard } from "@/routes/_authenticated/index";

afterEach(() => {
  cleanup();
  navigate.mockClear();
});

it("shows the fleet health block on the dashboard", () => {
  render(<Dashboard />);
  expect(screen.getByText("État & santé du parc")).toBeTruthy();
  expect(screen.getByText("Répartition par groupe")).toBeTruthy();
});

it("opens the screen list of the clicked group", () => {
  render(<Dashboard />);
  fireEvent.click(screen.getByRole("button", { name: /Vitrines/ }));
  expect(navigate).toHaveBeenCalledWith({ to: "/screens", search: { group: "g1" } });
});

it("opens every screen when the all-groups entry is clicked", () => {
  render(<Dashboard />);
  fireEvent.click(screen.getByRole("button", { name: /Tous les groupes/ }));
  expect(navigate).toHaveBeenCalledWith({ to: "/screens", search: {} });
});
