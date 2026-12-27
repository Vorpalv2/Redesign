"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Inbox,
  LogOut,
  Plus,
  Save,
  Shield,
  Trash2,
  Upload,
  User,
  FolderKanban,
} from "lucide-react";
import { upload as uploadBlobDirect } from "@vercel/blob/client";
import { Wordmark } from "@/components/Wordmark";
import { ProjectMedia } from "@/components/ProjectMedia";
import { isVideoMediaUrl } from "@/lib/media";
import { authClient } from "@/lib/auth-client";

export interface AdminProfileData {
  name: string;
  handle: string;
  roleLine: string;
  email: string;
  location: string;
  timezone: string;
  timezoneLabel: string;
  availability: string;
  bioShort: string;
  portraitUrl: string;
  githubUrl: string;
  linkedinUrl: string;
  legacyPortfolioUrl: string;
  aboutHighlights: string[];
  faqLines: string[];
}

export interface AdminProjectData {
  id: string;
  sortOrder: number;
  name: string;
  tags: string[];
  summary: string;
  architectureNote: string;
  imageUrl: string;
  imageFit: "cover" | "contain-dark";
  liveUrl: string | null;
  githubUrl: string;
  contactAction: boolean;
  year: string;
  visible: boolean;
}

export interface AdminMessageData {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt: string;
}

type TabKey = "profile" | "projects" | "inbox" | "security";

export function AdminDashboardClient({
  initialProfile,
  initialProjects,
  initialMessages,
  twoFactorEnabledInitial,
  resendConfigured,
  adminEmail,
  otpDeliveryEmail,
}: {
  initialProfile: AdminProfileData;
  initialProjects: AdminProjectData[];
  initialMessages: AdminMessageData[];
  twoFactorEnabledInitial: boolean;
  resendConfigured: boolean;
  adminEmail: string;
  otpDeliveryEmail: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("profile");
  const [toast, setToast] = useState<string>("");

  // Profile state
  const [profile, setProfile] = useState<AdminProfileData>(initialProfile);
  const [highlightsText, setHighlightsText] = useState(
    initialProfile.aboutHighlights.join("\n")
  );
  const [faqText, setFaqText] = useState(initialProfile.faqLines.join("\n"));
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPortrait, setUploadingPortrait] = useState(false);

  // Projects state
  const [projectList, setProjectList] = useState<AdminProjectData[]>(initialProjects);
  const [editingId, setEditingId] = useState<string | null>(
    initialProjects[0]?.id ?? null
  );
  const [uploadingProjectImg, setUploadingProjectImg] = useState(false);
  const [savingProject, setSavingProject] = useState(false);

  // Inbox state
  const [messages, setMessages] = useState<AdminMessageData[]>(initialMessages);

  // Security / 2FA state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(twoFactorEnabledInitial);
  const [secPassword, setSecPassword] = useState("");
  const [secBusy, setSecBusy] = useState(false);
  const [secMessage, setSecMessage] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3200);
  };

  const uploadToBlob = async (file: File, folder: "profile" | "projects") => {
    const safeName = (file.name || `upload-${Date.now()}`)
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80);

    // Direct browser-to-Blob upload supports up to 50 MB videos (bypasses 4.5 MB serverless limit)
    if (folder === "projects") {
      const blob = await uploadBlobDirect(`portfolio/projects/${safeName}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/blob-upload",
        clientPayload: "projects",
      });
      return blob.url;
    }

    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", folder);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const json = (await res.json()) as { ok?: boolean; url?: string; error?: string };
    if (!res.ok || !json.ok || !json.url) {
      throw new Error(json.error || "Upload failed");
    }
    return json.url;
  };

  // ---- Profile Handlers ----
  const handlePortraitUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPortrait(true);
    try {
      const url = await uploadToBlob(file, "profile");
      setProfile((prev) => ({ ...prev, portraitUrl: url }));
      notify("Portrait uploaded to Vercel Blob! Click Save Profile to publish.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingPortrait(false);
      e.target.value = "";
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const payload = {
        ...profile,
        aboutHighlights: highlightsText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
        faqLines: faqText.split("\n"),
      };
      const res = await fetch("/api/admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify(json.error || "Could not save profile.");
      } else {
        notify("Profile saved & live site revalidated ✓");
      }
    } finally {
      setSavingProfile(false);
    }
  };

  // ---- Project Handlers ----
  const selectedProject =
    projectList.find((p) => p.id === editingId) ?? projectList[0] ?? null;

  const updateLocalProject = (
    id: string,
    patch: Partial<AdminProjectData>
  ) => {
    setProjectList((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const handleProjectImageUpload = async (
    projectId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProjectImg(true);
    try {
      const url = await uploadToBlob(file, "projects");
      updateLocalProject(projectId, { imageUrl: url });
      notify(
        `${isVideoMediaUrl(url) ? "Video" : "Image"} uploaded to Vercel Blob! Click Save Project to publish.`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingProjectImg(false);
      e.target.value = "";
    }
  };

  const saveSelectedProject = async () => {
    if (!selectedProject) return;
    setSavingProject(true);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selectedProject),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify(json.error || "Could not save project.");
      } else {
        notify(`Saved "${selectedProject.name}" & revalidated live site ✓`);
      }
    } finally {
      setSavingProject(false);
    }
  };

  const addNewProject = async () => {
    const res = await fetch("/api/admin/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "New Project",
        tags: ["NEXT.JS", "TYPESCRIPT"],
        summary: "Short editorial summary of what you built and shipped.",
        architectureNote: "",
        imageUrl: "/images/desktop-wallpaper.jpg",
        githubUrl: profile.githubUrl || "https://github.com/Vorpalv2",
        liveUrl: "",
        contactAction: false,
        visible: true,
      }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      project?: AdminProjectData;
      error?: string;
    };
    if (json.ok && json.project) {
      setProjectList((prev) => [...prev, json.project!]);
      setEditingId(json.project.id);
      notify("Created new project — customize it & upload an image.");
    } else {
      notify(json.error || "Could not create project.");
    }
  };

  const deleteProject = async (id: string) => {
    if (!window.confirm("Delete this project and its uploaded Blob image?")) return;
    const res = await fetch(`/api/admin/projects?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const remaining = projectList.filter((p) => p.id !== id);
      setProjectList(remaining);
      setEditingId(remaining[0]?.id ?? null);
      notify("Project deleted & live site revalidated ✓");
    }
  };

  const moveProject = async (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= projectList.length) return;
    const next = [...projectList];
    const [item] = next.splice(idx, 1);
    next.splice(targetIdx, 0, item);
    const reindexed = next.map((p, i) => ({ ...p, sortOrder: i }));
    setProjectList(reindexed);
    await fetch("/api/admin/projects", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reorder: reindexed.map((p) => p.id) }),
    });
    notify("Project order updated ✓");
  };

  // ---- Inbox Handlers ----
  const markMessageRead = async (id: number, read: boolean) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read } : m)));
    await fetch("/api/admin/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, read }),
    });
  };

  const deleteMessage = async (id: number) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    await fetch(`/api/admin/messages?id=${id}`, { method: "DELETE" });
    notify("Message deleted");
  };

  // ---- Security / Email OTP 2FA Handlers ----
  const toggleTwoFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecBusy(true);
    setSecMessage("");
    try {
      if (!twoFactorEnabled) {
        const res = await authClient.twoFactor.enable({ password: secPassword });
        if (res.error) {
          setSecMessage(res.error.message || "Could not enable 2FA.");
        } else {
          setTwoFactorEnabled(true);
          setSecPassword("");
          setSecMessage("Email OTP 2FA enabled! Next sign-in will email a 6-digit code.");
          router.refresh();
        }
      } else {
        const res = await authClient.twoFactor.disable({ password: secPassword });
        if (res.error) {
          setSecMessage(res.error.message || "Could not disable 2FA.");
        } else {
          setTwoFactorEnabled(false);
          setSecPassword("");
          setSecMessage("Email OTP 2FA disabled.");
          router.refresh();
        }
      }
    } finally {
      setSecBusy(false);
    }
  };

  const handleSignOut = async () => {
    await authClient.signOut();
    router.push("/admin/login");
    router.refresh();
  };

  const unreadCount = messages.filter((m) => !m.read).length;

  return (
    <div className="min-h-[100svh] bg-surface text-crimson">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-crimson/15">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="w-[98px] block text-crimson">
              <Wordmark className="w-full h-auto block" />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 bg-crimson/8 border border-crimson/20 font-mono text-[10px] uppercase tracking-[0.14em]">
              STUDIO ADMIN
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-crimson/25 hover:bg-crimson hover:text-white transition-colors font-mono text-[10.5px] uppercase tracking-wider"
            >
              <span>View Site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-crimson text-white hover:bg-crimson-deep transition-colors font-mono text-[10.5px] uppercase tracking-wider cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-obsidian text-white font-mono text-[11px] uppercase tracking-wider shadow-xl border border-crimson/50 flex items-center gap-2">
          <Check className="w-4 h-4 text-crimson" />
          <span>{toast}</span>
        </div>
      )}

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 md:px-8 py-8">
        {/* Tab Bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-crimson/15 pb-4 mb-8">
          {(
            [
              { id: "profile", label: "About & Profile", icon: User },
              { id: "projects", label: `Projects (${projectList.length})`, icon: FolderKanban },
              {
                id: "inbox",
                label: unreadCount > 0 ? `Inbox (${unreadCount} new)` : `Inbox (${messages.length})`,
                icon: Inbox,
              },
              { id: "security", label: "Security & 2FA", icon: Shield },
            ] as const
          ).map((item) => {
            const IconComp = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                  active
                    ? "bg-crimson text-white"
                    : "bg-white border border-crimson/20 text-crimson hover:border-crimson"
                }`}
              >
                <IconComp className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* ============================================================
            TAB 1: ABOUT ME & PROFILE
            ============================================================ */}
        {tab === "profile" && (
          <form onSubmit={saveProfile} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-6 bg-white border border-crimson/15 p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-crimson/12 pb-4">
                <h2 className="text-2xl font-normal">
                  About Me &amp; <span className="font-serif italic">Profile</span>
                </h2>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-crimson text-white hover:bg-crimson-deep disabled:opacity-60 font-mono text-[11px] uppercase tracking-wider cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingProfile ? "Saving..." : "Save Profile"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Name">
                  <input
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="admin-input"
                  />
                </Field>
                <Field label="Handle">
                  <input
                    value={profile.handle}
                    onChange={(e) => setProfile({ ...profile, handle: e.target.value })}
                    className="admin-input"
                  />
                </Field>
                <Field label="Role Tagline (Header)">
                  <input
                    value={profile.roleLine}
                    onChange={(e) => setProfile({ ...profile, roleLine: e.target.value })}
                    className="admin-input"
                  />
                </Field>
                <Field label="Availability Badge">
                  <input
                    value={profile.availability}
                    onChange={(e) => setProfile({ ...profile, availability: e.target.value })}
                    className="admin-input"
                  />
                </Field>
                <Field label="Location">
                  <input
                    value={profile.location}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                    className="admin-input"
                  />
                </Field>
                <Field label="Public Contact Email">
                  <input
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    className="admin-input"
                  />
                </Field>
              </div>

              <Field label="Hero Short Bio">
                <textarea
                  rows={3}
                  value={profile.bioShort}
                  onChange={(e) => setProfile({ ...profile, bioShort: e.target.value })}
                  className="admin-input resize-none"
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="GitHub URL">
                  <input
                    value={profile.githubUrl}
                    onChange={(e) => setProfile({ ...profile, githubUrl: e.target.value })}
                    className="admin-input"
                  />
                </Field>
                <Field label="LinkedIn URL">
                  <input
                    value={profile.linkedinUrl}
                    onChange={(e) => setProfile({ ...profile, linkedinUrl: e.target.value })}
                    className="admin-input"
                  />
                </Field>
                <Field label="Legacy Portfolio URL">
                  <input
                    value={profile.legacyPortfolioUrl}
                    onChange={(e) =>
                      setProfile({ ...profile, legacyPortfolioUrl: e.target.value })
                    }
                    className="admin-input"
                  />
                </Field>
              </div>

              <Field label="About Highlights (one bullet per line — shown in Aakash.jpg window)">
                <textarea
                  rows={5}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  className="admin-input font-mono text-[12px]"
                />
              </Field>

              <Field label="FAQ.md Lines (shown in Retro Desktop FAQ window)">
                <textarea
                  rows={10}
                  value={faqText}
                  onChange={(e) => setFaqText(e.target.value)}
                  className="admin-input font-mono text-[12px]"
                />
              </Field>
            </div>

            {/* Right Column: Portrait Upload to Vercel Blob */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white border border-crimson/15 p-6">
                <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-crimson/70 mb-3">
                  PORTRAIT PHOTO (VERCEL BLOB)
                </div>
                <div className="aspect-square w-full overflow-hidden border border-crimson/20 bg-surface">
                  <img
                    src={profile.portraitUrl}
                    alt="Current portrait"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <p className="mt-2 font-mono text-[10px] text-crimson/60 break-all">
                  {profile.portraitUrl}
                </p>
                <label className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-crimson text-crimson hover:bg-crimson hover:text-white transition-colors font-mono text-[11px] uppercase tracking-wider cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>
                    {uploadingPortrait ? "Uploading to Blob..." : "Upload New Portrait"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handlePortraitUpload}
                    disabled={uploadingPortrait}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </form>
        )}

        {/* ============================================================
            TAB 2: PROJECTS (SHOWREEL & SELECTED WORK)
            ============================================================ */}
        {tab === "projects" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Ordered List */}
            <div className="lg:col-span-4 space-y-3">
              <button
                type="button"
                onClick={addNewProject}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-crimson text-white hover:bg-crimson-deep font-mono text-[11px] uppercase tracking-wider cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Project</span>
              </button>

              <div className="space-y-2">
                {projectList.map((proj, idx) => (
                  <div
                    key={proj.id}
                    onClick={() => setEditingId(proj.id)}
                    className={`p-3 bg-white border transition-colors cursor-pointer flex items-center gap-3 ${
                      selectedProject?.id === proj.id
                        ? "border-crimson ring-1 ring-crimson"
                        : "border-crimson/15 hover:border-crimson/45"
                    }`}
                  >
                    <div className="relative w-14 h-12 border border-crimson/15 shrink-0 bg-obsidian overflow-hidden">
                      <ProjectMedia
                        src={proj.imageUrl}
                        alt={proj.name}
                        className="w-full h-full object-cover"
                      />
                      {isVideoMediaUrl(proj.imageUrl) && (
                        <span className="absolute bottom-0.5 right-0.5 px-1 py-0.5 bg-crimson text-white font-mono text-[8px] leading-none uppercase">
                          VID
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[10px] text-crimson/60">
                        {String(idx + 1).padStart(2, "0")}.{" "}
                        {!proj.visible && "(HIDDEN)"}
                      </div>
                      <div className="font-medium text-[14px] truncate">
                        {proj.name}
                      </div>
                    </div>
                    <div
                      className="flex flex-col gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveProject(idx, -1)}
                        aria-label="Move up"
                        className="p-1 border border-crimson/20 hover:bg-crimson hover:text-white disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === projectList.length - 1}
                        onClick={() => moveProject(idx, 1)}
                        aria-label="Move down"
                        className="p-1 border border-crimson/20 hover:bg-crimson hover:text-white disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Project Editor */}
            <div className="lg:col-span-8">
              {selectedProject ? (
                <div className="bg-white border border-crimson/15 p-6 sm:p-8 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-crimson/12 pb-4">
                    <h2 className="text-2xl font-normal">
                      Edit <span className="font-serif italic">{selectedProject.name}</span>
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => deleteProject(selectedProject.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 border border-crimson/30 text-crimson hover:bg-crimson hover:text-white font-mono text-[10.5px] uppercase tracking-wider cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                      <button
                        type="button"
                        onClick={saveSelectedProject}
                        disabled={savingProject}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-crimson text-white hover:bg-crimson-deep disabled:opacity-60 font-mono text-[10.5px] uppercase tracking-wider cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingProject ? "Saving..." : "Save Project"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Media Preview (Image or Video) + Vercel Blob Direct Upload */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                    <div className="relative sm:col-span-5 aspect-[4/3] overflow-hidden border border-crimson/20 bg-obsidian flex items-center justify-center">
                      <ProjectMedia
                        src={selectedProject.imageUrl}
                        alt={selectedProject.name}
                        controls={isVideoMediaUrl(selectedProject.imageUrl)}
                        className={
                          selectedProject.imageFit === "contain-dark"
                            ? "w-full h-full object-contain p-2"
                            : "w-full h-full object-cover"
                        }
                      />
                      <span className="pointer-events-none absolute top-2 left-2 px-1.5 py-0.5 bg-obsidian/80 text-white font-mono text-[9px] uppercase tracking-wider border border-white/15">
                        {isVideoMediaUrl(selectedProject.imageUrl) ? "VIDEO" : "IMAGE"}
                      </span>
                    </div>
                    <div className="sm:col-span-7 space-y-3">
                      <Field label="Vercel Blob Media URL (Image or Video)">
                        <input
                          value={selectedProject.imageUrl}
                          onChange={(e) =>
                            updateLocalProject(selectedProject.id, {
                              imageUrl: e.target.value,
                            })
                          }
                          className="admin-input font-mono text-[11px]"
                        />
                      </Field>
                      <label className="inline-flex items-center gap-2 px-4 py-2 border border-crimson text-crimson hover:bg-crimson hover:text-white transition-colors font-mono text-[10.5px] uppercase tracking-wider cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingProjectImg
                            ? "Uploading to Blob..."
                            : "Upload Image or Video to Vercel Blob"}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
                          onChange={(e) =>
                            handleProjectImageUpload(selectedProject.id, e)
                          }
                          disabled={uploadingProjectImg}
                          className="hidden"
                        />
                      </label>
                      <p className="font-mono text-[10px] text-crimson/60">
                        JPEG, PNG, WebP, AVIF · MP4, WebM, MOV up to 50 MB (videos auto-play muted &amp; looped)
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Project Name">
                      <input
                        value={selectedProject.name}
                        onChange={(e) =>
                          updateLocalProject(selectedProject.id, {
                            name: e.target.value,
                          })
                        }
                        className="admin-input"
                      />
                    </Field>
                    <Field label="Tags (comma-separated)">
                      <input
                        value={selectedProject.tags.join(", ")}
                        onChange={(e) =>
                          updateLocalProject(selectedProject.id, {
                            tags: e.target.value
                              .split(",")
                              .map((t) => t.trim().toUpperCase())
                              .filter(Boolean),
                          })
                        }
                        className="admin-input font-mono text-[12px]"
                      />
                    </Field>
                    <Field label="Live Website URL (leave blank to hide Live button)">
                      <input
                        value={selectedProject.liveUrl ?? ""}
                        onChange={(e) =>
                          updateLocalProject(selectedProject.id, {
                            liveUrl: e.target.value || null,
                          })
                        }
                        placeholder="https://..."
                        className="admin-input"
                      />
                    </Field>
                    <Field label="GitHub Repo URL">
                      <input
                        value={selectedProject.githubUrl}
                        onChange={(e) =>
                          updateLocalProject(selectedProject.id, {
                            githubUrl: e.target.value,
                          })
                        }
                        className="admin-input"
                      />
                    </Field>
                  </div>

                  <Field label="Summary">
                    <textarea
                      rows={3}
                      value={selectedProject.summary}
                      onChange={(e) =>
                        updateLocalProject(selectedProject.id, {
                          summary: e.target.value,
                        })
                      }
                      className="admin-input resize-none"
                    />
                  </Field>

                  <div className="flex flex-wrap items-center gap-6 pt-2 text-[13px]">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedProject.visible}
                        onChange={(e) =>
                          updateLocalProject(selectedProject.id, {
                            visible: e.target.checked,
                          })
                        }
                        className="accent-crimson"
                      />
                      <span>Visible on live portfolio</span>
                    </label>

                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedProject.contactAction}
                        onChange={(e) =>
                          updateLocalProject(selectedProject.id, {
                            contactAction: e.target.checked,
                          })
                        }
                        className="accent-crimson"
                      />
                      <span>Use &ldquo;Contact&rdquo; button instead of &ldquo;Code&rdquo;</span>
                    </label>

                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedProject.imageFit === "contain-dark"}
                        onChange={(e) =>
                          updateLocalProject(selectedProject.id, {
                            imageFit: e.target.checked ? "contain-dark" : "cover",
                          })
                        }
                        className="accent-crimson"
                      />
                      <span>Dark terminal framing (contain-dark)</span>
                    </label>
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-crimson/15 p-10 text-center text-crimson/70">
                  No projects yet. Click &ldquo;Add Project&rdquo; to create one.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 3: CONTACT INBOX
            ============================================================ */}
        {tab === "inbox" && (
          <div className="bg-white border border-crimson/15 divide-y divide-crimson/12">
            {messages.length === 0 ? (
              <div className="p-12 text-center text-crimson/65 font-mono text-[12px] uppercase tracking-wider">
                No contact messages yet.
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                    msg.read ? "opacity-75" : "bg-crimson/[0.02]"
                  }`}
                >
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {!msg.read && (
                        <span className="w-2 h-2 rounded-full bg-crimson inline-block" />
                      )}
                      <span className="font-medium text-[15px]">{msg.subject}</span>
                      <span className="font-mono text-[10.5px] text-crimson/60">
                        {new Date(msg.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="font-mono text-[11.5px] text-crimson/75">
                      From: {msg.name} &lt;{msg.email}&gt;
                    </div>
                    <p className="pt-1 text-[13.5px] leading-relaxed text-obsidian/85 whitespace-pre-wrap">
                      {msg.message}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                      className="px-3 py-1.5 bg-crimson text-white font-mono text-[10px] uppercase tracking-wider hover:bg-crimson-deep"
                    >
                      Reply
                    </a>
                    <button
                      type="button"
                      onClick={() => markMessageRead(msg.id, !msg.read)}
                      className="px-3 py-1.5 border border-crimson/25 font-mono text-[10px] uppercase tracking-wider hover:bg-crimson hover:text-white cursor-pointer"
                    >
                      {msg.read ? "Mark Unread" : "Mark Read"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMessage(msg.id)}
                      className="p-1.5 border border-crimson/25 hover:bg-crimson hover:text-white cursor-pointer"
                      aria-label="Delete message"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ============================================================
            TAB 4: SECURITY & EMAIL OTP 2FA
            ============================================================ */}
        {tab === "security" && (
          <div className="max-w-xl bg-white border border-crimson/15 p-6 sm:p-8 space-y-5">
            <h2 className="text-2xl font-normal">
              Admin Security &amp;{" "}
              <span className="font-serif italic">Email OTP 2FA</span>
            </h2>

            <div className="p-4 bg-surface border border-crimson/15 space-y-1.5 text-[13px]">
              <div>
                <strong>Owner Account:</strong> {adminEmail}
              </div>
              <div>
                <strong>2FA Code Inbox:</strong> {otpDeliveryEmail}
              </div>
              <div>
                <strong>Email OTP 2FA:</strong>{" "}
                <span className="font-mono uppercase text-[11px] px-2 py-0.5 bg-crimson text-white">
                  {twoFactorEnabled ? "Enabled" : "Disabled"}
                </span>
              </div>
              <div>
                <strong>Resend Mailer:</strong>{" "}
                <span className="font-mono text-[11px]">
                  {resendConfigured
                    ? "Connected ✓"
                    : "RESEND_API_KEY not set yet (OTPs log to server console locally)"}
                </span>
              </div>
            </div>

            {secMessage && (
              <div className="px-3.5 py-2.5 bg-crimson/8 border border-crimson/25 text-[13px]">
                {secMessage}
              </div>
            )}

            <form onSubmit={toggleTwoFactor} className="space-y-3">
              <Field label="Confirm your password to update 2FA">
                <input
                  type="password"
                  required
                  value={secPassword}
                  onChange={(e) => setSecPassword(e.target.value)}
                  placeholder="Enter your admin password"
                  className="admin-input"
                />
              </Field>
              <button
                type="submit"
                disabled={secBusy}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-crimson text-white hover:bg-crimson-deep disabled:opacity-60 font-mono text-[11px] uppercase tracking-wider cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span>
                  {secBusy
                    ? "Updating..."
                    : twoFactorEnabled
                      ? "Disable Email OTP 2FA"
                      : "Enable Email OTP 2FA"}
                </span>
              </button>
            </form>
          </div>
        )}
      </div>

      <style jsx global>{`
        .admin-input {
          width: 100%;
          padding: 0.6rem 0.85rem;
          background: #fafafa;
          border: 1px solid rgba(207, 24, 48, 0.22);
          font-size: 13.5px;
          color: #141414;
        }
        .admin-input:focus {
          outline: none;
          border-color: #cf1830;
          background: #ffffff;
        }
      `}</style>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-crimson/70 mb-1.5">
        {label}
      </span>
      {children}
    </label>
  );
}
