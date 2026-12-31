"use client";

import { useEffect, useState, type ComponentType } from "react";
import {
  ArrowDown, ArrowUp, Eye, ImageIcon, Monitor, Pencil, Plus, Smartphone,
  Trash2, Upload,
} from "lucide-react";
import { Card, Button, Badge, Field, Modal, TextInput, TextArea, Spinner } from "./ui";
import { PopupCarousel, popupVisibleOn, type PopupItem, type PopupPlacement, type PopupSet } from "./popup-carousel";
import { rentMasterFetch, uploadFile } from "../lib/api-service";
import { toast } from "./toast";
import { confirmDialog } from "./confirm";

// =============================================================================
// 📋 BANNER TABLE — one component for both login banners and announcements.
//
// Replaces the old stack of ten expanded form cards with a scannable table: one row per banner,
// showing where it appears (Both / Mobile / Desktop), whether it is live, its text and both image
// slots. Adding, editing, reordering, toggling and deleting all happen locally until Save, so a
// mis-tap is always recoverable by leaving the tab. Edit opens a focused modal.
//
// Preview renders the REAL PopupCarousel with a Phone (9:16) / Desktop (wide) switch, so the admin
// can verify a mobile-only banner without shrinking their own browser window.
// =============================================================================

const MAX_ITEMS = 10;

const blankItem = (): PopupItem => ({
  id: `new-${Math.random().toString(36).slice(2)}`,
  active: false,
  titleEn: "", titleBn: "", bodyEn: "", bodyBn: "",
  imageUrl: null, imageUrlMobile: null, placement: "both",
});

/** Downscale + compress banner images before upload so popups load in a fraction of the time. */
async function compressBannerImage(file: File, maxW: number, maxH: number): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.size < 120_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxW / bitmap.width, maxH / bitmap.height);
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file; // older WebView or unsupported image — upload the original
  }
}

function placementLabel(p?: PopupPlacement): string {
  return p === "mobile" ? "Mobile only" : p === "desktop" ? "Desktop only" : "Both";
}

export function PopupListEditor({
  endpoint,
  uploadFolder,
  icon: Icon,
  heading,
  blurb,
  saveLabel,
  titlePlaceholder,
  bodyPlaceholder,
}: {
  endpoint: string;
  uploadFolder: string;
  icon: ComponentType<{ className?: string }>;
  heading: string;
  blurb: string;
  saveLabel: string;
  titlePlaceholder: { en: string; bn: string };
  bodyPlaceholder: { en: string; bn: string };
}) {
  const [items, setItems] = useState<PopupItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLang, setEditLang] = useState<"en" | "bn">("en");
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "desktop">("mobile");
  const [previewLang, setPreviewLang] = useState<"en" | "bn">("en");
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await rentMasterFetch<{ data: PopupSet }>(endpoint, { role: "admin" });
        setItems(res.data?.items || []);
      } catch (e: any) { toast.error(e.message); }
      finally { setLoading(false); }
    })();
  }, [endpoint]);

  const update = (id: string, patch: Partial<PopupItem>) =>
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  function move(id: string, by: 1 | -1) {
    setItems((xs) => {
      const i = xs.findIndex((x) => x.id === id);
      const j = i + by;
      if (i < 0 || j < 0 || j >= xs.length) return xs;
      const next = [...xs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function remove(item: PopupItem) {
    const name = item.titleEn || item.titleBn || "this banner";
    const ok = await confirmDialog({
      title: `Delete ${name}?`,
      message: "It is removed from the list here. Nothing is saved until you press Save.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    setItems((xs) => xs.filter((x) => x.id !== item.id));
    if (editingId === item.id) setEditingId(null);
  }

  async function onPickImage(id: string, slot: "imageUrl" | "imageUrlMobile", file?: File) {
    if (!file) return;
    const key = `${id}:${slot}`;
    try {
      setUploadingKey(key);
      const max = slot === "imageUrlMobile"
        ? { w: 1080, h: 1920 }
        : { w: 1920, h: 1080 };
      const optimised = await compressBannerImage(file, max.w, max.h);
      const url = await uploadFile(optimised, { role: "owner", folder: uploadFolder });
      update(id, { [slot]: url });
      toast.success("Image uploaded — remember to Save.");
    } catch (e: any) { toast.error(e.message); }
    finally { setUploadingKey(null); }
  }

  async function save() {
    try {
      setSaving(true);
      const res = await rentMasterFetch<{ data: PopupSet; warning?: string }>(endpoint, {
        method: "PUT", role: "admin", body: JSON.stringify({ items }),
      });
      // Take the server's list back: it assigns real ids, so a newly added item stops carrying
      // its provisional one and a later reorder refers to something that exists.
      setItems(res.data?.items || []);
      const live = (res.data?.items || []).filter((i) => i.active).length;
      toast.success(live ? `Saved — ${live} showing.` : "Saved — nothing is showing.");
      if (res.warning) toast.warning(res.warning);
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  const activeCount = items.filter((i) => i.active).length;
  // Preview shows what a user on the chosen device would actually get: active items whose
  // placement matches, in order.
  const previewItems = items.filter((i) => i.active && popupVisibleOn(i, previewDevice === "mobile"));
  const editing = items.find((i) => i.id === editingId) || null;

  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-primary/10 p-2 text-primary"><Icon className="h-4 w-4" /></div>
          <div>
            <h3 className="text-sm font-bold text-heading">{heading}</h3>
            <p className="max-w-2xl text-xs text-subtle">{blurb}</p>
          </div>
        </div>
        <Badge tone={activeCount ? "emerald" : "slate"}>
          {activeCount ? `${activeCount} showing` : "None showing"}
        </Badge>
      </div>

      {loading ? (
        <p className="text-sm text-subtle">Loading…</p>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-line/[0.08]">
            <table className="w-full min-w-[800px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line/[0.08] bg-overlay/[0.03] text-[11px] font-bold uppercase tracking-wide text-subtle">
                  <th className="px-3 py-2.5">#</th>
                  <th className="px-3 py-2.5">Live</th>
                  <th className="px-3 py-2.5">Show on</th>
                  <th className="px-3 py-2.5">Banner</th>
                  <th className="px-3 py-2.5">Images</th>
                  <th className="px-3 py-2.5">Order</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm text-subtle">
                      Nothing here yet. Add a banner below.
                    </td>
                  </tr>
                )}
                {items.map((item, i) => {
                  const thumb = item.imageUrlMobile || item.imageUrl;
                  return (
                    <tr key={item.id} className="border-b border-line/[0.06] last:border-0 hover:bg-overlay/[0.02]">
                      <td className="px-3 py-2.5 font-bold text-subtle">{i + 1}</td>
                      <td className="px-3 py-2.5">
                        <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-fg">
                          <input type="checkbox" checked={item.active}
                            onChange={(e) => update(item.id, { active: e.target.checked })}
                            className="h-4 w-4 accent-primary" />
                          {item.active ? "Showing" : "Hidden"}
                        </label>
                      </td>
                      <td className="px-3 py-2.5">
                        <select value={item.placement || "both"}
                          onChange={(e) => update(item.id, { placement: e.target.value as PopupPlacement })}
                          className="rounded-lg border border-line/[0.1] bg-surface px-2 py-1 text-xs font-semibold text-fg">
                          <option value="both">Both</option>
                          <option value="mobile">Mobile only</option>
                          <option value="desktop">Desktop only</option>
                        </select>
                      </td>
                      <td className="max-w-[260px] px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-12 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-overlay/[0.04]">
                            {thumb ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={thumb} alt="" className="h-full w-full object-cover" />
                            ) : <ImageIcon className="h-4 w-4 text-subtle" />}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-heading">
                              {item.titleEn || item.titleBn || (item.bodyEn || item.bodyBn ? "(text only)" : "(image only)")}
                            </p>
                            {(item.titleBn || item.bodyBn) && (item.titleEn || item.bodyEn) && (
                              <p className="truncate text-[11px] text-subtle">{item.titleBn || item.bodyBn}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          <Badge tone={item.imageUrl ? "emerald" : "slate"}>Wide</Badge>
                          <Badge tone={item.imageUrlMobile ? "emerald" : "slate"}>9:16</Badge>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => move(item.id, -1)} disabled={i === 0}
                            aria-label="Move up"
                            className="rounded-lg p-1.5 text-muted transition hover:bg-overlay/[0.06] hover:text-heading disabled:pointer-events-none disabled:opacity-30">
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => move(item.id, 1)} disabled={i === items.length - 1}
                            aria-label="Move down"
                            className="rounded-lg p-1.5 text-muted transition hover:bg-overlay/[0.06] hover:text-heading disabled:pointer-events-none disabled:opacity-30">
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => { setEditingId(item.id); setEditLang("en"); }}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-semibold text-primary transition hover:bg-primary/10">
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </button>
                          <button type="button" onClick={() => void remove(item)} aria-label="Delete"
                            className="rounded-lg p-1.5 text-muted transition hover:bg-danger/10 hover:text-danger">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <Button type="button" variant="secondary" icon={Plus}
              disabled={items.length >= MAX_ITEMS}
              onClick={() => {
                const item = blankItem();
                setItems((xs) => [...xs, item]);
                setEditingId(item.id);
                setEditLang("en");
              }}>
              Add banner
            </Button>

            <div className="flex items-center gap-1 rounded-xl bg-overlay/[0.04] p-1">
              {(["mobile", "desktop"] as const).map((d) => (
                <button key={d} type="button" onClick={() => setPreviewDevice(d)}
                  className={
                    "flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition " +
                    (previewDevice === d ? "bg-primary text-btn-ink" : "text-muted hover:text-fg")
                  }>
                  {d === "mobile" ? <Smartphone className="h-3.5 w-3.5" /> : <Monitor className="h-3.5 w-3.5" />}
                  {d === "mobile" ? "Phone" : "Desktop"}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-overlay/[0.04] p-1">
              {(["en", "bn"] as const).map((l) => (
                <button key={l} type="button" onClick={() => setPreviewLang(l)}
                  className={
                    "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition " +
                    (previewLang === l ? "bg-primary text-btn-ink" : "text-muted hover:text-fg")
                  }>
                  {l === "en" ? "EN" : "BN"}
                </button>
              ))}
            </div>
            <Button type="button" variant="secondary" icon={Eye}
              disabled={!previewItems.length} onClick={() => setPreviewing(true)}>
              Preview
            </Button>
            <Button type="button" loading={saving} onClick={() => void save()} className="sm:ml-auto">
              {saveLabel}
            </Button>
          </div>

          <p className="text-xs text-subtle">
            {items.length >= MAX_ITEMS
              ? `That is the maximum of ${MAX_ITEMS}. Delete one to add another.`
              : "Adding, editing, deleting and reordering only take effect when you press Save. Preview shows the banners that are switched on for the chosen device, in this order."}
          </p>
        </div>
      )}

      {/* Row edit modal — the only place the long bilingual form lives now. */}
      <Modal open={!!editing} onClose={() => setEditingId(null)} size="lg"
        title={editing?.id.startsWith("new-") ? "Add banner" : "Edit banner"}>
        {editing && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-fg">
                <input type="checkbox" checked={editing.active}
                  onChange={(e) => update(editing.id, { active: e.target.checked })}
                  className="h-4 w-4 accent-primary" />
                Showing
              </label>
              <select value={editing.placement || "both"}
                onChange={(e) => update(editing.id, { placement: e.target.value as PopupPlacement })}
                className="rounded-lg border border-line/[0.1] bg-surface px-2 py-1 text-xs font-semibold text-fg">
                <option value="both">Show on: Both</option>
                <option value="mobile">Show on: Mobile only</option>
                <option value="desktop">Show on: Desktop only</option>
              </select>
            </div>

            <div className="flex gap-1 rounded-xl bg-overlay/[0.04] p-1">
              {(["en", "bn"] as const).map((l) => (
                <button key={l} type="button" onClick={() => setEditLang(l)}
                  className={
                    "flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition " +
                    (editLang === l ? "bg-primary text-btn-ink shadow-sm" : "text-muted hover:text-fg")
                  }>
                  {l === "en" ? "English" : "Bangla"}
                </button>
              ))}
            </div>

            <Field label="Title" hint="Leave the title and details blank to show only the image.">
              <TextInput maxLength={120} value={editLang === "bn" ? editing.titleBn : editing.titleEn}
                placeholder={titlePlaceholder[editLang]}
                onChange={(e) => update(editing.id, editLang === "bn" ? { titleBn: e.target.value } : { titleEn: e.target.value })} />
            </Field>
            <Field label="Details">
              <TextArea rows={3} maxLength={1000} value={editLang === "bn" ? editing.bodyBn : editing.bodyEn}
                placeholder={bodyPlaceholder[editLang]}
                onChange={(e) => update(editing.id, editLang === "bn" ? { bodyBn: e.target.value } : { bodyEn: e.target.value })} />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              {([
                { slot: "imageUrl" as const, label: "Wide image (desktop)", hint: "16:9 horizontal", max: "1920×1080" },
                { slot: "imageUrlMobile" as const, label: "Portrait image (mobile)", hint: "9:16 vertical", max: "1080×1920" },
              ]).map(({ slot, label, hint, max }) => {
                const url = editing[slot];
                const key = `${editing.id}:${slot}`;
                return (
                  <div key={slot} className="space-y-2 rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-3">
                    <div>
                      <p className="text-xs font-bold text-fg">{label}</p>
                      <p className="text-[11px] text-subtle">{hint} · auto-optimised ≤ {max}</p>
                    </div>
                    <div className="flex items-center justify-center rounded-lg border border-dashed border-line/[0.12] bg-surface p-2">
                      {url ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={url} alt="" className="max-h-32 w-full rounded object-contain" />
                      ) : (
                        <div className="flex flex-col items-center gap-1 py-4 text-subtle">
                          <ImageIcon className="h-6 w-6" />
                          <span className="text-[11px]">No image</span>
                        </div>
                      )}
                    </div>
                    <label className="block">
                      <input type="file" accept="image/*" className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          void onPickImage(editing.id, slot, file);
                        }} />
                      <span className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-line/[0.1] bg-overlay/[0.03] px-3 py-2 text-xs font-semibold text-fg transition hover:bg-overlay/[0.06]">
                        {uploadingKey === key ? <Spinner className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
                        {url ? "Replace image" : "Upload image"}
                      </span>
                    </label>
                    {url && (
                      <button type="button" onClick={() => update(editing.id, { [slot]: null })}
                        className="w-full rounded-lg px-2 py-1 text-[11px] font-semibold text-danger hover:bg-danger/10">
                        Remove image
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setEditingId(null)}>Done</Button>
            </div>
          </div>
        )}
      </Modal>

      {previewing && previewItems.length > 0 && (
        <PopupCarousel items={previewItems} lang={previewLang} forceDevice={previewDevice}
          onClose={() => setPreviewing(false)} />
      )}
    </Card>
  );
}
