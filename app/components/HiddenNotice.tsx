import { EyeOff } from "lucide-react";

/** Shown to the owner (and admins) on something the Camper India team took down. */
export function HiddenNotice({ what, reason, admin }: { what: string; reason: string | null; admin?: boolean }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-2xl bg-rose-50 px-5 py-4 text-sm text-rose-900 ring-1 ring-rose-200">
      <EyeOff className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <p className="font-bold">This {what} is hidden by the Camper India team{admin ? "" : " and nobody else can see it"}.</p>
        {reason && <p className="mt-0.5">Reason: {reason}</p>}
        {!admin && <p className="mt-0.5 text-rose-800/80">If you think this is a mistake, reply to the team that contacted you or reach out to Camper India.</p>}
      </div>
    </div>
  );
}
