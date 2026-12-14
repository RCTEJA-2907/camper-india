import Link from "next/link";
import { Check, X } from "lucide-react";
import { requireAdminPage } from "@/lib/admin";
import { adminClaims } from "@/lib/admin-queries";
import { ActionForm, SubmitButton } from "@/app/components/forms";
import { decideClaim } from "../actions";
import { Filters, PageHead, Pill, Table, UserLink, ago } from "../ui";

const KIND = { claim: "Claim", remove: "Take down", fix: "Correction" } as Record<string, string>;
const METHOD = { email: "Google email matched", phone: "Phone matched", otp: "WhatsApp code", review: "Asked us to check" } as Record<string, string>;
const small = "py-1.5 px-3 text-xs";

export default async function AdminClaims({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdminPage();
  const { status } = await searchParams;
  const rows = await adminClaims({ status: status || undefined });
  return (
    <>
      <PageHead
        title="Page claims"
        sub="Businesses claiming the builder pages we prefilled, and requests to correct or take one down. Before approving a claim, check with the business on its listed phone, email or Instagram."
      />
      <Filters q={undefined} placeholder="" param="status" active={status} chips={[{ value: "", label: "All" }, { value: "pending", label: "Waiting" }, { value: "approved", label: "Approved" }, { value: "rejected", label: "Turned down" }]} />
      <Table head={["Request", "Page", "From", "When", ""]} empty={!rows.length}>
        {rows.map(({ claim: c, builderName, builderSlug, builderOwnerId, builderHidden, builderPhone, builderEmail, userName, userEmail, userPhone }) => (
          <tr key={c.id}>
            <td>
              <Pill tone={c.kind === "claim" ? "sky" : c.kind === "remove" ? "rose" : "amber"}>{KIND[c.kind] ?? c.kind}</Pill>
              <p className="mt-1 text-xs text-stone-500">{METHOD[c.method] ?? c.method}</p>
              {c.note && <p className="mt-1 max-w-xs text-xs whitespace-pre-line text-stone-700">“{c.note}”</p>}
            </td>
            <td>
              <Link href={`/builders/${builderSlug}`} target="_blank" className="font-semibold hover:text-brand-600 hover:underline">{builderName}</Link>
              <p className="text-xs text-stone-500">Listed: {[builderPhone, builderEmail].filter(Boolean).join(" · ") || "no contact"}</p>
              <p className="text-xs text-stone-500">{builderHidden ? "Hidden" : builderOwnerId ? "Claimed" : "Unclaimed"}</p>
            </td>
            <td className="text-xs text-stone-600">
              <p className="text-sm font-semibold text-stone-900">{c.name}{c.role ? `, ${c.role}` : ""}</p>
              {c.contact && <p>{c.contact}</p>}
              {c.userId && userName && <p>Account: <UserLink id={c.userId} name={userName} /> {[userEmail, userPhone].filter(Boolean).join(" · ")}</p>}
            </td>
            <td className="text-xs whitespace-nowrap text-stone-500">{ago(c.createdAt)}</td>
            <td>
              {c.status === "pending" ? (
                <div className="flex flex-wrap gap-2">
                  <ActionForm action={decideClaim}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="decision" value="approve" />
                    <SubmitButton className={`btn ${small}`} pendingText="Saving…"
                      confirm={c.kind === "claim" ? `Give ${builderName} to ${c.name}? Check it's really them first.` : c.kind === "remove" ? `Hide ${builderName} from the site?` : undefined}>
                      <Check className="h-3.5 w-3.5" /> {c.kind === "claim" ? "Approve" : c.kind === "remove" ? "Take down" : "Done"}
                    </SubmitButton>
                  </ActionForm>
                  <ActionForm action={decideClaim}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="decision" value="reject" />
                    <SubmitButton className={`btn-outline ${small}`} pendingText="Saving…"><X className="h-3.5 w-3.5" /> Turn down</SubmitButton>
                  </ActionForm>
                </div>
              ) : (
                <Pill tone={c.status === "approved" ? "green" : "stone"} title={c.decidedBy ?? undefined}>{c.status === "approved" ? "Approved" : "Turned down"} {ago(c.decidedAt)}</Pill>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
