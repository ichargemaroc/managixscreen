import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";

const DATA = {
  mrr: 54800,
  total: 2,
  trials: 1,
  screens: 7,
  active: 1,
  past_due: 0,
  suspended: 0,
  currency: "MAD",
  settings: {
    currency: "MAD",
    annual_discount_percent: 15,
    grace_days: 7,
    trial_days: 14,
    trial_capacity: 2,
    trial_one_per_email: true,
  },
  clients: [
    {
      user_id: "u1",
      email: "karim.gharbi@me.com",
      full_name: "Karim Gharbi",
      org_name: "Carrion",
      plan_id: "p1",
      legacy_access: false,
      status: "active",
      trial_ends_at: null,
      used: 2,
      capacity: 2,
      complimentary_screens: 0,
      enforce_capacity: true,
      current_period_end: "2026-12-31T00:00:00.000Z",
    },
  ],
  plans: [
    { id: "p1", name: "Starter", capacity: 2, monthly_amount: 19900, published: true },
  ],
};

const REQUESTS = {
  requests: [
    {
      id: "r1",
      user_id: "u2",
      plan_id: "p2",
      status: "pending",
      note: "Nous voulons 5 écrans.",
      created_at: "2026-12-07T10:00:00.000Z",
      handled_at: null,
      plan_name: "Pro",
      plan_capacity: 5,
      plan_amount: 34900,
      email: "sara@exemple.ma",
      full_name: "Sara Alaoui",
      org_name: "Café Atlas",
    },
  ],
  total: 1,
  pending: 1,
};

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({ ...options }),
}));

vi.mock("@tanstack/react-query", () => ({
  useSuspenseQuery: () => ({ data: DATA }),
  useQuery: (options: { queryKey?: unknown[] } | undefined) =>
    options?.queryKey?.[0] === "plan-requests"
      ? { data: REQUESTS, error: null, isPending: false }
      : { data: null, error: null, isPending: true },
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock("@/lib/store", () => ({
  billingAdminOptions: () => ({ queryKey: ["billing-admin"], queryFn: async () => DATA }),
  billingClientOptions: () => ({ queryKey: ["billing-client"], queryFn: async () => null }),
  planRequestsOptions: () => ({ queryKey: ["plan-requests"], queryFn: async () => REQUESTS }),
  setPlanRequestState: vi.fn(),
  savePlan: vi.fn(),
  deletePlan: vi.fn(),
  saveBillingConfig: vi.fn(),
  setClientAccess: vi.fn(),
  saveTrialConfig: vi.fn(),
  grantClientAccess: vi.fn(),
}));

vi.mock("@/components/app-shell", () => ({
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

// Radix portals its dialogs; a passthrough keeps assertions on the rendered content.
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open: boolean; children: ReactNode }) => (open ? <div role="dialog">{children}</div> : null),
  DialogContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: ReactNode }) => <p>{children}</p>,
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { Route } from "@/routes/_authenticated/billing-admin";

// jsdom has no ResizeObserver, which Radix uses to measure a newly shown panel.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

const route = Route as unknown as { components?: { component?: unknown }; component?: unknown };
const AdminPage = (route.components?.component ?? route.component) as () => ReactElement;

afterEach(() => cleanup());

// Radix activates a tab when it receives focus, which is what a real click does.
function openTab(name: string) {
  const tab = screen.getByRole("tab", { name });
  fireEvent.focus(tab);
  fireEvent.click(tab);
}

it("splits administration into one tab per sub-category", () => {
  render(<AdminPage />);

  const tabs = screen.getByRole("tablist", { name: "Sections de l’administration" });
  expect(within(tabs).getAllByRole("tab").map((tab) => tab.textContent?.trim())).toEqual([
    "Clients",
    "Forfaits et tarifs",
    "Paramètres de facturation",
    "Essai gratuit",
    "Demandes de forfait",
    "Factures",
  ]);
});

it("shows only the client list on the first tab", () => {
  render(<AdminPage />);

  expect(screen.getByLabelText("Rechercher dans cette page")).toBeTruthy();
  expect(screen.getByText("Karim Gharbi")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Ajouter un palier" })).toBeNull();
  expect(screen.queryByLabelText("Devise (code ISO)")).toBeNull();
  expect(screen.queryByLabelText("Durée (jours)")).toBeNull();
});

it("opens the plan catalog from its own tab", () => {
  render(<AdminPage />);

  openTab("Forfaits et tarifs");

  expect(screen.getByRole("button", { name: "Ajouter un palier" })).toBeTruthy();
  expect(screen.getByText("Starter")).toBeTruthy();
  expect(screen.queryByLabelText("Rechercher dans cette page")).toBeNull();
});

it("opens the billing settings from its own tab", () => {
  render(<AdminPage />);

  openTab("Paramètres de facturation");

  expect((screen.getByLabelText("Devise (code ISO)") as HTMLInputElement).value).toBe("MAD");
  expect((screen.getByLabelText("Remise annuelle (%)") as HTMLInputElement).value).toBe("15");
  expect((screen.getByLabelText("Période de grâce (jours)") as HTMLInputElement).value).toBe("7");
  expect(screen.queryByLabelText("Rechercher dans cette page")).toBeNull();
});

it("opens the free-trial settings from its own tab", () => {
  render(<AdminPage />);

  openTab("Essai gratuit");

  expect((screen.getByLabelText("Durée (jours)") as HTMLInputElement).value).toBe("14");
  expect((screen.getByLabelText("Écrans maximum") as HTMLInputElement).value).toBe("2");
  expect(screen.queryByLabelText("Rechercher dans cette page")).toBeNull();
});

it("lists a pending plan request with the actions that move it forward", () => {
  render(<AdminPage />);

  openTab("Demandes de forfait");

  expect(screen.getByText("Sara Alaoui")).toBeTruthy();
  expect(screen.getByText("Pro")).toBeTruthy();
  expect(screen.getByText("En attente")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Marquer contacté" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Activer le forfait" })).toBeTruthy();
});

it("asks before attributing a plan to a requesting client", () => {
  render(<AdminPage />);

  openTab("Demandes de forfait");
  fireEvent.click(screen.getByRole("button", { name: "Activer le forfait" }));

  expect(screen.getByText(/Attribuer Pro \(5 écrans\) à ce compte \?/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Confirmer" })).toBeTruthy();
});
