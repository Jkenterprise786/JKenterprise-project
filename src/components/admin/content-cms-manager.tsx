import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  Save,
  RefreshCw,
  Sparkles,
  Quote,
  Megaphone,
  Dumbbell,
  CheckCircle2,
  Sliders,
  Eye,
  Plus,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { saveSiteContent, getLocalSiteContent } from "@/lib/admin-remote-store";

interface ContentCmsManagerProps {
  siteContent: Record<string, any>;
  onRefresh: () => Promise<void>;
}

export function ContentCmsManager({ siteContent: propContent, onRefresh }: ContentCmsManagerProps) {
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("hero");

  const siteContent = propContent && Object.keys(propContent).length > 0 ? propContent : getLocalSiteContent();

  // Hero Section State
  const [heroHeadline, setHeroHeadline] = useState(
    siteContent?.hero_section?.headline || "Sculpt Your Ultimate Strength & Physique"
  );
  const [heroSubtitle, setHeroSubtitle] = useState(
    siteContent?.hero_section?.subtitle ||
      "AI-guided hyper-personalized workouts, real-time computer vision pose analysis, and scientific nutrition tracking."
  );
  const [heroBadge, setHeroBadge] = useState(
    siteContent?.hero_section?.badge_text || "FitFusion v8.0 Active"
  );
  const [heroCtaPrimary, setHeroCtaPrimary] = useState(
    siteContent?.hero_section?.cta_primary || "Start Workout"
  );
  const [heroCtaSecondary, setHeroCtaSecondary] = useState(
    siteContent?.hero_section?.cta_secondary || "Explore Plans"
  );

  // Quote State
  const [quoteText, setQuoteText] = useState(
    siteContent?.motivation_quote?.quote ||
      "Discipline is choosing between what you want now and what you want most."
  );
  const [quoteAuthor, setQuoteAuthor] = useState(
    siteContent?.motivation_quote?.author || "FitFusion Coaching"
  );
  const [quoteCategory, setQuoteCategory] = useState(
    siteContent?.motivation_quote?.category || "strength"
  );

  // Workout Catalog Notice
  const [workoutTitle, setWorkoutTitle] = useState(
    siteContent?.workout_catalog_notice?.title || "Fresh Workouts Available"
  );
  const [workoutNotice, setWorkoutNotice] = useState(
    siteContent?.workout_catalog_notice?.notice ||
      "New high-intensity resistance training routines added this week."
  );
  const [workoutBadge, setWorkoutBadge] = useState(
    siteContent?.workout_catalog_notice?.badge || "Updated"
  );

  // Announcement Banner
  const [bannerActive, setBannerActive] = useState<boolean>(
    siteContent?.announcement_banner?.active ?? true
  );
  const [bannerText, setBannerText] = useState(
    siteContent?.announcement_banner?.text ||
      "FitFusion v8.0 Centralized Remote Admin is now live with real-time controls!"
  );
  const [bannerActionLabel, setBannerActionLabel] = useState(
    siteContent?.announcement_banner?.action_label || "View Details"
  );
  const [bannerActionUrl, setBannerActionUrl] = useState(
    siteContent?.announcement_banner?.action_url || "/admin"
  );

  // Update local states when siteContent prop changes
  useEffect(() => {
    if (siteContent?.hero_section) {
      setHeroHeadline(siteContent.hero_section.headline || "");
      setHeroSubtitle(siteContent.hero_section.subtitle || "");
      setHeroBadge(siteContent.hero_section.badge_text || "");
      setHeroCtaPrimary(siteContent.hero_section.cta_primary || "");
      setHeroCtaSecondary(siteContent.hero_section.cta_secondary || "");
    }
    if (siteContent?.motivation_quote) {
      setQuoteText(siteContent.motivation_quote.quote || "");
      setQuoteAuthor(siteContent.motivation_quote.author || "");
      setQuoteCategory(siteContent.motivation_quote.category || "");
    }
    if (siteContent?.workout_catalog_notice) {
      setWorkoutTitle(siteContent.workout_catalog_notice.title || "");
      setWorkoutNotice(siteContent.workout_catalog_notice.notice || "");
      setWorkoutBadge(siteContent.workout_catalog_notice.badge || "");
    }
    if (siteContent?.announcement_banner) {
      setBannerActive(siteContent.announcement_banner.active ?? true);
      setBannerText(siteContent.announcement_banner.text || "");
      setBannerActionLabel(siteContent.announcement_banner.action_label || "");
      setBannerActionUrl(siteContent.announcement_banner.action_url || "");
    }
  }, [siteContent]);

  // Generic Save Helper
  const saveSectionContent = async (key: string, section: string, content: Record<string, any>) => {
    setSaving(true);
    try {
      await saveSiteContent(key, section, content);

      toast.success("Content Saved & Broadcast Live", {
        description: `Section "${key}" updated across all active devices.`,
      });

      await onRefresh();
    } catch (err: any) {
      toast.error("Save Failed", { description: err?.message || "Storage error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-lg">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight">Content & CMS Remote Manager</h2>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30">
              Live Realtime Engine
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Instantly customize banners, hero headlines, motivational quotes, and public announcements without redeploying code.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={saving}
          className="gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${saving ? "animate-spin" : ""}`} />
          Reload Content
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-2 md:grid-cols-4 w-full h-auto p-1.5 bg-muted/50 backdrop-blur-md rounded-xl">
          <TabsTrigger value="hero" className="gap-2 py-2.5">
            <Sparkles className="w-4 h-4" />
            <span>Hero Section</span>
          </TabsTrigger>
          <TabsTrigger value="quote" className="gap-2 py-2.5">
            <Quote className="w-4 h-4" />
            <span>Motivation Quote</span>
          </TabsTrigger>
          <TabsTrigger value="workouts" className="gap-2 py-2.5">
            <Dumbbell className="w-4 h-4" />
            <span>Workout Notice</span>
          </TabsTrigger>
          <TabsTrigger value="banner" className="gap-2 py-2.5">
            <Megaphone className="w-4 h-4" />
            <span>Top Banner</span>
          </TabsTrigger>
        </TabsList>

        {/* 1. Hero Section Tab */}
        <TabsContent value="hero">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-xl">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  Edit Homepage Hero Elements
                </CardTitle>
                <CardDescription>
                  Modify the central headline and calls to action shown to users upon landing.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Badge Text</Label>
                  <Input
                    value={heroBadge}
                    onChange={(e) => setHeroBadge(e.target.value)}
                    placeholder="e.g. FitFusion v8.0 Active"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Main Headline</Label>
                  <Input
                    value={heroHeadline}
                    onChange={(e) => setHeroHeadline(e.target.value)}
                    placeholder="e.g. Sculpt Your Ultimate Strength"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Subtitle Description</Label>
                  <Textarea
                    rows={3}
                    value={heroSubtitle}
                    onChange={(e) => setHeroSubtitle(e.target.value)}
                    placeholder="Describe the application value proposition…"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Primary CTA</Label>
                    <Input
                      value={heroCtaPrimary}
                      onChange={(e) => setHeroCtaPrimary(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Secondary CTA</Label>
                    <Input
                      value={heroCtaSecondary}
                      onChange={(e) => setHeroCtaSecondary(e.target.value)}
                    />
                  </div>
                </div>

                <Button
                  onClick={() =>
                    saveSectionContent("hero_section", "home", {
                      headline: heroHeadline,
                      subtitle: heroSubtitle,
                      badge_text: heroBadge,
                      cta_primary: heroCtaPrimary,
                      cta_secondary: heroCtaSecondary,
                    })
                  }
                  disabled={saving}
                  className="w-full gap-2 mt-2"
                >
                  <Save className="w-4 h-4" />
                  {saving ? "Publishing…" : "Save & Broadcast Hero"}
                </Button>
              </CardContent>
            </Card>

            {/* Live Preview */}
            <Card className="border border-white/20 dark:border-white/10 bg-gradient-to-br from-primary/5 via-accent/5 to-slate-900/40 backdrop-blur-xl shadow-xl flex flex-col">
              <CardHeader className="border-b border-border/40 pb-3">
                <CardTitle className="text-xs font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <Eye className="w-3.5 h-3.5 text-primary" />
                  Client Preview Simulation
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-center items-center text-center p-8 space-y-4">
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30">
                  {heroBadge || "Badge Placeholder"}
                </Badge>
                <h1 className="text-2xl font-black tracking-tight text-foreground max-w-sm">
                  {heroHeadline || "Headline Placeholder"}
                </h1>
                <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
                  {heroSubtitle || "Subtitle placeholder text will render here."}
                </p>
                <div className="flex items-center gap-3 pt-2">
                  <Button size="sm" className="text-xs font-semibold">
                    {heroCtaPrimary || "Primary"}
                  </Button>
                  <Button size="sm" variant="outline" className="text-xs font-semibold">
                    {heroCtaSecondary || "Secondary"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 2. Quote Tab */}
        <TabsContent value="quote">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-xl">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Quote className="w-4 h-4 text-primary" />
                  Daily Motivation Quote
                </CardTitle>
                <CardDescription>
                  Inspirational quote displayed across workout dashboards.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Quote Text</Label>
                  <Textarea
                    rows={3}
                    value={quoteText}
                    onChange={(e) => setQuoteText(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Author / Source</Label>
                    <Input
                      value={quoteAuthor}
                      onChange={(e) => setQuoteAuthor(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Input
                      value={quoteCategory}
                      onChange={(e) => setQuoteCategory(e.target.value)}
                    />
                  </div>
                </div>

                <Button
                  onClick={() =>
                    saveSectionContent("motivation_quote", "home", {
                      quote: quoteText,
                      author: quoteAuthor,
                      category: quoteCategory,
                    })
                  }
                  disabled={saving}
                  className="w-full gap-2 mt-2"
                >
                  <Save className="w-4 h-4" />
                  {saving ? "Publishing…" : "Save & Broadcast Quote"}
                </Button>
              </CardContent>
            </Card>

            {/* Quote Preview */}
            <Card className="border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-xl flex flex-col justify-center p-8 text-center space-y-4">
              <Quote className="w-8 h-8 text-primary/40 mx-auto" />
              <p className="text-base italic font-serif text-foreground">
                "{quoteText || "Enter a quote…"}"
              </p>
              <div className="text-xs font-semibold text-primary">
                — {quoteAuthor || "Author"}
              </div>
              <Badge variant="secondary" className="mx-auto text-[10px]">
                {quoteCategory || "general"}
              </Badge>
            </Card>
          </div>
        </TabsContent>

        {/* 3. Workout Catalog Notice */}
        <TabsContent value="workouts">
          <Card className="max-w-2xl mx-auto border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-xl">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-primary" />
                Workout Catalog Banner & Notices
              </CardTitle>
              <CardDescription>
                Public notice shown above exercise rosters and custom workout builders.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Notice Title</Label>
                <Input
                  value={workoutTitle}
                  onChange={(e) => setWorkoutTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Notice Description</Label>
                <Textarea
                  rows={2}
                  value={workoutNotice}
                  onChange={(e) => setWorkoutNotice(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Badge Label</Label>
                <Input
                  value={workoutBadge}
                  onChange={(e) => setWorkoutBadge(e.target.value)}
                />
              </div>

              <Button
                onClick={() =>
                  saveSectionContent("workout_catalog_notice", "workouts", {
                    title: workoutTitle,
                    notice: workoutNotice,
                    badge: workoutBadge,
                  })
                }
                disabled={saving}
                className="w-full gap-2 mt-2"
              >
                <Save className="w-4 h-4" />
                {saving ? "Publishing…" : "Save & Broadcast Notice"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. Top Announcement Banner */}
        <TabsContent value="banner">
          <Card className="max-w-2xl mx-auto border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-xl">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-primary" />
                  Universal In-App Announcement Banner
                </CardTitle>
                <Switch
                  checked={bannerActive}
                  onCheckedChange={setBannerActive}
                />
              </div>
              <CardDescription>
                When active, displays a floating alert strip at the top of every screen.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Announcement Message</Label>
                <Textarea
                  rows={2}
                  value={bannerText}
                  onChange={(e) => setBannerText(e.target.value)}
                  placeholder="e.g. FitFusion v8.0 is now live!"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Button Label</Label>
                  <Input
                    value={bannerActionLabel}
                    onChange={(e) => setBannerActionLabel(e.target.value)}
                    placeholder="e.g. View Details"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Destination Route / URL</Label>
                  <Input
                    value={bannerActionUrl}
                    onChange={(e) => setBannerActionUrl(e.target.value)}
                    placeholder="e.g. /admin or /workouts"
                  />
                </div>
              </div>

              <Button
                onClick={() =>
                  saveSectionContent("announcement_banner", "global", {
                    active: bannerActive,
                    text: bannerText,
                    action_label: bannerActionLabel,
                    action_url: bannerActionUrl,
                  })
                }
                disabled={saving}
                className="w-full gap-2 mt-2"
              >
                <Save className="w-4 h-4" />
                {saving ? "Publishing…" : "Save & Broadcast Banner"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
