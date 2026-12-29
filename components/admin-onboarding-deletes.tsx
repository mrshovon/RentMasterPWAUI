"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Trash2, X } from "lucide-react";
import { rentMasterFetch } from "../lib/api-service";
import { toast } from "./toast";
import { confirmDialog } from "./confirm";
import { useT } from "../lib/i18n";
import { formatDate } from "../lib/format";
import { Badge, Button, Card, EmptyState, Field, PageHeader, TextArea } from "./ui";
import type { OnboardingDeleteRequest } from "../types/api";

// Super-admin approval queue for owner-requested onboarding deletions. Admin console is
// English-only by standing decision (excluded from check-i18n).
export function AdminOnboardingDeletes({ onChanged }: { onChanged?: () => void }) {
  const t = useT();
  const [rows, setRows] = useState<OnboardingDeleteRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<OnboardingDeleteRequest | null>(null);
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await rentMasterFetch<{ data: OnboardingDeleteRequest[]; provisioned?: boolean }>(
        "/api/super-admin/onboarding-deletes",
      );
      setRows(res.provisioned === false ? [] : (res.data || []));
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function decide(row: OnboardingDeleteRequest, action: "approve" | "reject", note = "") {
    try {
      setBusy(row.id);
      await rentMasterFetch("/api/super-admin/onboarding-deletes", {
        method: "POST",
        body: JSON.stringify({ itemId: row.id, action, reason: note || undefined }),
      });
      toast.success(action === "approve"
        ? "Item marked deleted; tenant has been notified."
        : "Delete request rejected; owner has been notified.");
      setRejecting(null);
      setReason("");
      await load();
      await onChanged?.();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function approve(row: OnboardingDeleteRequest) {
    if (!(await confirmDialog({
      title: "Approve deletion?",
      message: `"${row.title}" will be marked deleted with its history intact. The tenant will be notified and will still see it labelled "Deleted by owner".`,
      confirmLabel: "Approve",
      danger: true,
    }))) return;
    await decide(row, "approve");
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Onboarding deletions"
        subtitle="Owner requests to remove duplicate or wrong checklist items." />

      {loading ? (
        <Card className="p-8 text-center text-sm text-muted">Loading…</Card>
      ) : rows.length === 0 ? (
        <EmptyState icon={Trash2} title="No pending deletion requests"
          hint="Owner-requested checklist deletions appear here for approval." />
      ) : (
        rows.map((row) => (
          <Card key={row.id} className="space-y-2 p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-heading">{row.title}</h3>
                <p className="text-xs text-muted">
                  Tenant: {row.tenantName || row.tenantPhone || "—"} · Version {row.version} ·{" "}
                  {row.delete_requested_at ? formatDate(row.delete_requested_at) : ""}
                </p>
              </div>
              <Badge tone="rose">Deletion requested</Badge>
            </div>
            {row.delete_reason && (
              <p className="rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger">
                Owner reason: {row.delete_reason}
              </p>
            )}
            <div className="flex gap-2 pt-1">
              <Button size="sm" icon={Check} loading={busy === row.id} onClick={() => approve(row)}>
                Approve deletion
              </Button>
              <Button size="sm" variant="secondary" icon={X}
                onClick={() => { setRejecting(row); setReason(""); }}>
                Reject
              </Button>
            </div>
          </Card>
        ))
      )}

      <Card className="p-5">
        <h3 className="text-sm font-bold text-heading">Reject request</h3>
        {rejecting && (
          <div className="mt-3 space-y-3">
            <p className="text-xs text-muted">{rejecting.title}</p>
            <Field label="Reason" required>
              <TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
            <div className="flex gap-2">
              <Button size="sm" loading={busy === rejecting.id} disabled={!reason.trim()}
                onClick={() => decide(rejecting, "reject", reason.trim())}>
                Reject request
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setRejecting(null)}>Cancel</Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
