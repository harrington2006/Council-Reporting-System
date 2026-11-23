import { Building2, ChevronDown, LogOut, Menu } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  ADMIN_ONLY,
  MODERATOR_OR_ADMIN,
  MODERATOR_OR_OFFICER_OR_ADMIN,
  RESIDENT_OR_ADMIN,
  RESIDENT_ONLY,
  ALL_ROLES,
} from "./auth/roleAccess";
import { useAuth } from "./auth/useAuth";
import type { Role } from "./types";

type NavItem = {
  path: string;
  label: string;
  roles: readonly Role[];
  residentLabel?: string; // label override for residents
};

// One list drives both the desktop bar and the mobile sheet.
const NAV_ITEMS: NavItem[] = [
  { path: "/issues", label: "Issues", roles: ALL_ROLES },
  { path: "/proposals", label: "Proposals", roles: RESIDENT_ONLY },
  { path: "/insights", label: "Insights", roles: ALL_ROLES },
  { path: "/rules", label: "Rules", roles: ALL_ROLES },
  { path: "/decisions", label: "Decisions", roles: ALL_ROLES },
  { path: "/moderation", label: "Moderation", roles: MODERATOR_OR_ADMIN },
  {
    path: "/duplicates",
    label: "Duplicates",
    roles: MODERATOR_OR_OFFICER_OR_ADMIN,
  },
  {
    path: "/appeals",
    label: "Appeals",
    residentLabel: "My appeals",
    roles: RESIDENT_OR_ADMIN,
  },
  { path: "/admin/users", label: "Admin", roles: ADMIN_ONLY },
];

const ROLE_LABELS: Record<Role, string> = {
  resident: "Resident",
  moderator: "Moderator",
  officer: "Council officer",
  admin: "Administrator",
};

// isActive handles the logic for determining if a navigation link is active. if active, it'll add css styles.
function isActive(path: string, pathname: string) {
  if (path === "/issues") {
    return pathname.startsWith("/issues") && pathname !== "/issues/new";
  }
  return pathname === path || pathname.startsWith(`${path}/`);
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const isResident = user.role === "resident";

  // Only render the nav items the user has access to
  const links = NAV_ITEMS.filter((item) => item.roles.includes(user.role)).map(
    (item) => ({
      ...item,
      label: isResident && item.residentLabel ? item.residentLabel : item.label,
      active: isActive(item.path, pathname),
    }),
  );

  // Navigate in the same update so RequireAuth never attaches a `from` to the next login.
  const handleLogout = () => {
    navigate("/login", { replace: true });
    logout();
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link
          to="/issues"
          className="flex shrink-0 items-center gap-2.5 font-semibold tracking-tight"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Building2 className="size-4" />
          </span>
          CIVICLENS
        </Link>

        {/* Desktop links */}
        <nav
          aria-label="Main"
          className="hidden flex-1 items-center gap-1 lg:flex"
        >
          {links.map(({ path, label, active }) => (
            <Link
              key={path}
              to={path}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {isResident && (
            <Link
              to="/issues/new"
              className={cn(
                buttonVariants({ size: "sm" }),
                "hidden sm:inline-flex",
              )}
            >
              Report an issue
            </Link>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "gap-2 px-2",
              )}
              aria-label="Account menu"
            >
              <Avatar className="size-7">
                <AvatarFallback className="text-xs font-medium">
                  {initials(user.name)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden max-w-32 truncate sm:block">
                {user.name}
              </span>
              <ChevronDown className="size-3.5 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex flex-col gap-1.5 font-normal">
                  <span className="font-medium text-foreground">
                    {user.name}
                  </span>
                  <Badge variant="secondary" className="w-fit">
                    {ROLE_LABELS[user.role]}
                  </Badge>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
          >
            <Menu />
          </Button>
        </div>
      </div>

      {/* Mobile links */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72">
          <SheetHeader>
            <SheetTitle>CIVICLENS</SheetTitle>
          </SheetHeader>
          <nav aria-label="Mobile" className="flex flex-col gap-1 px-2">
            {isResident && (
              <Link
                to="/issues/new"
                onClick={() => setMobileOpen(false)}
                className={cn(buttonVariants(), "mb-2")}
              >
                Report an issue
              </Link>
            )}
            {links.map(({ path, label, active }) => (
              <Link
                key={path}
                to={path}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-medium",
                  active
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/60",
                )}
              >
                {label}
              </Link>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
