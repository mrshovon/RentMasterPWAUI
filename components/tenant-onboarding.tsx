"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardList, Printer, RefreshCw, Trash2, Upload } from "lucide-react";
import { rentMasterFetch, uploadFile } from "../lib/api-service";
import { toast } from "./toast";
import { confirmDialog } from "./confirm";
import { useT } from "../lib/i18n";
import { formatDate } from "../lib/format";
import { buildHandoverHtml } from "../lib/onboarding-handover-print";
import { PrintModal } from "./print-modal";
import {
  Alert, Badge, Button, Card, EmptyState, Field, Modal, PageHeader, Select, TextArea, TextInput,
} from "./ui";
import type {
  OnboardingItem, OnboardingResponse, OnboardingStatus, OnboardingTemplate, Tenant, TenantProfile,
} from "../types/api";

// =====================================================================================
// TENANT ONBOARDING CHECKLIST & DOCUMENT HANDOVER
//
// One component for both roles, with strictly server-scoped data:
//   owner    -> tenant picker, create checklist (defaults/template/custom), confirm or
//               re-request (also on confirmed items), print handover summary.
//   tenant   -> own items only, upload a file or mark physical handover, request confirmation.
// Reuses existing uploadFile, rentMasterFetch, toast, confirmDialog, PrintModal.
// =====================================================================================

function requestTypeLabel(t: (s: string) => string, r: "photo" | "hard_copy" | "both"): string {
  return t(r === "photo" ? "Photo / file" : r === "hard_copy" ? "Hard copy" : "Both (photo + hard copy)");
}

function tone(s: OnboardingStatus) {
  switch (s) {
    case "confirmed": return "emerald" as const;
    case "submitted": return "cyan" as const;
    case "rerequested": return "rose" as const;
    case "deleted": return "slate" as const;
    default: return "amber" as const;
  }
}

function statusLabel(t: (s: string) => string, s: OnboardingStatus): string {
  return t(s === "pending" ? "Pending" : s === "submitted" ? "Awaiting confirmation"
    : s === "confirmed" ? "Confirmed" : s === "deleted" ? "Deleted by owner" : "Re-requested");
}

export function TenantOnboarding({
  audience, tenants = [], profile = null, property = null, owner = null, onChanged,
}: {
  audience: "owner" | "tenant";
  tenants?: Tenant[];
  profile?: TenantProfile["tenant"] | null;
  property?: TenantProfile["property"] | null;
  owner?: TenantProfile["owner"] | null;
  /** Refreshes the dashboard's pending-onboarding badge and banner. */
  onChanged?: () => void | Promise<void>;
}) {
  const t = useT();
  const isTenant = audience === "tenant";
  const [selectedTenant, setSelectedTenant] = useState("");
  const [data, setData] = useState<OnboardingResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newItems, setNewItems] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [saveAsTemplate, setSaveAsTemplate] = useState("");
  const [editingTemplate, setEditingTemplate] = useState<OnboardingTemplate | null>(null);
  const [editTplName, setEditTplName] = useState("");
  const [editTplItems, setEditTplItems] = useState("");
  const [activeItem, setActiveItem] = useState<OnboardingItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<OnboardingItem | null>(null);
  const [reasonForDelete, setReasonForDelete] = useState("");
  const [requestType, setRequestType] = useState<"photo" | "hard_copy" | "both">("photo");
  const [hardCopy, setHardCopy] = useState(false);
  const [changingType, setChangingType] = useState<OnboardingItem | null>(null);
  const [changeTypeValue, setChangeTypeValue] = useState<"photo" | "hard_copy" | "both">("photo");
  const [reason, setReason] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [printing, setPrinting] = useState<{ html: string; fileName: string } | null>(null);

  const tenantId = isTenant ? undefined : selectedTenant;

  const load = useCallback(async () => {
    if (!isTenant && !tenantId) { setData(null); return; }
    try {
      setLoading(true);
      const qs = tenantId ? `?tenant_id=${encodeURIComponent(tenantId)}` : "";
      setData(await rentMasterFetch<OnboardingResponse>(`/api/admin/onboarding${qs}`));
      await onChanged?.();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [isTenant, tenantId, onChanged]);

  useEffect(() => { void load(); }, [load]);

  const currentTenant = tenants.find((tn) => tn.id === selectedTenant) || null;
  const handoverContext = {
    tenantName: isTenant ? (profile?.name || null) : (currentTenant?.name || null),
    phone: isTenant ? (profile?.phone || null) : (currentTenant?.phone || null),
    propertyName: isTenant ? (property?.name || null) : (currentTenant?.properties?.name || null),
    flatNo: isTenant ? (property?.flat_no || null) : null,
    ownerName: isTenant ? (owner?.name || null) : null,
    ownerPhone: isTenant ? (owner?.phone || null) : null,
  };

  async function createChecklist() {
    if (!tenantId) { toast.error(t("Choose a tenant first.")); return; }
    try {
      setCreating(true);
      const body: Record<string, unknown> = { tenant_id: tenantId, request_type: requestType };
      if (newItems.trim()) body.items = newItems.split(/\n+/).map((s) => s.trim()).filter(Boolean);
      else if (templateId) body.template_id = templateId;
      // Blank + no template intentionally omits both, so the backend applies DEFAULT_TEMPLATE_ITEMS.
      if (saveAsTemplate.trim()) body.save_as_template = saveAsTemplate.trim();
      const res = await rentMasterFetch<{ created: number }>("/api/admin/onboarding", {
        method: "POST", body: JSON.stringify(body),
      });
      toast.success(t("{0} checklist item(s) added").replace("{0}", String(res.created ?? 0)));
      setShowCreate(false);
      setNewItems("");
      setTemplateId("");
      setSaveAsTemplate("");
      await load();
    } catch (e: any) { toast.error(e.message); }
    finally { setCreating(false); }
  }

  function openEditTemplate(tpl: OnboardingTemplate) {
    setEditingTemplate(tpl);
    setEditTplName(tpl.name);
    setEditTplItems((tpl.items || []).join("\n"));
  }

  async function saveEditedTemplate() {
    if (!editingTemplate) return;
    try {
      setBusy(true);
      await rentMasterFetch(`/api/admin/onboarding/templates/${editingTemplate.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editTplName,
          items: editTplItems.split(/\n+/).map((s) => s.trim()).filter(Boolean),
        }),
      });
      toast.success(t("Template saved."));
      setEditingTemplate(null);
      await load();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  async function deleteTemplate(tpl: OnboardingTemplate) {
    if (!(await confirmDialog({
      title: t("Delete template?"),
      message: t("Delete {0}? Existing tenant checklists are not affected.").replace("{0}", tpl.name),
      confirmLabel: t("Delete"),
      danger: true,
    }))) return;
    try {
      await rentMasterFetch(`/api/admin/onboarding/templates/${tpl.id}`, { method: "DELETE" });
      toast.success(t("Template deleted."));
      await load();
    } catch (e: any) { toast.error(e.message); }
  }

  function openSubmit(item: OnboardingItem) {
    setActiveItem(item);
    setFile(null);
    setHardCopy(false);
    setReason("");
  }

  async function submitItem() {
    if (!activeItem) return;
    const req = activeItem.request_type || "photo";
    const wantsPhoto = req === "photo" || req === "both";
    const wantsHardCopy = req === "hard_copy" || req === "both";
    if (wantsPhoto && !file) { toast.error(t("Choose a file first.")); return; }
    if (wantsHardCopy && !hardCopy) { toast.error(t("Confirm the hard-copy handover as well.")); return; }
    try {
      setBusy(true);
      let fileUrl: string | undefined;
      if (wantsPhoto && file) fileUrl = await uploadFile(file, { folder: "documents" });
      await rentMasterFetch(`/api/admin/onboarding/${activeItem.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          action: "submit",
          ...(fileUrl ? { fileUrl, fileName: file?.name } : {}),
          ...(wantsHardCopy ? { hardCopy: true } : {}),
          ...(reason.trim() ? { note: reason.trim() } : {}),
        }),
      });
      toast.success(t("Submitted for owner confirmation."));
      setActiveItem(null);
      await load();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  async function confirmItem(item: OnboardingItem) {
    if (!(await confirmDialog({
      title: t("Confirm receipt?"),
      message: t("Confirm that {0} has been received? It will be timestamped and locked.")
        .replace("{0}", item.title),
      confirmLabel: t("Confirm"),
    }))) return;
    await runOwnerPatch(item.id, "confirm");
  }

  async function runOwnerPatch(id: string, action: "confirm" | "rerequest", note = "") {
    try {
      setBusy(true);
      await rentMasterFetch(`/api/admin/onboarding/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ action, ...(note ? (action === "rerequest" ? { reason: note } : { note }) : {}) }),
      });
      toast.success(t(action === "confirm" ? "Item confirmed and locked." : "Re-requested."));
      setActiveItem(null);
      await load();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  async function deleteAction(item: OnboardingItem, action: "request_delete" | "cancel_delete") {
    const reason = action === "request_delete" ? reasonForDelete.trim() : "";
    if (action === "request_delete" && !reason) {
      toast.error(t("Give a reason for deleting this item.")); return;
    }
    try {
      setBusy(true);
      await rentMasterFetch(`/api/admin/onboarding/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ action, ...(reason ? { reason } : {}) }),
      });
      toast.success(t(action === "request_delete"
        ? "Delete request sent for admin approval."
        : "Delete request cancelled."));
      setDeletingItem(null);
      setReasonForDelete("");
      await load();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  async function saveRequestType() {
    if (!changingType) return;
    try {
      setBusy(true);
      await rentMasterFetch(`/api/admin/onboarding/${changingType.id}`, {
        method: "PATCH",
        body: JSON.stringify({ action: "set_request_type", request_type: changeTypeValue }),
      });
      toast.success(t("Requested proof updated."));
      setChangingType(null);
      await load();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  function printHandover() {
    if (!data) return;
    setPrinting({
      html: buildHandoverHtml(data, handoverContext),
      fileName: `document-handover-${handoverContext.tenantName || "tenant"}`,
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={isTenant ? t("Onboarding & documents") : t("Tenant onboarding")}
        subtitle={isTenant
          ? t("Submit the documents your owner asked for and track their confirmation.")
          : t("Assign a checklist, confirm received documents, or re-request a fresh copy.")}
        action={!isTenant && data && data.items.length > 0 ? (
          <Button variant="secondary" icon={Printer} onClick={printHandover}>
            {t("Handover summary")}
          </Button>
        ) : undefined}
      />

      {!isTenant && (
        <Card className="p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Active tenant">
              <Select value={selectedTenant} onChange={(e) => setSelectedTenant(e.target.value)}>
                <option value="">{t("Choose a tenant…")}</option>
                {tenants.filter((tn) => tn.property_id).map((tn) => (
                  <option key={tn.id} value={tn.id}>{tn.name || tn.phone}</option>
                ))}
              </Select>
            </Field>
            {selectedTenant && (
              <div className="flex items-end gap-2">
                <Button icon={ClipboardList} onClick={() => setShowCreate((v) => !v)}>
                  {t("Add checklist items")}
                </Button>
              </div>
            )}
          </div>
          {showCreate && selectedTenant && (
            <div className="mt-4 space-y-3 rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-4">
              {(data?.templates?.length || 0) > 0 && (
                <Field label="Reusable template">
                  <Select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                    <option value="">{t("Custom / built-in defaults")}</option>
                    {data!.templates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
                    ))}
                  </Select>
                </Field>
              )}
              <Field label="Required proof"
                hint={t("For Both, the tenant uploads a photo AND confirms physical handover.")}>
                <Select value={requestType}
                  onChange={(e) => setRequestType(e.target.value as "photo" | "hard_copy" | "both")}>
                  <option value="photo">{t("Photo / file")}</option>
                  <option value="hard_copy">{t("Hard copy")}</option>
                  <option value="both">{t("Both (photo + hard copy)")}</option>
                </Select>
              </Field>
              <Field label="Custom items" hint={t("One item per line. Leave blank to use the built-in defaults.")}>
                <TextArea rows={5} value={newItems} onChange={(e) => setNewItems(e.target.value)}
                  placeholder={t("One item per line")} />
              </Field>
              <Field label="Save as template" hint={t("Optional — name this item list for future tenants.")}>
                <TextInput value={saveAsTemplate} onChange={(e) => setSaveAsTemplate(e.target.value)}
                  placeholder={t("e.g. Standard apartment handover")} />
              </Field>
              <Button loading={creating} onClick={createChecklist}>{t("Create checklist")}</Button>
            </div>
          )}

          {(data?.templates?.length || 0) > 0 && (
            <div className="mt-5 border-t border-line/[0.08] pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted">{t("Saved templates")}</h3>
              <div className="mt-2 space-y-1.5">
                {data!.templates.map((tpl) => (
                  <div key={tpl.id}
                    className="flex flex-wrap items-center gap-2 rounded-lg bg-overlay/[0.03] px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1 truncate text-fg">{tpl.name}</span>
                    <span className="text-xs text-subtle">{tpl.items.length} {t("items")}</span>
                    <Button size="sm" variant="ghost" onClick={() => openEditTemplate(tpl)}>{t("Edit")}</Button>
                    <Button size="sm" variant="ghost" onClick={() => deleteTemplate(tpl)}>{t("Delete")}</Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {data && data.provisioned === false && (
        <Alert>{t("Onboarding checklists are not set up yet. Run ADD_ONBOARDING_CHECKLIST.sql first.")}</Alert>
      )}

      {loading && <Card className="p-8 text-center text-sm text-muted">{t("Loading…")}</Card>}

      {data?.provisioned !== false && !loading && (!data || data.items.length === 0) && (
        <EmptyState icon={ClipboardList} title={t("No checklist items yet")}
          hint={isTenant
            ? t("Your owner has not assigned any onboarding documents yet.")
            : t("Choose a tenant above to create their onboarding checklist.")} />
      )}

      {(isTenant ? (data?.items || []) : (data?.items || []).filter((i) => !i.deleted && i.status !== "deleted"))
        .map((item) => {
          const submissions = (data?.history || [])
            .filter((h) => h.item_id === item.id && h.action === "submitted").length;
          return (
            <Card key={item.id} className="space-y-2 p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-heading">{item.title}</h3>
                  <p className="text-xs text-subtle">
                    {t("Version")} {item.version} · {t("Requested")}: {requestTypeLabel(t, item.request_type || "photo")}
                    {" · "}{t(item.hard_copy_confirmed ? "Hard copy handed over" : item.file_url ? "File uploaded" : "Not submitted")}
                    {item.submitted_at ? ` · ${formatDate(item.submitted_at)}` : ""}
                    {item.confirmed_at ? ` · ${t("Confirmed")} ${formatDate(item.confirmed_at)}` : ""}
                    {submissions > 1 ? ` · ${submissions} ${t("submissions")}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  <Badge tone={tone(item.status)}>{statusLabel(t, item.status)}</Badge>
                  {item.delete_requested && (
                    <Badge tone="rose">{t("Deletion requested")}</Badge>
                  )}
                </div>
              </div>

              {item.file_url && (
                <a href={item.file_url} target="_blank" rel="noreferrer"
                  className="inline-block text-xs font-semibold text-primary underline">
                  {item.file_name || t("View file")}
                </a>
              )}
              {item.rerequest_reason && (
                <p className="rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger">
                  {t("Re-request reason")}: {item.rerequest_reason}
                </p>
              )}
              {item.delete_rejection_reason && (
                <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs text-warning">
                  {t("Delete request rejected")}: {item.delete_rejection_reason}
                </p>
              )}
              {item.status === "deleted" && (
                <p className="rounded-lg bg-overlay/[0.04] px-3 py-2 text-xs text-muted">
                  {t("Deleted by owner")}{item.deleted_at ? ` · ${formatDate(item.deleted_at)}` : ""}
                  {item.delete_reason ? ` · ${item.delete_reason}` : ""}
                </p>
              )}
              {item.note && <p className="text-xs text-muted">{item.note}</p>}

              <div className="flex flex-wrap gap-2 pt-1">
                {isTenant && item.status !== "confirmed" && item.status !== "deleted" && (
                  <Button size="sm" icon={Upload} onClick={() => openSubmit(item)}>
                    {t("Submit document")}
                  </Button>
                )}
                {!isTenant && (item.status === "submitted" || item.status === "rerequested") && (
                  <Button size="sm" icon={CheckCircle2} loading={busy}
                    onClick={() => confirmItem(item)}>{t("Confirm")}</Button>
                )}
                {!isTenant && item.status !== "deleted" && (
                  <Button size="sm" variant="ghost"
                    onClick={() => { setChangingType(item); setChangeTypeValue(item.request_type || "photo"); }}>
                    {t("Change proof")}
                  </Button>
                )}
                {!isTenant && item.status !== "pending" && !item.delete_requested && (
                  <Button size="sm" variant="secondary" icon={RefreshCw}
                    onClick={() => { setActiveItem(item); setReason(""); }}>
                    {t("Re-request")}
                  </Button>
                )}
                {!isTenant && !item.delete_requested && (
                  <Button size="sm" variant="ghost" icon={Trash2}
                    onClick={() => { setDeletingItem(item); setReasonForDelete(""); }}>
                    {t("Request delete")}
                  </Button>
                )}
                {!isTenant && item.delete_requested && (
                  <Button size="sm" variant="secondary" loading={busy}
                    onClick={() => deleteAction(item, "cancel_delete")}>
                    {t("Cancel delete request")}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}

      {!isTenant && (data?.items || []).some((i) => i.deleted || i.status === "deleted") && (
        <Card className="space-y-3 p-5">
          <h3 className="text-sm font-bold text-heading">{t("Deleted items")}</h3>
          {(data?.items || []).filter((i) => i.deleted || i.status === "deleted").map((i) => (
            <div key={i.id} className="rounded-xl bg-overlay/[0.03] px-3 py-2 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-muted line-through">{i.title}</span>
                <Badge tone="slate">{t("Deleted by owner")}</Badge>
              </div>
              <p className="mt-1 text-xs text-subtle">
                {i.deleted_at ? formatDate(i.deleted_at) : ""}
                {i.delete_reason ? ` · ${i.delete_reason}` : ""}
              </p>
            </div>
          ))}
        </Card>
      )}

      <Modal open={!!activeItem} onClose={() => setActiveItem(null)}
        title={activeItem ? (isTenant ? t("Submit document") : t("Re-request item")) : ""}>
        {activeItem && (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-heading">{activeItem.title}</p>
            {isTenant ? (
              (() => {
                const req = activeItem.request_type || "photo";
                const wantsPhoto = req === "photo" || req === "both";
                const wantsHardCopy = req === "hard_copy" || req === "both";
                return (
                  <>
                    <p className="text-xs text-muted">
                      {t("Requested")}: {requestTypeLabel(t, req)}
                    </p>
                    {wantsPhoto && (
                      <Field label="Photo / file" hint={t("PDF or image, up to 8MB.")}>
                        <input type="file" accept="image/*,application/pdf"
                          onChange={(e) => setFile(e.target.files?.[0] || null)}
                          className="field-input" />
                      </Field>
                    )}
                    {wantsHardCopy && (
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line/[0.08] bg-overlay/[0.03] p-3 text-sm">
                        <input type="checkbox" className="mt-0.5 accent-current"
                          checked={hardCopy} onChange={(e) => setHardCopy(e.target.checked)} />
                        <span>{t("I handed over the hard copy to my owner")}</span>
                      </label>
                    )}
                    <Field label="Note" hint={t("Optional — anything that helps your owner check this.")}>
                      <TextArea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
                    </Field>
                    <p className="text-xs text-muted">
                      {t("After you submit, your owner will verify and confirm receipt.")}
                    </p>
                    <Button loading={busy}
                      disabled={(wantsPhoto && !file) || (wantsHardCopy && !hardCopy)}
                      onClick={submitItem}>{t("Send for confirmation")}</Button>
                  </>
                );
              })()
            ) : (
              <>
                <Field label="Reason for re-request" required
                  hint={t("The tenant sees this reason and can submit a new version.")}>
                  <TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
                </Field>
                <Button loading={busy} disabled={!reason.trim()}
                  onClick={() => runOwnerPatch(activeItem.id, "rerequest", reason.trim())}>
                  {t("Re-request")}
                </Button>
              </>
            )}
          </div>
        )}
      </Modal>

      <Modal open={!!changingType} onClose={() => setChangingType(null)} title={t("Change required proof")}>
        {changingType && (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-heading">{changingType.title}</p>
            <p className="text-xs text-muted">
              {t("Changing what is required resets this item to pending and asks the tenant for the new proof.")}
            </p>
            <Field label="Required proof">
              <Select value={changeTypeValue}
                onChange={(e) => setChangeTypeValue(e.target.value as "photo" | "hard_copy" | "both")}>
                <option value="photo">{t("Photo / file")}</option>
                <option value="hard_copy">{t("Hard copy")}</option>
                <option value="both">{t("Both (photo + hard copy)")}</option>
              </Select>
            </Field>
            <Button loading={busy}
              disabled={changeTypeValue === (changingType.request_type || "photo")}
              onClick={saveRequestType}>{t("Save proof requirement")}</Button>
          </div>
        )}
      </Modal>

      <Modal open={!!deletingItem} onClose={() => setDeletingItem(null)} title={t("Request delete")}>
        {deletingItem && (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-heading">{deletingItem.title}</p>
            <p className="text-xs text-muted">
              {t("An administrator must approve this. The item stays on the tenant's view marked deleted, and its history is kept.")}
            </p>
            <Field label="Reason" required>
              <TextArea rows={3} value={reasonForDelete}
                onChange={(e) => setReasonForDelete(e.target.value)}
                placeholder={t("e.g. Duplicate item")} />
            </Field>
            <Button loading={busy} disabled={!reasonForDelete.trim()}
              onClick={() => deleteAction(deletingItem, "request_delete")}>
              {t("Send delete request")}
            </Button>
          </div>
        )}
      </Modal>

      <Modal open={!!editingTemplate} onClose={() => setEditingTemplate(null)} title={t("Edit template")}>
        <div className="space-y-4">
          <Field label="Template name" required>
            <TextInput value={editTplName} onChange={(e) => setEditTplName(e.target.value)} />
          </Field>
          <Field label="One item per line">
            <TextArea rows={6} value={editTplItems} onChange={(e) => setEditTplItems(e.target.value)} />
          </Field>
          <Button loading={busy} disabled={!editTplName.trim() || !editTplItems.trim()}
            onClick={saveEditedTemplate}>{t("Save template")}</Button>
        </div>
      </Modal>

      <PrintModal
        open={!!printing}
        onClose={() => setPrinting(null)}
        html={printing?.html || ""}
        title={t("Document handover summary")}
        fileName={printing?.fileName}
      />
    </div>
  );
}
