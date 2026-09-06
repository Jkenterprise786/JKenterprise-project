import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Package,
  Plus,
  Trash2,
  AlertOctagon,
  Check,
  Download,
  Calendar,
  Layers,
  Sparkles,
  ExternalLink,
  ShieldAlert,
  Radio,
  Clock,
  ArrowRight,
  Edit3,
  Save,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AppRelease, ReleaseChannel } from "@/types/admin";
import { toast } from "sonner";
import {
  saveAppRelease,
  toggleAppReleaseActive,
  deleteAppRelease,
  getLocalReleases,
} from "@/lib/admin-remote-store";

interface ReleaseManagerProps {
  releases: AppRelease[];
  onRefresh: () => Promise<void>;
}

export function ReleaseManager({ releases: propReleases, onRefresh }: ReleaseManagerProps) {
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [localReleases, setLocalReleases] = useState<AppRelease[]>(() => {
    return propReleases?.length ? propReleases : getLocalReleases();
  });

  React.useEffect(() => {
    if (propReleases?.length) {
      setLocalReleases(propReleases);
    }
  }, [propReleases]);

  const releases = localReleases.length > 0 ? localReleases : getLocalReleases();

  // Form State
  const [version, setVersion] = useState("v8.1.0");
  const [minVersion, setMinVersion] = useState("1.0.0");
  const [channel, setChannel] = useState<ReleaseChannel>("stable");
  const [title, setTitle] = useState("Performance & Realtime Sync Update");
  const [mandatory, setMandatory] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(
    "https://github.com/crepychat45/fit-fusion-mobile/releases/latest"
  );
  const [changelogItems, setChangelogItems] = useState<string[]>([
    "Instant live broadcast configuration without app rebuild",
    "Optimized workout plan generation latency by 45%",
    "Resolved cache invalidation edge case in PWA offline mode",
  ]);
  const [newItemText, setNewItemText] = useState("");

  const handleAddChangelogItem = () => {
    if (!newItemText.trim()) return;
    setChangelogItems((prev) => [...prev, newItemText.trim()]);
    setNewItemText("");
  };

  const handleRemoveChangelogItem = (index: number) => {
    setChangelogItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmitRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!version.trim() || !title.trim()) {
      toast.error("Please fill in version and release title");
      return;
    }
    if (changelogItems.length === 0) {
      toast.error("Please add at least one changelog bullet item");
      return;
    }

    setSubmitting(true);
    const newRelease: AppRelease = {
      id: `rel-${Date.now()}`,
      version: version.trim(),
      min_version: minVersion.trim() || "1.0.0",
      channel,
      title: title.trim(),
      changelog: changelogItems,
      mandatory,
      download_url: downloadUrl.trim() || null,
      active: true,
      published: true,
      created_at: new Date().toISOString(),
    };

    try {
      const updated = await saveAppRelease(newRelease);
      setLocalReleases(updated);

      toast.success(`Published ${newRelease.version} to ${newRelease.channel.toUpperCase()} channel!`, {
        description: mandatory ? "Marked as Mandatory for all clients." : "Available immediately to users on the Update page.",
      });

      setShowForm(false);
      await onRefresh();
    } catch (err: any) {
      toast.error("Failed to publish release", { description: err?.message || String(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (rel: AppRelease) => {
    const nextActive = !rel.active;
    try {
      const updated = await toggleAppReleaseActive(rel.id, nextActive);
      setLocalReleases(updated);
      toast.success(nextActive ? `Release ${rel.version} re-activated` : `Release ${rel.version} revoked`);
      await onRefresh();
    } catch (err) {
      toast.error("Failed to update release status");
    }
  };

  const handleDeleteRelease = async (id: string, ver: string) => {
    if (!confirm(`Are you sure you want to permanently delete ${ver}?`)) return;

    try {
      const updated = await deleteAppRelease(id);
      setLocalReleases(updated);
      toast.success(`Release ${ver} deleted`);
      await onRefresh();
    } catch (err) {
      toast.error("Failed to delete release");
    }
  };

  // Edit Release State
  const [editingRel, setEditingRel] = useState<AppRelease | null>(null);
  const [editVersion, setEditVersion] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editChannel, setEditChannel] = useState<ReleaseChannel>("stable");
  const [editMandatory, setEditMandatory] = useState(false);
  const [editActive, setEditActive] = useState(true);
  const [editDownloadUrl, setEditDownloadUrl] = useState("");
  const [editChangelogText, setEditChangelogText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const handleOpenEdit = (rel: AppRelease) => {
    setEditingRel(rel);
    setEditVersion(rel.version);
    setEditTitle(rel.title);
    setEditChannel(rel.channel);
    setEditMandatory(!!rel.mandatory);
    setEditActive(!!rel.active);
    setEditDownloadUrl(rel.download_url || "");
    setEditChangelogText(rel.changelog?.join("\n") || "");
  };

  const handleSaveEdit = async () => {
    if (!editingRel) return;
    if (!editVersion.trim() || !editTitle.trim()) {
      toast.error("Version and title cannot be blank");
      return;
    }
    setSavingEdit(true);
    try {
      const changelog = editChangelogText
        .split("\n")
        .map((l) => l.trim().replace(/^[-*•]\s*/, ""))
        .filter(Boolean);

      const updatedRelease: AppRelease = {
        ...editingRel,
        version: editVersion.trim(),
        title: editTitle.trim(),
        channel: editChannel,
        mandatory: editMandatory,
        active: editActive,
        download_url: editDownloadUrl.trim() || undefined,
        changelog,
      };

      const updatedList = await saveAppRelease(updatedRelease);
      setLocalReleases(updatedList);
      toast.success(`Release ${updatedRelease.version} Updated Successfully!`);
      setEditingRel(null);
      await onRefresh();
    } catch (err: any) {
      toast.error("Failed to update release");
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Add Button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            Release Management Hub
          </h3>
          <p className="text-sm text-muted-foreground">
            Deploy versioned updates to the Stable or Beta channel, manage mandatory rollouts, and curate changelogs.
          </p>
        </div>

        <Button
          onClick={() => setShowForm((prev) => !prev)}
          variant={showForm ? "outline" : "default"}
          className="gap-2 shadow-sm"
        >
          {showForm ? "Close Form" : <><Plus className="w-4 h-4" /> Push New Release</>}
        </Button>
      </div>

      {/* New Release Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Card className="border-primary/30 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl shadow-lg">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      Deploy New FitFusion Release
                    </CardTitle>
                    <CardDescription>
                      Broadcasting a release sends an instant Realtime packet to all running web and mobile clients and displays on the Update page.
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20">
                    Live Broadcast
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitRelease} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="ver">Version String *</Label>
                      <Input
                        id="ver"
                        placeholder="e.g. v8.1.0"
                        value={version}
                        onChange={(e) => setVersion(e.target.value)}
                        required
                        className="bg-background/70 font-mono"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="min-ver">Minimum Supported Version</Label>
                      <Input
                        id="min-ver"
                        placeholder="e.g. 1.0.0"
                        value={minVersion}
                        onChange={(e) => setMinVersion(e.target.value)}
                        className="bg-background/70 font-mono"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="chan">Deployment Channel</Label>
                      <Select
                        value={channel}
                        onValueChange={(val: ReleaseChannel) => setChannel(val)}
                      >
                        <SelectTrigger id="chan" className="bg-background/70">
                          <SelectValue placeholder="Select channel" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="stable">Stable (All Users)</SelectItem>
                          <SelectItem value="beta">Beta (Beta Opt-In Users Only)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="title">Release Title *</Label>
                    <Input
                      id="title"
                      placeholder="e.g. Spring Performance & Realtime Release"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                      className="bg-background/70"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="url">Download / Repository Asset URL (Optional)</Label>
                    <Input
                      id="url"
                      placeholder="https://github.com/..."
                      value={downloadUrl}
                      onChange={(e) => setDownloadUrl(e.target.value)}
                      className="bg-background/70 font-mono text-xs"
                    />
                  </div>

                  {/* Mandatory Toggle */}
                  <div className="flex items-center justify-between p-4 rounded-xl border border-white/20 dark:border-white/10 bg-muted/40">
                    <div className="space-y-0.5">
                      <Label htmlFor="mand" className="text-sm font-semibold flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-amber-500" />
                        Mandatory / Force Update
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Requires client apps to update and reload immediately upon receiving the broadcast.
                      </p>
                    </div>
                    <Switch
                      id="mand"
                      checked={mandatory}
                      onCheckedChange={setMandatory}
                    />
                  </div>

                  {/* Changelog Builder */}
                  <div className="space-y-3">
                    <Label className="text-sm font-semibold">Changelog Highlights ({changelogItems.length} items)</Label>
                    
                    <div className="flex gap-2">
                      <Input
                        placeholder="Add bullet point (e.g. Added dark mode auto-switch)..."
                        value={newItemText}
                        onChange={(e) => setNewItemText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddChangelogItem();
                          }
                        }}
                        className="bg-background/70"
                      />
                      <Button
                        type="button"
                        onClick={handleAddChangelogItem}
                        variant="secondary"
                        className="flex-shrink-0"
                      >
                        Add Item
                      </Button>
                    </div>

                    <div className="space-y-2 pt-1">
                      {changelogItems.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-background/80 border border-border text-sm"
                        >
                          <div className="flex items-start gap-2 text-xs sm:text-sm">
                            <span className="text-primary font-bold mt-0.5">•</span>
                            <span>{item}</span>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveChangelogItem(idx)}
                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setShowForm(false)}
                      disabled={submitting}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={submitting} className="gap-2">
                      {submitting ? "Broadcasting…" : "Broadcast Release Now"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Releases List */}
      <div className="space-y-4">
        {releases.map((rel) => {
          const isBeta = rel.channel === "beta";
          return (
            <Card
              key={rel.id}
              className={`border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl transition-all shadow-sm ${
                !rel.active ? "opacity-60 grayscale-[40%]" : ""
              }`}
            >
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xl font-bold font-mono text-foreground">
                      {rel.version}
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-xs capitalize font-semibold ${
                        isBeta
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                          : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                      }`}
                    >
                      {rel.channel}
                    </Badge>
                    {rel.mandatory && (
                      <Badge className="bg-red-500 text-white text-[10px] font-bold uppercase tracking-wider">
                        Mandatory
                      </Badge>
                    )}
                    {!rel.active && (
                      <Badge variant="secondary" className="text-[10px] uppercase font-bold text-muted-foreground">
                        Revoked / Deprecated
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenEdit(rel)}
                      className="h-8 text-xs font-medium border-primary/30 text-primary hover:bg-primary/10"
                    >
                      <Edit3 className="w-3.5 h-3.5 mr-1" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant={rel.active ? "outline" : "secondary"}
                      onClick={() => handleToggleActive(rel)}
                      className="h-8 text-xs font-medium"
                    >
                      {rel.active ? "Revoke / Deprecate" : "Re-activate"}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDeleteRelease(rel.id, rel.version)}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      title="Delete release"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <CardTitle className="text-base font-semibold text-foreground pt-1">
                  {rel.title}
                </CardTitle>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(rel.created_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                  <span>Min Client: {rel.min_version || "1.0.0"}</span>
                  {rel.download_url && (
                    <a
                      href={rel.download_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-primary hover:underline"
                    >
                      Package Asset <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </CardHeader>

              {rel.changelog && rel.changelog.length > 0 && (
                <CardContent className="pt-0">
                  <div className="rounded-xl bg-background/50 border border-border/50 p-3 space-y-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
                      Changelog Entries
                    </span>
                    <ul className="space-y-1 text-xs sm:text-sm text-foreground/90">
                      {rel.changelog.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-primary font-bold">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {/* Edit Release Modal Dialog */}
      <Dialog open={!!editingRel} onOpenChange={(open) => !open && setEditingRel(null)}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-primary" />
              Edit Release Distribution
            </DialogTitle>
            <DialogDescription>
              Modify release version numbers, rollout channel, changelog notes, and mandatory enforcement.
            </DialogDescription>
          </DialogHeader>

          {editingRel && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Semantic Version *</Label>
                  <Input
                    value={editVersion}
                    onChange={(e) => setEditVersion(e.target.value)}
                    placeholder="e.g. 2.5.0"
                    className="text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Distribution Channel</Label>
                  <Select value={editChannel} onValueChange={(val: any) => setEditChannel(val)}>
                    <SelectTrigger className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="stable">Stable (All Users)</SelectItem>
                      <SelectItem value="beta">Beta Channel (Testers Only)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Release Headline Title *</Label>
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="e.g. AI Vision Form Tracking & Stability"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Changelog Items (One per line)</Label>
                <Textarea
                  value={editChangelogText}
                  onChange={(e) => setEditChangelogText(e.target.value)}
                  rows={4}
                  placeholder="Added real-time barbell velocity tracking&#10;Refactored settings layout"
                  className="text-xs resize-none"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Package Asset / Download URL</Label>
                <Input
                  value={editDownloadUrl}
                  onChange={(e) => setEditDownloadUrl(e.target.value)}
                  placeholder="https://..."
                  className="text-xs"
                />
              </div>

              <div className="space-y-3 pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-destructive">Mandatory Update</div>
                    <div className="text-[11px] text-muted-foreground">Forces immediate update banner for users</div>
                  </div>
                  <Switch checked={editMandatory} onCheckedChange={setEditMandatory} />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold">Active Distribution Status</div>
                    <div className="text-[11px] text-muted-foreground">Available to client update checkers</div>
                  </div>
                  <Switch checked={editActive} onCheckedChange={setEditActive} />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setEditingRel(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSaveEdit} disabled={savingEdit} className="gap-1.5 font-semibold">
              <Save className="w-3.5 h-3.5" />
              {savingEdit ? "Saving..." : "Save Release Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
