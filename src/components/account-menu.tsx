import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, CreditCard, LogOut, User, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";

const profileOptions = {
  queryKey: ["account-profile"],
  staleTime: 60_000,
  queryFn: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const email = user?.email ?? "";
    if (!user) return { email, fullName: "", org: "" };
    const { data } = await supabase
      .from("profiles")
      .select("full_name, org_name")
      .eq("id", user.id)
      .maybeSingle();
    return { email, fullName: data?.full_name ?? "", org: data?.org_name ?? "" };
  },
};

export function AccountMenu() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data } = useQuery(profileOptions);
  const email = data?.email ?? "";
  const fullName = data?.fullName ?? "";
  const org = data?.org ?? "";
  const label = fullName || email;
  const initial = (label || "S").trim().charAt(0).toUpperCase();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="h-11 shrink-0 gap-2 rounded-full border-border/70 bg-card/60 pl-1.5 pr-3 font-medium hover:bg-secondary"
          aria-label="Compte et déconnexion"
          title="Compte et déconnexion"
        >
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary/15 text-sm font-semibold text-primary">
              {initial}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-44 truncate text-sm sm:inline">{label}</span>
          <ChevronDown className="size-4 shrink-0 opacity-70" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 rounded-2xl">
        <DropdownMenuLabel className="flex min-w-0 items-center gap-3 py-3 font-normal">
          <Avatar className="size-10">
            <AvatarFallback className="bg-primary/15 font-semibold text-primary">{initial}</AvatarFallback>
          </Avatar>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-foreground">{label}</span>
            {org ? <span className="block truncate text-xs text-muted-foreground">{org}</span> : null}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/settings" className="flex items-center gap-2">
            <User className="size-4 shrink-0 opacity-70" />
            <span>Gestion du compte</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/subscription" className="flex items-center gap-2">
            <CreditCard className="size-4 shrink-0 opacity-70" />
            <span>Abonnement</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/team" className="flex items-center gap-2">
            <Users className="size-4 shrink-0 opacity-70" />
            <span>Équipe</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onSelect={() => void signOut()}
        >
          <LogOut className="size-4 shrink-0 opacity-70" />
          <span>Se déconnecter</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
