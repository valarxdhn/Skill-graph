const statusLabels = {
  claimed: "Claimed · unverified",
  verified: "Verified by assessment",
  "needs-work": "Needs work",
  missing: "Missing",
};

const statusClasses = {
  claimed: "bg-sky-50 text-sky-900 ring-sky-200",
  verified: "bg-green-50 text-green-900 ring-green-200",
  "needs-work": "bg-amber-50 text-amber-950 ring-amber-200",
  missing: "bg-zinc-100 text-zinc-700 ring-zinc-200",
};

export default function SkillStatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
        statusClasses[status] || statusClasses.missing
      }`}
    >
      {statusLabels[status] || statusLabels.missing}
    </span>
  );
}
