import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";

const navigate = vi.hoisted(() => vi.fn());
const mocks = vi.hoisted(() => ({
  updateGroup: vi.fn(),
  addGroup: vi.fn(),
  deleteGroup: vi.fn(),
  setGroupMember: vi.fn(),
  refresh: vi.fn(),
}));
const search = vi.hoisted(() => ({ current: {} as Record<string, string> }));

const GROUPS = [{ id: "g1", name: "Vitrines", location: "Rivoli", screenIds: ["a1"], playlistId: null }];
const SCREENS = [
  { id: "a1", name: "TV SALLE" },
  { id: "b2", name: "TV TERRASSE" },
];

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({
    ...options,
    useSearch: () => search.current,
    useParams: () => ({}),
  }),
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
  useNavigate: () => navigate,
}));

vi.mock("@/lib/store", () => ({
  useStore: () => ({ groups: GROUPS, screens: SCREENS, refresh: mocks.refresh }),
  addGroup: mocks.addGroup,
  deleteGroup: mocks.deleteGroup,
  updateGroup: mocks.updateGroup,
  setGroupMember: mocks.setGroupMember,
}));

vi.mock("@/components/app-shell", () => ({
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
  EmptyState: () => null,
}));

// The popup is rendered through a portal by Radix; a plain passthrough keeps the
// assertions on the group actually being edited.
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open: boolean; children: ReactNode }) => (open ? <div role="dialog">{children}</div> : null),
  DialogContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
  DialogFooter: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ checked, onCheckedChange }: { checked: boolean; onCheckedChange: (value: boolean) => void }) => (
    <input type="checkbox" checked={checked} onChange={(event) => onCheckedChange(event.target.checked)} />
  ),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { Route } from "@/routes/_authenticated/groups";

// jsdom has no layout engine: the page scrolls the highlighted card into view.
Element.prototype.scrollIntoView = vi.fn();

// The mocked createFileRoute spreads the options, while the real router exposes the
// page through `components`; read whichever shape is present.
const route = Route as unknown as { components?: { component?: unknown }; component?: unknown };
const GroupsPage = (route.components?.component ?? route.component) as () => ReactElement;

afterEach(() => {
  cleanup();
  search.current = {};
  navigate.mockClear();
  mocks.updateGroup.mockReset();
  mocks.refresh.mockClear();
});

it("opens the management popup from the group card instead of a separate page", () => {
  render(<GroupsPage />);
  expect(screen.queryByRole("link", { name: "Gérer le groupe" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Gérer le groupe" }));

  const popup = screen.getByRole("dialog");
  expect(within(popup).getByText("Gérer le groupe")).toBeTruthy();
  expect((within(popup).getByLabelText("Nom") as HTMLInputElement).value).toBe("Vitrines");
  expect((within(popup).getByLabelText("Lieu") as HTMLInputElement).value).toBe("Rivoli");
});

it("lists every screen with the current members already checked", () => {
  render(<GroupsPage />);
  fireEvent.click(screen.getByRole("button", { name: "Gérer le groupe" }));

  const popup = screen.getByRole("dialog");
  const boxes = within(popup).getAllByRole("checkbox");
  expect(boxes.map((box) => (box as HTMLInputElement).checked)).toEqual([true, false]);
});

it("opens the popup from the deep link used by the sidebar", async () => {
  search.current = { g: "g1", edit: "1" };
  render(<GroupsPage />);

  await waitFor(() => expect(screen.getByRole("dialog")).toBeTruthy());
  expect((screen.getByLabelText("Nom") as HTMLInputElement).value).toBe("Vitrines");
});

it("saves the renamed group and closes the popup", async () => {
  render(<GroupsPage />);
  fireEvent.click(screen.getByRole("button", { name: "Gérer le groupe" }));

  fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Vitrines Rivoli" } });
  fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

  await waitFor(() => expect(mocks.updateGroup).toHaveBeenCalledWith("g1", "Vitrines Rivoli", "Rivoli"));
  expect(mocks.refresh).toHaveBeenCalled();
  expect(screen.queryByRole("dialog")).toBeNull();
});
