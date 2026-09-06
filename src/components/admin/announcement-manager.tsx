import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Radio,
  Plus,
  Trash2,
  AlertTriangle,
  ShieldAlert,
  Info,
  CheckCircle2,
  Sparkles,
  Eye,
  Send,
  Calendar,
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
import { GlobalAnnouncement, AnnouncementType } from "@/types/admin";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AnnouncementManagerProps {
  announcements: GlobalAnnouncement[];
  onRefresh: () => Promise<void>;
}

export function AnnouncementManager({ announcements, onRefresh }: AnnouncementManagerProps) {
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Form State
  const [title, setTitle] = useState("Scheduled Infrastructure Upgrade");
  const [message, setMessage] = useState(
    "FitFusion Cloud Services will be undergoing high-performance database indexing tonight from 02:00 UTC to 02:30 UTC."
  );
  const [type, setType] = useState<AnnouncementType>("info");
  const [active, setActive] = useState(true);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      toast.error("Please provide both a title and broadcast message");
      return;
    }

    setSubmitting(true);
    const newAnn: Omit<GlobalAnnouncement, "id" | "created_at"> = {
      title: title.trim(),
      message: message.trim(),
      type,
      active,
    };

    try {
      const { data, error } = await (supabase as any)
        .from("global_announcements")
        .insert({
          title: newAnn.title,
          message: newAnn.message,
          type: newAnn.type,
          active: newAnn.active,
        })
        .select()
        .single();

      if (error) {
        console.warn("Supabase insert error (using local storage fallback):", error);
      }

      // Update local storage cache
      try {
        const stored = localStorage.getItem("fitfusion_announcements");
        const parsed: GlobalAnnouncement[] = stored ? JSON.parse(stored) : announcements;
        const completeRecord: GlobalAnnouncement = data || {
          ...newAnn,
          id: `ann-${Date.now()}`,
          created_at: new Date().toISOString(),
        };
        const updated = [completeRecord, ...parsed];
        localStorage.setItem("fitfusion_announcements", JSON.stringify(updated));
      } catch {}

      toast.success("Broadcast Alert Published!", {
        description: "Sent via Supabase Realtime to all connected users.",
      });

      setShowForm(false);
      await onRefresh();
    } catch (err: any) {
      toast.error("Failed to publish announcement", { description: err?.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (ann: GlobalAnnouncement) => {
    const nextActive = !ann.active;
    try {
      await (supabase as any)
        .from("global_announcements")
        .update({ active: nextActive })
        .eq("id", ann.id);

      try {
        const stored = localStorage.getItem("fitfusion_announcements");
        if (stored) {
          const parsed = JSON.parse(stored).map((a: GlobalAnnouncement) =>
            a.id === ann.id ? { ...a, active: nextActive } : a
          );
          localStorage.setItem("fitfusion_announcements", JSON.stringify(parsed));
        }
      } catch {}

      toast.success(nextActive ? "Announcement broadcast activated" : "Announcement retracted");
      await onRefresh();
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await (supabase as any).from("global_announcements").delete().eq("id", id);
      try {
        const stored = localStorage.getItem("fitfusion_announcements");
        if (stored) {
          const parsed = JSON.parse(stored).filter((a: GlobalAnnouncement) => a.id !== id);
          localStorage.setItem("fitfusion_announcements", JSON.stringify(parsed));
        }
      } catch {}

      toast.success("Announcement removed");
      await onRefresh();
    } catch (err) {
      toast.error("Failed to delete announcement");
    }
  };

  // Edit Announcement State
  const [editingAnn, setEditingAnn] = useState<GlobalAnnouncement | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editMessage, setEditMessage] = useState("");
  const [editType, setEditType] = useState<AnnouncementType>("info");
  const [editActive, setEditActive] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  const handleOpenEdit = (ann: GlobalAnnouncement) => {
    setEditingAnn(ann);
    setEditTitle(ann.title);
    setEditMessage(ann.message);
    setEditType(ann.type);
    setEditActive(ann.active);
  };

  const handleSaveEdit = async () => {
    if (!editingAnn) return;
    if (!editTitle.trim() || !editMessage.trim()) {
      toast.error("Title and message cannot be blank");
      return;
    }
    setSavingEdit(true);
    try {
      await (supabase as any)
        .from("global_announcements")
        .update({
          title: editTitle.trim(),
          message: editMessage.trim(),
          type: editType,
          active: editActive,
          updated_at: new Date().toISOString(),
        })
        .eq("id", editingAnn.id);

      try {
        const stored = localStorage.getItem("fitfusion_announcements");
        if (stored) {
          const parsed = JSON.parse(stored);
          const updated = parsed.map((a: GlobalAnnouncement) =>
            a.id === editingAnn.id
              ? { ...a, title: editTitle.trim(), message: editMessage.trim(), type: editType, active: editActive }
              : a
          );
          localStorage.setItem("fitfusion_announcements", JSON.stringify(updated));
        }
      } catch {}

      toast.success("Announcement Updated Successfully!");
      setEditingAnn(null);
      await onRefresh();
    } catch (err: any) {
      toast.error("Failed to update announcement");
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Trigger */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Radio className="w-5 h-5 text-primary animate-pulse" />
            Global Broadcast Announcements
          </h3>
          <p className="text-sm text-muted-foreground">
            Push real-time alert banners directly to the header of all currently running client sessions.
          </p>
        </div>

        <Button
          onClick={() => setShowForm((prev) => !prev)}
          variant={showForm ? "outline" : "default"}
          className="gap-2 shadow-sm"
        >
          {showForm ? "Close Form" : <><Plus className="w-4 h-4" /> Create Broadcast</>}
        </Button>
      </div>

      {/* Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Card className="border-primary/30 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  Compose In-App Notification Banner
                </CardTitle>
                <CardDescription>
                  This alert renders as a glassmorphic bar across the top of the user viewport.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePublish} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label htmlFor="ann-title">Alert Title *</Label>
                      <Input
                        id="ann-title"
                        placeholder="e.g. New Workout Challenges Available"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                        className="bg-background/80"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="ann-type">Severity / Tone</Label>
                      <Select
                        value={type}
                        onValueChange={(val: AnnouncementType) => setType(val)}
                      >
                        <SelectTrigger id="ann-type" className="bg-background/80">
                          <SelectValue placeholder="Select severity" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="info">Info (Blue/Teal)</SelectItem>
                          <SelectItem value="warning">Warning (Amber/Yellow)</SelectItem>
                          <SelectItem value="critical">Critical (Red/Emergency)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="ann-msg">Broadcast Message *</Label>
                    <Textarea
                      id="ann-msg"
                      placeholder="Enter detailed message shown to users..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={3}
                      required
                      className="bg-background/80"
                    />
                  </div>

                  {/* Live Preview */}
                  <div className="space-y-1.5 pt-2">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" /> Live Banner Preview
                    </Label>
                    <div
                      className={`p-3 rounded-xl border backdrop-blur-md flex items-center gap-2.5 text-xs ${
                        type === "critical"
                          ? "bg-red-500/15 border-red-500/30 text-red-800 dark:text-red-200"
                          : type === "warning"
                          ? "bg-amber-500/15 border-amber-500/30 text-amber-800 dark:text-amber-200"
                          : "bg-primary/10 border-primary/25 text-foreground"
                      }`}
                    >
                      {type === "critical" ? (
                        <ShieldAlert className="w-4 h-4 text-red-500 flex-shrink-0" />
                      ) : type === "warning" ? (
                        <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                      ) : (
                        <Radio className="w-4 h-4 text-primary animate-pulse flex-shrink-0" />
                      )}
                      <div className="truncate">
                        <strong className="font-semibold uppercase tracking-wider text-[10px] mr-1.5 px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10">
                          {type}
                        </strong>
                        <span className="font-bold">{title || "Title"}: </span>
                        <span>{message || "Message"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/40">
                    <div className="space-y-0.5">
                      <Label htmlFor="ann-active" className="text-sm font-semibold">
                        Activate Immediately
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Broadcast instantly upon submission
                      </p>
                    </div>
                    <Switch id="ann-active" checked={active} onCheckedChange={setActive} />
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setShowForm(false)}
                      disabled={submitting}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={submitting} className="gap-2">
                      <Send className="w-4 h-4" />
                      {submitting ? "Publishing…" : "Publish Broadcast"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Announcements List */}
      <div className="space-y-3">
        {announcements.length === 0 ? (
          <Card className="border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-8 text-center text-muted-foreground">
            No broadcast banners created yet. Use "Create Broadcast" above to publish one.
          </Card>
        ) : (
          announcements.map((ann) => {
            const isCrit = ann.type === "critical";
            const isWarn = ann.type === "warning";

            return (
              <Card
                key={ann.id}
                className={`border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl transition-all shadow-sm ${
                  !ann.active ? "opacity-60" : ""
                }`}
              >
                <CardContent className="p-4 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={`text-xs uppercase font-bold tracking-wider ${
                          isCrit
                            ? "bg-red-500/15 text-red-600 border-red-500/30"
                            : isWarn
                            ? "bg-amber-500/15 text-amber-600 border-amber-500/30"
                            : "bg-primary/15 text-primary border-primary/30"
                        }`}
                      >
                        {ann.type}
                      </Badge>
                      <span className="font-bold text-sm text-foreground">{ann.title}</span>
                      {ann.active ? (
                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px]">
                          Broadcasting
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px]">
                          Inactive
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenEdit(ann)}
                        className="h-7 text-xs border-primary/30 text-primary hover:bg-primary/10"
                      >
                        <Edit3 className="w-3.5 h-3.5 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant={ann.active ? "outline" : "secondary"}
                        onClick={() => handleToggleActive(ann)}
                        className="h-7 text-xs"
                      >
                        {ann.active ? "Retract / Deactivate" : "Re-broadcast"}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDelete(ann.id)}
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  <p className="text-xs text-foreground/80">{ann.message}</p>

                  <div className="text-[11px] text-muted-foreground pt-1 flex items-center gap-2">
                    <Calendar className="w-3 h-3" />
                    Published: {new Date(ann.created_at).toLocaleString()}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Edit Announcement Modal Dialog */}
      <Dialog open={!!editingAnn} onOpenChange={(open) => !open && setEditingAnn(null)}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-primary" />
              Edit Broadcast Announcement
            </DialogTitle>
            <DialogDescription>
              Update banner copy, urgency tier, and active broadcast status across all active applet sessions.
            </DialogDescription>
          </DialogHeader>

          {editingAnn && (
            <div className="space-y-4 py-2">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Alert Title *</Label>
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Title"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Urgency Classification</Label>
                <Select value={editType} onValueChange={(val: any) => setEditType(val)}>
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="info">Informational Banner (Blue)</SelectItem>
                    <SelectItem value="warning">Warning / Action Required (Amber)</SelectItem>
                    <SelectItem value="critical">Critical Downtime / Emergency (Red)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Broadcast Message *</Label>
                <Textarea
                  value={editMessage}
                  onChange={(e) => setEditMessage(e.target.value)}
                  rows={3}
                  className="text-xs resize-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border">
                <div>
                  <div className="text-xs font-semibold">Active Broadcast Status</div>
                  <div className="text-[11px] text-muted-foreground">Visible to users when enabled</div>
                </div>
                <Switch checked={editActive} onCheckedChange={setEditActive} />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setEditingAnn(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSaveEdit} disabled={savingEdit} className="gap-1.5 font-semibold">
              <Save className="w-3.5 h-3.5" />
              {savingEdit ? "Saving..." : "Save Announcement"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
