import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

const SCREENS = [
  { id: 'a1', name: 'TV TERASSE', status: 'online' },
  { id: 'b2', name: 'TV SALLE', status: 'offline' },
];
const GROUPS = [{ id: 'g1', name: 'Vitrines' }];

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, params, search, className, onClick, children, ...props }: { to: string; params?: Record<string, string>; search?: Record<string, string>; className?: string; onClick?: () => void; children: ReactNode; 'aria-expanded'?: boolean }) => {
    const href = params
      ? Object.entries(params).reduce((u, [k, v]) => u.replace(`$${k}`, v), to)
      : search && Object.keys(search).length
        ? `${to}?${new URLSearchParams(search).toString()}`
        : to;
    return <a href={href} className={className} onClick={onClick} aria-expanded={props['aria-expanded']}>{children}</a>;
  },
  useRouterState: (opts: { select: (state: { location: { pathname: string; search: Record<string, string> } }) => unknown }) =>
    opts.select({ location: { pathname: '/screens', search: {} } }),
}));

vi.mock('@/components/ui/sidebar', () => {
  const pass = ({ children }: { children: ReactNode }) => <>{children}</>;
  return {
    Sidebar: pass,
    SidebarContent: pass,
    SidebarFooter: pass,
    SidebarGroup: pass,
    SidebarGroupContent: pass,
    SidebarHeader: pass,
    SidebarInset: pass,
    SidebarMenu: ({ children }: { children: ReactNode }) => <ul>{children}</ul>,
    SidebarMenuItem: ({ children }: { children: ReactNode }) => <li>{children}</li>,
    SidebarMenuButton: ({ children, asChild, ...props }: { children: ReactNode; asChild?: boolean; 'aria-label'?: string; 'aria-expanded'?: boolean; onClick?: () => void }) => asChild ? <>{children}</> : (
      <button type="button" aria-label={props['aria-label']} aria-expanded={props['aria-expanded']} onClick={props.onClick}>{children}</button>
    ),
    SidebarProvider: pass,
    SidebarTrigger: () => null,
    useSidebar: () => ({ setOpenMobile: vi.fn() }),
  };
});

const mockData = { screens: SCREENS, groups: GROUPS };
vi.mock('@/lib/store', () => ({
  usePlatformAdmin: () => ({ data: false }),
  useStore: () => ({ screens: mockData.screens, groups: mockData.groups }),
}));

vi.mock('@/components/theme-toggle', () => ({ ThemeToggle: () => null }));
vi.mock('@/components/sign-out-button', () => ({ SignOutButton: () => null }));

import { NavLinks } from '@/components/app-shell';

afterEach(() => {
  cleanup();
  mockData.screens = SCREENS;
  mockData.groups = GROUPS;
});

const renderMenu = () => render(<NavLinks currentUrl="/screens" path="/screens" onNavigate={vi.fn()} />);
const accordionHeader = () => screen.getByRole('button', { name: /liste des téléviseurs/i });
const groupsHeader = () => screen.getByRole('button', { name: /liste des groupes/i });
const groupsHeaderLink = () => screen.getAllByText('Groupes').find((el) => el.closest('a'))?.closest('a');
const cardOf = (el: Element) => el.closest('div.overflow-hidden');
const tvRows = () => screen.queryAllByText(/TV (TERASSE|SALLE)/).filter((el) => el.closest('a'));
const groupRows = () => screen.queryAllByText('Vitrines').filter((el) => el.closest('a'));

it('keeps the screen list closed until the accordion is opened', () => {
  renderMenu();
  const header = accordionHeader();
  expect(header.getAttribute('aria-expanded')).toBe('false');
  expect(tvRows()).toHaveLength(0);

  fireEvent.click(header);
  expect(header.getAttribute('aria-expanded')).toBe('true');
  expect(tvRows()).toHaveLength(2);

  fireEvent.click(header);
  expect(header.getAttribute('aria-expanded')).toBe('false');
  expect(tvRows()).toHaveLength(0);
});

it('keeps the group list closed until the accordion is opened', () => {
  renderMenu();
  const header = groupsHeader();
  expect(header.getAttribute('aria-expanded')).toBe('false');
  expect(groupRows()).toHaveLength(0);

  fireEvent.click(header);
  expect(header.getAttribute('aria-expanded')).toBe('true');
  expect(groupRows()).toHaveLength(1);

  fireEvent.click(header);
  expect(header.getAttribute('aria-expanded')).toBe('false');
  expect(groupRows()).toHaveLength(0);
});

it('closing the group list when the screen list is opened, and the other way round', () => {
  renderMenu();
  const tvHeader = accordionHeader();
  const groupHeader = groupsHeader();

  fireEvent.click(tvHeader);
  expect(tvHeader.getAttribute('aria-expanded')).toBe('true');
  expect(groupHeader.getAttribute('aria-expanded')).toBe('false');
  expect(groupRows()).toHaveLength(0);

  fireEvent.click(groupHeader);
  expect(groupHeader.getAttribute('aria-expanded')).toBe('true');
  expect(tvHeader.getAttribute('aria-expanded')).toBe('false');
  expect(tvRows()).toHaveLength(0);

  fireEvent.click(tvHeader);
  expect(tvHeader.getAttribute('aria-expanded')).toBe('true');
  expect(groupHeader.getAttribute('aria-expanded')).toBe('false');
});

it('gives the group accordion the same card style as the screen accordion', () => {
  renderMenu();
  expect(cardOf(groupsHeader())?.className).toBe(cardOf(accordionHeader())?.className);
  expect(groupsHeaderLink()?.className).toBe(accordionHeader().className);
});

it('lists every screen one by one once the accordion is open', () => {
  renderMenu();
  fireEvent.click(accordionHeader());
  for (const tv of SCREENS) {
    const row = screen.getAllByText(tv.name).find((el) => el.closest('a'));
    expect(row, `missing submenu row for ${tv.name}`).toBeTruthy();
    expect(row?.closest('a')?.getAttribute('href')).toBe(`/screens/${tv.id}`);
    expect(row?.closest('a')?.querySelector('svg'), `missing tv icon for ${tv.name}`).toBeTruthy();
  }
});

it('lists every group as a clickable row that opens that group', () => {
  renderMenu();
  fireEvent.click(groupsHeader());
  const row = groupRows()[0];
  expect(row, 'missing submenu row for the group').toBeTruthy();
  expect(row?.closest('a')?.getAttribute('href')).toBe('/groups?g=g1&edit=1');
});

it('keeps a link to the groups page on the Groupes card', () => {
  renderMenu();
  expect(groupsHeaderLink()?.getAttribute('href')).toBe('/groups');
});

it('puts "Nouveau groupe" first in the opened group list', () => {
  renderMenu();
  fireEvent.click(groupsHeader());
  const rows = screen
    .getAllByText(/Nouveau groupe|Vitrines/)
    .filter((el) => el.closest('a'));
  expect(rows).toHaveLength(2);
  expect(rows[0]?.textContent).toContain('Nouveau groupe');
  expect(rows[0]?.closest('a')?.getAttribute('href')).toBe('/groups?new=1');
});

it('puts "Ajouter une TV" first in the opened screen list', () => {
  renderMenu();
  fireEvent.click(accordionHeader());
  const rows = screen
    .getAllByText(/Ajouter une TV|TV (TERASSE|SALLE)/)
    .filter((el) => el.closest('a'));
  expect(rows).toHaveLength(3);
  expect(rows[0]?.textContent).toContain('Ajouter une TV');
  expect(rows[0]?.closest('a')?.getAttribute('href')).toBe('/screens?new=1');
});

it('opens the Écrans submenu only on click, never on hover', () => {
  render(
    <NavLinks currentUrl="/media" path="/media" onNavigate={vi.fn()} />,
  );
  const label = screen.getAllByText('Écrans')[0];
  const row = label?.closest('a');
  if (!row) throw new Error('Écrans link is missing');
  expect(row.getAttribute('aria-expanded')).toBe('false');

  fireEvent.pointerEnter(row.parentElement ?? row);
  expect(row.getAttribute('aria-expanded')).toBe('false');
  expect(tvRows()).toHaveLength(0);

  fireEvent.click(row);
  expect(row.getAttribute('aria-expanded')).toBe('true');
});

it('lists Médiathèque before Playlists in the menu', () => {
  renderMenu();
  const media = screen.getAllByText('Médiathèque')[0]?.closest('a');
  const playlists = screen.getAllByText('Playlists')[0]?.closest('a');
  if (!media || !playlists) throw new Error('Médiathèque or Playlists link is missing');
  const all = Array.from(document.querySelectorAll('a'));
  expect(all.indexOf(media)).toBeLessThan(all.indexOf(playlists));
});

it('puts Médiathèque directly below Tableau de bord in the menu', () => {
  renderMenu();
  const dashboard = screen.getAllByText('Tableau de bord')[0]?.closest('a');
  const media = screen.getAllByText('Médiathèque')[0]?.closest('a');
  if (!dashboard || !media) throw new Error('Tableau de bord or Médiathèque link is missing');
  const all = Array.from(document.querySelectorAll('a'));
  expect(all.indexOf(media)).toBe(all.indexOf(dashboard) + 1);
});

it('closes the Écrans submenu and restores its plain color when another button is clicked', () => {
  render(<NavLinks currentUrl="/media" path="/media" onNavigate={vi.fn()} />);
  const row = screen.getAllByText('Écrans')[0]?.closest('a');
  if (!row) throw new Error('Écrans link is missing');
  const wrapper = row.parentElement?.parentElement;
  if (!wrapper) throw new Error('Écrans wrapper is missing');
  expect(wrapper.className).not.toContain('bg-accent');

  fireEvent.click(row);
  expect(row.getAttribute('aria-expanded')).toBe('true');
  expect(wrapper.className).toContain('bg-accent');

  const playlists = screen.getByText('Playlists')?.closest('a');
  if (!playlists) throw new Error('Playlists link is missing');
  fireEvent.click(playlists);

  expect(row.getAttribute('aria-expanded')).toBe('false');
  expect(wrapper.className).not.toContain('bg-accent');
});

it('opens the screens page from the Écrans row', () => {
  renderMenu();
  const row = screen.getAllByText('Écrans')[0];
  expect(row?.closest('a')?.getAttribute('href')).toBe('/screens');
});

it('keeps the Téléviseurs and Groupes cards visible with no screen and no group', () => {
  mockData.screens = [];
  mockData.groups = [];
  renderMenu();
  expect(accordionHeader()).toBeTruthy();
  expect(groupsHeader()).toBeTruthy();
  fireEvent.click(accordionHeader());
  expect(screen.getByText('Ajouter une TV').closest('a')?.getAttribute('href')).toBe('/screens?new=1');
  fireEvent.click(groupsHeader());
  expect(screen.getByText('Nouveau groupe').closest('a')?.getAttribute('href')).toBe('/groups?new=1');
});

it('puts the screen accordion where the Écrans card used to be, above Groupes', () => {
  renderMenu();
  const header = accordionHeader();
  const groupHeader = groupsHeader();
  // Groupes must come after the accordion header, i.e. the accordion took the first slot.
  expect(header.compareDocumentPosition(groupHeader) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  // The duplicated "Écrans" card is gone: only the menu row itself is named Écrans.
  expect(screen.getAllByText('Écrans')).toHaveLength(1);
});
