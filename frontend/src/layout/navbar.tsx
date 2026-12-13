import {
  Building2,
  ChevronDown,
  CircleHelp,
  FilePlus2,
  FileText,
  Gavel,
  Lightbulb,
  ListTodo,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import ReportIssueDialog from "@/components/report-issue-dialog";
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
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "cn";
import {
  ADMIN_ONLY,
  MODERATOR_OR_ADMIN,
  MODERATOR_OR_OFFICER_OR_ADMIN,
  RESIDENT_OR_MODERATOR_OR_ADMIN,
  RESIDENT_ONLY,
  ALL_ROLES,
} from "@/lib/constants/roles";
import { ROLE_LABELS } from "@/lib/constants/roles";
import { useAuth } from "@/auth/use-auth";
import type { Role } from "@/types";

type NavItem = {
  path: string;
  label: string;
  icon: typeof ListTodo;
  roles: readonly Role[];
  residentLabel?: string; // label override for residents
};

// One list drives both the desktop bar and the mobile sheet.
const NAV_ITEMS: NavItem[] = [
  { path: "/issues", label: "Issues", icon: ListTodo, roles: ALL_ROLES },
  {
    path: "/proposals",
    label: "Proposals",
    icon: FileText,
    roles: RESIDENT_ONLY,
  },
  { path: "/insights", label: "Insights", icon: Lightbulb, roles: ALL_ROLES },
  { path: "/rules", label: "Rules", icon: FileText, roles: ALL_ROLES },
  {
    path: "/moderation",
    label: "Moderation",
    icon: ShieldCheck,
    roles: MODERATOR_OR_ADMIN,
  },
  {
    path: "/duplicates",
    label: "Duplicates",
    icon: CircleHelp,
    roles: MODERATOR_OR_OFFICER_OR_ADMIN,
  },
  {
    path: "/appeals",
    label: "Appeals",
    icon: Gavel,
    residentLabel: "My appeals",
    roles: RESIDENT_OR_MODERATOR_OR_ADMIN,
  },
  { path: "/admin/users", label: "Admin", icon: Users, roles: ADMIN_ONLY },
];

// isActive handles the logic for determining if a navigation link is active. if active, it'll add css styles.
function isActive(path: string, pathname: string) {
  if (path === "/issues") {
    return pathname.startsWith("/issues");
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
  const [reportOpen, setReportOpen] = useState(false);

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
      <div className="mx-auto flex h-16 max-w-360 items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link
          to="/issues"
          aria-label="Civiclens home"
          className="flex shrink-0 items-center gap-2.5 text-foreground"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Building2 className="size-5" />
          </span>
          <span className="text-[17px] font-semibold tracking-tight">
            Civiclens
          </span>
        </Link>

        {/* Desktop links */}
        <nav
          aria-label="Main navigation"
          className="hidden min-w-0 flex-1 items-center gap-1.5 overflow-x-auto lg:flex"
        >
          {links.map(({ path, label, active, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex h-11 shrink-0 items-center gap-2.5 rounded-md px-4 text-base font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-5" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {isResident && (
            <Button
              size="lg"
              className="hidden gap-2.5 text-base sm:inline-flex"
              onClick={() => setReportOpen(true)}
            >
              <FilePlus2 className="size-5" />
              Report an issue
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Open navigation menu"
            onClick={() => setMobileOpen(true)}
          >
            <Menu />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "max-w-[200px] gap-2 px-2.5",
              )}
              aria-label="Account menu"
            >
              <Avatar className="size-7 bg-primary/10 text-primary">
                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                  {initials(user.name)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden truncate text-left sm:block">
                {user.name.split(" ")[0]}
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
        </div>
      </div>

      {/* Mobile links */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[min(88vw,340px)] px-0">
          <SheetHeader className="px-5 pb-4 text-left">
            <SheetTitle className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Building2 className="size-4" />
              </span>
              Civiclens
            </SheetTitle>
            <SheetDescription>Local issues, followed through.</SheetDescription>
          </SheetHeader>
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-2 px-3"
          >
            {isResident && (
              <Button
                size="lg"
                className="mb-2 gap-3 text-base"
                onClick={() => {
                  setMobileOpen(false);
                  setReportOpen(true);
                }}
              >
                <FilePlus2 className="size-5" />
                Report an issue
              </Button>
            )}
            {links.map(({ path, label, active, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex h-12 items-center gap-3.5 rounded-md px-4 text-base font-medium",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-foreground hover:bg-muted",
                )}
              >
                <Icon className="size-5" />
                {label}
              </Link>
            ))}
          </nav>
        </SheetContent>
      </Sheet>

      {isResident && (
        <ReportIssueDialog open={reportOpen} onOpenChange={setReportOpen} />
      )}
    </header>
  );
}
