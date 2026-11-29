import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

let providerOpen = false;
const onOpenChangeRef: { current: ((open: boolean) => void) | undefined } = { current: undefined };

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, ...props }: { children: ReactNode }) => <a {...props}>{children}</a>,
  useRouterState: (opts: { select: (s: { location: { pathname: string; search: Record<string, string> } }) => unknown }) =>
    opts.select({ location: { pathname: '/screens', search: {} } }),
}));

vi.mock('@/components/ui/sidebar', () => {
  const pass = ({ children }: { children: ReactNode }) => <>{children}</>;
  return {
    Sidebar: ({ children, onPointerEnter, onPointerLeave }: {
      children: ReactNode;
      onPointerEnter?: (e: { pointerType?: string }) => void;
      onPointerLeave?: (e: { pointerType?: string }) => void;
    }) => (
      <div data-testid="sidebar" onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
        {children}
      </div>
    ),
    SidebarContent: pass,
    SidebarFooter: pass,
    SidebarGroup: pass,
    SidebarGroupContent: pass,
    SidebarHeader: pass,
    SidebarInset: pass,
    SidebarMenu: ({ children }: { children: ReactNode }) => <ul>{children}</ul>,
    SidebarMenuItem: ({ children }: { children: ReactNode }) => <li>{children}</li>,
    SidebarMenuButton: ({ children }: { children: ReactNode }) => <>{children}</>,
    SidebarProvider: ({ children, open, onOpenChange }: {
      children: ReactNode;
      open?: boolean;
      onOpenChange?: (open: boolean) => void;
    }) => {
      providerOpen = open ?? false;
      onOpenChangeRef.current = onOpenChange;
      return <>{children}</>;
    },
    SidebarTrigger: () => <button type="button">Ouvrir ou fermer le menu</button>,
    useSidebar: () => ({ setOpenMobile: vi.fn() }),
  };
});

vi.mock('@/lib/store', () => ({
  usePlatformAdmin: () => ({ data: false }),
  useStore: () => ({ screens: [], groups: [] }),
}));
vi.mock('@/components/theme-toggle', () => ({ ThemeToggle: () => null }));
vi.mock('@/components/account-menu', () => ({ AccountMenu: () => null }));

import { AppShell } from '@/components/app-shell';

const mouse = { pointerType: 'mouse', relatedTarget: document.body };
const lockButton = () => screen.getByRole('button', { name: /Bloquer le menu ouvert|Débloquer le menu/i });
// React synthesises onPointerEnter/onPointerLeave from the over/out events.
const hoverIn = () => fireEvent.pointerOver(screen.getByTestId('sidebar'), mouse);
const hoverOut = () => fireEvent.pointerOut(screen.getByTestId('sidebar'), mouse);
// The deferred close runs in a timer, so its state update needs an act() flush.
const settle = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

beforeEach(() => {
  vi.useFakeTimers();
  providerOpen = false;
  onOpenChangeRef.current = undefined;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('opens the menu on hover and releases it once the pointer has left', () => {
  render(<AppShell>{<p>contenu</p>}</AppShell>);
  expect(providerOpen).toBe(false);

  hoverIn();
  expect(providerOpen).toBe(true);

  hoverOut();
  expect(providerOpen).toBe(true);
  settle(300);
  expect(providerOpen).toBe(false);
});

it('keeps the menu open after the lock icon is pressed, even when the pointer leaves', () => {
  render(<AppShell>{<p>contenu</p>}</AppShell>);
  hoverIn();

  fireEvent.click(lockButton());
  expect(lockButton().getAttribute('aria-pressed')).toBe('true');

  hoverOut();
  settle(500);
  expect(providerOpen).toBe(true);
});

it('releases a locked menu when the same icon is pressed again', () => {
  render(<AppShell>{<p>contenu</p>}</AppShell>);
  hoverIn();
  fireEvent.click(lockButton());
  hoverOut();
  settle(500);
  expect(providerOpen).toBe(true);

  fireEvent.click(lockButton());
  expect(lockButton().getAttribute('aria-pressed')).toBe('false');
  settle(500);
  expect(providerOpen).toBe(false);
});
