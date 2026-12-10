"use client";

function IconBase({ children, className = "h-4 w-4", ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      {...props}
    >
      {children}
    </svg>
  );
}

export function SkillGraphLogo({ className = "h-5 w-5" }) {
  return (
    <IconBase className={className}>
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="12" cy="6" r="2.5" />
      <circle cx="18" cy="16" r="2.5" />
      <path d="M7.5 15.8 10.8 8.2M13.5 8.1 16.8 13.8M8.5 17.5l7-1" />
    </IconBase>
  );
}

export {
  LayoutDashboard as DashboardIcon, BookOpen as BookOpenIcon, Compass as CompassIcon,
  Layers as LayersIcon, Target as TargetIcon, Map as MapIcon, BriefcaseBusiness as BriefcaseIcon,
  ChartNoAxesColumnIncreasing as BarChartIcon, UserRound as UserIcon, Menu as MenuIcon,
  X as XIcon, ChevronLeft as ChevronLeftIcon, Search as SearchIcon, ArrowRight as ArrowRightIcon,
  CircleCheck as CheckCircleIcon,
} from "lucide-react";
