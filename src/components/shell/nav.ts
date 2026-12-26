import { CalendarDays, Compass, House, ScanSearch, Sprout, Stethoscope, UserRound, UsersRound, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; short: string; icon: LucideIcon; inBottomBar: boolean };

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", short: "Home", icon: House, inBottomBar: true },
  { href: "/plants", label: "My Plants", short: "Plants", icon: Sprout, inBottomBar: true },
  { href: "/schedule", label: "Care Schedule", short: "Schedule", icon: CalendarDays, inBottomBar: true },
  { href: "/identify", label: "Identify", short: "Identify", icon: ScanSearch, inBottomBar: true },
  { href: "/doctor", label: "Dr. Planty", short: "Doctor", icon: Stethoscope, inBottomBar: false },
  { href: "/discover", label: "Discover", short: "Discover", icon: Compass, inBottomBar: false },
  { href: "/community", label: "Community", short: "Community", icon: UsersRound, inBottomBar: false },
  { href: "/profile", label: "Profile and Settings", short: "Profile", icon: UserRound, inBottomBar: false },
];

export const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
