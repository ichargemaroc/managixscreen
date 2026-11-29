import { createFileRoute, redirect } from "@tanstack/react-router";

// Group management is a popup on the Groups page: this legacy URL only forwards
// to it so old bookmarks and sidebar links still land on the right group.
export const Route = createFileRoute("/_authenticated/groups_/$groupId")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { title: "Groupes — ScreenFlow" },
    { name: "description", content: "Organisez vos écrans par groupes et par lieux." },
    { property: "og:title", content: "Groupes — ScreenFlow" },
    { property: "og:description", content: "Organisez vos écrans par groupes et par lieux." },
  ] }),
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/groups", search: { g: params.groupId, edit: "1" } });
  },
  component: () => null,
});
