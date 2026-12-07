import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Monitor, Wifi, WifiOff, Image, Film, ListVideo, CreditCard } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { ScreenMonitoring } from "@/components/screen-monitoring";
import { ScreenHealthChart } from "@/components/screen-health-chart";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { title: "Tableau de bord — ScreenFlow" },
    { name: "description", content: "Vue d'ensemble de vos écrans, médias et playlists." },
    { property: "og:title", content: "Tableau de bord — ScreenFlow" },
    { property: "og:description", content: "Vue d'ensemble de vos écrans, médias et playlists." },
  ] }),
  component: Dashboard,
});

export function Dashboard() {
  const { screens, media, playlists, groups } = useStore();
  const navigate = useNavigate();
  const openGroup = (id: string) => navigate({ to: "/screens", search: id === "all" ? {} : { group: id } });
  const activeIds = new Set(screens.map((s) => s.playlistId).filter(Boolean));
  const stats = [
    { label: "TV totales", value: screens.length, icon: Monitor, tone: "bg-accent text-accent-foreground" },
    { label: "En ligne", value: screens.filter((s) => s.status === "online").length, icon: Wifi, tone: "bg-success/15 text-success" },
    { label: "Hors ligne", value: screens.filter((s) => s.status !== "online").length, icon: WifiOff, tone: "bg-muted text-muted-foreground" },
    { label: "Photos", value: media.filter((m) => m.type === "image").length, icon: Image, tone: "bg-secondary text-secondary-foreground" },
    { label: "Vidéos", value: media.filter((m) => m.type === "video").length, icon: Film, tone: "bg-warning/15 text-foreground" },
    { label: "Playlists actives", value: playlists.filter((p) => activeIds.has(p.id)).length, icon: ListVideo, tone: "bg-accent text-accent-foreground" },
  ];
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Tableau de bord" description="Vos TV, vos contenus et l’essentiel de votre activité." action={<div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/subscription"><CreditCard /> Abonnement</Link></Button><Button asChild><Link to="/screens" search={{ new: "1" }}><Monitor /> Connecter une TV</Link></Button></div>} />
      <div className="grid grid-cols-2 gap-x-6 gap-y-5 border-b pb-6 md:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-3 md:block">
            <div className={`flex size-10 shrink-0 items-center justify-center rounded-full md:mb-3 md:size-12 ${s.tone}`}><s.icon className="size-5 md:size-6" /></div>
            <div><p className="text-xs text-muted-foreground md:text-sm">{s.label}</p><p className="mt-1 font-display text-2xl font-normal tabular-nums md:text-3xl">{s.value}</p></div>
          </div>
        ))}
      </div>
      <section className="mt-8" aria-labelledby="dashboard-monitoring-title">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 id="dashboard-monitoring-title" className="text-lg font-medium">Vos téléviseurs</h2><Button asChild variant="ghost" size="sm"><Link to="/screens">Gérer les écrans</Link></Button></div>
        <ScreenMonitoring showSummary={false} visual />
      </section>
      <div className="mt-10">
        <ScreenHealthChart screens={screens} groups={groups} filter="all" onFilter={openGroup} />
      </div>
    </div>
  );
}
