import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, lazy, Suspense } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import heroImageStatic from "../images/aboutimage4.jpeg";
import heroImage2 from "../images/aboutimage2.jpg";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { 
  Lock, User, Mail, Calendar, Upload, Plus, Edit, Trash2, Check, X, 
  Sparkles, Award, Users, Image as ImageIcon, Bell, MessageSquare, Briefcase, FileText, LayoutDashboard, LogOut, Trophy, Megaphone,
  Shirt, Flag, UserCheck, Home, BookOpen, GraduationCap, Search, Filter,
  Folder, FolderOpen, FolderPlus, ArrowLeft, ChevronRight, Star, Clock, ShieldCheck,
  BarChart3, Eye, Monitor, Smartphone, RefreshCw
} from "lucide-react";
import { toast } from "sonner";
import SpotlightCard from "@/components/SpotlightCard";

const ModelViewer = lazy(() => import("@/components/ModelViewer"));

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "School Administration Panel — Brotherhood School" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
}

import { API_BASE, BACKEND_URL } from "@/config";
import {
  buildGalleryTree,
  extractGalleryConfigFromPages,
  getFolderCoverSrc,
  GALLERY_CONFIG_PAGE_SLUG,
  FOLDER_PATH_SEP,
  splitFolderPath,
  normalizeFolderPath,
  getFolderLeafName,
  getMergedGalleryFolders,
  toFolderId,
  DEFAULT_GALLERY_FOLDERS,
  resolveGalleryImageSrc,
} from "@/lib/galleryData";
import { getMergedStudentLeaders, StudentLeaderItem, saveLocalLeaderOverride, getLocalLeaderOverrides, inferWing } from "@/lib/studentLeadersData";
import { getMergedUniforms, SchoolUniformItem, saveLocalUniformOverride, getLocalUniformOverrides } from "@/lib/uniformsData";
import { getMergedHouses, SchoolHouseItem, saveLocalHouseOverride, getLocalHouseOverrides, getClassOptionsForWing, normalizeClassForWing } from "@/lib/housesData";
import { getMergedTeachers, TeacherItem, saveLocalTeacherOverride, getLocalTeacherOverrides, TEACHER_DEPARTMENTS, normalizeDepartmentValue, getDepartmentDisplayLabel } from "@/lib/teachersData";
import { getMergedEvents, getCombinedLatestNews, SchoolEventItem, saveLocalEventOverride, getLocalEventOverrides } from "@/lib/eventsData";
import { getMergedAchievements, AchievementItem, AchievementType, saveLocalAchievementOverride, getLocalAchievementOverrides, getCategoryOfAchievement, insertAndReindexCategory, moveItemInCategory, buildAchievementApiPayload, buildReorderRequestItems, PRIMARY_BEST_CLASSES, SECONDARY_BEST_CLASSES, BEST_STUDENT_SECTIONS, parseBestStudentGrade, formatBestStudentGrade } from "@/lib/achievementsData";
import { AchievementListManager, PositionOrderField } from "@/components/admin/AchievementListManager";
import {
  ADMISSION_PAMPHLET_PAGE_SLUG,
  AdmissionPamphletConfig,
  extractPamphletConfigFromPages,
  saveLocalPamphletOverride,
} from "@/lib/pamphletData";

const isValidUUID = (str: any): boolean => {
  if (!str || typeof str !== "string") return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str.trim());
};

const generateUUID = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

function AdminPage() {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Login credentials state (email + password)
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [gatekeeperMode, setGatekeeperMode] = useState<"login" | "register">("login");
  const [gatekeeperError, setGatekeeperError] = useState<string | null>(null);
  const [gatekeeperRegisterForm, setGatekeeperRegisterForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  // CRUD Data States - Initialized with full default and local fallback data
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [latestNewsItems, setLatestNewsItems] = useState<any[]>([]);
  const [apiEvents, setApiEvents] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>(() => getMergedEvents([]));
  const [apiTeachers, setApiTeachers] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>(() => getMergedTeachers([]));
  const [apiAchievements, setApiAchievements] = useState<any[]>([]);
  const [bestStudents, setBestStudents] = useState<AchievementItem[]>(() => getMergedAchievements([]).all);
  const [galleryImages, setGalleryImages] = useState<any[]>([]);
  const [apiUniforms, setApiUniforms] = useState<any[]>([]);
  const [uniforms, setUniforms] = useState<any[]>(() => getMergedUniforms([]));
  const [apiHouses, setApiHouses] = useState<any[]>([]);
  const [houses, setHouses] = useState<any[]>(() => getMergedHouses([]));
  const [apiLeaders, setApiLeaders] = useState<any[]>([]);
  const [leaders, setLeaders] = useState<any[]>(() => getMergedStudentLeaders([]));
  
  // Submission View States
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [jobApplications, setJobApplications] = useState<any[]>([]);

  // Dialog / Edit states
  const [activeDialog, setActiveDialog] = useState<string | null>(null);
  const [editItem, setEditItem] = useState<any | null>(null);
  const [editorPage, setEditorPage] = useState<"home" | "events" | "teachers" | "gallery" | "board-toppers" | "students" | "uniform" | "houses" | "leaders" | "about-school" | "founder-message" | "correspondent-message" | "principal-message">("home");
  const [achievementCategory, setAchievementCategory] = useState<"best_student" | "sports">("best_student");
  const [leaderWingTab, setLeaderWingTab] = useState<"all" | "primary" | "secondary">("all");
  const [leaderSearch, setLeaderSearch] = useState<string>("");
  const [houseWingFilter, setHouseWingFilter] = useState<"all" | "primary" | "secondary">("all");

  // Vacancy state for job applications creation
  const [vacancies, setVacancies] = useState<any[]>([]);

  // Pages CMS Data States
  const [cmsPages, setCmsPages] = useState<any[]>([]);
  const [siteAnalytics, setSiteAnalytics] = useState<{
    total_visits: number;
    unique_visitors: number;
    today_visits: number;
    last_7_days_visits: number;
    last_30_days_visits: number;
    top_pages: Array<{ path: string; visits: number; unique_visitors: number; share_percent: number }>;
    daily_visits: Array<{ date: string; visits: number; unique_visitors: number }>;
    device_breakdown: Array<{ device: string; visits: number; share_percent: number }>;
  } | null>(null);
  const [pamphletConfig, setPamphletConfig] = useState<AdmissionPamphletConfig>(() => extractPamphletConfigFromPages());
  const [pamphletDraftImage, setPamphletDraftImage] = useState("");
  const [pamphletDraftTitle, setPamphletDraftTitle] = useState("Admissions Open");
  const [pamphletSaving, setPamphletSaving] = useState(false);
  const [uploadingPamphlet, setUploadingPamphlet] = useState(false);
  const [activePageData, setActivePageData] = useState<any>(null);
  const [pageEditorForm, setPageEditorForm] = useState({
    title: "",
    hero_title: "",
    hero_subtitle: "",
    seo_title: "",
    seo_description: "",
    content_blocks: {} as any
  });

  // Form Fields State
  const [announcementForm, setAnnouncementForm] = useState({
    title: "", message: "", priority: "Medium", status: "Active"
  });
  const [latestNewsForm, setLatestNewsForm] = useState({
    title: "", summary: "", category: "School News", news_date: new Date().toISOString().slice(0, 10), image: "", status: "Published"
  });
  const [eventForm, setEventForm] = useState({
    title: "", description: "", cover_image: "", event_date: "", event_time: "08:45 AM - 03:30 PM", venue: "School Campus", category: "Celebration", status: "Published"
  });
  const [teacherForm, setTeacherForm] = useState({
    name: "", designation: "", subject: "Mathematics", qualification: "", experience: "", description: "", image: ""
  });
  const [studentForm, setStudentForm] = useState({
    title: "", name: "", award: "", grade: "", reason: "", image: "", sort_order: 1
  });
  const [galleryForm, setGalleryForm] = useState({
    title: "", description: "", category: "Christmas Celebration", image: ""
  });

  // Gallery Folders State
  const [selectedGalleryFolder, setSelectedGalleryFolder] = useState<string | null>(null);
  const [galleryFolderSearch, setGalleryFolderSearch] = useState<string>("");
  const [deletedFolderIds, setDeletedFolderIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("brotherhood_deleted_folders") || "[]");
    } catch {
      return [];
    }
  });
  const [customFolderMeta, setCustomFolderMeta] = useState<Record<string, any>>(() => {
    try {
      return JSON.parse(localStorage.getItem("brotherhood_custom_folders") || "{}");
    } catch {
      return {};
    }
  });
  const [deletedPhotoIds, setDeletedPhotoIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("brotherhood_deleted_photos") || "[]");
    } catch {
      return [];
    }
  });
  const [newFolderForm, setNewFolderForm] = useState({
    mode: "standalone" as "standalone" | "parent_with_subfolders" | "subfolder",
    parentPath: "",
    name: "",
    subfoldersText: "",
    description: "",
    date: "",
    photoTitle: "",
    photoDescription: "",
    image: ""
  });
  const [editFolderForm, setEditFolderForm] = useState({
    originalPath: "",
    originalId: "",
    parentPath: "",
    name: "",
    description: "",
    date: "",
  });
  const [uniformForm, setUniformForm] = useState({
    section: "", boys_uniform: "", girls_uniform: ""
  });
  const [houseForm, setHouseForm] = useState({
    name: "",
    motto: "",
    values: "",
    description: "",
    points: 400,
    wing: "Primary",
    color_code: "bg-red-600",
    captain: "",
    captainClass: "Std V",
    viceCaptain: "",
    viceCaptainClass: "Std V"
  });
  const [leaderForm, setLeaderForm] = useState<{
    role: string;
    name: string;
    grade: string;
    wing: "Primary" | "Secondary";
    category?: string;
    house: string;
    duties: string;
  }>({
    role: "School Pupil Leader (SPL)",
    name: "",
    grade: "Class XII",
    wing: "Secondary",
    category: "Council",
    house: "",
    duties: ""
  });
  const [boardTopperForm, setBoardTopperForm] = useState({
    name: "",
    grade: "Class XII",
    title: "School Topper",
    score: "598 / 600",
    stream: "Bio-Maths",
    reason: "State Rank 1st & Subject Centum in Mathematics, Physics and Chemistry.",
    year: "2025-2026",
    image: "",
    sort_order: 1
  });

  const [admissionForm, setAdmissionForm] = useState({
    student_name: "", parent_name: "", phone: "", email: "", class_applied: "Class I", message: "", status: "New"
  });
  const [contactForm, setContactForm] = useState({
    name: "", email: "", phone: "", subject: "", message: "", status: "Pending"
  });
  const [jobForm, setJobForm] = useState({
    name: "", email: "", phone: "", vacancy: "" as string | number, cover_letter: "", resume: ""
  });

  // Table Search & Filter States
  const [teacherDeptFilter, setTeacherDeptFilter] = useState<string>("All");
  const [teacherSearch, setTeacherSearch] = useState<string>("");
  const [eventCategoryFilter, setEventCategoryFilter] = useState<string>("All");
  const [eventSearch, setEventSearch] = useState<string>("");

  // Account Security & Admin Access states
  const [pwForm, setPwForm] = useState({ current_password: "", new_password: "", confirm_password: "" });
  const [staffUsers, setStaffUsers] = useState<any[]>([]);
  const [alertConfig, setAlertConfig] = useState<{ login_alert_email?: string; delivery_configured?: boolean; provider?: string } | null>(null);
  const [newStaffForm, setNewStaffForm] = useState({ name: "", email: "", password: "", role: "Super Admin" });
  const [bootstrapRequired, setBootstrapRequired] = useState(false);
  const [securityBusy, setSecurityBusy] = useState(false);

  // Check auth and pre-fetch gallery on mount (use sessionStorage, clear legacy localStorage tokens)
  useEffect(() => {
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_refresh");
    const savedToken = sessionStorage.getItem("admin_token");
    if (savedToken) {
      setToken(savedToken);
      fetchUserProfile(savedToken);
    } else {
      fetch(`${API_BASE}/auth/bootstrap-status/`)
        .then((res) => (res.ok ? res.json() : { bootstrap_required: false }))
        .then((d) => setBootstrapRequired(Boolean(d?.bootstrap_required)))
        .catch(() => setBootstrapRequired(false));
    }
    // Pre-fetch gallery images
    fetch(`${API_BASE}/gallery-images/`)
      .then(res => res.ok ? res.json() : [])
      .then(d => {
        if (Array.isArray(d) && d.length > 0) setGalleryImages(d.results || d);
      })
      .catch(() => {});
  }, []);

  // Fetch all lists when authenticated
  useEffect(() => {
    if (token) {
      fetchAllData();
    }
  }, [token]);

  useEffect(() => {
    if (token && userProfile?.role === "Super Admin") {
      fetchStaffUsers();
      fetchAlertConfig();
    }
  }, [token, userProfile?.role]);

  const clearClientSession = () => {
    sessionStorage.removeItem("admin_token");
    sessionStorage.removeItem("admin_refresh");
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_refresh");
    setToken(null);
    setUserProfile(null);
    setStaffUsers([]);
  };

  const refreshSession = async (): Promise<string | null> => {
    const refreshTok = sessionStorage.getItem("admin_refresh");
    if (!refreshTok) return null;
    try {
      const res = await fetch(`${API_BASE}/auth/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh: refreshTok }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      sessionStorage.setItem("admin_token", data.access);
      sessionStorage.setItem("admin_refresh", data.refresh);
      setToken(data.access);
      return data.access;
    } catch {
      return null;
    }
  };

  const fetchUserProfile = async (authToken: string) => {
    try {
      let res = await fetch(`${API_BASE}/auth/profile/`, {
        headers: { "Authorization": `Bearer ${authToken}` }
      });
      if (res.status === 401) {
        const renewed = await refreshSession();
        if (renewed) {
          res = await fetch(`${API_BASE}/auth/profile/`, {
            headers: { "Authorization": `Bearer ${renewed}` }
          });
        }
      }
      if (res.ok) {
        const data = await res.json();
        setUserProfile(data);
      } else {
        clearClientSession();
      }
    } catch (err) {
      console.error(err);
      clearClientSession();
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setGatekeeperError(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/token/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password })
      });
      
      if (res.ok) {
        const data = await res.json();
        sessionStorage.setItem("admin_token", data.access);
        sessionStorage.setItem("admin_refresh", data.refresh);
        setPassword("");
        setToken(data.access);
        fetchUserProfile(data.access);
        toast.success("Welcome back, Administrator!");
      } else if (res.status === 429) {
        const msg = "Too many login attempts. Please wait a minute before trying again.";
        setGatekeeperError(msg);
        toast.error(msg);
      } else {
        const msg = "Invalid email or password. Please try again.";
        setGatekeeperError(msg);
        toast.error(msg);
      }
    } catch (err) {
      console.error(err);
      const msg = "Failed to connect to backend server.";
      setGatekeeperError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGatekeeperRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setGatekeeperError(null);
    setLoading(true);
    try {
      const payload = {
        name: gatekeeperRegisterForm.name.trim(),
        email: gatekeeperRegisterForm.email.trim().toLowerCase(),
        password: gatekeeperRegisterForm.password,
      };

      const res = await fetch(`${API_BASE}/auth/register-admin/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        sessionStorage.setItem("admin_token", body.access);
        sessionStorage.setItem("admin_refresh", body.refresh);
        setGatekeeperRegisterForm({
          name: "",
          email: "",
          password: "",
        });
        setToken(body.access);
        fetchUserProfile(body.access);
        toast.success("New admin saved to database and signed in!");
      } else if (res.status === 429) {
        const msg = "Too many registration attempts. Please wait a few minutes.";
        setGatekeeperError(msg);
        toast.error(msg);
      } else {
        const rawMsg = Array.isArray(body.detail) ? body.detail[0]?.msg : body.detail;
        const cleanMsg = typeof rawMsg === "string" ? rawMsg.replace(/^Value error,\s*/i, "") : "Could not add admin access.";
        setGatekeeperError(cleanMsg);
        toast.error(cleanMsg);
      }
    } catch (err) {
      console.error(err);
      const msg = "Failed to connect to backend server.";
      setGatekeeperError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const activeToken = token || sessionStorage.getItem("admin_token");
    if (activeToken) {
      try {
        await fetch(`${API_BASE}/auth/logout/`, {
          method: "POST",
          headers: { "Authorization": `Bearer ${activeToken}` }
        });
      } catch {
        // Best-effort server revocation
      }
    }
    clearClientSession();
    toast.info("Logged out and session revoked.");
  };

  const fetchStaffUsers = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/auth/users/`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        setStaffUsers(await res.json());
      }
    } catch {
      // Ignore if unauthorized
    }
  };

  const fetchAlertConfig = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/auth/alert-config/`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        setAlertConfig(await res.json());
      }
    } catch {
      // Ignore if unauthorized
    }
  };

  const openSecurityDialog = () => {
    setActiveDialog("security");
    fetchStaffUsers();
    fetchAlertConfig();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm_password) {
      toast.error("New password and confirmation do not match.");
      return;
    }
    setSecurityBusy(true);
    try {
      const res = await fetch(`${API_BASE}/auth/change-password/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          current_password: pwForm.current_password,
          new_password: pwForm.new_password,
        })
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        setPwForm({ current_password: "", new_password: "", confirm_password: "" });
        setActiveDialog(null);
        clearClientSession();
        toast.success("Password updated! Please sign in with your new password.");
      } else {
        const msg = Array.isArray(body.detail) ? body.detail[0]?.msg : body.detail;
        toast.error(msg || "Failed to update password.");
      }
    } catch {
      toast.error("Network error updating password.");
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleCreateStaffUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityBusy(true);
    try {
      const res = await fetch(`${API_BASE}/auth/users/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(newStaffForm)
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(`Admin access granted to ${body.name} (${body.email}).`);
        setNewStaffForm({ name: "", email: "", password: "", role: "Super Admin" });
        fetchStaffUsers();
      } else {
        const msg = Array.isArray(body.detail) ? body.detail[0]?.msg : body.detail;
        toast.error(msg || "Failed to add admin access.");
      }
    } catch {
      toast.error("Network error creating staff user.");
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleDeleteStaffUser = async (userId: string, uname: string) => {
    if (!confirm(`Deactivate staff account "${uname}"?`)) return;
    try {
      const res = await fetch(`${API_BASE}/auth/users/${userId}/`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success(`Account "${uname}" deactivated.`);
        fetchStaffUsers();
      } else {
        const body = await res.json().catch(() => ({}));
        toast.error(body.detail || "Unable to remove staff user.");
      }
    } catch {
      toast.error("Network error removing staff user.");
    }
  };

  // Generic Data Fetcher
  const fetchAllData = async () => {
    if (!token) return;
    const headers = { "Authorization": `Bearer ${token}` };
    
    try {
      // Announcements
      const annRes = await fetch(`${API_BASE}/announcements/`, { headers });
      if (annRes.ok) {
        const d = await annRes.json();
        setAnnouncements(d.results || d);
      }

      // Latest News
      try {
        const newsRes = await fetch(`${API_BASE}/latest-news/`, { headers });
        if (newsRes.ok) {
          const d = await newsRes.json();
          setLatestNewsItems(d.results || d || []);
        }
      } catch {
        setLatestNewsItems([]);
      }

      // Events
      try {
        const evRes = await fetch(`${API_BASE}/events/`, { headers });
        if (evRes.ok) {
          const d = await evRes.json();
          const list = d.results || d || [];
          setApiEvents(list);
          setEvents(getMergedEvents(list));
        } else {
          setEvents(getMergedEvents([]));
        }
      } catch {
        setEvents(getMergedEvents([]));
      }

      // Teachers
      try {
        const teachRes = await fetch(`${API_BASE}/teachers/`, { headers });
        if (teachRes.ok) {
          const d = await teachRes.json();
          const list = d.results || d || [];
          setApiTeachers(list);
          setTeachers(getMergedTeachers(list));
        } else {
          setTeachers(getMergedTeachers([]));
        }
      } catch {
        setTeachers(getMergedTeachers([]));
      }

      // Student Achievements
      try {
        const studRes = await fetch(`${API_BASE}/student-achievements/`, { headers });
        if (studRes.ok) {
          const d = await studRes.json();
          const list = d.results || d || [];
          setApiAchievements(list);
          setBestStudents(getMergedAchievements(list).all);
        } else {
          setApiAchievements([]);
          setBestStudents(getMergedAchievements([]).all);
        }
      } catch {
        setApiAchievements([]);
        setBestStudents(getMergedAchievements([]).all);
      }

      // School Uniforms
      try {
        const uniRes = await fetch(`${API_BASE}/school-uniforms/`, { headers });
        if (uniRes.ok) {
          const d = await uniRes.json();
          const list = d.results || d || [];
          setApiUniforms(list);
          setUniforms(getMergedUniforms(list));
        } else {
          setApiUniforms([]);
          setUniforms(getMergedUniforms([]));
        }
      } catch {
        setApiUniforms([]);
        setUniforms(getMergedUniforms([]));
      }

      // Student Houses
      try {
        const houseRes = await fetch(`${API_BASE}/student-houses/`, { headers });
        if (houseRes.ok) {
          const d = await houseRes.json();
          const list = d.results || d || [];
          setApiHouses(list);
          setHouses(getMergedHouses(list));
        } else {
          setHouses(getMergedHouses([]));
        }
      } catch {
        setHouses(getMergedHouses([]));
      }

      // Student Leaders
      try {
        const leaderRes = await fetch(`${API_BASE}/student-leaders/`, { headers });
        if (leaderRes.ok) {
          const d = await leaderRes.json();
          const list = d.results || d || [];
          setApiLeaders(list);
          setLeaders(getMergedStudentLeaders(list));
        } else {
          setLeaders(getMergedStudentLeaders([]));
        }
      } catch {
        setLeaders(getMergedStudentLeaders([]));
      }

      // Gallery Images
      const gallRes = await fetch(`${API_BASE}/gallery-images/`, { headers });
      if (gallRes.ok) {
        const d = await gallRes.json();
        const rawList = Array.isArray(d.results) ? d.results : (Array.isArray(d) ? d : []);
        const cleanList = rawList.filter((g: any) => {
          const idStr = String(g.id || "").toLowerCase().trim();
          const titleStr = (g.title || "").toLowerCase().trim();
          return !deletedPhotoIds.includes(idStr) && !deletedPhotoIds.includes(titleStr) && titleStr !== "cfgh" && !titleStr.includes("cfgh");
        });
        setGalleryImages(cleanList);
      }

      // Queries/Submissions
      const admRes = await fetch(`${API_BASE}/admission-queries/`, { headers });
      if (admRes.ok) {
        const d = await admRes.json();
        setAdmissions(d.results || d);
      }

      const contactRes = await fetch(`${API_BASE}/contact-messages/`, { headers });
      if (contactRes.ok) {
        const d = await contactRes.json();
        setContacts(d.results || d);
      }

      const jobRes = await fetch(`${API_BASE}/job-applications/`, { headers });
      if (jobRes.ok) {
        const d = await jobRes.json();
        setJobApplications(d.results || d);
      }

      const vacRes = await fetch(`${API_BASE}/vacancies/`, { headers });
      if (vacRes.ok) {
        const d = await vacRes.json();
        const results = d.results || d;
        setVacancies(results);
        if (results.length > 0) {
          setJobForm(prev => ({ ...prev, vacancy: prev.vacancy || results[0].id }));
        }
      }

      // Fetch dynamic CMS pages & sync gallery folder structure across browsers
      const pagesRes = await fetch(`${API_BASE}/pages/`, { headers });
      if (pagesRes.ok) {
        const d = await pagesRes.json();
        setCmsPages(d);
        setPamphletConfig(extractPamphletConfigFromPages(d));
        const cfg = extractGalleryConfigFromPages(d);
        if (Object.keys(cfg.customFolderMeta).length > 0) {
          setCustomFolderMeta((prev) => {
            const merged = { ...cfg.customFolderMeta, ...prev };
            try { localStorage.setItem("brotherhood_custom_folders", JSON.stringify(merged)); } catch {}
            return merged;
          });
        }
        if (cfg.deletedFolderIds.length > 0) {
          setDeletedFolderIds((prev) => {
            const merged = Array.from(new Set([...cfg.deletedFolderIds, ...prev]));
            try { localStorage.setItem("brotherhood_deleted_folders", JSON.stringify(merged)); } catch {}
            return merged;
          });
        }
        if (cfg.deletedPhotoIds.length > 0) {
          setDeletedPhotoIds((prev) => {
            const merged = Array.from(new Set([...cfg.deletedPhotoIds, ...prev]));
            try { localStorage.setItem("brotherhood_deleted_photos", JSON.stringify(merged)); } catch {}
            return merged;
          });
        }
      }

      // Fetch Site Visitor & Most-Used Pages Analytics
      try {
        const analyticsRes = await fetch(`${API_BASE}/analytics/summary/`, { headers });
        if (analyticsRes.ok) {
          setSiteAnalytics(await analyticsRes.json());
        }
      } catch {}

    } catch (err) {
      console.error("Error fetching admin data:", err);
      toast.error("Error synchronizing with backend databases.");
    }
  };

  // Compress image to lightweight data URL (max 1200px width/height, JPEG 82%) for zero-failure resilience
  const fileToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const rawResult = (e.target?.result as string) || "";
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            const maxDim = 1200;
            let width = img.width;
            let height = img.height;
            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            ctx?.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL("image/jpeg", 0.82));
          } catch {
            resolve(rawResult);
          }
        };
        img.onerror = () => resolve(rawResult);
        img.src = rawResult;
      };
      reader.onerror = () => resolve("");
      reader.readAsDataURL(file);
    });
  };

  // Helper to update specific form with image
  const setFormImageUrl = (targetForm: string, url: string) => {
    if (targetForm === "event") setEventForm(prev => ({ ...prev, cover_image: url }));
    if (targetForm === "latest-news") setLatestNewsForm(prev => ({ ...prev, image: url }));
    if (targetForm === "teacher") setTeacherForm(prev => ({ ...prev, image: url }));
    if (targetForm === "student") setStudentForm(prev => ({ ...prev, image: url }));
    if (targetForm === "board_topper") setBoardTopperForm(prev => ({ ...prev, image: url }));
    if (targetForm === "gallery") setGalleryForm(prev => ({ ...prev, image: url }));
    if (targetForm === "new_folder") setNewFolderForm(prev => ({ ...prev, image: url }));
  };

  // Resilient Image File Uploader
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, targetForm: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 1. Instantly convert file to compressed base64 data URL for instant preview & zero-failure local safety
    const localDataUrl = await fileToDataUrl(file);
    if (localDataUrl) {
      setFormImageUrl(targetForm, localDataUrl);
    }

    if (!token) {
      toast.success("Image selected (local preview mode).");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    const uploadToast = toast.loading("Syncing image to server...");
    try {
      const res = await fetch(`${API_BASE}/media/upload/`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` },
        body: formData
      });
      
      if (res.ok) {
        const data = await res.json();
        toast.dismiss(uploadToast);
        toast.success("Image uploaded successfully!");
        
        const rawUrl = data.url || "";
        // Only override if the server returned a valid public cloud URL (e.g. Cloudinary)
        if (rawUrl && (rawUrl.includes("cloudinary.com") || (rawUrl.startsWith("https://") && !rawUrl.includes("localhost") && !rawUrl.includes("127.0.0.1")))) {
          setFormImageUrl(targetForm, rawUrl);
        }
      } else {
        toast.dismiss(uploadToast);
        toast.info("Image preserved locally for submission.");
      }
    } catch (err) {
      toast.dismiss(uploadToast);
      console.warn("Backend media upload failed, using local resilient image.", err);
      toast.info("Image saved in form state.");
    }
  };

  // DELETE operation helper
  const handleDelete = async (endpoint: string, id: any, itemTitleOrName?: string) => {
    if (!confirm("Are you sure you want to delete this content item? This action is permanent.")) return;

    const idStr = String(id || "").toLowerCase().trim();
    const nameStr = (itemTitleOrName || "").toLowerCase().trim();

    // Apply local storage override deletion immediately
    if (endpoint === "student-leaders") {
      const curr = getLocalLeaderOverrides();
      const nextDeleted = Array.from(new Set([...curr.deleted, String(id), ...(itemTitleOrName ? [itemTitleOrName, nameStr] : [])]));
      const nextAdded = curr.added.filter(a => {
        const aId = String(a.id || "").toLowerCase().trim();
        const aName = (a.name || "").toLowerCase().trim();
        return aId !== idStr && (!nameStr || aName !== nameStr);
      });
      saveLocalLeaderOverride({ deleted: nextDeleted, added: nextAdded });
      setApiLeaders(prev => prev.filter(item => {
        const mId = String(item.id || "").toLowerCase().trim();
        const mName = (item.name || "").toLowerCase().trim();
        return mId !== idStr && (!nameStr || mName !== nameStr);
      }));
      setLeaders(prev => prev.filter(item => {
        const mId = String(item.id || "").toLowerCase().trim();
        const mName = (item.name || "").toLowerCase().trim();
        return mId !== idStr && (!nameStr || mName !== nameStr);
      }));
    } else if (endpoint === "school-uniforms") {
      const curr = getLocalUniformOverrides();
      const nextDeleted = Array.from(new Set([...curr.deleted, String(id), ...(itemTitleOrName ? [itemTitleOrName, nameStr] : [])]));
      const nextAdded = curr.added.filter(a => {
        const aId = String(a.id || "").toLowerCase().trim();
        const aSec = (a.section || "").toLowerCase().trim();
        return aId !== idStr && (!nameStr || aSec !== nameStr);
      });
      saveLocalUniformOverride({ deleted: nextDeleted, added: nextAdded });
      setApiUniforms(prev => prev.filter(item => {
        const mId = String(item.id || "").toLowerCase().trim();
        const mSec = (item.section || "").toLowerCase().trim();
        return mId !== idStr && (!nameStr || mSec !== nameStr);
      }));
      setUniforms(prev => prev.filter(item => {
        const mId = String(item.id || "").toLowerCase().trim();
        const mSec = (item.section || "").toLowerCase().trim();
        return mId !== idStr && (!nameStr || mSec !== nameStr);
      }));
    } else if (endpoint === "student-houses") {
      const curr = getLocalHouseOverrides();
      const nextDeleted = Array.from(new Set([...curr.deleted, String(id), ...(itemTitleOrName ? [itemTitleOrName, nameStr] : [])]));
      const nextAdded = curr.added.filter(a => {
        const aId = String(a.id || "").toLowerCase().trim();
        const aName = (a.name || "").toLowerCase().trim();
        return aId !== idStr && (!nameStr || aName !== nameStr);
      });
      saveLocalHouseOverride({ deleted: nextDeleted, added: nextAdded });
      setApiHouses(prev => prev.filter(item => {
        const mId = String(item.id || "").toLowerCase().trim();
        const mName = (item.name || "").toLowerCase().trim();
        return mId !== idStr && (!nameStr || mName !== nameStr);
      }));
      setHouses(prev => prev.filter(item => {
        const mId = String(item.id || "").toLowerCase().trim();
        const mName = (item.name || "").toLowerCase().trim();
        return mId !== idStr && (!nameStr || mName !== nameStr);
      }));
    } else if (endpoint === "teachers") {
      const curr = getLocalTeacherOverrides();
      const nextDeleted = Array.from(new Set([...curr.deleted, String(id), ...(itemTitleOrName ? [itemTitleOrName, nameStr] : [])]));
      const nextAdded = curr.added.filter(a => {
        const aId = String(a.id || "").toLowerCase().trim();
        const aName = (a.name || "").toLowerCase().trim();
        return aId !== idStr && (!nameStr || aName !== nameStr);
      });
      saveLocalTeacherOverride({ deleted: nextDeleted, added: nextAdded });
      setApiTeachers(prev => prev.filter(item => {
        const mId = String(item.id || "").toLowerCase().trim();
        const mName = (item.name || "").toLowerCase().trim();
        return mId !== idStr && (!nameStr || mName !== nameStr);
      }));
      setTeachers(prev => prev.filter(item => {
        const mId = String(item.id || "").toLowerCase().trim();
        const mName = (item.name || "").toLowerCase().trim();
        return mId !== idStr && (!nameStr || mName !== nameStr);
      }));
    } else if (endpoint === "events") {
      const curr = getLocalEventOverrides();
      const nextDeleted = Array.from(new Set([...curr.deleted, String(id), ...(itemTitleOrName ? [itemTitleOrName, nameStr] : [])]));
      const nextAdded = curr.added.filter(a => {
        const aId = String(a.id || "").toLowerCase().trim();
        const aTitle = (a.title || "").toLowerCase().trim();
        return aId !== idStr && (!nameStr || aTitle !== nameStr);
      });
      saveLocalEventOverride({ deleted: nextDeleted, added: nextAdded });
      setApiEvents(prev => prev.filter(item => {
        const mId = String(item.id || "").toLowerCase().trim();
        const mTitle = (item.title || "").toLowerCase().trim();
        return mId !== idStr && (!nameStr || mTitle !== nameStr);
      }));
      setEvents(prev => prev.filter(item => {
        const mId = String(item.id || "").toLowerCase().trim();
        const mTitle = (item.title || "").toLowerCase().trim();
        return mId !== idStr && (!nameStr || mTitle !== nameStr);
      }));
    } else if (endpoint === "student-achievements") {
      const targetItem = bestStudents.find((item) => String(item.id || "").toLowerCase().trim() === idStr);
      const extStr = targetItem?.external_id ? String(targetItem.external_id).toLowerCase().trim() : "";
      const curr = getLocalAchievementOverrides();
      const nextDeleted = Array.from(new Set([
        ...curr.deleted,
        String(id),
        idStr,
        ...(targetItem?.external_id ? [String(targetItem.external_id), extStr] : [])
      ])).filter(Boolean);
      const nextAdded = curr.added.filter(a => {
        const aId = String(a.id || "").toLowerCase().trim();
        const aExt = String(a.external_id || "").toLowerCase().trim();
        return aId !== idStr && (!extStr || aExt !== extStr);
      });
      const nextOrder = { ...(curr.order || {}) };
      delete nextOrder[idStr];
      if (extStr) delete nextOrder[extStr];
      saveLocalAchievementOverride({ deleted: nextDeleted, added: nextAdded, order: nextOrder });

      const nextApi = apiAchievements.filter((item) => {
        const mId = String(item.id || "").toLowerCase().trim();
        const mExt = String(item.external_id || "").toLowerCase().trim();
        return mId !== idStr && (!extStr || mExt !== extStr);
      });
      setApiAchievements(nextApi);
      setBestStudents(getMergedAchievements(nextApi).all);
    } else if (endpoint === "gallery-images") {
      const updated = Array.from(new Set([...deletedPhotoIds, String(id), ...(itemTitleOrName ? [itemTitleOrName, nameStr] : [])]));
      setDeletedPhotoIds(updated);
      try { localStorage.setItem("brotherhood_deleted_photos", JSON.stringify(updated)); } catch {}
      setGalleryImages(prev => prev.filter(g => String(g.id) !== idStr && (!nameStr || (g.title || "").toLowerCase().trim() !== nameStr)));
    } else if (endpoint === "announcements") {
      setAnnouncements(prev => prev.filter(a => String(a.id) !== idStr));
    } else if (endpoint === "latest-news") {
      setLatestNewsItems(prev => prev.filter(n => String(n.id) !== idStr));
      queryClient.invalidateQueries({ queryKey: ["latest-news"] });
    } else if (endpoint === "admission-queries") {
      setAdmissions(prev => prev.filter(a => String(a.id) !== idStr));
    } else if (endpoint === "contact-messages") {
      setContacts(prev => prev.filter(c => String(c.id) !== idStr));
    } else if (endpoint === "job-applications") {
      setJobApplications(prev => prev.filter(j => String(j.id) !== idStr));
    }

    try {
      if (token && isValidUUID(id)) {
        await fetch(`${API_BASE}/${endpoint}/${id}/`, {
          method: "DELETE",
          headers: { "Authorization": `Bearer ${token}` }
        });
      }
    } catch (err) {
      console.warn("Backend delete sync failed, locally removed:", err);
    }

    toast.success("Item deleted successfully!");
  };

  // DELETE ALL items helper
  const handleDeleteAll = async (endpoint: string) => {
    if (!confirm(`Are you sure you want to delete ALL items in ${endpoint}? This action is permanent and cannot be undone.`)) return;
    try {
      let itemsToDelete: any[] = [];
      if (endpoint === "announcements") itemsToDelete = announcements;
      else if (endpoint === "events") itemsToDelete = events;
      else if (endpoint === "teachers") itemsToDelete = teachers;
      else if (endpoint === "student-achievements") itemsToDelete = bestStudents;
      else if (endpoint === "gallery-images") itemsToDelete = galleryImages;
      else if (endpoint === "admission-queries") itemsToDelete = admissions;
      else if (endpoint === "contact-messages") itemsToDelete = contacts;
      else if (endpoint === "job-applications") itemsToDelete = jobApplications;
      else if (endpoint === "school-uniforms") itemsToDelete = uniforms;
      else if (endpoint === "student-houses") itemsToDelete = houses;
      else if (endpoint === "student-leaders") itemsToDelete = leaders;

      if (itemsToDelete.length === 0) {
        toast.info("No items to delete.");
        return;
      }

      // 1. Instantly clear local storage overrides so UI clears immediately
      if (endpoint === "student-achievements") {
        const allIds = bestStudents.flatMap(s => [
          String(s.id),
          ...(s.external_id ? [String(s.external_id)] : []),
          (s.name || s.title || "").toLowerCase().trim(),
        ]);
        saveLocalAchievementOverride({ deleted: allIds, added: [], modified: {}, order: {} });
        setApiAchievements([]);
        setBestStudents([]);
      } else if (endpoint === "teachers") {
        const allIds = teachers.flatMap(t => [String(t.id), (t.name || "").toLowerCase().trim()]);
        saveLocalTeacherOverride({ deleted: allIds, added: [], modified: {} });
        setTeachers([]);
      } else if (endpoint === "events") {
        const allIds = events.flatMap(e => [String(e.id), (e.title || "").toLowerCase().trim()]);
        saveLocalEventOverride({ deleted: allIds, added: [], modified: {} });
        setEvents([]);
      } else if (endpoint === "student-houses") {
        const allIds = houses.flatMap(h => [String(h.id), (h.name || "").toLowerCase().trim()]);
        saveLocalHouseOverride({ deleted: allIds, added: [], modified: {} });
        setHouses([]);
      } else if (endpoint === "student-leaders") {
        const allIds = leaders.flatMap(l => [String(l.id), (l.name || "").toLowerCase().trim()]);
        saveLocalLeaderOverride({ deleted: allIds, added: [], modified: {} });
        setLeaders([]);
      } else if (endpoint === "school-uniforms") {
        const allIds = uniforms.flatMap(u => [String(u.id), (u.section || "").toLowerCase().trim()]);
        saveLocalUniformOverride({ deleted: allIds, added: [], modified: {} });
        setUniforms([]);
      } else if (endpoint === "gallery-images") {
        const allIds = galleryImages.flatMap(g => [String(g.id), (g.title || "").toLowerCase().trim()]);
        const updated = Array.from(new Set([...deletedPhotoIds, ...allIds]));
        setDeletedPhotoIds(updated);
        try { localStorage.setItem("brotherhood_deleted_photos", JSON.stringify(updated)); } catch {}
        setGalleryImages([]);
      }

      const toastId = toast.loading(`Deleting ${itemsToDelete.length} items...`);
      let successCount = 0;
      for (const item of itemsToDelete) {
        try {
          if (token && isValidUUID(item.id)) {
            const res = await fetch(`${API_BASE}/${endpoint}/${item.id}/`, {
              method: "DELETE",
              headers: { "Authorization": `Bearer ${token}` }
            });
            if (res.ok) successCount++;
          } else {
            successCount++;
          }
        } catch (err) {
          console.error(err);
        }
      }
      toast.dismiss(toastId);
      toast.success(`Successfully deleted ${itemsToDelete.length} items.`);
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete all items.");
    }
  };

  const handleAdmissionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!editItem;
    const url = isEdit ? `${API_BASE}/admission-queries/${editItem.id}/` : `${API_BASE}/admission-queries/`;
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(admissionForm)
      });
      if (res.ok) {
        toast.success(isEdit ? "Inquiry updated!" : "Inquiry created!");
        setAdmissionForm({ student_name: "", parent_name: "", phone: "", email: "", class_applied: "Class I", message: "", status: "New" });
        setEditItem(null);
        setActiveDialog(null);
        queryClient.invalidateQueries({ queryKey: ["latest-news"] });
        fetchAllData();
      } else {
        toast.error("Failed to save admission inquiry.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error.");
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!editItem;
    const url = isEdit ? `${API_BASE}/contact-messages/${editItem.id}/` : `${API_BASE}/contact-messages/`;
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(contactForm)
      });
      if (res.ok) {
        toast.success(isEdit ? "Contact message updated!" : "Contact message created!");
        setContactForm({ name: "", email: "", phone: "", subject: "", message: "", status: "Pending" });
        setEditItem(null);
        setActiveDialog(null);
        queryClient.invalidateQueries({ queryKey: ["latest-news"] });
        fetchAllData();
      } else {
        toast.error("Failed to save contact message.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error.");
    }
  };

  const handleJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!editItem;
    const url = isEdit ? `${API_BASE}/job-applications/${editItem.id}/` : `${API_BASE}/job-applications/`;
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(jobForm)
      });
      if (res.ok) {
        toast.success(isEdit ? "Job application updated!" : "Job application created!");
        setJobForm({ name: "", email: "", phone: "", vacancy: vacancies[0]?.id || "", cover_letter: "", resume: "" });
        setEditItem(null);
        setActiveDialog(null);
        queryClient.invalidateQueries({ queryKey: ["latest-news"] });
        fetchAllData();
      } else {
        toast.error("Failed to save job application.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error.");
    }
  };

  const startAddAdmission = () => {
    setEditItem(null);
    setAdmissionForm({ student_name: "", parent_name: "", phone: "", email: "", class_applied: "Class I", message: "", status: "New" });
    setActiveDialog("admission");
  };

  const startAddContact = () => {
    setEditItem(null);
    setContactForm({ name: "", email: "", phone: "", subject: "", message: "", status: "Pending" });
    setActiveDialog("contact");
  };

  const startAddJob = () => {
    setEditItem(null);
    setJobForm({ name: "", email: "", phone: "", vacancy: vacancies[0]?.id || "", cover_letter: "", resume: "" });
    setActiveDialog("job");
  };

  const startEditAdmission = (item: any) => {
    setEditItem(item);
    setAdmissionForm({
      student_name: item.student_name,
      parent_name: item.parent_name,
      phone: item.phone,
      email: item.email,
      class_applied: item.class_applied,
      message: item.message,
      status: item.status
    });
    setActiveDialog("admission");
  };

  const startEditContact = (item: any) => {
    setEditItem(item);
    setContactForm({
      name: item.name,
      email: item.email,
      phone: item.phone,
      subject: item.subject,
      message: item.message,
      status: item.status
    });
    setActiveDialog("contact");
  };

  const startEditJob = (item: any) => {
    setEditItem(item);
    setJobForm({
      name: item.name,
      email: item.email,
      phone: item.phone,
      vacancy: item.vacancy,
      cover_letter: item.cover_letter,
      resume: item.resume || ""
    });
    setActiveDialog("job");
  };

  // CRUD Forms Submission Handlers
  const handleAnnounceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!editItem;
    const url = isEdit ? `${API_BASE}/announcements/${editItem.id}/` : `${API_BASE}/announcements/`;
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(announcementForm)
      });
      if (res.ok) {
        const saved = await res.json().catch(() => null);
        if (saved) {
          setAnnouncements(prev => {
            if (isEdit) return prev.map(a => String(a.id) === String(editItem.id) ? saved : a);
            const nextPrev = announcementForm.status === "Active"
              ? prev.map(a => ({ ...a, status: "Inactive" }))
              : prev;
            return [saved, ...nextPrev];
          });
        }
        toast.success(isEdit ? "Announcement updated!" : "Announcement created!");
        setAnnouncementForm({ title: "", message: "", priority: "Medium", status: "Active" });
        setEditItem(null);
        setActiveDialog(null);
        queryClient.invalidateQueries({ queryKey: ["latest-news"] });
        fetchAllData();
      } else {
        toast.error("Failed to save announcement.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error.");
    }
  };

  const handleLatestNewsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!editItem;
    const url = isEdit ? `${API_BASE}/latest-news/${editItem.id}/` : `${API_BASE}/latest-news/`;
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(latestNewsForm)
      });
      if (res.ok) {
        const saved = await res.json().catch(() => null);
        if (saved) {
          setLatestNewsItems(prev => isEdit ? prev.map(n => String(n.id) === String(editItem.id) ? saved : n) : [saved, ...prev]);
        }
        toast.success(isEdit ? "Latest news updated!" : "Latest news published!");
        setLatestNewsForm({
          title: "",
          summary: "",
          category: "School News",
          news_date: new Date().toISOString().slice(0, 10),
          image: "",
          status: "Published"
        });
        setEditItem(null);
        setActiveDialog(null);
        queryClient.invalidateQueries({ queryKey: ["latest-news"] });
        fetchAllData();
      } else {
        const errBody = await res.json().catch(() => ({}));
        toast.error(errBody.detail || "Failed to save latest news.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error.");
    }
  };

  const handleEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!editItem;
    const canUsePut = isEdit && isValidUUID(editItem?.id);
    const url = canUsePut ? `${API_BASE}/events/${editItem.id}/` : `${API_BASE}/events/`;
    const method = canUsePut ? "PUT" : "POST";

    const curr = getLocalEventOverrides();
    const eventPayload: SchoolEventItem = {
      id: isEdit ? editItem.id : generateUUID(),
      title: eventForm.title,
      description: eventForm.description,
      event_date: eventForm.event_date,
      event_time: eventForm.event_time,
      venue: eventForm.venue,
      category: eventForm.category,
      status: eventForm.status,
      cover_image: eventForm.cover_image
    };

    if (isEdit) {
      const editIdStr = String(editItem.id);
      const inAdded = curr.added.some(a => String(a.id) === editIdStr);
      if (inAdded) {
        const nextAdded = curr.added.map(a => String(a.id) === editIdStr ? { ...a, ...eventPayload } : a);
        saveLocalEventOverride({ added: nextAdded });
      } else {
        const nextModified = { ...curr.modified, [editItem.id]: eventPayload };
        saveLocalEventOverride({ modified: nextModified });
      }
    } else {
      saveLocalEventOverride({ added: [...curr.added, eventPayload] });
    }

    let nextApiEvents = apiEvents;
    try {
      if (token) {
        const res = await fetch(url, {
          method,
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(eventPayload)
        });
        if (res.ok) {
          const saved = await res.json().catch(() => null);
          if (saved) {
            nextApiEvents = canUsePut
              ? apiEvents.map(ev => String(ev.id) === String(editItem.id) ? saved : ev)
              : [saved, ...apiEvents];
            setApiEvents(nextApiEvents);
          }
        }
      }
    } catch (err) {
      console.warn("Backend event sync failed:", err);
    }

    toast.success(isEdit ? "Event updated successfully!" : "Event created successfully!");
    setEventForm({ title: "", description: "", cover_image: "", event_date: "", event_time: "08:45 AM - 03:30 PM", venue: "School Campus", category: "Celebration", status: "Published" });
    setEditItem(null);
    setActiveDialog(null);
    setEvents(getMergedEvents(nextApiEvents));
  };

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!editItem;
    const canUsePut = isEdit && isValidUUID(editItem?.id);
    const url = canUsePut ? `${API_BASE}/teachers/${editItem.id}/` : `${API_BASE}/teachers/`;
    const method = canUsePut ? "PUT" : "POST";

    const normalizedSubject = normalizeDepartmentValue(teacherForm.subject);
    const curr = getLocalTeacherOverrides();
    const clientTempId = isEdit ? editItem.id : generateUUID();
    const teacherPayload: TeacherItem = {
      id: clientTempId,
      name: teacherForm.name.trim(),
      designation: teacherForm.designation.trim(),
      subject: normalizedSubject,
      qualification: teacherForm.qualification.trim(),
      experience: teacherForm.experience.trim(),
      description: teacherForm.description.trim(),
      image: teacherForm.image
    };

    if (isEdit) {
      const editIdStr = String(editItem.id);
      const inAdded = curr.added.some(a => String(a.id) === editIdStr);
      if (inAdded) {
        const nextAdded = curr.added.map(a => String(a.id) === editIdStr ? { ...a, ...teacherPayload } : a);
        saveLocalTeacherOverride({ added: nextAdded });
      } else {
        const nextModified = { ...curr.modified, [editItem.id]: teacherPayload };
        saveLocalTeacherOverride({ modified: nextModified });
      }
    } else {
      saveLocalTeacherOverride({ added: [...curr.added, teacherPayload] });
    }

    // Update Admin list immediately so added/edited teacher shows right away with zero refresh
    setTeachers(getMergedTeachers(apiTeachers));
    if (teacherDeptFilter !== "All" && teacherDeptFilter.toLowerCase() !== normalizedSubject.toLowerCase()) {
      setTeacherDeptFilter("All");
    }
    setTeacherSearch("");

    let nextApiTeachers = apiTeachers;
    try {
      if (token) {
        const res = await fetch(url, {
          method,
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(teacherPayload)
        });
        if (res.ok) {
          const saved = await res.json().catch(() => null);
          if (saved && saved.id) {
            // Sync local override ID to real backend UUID so immediate edits/deletes work cleanly
            const latestOverrides = getLocalTeacherOverrides();
            const replacedAdded = latestOverrides.added.map(a =>
              String(a.id) === String(clientTempId) ? { ...a, id: saved.id } : a
            );
            saveLocalTeacherOverride({ added: replacedAdded });
            nextApiTeachers = canUsePut
              ? apiTeachers.map(t => String(t.id) === String(editItem.id) ? saved : t)
              : [saved, ...apiTeachers];
            setApiTeachers(nextApiTeachers);
            setTeachers(getMergedTeachers(nextApiTeachers));
          }
        }
      }
    } catch (err) {
      console.warn("Backend teacher sync failed:", err);
    }

    toast.success(isEdit ? "Teacher profile updated!" : "Teacher profile created!");
    setTeacherForm({ name: "", designation: "", subject: "Mathematics", qualification: "", experience: "", description: "", image: "" });
    setEditItem(null);
    setActiveDialog(null);
  };

  const syncLocalOrderForCategory = (
    orderedItems: AchievementItem[],
    extraAdded?: AchievementItem[],
    extraModified?: Record<string, Partial<AchievementItem>>
  ) => {
    const curr = getLocalAchievementOverrides();
    const nextOrder: Record<string, number> = { ...(curr.order || {}) };
    const orderMapById = new Map<string, number>();

    orderedItems.forEach((item, idx) => {
      const pos = idx + 1;
      const idKey = String(item.id || "").toLowerCase().trim();
      const extKey = String(item.external_id || "").toLowerCase().trim();
      if (idKey) {
        nextOrder[idKey] = pos;
        orderMapById.set(idKey, pos);
      }
      if (extKey) {
        nextOrder[extKey] = pos;
        orderMapById.set(extKey, pos);
      }
    });

    const baseAdded = extraAdded !== undefined ? extraAdded : curr.added;
    const nextAdded = baseAdded.map((a) => {
      const aId = String(a.id || "").toLowerCase().trim();
      const aExt = String(a.external_id || "").toLowerCase().trim();
      const newPos = orderMapById.get(aId) ?? orderMapById.get(aExt);
      return newPos !== undefined ? { ...a, sort_order: newPos } : a;
    });

    const baseModified = extraModified !== undefined ? extraModified : curr.modified;
    const nextModified: Record<string, Partial<AchievementItem>> = { ...baseModified };
    Object.keys(nextModified).forEach((k) => {
      const newPos = orderMapById.get(k.toLowerCase().trim());
      if (newPos !== undefined) {
        nextModified[k] = { ...nextModified[k], sort_order: newPos };
      }
    });

    saveLocalAchievementOverride({
      added: nextAdded,
      modified: nextModified,
      order: nextOrder,
    });
  };

  const syncReorderToBackend = async (orderedItems: AchievementItem[]) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/student-achievements/reorder/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ items: buildReorderRequestItems(orderedItems) })
      });
      if (res.ok) {
        const updatedApiList = await res.json();
        if (Array.isArray(updatedApiList)) {
          const curr = getLocalAchievementOverrides();
          const nextOrder = { ...(curr.order || {}) };
          orderedItems.forEach((item) => {
            const idKey = String(item.id || "").toLowerCase().trim();
            const extKey = String(item.external_id || "").toLowerCase().trim();
            if (idKey) delete nextOrder[idKey];
            if (extKey) delete nextOrder[extKey];
          });
          const syncedIds = new Set(
            updatedApiList.flatMap((r: any) =>
              [
                String(r.id || "").toLowerCase().trim(),
                String(r.external_id || "").toLowerCase().trim(),
              ].filter(Boolean)
            )
          );
          const nextAdded = curr.added.filter((a) => {
            const aId = String(a.id || "").toLowerCase().trim();
            const aExt = String(a.external_id || "").toLowerCase().trim();
            return !syncedIds.has(aId) && (!aExt || !syncedIds.has(aExt));
          });
          saveLocalAchievementOverride({ order: nextOrder, added: nextAdded });
          setApiAchievements(updatedApiList);
          setBestStudents(getMergedAchievements(updatedApiList).all);
        }
      }
    } catch (err) {
      console.warn("Backend reorder sync failed, preserved locally:", err);
    }
  };

  const handleReorderAchievement = async (
    category: AchievementType,
    itemId: string | number,
    targetPosition1Based: number
  ) => {
    const currentMerged = getMergedAchievements(apiAchievements);
    const categoryItems =
      category === "board_topper"
        ? currentMerged.boardToppers
        : category === "sports"
          ? currentMerged.sports
          : currentMerged.bestStudents;

    const nextOrdered = moveItemInCategory(categoryItems, itemId, targetPosition1Based);
    syncLocalOrderForCategory(nextOrdered);
    setBestStudents(getMergedAchievements(apiAchievements).all);
    toast.success(`Student moved to position #${targetPosition1Based}`);
    await syncReorderToBackend(nextOrdered);
  };

  const syncSavedAchievementToState = async (
    saved: any,
    tempId: string | number,
    nextOrdered: AchievementItem[]
  ) => {
    const currAfterSave = getLocalAchievementOverrides();
    const savedIdStr = String(saved.id || "").toLowerCase().trim();
    const tempIdStr = String(tempId || "").toLowerCase().trim();
    const nextAdded = currAfterSave.added.filter((a) => {
      const aId = String(a.id || "").toLowerCase().trim();
      return aId !== tempIdStr && aId !== savedIdStr;
    });
    saveLocalAchievementOverride({ added: nextAdded });

    const nextApi = [
      ...apiAchievements.filter((a) => String(a.id || "").toLowerCase().trim() !== savedIdStr),
      saved,
    ];
    setApiAchievements(nextApi);
    setBestStudents(getMergedAchievements(nextApi).all);

    const syncedList = nextOrdered.map((entry) =>
      String(entry.id) === String(tempId)
        ? { ...entry, id: saved.id, external_id: saved.external_id || entry.external_id }
        : entry
    );
    await syncReorderToBackend(syncedList);
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!editItem;
    const canUsePut = isEdit && isValidUUID(editItem?.id);
    const url = canUsePut ? `${API_BASE}/student-achievements/${editItem.id}/` : `${API_BASE}/student-achievements/`;
    const method = canUsePut ? "PUT" : "POST";

    const currentMerged = getMergedAchievements(apiAchievements);
    const categoryItems =
      achievementCategory === "sports" ? currentMerged.sports : currentMerged.bestStudents;
    const desiredPos = Math.max(1, Number(studentForm.sort_order) || 1);

    const curr = getLocalAchievementOverrides();
    const itemData: AchievementItem = {
      id: isEdit ? editItem.id : generateUUID(),
      external_id: isEdit ? editItem.external_id : undefined,
      type: achievementCategory,
      name: studentForm.name.trim(),
      award: achievementCategory === "sports" ? studentForm.award.trim() : undefined,
      grade: achievementCategory === "sports" ? (studentForm.grade || "Sports & Athletics") : studentForm.grade,
      title: studentForm.title,
      reason: studentForm.reason,
      description: studentForm.reason,
      image: studentForm.image,
      category: achievementCategory,
      year: "2026-2027",
      sort_order: desiredPos
    };

    const nextOrdered = insertAndReindexCategory(categoryItems, itemData, desiredPos);

    if (isEdit) {
      const editIdStr = String(editItem.id);
      const inAdded = curr.added.some(a => String(a.id) === editIdStr);
      if (inAdded) {
        const nextAdded = curr.added.map(a => String(a.id) === editIdStr ? { ...a, ...itemData } : a);
        syncLocalOrderForCategory(nextOrdered, nextAdded, curr.modified);
      } else {
        const nextModified = { ...curr.modified, [editItem.id]: itemData };
        syncLocalOrderForCategory(nextOrdered, curr.added, nextModified);
      }
    } else {
      syncLocalOrderForCategory(nextOrdered, [...curr.added, itemData], curr.modified);
    }

    toast.success(isEdit ? "Student record saved!" : `Student record added at position #${desiredPos}!`);
    setStudentForm({ title: "", name: "", award: "", grade: "", reason: "", image: "", sort_order: 1 });
    setEditItem(null);
    setActiveDialog(null);
    setBestStudents(getMergedAchievements(apiAchievements).all);

    try {
      if (token) {
        const res = await fetch(url, {
          method,
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(buildAchievementApiPayload(itemData))
        });
        if (res.ok) {
          const saved = await res.json();
          await syncSavedAchievementToState(saved, itemData.id, nextOrdered);
        } else {
          toast.error("Saved locally, but backend rejected the achievement update.");
        }
      }
    } catch (err) {
      console.warn("Backend student achievement sync failed:", err);
    }
  };

  const syncGalleryConfigToBackend = async (
    nextMeta: Record<string, any>,
    nextDeletedFolders: string[],
    nextDeletedPhotos: string[]
  ) => {
    if (!token) return;
    try {
      const existingCfgPage = cmsPages.find((p) => p?.slug === GALLERY_CONFIG_PAGE_SLUG);
      const payload = {
        title: "Gallery Folders Config",
        slug: GALLERY_CONFIG_PAGE_SLUG,
        status: "Draft",
        content_blocks: {
          customFolderMeta: nextMeta,
          deletedFolderIds: nextDeletedFolders,
          deletedPhotoIds: nextDeletedPhotos,
        },
      };
      const url = existingCfgPage?.id
        ? `${API_BASE}/pages/${existingCfgPage.id}/`
        : `${API_BASE}/pages/`;
      const method = existingCfgPage?.id ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const savedPage = await res.json().catch(() => null);
        if (savedPage) {
          setCmsPages((prev) => [
            ...prev.filter((p) => p?.slug !== GALLERY_CONFIG_PAGE_SLUG),
            savedPage,
          ]);
        }
      }
    } catch (err) {
      console.warn("Gallery folder config backend sync failed:", err);
    }
  };

  const syncPamphletToBackend = async (nextCfg: AdmissionPamphletConfig) => {
    setPamphletSaving(true);
    setPamphletConfig(nextCfg);
    saveLocalPamphletOverride(nextCfg);
    try {
      if (!token) return;
      const existingPage = cmsPages.find((p) => p?.slug === ADMISSION_PAMPHLET_PAGE_SLUG);
      const payload = {
        title: "Admission Pamphlet Config",
        slug: ADMISSION_PAMPHLET_PAGE_SLUG,
        status: "Published",
        content_blocks: nextCfg,
      };
      const url = existingPage?.id
        ? `${API_BASE}/pages/${existingPage.id}/`
        : `${API_BASE}/pages/`;
      const method = existingPage?.id ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const savedPage = await res.json().catch(() => null);
        if (savedPage) {
          setCmsPages((prev) => [
            ...prev.filter((p) => p?.slug !== ADMISSION_PAMPHLET_PAGE_SLUG),
            savedPage,
          ]);
        }
      }
    } catch (err) {
      console.warn("Admission pamphlet sync failed:", err);
    } finally {
      setPamphletSaving(false);
    }
  };

  const handlePamphletFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPamphlet(true);
    try {
      if (token) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch(`${API_BASE}/upload/`, {
          method: "POST",
          headers: { "Authorization": `Bearer ${token}` },
          body: formData,
        });
        if (res.ok) {
          const d = await res.json();
          setPamphletDraftImage(d.url);
          toast.success("Pamphlet image uploaded! Click 'Post New Pamphlet' to publish.");
          return;
        }
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          setPamphletDraftImage(reader.result);
          toast.success("Pamphlet image ready! Click 'Post New Pamphlet' to publish.");
        }
      };
      reader.readAsDataURL(file);
    } catch {
      toast.error("Failed to upload pamphlet image.");
    } finally {
      setUploadingPamphlet(false);
    }
  };

  const handlePublishPamphlet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pamphletDraftImage) {
      toast.error("Please upload a pamphlet image first.");
      return;
    }
    await syncPamphletToBackend({
      enabled: true,
      image: pamphletDraftImage,
      title: pamphletDraftTitle.trim() || "Admissions Open",
      updatedAt: new Date().toISOString(),
    });
    setPamphletDraftImage("");
    toast.success("New Admission Pamphlet published to Home page!");
  };

  const handleDeletePamphlet = async () => {
    await syncPamphletToBackend({
      enabled: false,
      image: "",
      title: "",
      updatedAt: new Date().toISOString(),
    });
    toast.success("Current Admission Pamphlet deleted from Home page.");
  };

  const handleGallerySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!editItem;
    const canUsePut = isEdit && isValidUUID(editItem?.id);
    const url = canUsePut ? `${API_BASE}/gallery-images/${editItem.id}/` : `${API_BASE}/gallery-images/`;
    const method = canUsePut ? "PUT" : "POST";

    if (!galleryForm.image) {
      toast.error("Please upload or provide an image file.");
      return;
    }

    const normalizedCategory = normalizeFolderPath(galleryForm.category || selectedGalleryFolder || "Academic Year 2025-26 / Pongal Celebration");
    const autoTitle = (galleryForm.title || "").trim() || `${getFolderLeafName(normalizedCategory)} Photo`;
    const autoDesc = (galleryForm.description || "").trim() || `Brotherhood School — ${normalizedCategory}`;
    const submitPayload = { ...galleryForm, title: autoTitle, description: autoDesc, category: normalizedCategory };

    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(submitPayload)
      });
      if (res.ok) {
        toast.success(isEdit ? "Photo updated!" : `Photo uploaded to "${normalizedCategory}"!`);
        setGalleryForm({ title: "", description: "", category: selectedGalleryFolder || "Christmas Celebration", image: "" });
        setEditItem(null);
        setActiveDialog(null);
        queryClient.invalidateQueries({ queryKey: ["latest-news"] });
        fetchAllData();
      } else {
        toast.error("Failed to save gallery photo.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error.");
    }
  };

  const openCreateFolderDialog = (
    mode: "standalone" | "parent_with_subfolders" | "subfolder" = "standalone",
    parentPath: string = ""
  ) => {
    setNewFolderForm({
      mode,
      parentPath: normalizeFolderPath(parentPath),
      name: "",
      subfoldersText: mode === "parent_with_subfolders" ? "Pongal Celebration, Teachers Day" : "",
      description: "",
      date: "",
      photoTitle: "",
      photoDescription: "",
      image: "",
    });
    setActiveDialog("new_folder");
  };

  const openEditFolderDialog = (folder: {
    id: string;
    path: string;
    name: string;
    parentPath: string | null;
    description: string;
    date: string;
  }) => {
    setEditFolderForm({
      originalPath: folder.path,
      originalId: folder.id,
      parentPath: folder.parentPath || "",
      name: folder.name,
      description: folder.description || "",
      date: folder.date || "",
    });
    setActiveDialog("edit_folder");
  };

  const handleEditFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = editFolderForm.name.trim().replace(/[/>]+/g, " ").trim();
    if (!cleanName) {
      toast.error("Folder name cannot be empty.");
      return;
    }

    const oldPath = normalizeFolderPath(editFolderForm.originalPath);
    const parent = editFolderForm.parentPath ? normalizeFolderPath(editFolderForm.parentPath) : "";
    const newPath = parent ? `${parent}${FOLDER_PATH_SEP}${cleanName}` : cleanName;
    const renamed = oldPath.toLowerCase() !== newPath.toLowerCase();

    const nextMeta = { ...customFolderMeta };
    if (renamed) {
      const oldPrefix = `${oldPath}${FOLDER_PATH_SEP}`;
      Object.keys(nextMeta).forEach((k) => {
        if (k.toLowerCase() === oldPath.toLowerCase()) {
          delete nextMeta[k];
        } else if (k.toLowerCase().startsWith(oldPrefix.toLowerCase())) {
          const suffix = k.slice(oldPrefix.length);
          const metaVal = nextMeta[k];
          delete nextMeta[k];
          nextMeta[`${newPath}${FOLDER_PATH_SEP}${suffix}`] = metaVal;
        }
      });
    }
    nextMeta[newPath] = {
      description: editFolderForm.description.trim() || `${cleanName} photo album`,
      date: editFolderForm.date.trim() || "Recent",
    };

    // If renamed, hide the old default folder ID so it doesn't reappear alongside the renamed one
    let nextDeletedFolders = deletedFolderIds;
    if (renamed && editFolderForm.originalId && !deletedFolderIds.includes(editFolderForm.originalId.toLowerCase())) {
      nextDeletedFolders = Array.from(new Set([...deletedFolderIds, editFolderForm.originalId.toLowerCase(), oldPath.toLowerCase()]));
      setDeletedFolderIds(nextDeletedFolders);
      try { localStorage.setItem("brotherhood_deleted_folders", JSON.stringify(nextDeletedFolders)); } catch {}
    }

    setCustomFolderMeta(nextMeta);
    try { localStorage.setItem("brotherhood_custom_folders", JSON.stringify(nextMeta)); } catch {}
    await syncGalleryConfigToBackend(nextMeta, nextDeletedFolders, deletedPhotoIds);

    // Move any API photos under the renamed folder path
    if (renamed && token) {
      const oldPrefix = `${oldPath}${FOLDER_PATH_SEP}`;
      const affectedPhotos = galleryImages.filter((img) => {
        const cat = normalizeFolderPath(img.category || "");
        return cat.toLowerCase() === oldPath.toLowerCase() || cat.toLowerCase().startsWith(oldPrefix.toLowerCase());
      });
      for (const img of affectedPhotos) {
        if (!isValidUUID(img.id)) continue;
        const cat = normalizeFolderPath(img.category || "");
        const updatedCat =
          cat.toLowerCase() === oldPath.toLowerCase()
            ? newPath
            : `${newPath}${FOLDER_PATH_SEP}${cat.slice(oldPrefix.length)}`;
        try {
          await fetch(`${API_BASE}/gallery-images/${img.id}/`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify({
              title: img.title,
              description: img.description,
              image: img.image,
              category: updatedCat,
            }),
          });
        } catch {}
      }
      fetchAllData();
    }

    if (selectedGalleryFolder && normalizeFolderPath(selectedGalleryFolder).toLowerCase() === oldPath.toLowerCase()) {
      setSelectedGalleryFolder(newPath);
    }

    queryClient.invalidateQueries({ queryKey: ["gallery-images"] });
    queryClient.invalidateQueries({ queryKey: ["pages"] });
    setActiveDialog(null);
    toast.success(`Updated "${newPath}"!`);
  };

  const handleNewFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawName = newFolderForm.name.trim();
    if (!rawName) {
      toast.error("Please enter a folder name.");
      return;
    }

    const cleanLeafName = rawName.replace(/[/>]+/g, " ").trim();
    const parentPath =
      newFolderForm.mode === "subfolder" && newFolderForm.parentPath.trim()
        ? normalizeFolderPath(newFolderForm.parentPath)
        : "";
    const targetFolderPath = parentPath
      ? `${parentPath}${FOLDER_PATH_SEP}${cleanLeafName}`
      : cleanLeafName;

    const childNames =
      newFolderForm.mode === "parent_with_subfolders"
        ? newFolderForm.subfoldersText
            .split(",")
            .map((s) => s.replace(/[/>]+/g, " ").trim())
            .filter(Boolean)
        : [];

    const createdPaths: string[] = [targetFolderPath];
    childNames.forEach((child) => {
      const fullChildName = child.toLowerCase().includes(cleanLeafName.toLowerCase())
        ? child
        : `${cleanLeafName} ${child}`;
      createdPaths.push(`${targetFolderPath}${FOLDER_PATH_SEP}${fullChildName}`);
    });

    const initialPhotoCategory =
      childNames.length > 0 ? createdPaths[1] : targetFolderPath;

    try {
      // 1. If an initial image is provided, upload it into the created folder or first subfolder
      if (newFolderForm.image) {
        const res = await fetch(`${API_BASE}/gallery-images/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({
            title: newFolderForm.photoTitle.trim() || `${cleanLeafName} Photo`,
            description: newFolderForm.photoDescription.trim() || newFolderForm.description.trim() || "Brotherhood School Celebration",
            category: initialPhotoCategory,
            image: newFolderForm.image
          })
        });
        if (!res.ok) {
          toast.error("Failed to upload initial folder image.");
          return;
        }
      }

      // 2. Save custom folder & subfolder metadata to localStorage + backend
      const updatedMeta = { ...customFolderMeta };
      createdPaths.forEach((p, idx) => {
        const parts = splitFolderPath(p);
        const leaf = parts[parts.length - 1];
        const pPath = parts.length > 1 ? parts.slice(0, -1).join(FOLDER_PATH_SEP) : null;
        updatedMeta[p] = {
          name: leaf,
          path: p,
          parentPath: pPath,
          description:
            idx === 0
              ? newFolderForm.description.trim() ||
                (childNames.length > 0
                  ? `${leaf} albums and year-wise celebrations`
                  : "Celebration and event photographic archive")
              : `${leaf} photographic collection`,
          date:
            newFolderForm.date.trim() ||
            new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }),
        };
      });

      setCustomFolderMeta(updatedMeta);
      try {
        localStorage.setItem("brotherhood_custom_folders", JSON.stringify(updatedMeta));
      } catch {}

      // 3. Clear any deleted flags for created paths or ids
      const createdKeys = new Set(
        createdPaths.flatMap((p) => [p.toLowerCase(), toFolderId(p)])
      );
      const updatedDeleted = deletedFolderIds.filter(
        (d) => !createdKeys.has((d || "").toLowerCase().trim())
      );
      setDeletedFolderIds(updatedDeleted);
      try {
        localStorage.setItem("brotherhood_deleted_folders", JSON.stringify(updatedDeleted));
      } catch {}

      await syncGalleryConfigToBackend(updatedMeta, updatedDeleted, deletedPhotoIds);

      toast.success(
        childNames.length > 0
          ? `Event folder "${cleanLeafName}" created with ${childNames.length} subfolder(s)!`
          : `Folder "${cleanLeafName}" created successfully!`
      );
      setNewFolderForm({
        mode: "standalone",
        parentPath: "",
        name: "",
        subfoldersText: "",
        description: "",
        date: "",
        photoTitle: "",
        photoDescription: "",
        image: ""
      });
      setActiveDialog(null);
      setSelectedGalleryFolder(targetFolderPath);
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast.error("Failed to create folder.");
    }
  };

  const handleDeleteFolder = async (folderPathOrName: string, folderId: string) => {
    const normPath = normalizeFolderPath(folderPathOrName);
    if (!confirm(`Are you sure you want to delete "${normPath}" and all subfolders/images inside it? This action is permanent.`)) {
      return;
    }

    const tId = toast.loading(`Deleting folder "${normPath}"...`);
    try {
      const slug = toFolderId(normPath);
      const pathLower = normPath.toLowerCase();
      const imagesToDelete = galleryImages.filter(img => {
        const cat = normalizeFolderPath(img.category || "").toLowerCase();
        return (
          cat === pathLower ||
          cat.startsWith(`${pathLower}${FOLDER_PATH_SEP.toLowerCase()}`) ||
          cat === (folderId || "").toLowerCase() ||
          cat === slug
        );
      });

      await Promise.all(
        imagesToDelete.map(img =>
          fetch(`${API_BASE}/gallery-images/${img.id}/`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${token}` }
          })
        )
      );

      const updatedDeleted = Array.from(new Set([...deletedFolderIds, folderId, normPath, slug]));
      setDeletedFolderIds(updatedDeleted);
      try {
        localStorage.setItem("brotherhood_deleted_folders", JSON.stringify(updatedDeleted));
      } catch {}

      const updatedMeta = { ...customFolderMeta };
      Object.keys(updatedMeta).forEach((k) => {
        const kNorm = normalizeFolderPath(updatedMeta[k]?.path || k).toLowerCase();
        if (kNorm === pathLower || kNorm.startsWith(`${pathLower}${FOLDER_PATH_SEP.toLowerCase()}`)) {
          delete updatedMeta[k];
        }
      });
      setCustomFolderMeta(updatedMeta);
      try {
        localStorage.setItem("brotherhood_custom_folders", JSON.stringify(updatedMeta));
      } catch {}

      await syncGalleryConfigToBackend(updatedMeta, updatedDeleted, deletedPhotoIds);

      if (selectedGalleryFolder) {
        const selNorm = normalizeFolderPath(selectedGalleryFolder).toLowerCase();
        if (selNorm === pathLower || selNorm.startsWith(`${pathLower}${FOLDER_PATH_SEP.toLowerCase()}`)) {
          setSelectedGalleryFolder(getParentPathForAdmin(normPath));
        }
      }

      toast.dismiss(tId);
      toast.success(`Folder "${normPath}" deleted successfully!`);
      fetchAllData();
    } catch (err) {
      console.error(err);
      toast.dismiss(tId);
      toast.error("Failed to delete folder.");
    }
  };

  const getParentPathForAdmin = (path: string): string | null => {
    const parts = splitFolderPath(path);
    return parts.length > 1 ? parts.slice(0, -1).join(FOLDER_PATH_SEP) : null;
  };

  const handleDeleteGalleryImage = async (imgId: any, imgTitle?: string, imgSrc?: string) => {
    if (!confirm(`Are you sure you want to delete this photo${imgTitle ? ` "${imgTitle}"` : ""}? This cannot be undone.`)) return;

    // 1. Immediately record in deletedPhotoIds and local storage
    const identifiers = [
      imgId ? String(imgId) : null,
      imgId ? String(imgId).toLowerCase().trim() : null,
      imgTitle ? imgTitle.trim() : null,
      imgTitle ? imgTitle.toLowerCase().trim() : null,
      imgSrc ? String(imgSrc).trim() : null,
    ].filter(Boolean) as string[];

    const updated = Array.from(new Set([...deletedPhotoIds, ...identifiers]));
    setDeletedPhotoIds(updated);
    try {
      localStorage.setItem("brotherhood_deleted_photos", JSON.stringify(updated));
    } catch {}

    // 2. Immediately remove from local state
    setGalleryImages(prev => prev.filter(img => {
      const matchId = imgId && String(img.id).toLowerCase().trim() === String(imgId).toLowerCase().trim();
      const matchTitle = imgTitle && (img.title || "").toLowerCase().trim() === imgTitle.toLowerCase().trim();
      return !matchId && !matchTitle;
    }));

    toast.success("Photo deleted successfully!");

    // 3. Sync to backend if valid UUID & persist deleted config
    try {
      if (imgId && isValidUUID(imgId) && token) {
        await fetch(`${API_BASE}/gallery-images/${imgId}/`, {
          method: "DELETE",
          headers: { "Authorization": `Bearer ${token}` }
        });
      }
      await syncGalleryConfigToBackend(customFolderMeta, deletedFolderIds, updated);
    } catch (err) {
      console.warn("Backend photo delete sync error:", err);
    }
  };

  const handleUniformSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!editItem;
    const canUsePut = isEdit && isValidUUID(editItem?.id);
    const url = canUsePut ? `${API_BASE}/school-uniforms/${editItem.id}/` : `${API_BASE}/school-uniforms/`;
    const method = canUsePut ? "PUT" : "POST";

    const curr = getLocalUniformOverrides();
    const uniformPayload: SchoolUniformItem = {
      id: isEdit ? editItem.id : generateUUID(),
      section: uniformForm.section,
      boys_uniform: uniformForm.boys_uniform,
      girls_uniform: uniformForm.girls_uniform
    };

    if (isEdit) {
      const editIdStr = String(editItem.id);
      const inAdded = curr.added.some(a => String(a.id) === editIdStr);
      if (inAdded) {
        const nextAdded = curr.added.map(a => String(a.id) === editIdStr ? { ...a, ...uniformPayload } : a);
        saveLocalUniformOverride({ added: nextAdded });
      } else {
        const nextModified = { ...curr.modified, [editItem.id]: uniformPayload };
        saveLocalUniformOverride({ modified: nextModified });
      }
    } else {
      saveLocalUniformOverride({ added: [...curr.added, uniformPayload] });
    }

    let nextApiUniforms = apiUniforms;
    try {
      if (token) {
        const res = await fetch(url, {
          method,
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(uniformPayload)
        });
        if (res.ok) {
          const saved = await res.json().catch(() => null);
          if (saved) {
            const savedIdStr = String(saved.id || "").toLowerCase().trim();
            nextApiUniforms = isEdit
              ? apiUniforms.map((u) =>
                  String(u.id || "").toLowerCase().trim() === savedIdStr ? saved : u
                )
              : [...apiUniforms, saved];
            if (isEdit && !nextApiUniforms.some((u) => String(u.id || "").toLowerCase().trim() === savedIdStr)) {
              nextApiUniforms = [...apiUniforms, saved];
            }
            const afterCurr = getLocalUniformOverrides();
            const nextAdded = afterCurr.added.filter(
              (a) => String(a.id || "").toLowerCase().trim() !== String(uniformPayload.id).toLowerCase().trim()
            );
            const nextModified = { ...afterCurr.modified };
            delete nextModified[String(uniformPayload.id)];
            saveLocalUniformOverride({ added: nextAdded, modified: nextModified });
            setApiUniforms(nextApiUniforms);
          }
        }
      }
    } catch (err) {
      console.warn("Backend uniform sync failed:", err);
    }

    toast.success(isEdit ? "Uniform rules updated!" : "Uniform rules created!");
    setUniformForm({ section: "", boys_uniform: "", girls_uniform: "" });
    setEditItem(null);
    setActiveDialog(null);
    setUniforms(getMergedUniforms(nextApiUniforms));
  };

  const handleHouseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!editItem;
    const canUsePut = isEdit && isValidUUID(editItem?.id);
    const url = canUsePut ? `${API_BASE}/student-houses/${editItem.id}/` : `${API_BASE}/student-houses/`;
    const method = canUsePut ? "PUT" : "POST";

    const normalizedWing = houseForm.wing === "Secondary" || houseForm.wing === "Senior" ? "Senior" : "Primary";
    const capClass = normalizeClassForWing(houseForm.captainClass, normalizedWing);
    const vcapClass = normalizeClassForWing(houseForm.viceCaptainClass, normalizedWing);

    const curr = getLocalHouseOverrides();
    const clientTempId = isEdit ? editItem.id : generateUUID();
    const housePayload: SchoolHouseItem = {
      id: clientTempId,
      name: houseForm.name,
      motto: houseForm.motto,
      values: houseForm.values,
      description: houseForm.description,
      points: houseForm.points,
      wing: normalizedWing,
      color_code: houseForm.color_code,
      captain: houseForm.captain,
      captainClass: capClass,
      viceCaptain: houseForm.viceCaptain,
      viceCaptainClass: vcapClass
    };

    const apiBody = {
      name: houseForm.name,
      motto: houseForm.motto,
      values: houseForm.values,
      description: houseForm.description,
      points: houseForm.points,
      wing: normalizedWing,
      color_code: houseForm.color_code,
      captain: houseForm.captain,
      captain_class: capClass,
      vice_captain: houseForm.viceCaptain,
      vice_captain_class: vcapClass
    };

    if (isEdit) {
      const editIdStr = String(editItem.id);
      const inAdded = curr.added.some(a => String(a.id) === editIdStr);
      if (inAdded) {
        const nextAdded = curr.added.map(a => String(a.id) === editIdStr ? { ...a, ...housePayload } : a);
        saveLocalHouseOverride({ added: nextAdded });
      } else {
        const nextModified = { ...curr.modified, [editItem.id]: housePayload, [houseForm.name]: housePayload };
        saveLocalHouseOverride({ modified: nextModified });
      }
    } else {
      saveLocalHouseOverride({ added: [...curr.added, housePayload] });
    }

    setHouses(getMergedHouses(apiHouses));

    let nextApiHouses = apiHouses;
    try {
      if (token) {
        const res = await fetch(url, {
          method,
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(apiBody)
        });
        if (res.ok) {
          const saved = await res.json().catch(() => null);
          if (saved && saved.id) {
            const latestOverrides = getLocalHouseOverrides();
            const replacedAdded = latestOverrides.added.map(a =>
              String(a.id) === String(clientTempId) ? { ...a, id: saved.id } : a
            );
            saveLocalHouseOverride({ added: replacedAdded });
            nextApiHouses = canUsePut
              ? apiHouses.map(h => String(h.id) === String(editItem.id) ? saved : h)
              : [saved, ...apiHouses];
            setApiHouses(nextApiHouses);
            setHouses(getMergedHouses(nextApiHouses));
          }
        }
      }
    } catch (err) {
      console.warn("Backend house sync failed:", err);
    }

    toast.success(isEdit ? "House details updated!" : "House details created!");
    setHouseForm({ 
      name: "", 
      motto: "", 
      values: "", 
      description: "", 
      points: 400, 
      wing: "Primary", 
      color_code: "bg-red-600",
      captain: "", 
      captainClass: "Std V", 
      viceCaptain: "", 
      viceCaptainClass: "Std V" 
    });
    setEditItem(null);
    setActiveDialog(null);
  };

  const handleBoardTopperSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!editItem;
    const canUsePut = isEdit && isValidUUID(editItem?.id);
    const url = canUsePut ? `${API_BASE}/student-achievements/${editItem.id}/` : `${API_BASE}/student-achievements/`;
    const method = canUsePut ? "PUT" : "POST";

    const currentMerged = getMergedAchievements(apiAchievements);
    const desiredPos = Math.max(1, Number(boardTopperForm.sort_order) || 1);

    const curr = getLocalAchievementOverrides();
    const itemData: AchievementItem = {
      id: isEdit ? editItem.id : generateUUID(),
      external_id: isEdit ? editItem.external_id : undefined,
      name: boardTopperForm.name,
      grade: boardTopperForm.grade,
      title: boardTopperForm.title,
      score: boardTopperForm.score,
      stream: boardTopperForm.stream,
      year: boardTopperForm.year,
      reason: boardTopperForm.reason,
      image: boardTopperForm.image,
      type: "board_topper",
      category: "board_topper",
      sort_order: desiredPos
    };

    const nextOrdered = insertAndReindexCategory(currentMerged.boardToppers, itemData, desiredPos);

    if (isEdit) {
      const editIdStr = String(editItem.id);
      const inAdded = curr.added.some(a => String(a.id) === editIdStr);
      if (inAdded) {
        const nextAdded = curr.added.map(a => String(a.id) === editIdStr ? { ...a, ...itemData } : a);
        syncLocalOrderForCategory(nextOrdered, nextAdded, curr.modified);
      } else {
        const nextModified = { ...curr.modified, [editItem.id]: itemData };
        syncLocalOrderForCategory(nextOrdered, curr.added, nextModified);
      }
    } else {
      syncLocalOrderForCategory(nextOrdered, [...curr.added, itemData], curr.modified);
    }

    toast.success(isEdit ? "Board topper details updated!" : `Board topper placed at position #${desiredPos}!`);
    setBoardTopperForm({ name: "", grade: "Class XII", title: "School Topper", score: "598 / 600", stream: "Bio-Maths", reason: "", year: "2025-2026", image: "", sort_order: 1 });
    setEditItem(null);
    setActiveDialog(null);
    setBestStudents(getMergedAchievements(apiAchievements).all);

    try {
      if (token) {
        const res = await fetch(url, {
          method,
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(buildAchievementApiPayload(itemData))
        });
        if (res.ok) {
          const saved = await res.json();
          await syncSavedAchievementToState(saved, itemData.id, nextOrdered);
        } else {
          toast.error("Saved locally, but backend rejected the board topper update.");
        }
      }
    } catch (err) {
      console.warn("Backend board topper sync failed:", err);
    }
  };

  const handleLeaderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!editItem;
    const canUsePut = isEdit && isValidUUID(editItem?.id);
    const url = canUsePut ? `${API_BASE}/student-leaders/${editItem.id}/` : `${API_BASE}/student-leaders/`;
    const method = canUsePut ? "PUT" : "POST";

    const curr = getLocalLeaderOverrides();
    const resolvedRole = isEdit ? (editItem.role || leaderForm.role) : leaderForm.role;
    const wing = leaderForm.wing || inferWing(leaderForm.grade, resolvedRole);
    const clientTempId = isEdit ? editItem.id : generateUUID();
    const leaderPayload: StudentLeaderItem = {
      id: clientTempId,
      role: resolvedRole,
      name: leaderForm.name,
      grade: normalizeClassForWing(leaderForm.grade, wing),
      wing: wing,
      house: leaderForm.house || undefined,
      duties: leaderForm.duties || "Student council representative and pupil committee leader.",
      category: (resolvedRole.includes("Captain") ? "House Captain" : resolvedRole.includes("Prefect") ? "Prefect" : "Council") as any
    };

    if (isEdit) {
      const editIdStr = String(editItem.id);
      const inAdded = curr.added.some(a => String(a.id) === editIdStr);
      if (inAdded) {
        const nextAdded = curr.added.map(a => String(a.id) === editIdStr ? { ...a, ...leaderPayload } : a);
        saveLocalLeaderOverride({ added: nextAdded });
      } else {
        const nextModified = { ...curr.modified, [editItem.id]: leaderPayload };
        saveLocalLeaderOverride({ modified: nextModified });
      }
    } else {
      saveLocalLeaderOverride({ added: [...curr.added, leaderPayload] });
    }

    setLeaders(getMergedStudentLeaders(apiLeaders));

    let nextApiLeaders = apiLeaders;
    try {
      if (token) {
        const res = await fetch(url, {
          method,
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(leaderPayload)
        });
        if (res.ok) {
          const saved = await res.json().catch(() => null);
          if (saved && saved.id) {
            const latestOverrides = getLocalLeaderOverrides();
            const replacedAdded = latestOverrides.added.map(a =>
              String(a.id) === String(clientTempId) ? { ...a, id: saved.id } : a
            );
            const nextModified = { ...latestOverrides.modified };
            if (isEdit && editItem?.id && nextModified[editItem.id]) {
              nextModified[editItem.id] = { ...nextModified[editItem.id], id: saved.id };
            }
            saveLocalLeaderOverride({ added: replacedAdded, modified: nextModified });
            nextApiLeaders = canUsePut
              ? apiLeaders.map(l => String(l.id) === String(editItem.id) ? saved : l)
              : [saved, ...apiLeaders];
            setApiLeaders(nextApiLeaders);
            setLeaders(getMergedStudentLeaders(nextApiLeaders));
          }
        }
      }
    } catch (err) {
      console.warn("Backend leader sync failed:", err);
    }

    toast.success(isEdit ? "Student leader updated!" : "Student leader nominated!");
    setLeaderForm({ role: "House Captain", name: "", grade: "Std V", wing: "Primary", house: "", duties: "" });
    setEditItem(null);
    setActiveDialog(null);
  };

  const startEditUniform = (item: any) => {
    setEditItem(item);
    setUniformForm({
      section: item.section || "",
      boys_uniform: item.boys_uniform || "",
      girls_uniform: item.girls_uniform || ""
    });
    setActiveDialog("uniform");
  };

  const startEditHouse = (item: any) => {
    setEditItem(item);
    const resolvedWing = item.wing || (["galilee", "zion", "judah", "bethel"].some(w => (item.name || "").toLowerCase().includes(w)) ? "Primary" : "Senior");
    setHouseForm({
      name: item.name || "",
      motto: item.motto || "",
      values: item.values || "",
      description: item.description || "",
      points: typeof item.points === "number" ? item.points : 400,
      wing: resolvedWing,
      color_code: item.color_code || "bg-red-600",
      captain: item.captain || "",
      captainClass: normalizeClassForWing(item.captainClass || item.captain_class, resolvedWing),
      viceCaptain: item.viceCaptain || "",
      viceCaptainClass: normalizeClassForWing(item.viceCaptainClass || item.vice_captain_class, resolvedWing)
    });
    setActiveDialog("house");
  };

  const getItemPositionInCategory = (item: any, cat: AchievementType): number => {
    const list = bestStudents.filter((s) => getCategoryOfAchievement(s) === cat);
    const idx = list.findIndex(
      (s) =>
        String(s.id) === String(item?.id) ||
        (item?.external_id && String(s.external_id || "") === String(item.external_id))
    );
    return idx >= 0 ? idx + 1 : 1;
  };

  const startEditBoardTopper = (item: any) => {
    setEditItem(item);
    setBoardTopperForm({
      name: item.name || "",
      grade: item.grade || item.stream || "Class XII",
      title: item.title || item.rank || "School Topper",
      score: item.score || "",
      stream: item.stream || "",
      reason: item.reason || item.description || "",
      year: item.year || "2025-2026",
      image: item.image || "",
      sort_order: getItemPositionInCategory(item, "board_topper")
    });
    setActiveDialog("board_topper");
  };

  const startEditLeader = (item: any) => {
    setEditItem(item);
    const resolvedWing = item.wing || inferWing(item.grade, item.role);
    setLeaderForm({
      role: item.role || "House Captain",
      name: item.name || "",
      grade: normalizeClassForWing(item.grade, resolvedWing),
      wing: resolvedWing,
      house: item.house || "",
      duties: item.duties || ""
    });
    setActiveDialog("leader");
  };

  // Synchronize dynamic pages with pageEditorForm
  useEffect(() => {
    const dynamicSlugs = ["about-school", "founder-message", "correspondent-message", "principal-message"];
    if (dynamicSlugs.includes(editorPage) && cmsPages.length > 0) {
      const page = cmsPages.find(p => p.slug === editorPage);
      if (page) {
        setActivePageData(page);
        setPageEditorForm({
          title: page.title || "",
          hero_title: page.hero_title || "",
          hero_subtitle: page.hero_subtitle || "",
          seo_title: page.seo_title || "",
          seo_description: page.seo_description || "",
          content_blocks: page.content_blocks ? { ...page.content_blocks } : {}
        });
      }
    } else {
      setActivePageData(null);
    }
  }, [editorPage, cmsPages]);

  const handlePageUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePageData || !token) return;

    const payload = {
      title: pageEditorForm.title,
      hero_title: pageEditorForm.hero_title,
      hero_subtitle: pageEditorForm.hero_subtitle,
      seo_title: pageEditorForm.seo_title,
      seo_description: pageEditorForm.seo_description,
      content_blocks: pageEditorForm.content_blocks
    };

    const loadToast = toast.loading("Saving live page content changes...");
    try {
      const res = await fetch(`${API_BASE}/pages/${activePageData.id}/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        toast.dismiss(loadToast);
        toast.success("Page content updated and published successfully!");
        // Refresh page data
        const headers = { "Authorization": `Bearer ${token}` };
        const pagesRes = await fetch(`${API_BASE}/pages/`, { headers });
        if (pagesRes.ok) {
          const d = await pagesRes.json();
          setCmsPages(d);
        }
      } else {
        toast.dismiss(loadToast);
        toast.error("Failed to update page content.");
      }
    } catch (err) {
      toast.dismiss(loadToast);
      console.error(err);
      toast.error("Network error saving changes.");
    }
  };

  // Open Edit Modals and Populate Form
  const startEditAnnounce = (item: any) => {
    setEditItem(item);
    setAnnouncementForm({
      title: item.title,
      message: item.message,
      priority: item.priority,
      status: item.status
    });
    setActiveDialog("announce");
  };

  const startEditLatestNews = (item: any) => {
    setEditItem(item);
    setLatestNewsForm({
      title: item.title || "",
      summary: item.summary || "",
      category: item.category || "School News",
      news_date: item.news_date || new Date().toISOString().slice(0, 10),
      image: item.image || "",
      status: item.status || "Published"
    });
    setActiveDialog("latest-news");
  };

  const startEditEvent = (item: any) => {
    setEditItem(item);
    setEventForm({
      title: item.title,
      description: item.description,
      cover_image: item.cover_image || "",
      event_date: item.event_date,
      event_time: item.event_time || "08:45 AM - 03:30 PM",
      venue: item.venue || "School Campus",
      category: item.category,
      status: item.status
    });
    setActiveDialog("event");
  };

  const startEditTeacher = (item: any) => {
    setEditItem(item);
    setTeacherForm({
      name: item.name,
      designation: item.designation,
      subject: normalizeDepartmentValue(item.subject),
      qualification: item.qualification || "",
      experience: item.experience || "",
      description: item.description || "",
      image: item.image || ""
    });
    setActiveDialog("teacher");
  };

  const startEditStudent = (item: any) => {
    setEditItem(item);

    const category = getCategoryOfAchievement(item);
    const uiCategory: "best_student" | "sports" = category === "sports" ? "sports" : "best_student";
    setAchievementCategory(uiCategory);

    const currentPos = getItemPositionInCategory(item, uiCategory);
    const rawTitle = item?.title || "";
    const dashIdx = rawTitle.indexOf(" - ");
    const leftTitle = dashIdx !== -1 ? rawTitle.slice(0, dashIdx).trim() : rawTitle;
    const rightTitle = dashIdx !== -1 ? rawTitle.slice(dashIdx + 3).trim() : "";

    if (uiCategory === "sports") {
      setStudentForm({
        title: leftTitle || rawTitle,
        name: item?.name || rightTitle || "",
        award: item?.award || "",
        grade: item?.grade || "Sports & Athletics",
        reason: item?.reason || item?.description || "",
        image: item?.image || "",
        sort_order: currentPos
      });
    } else {
      const nameParts = rightTitle.split(" (");
      const name = item?.name || nameParts[0] || rawTitle;
      const grade = item?.grade || (nameParts[1] ? nameParts[1].replace(")", "") : "");

      setStudentForm({
        title: leftTitle || "Best Student of the Month",
        name: name,
        award: "",
        grade: grade,
        reason: item?.reason || item?.description || "",
        image: item?.image || "",
        sort_order: currentPos
      });
    }
    setActiveDialog("student");
  };

  const handleEditAchievement = (item: AchievementItem) => {
    if (getCategoryOfAchievement(item) === "board_topper") {
      startEditBoardTopper(item);
    } else {
      startEditStudent(item);
    }
  };

  const handleDeleteAchievement = (item: AchievementItem) => {
    handleDelete("student-achievements", item.id, item.name || item.title);
  };

  const startAddBestStudent = () => {
    setEditItem(null);
    setStudentForm({ title: "Best Student of the Month", name: "", award: "", grade: "Std V - A", reason: "", image: "", sort_order: 1 });
    setAchievementCategory("best_student");
    setActiveDialog("student");
  };

  const startAddBoardTopper = () => {
    setEditItem(null);
    setBoardTopperForm({
      name: "",
      grade: "Class XII - A",
      title: "School Topper",
      score: "598 / 600",
      stream: "Science (Bio-Maths)",
      reason: "Centum in Mathematics, Physics and Chemistry.",
      year: "2025-2026",
      image: "",
      sort_order: 1
    });
    setActiveDialog("board_topper");
  };

  const startAddSportsAchievement = () => {
    setEditItem(null);
    setStudentForm({ title: "", name: "", award: "", grade: "Sports & Athletics", reason: "", image: "", sort_order: 1 });
    setAchievementCategory("sports");
    setActiveDialog("student");
  };

  const startAddUniform = () => {
    setEditItem(null);
    setUniformForm({ section: "", boys_uniform: "", girls_uniform: "" });
    setActiveDialog("uniform");
  };

  const startAddHouse = () => {
    setEditItem(null);
    setHouseForm({ 
      name: "", 
      motto: "", 
      values: "", 
      description: "", 
      points: 400, 
      wing: "Primary", 
      color_code: "bg-red-600", 
      captain: "", 
      captainClass: "Std V", 
      viceCaptain: "", 
      viceCaptainClass: "Std V" 
    });
    setActiveDialog("house");
  };

  const startAddLeader = (defaultWing?: any, defaultHouse?: string) => {
    const resolvedWing: "Primary" | "Secondary" = defaultWing === "Secondary" ? "Secondary" : "Primary";
    setEditItem(null);
    setLeaderForm({
      role: "House Captain",
      name: "",
      grade: resolvedWing === "Primary" ? "Std V" : "XII - A",
      wing: resolvedWing,
      house: typeof defaultHouse === "string" ? defaultHouse : "",
      duties: ""
    });
    setActiveDialog("leader");
  };

  const startEditGallery = (item: any) => {
    setEditItem(item);
    setGalleryForm({
      title: item.title || "",
      description: item.description ?? item.desc ?? "",
      category: normalizeFolderPath(item.category || item.folderName || selectedGalleryFolder || "Christmas Celebration"),
      image: item.image || item.src || ""
    });
    setActiveDialog("gallery");
  };

  // Unauthenticated Login Interface
  if (!token) {
    return (
      <div className="flex min-h-[92vh] items-center justify-center bg-[#05140b] py-12 px-6 relative overflow-hidden">
        {/* Cinematic Backdrop Glow (GPU-free radial gradients) */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-[radial-gradient(circle_at_center,rgba(27,77,50,0.45)_0%,transparent_70%)] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.16)_0%,transparent_70%)] pointer-events-none" />
        
        {/* Subtle grid mesh background */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(212,175,55,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,55,0.03)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

        <div className="w-full max-w-md bg-[#0a2b18]/85 border border-[#d4af37]/30 rounded-[2rem] shadow-[0_25px_60px_-15px_rgba(5,20,11,0.7)] relative overflow-hidden animate-scale-up p-8 space-y-6">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#b58c2a] via-[#d4af37] to-[#b58c2a]" />
          
          <div className="text-center space-y-2 pb-1">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-[#0a2b18] border border-[#d4af37]/30 flex items-center justify-center text-[#d4af37] mb-2 shadow-[0_8px_20px_rgba(212,175,55,0.15)]">
              {gatekeeperMode === "login" ? <Lock className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}
            </div>
            <h2 className="font-serif text-3xl font-bold text-white tracking-tight">Admin Gatekeeper</h2>
            <p className="text-[10px] uppercase tracking-widest text-[#d4af37] font-bold">
              Brotherhood Group of Schools
            </p>
          </div>

          {/* Gatekeeper Mode Toggle (Bootstrap registration only permitted before first Super Admin exists) */}
          {bootstrapRequired ? (
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/40 border border-white/10">
            <button
              type="button"
              onClick={() => {
                setGatekeeperMode("login");
                setGatekeeperError(null);
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                gatekeeperMode === "login"
                  ? "bg-gradient-to-r from-[#b58c2a] via-[#d4af37] to-[#b58c2a] text-[#05140b] shadow-sm"
                  : "text-white/65 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setGatekeeperMode("register");
                setGatekeeperError(null);
                if (email && !gatekeeperRegisterForm.email) {
                  setGatekeeperRegisterForm(prev => ({ ...prev, email }));
                }
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                gatekeeperMode === "register"
                  ? "bg-gradient-to-r from-[#b58c2a] via-[#d4af37] to-[#b58c2a] text-[#05140b] shadow-sm"
                  : "text-white/65 hover:text-white"
              }`}
            >
              Add First Admin
            </button>
          </div>
          ) : (
            <div className="rounded-xl border border-[#d4af37]/25 bg-black/30 px-3.5 py-2 text-[11px] text-white/75 text-center">
              Sign in with your Super Admin credentials. New staff accounts are added inside the <strong className="text-[#d4af37]">Admin Access</strong> tab.
            </div>
          )}

          {gatekeeperError && (
            <div
              role="alert"
              className="rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-xs sm:text-sm font-medium text-red-100 text-left"
            >
              {gatekeeperError}
            </div>
          )}

          {(!bootstrapRequired || gatekeeperMode === "login") ? (
            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-1.5 text-left">
                <Label htmlFor="admin-email" className="text-[10px] font-bold uppercase tracking-widest text-white/60">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#d4af37]" />
                  <Input 
                    id="admin-email"
                    type="email" 
                    placeholder="admin@brotherhoodschool.edu.in" 
                    className="pl-11 pr-4 py-6 rounded-xl bg-black/40 border-white/10 text-white focus:border-[#d4af37]/60 focus:ring-1 focus:ring-[#d4af37]/30 placeholder:text-white/30"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5 text-left">
                <Label htmlFor="password" className="text-[10px] font-bold uppercase tracking-widest text-white/60">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#d4af37]" />
                  <Input 
                    id="password"
                    type="password" 
                    placeholder="••••••••" 
                    className="pl-11 pr-4 py-6 rounded-xl bg-black/40 border-white/10 text-white focus:border-[#d4af37]/60 focus:ring-1 focus:ring-[#d4af37]/30 placeholder:text-white/30"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>
              
              <div className="pt-2 flex flex-col gap-3">
                <Button 
                  type="submit" 
                  className="w-full bg-gradient-to-r from-[#b58c2a] via-[#d4af37] to-[#b58c2a] hover:from-[#d4af37] hover:to-[#b58c2a] text-[#0a2b18] font-bold rounded-full py-6 active:scale-[0.98] transition-all shadow-[0_4px_20px_rgba(212,175,55,0.25)] border-0 cursor-pointer"
                  disabled={loading}
                >
                  {loading ? "Authenticating Master Key..." : "Secure Log In"}
                </Button>
                <div className="text-[9px] uppercase tracking-widest text-white/40 text-center">
                  Restricted System • Authorized Staff Only
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleGatekeeperRegister} className="space-y-4 text-left">
              <div className="space-y-1.5">
                <Label htmlFor="gk-new-name" className="text-[10px] font-bold uppercase tracking-widest text-white/65">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#d4af37]" />
                  <Input
                    id="gk-new-name"
                    type="text"
                    placeholder="e.g. Sanjay Ramesh"
                    className="pl-10 pr-4 py-5 rounded-xl bg-black/40 border-white/10 text-white focus:border-[#d4af37]/60 placeholder:text-white/30"
                    value={gatekeeperRegisterForm.name}
                    onChange={(e) => setGatekeeperRegisterForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gk-new-email" className="text-[10px] font-bold uppercase tracking-widest text-white/65">New Admin Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#d4af37]" />
                  <Input
                    id="gk-new-email"
                    type="email"
                    placeholder="name@example.com"
                    className="pl-10 pr-4 py-5 rounded-xl bg-black/40 border-white/10 text-white focus:border-[#d4af37]/60 placeholder:text-white/30"
                    value={gatekeeperRegisterForm.email}
                    onChange={(e) => setGatekeeperRegisterForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gk-new-password" className="text-[10px] font-bold uppercase tracking-widest text-white/65">New Password (10+ chars, Aa1!)</Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#d4af37]" />
                  <Input
                    id="gk-new-password"
                    type="password"
                    placeholder="Create a strong password"
                    className="pl-10 pr-4 py-5 rounded-xl bg-black/40 border-white/10 text-white focus:border-[#d4af37]/60 placeholder:text-white/30"
                    value={gatekeeperRegisterForm.password}
                    onChange={(e) => setGatekeeperRegisterForm(prev => ({ ...prev, password: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-[#b58c2a] via-[#d4af37] to-[#b58c2a] hover:from-[#d4af37] hover:to-[#b58c2a] text-[#0a2b18] font-bold rounded-full py-6 active:scale-[0.98] transition-all shadow-[0_4px_20px_rgba(212,175,55,0.25)] border-0 cursor-pointer"
                disabled={loading}
              >
                {loading ? "Saving Admin to Database..." : "Add New Admin Access"}
              </Button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Authenticated Administration Console
  return (
    <div className="min-h-screen bg-[#f4f7f5] pb-20 text-[#2d3748] selection:bg-[#0a2b18] selection:text-white">
      {/* Top Banner Control Panel Header */}
      <div className="bg-gradient-to-br from-[#05140b] via-[#0a2b18] to-[#05140b] text-white py-10 sm:py-14 px-4 sm:px-8 shadow-2xl border-b border-[#d4af37]/25 relative overflow-hidden">
        {/* Glowing overlay effects */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#d4af37]/15 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-[#0a2b18] rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(212,175,55,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,55,0.02)_1px,transparent_1px)] bg-[size:30px_30px] pointer-events-none" />

        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#d4af37]/45 bg-[#d4af37]/10 text-[10px] font-bold text-[#d4af37] tracking-widest uppercase mb-3 shadow-[0_2px_8px_rgba(212,175,55,0.1)]">
              <Sparkles className="h-3.5 w-3.5 text-[#d4af37]" /> Unified Control Console
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
              School Content Admin
            </h1>
            <p className="text-sm text-white/70 font-medium mt-1.5">
              Active Session: <strong className="text-[#d4af37]">{userProfile?.name || userProfile?.email || "Admin"}</strong>{" "}
              {userProfile?.email ? <span className="text-white/60">({userProfile.email})</span> : null} · {userProfile?.role || "Staff Editor"}
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={openSecurityDialog}
              variant="outline"
              className="rounded-full border-[#d4af37]/35 bg-[#d4af37]/10 hover:bg-[#d4af37] hover:text-[#05140b] transition duration-300 text-white gap-2 font-bold px-5"
            >
              <ShieldCheck className="h-4 w-4 text-[#d4af37]" /> Security &amp; Users
            </Button>
            <Button 
              onClick={handleLogout}
              variant="outline" 
              className="rounded-full border-[#d4af37]/35 bg-[#d4af37]/5 hover:bg-red-600 hover:text-white transition duration-300 text-white gap-2 font-bold px-6 shadow-[0_4px_12px_rgba(212,175,55,0.05)] hover:border-red-600"
            >
              <LogOut className="h-4 w-4 text-[#d4af37]" /> Sign Out
            </Button>
          </div>
        </div>
      </div>

      {/* Main Tabbed Editor Panel Container */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 mt-6 sm:mt-10">
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="bg-card border border-border p-1 rounded-2xl flex flex-wrap h-auto gap-1">
            <TabsTrigger value="dashboard" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><LayoutDashboard className="h-4.5 w-4.5" /> Dashboard Overview</TabsTrigger>
            <TabsTrigger value="announcements" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><Bell className="h-4.5 w-4.5" /> Home Page Announcements</TabsTrigger>
            <TabsTrigger value="latest-news" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><FileText className="h-4.5 w-4.5 text-gold" /> Latest News (Home)</TabsTrigger>
            <TabsTrigger value="events" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><Calendar className="h-4.5 w-4.5" /> Calendar &amp; Events Page</TabsTrigger>
            <TabsTrigger value="teachers" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><Users className="h-4.5 w-4.5" /> Teachers Page</TabsTrigger>
            <TabsTrigger value="best-students" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><Award className="h-4.5 w-4.5" /> Best Students Page</TabsTrigger>
            <TabsTrigger value="board-toppers" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><GraduationCap className="h-4.5 w-4.5 text-gold" /> Board Exam Toppers</TabsTrigger>
            <TabsTrigger value="achievements" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><Trophy className="h-4.5 w-4.5 text-emerald-600" /> Sports &amp; Trophies</TabsTrigger>
            <TabsTrigger value="uniforms" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><Shirt className="h-4.5 w-4.5" /> School Uniform Page</TabsTrigger>
            <TabsTrigger value="houses" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><Flag className="h-4.5 w-4.5" /> School Houses Page</TabsTrigger>
            <TabsTrigger value="leaders" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><UserCheck className="h-4.5 w-4.5" /> Student Leaders Page</TabsTrigger>
            <TabsTrigger value="gallery" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><ImageIcon className="h-4.5 w-4.5" /> Photo Gallery Page</TabsTrigger>
            <TabsTrigger value="pamphlet" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><Sparkles className="h-4.5 w-4.5 text-gold" /> Admission Pamphlet</TabsTrigger>
            <TabsTrigger value="submissions" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><MessageSquare className="h-4.5 w-4.5" /> Contact &amp; Admissions Inbox</TabsTrigger>
            <TabsTrigger value="live-editor" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><Sparkles className="h-4.5 w-4.5 text-gold" /> Website Pages Editor</TabsTrigger>
            <TabsTrigger value="site-analytics" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><BarChart3 className="h-4.5 w-4.5 text-gold" /> Site Analytics</TabsTrigger>
            <TabsTrigger value="admin-access" className="rounded-xl px-4 py-2.5 text-xs font-bold gap-1.5"><ShieldCheck className="h-4.5 w-4.5 text-emerald-600" /> Admin Access</TabsTrigger>
          </TabsList>

          {/* TAB 1: OVERVIEW STATISTICS */}
          <TabsContent value="dashboard" className="space-y-6 animate-fade-in">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="bg-card border border-border rounded-2xl shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Total Announcements</CardTitle>
                  <Bell className="h-5 w-5 text-gold" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold font-display text-primary">{announcements.length}</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Active updates shown in marquee/popups</p>
                </CardContent>
              </Card>
              <Card className="bg-card border border-border rounded-2xl shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Scheduled Events</CardTitle>
                  <Calendar className="h-5 w-5 text-gold" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold font-display text-primary">{events.length}</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Upcoming milestones & latest highlights</p>
                </CardContent>
              </Card>
              <Card className="bg-card border border-border rounded-2xl shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Faculty Members</CardTitle>
                  <Users className="h-5 w-5 text-gold" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold font-display text-primary">{teachers.length}</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Teachers in the school directory</p>
                </CardContent>
              </Card>
              <Card className="bg-card border border-border rounded-2xl shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Feedback Inbox</CardTitle>
                  <MessageSquare className="h-5 w-5 text-gold" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold font-display text-primary">{contacts.length + admissions.length}</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Contact messages & admission queries</p>
                </CardContent>
              </Card>
            </div>

            {siteAnalytics && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="bg-card border border-gold/30 rounded-2xl shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Total Page Visits</CardTitle>
                    <Eye className="h-5 w-5 text-gold" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold font-display text-primary">{siteAnalytics.total_visits}</div>
                    <p className="text-[10px] text-muted-foreground mt-1">All recorded public page views</p>
                  </CardContent>
                </Card>
                <Card className="bg-card border border-gold/30 rounded-2xl shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Unique Visitors</CardTitle>
                    <Users className="h-5 w-5 text-emerald-600" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold font-display text-primary">{siteAnalytics.unique_visitors}</div>
                    <p className="text-[10px] text-muted-foreground mt-1">Distinct browsers visiting the site</p>
                  </CardContent>
                </Card>
                <Card className="bg-card border border-gold/30 rounded-2xl shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Today&apos;s Visits</CardTitle>
                    <BarChart3 className="h-5 w-5 text-gold" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold font-display text-primary">{siteAnalytics.today_visits}</div>
                    <p className="text-[10px] text-muted-foreground mt-1">Last 7 days: {siteAnalytics.last_7_days_visits} visits</p>
                  </CardContent>
                </Card>
                <Card className="bg-card border border-gold/30 rounded-2xl shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Most Visited Page</CardTitle>
                    <Sparkles className="h-5 w-5 text-gold" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-bold font-display text-primary truncate">
                      {siteAnalytics.top_pages[0]?.path || "/"}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {siteAnalytics.top_pages[0]
                        ? `${siteAnalytics.top_pages[0].visits} visits (${siteAnalytics.top_pages[0].share_percent}%)`
                        : "Waiting for visitor traffic"}
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}
            
            <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm">
              <CardHeader>
                <CardTitle className="font-display text-xl text-primary font-bold">Quick Administrative Tools</CardTitle>
                <CardDescription>Select actions below to post updates directly to specific website pages.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-4 pt-2">
                <Button onClick={() => { setEditItem(null); setAnnouncementForm({ title: "", message: "", priority: "Medium", status: "Active" }); setActiveDialog("announce"); }} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5">
                  <Plus className="h-4.5 w-4.5" /> Post Home Announcement
                </Button>
                <Button onClick={() => { setEditItem(null); setLatestNewsForm({ title: "", summary: "", category: "School News", news_date: new Date().toISOString().slice(0, 10), image: "", status: "Published" }); setActiveDialog("latest-news"); }} className="rounded-full bg-gradient-gold text-navy-deep font-bold hover:opacity-95 gap-1.5">
                  <Plus className="h-4.5 w-4.5" /> Add Latest News (Home)
                </Button>
                <Button onClick={() => { setEditItem(null); setEventForm({ title: "", description: "", cover_image: "", event_date: "", category: "Academic", status: "Published" }); setActiveDialog("event"); }} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5">
                  <Plus className="h-4.5 w-4.5" /> Add Calendar Event (/events)
                </Button>
                <Button onClick={() => { setEditItem(null); setTeacherForm({ name: "", designation: "", subject: "Mathematics", qualification: "", experience: "", description: "", image: "" }); setActiveDialog("teacher"); }} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5">
                  <Plus className="h-4.5 w-4.5" /> Add Teacher Profile (/teachers)
                </Button>
                <Button onClick={startAddBestStudent} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5">
                  <Plus className="h-4.5 w-4.5" /> Nominate Best Student (/students/best-student)
                </Button>
                <Button onClick={startAddBoardTopper} className="rounded-full bg-gradient-gold text-navy-deep font-bold hover:opacity-95 gap-1.5">
                  <Plus className="h-4.5 w-4.5" /> Add Board Topper (/students/achievements)
                </Button>
                <Button onClick={() => { setEditItem(null); setGalleryForm({ title: "", description: "", category: "Events", image: "" }); setActiveDialog("gallery"); }} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5">
                  <Plus className="h-4.5 w-4.5" /> Upload Gallery Photo (/gallery)
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: ANNOUNCEMENTS MANAGER */}
          <TabsContent value="announcements" className="animate-fade-in">
            <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm">
              <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6">
                <div>
                  <CardTitle className="font-display text-xl text-primary font-bold">Home Page Announcements &amp; Notices</CardTitle>
                  <CardDescription>Manage breaking news, marquee alerts, and pop-up notices shown on the Home Page and Notice Board.</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => { setEditItem(null); setAnnouncementForm({ title: "", message: "", priority: "Medium", status: "Active" }); setActiveDialog("announce"); }} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5">
                    <Plus className="h-4.5 w-4.5" /> Add Home Announcement
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Message</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {announcements.map((ann) => (
                      <TableRow key={ann.id}>
                        <TableCell className="font-semibold">{ann.title}</TableCell>
                        <TableCell className="max-w-xs truncate">{ann.message}</TableCell>
                        <TableCell>
                          <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            ann.priority === "High" ? "bg-red-100 text-red-700" :
                            ann.priority === "Medium" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"
                          }`}>{ann.priority}</span>
                        </TableCell>
                        <TableCell>
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            ann.status === "Active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"
                          }`}>{ann.status}</span>
                        </TableCell>
                        <TableCell className="text-right space-x-1.5">
                          <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-gold/10 hover:text-gold" onClick={() => startEditAnnounce(ann)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-red-50 hover:text-red-600" onClick={() => handleDelete("announcements", ann.id, ann.title)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {announcements.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-10">No bulletins posted. Add some above!</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2B: LATEST NEWS MANAGER */}
          <TabsContent value="latest-news" className="animate-fade-in">
            {(() => {
              const allFrontendNews = getCombinedLatestNews({
                apiLatestNews: latestNewsItems,
                apiEvents,
                mergedEvents: events,
                includeDrafts: true,
              });
              const liveCount = allFrontendNews.filter((item) => item.isLiveOnHome).length;
              return (
                <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm">
                  <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6">
                    <div>
                      <CardTitle className="font-display text-xl text-primary font-bold">School Highlights — Latest News (/)</CardTitle>
                      <CardDescription>
                        Home Page displays the newest 5 published items sorted by date ({liveCount} currently live on Home; {allFrontendNews.length} total available). Adding a newer highlight keeps existing news and rotates only the oldest item off the top 5.
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => {
                          setEditItem(null);
                          setLatestNewsForm({
                            title: "",
                            summary: "",
                            category: "School News",
                            news_date: new Date().toISOString().slice(0, 10),
                            image: "",
                            status: "Published"
                          });
                          setActiveDialog("latest-news");
                        }}
                        className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5"
                      >
                        <Plus className="h-4.5 w-4.5" /> Add Latest News
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Display</TableHead>
                          <TableHead>Headline</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Category &amp; Source</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allFrontendNews.map((item) => (
                          <TableRow key={`${item.source}-${item.id}`} className={item.isLiveOnHome ? "bg-emerald-50/35" : ""}>
                            <TableCell className="whitespace-nowrap">
                              {item.isLiveOnHome ? (
                                <span className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  Live on Home (Top 5)
                                </span>
                              ) : (
                                <span className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold bg-muted text-muted-foreground">
                                  Archive
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="font-semibold">
                              <div>{item.title}</div>
                              {item.summary && <div className="text-xs text-muted-foreground max-w-md truncate">{item.summary}</div>}
                            </TableCell>
                            <TableCell className="text-sm whitespace-nowrap">{item.news_date}</TableCell>
                            <TableCell>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-block rounded-full px-2 py-0.5 text-xs font-semibold bg-primary/10 text-primary">
                                  {item.category}
                                </span>
                                <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  item.source === "news"
                                    ? "bg-gold/15 text-primary border border-gold/30"
                                    : "bg-slate-100 text-slate-600"
                                }`}>
                                  {item.source === "news" ? "Admin News" : "Completed Event"}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                item.status === "Published" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"
                              }`}>{item.status}</span>
                            </TableCell>
                            <TableCell className="text-right space-x-1.5 whitespace-nowrap">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 hover:bg-gold/10 hover:text-gold"
                                title={item.source === "news" ? "Edit Latest News" : "Edit Completed Event"}
                                onClick={() =>
                                  item.source === "news"
                                    ? startEditLatestNews(item.raw)
                                    : startEditEvent(item.raw)
                                }
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 hover:bg-red-50 hover:text-red-600"
                                title={item.source === "news" ? "Delete Latest News" : "Remove Event"}
                                onClick={() =>
                                  handleDelete(
                                    item.source === "news" ? "latest-news" : "events",
                                    item.id,
                                    item.title
                                  )
                                }
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                        {allFrontendNews.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center text-muted-foreground py-10">
                              No Latest News or completed school events available yet.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              );
            })()}
          </TabsContent>

          {/* TAB 3: EVENTS MANAGER */}
          <TabsContent value="events" className="animate-fade-in">
            <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm">
              <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6">
                <div>
                  <CardTitle className="font-display text-xl text-primary font-bold">Calendar &amp; Events Page (/events)</CardTitle>
                  <CardDescription>Manage academic calendar dates, holidays, examinations, and celebrations shown on the Calendar &amp; Events page.</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => { setEditItem(null); setEventForm({ title: "", description: "", cover_image: "", event_date: "", event_time: "08:45 AM - 03:30 PM", venue: "School Campus", category: "Celebration", status: "Published" }); setActiveDialog("event"); }} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5">
                    <Plus className="h-4.5 w-4.5" /> Add Calendar Event
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Search & Filter Toolbar */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-muted/30 p-3 rounded-2xl border border-border/50">
                  <div className="flex flex-1 gap-2 items-center">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search event title, venue, or date..."
                        value={eventSearch}
                        onChange={(e) => setEventSearch(e.target.value)}
                        className="pl-9 h-9 rounded-xl bg-background"
                      />
                    </div>
                    <Select value={eventCategoryFilter} onValueChange={setEventCategoryFilter}>
                      <SelectTrigger className="w-[180px] h-9 rounded-xl bg-background">
                        <SelectValue placeholder="Category" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60 overflow-y-auto">
                        <SelectItem value="All">All Categories</SelectItem>
                        <SelectItem value="Celebration">Celebration</SelectItem>
                        <SelectItem value="Exam">Examination</SelectItem>
                        <SelectItem value="Holiday">Holiday</SelectItem>
                        <SelectItem value="Field Trip">Field Trip / Tour</SelectItem>
                        <SelectItem value="Activity">Activity / Club</SelectItem>
                        <SelectItem value="Competition">Competition</SelectItem>
                        <SelectItem value="Workshop">Workshop</SelectItem>
                        <SelectItem value="Meeting">Meeting / Open Day</SelectItem>
                        <SelectItem value="Reopening">Reopening</SelectItem>
                        <SelectItem value="Academic">Academic</SelectItem>
                        <SelectItem value="Sports">Sports</SelectItem>
                        <SelectItem value="Cultural">Cultural</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="text-xs font-semibold text-muted-foreground px-2">
                    {(() => {
                      const count = events
                        .filter((ev) => {
                          const matchesCat = eventCategoryFilter === "All" || (ev.category && ev.category.toLowerCase() === eventCategoryFilter.toLowerCase());
                          const query = eventSearch.toLowerCase().trim();
                          const matchesSearch = !query || 
                            (ev.title && ev.title.toLowerCase().includes(query)) ||
                            (ev.description && ev.description.toLowerCase().includes(query)) ||
                            (ev.venue && ev.venue.toLowerCase().includes(query)) ||
                            (ev.event_date && ev.event_date.includes(query));
                          return matchesCat && matchesSearch;
                        }).length;
                      return `Showing ${count} of ${events.length} events (Chronological Order)`;
                    })()}
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Cover</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Date &amp; Time</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Timeline Segment</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {events
                      .slice()
                      .sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime())
                      .filter((ev) => {
                        const matchesCat = eventCategoryFilter === "All" || (ev.category && ev.category.toLowerCase() === eventCategoryFilter.toLowerCase());
                        const query = eventSearch.toLowerCase().trim();
                        const matchesSearch = !query || 
                          (ev.title && ev.title.toLowerCase().includes(query)) ||
                          (ev.description && ev.description.toLowerCase().includes(query)) ||
                          (ev.venue && ev.venue.toLowerCase().includes(query)) ||
                          (ev.event_date && ev.event_date.includes(query));
                        return matchesCat && matchesSearch;
                      })
                      .map((ev) => {
                        const isUpcoming = new Date(ev.event_date) >= new Date(new Date().setHours(0,0,0,0));
                        return (
                          <TableRow key={ev.id}>
                            <TableCell>
                              {ev.cover_image ? (
                                <div className="h-10 w-14 rounded-md bg-cover bg-center border border-border" style={{ backgroundImage: `url(${ev.cover_image})` }} />
                              ) : (
                                <div className="h-10 w-14 rounded-md border border-gold/20 bg-gold/10 flex items-center justify-center text-gold">
                                  <Calendar className="h-5 w-5" />
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="font-semibold">
                              <div>{ev.title}</div>
                              {ev.venue && <div className="text-xs text-muted-foreground">{ev.venue}</div>}
                            </TableCell>
                            <TableCell>
                              <div className="font-medium">{ev.event_date}</div>
                              {ev.event_time && <div className="text-xs text-muted-foreground">{ev.event_time}</div>}
                            </TableCell>
                            <TableCell>
                              <span className="inline-block rounded-full px-2 py-0.5 text-xs font-semibold bg-primary/10 text-primary">
                                {ev.category}
                              </span>
                            </TableCell>
                            <TableCell>
                              <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                isUpcoming ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                              }`}>{isUpcoming ? "Upcoming" : "Past Event"}</span>
                            </TableCell>
                            <TableCell className="text-right space-x-1.5">
                              <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-gold/10 hover:text-gold" onClick={() => startEditEvent(ev)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-red-50 hover:text-red-600" onClick={() => handleDelete("events", ev.id, ev.title)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    {events.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-10">No events registered yet.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4: TEACHERS MANAGER */}
          <TabsContent value="teachers" className="animate-fade-in">
            <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm">
              <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6">
                <div>
                  <CardTitle className="font-display text-xl text-primary font-bold">Teachers Directory Page (/teachers)</CardTitle>
                  <CardDescription>Add, edit, or remove teaching faculty members and department heads displayed on the Teachers page.</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => { setEditItem(null); setTeacherForm({ name: "", designation: "", subject: "Mathematics", qualification: "", experience: "", description: "", image: "" }); setActiveDialog("teacher"); }} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5">
                    <Plus className="h-4.5 w-4.5" /> Add Teacher Profile
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Department Filter & Search Bar */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-muted/30 p-3 rounded-2xl border border-border/50">
                  <div className="flex flex-1 gap-2 items-center">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search faculty name, role, or qualification..."
                        value={teacherSearch}
                        onChange={(e) => setTeacherSearch(e.target.value)}
                        className="pl-9 h-9 rounded-xl bg-background"
                      />
                    </div>
                    <Select value={teacherDeptFilter} onValueChange={setTeacherDeptFilter}>
                      <SelectTrigger className="w-[240px] h-9 rounded-xl bg-background">
                        <SelectValue placeholder="Department" />
                      </SelectTrigger>
                      <SelectContent className="max-h-72 overflow-y-auto">
                        <SelectItem value="All">All Departments</SelectItem>
                        {TEACHER_DEPARTMENTS.map((dept) => (
                          <SelectItem key={dept.value} value={dept.value}>
                            {dept.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="text-xs font-semibold text-muted-foreground px-2">
                    {(() => {
                      const count = teachers.filter((teach) => {
                        const dept = teacherDeptFilter.toLowerCase().trim();
                        const matchesDept = teacherDeptFilter === "All" ||
                          (teach.subject && teach.subject.toLowerCase().trim() === dept) ||
                          (dept === "kindergarten" && (teach.subject?.toLowerCase().includes("kindergarten") || teach.designation?.toLowerCase().includes("kindergarten"))) ||
                          (dept === "physical education" && (teach.subject?.toLowerCase().includes("physical") || teach.designation?.toLowerCase().includes("physical")));
                        const query = teacherSearch.toLowerCase().trim();
                        const matchesSearch = !query ||
                          (teach.name && teach.name.toLowerCase().includes(query)) ||
                          (teach.designation && teach.designation.toLowerCase().includes(query)) ||
                          (teach.subject && teach.subject.toLowerCase().includes(query)) ||
                          (teach.qualification && teach.qualification.toLowerCase().includes(query));
                        return matchesDept && matchesSearch;
                      }).length;
                      return `Showing ${count} of ${teachers.length} faculty members`;
                    })()}
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Photo</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Experience</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teachers
                      .filter((teach) => {
                        const dept = teacherDeptFilter.toLowerCase().trim();
                        const matchesDept = teacherDeptFilter === "All" ||
                          (teach.subject && teach.subject.toLowerCase().trim() === dept) ||
                          (dept === "kindergarten" && (teach.subject?.toLowerCase().includes("kindergarten") || teach.designation?.toLowerCase().includes("kindergarten"))) ||
                          (dept === "physical education" && (teach.subject?.toLowerCase().includes("physical") || teach.designation?.toLowerCase().includes("physical")));
                        const query = teacherSearch.toLowerCase().trim();
                        const matchesSearch = !query ||
                          (teach.name && teach.name.toLowerCase().includes(query)) ||
                          (teach.designation && teach.designation.toLowerCase().includes(query)) ||
                          (teach.subject && teach.subject.toLowerCase().includes(query)) ||
                          (teach.qualification && teach.qualification.toLowerCase().includes(query));
                        return matchesDept && matchesSearch;
                      })
                      .map((teach) => (
                        <TableRow key={teach.id}>
                          <TableCell>
                            {teach.image ? (
                              <div className="h-10 w-10 rounded-full bg-cover bg-center border border-border" style={{ backgroundImage: `url(${teach.image})` }} />
                            ) : (
                              <div className="h-10 w-10 rounded-full border border-gold/25 bg-navy-deep text-white flex items-center justify-center font-display text-[10px] font-bold">
                                {teach.name.split(" ").map((n: string) => n[0]).join("")}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="font-semibold">
                            <div>{teach.name}</div>
                            {teach.qualification && <div className="text-xs text-muted-foreground">{teach.qualification}</div>}
                          </TableCell>
                          <TableCell>{teach.designation}</TableCell>
                          <TableCell>
                            <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold bg-primary/10 text-primary">
                              {getDepartmentDisplayLabel(teach.subject)}
                            </span>
                          </TableCell>
                          <TableCell>{teach.experience}</TableCell>
                          <TableCell className="text-right space-x-1.5">
                            <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-gold/10 hover:text-gold" onClick={() => startEditTeacher(teach)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-red-50 hover:text-red-600" onClick={() => handleDelete("teachers", teach.id, teach.name)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    {teachers.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-10">No educator records found.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 5: BEST STUDENTS */}
          <TabsContent value="best-students" className="animate-fade-in">
            <AchievementListManager
              mode="best_student"
              layout="responsive_table"
              allAchievements={bestStudents}
              onAddBestStudent={startAddBestStudent}
              onEdit={handleEditAchievement}
              onDelete={handleDeleteAchievement}
              onReorder={handleReorderAchievement}
            />
          </TabsContent>

          {/* TAB 5B-1: DEDICATED BOARD EXAMINATION TOPPERS */}
          <TabsContent value="board-toppers" className="animate-fade-in">
            <AchievementListManager
              mode="board_topper"
              layout="responsive_table"
              allAchievements={bestStudents}
              onAddBoardTopper={startAddBoardTopper}
              onEdit={handleEditAchievement}
              onDelete={handleDeleteAchievement}
              onReorder={handleReorderAchievement}
            />
          </TabsContent>

          {/* TAB 5B-2: SPORTS TROPHIES & ATHLETIC ACHIEVEMENTS */}
          <TabsContent value="achievements" className="animate-fade-in">
            <AchievementListManager
              mode="sports"
              layout="responsive_table"
              allAchievements={bestStudents}
              onAddSports={startAddSportsAchievement}
              onEdit={handleEditAchievement}
              onDelete={handleDeleteAchievement}
              onReorder={handleReorderAchievement}
            />
          </TabsContent>

          {/* TAB 5C: SCHOOL UNIFORMS */}
          <TabsContent value="uniforms" className="animate-fade-in">
            <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm">
              <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6">
                <div>
                  <CardTitle className="font-display text-xl text-primary font-bold">School Uniform Page (/students/school-uniform)</CardTitle>
                  <CardDescription>Manage daily uniform dress codes and footwear specifications shown on the School Uniform page.</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button onClick={startAddUniform} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5">
                    <Plus className="h-4.5 w-4.5" /> Add Uniform Rule
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Section Name</TableHead>
                      <TableHead>Boys Dress Code</TableHead>
                      <TableHead>Girls Dress Code</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {uniforms.map((uni) => (
                      <TableRow key={uni.id}>
                        <TableCell className="font-semibold">{uni.section}</TableCell>
                        <TableCell className="max-w-xs text-xs">{uni.boys_uniform}</TableCell>
                        <TableCell className="max-w-xs text-xs">{uni.girls_uniform}</TableCell>
                        <TableCell className="text-right space-x-1.5">
                          <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-gold/10 hover:text-gold" onClick={() => startEditUniform(uni)}>
                            <Edit className="h-4.5 w-4.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-red-50 hover:text-red-600" onClick={() => handleDelete("school-uniforms", uni.id, uni.section)}>
                            <Trash2 className="h-4.5 w-4.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {uniforms.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground py-10">No uniform rules registered.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 5D: SCHOOL HOUSES */}
          <TabsContent value="houses" className="animate-fade-in">
            <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm">
              <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6">
                <div>
                  <CardTitle className="font-display text-xl text-primary font-bold">School Houses Page (/students/houses)</CardTitle>
                  <CardDescription>Manage Primary &amp; Secondary houses, assigned Student Leaders (Captains &amp; Vice Captains), mottos, and points.</CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Select value={houseWingFilter} onValueChange={(v) => setHouseWingFilter(v as "all" | "primary" | "secondary")}>
                    <SelectTrigger className="w-[220px] h-9 rounded-full bg-background">
                      <SelectValue placeholder="Filter Wing" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Wings ({houses.length} Houses)</SelectItem>
                      <SelectItem value="primary">Primary Wing (Classes I – V)</SelectItem>
                      <SelectItem value="secondary">Secondary Wing (Classes VI – XII)</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button onClick={() => startAddLeader(houseWingFilter === "secondary" ? "Secondary" : "Primary")} variant="outline" className="rounded-full border-gold/50 text-primary font-bold hover:bg-gold/10 gap-1.5">
                    <UserCheck className="h-4 w-4 text-gold" /> Add Student Leader
                  </Button>
                  <Button onClick={startAddHouse} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5">
                    <Plus className="h-4.5 w-4.5" /> Add School House
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Badge</TableHead>
                      <TableHead>House Name</TableHead>
                      <TableHead>Wing</TableHead>
                      <TableHead>Motto &amp; Pts</TableHead>
                      <TableHead>Student Leaders (Captain &amp; Vice Captain)</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {houses
                      .filter((house) => {
                        const w = (house.wing || "").toLowerCase();
                        const n = (house.name || "").toLowerCase();
                        const isPrimary = w === "primary" || (!w && ["galilee", "zion", "judah", "bethel"].some(p => n.includes(p)));
                        if (houseWingFilter === "primary") return isPrimary;
                        if (houseWingFilter === "secondary") return !isPrimary;
                        return true;
                      })
                      .map((house) => {
                        const w = (house.wing || "").toLowerCase();
                        const n = (house.name || "").toLowerCase();
                        const isPrimary = w === "primary" || (!w && ["galilee", "zion", "judah", "bethel"].some(p => n.includes(p)));
                        return (
                          <TableRow key={house.id}>
                            <TableCell>
                              <div className={`h-8 w-8 rounded-full ${house.color_code || 'bg-slate-400'} flex items-center justify-center text-white font-bold text-xs`}>
                                {house.name.charAt(0)}
                              </div>
                            </TableCell>
                            <TableCell className="font-semibold">{house.name}</TableCell>
                            <TableCell>
                              <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${isPrimary ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"}`}>
                                {isPrimary ? "Primary" : "Secondary"}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="text-xs uppercase font-semibold text-gold">{house.motto}</div>
                              <div className="text-xs font-bold text-primary">{house.points} pts</div>
                            </TableCell>
                            <TableCell className="text-xs space-y-0.5">
                              <div><strong>Captain:</strong> {house.captain || "—"} {house.captainClass ? <span className="text-muted-foreground">({house.captainClass})</span> : null}</div>
                              <div><strong>Vice Captain:</strong> {house.viceCaptain || "—"} {house.viceCaptainClass ? <span className="text-muted-foreground">({house.viceCaptainClass})</span> : null}</div>
                            </TableCell>
                            <TableCell className="text-right space-x-1.5">
                              <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-gold/10 hover:text-gold" onClick={() => startEditHouse(house)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-red-50 hover:text-red-600" onClick={() => handleDelete("student-houses", house.id, house.name)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    {houses.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-10">No houses added yet.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 5E: STUDENT LEADERS */}
          <TabsContent value="leaders" className="animate-fade-in">
            <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm">
              <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6">
                <div>
                  <CardTitle className="font-display text-xl text-primary font-bold">Student Leaders Page (/students/student-leaders)</CardTitle>
                  <CardDescription>Nominate Student Captains, Head Boy, Head Girl, and House Prefects shown on the Student Leaders page.</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button onClick={startAddLeader} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5">
                    <Plus className="h-4.5 w-4.5" /> Add Student Leader
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Role</TableHead>
                      <TableHead>Student Name</TableHead>
                      <TableHead>Class / Grade</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leaders.map((lead) => (
                      <TableRow key={lead.id}>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs uppercase font-semibold text-gold">{lead.role}</span>
                            {lead.house && (
                              <span className="text-[10px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                                {lead.house}
                              </span>
                            )}
                            {lead.wing && (
                              <span className="text-[10px] font-medium text-primary/70 bg-primary/5 px-1.5 py-0.5 rounded">
                                {lead.wing}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="font-semibold">{lead.name}</TableCell>
                        <TableCell className="text-muted-foreground">{lead.grade}</TableCell>
                        <TableCell className="text-right space-x-1.5">
                          <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-gold/10 hover:text-gold" onClick={() => startEditLeader(lead)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-red-50 hover:text-red-600" onClick={() => handleDelete("student-leaders", lead.id, lead.name)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {leaders.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground py-10">No student leaders nominated yet.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 6: GALLERY MANAGER (NESTED EVENT FOLDERS + STANDALONE FOLDERS) */}
          <TabsContent value="gallery" className="animate-fade-in space-y-6">
            {(() => {
              const galleryTree = buildGalleryTree(galleryImages, deletedFolderIds, customFolderMeta, deletedPhotoIds);
              const rootFolders = galleryTree.rootFolders;
              const allDisplayFolders = galleryTree.allFolders;
              const totalSubfolders = allDisplayFolders.filter((f) => Boolean(f.parentPath)).length;
              const totalPhotosAll = rootFolders.reduce((acc, f) => acc + (f.totalPhotosCount ?? f.photos.length), 0);

              if (selectedGalleryFolder === null) {
                // LEVEL 1: ROOT FOLDERS DIRECTORY VIEW
                return (
                  <Card className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-sm">
                    <CardHeader className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-6 px-0 pt-0">
                      <div>
                        <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs uppercase tracking-wider font-bold mb-2">
                          <Folder className="w-3.5 h-3.5 text-gold" />
                          <span>{rootFolders.length} Main Folders • {totalSubfolders} Subfolders • {totalPhotosAll} Photos</span>
                        </div>
                        <CardTitle className="font-display text-2xl text-primary font-bold">Photo Gallery Manager (/gallery)</CardTitle>
                        <CardDescription>
                          Organize Academic Year folders (e.g., Academic Year 2025-26 → Pongal Celebration, Teachers Day) or create new Academic Years, subfolders, and upload/delete photos.
                        </CardDescription>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Button
                          onClick={() => openCreateFolderDialog("standalone")}
                          variant="outline"
                          className="rounded-full border-gold text-primary font-bold hover:bg-gold/10 gap-1.5 text-xs"
                        >
                          <FolderPlus className="h-4 w-4 text-gold" /> New Academic Year
                        </Button>
                        <Button
                          onClick={() => {
                            setEditItem(null);
                            setGalleryForm({
                              title: "",
                              description: "",
                              category: allDisplayFolders.find((f) => (f.subfolders || []).length === 0)?.path || allDisplayFolders[0]?.path || "Academic Year 2025-26 / Pongal Celebration",
                              image: ""
                            });
                            setActiveDialog("gallery");
                          }}
                          className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5 shadow-md text-xs"
                        >
                          <Plus className="h-4 w-4" /> Upload Photo
                        </Button>
                      </div>
                    </CardHeader>

                    <div className="mb-6">
                      <div className="relative max-w-md w-full">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search academic years & event folders..."
                          value={galleryFolderSearch}
                          onChange={(e) => setGalleryFolderSearch(e.target.value)}
                          className="pl-9 rounded-full bg-background"
                        />
                      </div>
                    </div>

                    <CardContent className="px-0 pb-0">
                      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                        {rootFolders
                          .filter(
                            (f) =>
                              !galleryFolderSearch ||
                              (f.name || "").toLowerCase().includes(galleryFolderSearch.toLowerCase()) ||
                              (f.description || "").toLowerCase().includes(galleryFolderSearch.toLowerCase()) ||
                              (f.subfolders || []).some((sub) =>
                                (sub.name || "").toLowerCase().includes(galleryFolderSearch.toLowerCase())
                              )
                          )
                          .map((folder) => {
                            const coverImg = getFolderCoverSrc(folder);
                            const subfolders = folder.subfolders || [];
                            const totalPhotos = folder.totalPhotosCount ?? folder.photos.length;
                            return (
                              <div
                                key={folder.id}
                                className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm hover:shadow-md hover:border-gold/60 transition-all duration-300 flex flex-col group"
                              >
                                {/* Folder Cover Frame */}
                                <div
                                  onClick={() => setSelectedGalleryFolder(folder.path)}
                                  className="relative aspect-[16/10] overflow-hidden bg-muted/40 cursor-pointer"
                                >
                                  {coverImg ? (
                                    <img
                                      src={coverImg}
                                      alt={folder.name}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0a2b18]/10 to-[#d4af37]/15 text-primary/60 gap-1.5">
                                      <FolderOpen className="h-9 w-9 text-gold" />
                                      <span className="text-[11px] font-semibold uppercase tracking-wider">Empty Academic Year</span>
                                    </div>
                                  )}
                                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />

                                  {/* Folder Type + Counts */}
                                  <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-1.5">
                                    {subfolders.length > 0 && (
                                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gold text-navy-deep shadow-sm">
                                        <FolderOpen className="w-3 h-3" />
                                        <span>{subfolders.length} {subfolders.length === 1 ? "Subfolder" : "Subfolders"}</span>
                                      </span>
                                    )}
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-black/65 text-gold border border-gold/30 backdrop-blur-md">
                                      <Folder className="w-3 h-3 text-gold" />
                                      <span>{totalPhotos} {totalPhotos === 1 ? "Photo" : "Photos"}</span>
                                    </span>
                                  </div>

                                  {folder.date && (
                                    <div className="absolute top-3 right-3 z-10">
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/85 text-foreground backdrop-blur-md">
                                        {folder.date}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {/* Card Content */}
                                <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                                  <div>
                                    <h3
                                      onClick={() => setSelectedGalleryFolder(folder.path)}
                                      className="font-serif text-lg font-bold text-foreground group-hover:text-primary transition-colors cursor-pointer"
                                    >
                                      {folder.name}
                                    </h3>
                                    <p className="text-xs text-muted-foreground line-clamp-2 mt-1 leading-relaxed">
                                      {folder.description}
                                    </p>

                                    {subfolders.length > 0 && (
                                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                                        {subfolders.map((sub) => (
                                          <button
                                            key={sub.id}
                                            type="button"
                                            onClick={() => setSelectedGalleryFolder(sub.path)}
                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary hover:bg-gold hover:text-navy-deep transition-colors"
                                          >
                                            <Folder className="w-2.5 h-2.5" />
                                            <span>{sub.name} ({sub.photos.length})</span>
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>

                                  {/* Card Action Footer */}
                                  <div className="flex flex-wrap items-center justify-between pt-3 border-t border-border gap-2">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => setSelectedGalleryFolder(folder.path)}
                                      className="text-xs font-bold text-primary hover:text-gold gap-1 p-0 h-auto"
                                    >
                                      <span>
                                        {subfolders.length > 0
                                          ? `Open (${subfolders.length})`
                                          : `Open (${folder.photos.length})`}
                                      </span>
                                      <ChevronRight className="w-3.5 h-3.5" />
                                    </Button>

                                    <div className="flex flex-wrap items-center gap-1">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-[11px] rounded-full border-gold/40 text-primary hover:bg-gold/10 gap-1 px-2"
                                        title={`Add event folder inside ${folder.name}`}
                                        onClick={() => openCreateFolderDialog("subfolder", folder.path)}
                                      >
                                        <FolderPlus className="h-3 w-3 text-gold" /> Folder
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-[11px] rounded-full border-primary/30 text-primary hover:bg-primary/10 gap-1 px-2"
                                        onClick={() => {
                                          setEditItem(null);
                                          setGalleryForm({
                                            title: "",
                                            description: "",
                                            category: subfolders[0]?.path || folder.path,
                                            image: ""
                                          });
                                          setActiveDialog("gallery");
                                        }}
                                      >
                                        <Plus className="h-3 w-3" /> Photo
                                      </Button>
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-7 w-7 rounded-full text-primary hover:bg-gold/20"
                                        title={`Edit "${folder.name}"`}
                                        onClick={() => openEditFolderDialog(folder)}
                                      >
                                        <Edit className="h-3.5 w-3.5" />
                                      </Button>
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-7 w-7 rounded-full text-destructive hover:bg-destructive/10"
                                        title={`Delete folder "${folder.name}"`}
                                        onClick={() => handleDeleteFolder(folder.path, folder.id)}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}

                        {rootFolders.length === 0 && (
                          <div className="col-span-full text-center text-muted-foreground py-16 bg-muted/10 border rounded-3xl">
                            <Folder className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
                            <p className="font-semibold text-lg">No gallery folders found</p>
                            <p className="text-xs text-muted-foreground mt-1">Create an Event Folder with Subfolders or a Separate Folder to get started.</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              }

              // LEVEL 2 / LEVEL 3: INSIDE FOLDER OR SUBFOLDER VIEW
              const selectedNorm = normalizeFolderPath(selectedGalleryFolder);
              const currentFolder =
                galleryTree.folderByPath.get(selectedNorm.toLowerCase()) ||
                galleryTree.folderById.get(selectedNorm.toLowerCase()) ||
                allDisplayFolders.find((f) => f.id === toFolderId(selectedNorm));

              const folderPath = currentFolder?.path || selectedNorm;
              const folderName = currentFolder?.name || getFolderLeafName(folderPath);
              const parentPath = currentFolder?.parentPath || getParentPathForAdmin(folderPath);
              const folderSubfolders = currentFolder?.subfolders || [];
              const folderPhotos = currentFolder?.photos || [];
              const breadcrumbs = splitFolderPath(folderPath).map((_, idx, arr) => ({
                label: arr[idx],
                path: arr.slice(0, idx + 1).join(FOLDER_PATH_SEP),
              }));

              return (
                <div className="space-y-6">
                  {/* Top Breadcrumb Navigation */}
                  <div className="flex flex-wrap items-center justify-between gap-4 bg-card border border-border p-4 rounded-2xl shadow-sm">
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedGalleryFolder(null)}
                        className="gap-1.5 text-primary hover:text-gold font-bold p-0 h-auto"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>All Folders</span>
                      </Button>
                      {breadcrumbs.map((crumb, idx) => {
                        const isLast = idx === breadcrumbs.length - 1;
                        return (
                          <div key={crumb.path} className="flex items-center gap-2">
                            <span className="text-muted-foreground">/</span>
                            {isLast ? (
                              <div className="flex items-center gap-1.5 text-foreground font-bold">
                                <FolderOpen className="w-4 h-4 text-gold" />
                                <span>{crumb.label}</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setSelectedGalleryFolder(crumb.path)}
                                className="flex items-center gap-1.5 text-primary hover:text-gold font-semibold"
                              >
                                <Folder className="w-3.5 h-3.5 text-gold" />
                                <span>{crumb.label}</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {parentPath && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedGalleryFolder(parentPath)}
                          className="rounded-full text-xs gap-1.5"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" /> Back to {getFolderLeafName(parentPath)}
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openCreateFolderDialog("subfolder", folderPath)}
                        className="rounded-full border-gold text-primary hover:bg-gold/10 text-xs font-bold gap-1.5"
                      >
                        <FolderPlus className="h-3.5 w-3.5 text-gold" /> Add Subfolder Inside
                      </Button>
                      <Button
                        onClick={() => {
                          setEditItem(null);
                          setGalleryForm({
                            title: "",
                            description: "",
                            category: folderPath,
                            image: ""
                          });
                          setActiveDialog("gallery");
                        }}
                        className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 text-xs gap-1.5 shadow-sm"
                      >
                        <Plus className="h-3.5 w-3.5" /> Upload Photo Here
                      </Button>
                      {currentFolder && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditFolderDialog(currentFolder)}
                          className="rounded-full border-primary/30 text-primary hover:bg-primary/10 text-xs gap-1.5"
                        >
                          <Edit className="h-3.5 w-3.5" /> Edit Folder
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteFolder(folderPath, currentFolder?.id || toFolderId(folderPath))}
                        className="rounded-full border-destructive/40 text-destructive hover:bg-destructive/10 text-xs gap-1.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete Folder
                      </Button>
                    </div>
                  </div>

                  {/* Folder Header Banner */}
                  <div className="rounded-3xl border border-gold/30 bg-gradient-to-r from-[#0a2b18] to-[#164e2e] text-white p-6 sm:p-8 shadow-md">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-2">
                        <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-gold text-xs uppercase tracking-wider font-bold">
                          <FolderOpen className="w-3.5 h-3.5 text-gold" />
                          <span>{parentPath ? `Inside ${parentPath}` : "Top-Level Folder"}</span>
                          {folderSubfolders.length > 0 && (
                            <span>• {folderSubfolders.length} {folderSubfolders.length === 1 ? "Subfolder" : "Subfolders"}</span>
                          )}
                          <span>• {folderPhotos.length} Direct {folderPhotos.length === 1 ? "Photo" : "Photos"}</span>
                          {currentFolder?.date && <span>• {currentFolder.date}</span>}
                        </div>
                        <h2 className="font-serif text-2xl sm:text-3xl text-white font-bold">{folderName}</h2>
                        {currentFolder?.description && (
                          <p className="text-white/80 text-xs sm:text-sm max-w-2xl">{currentFolder.description}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Subfolders Inside Current Folder (e.g. Annual Day 2025, Annual Day 2026) */}
                  {folderSubfolders.length > 0 && (
                    <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm">
                      <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 px-0 pt-0 pb-4">
                        <div>
                          <CardTitle className="font-display text-lg text-primary font-bold flex items-center gap-2">
                            <FolderOpen className="h-5 w-5 text-gold" /> Subfolders in {folderName} ({folderSubfolders.length})
                          </CardTitle>
                          <CardDescription>
                            Open any year or event subfolder below to view or upload photographs inside it.
                          </CardDescription>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openCreateFolderDialog("subfolder", folderPath)}
                          className="rounded-full border-gold text-primary hover:bg-gold/10 text-xs font-bold gap-1.5"
                        >
                          <FolderPlus className="h-3.5 w-3.5 text-gold" /> + New Subfolder
                        </Button>
                      </CardHeader>
                      <CardContent className="px-0 pb-0">
                        <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                          {folderSubfolders.map((sub) => (
                            <div
                              key={sub.id}
                              className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm hover:shadow-md hover:border-gold/60 transition-all flex flex-col group"
                            >
                              <div
                                onClick={() => setSelectedGalleryFolder(sub.path)}
                                className="relative aspect-[16/9] overflow-hidden bg-muted/40 cursor-pointer"
                              >
                                {getFolderCoverSrc(sub) ? (
                                  <img
                                    src={getFolderCoverSrc(sub)}
                                    alt={sub.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0a2b18]/10 to-[#d4af37]/15">
                                    <FolderOpen className="h-8 w-8 text-gold" />
                                  </div>
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                                <div className="absolute top-2.5 left-2.5">
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-black/65 text-gold border border-gold/30">
                                    <Folder className="w-3 h-3" /> {sub.photos.length} {sub.photos.length === 1 ? "Photo" : "Photos"}
                                  </span>
                                </div>
                              </div>
                              <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                                <div>
                                  <h4
                                    onClick={() => setSelectedGalleryFolder(sub.path)}
                                    className="font-serif text-base font-bold text-foreground group-hover:text-primary cursor-pointer"
                                  >
                                    {sub.name}
                                  </h4>
                                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{sub.description}</p>
                                </div>
                                <div className="flex items-center justify-between pt-2.5 border-t border-border">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setSelectedGalleryFolder(sub.path)}
                                    className="text-xs font-bold text-primary hover:text-gold p-0 h-auto gap-1"
                                  >
                                    <span>Open ({sub.photos.length})</span>
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  </Button>
                                  <div className="flex items-center gap-1">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-7 text-[11px] rounded-full border-primary/30 text-primary px-2.5 gap-1"
                                      onClick={() => {
                                        setEditItem(null);
                                        setGalleryForm({
                                          title: "",
                                          description: "",
                                          category: sub.path,
                                          image: ""
                                        });
                                        setActiveDialog("gallery");
                                      }}
                                    >
                                      <Plus className="h-3 w-3" /> Photo
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 rounded-full text-primary hover:bg-gold/20"
                                      title={`Edit "${sub.name}"`}
                                      onClick={() => openEditFolderDialog(sub)}
                                    >
                                      <Edit className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 rounded-full text-destructive hover:bg-destructive/10"
                                      onClick={() => handleDeleteFolder(sub.path, sub.id)}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Inside Folder: Direct Photos Grid */}
                  <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm">
                    <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 px-0 pt-0 pb-4">
                      <div>
                        <CardTitle className="font-display text-lg text-primary font-bold">
                          Photographs in {folderName} ({folderPhotos.length})
                        </CardTitle>
                        <CardDescription>
                          Upload photos directly into {folderName} without needing a subfolder, or hover any photo to edit/delete.
                        </CardDescription>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => {
                          setEditItem(null);
                          setGalleryForm({
                            title: "",
                            description: "",
                            category: folderPath,
                            image: ""
                          });
                          setActiveDialog("gallery");
                        }}
                        className="rounded-full bg-primary text-primary-foreground text-xs font-bold gap-1.5"
                      >
                        <Plus className="h-3.5 w-3.5" /> Upload Photo to {folderName}
                      </Button>
                    </CardHeader>
                    <CardContent className="px-0 pb-0">
                      <div className="grid gap-6 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                        {folderPhotos.map((photo, pIdx) => (
                          <div
                            key={photo.id || pIdx}
                            className="relative group rounded-xl overflow-hidden border border-border aspect-square bg-card shadow-sm hover:border-gold transition duration-200"
                          >
                            <img
                              src={resolveGalleryImageSrc(photo.src)}
                              alt={photo.title}
                              onError={(e) => {
                                e.currentTarget.src = resolveGalleryImageSrc("");
                              }}
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteGalleryImage(photo.id, photo.title, photo.src);
                              }}
                              className="absolute top-1.5 right-1.5 z-20 p-1.5 rounded-full bg-red-600 text-white hover:bg-red-700 shadow-md transition"
                              title="Delete Photo"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                            <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition duration-150 flex flex-col justify-between p-3 text-white pointer-events-none group-hover:pointer-events-auto">
                              <div className="text-[10px] font-bold text-gold uppercase truncate">{photo.folderName || folderName}</div>
                              <div className="text-xs font-semibold line-clamp-2">{photo.title || "Untitled Photo"}</div>
                              <div className="flex items-center justify-center gap-2 mt-2">
                                <Button
                                  size="icon"
                                  variant="secondary"
                                  className="h-7 w-7 rounded-full shadow-lg pointer-events-auto"
                                  title="Edit Photo"
                                  onClick={() => startEditGallery(photo)}
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="destructive"
                                  className="h-7 w-7 rounded-full shadow-lg pointer-events-auto"
                                  title="Delete Photo"
                                  onClick={() => handleDeleteGalleryImage(photo.id, photo.title, photo.src)}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}

                        {folderPhotos.length === 0 && (
                          <div className="col-span-full text-center text-muted-foreground py-12 bg-muted/10 border rounded-2xl">
                            <ImageIcon className="w-10 h-10 mx-auto text-muted-foreground/30 mb-2" />
                            <p className="font-semibold text-sm">
                              {folderSubfolders.length > 0
                                ? `No direct photos in "${folderName}" — open a subfolder above or upload directly here.`
                                : "No photos in this folder yet."}
                            </p>
                            <Button
                              onClick={() => {
                                setEditItem(null);
                                setGalleryForm({
                                  title: "",
                                  description: "",
                                  category: folderPath,
                                  image: ""
                                });
                                setActiveDialog("gallery");
                              }}
                              className="mt-3 rounded-full bg-primary text-primary-foreground text-xs font-bold"
                            >
                              + Upload Photo to {folderName}
                            </Button>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              );
            })()}
          </TabsContent>

          {/* TAB 6B: ADMISSION PAMPHLET POPUP MANAGER */}
          <TabsContent value="pamphlet" className="animate-fade-in">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Current Active Pamphlet */}
              <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                  <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-bold uppercase tracking-wider mb-2">
                      {pamphletConfig.enabled && pamphletConfig.image ? "Active on Home Page (18s Popup)" : "Deleted / Hidden"}
                    </div>
                    <h3 className="font-display text-xl font-bold text-primary">Current Admission Pamphlet</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Appears over the Home page right after the splash screen for 18 seconds (with manual close button).
                    </p>
                  </div>
                  {pamphletConfig.enabled && pamphletConfig.image && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={pamphletSaving}
                      onClick={handleDeletePamphlet}
                      className="rounded-full gap-1.5 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Pamphlet
                    </Button>
                  )}
                </div>

                {pamphletConfig.enabled && pamphletConfig.image ? (
                  <div className="flex flex-col items-center justify-center bg-muted/20 border border-border rounded-2xl p-4">
                    <img
                      src={resolveGalleryImageSrc(pamphletConfig.image)}
                      alt={pamphletConfig.title || "Current Admission Pamphlet"}
                      className="max-h-[460px] w-auto max-w-full object-contain rounded-xl shadow-md"
                    />
                    {pamphletConfig.title && (
                      <p className="text-xs font-semibold text-primary mt-3">{pamphletConfig.title}</p>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-muted/10 border border-dashed border-border rounded-2xl text-sm text-muted-foreground">
                    No admission pamphlet is currently active. Upload a new pamphlet on the right to display it on the Home page.
                  </div>
                )}
              </Card>

              {/* Post New Pamphlet (Any Size) */}
              <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-5">
                <div className="border-b border-border pb-4">
                  <h3 className="font-display text-xl font-bold text-primary">Post New Admission Pamphlet</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Upload a pamphlet image of any size or aspect ratio (portrait, square, or landscape). It replaces the current popup immediately.
                  </p>
                </div>

                <form onSubmit={handlePublishPamphlet} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="pamphlet-title" className="text-xs uppercase tracking-wide text-muted-foreground">
                      Pamphlet Title (Optional)
                    </Label>
                    <Input
                      id="pamphlet-title"
                      placeholder="e.g. Admissions Open 2027-2028"
                      value={pamphletDraftTitle}
                      onChange={(e) => setPamphletDraftTitle(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pamphlet-file" className="text-xs uppercase tracking-wide text-muted-foreground">
                      Upload Pamphlet Image (Any Size) *
                    </Label>
                    <Input
                      id="pamphlet-file"
                      type="file"
                      accept="image/*"
                      onChange={handlePamphletFileUpload}
                    />
                  </div>

                  {pamphletDraftImage && (
                    <div className="flex flex-col items-center bg-muted/20 border border-gold/40 rounded-2xl p-4">
                      <span className="text-[10px] uppercase tracking-widest text-gold font-bold mb-2">New Pamphlet Preview</span>
                      <img
                        src={resolveGalleryImageSrc(pamphletDraftImage)}
                        alt="New pamphlet preview"
                        className="max-h-[320px] w-auto max-w-full object-contain rounded-xl shadow"
                      />
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={pamphletSaving || uploadingPamphlet || !pamphletDraftImage}
                    className="w-full rounded-full bg-gradient-gold text-navy-deep font-bold shadow-gold"
                  >
                    {uploadingPamphlet ? "Uploading Image..." : pamphletSaving ? "Publishing..." : "Post New Pamphlet"}
                  </Button>
                </form>
              </Card>
            </div>
          </TabsContent>

          {/* TAB 7: USER SUBMISSIONS VIEWER */}
          <TabsContent value="submissions" className="animate-fade-in">
            <Tabs defaultValue="admissions" className="space-y-6">
              <TabsList className="bg-muted border p-1 rounded-xl flex gap-1 h-auto w-fit">
                <TabsTrigger value="admissions" className="rounded-lg px-4 py-2 text-xs font-bold gap-1.5"><FileText className="h-4 w-4" /> Admissions Inquiries (/admissions)</TabsTrigger>
                <TabsTrigger value="contacts" className="rounded-lg px-4 py-2 text-xs font-bold gap-1.5"><MessageSquare className="h-4 w-4" /> Contact Forms (/contact)</TabsTrigger>
                <TabsTrigger value="jobs" className="rounded-lg px-4 py-2 text-xs font-bold gap-1.5"><Briefcase className="h-4 w-4" /> Job Applications (/careers)</TabsTrigger>
              </TabsList>

              {/* Admission Queries */}
              <TabsContent value="admissions" className="animate-fade-in">
                <Card className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="font-display text-lg font-bold text-primary">Admissions Inquiries Inbox (/admissions)</h3>
                    <div className="flex gap-2">
                      <Button onClick={startAddAdmission} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5 text-xs py-1 h-8">
                        <Plus className="h-3.5 w-3.5" /> Create Inquiry
                      </Button>
                    </div>
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student Name</TableHead>
                        <TableHead>Parent Name</TableHead>
                        <TableHead>Contact (Phone/Email)</TableHead>
                        <TableHead>Class Applied</TableHead>
                        <TableHead>Remarks / Message</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {admissions.map((adm) => (
                        <TableRow key={adm.id}>
                          <TableCell className="font-semibold">{adm.student_name}</TableCell>
                          <TableCell>{adm.parent_name}</TableCell>
                          <TableCell className="text-xs">
                            <div>{adm.phone}</div>
                            <div className="text-muted-foreground">{adm.email}</div>
                          </TableCell>
                          <TableCell className="font-semibold text-primary">{adm.class_applied}</TableCell>
                          <TableCell className="max-w-xs text-xs">{adm.message}</TableCell>
                          <TableCell>
                            <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              adm.status === "Admitted" ? "bg-green-100 text-green-700" :
                              adm.status === "Contacted" ? "bg-blue-100 text-blue-700" :
                              adm.status === "Closed" ? "bg-gray-100 text-gray-700" : "bg-orange-100 text-orange-700"
                            }`}>{adm.status}</span>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{new Date(adm.created_at).toLocaleDateString()}</TableCell>
                          <TableCell className="text-right space-x-1.5">
                            <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-gold/10 hover:text-gold" onClick={() => startEditAdmission(adm)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-red-50 hover:text-red-600" onClick={() => handleDelete("admission-queries", adm.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {admissions.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center text-muted-foreground py-10">No inquiries in inbox.</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </Card>
              </TabsContent>

              {/* Contact Messages */}
              <TabsContent value="contacts" className="animate-fade-in">
                <Card className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="font-display text-lg font-bold text-primary">Contact Messages Inbox (/contact)</h3>
                      <p className="text-xs text-muted-foreground">General inquiries and messages submitted via the Contact Us page.</p>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={startAddContact} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5 text-xs py-1 h-8">
                        <Plus className="h-3.5 w-3.5" /> Create Message
                      </Button>
                    </div>
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Sender Name</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Subject</TableHead>
                        <TableHead>Message Body</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {contacts.map((c) => (
                        <TableRow key={c.id}>
                          <TableCell className="font-semibold">{c.name}</TableCell>
                          <TableCell className="text-xs">
                            <div>{c.phone}</div>
                            <div className="text-muted-foreground">{c.email}</div>
                          </TableCell>
                          <TableCell className="font-semibold">{c.subject}</TableCell>
                          <TableCell className="max-w-xs text-xs leading-relaxed">{c.message}</TableCell>
                          <TableCell>
                            <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              c.status === "Replied" ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"
                            }`}>{c.status}</span>
                          </TableCell>
                          <TableCell className="text-right space-x-1.5">
                            <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-gold/10 hover:text-gold" onClick={() => startEditContact(c)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-red-50 hover:text-red-600" onClick={() => handleDelete("contact-messages", c.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {contacts.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center text-muted-foreground py-10">No contact messages received.</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </Card>
              </TabsContent>

              {/* Job Applications */}
              <TabsContent value="jobs" className="animate-fade-in">
                <Card className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="font-display text-lg font-bold text-primary">Job Applications Inbox (/careers)</h3>
                      <p className="text-xs text-muted-foreground">Teaching and administrative staff applications received.</p>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={startAddJob} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5 text-xs py-1 h-8">
                        <Plus className="h-3.5 w-3.5" /> Create Application
                      </Button>
                    </div>
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Candidate</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Position ID / Details</TableHead>
                        <TableHead>Cover Letter</TableHead>
                        <TableHead>Resume Attachment</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {jobApplications.map((app) => {
                        const vac = vacancies.find(v => v.id === app.vacancy);
                        const vacTitle = vac ? `${vac.title} (${vac.department})` : `Vacancy ${app.vacancy}`;
                        return (
                          <TableRow key={app.id}>
                            <TableCell className="font-semibold">{app.name}</TableCell>
                            <TableCell className="text-xs">
                              <div>{app.phone}</div>
                              <div className="text-muted-foreground">{app.email}</div>
                            </TableCell>
                            <TableCell className="font-semibold text-primary">{vacTitle}</TableCell>
                            <TableCell className="max-w-xs text-xs leading-relaxed">{app.cover_letter}</TableCell>
                            <TableCell>
                              {app.resume ? (
                                <a href={app.resume} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-xs text-gold font-bold hover:underline gap-1">
                                  <Plus className="h-3.5 w-3.5 rotate-45" /> Open PDF Resume
                                </a>
                              ) : <span className="text-xs text-muted-foreground">No File</span>}
                            </TableCell>
                            <TableCell className="text-right space-x-1.5">
                              <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-gold/10 hover:text-gold" onClick={() => startEditJob(app)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-red-50 hover:text-red-600" onClick={() => handleDelete("job-applications", app.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {jobApplications.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center text-muted-foreground py-10">No job applicants found.</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </Card>
              </TabsContent>
            </Tabs>
          </TabsContent>

      <TabsContent value="live-editor" className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Selector: Spotlight Card with Menu */}
          <div className="lg:col-span-3 space-y-6">
            <SpotlightCard 
              className="bg-navy-deep border border-gold/30 rounded-3xl p-6 shadow-elegant text-white text-left"
              spotlightColor="rgba(212, 175, 55, 0.15)"
            >
              <h3 className="font-display text-lg font-bold text-gold mb-1">Live CMS Switcher</h3>
              <p className="text-[10px] text-white/60 uppercase tracking-widest font-semibold mb-6">Select page to preview & edit</p>
              
              <div className="h-[540px] rounded-2xl overflow-y-auto border border-white/10 bg-black/40 p-4 space-y-5 custom-scrollbar text-xs">
                {/* Live Pages Group */}
                <div className="space-y-2">
                  <p className="text-[9px] uppercase font-bold text-gold tracking-widest px-2 opacity-70">Live Pages</p>
                  <div className="space-y-1">
                    {[
                      { id: "home", text: "Home Page", icon: <Home className="h-4 w-4" /> },
                      { id: "about-school", text: "About School", icon: <BookOpen className="h-4 w-4" /> },
                      { id: "founder-message", text: "Chairman Message", icon: <UserCheck className="h-4 w-4" /> },
                      { id: "correspondent-message", text: "Correspondent Message", icon: <FileText className="h-4 w-4" /> },
                      { id: "principal-message", text: "Principal Message", icon: <Award className="h-4 w-4" /> }
                    ].map(item => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setEditorPage(item.id as any)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left font-medium transition-all duration-300 ${
                          editorPage === item.id 
                            ? "bg-gold/15 text-gold border-l-2 border-gold shadow-[inset_0_0_8px_rgba(212,175,55,0.05)]" 
                            : "text-white/70 hover:text-white hover:bg-white/5 hover:translate-x-1"
                        }`}
                      >
                        <span className={`${editorPage === item.id ? "text-gold" : "text-white/40"}`}>{item.icon}</span>
                        <span>{item.text}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dynamic Modules Group */}
                <div className="space-y-2">
                  <p className="text-[9px] uppercase font-bold text-gold tracking-widest px-2 opacity-70">Dynamic Sections</p>
                  <div className="space-y-1">
                    {[
                      { id: "events", text: "Calendar & Events", icon: <Calendar className="h-4 w-4" /> },
                      { id: "teachers", text: "Faculty List", icon: <Users className="h-4 w-4" /> },
                      { id: "gallery", text: "Gallery Grid", icon: <ImageIcon className="h-4 w-4" /> },
                      { id: "board-toppers", text: "Board Exam Toppers", icon: <Award className="h-4 w-4" /> },
                      { id: "students", text: "Best Students & Sports", icon: <Trophy className="h-4 w-4" /> },
                      { id: "uniform", text: "School Uniform", icon: <Shirt className="h-4 w-4" /> },
                      { id: "houses", text: "School Houses", icon: <Flag className="h-4 w-4" /> },
                      { id: "leaders", text: "Student Leaders", icon: <GraduationCap className="h-4 w-4" /> }
                    ].map(item => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setEditorPage(item.id as any)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left font-medium transition-all duration-300 ${
                          editorPage === item.id 
                            ? "bg-gold/15 text-gold border-l-2 border-gold shadow-[inset_0_0_8px_rgba(212,175,55,0.05)]" 
                            : "text-white/70 hover:text-white hover:bg-white/5 hover:translate-x-1"
                        }`}
                      >
                        <span className={`${editorPage === item.id ? "text-gold" : "text-white/40"}`}>{item.icon}</span>
                        <span>{item.text}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="mt-6 p-4 rounded-2xl bg-white/5 border border-white/10 text-xs text-white/85 leading-relaxed">
                 <strong className="text-gold">Tip:</strong> Hover over the menu items to see a visual peek! Click to toggle the editor page view on the right.
              </div>
            </SpotlightCard>

            {/* Premium 3D Trophy Showcase */}
            <SpotlightCard className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col items-center justify-center text-center">
              <h3 className="font-display text-sm font-bold text-primary mb-2">School Trophy Showcase</h3>
              <div className="h-[180px] w-full flex items-center justify-center overflow-hidden rounded-xl bg-muted/30 border border-border">
                <Suspense fallback={<div className="text-xs text-muted-foreground">Loading 3D showcase...</div>}>
                  <ModelViewer 
                    url="https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/main/2.0/ToyCar/glTF-Binary/ToyCar.glb"
                    width="100%"
                    height="100%"
                    autoRotate={true}
                    autoRotateSpeed={0.5}
                    showScreenshotButton={false}
                  />
                </Suspense>
              </div>
              <p className="text-[10px] text-muted-foreground mt-2">Interactive 3D model viewer integrated with WebGL</p>
            </SpotlightCard>
          </div>

          {/* Right Preview Panel */}
          <div className="lg:col-span-9 space-y-6">
            <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm overflow-hidden min-h-[580px] relative">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-gold" />
              
              <div className="flex justify-between items-center border-b border-border pb-4 mb-6">
                <div>
                  <h2 className="font-display text-xl text-primary font-bold flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    Live Page Preview: <span className="text-gold capitalize">{editorPage} Page</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">This matches the live design alignment. Alterations apply immediately.</p>
                </div>
              </div>

              {editorPage === "home" && (
                <div className="space-y-12">
                  {/* Notice Board Preview */}
                  <div className="border border-border/80 rounded-3xl p-4 bg-muted/20 relative group text-left">
                    <div className="absolute -top-3 left-6 px-3 py-0.5 bg-primary text-primary-foreground text-[10px] uppercase font-bold rounded-full">
                      Component: Announcement Bar
                    </div>
                    
                    <div className="flex flex-col gap-4 mt-2">
                      <div className="backdrop-blur-md bg-navy-deep/90 border border-gold/20 rounded-full shadow-md flex items-center py-2.5 px-4 group overflow-hidden gap-4">
                        <div className="inline-flex shrink-0 items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4A017] text-white text-[10px] font-bold uppercase tracking-wider shadow-sm select-none">
                          <Megaphone className="h-3 w-3 text-white animate-pulse" />
                          <span>Notice Board</span>
                        </div>
                        <div className="flex-1 overflow-hidden relative h-5 flex items-center">
                          <div className="absolute whitespace-nowrap animate-marquee flex gap-12 text-xs text-white font-medium">
                            {announcements.map((a, i) => (
                              <span key={a.id || i} className="inline-flex items-center gap-2">
                                <span className="text-gold font-semibold uppercase tracking-wider">{a.title}:</span>
                                <span>{a.message}</span>
                                {i < announcements.length - 1 && <span className="text-white/40 mx-4">|</span>}
                              </span>
                            ))}
                            {announcements.length === 0 && <span className="text-white/60">No active bulletins posted. Click 'Add' below to broadcast.</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 text-xs">
                        <Button size="sm" onClick={() => { setEditItem(null); setAnnouncementForm({ title: "", message: "", priority: "Medium", status: "Active" }); setActiveDialog("announce"); }} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1">
                          <Plus className="h-3.5 w-3.5" /> Add Notice
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Hero Section Preview */}
                  <div className="border border-border/80 rounded-3xl p-6 bg-navy-deep text-white relative group overflow-hidden min-h-[320px] flex items-center text-left">
                    <div className="absolute inset-0 bg-gradient-to-r from-navy-deep via-navy-deep/75 to-transparent z-10" />
                    <div className="absolute -top-3 left-6 px-3 py-0.5 bg-primary text-primary-foreground text-[10px] uppercase font-bold rounded-full z-20">
                      Component: Homepage Hero
                    </div>

                    <div className="relative z-20 space-y-4 max-w-lg text-left">
                      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#D4A017] to-[#F3C23C] text-white text-[10px] font-semibold uppercase tracking-wider shadow-md">
                        <Sparkles className="h-3 w-3 text-white animate-pulse" />
                        <span>Admissions Open 2026-2027</span>
                      </div>
                      
                      <div className="space-y-1">
                        <h1 className="font-display text-4xl font-extrabold text-white leading-tight">
                          Brotherhood School
                        </h1>
                        <p className="text-[10px] uppercase tracking-[0.2em] text-[#D4A017] font-bold opacity-95">
                          Matriculation Higher Secondary School
                        </p>
                      </div>

                      <p className="text-xs text-white/80 leading-relaxed">
                        Shaping future leaders through academic excellence, character formation, and values since 1991.
                      </p>

                      <div className="flex gap-3 pt-2">
                        <Button size="sm" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-5">Apply Online</Button>
                        <Button size="sm" variant="outline" className="rounded-full border-white/20 bg-white/10 text-white font-medium">Contact Us</Button>
                      </div>
                    </div>
                  </div>

                  {/* Events Timelines Component Preview */}
                  <div className="border border-border/80 rounded-3xl p-6 bg-muted/10 relative group space-y-6 text-left">
                    <div className="absolute -top-3 left-6 px-3 py-0.5 bg-primary text-primary-foreground text-[10px] uppercase font-bold rounded-full">
                      Component: Events Calendar
                    </div>

                    <div className="flex justify-between items-center border-b border-border pb-3">
                      <h3 className="font-display text-lg font-bold text-primary flex items-center gap-2">
                        <Calendar className="h-4.5 w-4.5 text-gold animate-bounce" /> Scheduled Events & Highlights
                      </h3>
                      <Button size="sm" onClick={() => { setEditItem(null); setEventForm({ title: "", description: "", cover_image: "", event_date: "", category: "Academic", status: "Published" }); setActiveDialog("event"); }} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1">
                        <Plus className="h-3.5 w-3.5" /> Add Event
                      </Button>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                      {/* Upcoming list */}
                      <div className="space-y-4">
                        <h4 className="text-xs uppercase tracking-wider text-gold font-bold flex items-center gap-1.5 border-b border-border/60 pb-1.5">
                          Upcoming Events
                        </h4>
                        <div className="space-y-4">
                          {events.filter(ev => new Date(ev.event_date) > new Date()).slice(0, 3).map((ev) => (
                            <div key={ev.id} className="relative pl-4 border-l border-gold/40 group/item hover:bg-gold/5 p-2.5 rounded-xl transition duration-155">
                              <div className="text-[10px] text-gold font-semibold">{ev.event_date}</div>
                              <div className="font-semibold text-sm text-primary mt-0.5">{ev.title}</div>
                              <div className="text-[11px] text-muted-foreground mt-1 truncate">{ev.description}</div>
                              <div className="flex gap-2 justify-end mt-2 opacity-0 group-hover/item:opacity-100 transition-opacity">
                                <Button size="icon" variant="ghost" className="h-6 w-6 text-primary hover:bg-gold/20" onClick={() => startEditEvent(ev)}>
                                  <Edit className="h-3 w-3" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-6 w-6 text-red-600 hover:bg-red-50" onClick={() => handleDelete("events", ev.id, ev.title)}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                          {events.filter(ev => new Date(ev.event_date) > new Date()).length === 0 && (
                            <p className="text-xs text-muted-foreground italic">No scheduled upcoming events.</p>
                          )}
                        </div>
                      </div>

                      {/* Latest / Annual list */}
                      <div className="space-y-4">
                        <h4 className="text-xs uppercase tracking-wider text-primary font-bold flex items-center gap-1.5 border-b border-border/60 pb-1.5">
                          Latest Events & Results
                        </h4>
                        <div className="space-y-4">
                          {events.filter(ev => new Date(ev.event_date) <= new Date()).slice(0, 3).map((ev) => (
                            <div key={ev.id} className="relative pl-4 border-l border-primary/40 group/item hover:bg-primary/5 p-2.5 rounded-xl transition duration-155">
                              <div className="text-[10px] text-gold font-semibold">{ev.event_date}</div>
                              <div className="font-semibold text-sm text-primary mt-0.5">{ev.title}</div>
                              <div className="text-[11px] text-muted-foreground mt-1 truncate">{ev.description}</div>
                              <div className="flex gap-2 justify-end mt-2 opacity-0 group-hover/item:opacity-100 transition-opacity">
                                <Button size="icon" variant="ghost" className="h-6 w-6 text-primary hover:bg-gold/20" onClick={() => startEditEvent(ev)}>
                                  <Edit className="h-3 w-3" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-6 w-6 text-red-600 hover:bg-red-50" onClick={() => handleDelete("events", ev.id, ev.title)}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                          {events.filter(ev => new Date(ev.event_date) <= new Date()).length === 0 && (
                            <p className="text-xs text-muted-foreground italic">No previous events logs.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {editorPage === "events" && (
                <div className="space-y-6 text-left animate-fade-in">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-border pb-4 gap-4">
                    <div>
                      <h3 className="font-display text-xl font-bold text-primary flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-gold" /> Calendar & Events Manager
                      </h3>
                      <p className="text-xs text-muted-foreground">Manage academic milestones, holidays, celebrations, and examination schedules (/events).</p>
                    </div>
                    <Button onClick={() => { setEditItem(null); setEventForm({ title: "", description: "", cover_image: "", event_date: "", event_time: "08:45 AM - 03:30 PM", venue: "School Campus", category: "Celebration", status: "Published" }); setActiveDialog("event"); }} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5 text-xs">
                      <Plus className="h-4 w-4" /> Add Campus Event
                    </Button>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 w-full sm:w-auto">
                      {["All", "Celebration", "Exam", "Holiday", "Activity", "Competition", "Meeting"].map((cat) => (
                        <button
                          key={cat}
                          onClick={() => setEventCategoryFilter(cat)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold tracking-wide transition-all whitespace-nowrap ${
                            eventCategoryFilter === cat ? "bg-primary text-white shadow-sm" : "bg-muted text-muted-foreground hover:bg-muted/80"
                          }`}
                        >
                          {cat} {cat === "All" ? `(${events.length})` : `(${events.filter(e => (e.category || "").toLowerCase() === cat.toLowerCase()).length})`}
                        </button>
                      ))}
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                      <Input
                        placeholder="Search events..."
                        value={eventSearch}
                        onChange={(e) => setEventSearch(e.target.value)}
                        className="pl-8 text-xs h-8 rounded-full"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                    {events
                      .filter(ev => {
                        const matchCat = eventCategoryFilter === "All" || (ev.category || "").toLowerCase() === eventCategoryFilter.toLowerCase();
                        const matchSearch = !eventSearch || (ev.title || "").toLowerCase().includes(eventSearch.toLowerCase()) || (ev.description || "").toLowerCase().includes(eventSearch.toLowerCase());
                        return matchCat && matchSearch;
                      })
                      .map((ev) => (
                        <div key={ev.id} className="bg-card border border-border rounded-2xl p-5 shadow-sm relative group/item hover:border-gold/60 transition duration-300 flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold text-gold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gold/10 border border-gold/20">
                                {ev.category || "Event"}
                              </span>
                              <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                                <Calendar className="h-3 w-3 text-gold" /> {ev.event_date}
                              </span>
                            </div>
                            <h4 className="font-display font-bold text-base text-primary leading-tight mt-1">{ev.title}</h4>
                            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{ev.description}</p>
                            <div className="flex flex-wrap gap-2 text-[10px] text-muted-foreground/80 pt-1">
                              {ev.event_time && <span>🕒 {ev.event_time}</span>}
                              {ev.venue && <span>📍 {ev.venue}</span>}
                            </div>
                          </div>
                          <div className="flex gap-2 justify-end pt-4 border-t border-border/50 mt-4 opacity-80 group-hover/item:opacity-100 transition-opacity">
                            <Button size="sm" variant="ghost" className="h-7 text-xs text-primary hover:bg-gold/20 gap-1 rounded-full px-2.5" onClick={() => startEditEvent(ev)}>
                              <Edit className="h-3 w-3" /> Edit
                            </Button>
                            <Button size="sm" variant="ghost" className="h-7 text-xs text-red-600 hover:bg-red-50 gap-1 rounded-full px-2.5" onClick={() => handleDelete("events", ev.id, ev.title)}>
                              <Trash2 className="h-3 w-3" /> Delete
                            </Button>
                          </div>
                        </div>
                      ))}
                    {events.length === 0 && (
                      <div className="col-span-full text-center text-muted-foreground py-16">
                        No events logged. Click 'Add Campus Event' to schedule!
                      </div>
                    )}
                  </div>
                </div>
              )}

              {editorPage === "teachers" && (
                <div className="space-y-6 text-left animate-fade-in">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-border pb-4 gap-4">
                    <div>
                      <h3 className="font-display text-xl font-bold text-primary flex items-center gap-2">
                        <Users className="h-5 w-5 text-gold" /> Faculty & Staff Directory
                      </h3>
                      <p className="text-xs text-muted-foreground">Manage faculty profiles, qualifications, subject streams, and bios (/teachers).</p>
                    </div>
                    <Button onClick={() => { setEditItem(null); setTeacherForm({ name: "", designation: "", subject: "Mathematics", qualification: "", experience: "", description: "", image: "" }); setActiveDialog("teacher"); }} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5 text-xs">
                      <Plus className="h-4 w-4" /> Add Educator Profile
                    </Button>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 w-full sm:w-auto">
                      {[{ value: "All", label: "All" }, ...TEACHER_DEPARTMENTS].map((dept) => (
                        <button
                          key={dept.value}
                          onClick={() => setTeacherDeptFilter(dept.value)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold tracking-wide transition-all whitespace-nowrap ${
                            teacherDeptFilter === dept.value ? "bg-primary text-white shadow-sm" : "bg-muted text-muted-foreground hover:bg-muted/80"
                          }`}
                        >
                          {dept.label}
                        </button>
                      ))}
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                      <Input
                        placeholder="Search educator..."
                        value={teacherSearch}
                        onChange={(e) => setTeacherSearch(e.target.value)}
                        className="pl-8 text-xs h-8 rounded-full"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                    {teachers
                      .filter(teach => {
                        let matchDept = true;
                        if (teacherDeptFilter !== "All") {
                          matchDept = normalizeDepartmentValue(teach.subject).toLowerCase() === teacherDeptFilter.toLowerCase();
                        }
                        const matchSearch = !teacherSearch || (teach.name || "").toLowerCase().includes(teacherSearch.toLowerCase()) || (teach.subject || "").toLowerCase().includes(teacherSearch.toLowerCase()) || (teach.designation || "").toLowerCase().includes(teacherSearch.toLowerCase());
                        return matchDept && matchSearch;
                      })
                      .map((teach) => (
                        <div key={teach.id} className="bg-card border border-border rounded-2xl p-5 shadow-sm relative group/item hover:border-gold/60 transition duration-300 flex flex-col justify-between">
                          <div className="space-y-3">
                            <div className="flex items-start gap-3">
                              {teach.image ? (
                                <div className="h-14 w-14 rounded-2xl shrink-0 bg-cover bg-center border border-border shadow-sm" style={{ backgroundImage: `url(${resolveGalleryImageSrc(teach.image)})` }} />
                              ) : (
                                <div className="h-14 w-14 rounded-2xl shrink-0 bg-gold/15 border border-gold/30 flex items-center justify-center text-primary font-bold text-lg">
                                  {teach.name.charAt(0)}
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <span className="text-[9px] uppercase tracking-wider font-bold text-gold px-2 py-0.5 rounded-full bg-gold/10 inline-block mb-1">
                                  {teach.subject || "General"}
                                </span>
                                <h4 className="font-display font-bold text-base text-primary truncate leading-tight">{teach.name}</h4>
                                <p className="text-xs font-medium text-muted-foreground truncate">{teach.designation}</p>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5 text-[10px]">
                              {teach.qualification && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-100 text-emerald-800 font-medium">
                                  <GraduationCap className="h-3 w-3 shrink-0" />
                                  <span>{teach.qualification}</span>
                                </span>
                              )}
                              {teach.experience && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-100 text-amber-800 font-medium">
                                  <Clock className="h-3 w-3 shrink-0" />
                                  <span>{teach.experience}</span>
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">{teach.description}</p>
                          </div>

                          <div className="flex gap-2 justify-end pt-4 border-t border-border/50 mt-4 opacity-80 group-hover/item:opacity-100 transition-opacity">
                            <Button size="sm" variant="ghost" className="h-7 text-xs text-primary hover:bg-gold/20 gap-1 rounded-full px-2.5" onClick={() => startEditTeacher(teach)}>
                              <Edit className="h-3 w-3" /> Edit
                            </Button>
                            <Button size="sm" variant="ghost" className="h-7 text-xs text-red-600 hover:bg-red-50 gap-1 rounded-full px-2.5" onClick={() => handleDelete("teachers", teach.id, teach.name)}>
                              <Trash2 className="h-3 w-3" /> Delete
                            </Button>
                          </div>
                        </div>
                      ))}
                    {teachers.length === 0 && (
                      <div className="col-span-full text-center text-muted-foreground py-16">
                        No faculty profiles registered yet. Click 'Add Educator Profile' to populate!
                      </div>
                    )}
                  </div>
                </div>
              )}

              {editorPage === "gallery" && (
                <div className="space-y-6 text-left animate-fade-in">
                  <div className="flex justify-between items-center border-b border-border pb-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-primary">Media Photo Gallery</h3>
                      <p className="text-xs text-muted-foreground">Grid layout displays images with equal margins and clean alignment.</p>
                    </div>
                    <Button onClick={() => { setEditItem(null); setGalleryForm({ title: "", description: "", category: "Events", image: "" }); setActiveDialog("gallery"); }} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5">
                      <Plus className="h-4.5 w-4.5" /> Upload to Gallery
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 pt-4">
                    {galleryImages.map((img) => (
                      <div key={img.id} className="relative rounded-2xl overflow-hidden border border-border group/photo bg-card shadow-sm hover:shadow-elegant transition duration-300">
                        <div className="aspect-[4/3] w-full bg-cover bg-center" style={{ backgroundImage: `url(${img.image})` }} />
                        <div className="p-4 bg-card">
                          <span className="text-[9px] uppercase font-bold text-gold tracking-wide">{img.category}</span>
                          <h4 className="font-display font-bold text-sm text-primary truncate mt-0.5">{img.title}</h4>
                          <p className="text-[11px] text-muted-foreground mt-1 truncate">{img.description}</p>
                        </div>
                        
                        {/* Hover controls overlay */}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/photo:opacity-100 transition-opacity flex items-center justify-center gap-3">
                          <Button size="sm" variant="secondary" className="rounded-full font-bold text-xs gap-1" onClick={() => startEditGallery(img)}>
                            <Edit className="h-3.5 w-3.5" /> Edit
                          </Button>
                          <Button size="sm" variant="destructive" className="rounded-full font-bold text-xs gap-1" onClick={() => handleDelete("gallery-images", img.id, img.title)}>
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                    {galleryImages.length === 0 && (
                      <div className="col-span-full text-center text-muted-foreground py-16">
                        No gallery images uploaded. Start adding some now!
                      </div>
                    )}
                  </div>
                </div>
              )}

              {editorPage === "board-toppers" && (
                <AchievementListManager
                  mode="board_topper"
                  layout="cards"
                  allAchievements={bestStudents}
                  onAddBoardTopper={startAddBoardTopper}
                  onEdit={handleEditAchievement}
                  onDelete={handleDeleteAchievement}
                  onReorder={handleReorderAchievement}
                />
              )}

              {editorPage === "students" && (
                <AchievementListManager
                  mode="students_combined"
                  layout="cards"
                  allAchievements={bestStudents}
                  onAddBestStudent={startAddBestStudent}
                  onAddSports={startAddSportsAchievement}
                  onEdit={handleEditAchievement}
                  onDelete={handleDeleteAchievement}
                  onReorder={handleReorderAchievement}
                />
              )}

              {editorPage === "uniform" && (
                <div className="space-y-6 text-left animate-fade-in">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-border pb-4 gap-4">
                    <div>
                      <h3 className="font-display text-xl font-bold text-primary flex items-center gap-2">
                        <Shirt className="h-5 w-5 text-gold" /> School Uniform Standards
                      </h3>
                      <p className="text-xs text-muted-foreground">Manage uniform guidelines, boys/girls dress codes, and sports uniforms (/students/school-uniform).</p>
                    </div>
                    <Button onClick={() => { setEditItem(null); setUniformForm({ section: "", boys_uniform: "", girls_uniform: "" }); setActiveDialog("uniform"); }} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5 text-xs">
                      <Plus className="h-4 w-4" /> Add Uniform Rule
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    {uniforms.map((uni) => (
                      <div key={uni.id} className="bg-card border border-border rounded-2xl p-6 shadow-sm relative group/item hover:border-gold/60 transition duration-300 flex flex-col justify-between">
                        <div>
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary font-bold text-xs uppercase tracking-wider mb-3">
                            <Shirt className="h-3.5 w-3.5 text-gold" /> {uni.section}
                          </div>
                          <div className="space-y-3 text-xs text-muted-foreground">
                            <div className="p-3 rounded-xl bg-muted/40 border border-border/50">
                              <p className="font-bold text-foreground text-xs mb-1 flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-blue-500" /> Boys Uniform:
                              </p>
                              <p className="leading-relaxed">{uni.boys_uniform}</p>
                            </div>
                            <div className="p-3 rounded-xl bg-muted/40 border border-border/50">
                              <p className="font-bold text-foreground text-xs mb-1 flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-pink-500" /> Girls Uniform:
                              </p>
                              <p className="leading-relaxed">{uni.girls_uniform}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2 justify-end pt-4 border-t border-border/50 mt-4 opacity-80 group-hover/item:opacity-100 transition-opacity">
                          <Button size="sm" variant="ghost" className="h-7 text-xs text-primary hover:bg-gold/20 gap-1 rounded-full px-2.5" onClick={() => startEditUniform(uni)}>
                            <Edit className="h-3 w-3" /> Edit
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs text-red-600 hover:bg-red-50 gap-1 rounded-full px-2.5" onClick={() => handleDelete("school-uniforms", uni.id, uni.section)}>
                            <Trash2 className="h-3 w-3" /> Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                    {uniforms.length === 0 && (
                      <div className="col-span-full text-center text-muted-foreground py-16">
                        No school uniform guidelines uploaded yet. Click 'Add Uniform Rule' to begin!
                      </div>
                    )}
                  </div>
                </div>
              )}

              {editorPage === "houses" && (
                <div className="space-y-6 text-left animate-fade-in">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-border pb-4 gap-4">
                    <div>
                      <h3 className="font-display text-xl font-bold text-primary flex items-center gap-2">
                        <Flag className="h-5 w-5 text-gold" /> School House System
                      </h3>
                      <p className="text-xs text-muted-foreground">Manage house mottos, color codes, scoreboard points, and assigned student captains (/students/houses).</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button onClick={() => startAddLeader(houseWingFilter === "secondary" ? "Secondary" : "Primary")} variant="outline" className="rounded-full border-gold/50 text-primary font-bold hover:bg-gold/10 gap-1.5 text-xs">
                        <UserCheck className="h-3.5 w-3.5 text-gold" /> Add Student Leader
                      </Button>
                      <Button onClick={startAddHouse} className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5 text-xs">
                        <Plus className="h-4 w-4" /> Add House
                      </Button>
                    </div>
                  </div>

                  {/* Wing Filter Dropdown */}
                  <div className="flex flex-wrap items-center gap-3">
                    <Select value={houseWingFilter} onValueChange={(val) => setHouseWingFilter(val as "all" | "primary" | "secondary")}>
                      <SelectTrigger className="w-[260px] h-9 rounded-full bg-background text-xs font-semibold">
                        <SelectValue placeholder="Filter Wing" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Houses ({houses.length} Houses)</SelectItem>
                        <SelectItem value="primary">Primary Wing (Classes I – V)</SelectItem>
                        <SelectItem value="secondary">Secondary Wing (Classes VI – XII)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-2">
                    {houses
                      .filter(house => {
                        const n = (house.name || "").toLowerCase();
                        if (houseWingFilter === "primary") return ["galilee", "zion", "judah", "bethel"].some(w => n.includes(w));
                        if (houseWingFilter === "secondary") return ["st. matthew", "st. mark", "st. luke", "st. john", "matthew", "mark", "luke", "john"].some(w => n.includes(w));
                        return true;
                      })
                      .map((house) => {
                        const isPrimary = ["galilee", "zion", "judah", "bethel"].some(w => (house.name || "").toLowerCase().includes(w));
                        return (
                          <div key={house.id} className="bg-card border border-border rounded-2xl p-5 text-center shadow-sm relative group/item hover:border-gold/60 transition duration-300 flex flex-col justify-between">
                            <div>
                              <div className="flex justify-between items-center mb-3">
                                <span className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-full ${isPrimary ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"}`}>
                                  {isPrimary ? "Primary House" : "Secondary House"}
                                </span>
                                <div className="text-xs font-bold text-gold flex items-center gap-1">
                                  🏆 {house.points || 0} pts
                                </div>
                              </div>
                              <div className="flex justify-center mb-3">
                                <div className={`h-14 w-14 rounded-full ${house.color_code || 'bg-slate-400'} flex items-center justify-center shadow-md text-white font-bold text-xl ring-4 ring-white/10`}>
                                  {house.name.charAt(0)}
                                </div>
                              </div>
                              <h4 className="font-display font-bold text-base text-primary mb-1">{house.name}</h4>
                              <p className="text-[10px] uppercase tracking-wider text-gold font-bold mb-1.5">"{house.motto}"</p>
                              {house.values && (
                                <p className="text-[10px] font-semibold text-primary/80 bg-gold/10 rounded-lg px-2 py-1 mb-2">
                                  {house.values}
                                </p>
                              )}
                              <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 mb-3">{house.description}</p>

                              {(house.captain || house.viceCaptain) && (
                                <div className="p-2.5 rounded-xl bg-muted/50 border border-border/60 text-left text-[11px] space-y-1 mb-3">
                                  <span className="text-[9px] uppercase font-bold tracking-wider text-gold block">Elected House Leadership</span>
                                  {house.captain && (
                                    <div className="flex justify-between items-center text-foreground font-semibold">
                                      <span>Captain: {house.captain}</span>
                                      <span className="text-[10px] text-muted-foreground">{house.captainClass || "Std V"}</span>
                                    </div>
                                  )}
                                  {house.viceCaptain && (
                                    <div className="flex justify-between items-center text-foreground font-semibold">
                                      <span>Vice Captain: {house.viceCaptain}</span>
                                      <span className="text-[10px] text-muted-foreground">{house.viceCaptainClass || "Std V"}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="flex gap-1.5 justify-center pt-3 border-t border-border/50 opacity-80 group-hover/item:opacity-100 transition-opacity">
                              <Button size="sm" variant="ghost" className="h-7 text-xs text-primary hover:bg-gold/20 gap-1 rounded-full px-2" onClick={() => startEditHouse(house)}>
                                <Edit className="h-3 w-3" /> Edit
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 text-xs text-red-600 hover:bg-red-50 gap-1 rounded-full px-2" onClick={() => handleDelete("student-houses", house.id, house.name)}>
                                <Trash2 className="h-3 w-3" /> Delete
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    {houses.length === 0 && (
                      <div className="col-span-full text-center text-muted-foreground py-16">
                        No houses seeded. Click 'Add House' to populate.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {editorPage === "leaders" && (() => {
                const primaryLeaders = leaders.filter(l => (l.wing || inferWing(l.grade, l.role)) === "Primary");
                const secondaryLeaders = leaders.filter(l => (l.wing || inferWing(l.grade, l.role)) === "Secondary");

                const filterLeaders = (list: any[]) => {
                  if (!leaderSearch.trim()) return list;
                  const s = leaderSearch.toLowerCase();
                  return list.filter(l => 
                    (l.name || "").toLowerCase().includes(s) ||
                    (l.role || "").toLowerCase().includes(s) ||
                    (l.grade || "").toLowerCase().includes(s) ||
                    (l.house || "").toLowerCase().includes(s) ||
                    (l.duties || "").toLowerCase().includes(s)
                  );
                };

                const primaryFiltered = filterLeaders(primaryLeaders);
                const secondaryFiltered = filterLeaders(secondaryLeaders);

                return (
                  <div className="space-y-8 text-left animate-fade-in">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-border pb-4 gap-4">
                      <div>
                        <h3 className="font-display text-xl font-bold text-primary flex items-center gap-2">
                          <GraduationCap className="h-5 w-5 text-gold" /> Student Council & Leaders Directory
                        </h3>
                        <p className="text-xs text-muted-foreground">Manage council leaders, house captains, and prefects. Separated by Primary & Senior wings (/students/student-leaders).</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button 
                          onClick={() => { 
                            setEditItem(null); 
                            setLeaderForm({ role: "", name: "", grade: "", wing: "Primary", house: "", duties: "" }); 
                            setActiveDialog("leader"); 
                          }} 
                          className="rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5 text-xs"
                        >
                          <Plus className="h-4 w-4" /> Add Student Leader
                        </Button>
                      </div>
                    </div>

                    {/* Wing Filter Switcher & Search Bar */}
                    <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                      <div className="flex items-center gap-2 overflow-x-auto pb-1 w-full sm:w-auto">
                        <button
                          onClick={() => setLeaderWingTab("all")}
                          className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all whitespace-nowrap ${
                            leaderWingTab === "all" ? "bg-primary text-white shadow-sm" : "bg-muted text-muted-foreground hover:bg-muted/80"
                          }`}
                        >
                          All Leaders ({leaders.length})
                        </button>
                        <button
                          onClick={() => setLeaderWingTab("primary")}
                          className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all whitespace-nowrap ${
                            leaderWingTab === "primary" ? "bg-emerald-700 text-white shadow-sm" : "bg-muted text-muted-foreground hover:bg-muted/80"
                          }`}
                        >
                          Primary Wing (Classes I – V) ({primaryLeaders.length})
                        </button>
                        <button
                          onClick={() => setLeaderWingTab("secondary")}
                          className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all whitespace-nowrap ${
                            leaderWingTab === "secondary" ? "bg-navy-deep text-white shadow-sm" : "bg-muted text-muted-foreground hover:bg-muted/80"
                          }`}
                        >
                          Secondary / Senior Wing (Classes VI – XII) ({secondaryLeaders.length})
                        </button>
                      </div>
                      <div className="relative w-full sm:w-64">
                        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                          placeholder="Search student leader..."
                          value={leaderSearch}
                          onChange={(e) => setLeaderSearch(e.target.value)}
                          className="pl-8 text-xs h-8 rounded-full"
                        />
                      </div>
                    </div>

                    {/* Section 1: Primary Wing Student Leaders */}
                    {(leaderWingTab === "all" || leaderWingTab === "primary") && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-border/80 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
                            <h4 className="font-display text-base font-bold text-primary">
                              Primary Wing Student Leaders (Classes I – V)
                            </h4>
                          </div>
                          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                            {primaryFiltered.length} Nominees
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                          {primaryFiltered.map((lead) => (
                            <div key={lead.id} className="bg-card border border-emerald-600/20 rounded-2xl p-5 shadow-sm relative group/item hover:border-gold/60 transition duration-300 flex flex-col justify-between">
                              <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[9px] uppercase tracking-wider font-bold text-gold px-2 py-0.5 rounded-full bg-gold/10 border border-gold/20">
                                    {lead.role}
                                  </span>
                                  {lead.house && (
                                    <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full">
                                      🏠 {lead.house}
                                    </span>
                                  )}
                                </div>
                                <h4 className="font-display font-bold text-base text-primary leading-tight mt-1">{lead.name}</h4>
                                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                                  <span className="px-2 py-0.5 rounded bg-muted text-[11px] font-semibold">{lead.grade}</span>
                                  <span className="text-[10px] text-emerald-600 font-semibold uppercase">Primary Wing</span>
                                </div>
                                {lead.duties && (
                                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed pt-1">
                                    {lead.duties}
                                  </p>
                                )}
                              </div>
                              <div className="flex gap-2 justify-end pt-3 border-t border-border/50 mt-4 opacity-80 group-hover/item:opacity-100 transition-opacity">
                                <Button size="sm" variant="ghost" className="h-7 text-xs text-primary hover:bg-gold/20 gap-1 rounded-full px-2" onClick={() => startEditLeader(lead)}>
                                  <Edit className="h-3 w-3" /> Edit
                                </Button>
                                <Button size="sm" variant="ghost" className="h-7 text-xs text-red-600 hover:bg-red-50 gap-1 rounded-full px-2" onClick={() => handleDelete("student-leaders", lead.id, lead.name)}>
                                  <Trash2 className="h-3 w-3" /> Delete
                                </Button>
                              </div>
                            </div>
                          ))}
                          {primaryFiltered.length === 0 && (
                            <div className="col-span-full text-center text-muted-foreground py-10 bg-muted/10 rounded-2xl border border-dashed border-border">
                              No primary student leaders match the search criteria. Click 'Add Student Leader' to nominate!
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Section 2: Secondary / Senior Wing Student Leaders */}
                    {(leaderWingTab === "all" || leaderWingTab === "secondary") && (
                      <div className="space-y-4 pt-4">
                        <div className="flex items-center justify-between border-b border-border/80 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-full bg-navy-deep animate-pulse" />
                            <h4 className="font-display text-base font-bold text-primary">
                              Secondary & Senior Wing Student Leaders (Classes VI – XII)
                            </h4>
                          </div>
                          <span className="text-xs font-semibold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/20">
                            {secondaryFiltered.length} Nominees
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                          {secondaryFiltered.map((lead) => (
                            <div key={lead.id} className="bg-card border border-primary/20 rounded-2xl p-5 shadow-sm relative group/item hover:border-gold/60 transition duration-300 flex flex-col justify-between">
                              <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[9px] uppercase tracking-wider font-bold text-gold px-2 py-0.5 rounded-full bg-gold/10 border border-gold/20">
                                    {lead.role}
                                  </span>
                                  {lead.house && (
                                    <span className="text-[10px] font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-full">
                                      🏠 {lead.house}
                                    </span>
                                  )}
                                </div>
                                <h4 className="font-display font-bold text-base text-primary leading-tight mt-1">{lead.name}</h4>
                                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                                  <span className="px-2 py-0.5 rounded bg-muted text-[11px] font-semibold">{lead.grade}</span>
                                  <span className="text-[10px] text-blue-600 font-semibold uppercase">Senior Wing</span>
                                </div>
                                {lead.duties && (
                                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed pt-1">
                                    {lead.duties}
                                  </p>
                                )}
                              </div>
                              <div className="flex gap-2 justify-end pt-3 border-t border-border/50 mt-4 opacity-80 group-hover/item:opacity-100 transition-opacity">
                                <Button size="sm" variant="ghost" className="h-7 text-xs text-primary hover:bg-gold/20 gap-1 rounded-full px-2" onClick={() => startEditLeader(lead)}>
                                  <Edit className="h-3 w-3" /> Edit
                                </Button>
                                <Button size="sm" variant="ghost" className="h-7 text-xs text-red-600 hover:bg-red-50 gap-1 rounded-full px-2" onClick={() => handleDelete("student-leaders", lead.id, lead.name)}>
                                  <Trash2 className="h-3 w-3" /> Delete
                                </Button>
                              </div>
                            </div>
                          ))}
                          {secondaryFiltered.length === 0 && (
                            <div className="col-span-full text-center text-muted-foreground py-10 bg-muted/10 rounded-2xl border border-dashed border-border">
                              No senior student leaders match the search criteria. Click 'Add Student Leader' to nominate!
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* About School Page Editor & Preview */}
              {editorPage === "about-school" && activePageData && (
                <div className="space-y-8 animate-fade-in text-left">
                  <div className="border border-border rounded-3xl p-6 bg-[#f7faf8] relative">
                    <span className="absolute -top-3 left-6 px-3 py-0.5 bg-primary text-primary-foreground text-[10px] uppercase font-bold rounded-full">
                      Live Visual Mockup
                    </span>
                    
                    {/* Header Mock */}
                    <div className="bg-[#05140b] text-white p-8 rounded-2xl relative overflow-hidden mb-6 mt-2">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-[#d4af37]/10 rounded-full blur-2xl"></div>
                      <span className="text-[10px] uppercase text-[#d4af37] tracking-wider font-semibold">Introduction & Legacy</span>
                      <h1 className="font-serif text-3xl font-bold mt-1 text-white">{pageEditorForm.hero_title || "About our School"}</h1>
                      <p className="text-xs text-white/80 font-light mt-2 max-w-xl">{pageEditorForm.hero_subtitle}</p>
                    </div>

                    {/* Content Mock */}
                    <div className="space-y-4 text-xs font-light text-[#6c8274] leading-relaxed max-w-3xl">
                      <p className="border-l-2 border-primary pl-3 py-0.5 font-semibold text-[#0a2b18] text-sm">School Introduction</p>
                      <p className="bg-white p-4 rounded-2xl shadow-sm border border-border/60 whitespace-pre-wrap">{pageEditorForm.content_blocks?.p1}</p>
                      <p className="bg-white p-4 rounded-2xl shadow-sm border border-border/60 whitespace-pre-wrap">{pageEditorForm.content_blocks?.p2}</p>
                      <p className="bg-white p-4 rounded-2xl shadow-sm border border-border/60 whitespace-pre-wrap">{pageEditorForm.content_blocks?.p3}</p>
                    </div>
                  </div>

                  {/* Form Editor */}
                  <form onSubmit={handlePageUpdateSubmit} className="space-y-6 bg-card border border-border/80 rounded-3xl p-6 shadow-sm">
                    <h3 className="font-display text-base font-bold text-primary border-b border-border pb-3 flex items-center gap-2">
                      <Sparkles className="h-4.5 w-4.5 text-gold" /> Page Editor & SEO Settings
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Page Title</Label>
                        <Input value={pageEditorForm.title} onChange={e => setPageEditorForm(prev => ({ ...prev, title: e.target.value }))} required />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Hero Title</Label>
                        <Input value={pageEditorForm.hero_title} onChange={e => setPageEditorForm(prev => ({ ...prev, hero_title: e.target.value }))} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs uppercase text-muted-foreground font-semibold">Hero Subtitle</Label>
                      <Input value={pageEditorForm.hero_subtitle} onChange={e => setPageEditorForm(prev => ({ ...prev, hero_subtitle: e.target.value }))} />
                    </div>

                    <div className="space-y-4 pt-2 border-t border-border">
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Paragraph 1 (Main Intro)</Label>
                        <Textarea rows={4} value={pageEditorForm.content_blocks?.p1 || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, p1: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Paragraph 2 (Governance / Values)</Label>
                        <Textarea rows={4} value={pageEditorForm.content_blocks?.p2 || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, p2: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Paragraph 3 (Campus Facilities / Conclusion)</Label>
                        <Textarea rows={4} value={pageEditorForm.content_blocks?.p3 || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, p3: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border">
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">SEO Title Tag</Label>
                        <Input value={pageEditorForm.seo_title} onChange={e => setPageEditorForm(prev => ({ ...prev, seo_title: e.target.value }))} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">SEO Meta Description</Label>
                        <Input value={pageEditorForm.seo_description} onChange={e => setPageEditorForm(prev => ({ ...prev, seo_description: e.target.value }))} />
                      </div>
                    </div>

                    <div className="flex justify-end pt-3">
                      <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">
                        Publish Changes Live
                      </Button>
                    </div>
                  </form>
                </div>
              )}

              {/* Chairman Message Page Editor & Preview */}
              {editorPage === "founder-message" && activePageData && (
                <div className="space-y-8 animate-fade-in text-left">
                  <div className="border border-border rounded-3xl p-6 bg-[#f7faf8] relative">
                    <span className="absolute -top-3 left-6 px-3 py-0.5 bg-primary text-primary-foreground text-[10px] uppercase font-bold rounded-full">
                      Live Visual Mockup
                    </span>
                    
                    {/* Header Mock */}
                    <div className="bg-[#05140b] text-white p-8 rounded-2xl relative overflow-hidden mb-6 mt-2">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-[#d4af37]/10 rounded-full blur-2xl"></div>
                      <span className="text-[10px] uppercase text-[#d4af37] tracking-wider font-semibold">Chairman</span>
                      <h1 className="font-serif text-3xl font-bold mt-1 text-white">{pageEditorForm.hero_title || "Rev. Fr. Anton Cruz"}</h1>
                      <p className="text-xs text-white/80 font-light mt-2 max-w-xl">{pageEditorForm.hero_subtitle}</p>
                    </div>

                    {/* Content Mock */}
                    <div className="bg-white p-6 rounded-2xl border border-border shadow-sm max-w-3xl space-y-6">
                      <div className="border-b border-border pb-4">
                        <h4 className="font-serif text-xl text-[#0a2b18] mb-1 font-semibold">{pageEditorForm.content_blocks?.name || "Rev. Fr. Anton Cruz"}</h4>
                        <p className="text-[10px] text-gold font-bold uppercase tracking-wider">{pageEditorForm.content_blocks?.designation || "Founder & Chairman"} · {pageEditorForm.content_blocks?.serving_since}</p>
                      </div>
                      
                      <p className="text-sm font-light text-[#4a5568] leading-relaxed italic border-l-2 border-gold pl-4 py-1">{pageEditorForm.content_blocks?.intro}</p>
                      
                      <div className="py-6 border-y border-border/60 text-center">
                        <p className="font-serif text-lg italic text-[#0a2b18] font-bold">"{pageEditorForm.content_blocks?.quote}"</p>
                      </div>

                      <div className="space-y-4 text-xs font-light text-[#2d3748] leading-relaxed">
                        <p className="font-bold text-sm text-[#0a2b18]">{pageEditorForm.content_blocks?.message_title}</p>
                        <p className="whitespace-pre-wrap">{pageEditorForm.content_blocks?.message_p1}</p>
                        <p className="whitespace-pre-wrap">{pageEditorForm.content_blocks?.message_p2}</p>
                      </div>
                    </div>
                  </div>

                  {/* Form Editor */}
                  <form onSubmit={handlePageUpdateSubmit} className="space-y-6 bg-card border border-border/80 rounded-3xl p-6 shadow-sm">
                    <h3 className="font-display text-base font-bold text-primary border-b border-border pb-3 flex items-center gap-2">
                      <Sparkles className="h-4.5 w-4.5 text-gold" /> Page Editor & SEO Settings
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Page Title</Label>
                        <Input value={pageEditorForm.title} onChange={e => setPageEditorForm(prev => ({ ...prev, title: e.target.value }))} required />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Hero Title</Label>
                        <Input value={pageEditorForm.hero_title} onChange={e => setPageEditorForm(prev => ({ ...prev, hero_title: e.target.value }))} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs uppercase text-muted-foreground font-semibold">Hero Subtitle</Label>
                      <Input value={pageEditorForm.hero_subtitle} onChange={e => setPageEditorForm(prev => ({ ...prev, hero_subtitle: e.target.value }))} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-border">
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Founder Full Name</Label>
                        <Input value={pageEditorForm.content_blocks?.name || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, name: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Designation Title</Label>
                        <Input value={pageEditorForm.content_blocks?.designation || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, designation: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Serving Since Text</Label>
                        <Input value={pageEditorForm.content_blocks?.serving_since || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, serving_since: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs uppercase text-muted-foreground font-semibold">Founder Profile Intro text</Label>
                      <Textarea rows={3} value={pageEditorForm.content_blocks?.intro || ""} onChange={e => {
                        const blocks = { ...pageEditorForm.content_blocks, intro: e.target.value };
                        setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                      }} required />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs uppercase text-muted-foreground font-semibold">Highlighted Vision Quote</Label>
                      <Input value={pageEditorForm.content_blocks?.quote || ""} onChange={e => {
                        const blocks = { ...pageEditorForm.content_blocks, quote: e.target.value };
                        setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                      }} required />
                    </div>

                    <div className="space-y-4 pt-2 border-t border-border">
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Letter Heading / Title</Label>
                        <Input value={pageEditorForm.content_blocks?.message_title || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, message_title: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Message Paragraph 1</Label>
                        <Textarea rows={5} value={pageEditorForm.content_blocks?.message_p1 || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, message_p1: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Message Paragraph 2</Label>
                        <Textarea rows={5} value={pageEditorForm.content_blocks?.message_p2 || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, message_p2: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border">
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">SEO Title Tag</Label>
                        <Input value={pageEditorForm.seo_title} onChange={e => setPageEditorForm(prev => ({ ...prev, seo_title: e.target.value }))} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">SEO Meta Description</Label>
                        <Input value={pageEditorForm.seo_description} onChange={e => setPageEditorForm(prev => ({ ...prev, seo_description: e.target.value }))} />
                      </div>
                    </div>

                    <div className="flex justify-end pt-3">
                      <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">
                        Publish Changes Live
                      </Button>
                    </div>
                  </form>
                </div>
              )}

              {/* Correspondent Message Page Editor & Preview */}
              {editorPage === "correspondent-message" && activePageData && (
                <div className="space-y-8 animate-fade-in text-left">
                  <div className="border border-border rounded-3xl p-6 bg-[#f7faf8] relative">
                    <span className="absolute -top-3 left-6 px-3 py-0.5 bg-primary text-primary-foreground text-[10px] uppercase font-bold rounded-full">
                      Live Visual Mockup
                    </span>
                    
                    {/* Header Mock */}
                    <div className="bg-[#05140b] text-white p-8 rounded-2xl relative overflow-hidden mb-6 mt-2">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-[#d4af37]/10 rounded-full blur-2xl"></div>
                      <span className="text-[10px] uppercase text-[#d4af37] tracking-wider font-semibold">Correspondent</span>
                      <h1 className="font-serif text-3xl font-bold mt-1 text-white">{pageEditorForm.hero_title || "Mr. J. Jeyakumar"}</h1>
                      <p className="text-xs text-white/80 font-light mt-2 max-w-xl">{pageEditorForm.hero_subtitle}</p>
                    </div>

                    {/* Content Mock */}
                    <div className="bg-white p-6 rounded-2xl border border-border shadow-sm max-w-3xl space-y-6">
                      <div className="border-b border-border pb-4">
                        <h4 className="font-serif text-xl text-[#0a2b18] mb-1 font-semibold">{pageEditorForm.content_blocks?.name || "Mr. J. Jeyakumar"}</h4>
                        <p className="text-[10px] text-gold font-bold uppercase tracking-wider">{pageEditorForm.content_blocks?.designation || "Correspondent"}</p>
                      </div>
                      
                      <p className="text-sm font-light text-[#4a5568] leading-relaxed italic border-l-2 border-gold pl-4 py-1">{pageEditorForm.content_blocks?.intro}</p>

                      <div className="space-y-4 text-xs font-light text-[#2d3748] leading-relaxed border-t border-border pt-4">
                        <p className="whitespace-pre-wrap">{pageEditorForm.content_blocks?.message_p1}</p>
                        <p className="whitespace-pre-wrap">{pageEditorForm.content_blocks?.message_p2}</p>
                      </div>
                    </div>
                  </div>

                  {/* Form Editor */}
                  <form onSubmit={handlePageUpdateSubmit} className="space-y-6 bg-card border border-border/80 rounded-3xl p-6 shadow-sm">
                    <h3 className="font-display text-base font-bold text-primary border-b border-border pb-3 flex items-center gap-2">
                      <Sparkles className="h-4.5 w-4.5 text-gold" /> Page Editor & SEO Settings
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Page Title</Label>
                        <Input value={pageEditorForm.title} onChange={e => setPageEditorForm(prev => ({ ...prev, title: e.target.value }))} required />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Hero Title</Label>
                        <Input value={pageEditorForm.hero_title} onChange={e => setPageEditorForm(prev => ({ ...prev, hero_title: e.target.value }))} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs uppercase text-muted-foreground font-semibold">Hero Subtitle</Label>
                      <Input value={pageEditorForm.hero_subtitle} onChange={e => setPageEditorForm(prev => ({ ...prev, hero_subtitle: e.target.value }))} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border">
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Correspondent Name</Label>
                        <Input value={pageEditorForm.content_blocks?.name || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, name: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Correspondent Designation / Credentials</Label>
                        <Input value={pageEditorForm.content_blocks?.designation || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, designation: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs uppercase text-muted-foreground font-semibold">Welcome / Intro paragraph</Label>
                      <Textarea rows={3} value={pageEditorForm.content_blocks?.intro || ""} onChange={e => {
                        const blocks = { ...pageEditorForm.content_blocks, intro: e.target.value };
                        setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                      }} required />
                    </div>

                    <div className="space-y-4 pt-2 border-t border-border">
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Message Paragraph 1</Label>
                        <Textarea rows={5} value={pageEditorForm.content_blocks?.message_p1 || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, message_p1: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Message Paragraph 2</Label>
                        <Textarea rows={5} value={pageEditorForm.content_blocks?.message_p2 || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, message_p2: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border">
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">SEO Title Tag</Label>
                        <Input value={pageEditorForm.seo_title} onChange={e => setPageEditorForm(prev => ({ ...prev, seo_title: e.target.value }))} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">SEO Meta Description</Label>
                        <Input value={pageEditorForm.seo_description} onChange={e => setPageEditorForm(prev => ({ ...prev, seo_description: e.target.value }))} />
                      </div>
                    </div>

                    <div className="flex justify-end pt-3">
                      <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">
                        Publish Changes Live
                      </Button>
                    </div>
                  </form>
                </div>
              )}

              {/* Principals Messages Page Editor & Preview */}
              {editorPage === "principal-message" && activePageData && (
                <div className="space-y-8 animate-fade-in text-left">
                  <div className="border border-border rounded-3xl p-6 bg-[#f7faf8] relative">
                    <span className="absolute -top-3 left-6 px-3 py-0.5 bg-primary text-primary-foreground text-[10px] uppercase font-bold rounded-full">
                      Live Visual Mockup
                    </span>
                    
                    {/* Header Mock */}
                    <div className="bg-[#05140b] text-white p-8 rounded-2xl relative overflow-hidden mb-6 mt-2">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-[#d4af37]/10 rounded-full blur-2xl"></div>
                      <span className="text-[10px] uppercase text-[#d4af37] tracking-wider font-semibold">Principals</span>
                      <h1 className="font-serif text-3xl font-bold mt-1 text-white">{pageEditorForm.hero_title || "Principal's Message"}</h1>
                      <p className="text-xs text-white/80 font-light mt-2 max-w-xl">{pageEditorForm.hero_subtitle}</p>
                    </div>

                    {/* Content Mock */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl text-xs font-light leading-relaxed text-[#6c8274]">
                      {/* Secondary HS Principal */}
                      <div className="bg-white p-5 rounded-2xl border border-[#d4af37]/30 shadow-sm space-y-3">
                        <h4 className="font-serif text-sm text-[#0a2b18] font-bold border-b pb-2">{pageEditorForm.content_blocks?.secondary_title}</h4>
                        <p className="whitespace-pre-wrap">{pageEditorForm.content_blocks?.secondary_message_p1}</p>
                        <p className="whitespace-pre-wrap">{pageEditorForm.content_blocks?.secondary_message_p2}</p>
                        <p className="whitespace-pre-wrap">{pageEditorForm.content_blocks?.secondary_message_p3}</p>
                      </div>

                      {/* Primary Principal */}
                      <div className="bg-white p-5 rounded-2xl border border-primary/30 shadow-sm space-y-3">
                        <h4 className="font-serif text-sm text-[#0a2b18] font-bold border-b pb-2">{pageEditorForm.content_blocks?.primary_title}</h4>
                        <p className="whitespace-pre-wrap">{pageEditorForm.content_blocks?.primary_message_p1}</p>
                        <p className="whitespace-pre-wrap">{pageEditorForm.content_blocks?.primary_message_p2}</p>
                        <p className="whitespace-pre-wrap">{pageEditorForm.content_blocks?.primary_message_p3}</p>
                      </div>
                    </div>
                  </div>

                  {/* Form Editor */}
                  <form onSubmit={handlePageUpdateSubmit} className="space-y-6 bg-card border border-border/80 rounded-3xl p-6 shadow-sm">
                    <h3 className="font-display text-base font-bold text-primary border-b border-border pb-3 flex items-center gap-2">
                      <Sparkles className="h-4.5 w-4.5 text-gold" /> Page Editor & SEO Settings
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Page Title</Label>
                        <Input value={pageEditorForm.title} onChange={e => setPageEditorForm(prev => ({ ...prev, title: e.target.value }))} required />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Hero Title</Label>
                        <Input value={pageEditorForm.hero_title} onChange={e => setPageEditorForm(prev => ({ ...prev, hero_title: e.target.value }))} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs uppercase text-muted-foreground font-semibold">Hero Subtitle</Label>
                      <Input value={pageEditorForm.hero_subtitle} onChange={e => setPageEditorForm(prev => ({ ...prev, hero_subtitle: e.target.value }))} />
                    </div>

                    {/* SECTION 1: HIGHER SECONDARY WING */}
                    <div className="space-y-4 pt-4 border-t border-[#d4af37]/30">
                      <h4 className="text-xs uppercase text-[#d4af37] font-bold tracking-wider">Higher Secondary Principal Section</h4>
                      
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">HS Principal Heading</Label>
                        <Input value={pageEditorForm.content_blocks?.secondary_title || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, secondary_title: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">HS Principal Message Paragraph 1</Label>
                        <Textarea rows={3} value={pageEditorForm.content_blocks?.secondary_message_p1 || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, secondary_message_p1: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">HS Principal Message Paragraph 2</Label>
                        <Textarea rows={3} value={pageEditorForm.content_blocks?.secondary_message_p2 || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, secondary_message_p2: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">HS Principal Message Paragraph 3</Label>
                        <Textarea rows={3} value={pageEditorForm.content_blocks?.secondary_message_p3 || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, secondary_message_p3: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>
                    </div>

                    {/* SECTION 2: PRIMARY WING */}
                    <div className="space-y-4 pt-4 border-t border-primary/30">
                      <h4 className="text-xs uppercase text-primary font-bold tracking-wider">Primary Wing Principal Section</h4>
                      
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Primary Principal Heading</Label>
                        <Input value={pageEditorForm.content_blocks?.primary_title || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, primary_title: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Primary Principal Message Paragraph 1</Label>
                        <Textarea rows={3} value={pageEditorForm.content_blocks?.primary_message_p1 || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, primary_message_p1: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Primary Principal Message Paragraph 2</Label>
                        <Textarea rows={3} value={pageEditorForm.content_blocks?.primary_message_p2 || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, primary_message_p2: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">Primary Principal Message Paragraph 3</Label>
                        <Textarea rows={3} value={pageEditorForm.content_blocks?.primary_message_p3 || ""} onChange={e => {
                          const blocks = { ...pageEditorForm.content_blocks, primary_message_p3: e.target.value };
                          setPageEditorForm(prev => ({ ...prev, content_blocks: blocks }));
                        }} required />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border">
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">SEO Title Tag</Label>
                        <Input value={pageEditorForm.seo_title} onChange={e => setPageEditorForm(prev => ({ ...prev, seo_title: e.target.value }))} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs uppercase text-muted-foreground font-semibold">SEO Meta Description</Label>
                        <Input value={pageEditorForm.seo_description} onChange={e => setPageEditorForm(prev => ({ ...prev, seo_description: e.target.value }))} />
                      </div>
                    </div>

                    <div className="flex justify-end pt-3">
                      <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">
                        Publish Changes Live
                      </Button>
                    </div>
                  </form>
                </div>
              )}

            </Card>
          </div>
        </div>
      </TabsContent>

      {/* TAB: SITE VISITOR & PAGE ANALYTICS */}
      <TabsContent value="site-analytics" className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-2xl font-bold text-primary flex items-center gap-2">
              <BarChart3 className="h-6 w-6 text-gold" /> Website Visitor &amp; Page Analytics
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Live traffic overview showing total visitors, daily visits, device breakdown, and the most visited pages across your school website.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={async () => {
              if (!token) return;
              try {
                const res = await fetch(`${API_BASE}/analytics/summary/`, {
                  headers: { Authorization: `Bearer ${token}` },
                });
                if (res.ok) {
                  setSiteAnalytics(await res.json());
                  toast.success("Analytics refreshed!");
                }
              } catch {
                toast.error("Failed to refresh analytics.");
              }
            }}
            className="rounded-full gap-1.5 text-xs font-bold"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh Stats
          </Button>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          <Card className="bg-card border border-border rounded-2xl shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-[11px] uppercase tracking-widest text-muted-foreground">Total Visits</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-display text-primary">{siteAnalytics?.total_visits ?? 0}</div>
              <p className="text-[11px] text-muted-foreground mt-1">All-time page views</p>
            </CardContent>
          </Card>
          <Card className="bg-card border border-border rounded-2xl shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-[11px] uppercase tracking-widest text-muted-foreground">Unique Visitors</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-display text-emerald-700">{siteAnalytics?.unique_visitors ?? 0}</div>
              <p className="text-[11px] text-muted-foreground mt-1">Distinct users/browsers</p>
            </CardContent>
          </Card>
          <Card className="bg-card border border-border rounded-2xl shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-[11px] uppercase tracking-widest text-muted-foreground">Today</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-display text-primary">{siteAnalytics?.today_visits ?? 0}</div>
              <p className="text-[11px] text-muted-foreground mt-1">Visits today (UTC)</p>
            </CardContent>
          </Card>
          <Card className="bg-card border border-border rounded-2xl shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-[11px] uppercase tracking-widest text-muted-foreground">Last 7 Days</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-display text-primary">{siteAnalytics?.last_7_days_visits ?? 0}</div>
              <p className="text-[11px] text-muted-foreground mt-1">Weekly page views</p>
            </CardContent>
          </Card>
          <Card className="bg-card border border-border rounded-2xl shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-[11px] uppercase tracking-widest text-muted-foreground">Last 30 Days</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-display text-primary">{siteAnalytics?.last_30_days_visits ?? 0}</div>
              <p className="text-[11px] text-muted-foreground mt-1">Monthly page views</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Most Visited Pages */}
          <Card className="lg:col-span-7 bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
            <div>
              <h4 className="font-display text-lg font-bold text-primary">Most Visited Pages</h4>
              <p className="text-xs text-muted-foreground">Top pages ranked by total visits and unique visitors.</p>
            </div>
            {siteAnalytics && siteAnalytics.top_pages.length > 0 ? (
              <div className="space-y-3">
                {siteAnalytics.top_pages.map((page, idx) => (
                  <div key={page.path} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-mono font-semibold text-foreground truncate">{page.path}</span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 text-xs">
                        <span className="font-bold text-primary">{page.visits} visits</span>
                        <span className="text-muted-foreground">({page.unique_visitors} unique)</span>
                        <span className="px-2 py-0.5 rounded-full bg-gold/15 text-primary font-bold text-[10px]">
                          {page.share_percent}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0a2b18] via-[#1b4d32] to-[#d4af37]"
                        style={{ width: `${Math.max(4, page.share_percent)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-sm text-muted-foreground bg-muted/10 rounded-2xl border border-dashed border-border">
                No page visits recorded yet. Public page views will appear here automatically.
              </div>
            )}
          </Card>

          {/* 14-Day Trend & Device Breakdown */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
              <div>
                <h4 className="font-display text-lg font-bold text-primary">Last 14 Days Traffic</h4>
                <p className="text-xs text-muted-foreground">Daily public page views over the past two weeks.</p>
              </div>
              {siteAnalytics && siteAnalytics.daily_visits.length > 0 ? (
                (() => {
                  const maxDaily = Math.max(1, ...siteAnalytics.daily_visits.map((d) => d.visits));
                  return (
                    <div className="flex items-end gap-1.5 h-36 pt-4">
                      {siteAnalytics.daily_visits.map((d) => {
                        const pct = Math.round((d.visits / maxDaily) * 100);
                        return (
                          <div
                            key={d.date}
                            title={`${d.date}: ${d.visits} visits (${d.unique_visitors} unique)`}
                            className="flex-1 flex flex-col items-center gap-1 h-full justify-end group"
                          >
                            <span className="text-[9px] font-bold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                              {d.visits}
                            </span>
                            <div
                              className="w-full rounded-t-md bg-gradient-to-t from-[#0a2b18] to-[#d4af37] min-h-[4px] transition-all"
                              style={{ height: `${Math.max(4, pct)}%` }}
                            />
                            <span className="text-[9px] text-muted-foreground">{d.date.slice(5)}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()
              ) : (
                <p className="text-xs text-muted-foreground">No daily trend data yet.</p>
              )}
            </Card>

            <Card className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
              <div>
                <h4 className="font-display text-lg font-bold text-primary">Device Breakdown</h4>
                <p className="text-xs text-muted-foreground">Visitors by Desktop, Mobile, and Tablet.</p>
              </div>
              {siteAnalytics && siteAnalytics.device_breakdown.length > 0 ? (
                <div className="space-y-3">
                  {siteAnalytics.device_breakdown.map((dev) => (
                    <div key={dev.device} className="flex items-center justify-between text-xs sm:text-sm">
                      <div className="flex items-center gap-2 font-semibold text-foreground">
                        {dev.device === "Mobile" ? (
                          <Smartphone className="h-4 w-4 text-gold" />
                        ) : (
                          <Monitor className="h-4 w-4 text-primary" />
                        )}
                        <span>{dev.device}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-primary">{dev.visits}</span>
                        <span className="text-muted-foreground">({dev.share_percent}%)</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No device data yet.</p>
              )}
            </Card>
          </div>
        </div>
      </TabsContent>

      {/* TAB: ADMIN ACCESS MANAGEMENT (Name, Email, Password, Delete) */}
      <TabsContent value="admin-access" className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 bg-card border border-border rounded-2xl shadow-sm p-6 space-y-5">
            <div>
              <h3 className="font-display text-xl font-bold text-primary flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-gold" /> Add New Admin Access
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                Grant portal access using Name, Email, and a strong Password. Admins sign in using their Email &amp; Password.
              </p>
            </div>

            {alertConfig && (
              <div className={`rounded-xl border p-3 text-xs ${alertConfig.delivery_configured ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-amber-50 border-amber-200 text-amber-900"}`}>
                <p className="font-semibold">
                  Login Alert Recipient: {alertConfig.login_alert_email || "Not set"}
                </p>
                <p className="mt-0.5 opacity-90">
                  {alertConfig.delivery_configured
                    ? `Active via ${alertConfig.provider?.toUpperCase()} — every admin sign-in sends an email alert.`
                    : "Email transport not yet configured on backend (.env SMTP or RESEND_API_KEY)."}
                </p>
              </div>
            )}

            {userProfile?.role === "Super Admin" ? (
              <form onSubmit={handleCreateStaffUser} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="adm-new-name" className="text-xs font-semibold">Admin Name</Label>
                  <Input
                    id="adm-new-name"
                    placeholder="e.g. Sanjay Ramesh"
                    value={newStaffForm.name}
                    onChange={(e) => setNewStaffForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="adm-new-email" className="text-xs font-semibold">Admin Email</Label>
                  <Input
                    id="adm-new-email"
                    type="email"
                    placeholder="name@example.com"
                    value={newStaffForm.email}
                    onChange={(e) => setNewStaffForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="adm-new-pw" className="text-xs font-semibold">Password (10+ chars, upper, lower, number, symbol)</Label>
                  <Input
                    id="adm-new-pw"
                    type="password"
                    placeholder="Create a strong password"
                    value={newStaffForm.password}
                    onChange={(e) => setNewStaffForm(prev => ({ ...prev, password: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Access Role</Label>
                  <Select value={newStaffForm.role} onValueChange={(v) => setNewStaffForm(prev => ({ ...prev, role: v }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Super Admin">Super Admin (Full Access + Add/Delete Admins)</SelectItem>
                      <SelectItem value="Editor">Editor (Content Management Only)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" disabled={securityBusy} className="w-full rounded-full bg-gradient-gold text-navy-deep font-bold shadow-gold">
                  {securityBusy ? "Adding Admin..." : "Add Admin Access"}
                </Button>
              </form>
            ) : (
              <p className="text-sm text-muted-foreground">
                Only Super Admins can add or remove admin accounts. You can still rotate your own password via Security &amp; Users.
              </p>
            )}
          </Card>

          <Card className="lg:col-span-7 bg-card border border-border rounded-2xl shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-primary">Authorized Admin Accounts ({staffUsers.length})</h3>
                <p className="text-xs text-muted-foreground">Delete old or unused accounts at any time.</p>
              </div>
              <Button variant="outline" size="sm" onClick={fetchStaffUsers} className="rounded-full">
                Refresh
              </Button>
            </div>

            <div className="space-y-2.5">
              {staffUsers.map((u) => {
                const isSelf = u.email?.toLowerCase() === userProfile?.email?.toLowerCase();
                return (
                  <div key={u.id} className="flex items-center justify-between gap-4 border rounded-xl px-4 py-3 bg-[#f7faf8]">
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#0a2b18] flex items-center gap-2">
                        <span className="truncate">{u.name}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider bg-[#d4af37]/20 text-[#8a610c] font-semibold">
                          {u.role}
                        </span>
                        {isSelf && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-semibold">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">{u.email}</div>
                    </div>
                    {!isSelf && userProfile?.role === "Super Admin" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 rounded-full gap-1.5 shrink-0"
                        onClick={() => handleDeleteStaffUser(u.id, u.email)}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </Button>
                    )}
                  </div>
                );
              })}
              {staffUsers.length === 0 && (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No additional accounts loaded. Sign in as Super Admin to view all admin accounts.
                </p>
              )}
            </div>
          </Card>
        </div>
      </TabsContent>
    </Tabs>
  </div>

      {/* ================= CRUD MODALS ================= */}
      {/* 1. Announcements Dialog */}
      <Dialog open={activeDialog === "announce"} onOpenChange={(open) => { if (!open) setEditItem(null); setActiveDialog(open ? "announce" : null); }}>
        <DialogContent className="max-w-md rounded-3xl bg-card border border-gold/30">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">{editItem ? "Edit Announcement" : "Create New Announcement"}</DialogTitle>
            <DialogDescription>Fill out notification fields to alert visitors on the home page.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAnnounceSubmit} className="space-y-4 pt-3">
            <div className="space-y-1">
              <Label htmlFor="ann-title" className="text-xs uppercase tracking-wide text-muted-foreground">Announcement Title</Label>
              <Input id="ann-title" value={announcementForm.title} onChange={(e) => setAnnouncementForm(prev => ({ ...prev, title: e.target.value }))} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ann-msg" className="text-xs uppercase tracking-wide text-muted-foreground">Notification Message</Label>
              <Textarea id="ann-msg" value={announcementForm.message} onChange={(e) => setAnnouncementForm(prev => ({ ...prev, message: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Priority</Label>
                <Select value={announcementForm.priority} onValueChange={(val) => setAnnouncementForm(prev => ({ ...prev, priority: val }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="High">High (Marquee Alert)</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="Low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Status</Label>
                <Select value={announcementForm.status} onValueChange={(val) => setAnnouncementForm(prev => ({ ...prev, status: val }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="pt-4">
              <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">{editItem ? "Save Changes" : "Publish Broadcast"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 1B. Latest News Dialog */}
      <Dialog open={activeDialog === "latest-news"} onOpenChange={(open) => { if (!open) setEditItem(null); setActiveDialog(open ? "latest-news" : null); }}>
        <DialogContent className="max-w-md rounded-3xl bg-card border border-gold/30">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">{editItem ? "Edit Latest News" : "Add Latest News"}</DialogTitle>
            <DialogDescription>Publish highlights for School Highlights / Latest News on the Home Page.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLatestNewsSubmit} className="space-y-4 pt-3">
            <div className="space-y-1">
              <Label htmlFor="ln-title" className="text-xs uppercase tracking-wide text-muted-foreground">News Headline</Label>
              <Input id="ln-title" value={latestNewsForm.title} onChange={(e) => setLatestNewsForm(prev => ({ ...prev, title: e.target.value }))} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ln-summary" className="text-xs uppercase tracking-wide text-muted-foreground">Short Summary (Optional)</Label>
              <Textarea id="ln-summary" value={latestNewsForm.summary} onChange={(e) => setLatestNewsForm(prev => ({ ...prev, summary: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="ln-date" className="text-xs uppercase tracking-wide text-muted-foreground">Date</Label>
                <Input id="ln-date" type="date" value={latestNewsForm.news_date} onChange={(e) => setLatestNewsForm(prev => ({ ...prev, news_date: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Category</Label>
                <Select value={latestNewsForm.category} onValueChange={(val) => setLatestNewsForm(prev => ({ ...prev, category: val }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="School News">School News</SelectItem>
                    <SelectItem value="Academics">Academics</SelectItem>
                    <SelectItem value="Campus">Campus</SelectItem>
                    <SelectItem value="Achievements">Achievements</SelectItem>
                    <SelectItem value="Celebration">Celebration</SelectItem>
                    <SelectItem value="Sports">Sports</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Status</Label>
              <Select value={latestNewsForm.status} onValueChange={(val) => setLatestNewsForm(prev => ({ ...prev, status: val }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Published">Published</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="pt-4">
              <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">{editItem ? "Save Changes" : "Publish News"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 2. Events Dialog */}
      <Dialog open={activeDialog === "event"} onOpenChange={(open) => { if (!open) setEditItem(null); setActiveDialog(open ? "event" : null); }}>
        <DialogContent className="max-w-md rounded-3xl bg-card border border-gold/30">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">{editItem ? "Modify Event" : "Add Campus Event"}</DialogTitle>
            <DialogDescription>Specify event details to render in the gallery & timelines page.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEventSubmit} className="space-y-4 pt-3">
            <div className="space-y-1">
              <Label htmlFor="ev-title" className="text-xs uppercase tracking-wide text-muted-foreground">Event Title</Label>
              <Input id="ev-title" value={eventForm.title} onChange={(e) => setEventForm(prev => ({ ...prev, title: e.target.value }))} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ev-desc" className="text-xs uppercase tracking-wide text-muted-foreground">Description</Label>
              <Textarea id="ev-desc" value={eventForm.description} onChange={(e) => setEventForm(prev => ({ ...prev, description: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="ev-date" className="text-xs uppercase tracking-wide text-muted-foreground">Event Date</Label>
                <Input id="ev-date" type="date" value={eventForm.event_date} onChange={(e) => setEventForm(prev => ({ ...prev, event_date: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Category</Label>
                <Select value={eventForm.category} onValueChange={(val) => setEventForm(prev => ({ ...prev, category: val }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-60 overflow-y-auto">
                    <SelectItem value="Celebration">Celebration</SelectItem>
                    <SelectItem value="Exam">Examination</SelectItem>
                    <SelectItem value="Holiday">Holiday</SelectItem>
                    <SelectItem value="Field Trip">Field Trip / Tour</SelectItem>
                    <SelectItem value="Activity">Activity / Club</SelectItem>
                    <SelectItem value="Competition">Competition</SelectItem>
                    <SelectItem value="Workshop">Workshop</SelectItem>
                    <SelectItem value="Meeting">Meeting / Open Day</SelectItem>
                    <SelectItem value="Reopening">Reopening</SelectItem>
                    <SelectItem value="Academic">Academic</SelectItem>
                    <SelectItem value="Sports">Sports</SelectItem>
                    <SelectItem value="Cultural">Cultural</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="ev-time" className="text-xs uppercase tracking-wide text-muted-foreground">Time Schedule</Label>
                <Input id="ev-time" placeholder="e.g. 08:45 AM - 03:30 PM" value={eventForm.event_time} onChange={(e) => setEventForm(prev => ({ ...prev, event_time: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ev-venue" className="text-xs uppercase tracking-wide text-muted-foreground">Venue / Location</Label>
                <Input id="ev-venue" placeholder="e.g. Main Auditorium" value={eventForm.venue} onChange={(e) => setEventForm(prev => ({ ...prev, venue: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Cover Image Upload</Label>
              <div className="flex gap-3">
                <Input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, "event")} />
                {eventForm.cover_image && <div className="h-10 w-10 shrink-0 border rounded-lg bg-cover bg-center" style={{ backgroundImage: `url(${resolveGalleryImageSrc(eventForm.cover_image)})` }} />}
              </div>
            </div>
            <DialogFooter className="pt-4">
              <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">Save Event</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 3. Educator Dialog */}
      <Dialog open={activeDialog === "teacher"} onOpenChange={(open) => { if (!open) setEditItem(null); setActiveDialog(open ? "teacher" : null); }}>
        <DialogContent className="max-w-xl rounded-3xl bg-card border border-gold/30 p-6 sm:p-8">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">{editItem ? "Edit Educator" : "Add Educator Profile"}</DialogTitle>
            <DialogDescription>Populate teacher credentials for the staff directory page.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleTeacherSubmit} className="space-y-4 pt-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="t-name" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Full Name</Label>
                <Input id="t-name" placeholder="e.g. Mrs. S. Meenakshi" value={teacherForm.name} onChange={(e) => setTeacherForm(prev => ({ ...prev, name: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="t-desig" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Role / Designation</Label>
                <Input id="t-desig" placeholder="e.g. Senior Faculty / HOD" value={teacherForm.designation} onChange={(e) => setTeacherForm(prev => ({ ...prev, designation: e.target.value }))} required />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="t-qual" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Qualifications</Label>
                <Input id="t-qual" placeholder="e.g. M.Sc., B.Ed." value={teacherForm.qualification} onChange={(e) => setTeacherForm(prev => ({ ...prev, qualification: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="t-exp" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Experience</Label>
                <Input id="t-exp" placeholder="e.g. 10 Years" value={teacherForm.experience} onChange={(e) => setTeacherForm(prev => ({ ...prev, experience: e.target.value }))} required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="t-dept" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Department</Label>
              <Select
                value={normalizeDepartmentValue(teacherForm.subject)}
                onValueChange={(val) => setTeacherForm(prev => ({ ...prev, subject: val }))}
              >
                <SelectTrigger id="t-dept" className="w-full rounded-xl bg-background">
                  <SelectValue placeholder="Select Department" />
                </SelectTrigger>
                <SelectContent className="max-h-72 overflow-y-auto">
                  {TEACHER_DEPARTMENTS.map((dept) => (
                    <SelectItem key={dept.value} value={dept.value}>
                      {dept.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="t-desc" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Educational Philosophy / Bio</Label>
              <Textarea id="t-desc" placeholder="Brief note on educational approach, pupil character building, or subject passion..." value={teacherForm.description} onChange={(e) => setTeacherForm(prev => ({ ...prev, description: e.target.value }))} required rows={3} />
            </div>

            <div className="space-y-1">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Avatar / Profile Photo</Label>
              <div className="flex items-center gap-3">
                <Input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, "teacher")} className="cursor-pointer" />
                {teacherForm.image && <div className="h-10 w-10 shrink-0 border rounded-full bg-cover bg-center shadow-sm" style={{ backgroundImage: `url(${resolveGalleryImageSrc(teacherForm.image)})` }} />}
              </div>
            </div>

            <DialogFooter className="pt-4">
              <Button type="submit" className="w-full sm:w-auto rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">Save Educator</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 4. Student Honors & Achievements Dialog */}
      <Dialog open={activeDialog === "student"} onOpenChange={(open) => { if (!open) setEditItem(null); setActiveDialog(open ? "student" : null); }}>
        <DialogContent className="w-[95vw] max-w-md rounded-3xl bg-card border border-gold/30 max-h-[90vh] overflow-y-auto p-5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">
              {editItem ? "Edit Student Record" : "Add Student Record"}
            </DialogTitle>
            <DialogDescription>
              Submit details and select the exact display order for Best Students or Sports &amp; Athletic Achievements.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleStudentSubmit} className="space-y-4 pt-3">
            <div className="space-y-1">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Category</Label>
              <Select 
                value={achievementCategory} 
                onValueChange={(val) => {
                  const nextCat = val as "best_student" | "sports";
                  setAchievementCategory(nextCat);
                  if (!editItem) {
                    if (nextCat === "best_student") {
                      setStudentForm(prev => ({ ...prev, title: "Best Student of the Month", award: "", grade: "", sort_order: 1 }));
                    } else {
                      setStudentForm(prev => ({ ...prev, title: "", award: prev.award || "", grade: "Sports & Athletics", sort_order: 1 }));
                    }
                  }
                }}
                disabled={!!editItem}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="best_student">Best Student</SelectItem>
                  <SelectItem value="sports">Sports &amp; Athletic Achievement</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="s-title" className="text-xs uppercase tracking-wide text-muted-foreground">
                {achievementCategory === "best_student" ? "Award Title" : "Event Name / Championship"}
              </Label>
              <Input 
                id="s-title" 
                placeholder={
                  achievementCategory === "best_student" ? "e.g. Best Student of the Month" :
                  "e.g. Zonal Athletics Championship"
                } 
                value={studentForm.title} 
                onChange={(e) => setStudentForm(prev => ({ ...prev, title: e.target.value }))} 
                required 
              />
            </div>

            {achievementCategory === "sports" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="s-name" className="text-xs uppercase tracking-wide text-muted-foreground">
                    Student Name
                  </Label>
                  <Input
                    id="s-name"
                    placeholder="e.g. Sanjay"
                    value={studentForm.name}
                    onChange={(e) => setStudentForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="s-award" className="text-xs uppercase tracking-wide text-muted-foreground">
                    Award / Position Won
                  </Label>
                  <Input
                    id="s-award"
                    placeholder="e.g. Winner / I Place / Gold Medal"
                    value={studentForm.award}
                    onChange={(e) => setStudentForm(prev => ({ ...prev, award: e.target.value }))}
                    required
                  />
                </div>
              </div>
            ) : (
              (() => {
                const parsedGrade = parseBestStudentGrade(studentForm.grade);
                const classList = parsedGrade.wing === "Primary" ? PRIMARY_BEST_CLASSES : SECONDARY_BEST_CLASSES;
                const currentClass = classList.some((c) => c.toLowerCase() === parsedGrade.className.toLowerCase())
                  ? classList.find((c) => c.toLowerCase() === parsedGrade.className.toLowerCase())!
                  : classList[classList.length - 1];
                return (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <Label htmlFor="s-name" className="text-xs uppercase tracking-wide text-muted-foreground">
                        Student Name
                      </Label>
                      <Input
                        id="s-name"
                        placeholder="Enter student name"
                        value={studentForm.name}
                        onChange={(e) => setStudentForm(prev => ({ ...prev, name: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs uppercase tracking-wide text-muted-foreground">Wing</Label>
                        <Select
                          value={parsedGrade.wing}
                          onValueChange={(val: "Primary" | "Secondary") => {
                            const nextCls = val === "Primary" ? "Std V" : "Class XII";
                            setStudentForm(prev => ({
                              ...prev,
                              grade: formatBestStudentGrade(nextCls, parsedGrade.section),
                            }));
                          }}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Primary">Primary Wing (Pre-KG – Std V)</SelectItem>
                            <SelectItem value="Secondary">Secondary Wing (Classes VI – XII)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs uppercase tracking-wide text-muted-foreground">Class</Label>
                        <Select
                          value={currentClass}
                          onValueChange={(val) =>
                            setStudentForm(prev => ({
                              ...prev,
                              grade: formatBestStudentGrade(val, parsedGrade.section),
                            }))
                          }
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent className="max-h-56 overflow-y-auto">
                            {classList.map((cls) => (
                              <SelectItem key={cls} value={cls}>{cls}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs uppercase tracking-wide text-muted-foreground">Section</Label>
                        <Select
                          value={parsedGrade.section}
                          onValueChange={(val) =>
                            setStudentForm(prev => ({
                              ...prev,
                              grade: formatBestStudentGrade(currentClass, val),
                            }))
                          }
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {BEST_STUDENT_SECTIONS.map((sec) => (
                              <SelectItem key={sec} value={sec}>Section {sec}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                );
              })()
            )}

            <div className="space-y-1">
              <Label htmlFor="s-reason" className="text-xs uppercase tracking-wide text-muted-foreground">
                {achievementCategory === "best_student" ? "Reason / Accomplishment" : "Team Division / Category Details"}
              </Label>
              <Textarea 
                id="s-reason" 
                placeholder={
                  achievementCategory === "best_student" ? "Describe why this student is nominated..." :
                  "e.g. Boys Under-17 Category (2025)"
                }
                value={studentForm.reason} 
                onChange={(e) => setStudentForm(prev => ({ ...prev, reason: e.target.value }))} 
                required 
              />
            </div>

            <PositionOrderField
              value={studentForm.sort_order}
              onChange={(pos) => setStudentForm(prev => ({ ...prev, sort_order: pos }))}
              categoryItems={bestStudents.filter(
                (item) => getCategoryOfAchievement(item) === achievementCategory
              )}
              editingItemId={editItem?.id ?? null}
              label={
                achievementCategory === "sports"
                  ? "Display Position (Sports Honors Order)"
                  : "Display Position (Best Students Order)"
              }
            />

            <div className="space-y-1">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Photo (Optional)</Label>
              <div className="flex gap-3">
                <Input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, "student")} />
                {studentForm.image && <div className="h-10 w-10 shrink-0 border rounded-lg bg-cover bg-center" style={{ backgroundImage: `url(${resolveGalleryImageSrc(studentForm.image)})` }} />}
              </div>
            </div>

            <DialogFooter className="pt-4">
              <Button type="submit" className="w-full sm:w-auto rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">
                {editItem ? "Save Changes" : "Create Record"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 5. Gallery Photo Upload Dialog */}
      <Dialog open={activeDialog === "gallery"} onOpenChange={(open) => { if (!open) setEditItem(null); setActiveDialog(open ? "gallery" : null); }}>
        <DialogContent className="w-[95vw] max-w-lg rounded-3xl bg-card border border-gold/30 p-5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">
              {editItem ? "Edit Gallery Photo" : "Upload Photo to Celebration Folder"}
            </DialogTitle>
            <DialogDescription>
              Select the Academic Year or event folder and upload a photograph.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGallerySubmit} className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Select Folder / Subfolder</Label>
              <Select value={galleryForm.category} onValueChange={(val) => setGalleryForm(prev => ({ ...prev, category: val }))}>
                <SelectTrigger className="w-full bg-background"><SelectValue placeholder="Choose a folder or subfolder" /></SelectTrigger>
                <SelectContent className="max-h-60 overflow-y-auto">
                  {getMergedGalleryFolders(galleryImages, deletedFolderIds, customFolderMeta, deletedPhotoIds).map((folder) => (
                    <SelectItem key={folder.id} value={folder.path}>
                      {folder.parentPath ? `↳ 📁 ${folder.path}` : `📁 ${folder.path}`} ({folder.photos.length} photos)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Image File *</Label>
              <div className="flex items-center gap-3">
                <Input type="file" accept="image/*" className="w-full" onChange={(e) => handleImageUpload(e, "gallery")} required={!editItem && !galleryForm.image} />
                {galleryForm.image && <div className="h-12 w-12 shrink-0 border rounded-lg bg-cover bg-center" style={{ backgroundImage: `url(${resolveGalleryImageSrc(galleryForm.image)})` }} />}
              </div>
            </div>
            <DialogFooter className="pt-4">
              <Button type="submit" className="w-full sm:w-auto rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">
                {editItem ? "Save Photo Changes" : "Upload to Folder"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 5B. Create New Folder / Subfolder Dialog */}
      <Dialog open={activeDialog === "new_folder"} onOpenChange={(open) => setActiveDialog(open ? "new_folder" : null)}>
        <DialogContent className="w-[95vw] max-w-md rounded-3xl bg-card border border-gold/30 max-h-[90vh] overflow-y-auto p-5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">
              Create Gallery Folder
            </DialogTitle>
            <DialogDescription>
              Create a standalone album (upload photos directly) or an event folder with nested year/edition subfolders.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleNewFolderSubmit} className="space-y-4 pt-3">
            <div className="space-y-1">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Folder Structure</Label>
              <Select
                value={newFolderForm.mode}
                onValueChange={(val) =>
                  setNewFolderForm((prev) => ({
                    ...prev,
                    mode: val as "standalone" | "parent_with_subfolders" | "subfolder",
                    parentPath:
                      val === "subfolder"
                        ? prev.parentPath ||
                          getMergedGalleryFolders(galleryImages, deletedFolderIds, customFolderMeta, deletedPhotoIds)[0]?.path ||
                          "Academic Year 2025-26"
                        : prev.parentPath,
                    subfoldersText:
                      val === "parent_with_subfolders" && !prev.subfoldersText
                        ? "Pongal Celebration, Teachers Day"
                        : prev.subfoldersText,
                  }))
                }
              >
                <SelectTrigger className="w-full bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="standalone">New Academic Year (or Standalone Folder)</SelectItem>
                  <SelectItem value="parent_with_subfolders">New Academic Year + Event Subfolders (e.g. Academic Year 2027-28)</SelectItem>
                  <SelectItem value="subfolder">Event Subfolder inside an existing Academic Year</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {newFolderForm.mode === "subfolder" && (
              <div className="space-y-1">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Parent Folder</Label>
                <Select
                  value={newFolderForm.parentPath}
                  onValueChange={(val) => setNewFolderForm((prev) => ({ ...prev, parentPath: val }))}
                >
                  <SelectTrigger className="bg-background"><SelectValue placeholder="Choose parent folder" /></SelectTrigger>
                  <SelectContent className="max-h-60 overflow-y-auto">
                    {getMergedGalleryFolders(galleryImages, deletedFolderIds, customFolderMeta, deletedPhotoIds).map((f) => (
                      <SelectItem key={f.id} value={f.path}>
                        {f.parentPath ? `↳ 📁 ${f.path}` : `📁 ${f.path}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1">
              <Label htmlFor="nf-name" className="text-xs uppercase tracking-wide text-muted-foreground">
                {newFolderForm.mode === "subfolder"
                  ? "Subfolder Name"
                  : newFolderForm.mode === "parent_with_subfolders"
                    ? "Event / Main Folder Name"
                    : "Folder Name"}
              </Label>
              <Input
                id="nf-name"
                placeholder={
                  newFolderForm.mode === "subfolder"
                    ? "e.g. Pongal Celebration or Teachers Day"
                    : newFolderForm.mode === "parent_with_subfolders"
                      ? "e.g. Academic Year 2027-28"
                      : "e.g. Academic Year 2027-28"
                }
                value={newFolderForm.name}
                onChange={(e) => setNewFolderForm(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>

            {newFolderForm.mode === "parent_with_subfolders" && (
              <div className="space-y-1">
                <Label htmlFor="nf-subfolders" className="text-xs uppercase tracking-wide text-muted-foreground">
                  Subfolders Inside (comma separated)
                </Label>
                <Input
                  id="nf-subfolders"
                  placeholder="e.g. Pongal Celebration, Teachers Day"
                  value={newFolderForm.subfoldersText}
                  onChange={(e) => setNewFolderForm((prev) => ({ ...prev, subfoldersText: e.target.value }))}
                />
                <p className="text-[11px] text-muted-foreground">
                  Example: Entering &quot;Academic Year 2027-28&quot; with &quot;Pongal Celebration, Teachers Day&quot; creates Academic Year 2027-28 → Pongal Celebration &amp; Teachers Day.
                </p>
              </div>
            )}

            <div className="space-y-1">
              <Label htmlFor="nf-desc" className="text-xs uppercase tracking-wide text-muted-foreground">Folder Description</Label>
              <Textarea
                id="nf-desc"
                placeholder="Describe the celebrations, activities, and memories in this album..."
                value={newFolderForm.description}
                onChange={(e) => setNewFolderForm(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="nf-date" className="text-xs uppercase tracking-wide text-muted-foreground">Celebration Date / Year</Label>
              <Input
                id="nf-date"
                placeholder="e.g. February 2026"
                value={newFolderForm.date}
                onChange={(e) => setNewFolderForm(prev => ({ ...prev, date: e.target.value }))}
              />
            </div>
            <div className="space-y-1 pt-2 border-t border-border">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Initial Photo (Optional)</Label>
              <div className="flex gap-3">
                <Input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, "new_folder")} />
                {newFolderForm.image && <div className="h-10 w-10 shrink-0 border rounded-lg bg-cover bg-center" style={{ backgroundImage: `url(${resolveGalleryImageSrc(newFolderForm.image)})` }} />}
              </div>
            </div>
            {newFolderForm.image && (
              <div className="space-y-1">
                <Label htmlFor="nf-img-title" className="text-xs uppercase tracking-wide text-muted-foreground">Initial Photo Title</Label>
                <Input
                  id="nf-img-title"
                  placeholder="e.g. Opening Ceremony"
                  value={newFolderForm.photoTitle}
                  onChange={(e) => setNewFolderForm(prev => ({ ...prev, photoTitle: e.target.value }))}
                />
              </div>
            )}
            <DialogFooter className="pt-4">
              <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">
                Create Folder
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 5C. Edit / Modify Academic Year or Folder Dialog */}
      <Dialog open={activeDialog === "edit_folder"} onOpenChange={(open) => setActiveDialog(open ? "edit_folder" : null)}>
        <DialogContent className="w-[95vw] max-w-md rounded-3xl bg-card border border-gold/30 max-h-[90vh] overflow-y-auto p-5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">
              Edit {editFolderForm.parentPath ? "Event Folder" : "Academic Year / Folder"}
            </DialogTitle>
            <DialogDescription>
              Rename or update description and year details. Changes sync immediately to the public Gallery page.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditFolderSubmit} className="space-y-4 pt-3">
            {editFolderForm.parentPath && (
              <div className="space-y-1">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Inside Academic Year / Parent</Label>
                <Input value={editFolderForm.parentPath} disabled className="bg-muted cursor-not-allowed" />
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="ef-name" className="text-xs uppercase tracking-wide text-muted-foreground">
                {editFolderForm.parentPath ? "Event Folder Name" : "Academic Year / Folder Name"}
              </Label>
              <Input
                id="ef-name"
                value={editFolderForm.name}
                onChange={(e) => setEditFolderForm(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ef-desc" className="text-xs uppercase tracking-wide text-muted-foreground">Description</Label>
              <Textarea
                id="ef-desc"
                value={editFolderForm.description}
                onChange={(e) => setEditFolderForm(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ef-date" className="text-xs uppercase tracking-wide text-muted-foreground">Academic Year / Date Label</Label>
              <Input
                id="ef-date"
                placeholder="e.g. 2026-27 or January 2026"
                value={editFolderForm.date}
                onChange={(e) => setEditFolderForm(prev => ({ ...prev, date: e.target.value }))}
              />
            </div>
            <DialogFooter className="pt-4">
              <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 6. Admission Inquiry Dialog */}
      <Dialog open={activeDialog === "admission"} onOpenChange={(open) => { if (!open) setEditItem(null); setActiveDialog(open ? "admission" : null); }}>
        <DialogContent className="max-w-md rounded-3xl bg-card border border-gold/30">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">{editItem ? "Edit Admission Inquiry" : "Create Admission Inquiry"}</DialogTitle>
            <DialogDescription>Submit or edit student admission detail query.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdmissionSubmit} className="space-y-4 pt-3">
            <div className="space-y-1">
              <Label htmlFor="adm-sname" className="text-xs uppercase tracking-wide text-muted-foreground">Student Name</Label>
              <Input id="adm-sname" value={admissionForm.student_name} onChange={(e) => setAdmissionForm(prev => ({ ...prev, student_name: e.target.value }))} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="adm-pname" className="text-xs uppercase tracking-wide text-muted-foreground">Parent Name</Label>
              <Input id="adm-pname" value={admissionForm.parent_name} onChange={(e) => setAdmissionForm(prev => ({ ...prev, parent_name: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="adm-phone" className="text-xs uppercase tracking-wide text-muted-foreground">Phone</Label>
                <Input id="adm-phone" value={admissionForm.phone} onChange={(e) => setAdmissionForm(prev => ({ ...prev, phone: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="adm-email" className="text-xs uppercase tracking-wide text-muted-foreground">Email</Label>
                <Input id="adm-email" type="email" value={admissionForm.email} onChange={(e) => setAdmissionForm(prev => ({ ...prev, email: e.target.value }))} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="adm-class" className="text-xs uppercase tracking-wide text-muted-foreground">Class Applied</Label>
                <Input id="adm-class" placeholder="e.g. Class X" value={admissionForm.class_applied} onChange={(e) => setAdmissionForm(prev => ({ ...prev, class_applied: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Status</Label>
                <Select value={admissionForm.status} onValueChange={(val) => setAdmissionForm(prev => ({ ...prev, status: val }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="New">New</SelectItem>
                    <SelectItem value="Contacted">Contacted</SelectItem>
                    <SelectItem value="Admitted">Admitted</SelectItem>
                    <SelectItem value="Closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="adm-msg" className="text-xs uppercase tracking-wide text-muted-foreground">Message / Remarks</Label>
              <Textarea id="adm-msg" value={admissionForm.message} onChange={(e) => setAdmissionForm(prev => ({ ...prev, message: e.target.value }))} />
            </div>
            <DialogFooter className="pt-4">
              <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">Save Inquiry</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 7. Contact Message Dialog */}
      <Dialog open={activeDialog === "contact"} onOpenChange={(open) => { if (!open) setEditItem(null); setActiveDialog(open ? "contact" : null); }}>
        <DialogContent className="max-w-md rounded-3xl bg-card border border-gold/30">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">{editItem ? "Edit Contact Message" : "Create Contact Message"}</DialogTitle>
            <DialogDescription>Submit or edit general visitor inquiries.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleContactSubmit} className="space-y-4 pt-3">
            <div className="space-y-1">
              <Label htmlFor="con-name" className="text-xs uppercase tracking-wide text-muted-foreground">Sender Name</Label>
              <Input id="con-name" value={contactForm.name} onChange={(e) => setContactForm(prev => ({ ...prev, name: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="con-email" className="text-xs uppercase tracking-wide text-muted-foreground">Email</Label>
                <Input id="con-email" type="email" value={contactForm.email} onChange={(e) => setContactForm(prev => ({ ...prev, email: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="con-phone" className="text-xs uppercase tracking-wide text-muted-foreground">Phone</Label>
                <Input id="con-phone" value={contactForm.phone} onChange={(e) => setContactForm(prev => ({ ...prev, phone: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="con-subject" className="text-xs uppercase tracking-wide text-muted-foreground">Subject</Label>
                <Input id="con-subject" value={contactForm.subject} onChange={(e) => setContactForm(prev => ({ ...prev, subject: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Status</Label>
                <Select value={contactForm.status} onValueChange={(val) => setContactForm(prev => ({ ...prev, status: val }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Replied">Replied</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="con-msg" className="text-xs uppercase tracking-wide text-muted-foreground">Message</Label>
              <Textarea id="con-msg" value={contactForm.message} onChange={(e) => setContactForm(prev => ({ ...prev, message: e.target.value }))} required />
            </div>
            <DialogFooter className="pt-4">
              <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">Save Message</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 8. Job Application Dialog */}
      <Dialog open={activeDialog === "job"} onOpenChange={(open) => { if (!open) setEditItem(null); setActiveDialog(open ? "job" : null); }}>
        <DialogContent className="max-w-md rounded-3xl bg-card border border-gold/30">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">{editItem ? "Edit Job Application" : "Create Job Application"}</DialogTitle>
            <DialogDescription>Submit or edit careers applications.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleJobSubmit} className="space-y-4 pt-3">
            <div className="space-y-1">
              <Label htmlFor="job-name" className="text-xs uppercase tracking-wide text-muted-foreground">Candidate Name</Label>
              <Input id="job-name" value={jobForm.name} onChange={(e) => setJobForm(prev => ({ ...prev, name: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="job-email" className="text-xs uppercase tracking-wide text-muted-foreground">Email</Label>
                <Input id="job-email" type="email" value={jobForm.email} onChange={(e) => setJobForm(prev => ({ ...prev, email: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="job-phone" className="text-xs uppercase tracking-wide text-muted-foreground">Phone</Label>
                <Input id="job-phone" value={jobForm.phone} onChange={(e) => setJobForm(prev => ({ ...prev, phone: e.target.value }))} required />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Associated Vacancy Position</Label>
              <Select value={String(jobForm.vacancy)} onValueChange={(val) => setJobForm(prev => ({ ...prev, vacancy: parseInt(val, 10) }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select vacancy" />
                </SelectTrigger>
                <SelectContent>
                  {vacancies.map((v) => (
                    <SelectItem key={v.id} value={String(v.id)}>{v.title} ({v.department})</SelectItem>
                  ))}
                  {vacancies.length === 0 && (
                    <SelectItem value="1">Default Vacancy (1)</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="job-resume" className="text-xs uppercase tracking-wide text-muted-foreground">Resume URL / File Link</Label>
              <Input id="job-resume" placeholder="Cloudinary PDF link" value={jobForm.resume} onChange={(e) => setJobForm(prev => ({ ...prev, resume: e.target.value }))} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="job-letter" className="text-xs uppercase tracking-wide text-muted-foreground">Cover Letter</Label>
              <Textarea id="job-letter" value={jobForm.cover_letter} onChange={(e) => setJobForm(prev => ({ ...prev, cover_letter: e.target.value }))} />
            </div>
            <DialogFooter className="pt-4">
              <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">Save Application</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 9. School Uniform Dialog */}
      <Dialog open={activeDialog === "uniform"} onOpenChange={(open) => { if (!open) setEditItem(null); setActiveDialog(open ? "uniform" : null); }}>
        <DialogContent className="max-w-md rounded-3xl bg-card border border-gold/30">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">{editItem ? "Edit Uniform Rule" : "Create Uniform Rule"}</DialogTitle>
            <DialogDescription>Add or modify a school grade uniform specification.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUniformSubmit} className="space-y-4 pt-3">
            <div className="space-y-1">
              <Label htmlFor="uni-sec" className="text-xs uppercase tracking-wide text-muted-foreground">Section Name</Label>
              <Input id="uni-sec" placeholder="e.g. Primary (Classes I to V)" value={uniformForm.section} onChange={(e) => setUniformForm(prev => ({ ...prev, section: e.target.value }))} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="uni-boys" className="text-xs uppercase tracking-wide text-muted-foreground">Boys Dress Code</Label>
              <Textarea id="uni-boys" value={uniformForm.boys_uniform} onChange={(e) => setUniformForm(prev => ({ ...prev, boys_uniform: e.target.value }))} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="uni-girls" className="text-xs uppercase tracking-wide text-muted-foreground">Girls Dress Code</Label>
              <Textarea id="uni-girls" value={uniformForm.girls_uniform} onChange={(e) => setUniformForm(prev => ({ ...prev, girls_uniform: e.target.value }))} required />
            </div>
            <DialogFooter className="pt-4">
              <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">Save Uniform Rules</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 10. School House Dialog */}
      <Dialog open={activeDialog === "house"} onOpenChange={(open) => { if (!open) setEditItem(null); setActiveDialog(open ? "house" : null); }}>
        <DialogContent className="max-w-xl rounded-3xl bg-card border border-gold/30 max-h-[90vh] overflow-y-auto p-6 sm:p-8">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold flex items-center gap-2">
              <Flag className="h-5 w-5 text-gold" />
              {editItem ? "Edit House Details" : "Create School House"}
            </DialogTitle>
            <DialogDescription>Modify house details, mottos, core values, elected leadership, and points.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleHouseSubmit} className="space-y-4 pt-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="house-name" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">House Name</Label>
                <Input id="house-name" placeholder="e.g. Judah House" value={houseForm.name} onChange={(e) => setHouseForm(prev => ({ ...prev, name: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="house-motto" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Motto</Label>
                <Input id="house-motto" placeholder="e.g. Courage and Praise" value={houseForm.motto} onChange={(e) => setHouseForm(prev => ({ ...prev, motto: e.target.value }))} required />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="house-values" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Core Pillars / Values</Label>
              <Input id="house-values" placeholder="e.g. Bravery • Athletic Passion • Team Endurance" value={houseForm.values} onChange={(e) => setHouseForm(prev => ({ ...prev, values: e.target.value }))} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Wing</Label>
                <Select
                  value={houseForm.wing === "Secondary" || houseForm.wing === "Senior" ? "Senior" : "Primary"}
                  onValueChange={(val) =>
                    setHouseForm(prev => ({
                      ...prev,
                      wing: val,
                      captainClass: normalizeClassForWing(prev.captainClass, val),
                      viceCaptainClass: normalizeClassForWing(prev.viceCaptainClass, val),
                    }))
                  }
                >
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select Wing" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Primary">Primary Wing (Classes I – V)</SelectItem>
                    <SelectItem value="Senior">Secondary Wing (Classes VI – XII)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Color Badge</Label>
                <Select value={houseForm.color_code} onValueChange={(val) => setHouseForm(prev => ({ ...prev, color_code: val }))}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select Color" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bg-red-600">Red (bg-red-600)</SelectItem>
                    <SelectItem value="bg-blue-600">Blue (bg-blue-600)</SelectItem>
                    <SelectItem value="bg-emerald-600">Green (bg-emerald-600)</SelectItem>
                    <SelectItem value="bg-amber-500">Gold (bg-amber-500)</SelectItem>
                    <SelectItem value="bg-purple-600">Purple (bg-purple-600)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="house-pts" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Scoreboard Pts</Label>
                <Input id="house-pts" type="number" value={houseForm.points} onChange={(e) => setHouseForm(prev => ({ ...prev, points: parseInt(e.target.value, 10) || 0 }))} required />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="house-desc" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Description / Focus</Label>
              <Textarea id="house-desc" placeholder="e.g. Encouraging bold enthusiasm on athletic fields, joyful participation in school events, and fearless dedication to excellence." value={houseForm.description} onChange={(e) => setHouseForm(prev => ({ ...prev, description: e.target.value }))} required rows={3} />
            </div>

            {/* Elected House Leadership (Select from Student Leaders or Type + Primary/Secondary Class Dropdown) */}
            {(() => {
              const targetWing = houseForm.wing === "Primary" ? "Primary" : "Secondary";
              const wingLeaders = leaders.filter(l => (l.wing || inferWing(l.grade, l.role)) === targetWing);
              const classOptions = getClassOptionsForWing(houseForm.wing);
              const matchedCap = wingLeaders.find(l => l.name === houseForm.captain);
              const matchedVcap = wingLeaders.find(l => l.name === houseForm.viceCaptain);
              return (
                <div className="p-4 rounded-2xl bg-muted/40 border border-border/80 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h5 className="font-display text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                      <GraduationCap className="h-4 w-4 text-gold" /> Elected House Leadership ({targetWing} Wing)
                    </h5>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => startAddLeader(targetWing, houseForm.name)}
                      className="h-7 px-2.5 text-[11px] font-semibold text-primary hover:bg-gold/15 rounded-full"
                    >
                      + Add New Student Leader
                    </Button>
                  </div>

                  {/* House Captain */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="house-cap" className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">House Captain (Student Leader)</Label>
                      <Select
                        value={matchedCap ? matchedCap.name : "__custom__"}
                        onValueChange={(val) => {
                          if (val !== "__custom__") {
                            const picked = wingLeaders.find(l => l.name === val);
                            setHouseForm(prev => ({
                              ...prev,
                              captain: val,
                              captainClass: picked ? normalizeClassForWing(picked.grade, prev.wing) : prev.captainClass,
                            }));
                          }
                        }}
                      >
                        <SelectTrigger className="w-full bg-background"><SelectValue placeholder="Pick Student Leader" /></SelectTrigger>
                        <SelectContent className="max-h-56 overflow-y-auto">
                          <SelectItem value="__custom__">Enter Custom Name Below</SelectItem>
                          {wingLeaders.map((l) => (
                            <SelectItem key={`cap-${l.id}`} value={l.name}>
                              {l.name} ({l.grade})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input id="house-cap" placeholder="Or type Student Leader name" value={houseForm.captain} onChange={(e) => setHouseForm(prev => ({ ...prev, captain: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">House Captain Class ({targetWing})</Label>
                      <Select
                        value={normalizeClassForWing(houseForm.captainClass, houseForm.wing)}
                        onValueChange={(val) => setHouseForm(prev => ({ ...prev, captainClass: val }))}
                      >
                        <SelectTrigger className="w-full bg-background"><SelectValue placeholder="Select Class" /></SelectTrigger>
                        <SelectContent className="max-h-56 overflow-y-auto">
                          {classOptions.map((cls) => (
                            <SelectItem key={`cap-cls-${cls}`} value={cls}>{cls}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Vice Captain */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="house-vcap" className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Vice Captain (Student Leader)</Label>
                      <Select
                        value={matchedVcap ? matchedVcap.name : "__custom__"}
                        onValueChange={(val) => {
                          if (val !== "__custom__") {
                            const picked = wingLeaders.find(l => l.name === val);
                            setHouseForm(prev => ({
                              ...prev,
                              viceCaptain: val,
                              viceCaptainClass: picked ? normalizeClassForWing(picked.grade, prev.wing) : prev.viceCaptainClass,
                            }));
                          }
                        }}
                      >
                        <SelectTrigger className="w-full bg-background"><SelectValue placeholder="Pick Student Leader" /></SelectTrigger>
                        <SelectContent className="max-h-56 overflow-y-auto">
                          <SelectItem value="__custom__">Enter Custom Name Below</SelectItem>
                          {wingLeaders.map((l) => (
                            <SelectItem key={`vcap-${l.id}`} value={l.name}>
                              {l.name} ({l.grade})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input id="house-vcap" placeholder="Or type Student Leader name" value={houseForm.viceCaptain} onChange={(e) => setHouseForm(prev => ({ ...prev, viceCaptain: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Vice Captain Class ({targetWing})</Label>
                      <Select
                        value={normalizeClassForWing(houseForm.viceCaptainClass, houseForm.wing)}
                        onValueChange={(val) => setHouseForm(prev => ({ ...prev, viceCaptainClass: val }))}
                      >
                        <SelectTrigger className="w-full bg-background"><SelectValue placeholder="Select Class" /></SelectTrigger>
                        <SelectContent className="max-h-56 overflow-y-auto">
                          {classOptions.map((cls) => (
                            <SelectItem key={`vcap-cls-${cls}`} value={cls}>{cls}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              );
            })()}

            <DialogFooter className="pt-2">
              <Button type="submit" className="w-full sm:w-auto rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">Save House Details</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 11. Student Leader Dialog */}
      <Dialog open={activeDialog === "leader"} onOpenChange={(open) => { if (!open) setEditItem(null); setActiveDialog(open ? "leader" : null); }}>
        <DialogContent className="max-w-md rounded-3xl bg-card border border-gold/30 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">{editItem ? "Edit Student Leader" : "Nominate Student Leader"}</DialogTitle>
            <DialogDescription>Assign a role in the school student council (Primary Wing, Secondary Wing, or House Captains).</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLeaderSubmit} className="space-y-4 pt-3">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Wing / Category</Label>
                <Select
                  value={leaderForm.wing}
                  onValueChange={(val: any) =>
                    setLeaderForm(prev => ({
                      ...prev,
                      wing: val,
                      grade: normalizeClassForWing(prev.grade, val),
                    }))
                  }
                >
                  <SelectTrigger><SelectValue placeholder="Select Wing" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Primary">Primary Wing (Classes I - V)</SelectItem>
                    <SelectItem value="Secondary">Secondary Wing (Classes VI - XII)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Grade / Class</Label>
                <Select
                  value={normalizeClassForWing(leaderForm.grade, leaderForm.wing)}
                  onValueChange={(val) => setLeaderForm(prev => ({ ...prev, grade: val }))}
                >
                  <SelectTrigger><SelectValue placeholder="Select Class" /></SelectTrigger>
                  <SelectContent className="max-h-56 overflow-y-auto">
                    {getClassOptionsForWing(leaderForm.wing).map((cls) => (
                      <SelectItem key={`lead-cls-${cls}`} value={cls}>{cls}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">
                {editItem ? "Council Role (Locked)" : "Standard Designation (Select or Customize)"}
              </Label>
              <Select
                disabled={!!editItem}
                value={
                  [
                    "Head Boy",
                    "Head Girl",
                    "Vice Head Boy",
                    "Vice Head Girl",
                    "Sports Captain",
                    "Cultural Leader",
                    "Captain",
                    "Vice Captain",
                    "Sport Secretary",
                    "Asst. Sport Secretary",
                    "Cultural Secretary",
                    "Literary Secretary",
                    "Senior Student Prefect",
                    "School Pupil Leader (SPL)",
                    "Assistant School Pupil Leader (ASPL)",
                    "Primary Head Boy",
                    "Primary Head Girl",
                    "Primary Assistant Head Boy",
                    "Primary Assistant Head Girl",
                    "Sports Vice Captain",
                    "House Captain",
                    "House Vice Captain",
                    "Cultural Prefect",
                    "Discipline Prefect",
                    "Academic Prefect",
                    "Literary Prefect"
                  ].includes(leaderForm.role) ? leaderForm.role : "Custom"
                }
                onValueChange={(val) => {
                  if (!editItem && val !== "Custom") {
                    setLeaderForm(prev => ({ ...prev, role: val }));
                  }
                }}
              >
                <SelectTrigger className={editItem ? "bg-muted cursor-not-allowed opacity-80" : ""}>
                  <SelectValue placeholder="Select standard designation" />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-y-auto">
                  <SelectItem value="Head Boy">Head Boy</SelectItem>
                  <SelectItem value="Head Girl">Head Girl</SelectItem>
                  <SelectItem value="Vice Head Boy">Vice Head Boy</SelectItem>
                  <SelectItem value="Vice Head Girl">Vice Head Girl</SelectItem>
                  <SelectItem value="Sports Captain">Sports Captain</SelectItem>
                  <SelectItem value="Cultural Leader">Cultural Leader</SelectItem>
                  <SelectItem value="Captain">Captain</SelectItem>
                  <SelectItem value="Vice Captain">Vice Captain</SelectItem>
                  <SelectItem value="Sport Secretary">Sport Secretary</SelectItem>
                  <SelectItem value="Asst. Sport Secretary">Asst. Sport Secretary</SelectItem>
                  <SelectItem value="Cultural Secretary">Cultural Secretary</SelectItem>
                  <SelectItem value="Literary Secretary">Literary Secretary</SelectItem>
                  <SelectItem value="Senior Student Prefect">Senior Student Prefect</SelectItem>
                  <SelectItem value="School Pupil Leader (SPL)">School Pupil Leader (SPL)</SelectItem>
                  <SelectItem value="Assistant School Pupil Leader (ASPL)">Assistant School Pupil Leader (ASPL)</SelectItem>
                  <SelectItem value="Primary Head Boy">Primary Head Boy</SelectItem>
                  <SelectItem value="Primary Head Girl">Primary Head Girl</SelectItem>
                  <SelectItem value="Primary Assistant Head Boy">Primary Assistant Head Boy</SelectItem>
                  <SelectItem value="Primary Assistant Head Girl">Primary Assistant Head Girl</SelectItem>
                  <SelectItem value="Sports Vice Captain">Sports Vice Captain</SelectItem>
                  <SelectItem value="House Captain">House Captain</SelectItem>
                  <SelectItem value="House Vice Captain">House Vice Captain</SelectItem>
                  <SelectItem value="Cultural Prefect">Cultural Prefect</SelectItem>
                  <SelectItem value="Discipline Prefect">Discipline Prefect</SelectItem>
                  <SelectItem value="Academic Prefect">Academic Prefect</SelectItem>
                  <SelectItem value="Literary Prefect">Literary Prefect</SelectItem>
                  <SelectItem value="Custom">Custom Designation...</SelectItem>
                </SelectContent>
              </Select>

              <div className="space-y-1 pt-1">
                <Label htmlFor="lead-role" className="text-xs uppercase tracking-wide text-muted-foreground">Council Role Name</Label>
                <Input
                  id="lead-role"
                  placeholder="e.g. School Pupil Leader (SPL) or Judah House Captain"
                  value={leaderForm.role}
                  onChange={(e) => { if (!editItem) setLeaderForm(prev => ({ ...prev, role: e.target.value })); }}
                  readOnly={!!editItem}
                  disabled={!!editItem}
                  className={editItem ? "bg-muted cursor-not-allowed opacity-80" : ""}
                  required
                />
                {editItem && (
                  <p className="text-[11px] text-muted-foreground">
                    Role is constant when editing an existing leader. Update the student name, class, or duties below.
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="lead-name" className="text-xs uppercase tracking-wide text-muted-foreground">Student Name</Label>
                <Input id="lead-name" placeholder="e.g. Master K. Sanjay" value={leaderForm.name} onChange={(e) => setLeaderForm(prev => ({ ...prev, name: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">House (Optional)</Label>
                <Select value={leaderForm.house || "None"} onValueChange={(val) => setLeaderForm(prev => ({ ...prev, house: val === "None" ? "" : val }))}>
                  <SelectTrigger><SelectValue placeholder="Select House" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="None">None / General Council</SelectItem>
                    <SelectItem value="Galilee House">Galilee House (Blue - Primary)</SelectItem>
                    <SelectItem value="Zion House">Zion House (Gold - Primary)</SelectItem>
                    <SelectItem value="Judah House">Judah House (Red - Primary)</SelectItem>
                    <SelectItem value="Bethel House">Bethel House (Green - Primary)</SelectItem>
                    <SelectItem value="St. Matthew House">St. Matthew House (Blue - Secondary)</SelectItem>
                    <SelectItem value="St. Mark House">St. Mark House (Red - Secondary)</SelectItem>
                    <SelectItem value="St. Luke House">St. Luke House (Green - Secondary)</SelectItem>
                    <SelectItem value="St. John House">St. John House (Gold - Secondary)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="lead-duties" className="text-xs uppercase tracking-wide text-muted-foreground">Duties &amp; Responsibilities</Label>
              <Textarea id="lead-duties" placeholder="e.g. Leads assembly flag protocol, morning prayers, and junior discipline." value={leaderForm.duties} onChange={(e) => setLeaderForm(prev => ({ ...prev, duties: e.target.value }))} rows={2} />
            </div>

            <DialogFooter className="pt-2">
              <Button type="submit" className="rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">Save Nominee</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 12. Dedicated Board Examination Topper Dialog */}
      <Dialog open={activeDialog === "board_topper"} onOpenChange={(open) => { if (!open) setEditItem(null); setActiveDialog(open ? "board_topper" : null); }}>
        <DialogContent className="w-[95vw] max-w-xl p-5 sm:p-8 rounded-3xl bg-card border border-gold/30 shadow-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary font-bold">
              {editItem ? "Edit Board Examination Topper" : "Add Board Exam Topper Record"}
            </DialogTitle>
            <DialogDescription>
              Record state board examination ranks, subject centums, scores, and choose the student's display order.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleBoardTopperSubmit} className="space-y-4 pt-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="top-name" className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Student Name</Label>
                <Input
                  id="top-name"
                  placeholder="e.g. Master Kishore P."
                  value={boardTopperForm.name}
                  onChange={(e) => setBoardTopperForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="top-grade" className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Class / Exam Wing</Label>
                <Input
                  id="top-grade"
                  placeholder="e.g. Class XII - A, Class X, Class V"
                  value={boardTopperForm.grade}
                  onChange={(e) => setBoardTopperForm(prev => ({ ...prev, grade: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="top-title" className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Honor Title / Rank</Label>
                <Input
                  id="top-title"
                  placeholder="e.g. School Topper, State Rank 1st"
                  value={boardTopperForm.title}
                  onChange={(e) => setBoardTopperForm(prev => ({ ...prev, title: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="top-score" className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Total Marks / Score</Label>
                <Input
                  id="top-score"
                  placeholder="e.g. 598 / 600, 495 / 500, 99.1% Marks"
                  value={boardTopperForm.score}
                  onChange={(e) => setBoardTopperForm(prev => ({ ...prev, score: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="top-stream" className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Stream / Group</Label>
                <Input
                  id="top-stream"
                  placeholder="e.g. Bio-Maths, Commerce, Science"
                  value={boardTopperForm.stream}
                  onChange={(e) => setBoardTopperForm(prev => ({ ...prev, stream: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="top-year" className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Academic Year</Label>
                <Input
                  id="top-year"
                  placeholder="e.g. 2025-2026"
                  value={boardTopperForm.year}
                  onChange={(e) => setBoardTopperForm(prev => ({ ...prev, year: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="top-reason" className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Subject Centums &amp; Key Remarks</Label>
              <Textarea
                id="top-reason"
                placeholder="e.g. Centum in Physics, Chemistry, and Mathematics with State Merit Certificate."
                value={boardTopperForm.reason}
                onChange={(e) => setBoardTopperForm(prev => ({ ...prev, reason: e.target.value }))}
                rows={3}
                required
              />
            </div>

            <PositionOrderField
              value={boardTopperForm.sort_order}
              onChange={(pos) => setBoardTopperForm(prev => ({ ...prev, sort_order: pos }))}
              categoryItems={bestStudents.filter(
                (item) => getCategoryOfAchievement(item) === "board_topper"
              )}
              editingItemId={editItem?.id ?? null}
              label="Display Position (Results & Achievements Order)"
            />

            <div className="space-y-1">
              <Label className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Student Photo (Optional)</Label>
              <div className="flex gap-3 items-center">
                <Input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, "board_topper")} />
                {boardTopperForm.image && (
                  <div className="h-10 w-10 shrink-0 border rounded-full bg-cover bg-center shadow-sm" style={{ backgroundImage: `url(${resolveGalleryImageSrc(boardTopperForm.image)})` }} />
                )}
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="submit" className="w-full sm:w-auto rounded-full bg-gradient-gold text-navy-deep font-bold px-8 shadow-gold">
                {editItem ? "Save Board Topper" : "Publish Board Record"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Account Security & Staff Users Modal */}
      <Dialog open={activeDialog === "security"} onOpenChange={(open) => !open && setActiveDialog(null)}>
        <DialogContent className="sm:max-w-xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl flex items-center gap-2 text-[#0a2b18]">
              <ShieldCheck className="h-6 w-6 text-[#d4af37]" />
              Account Security &amp; Staff Access
            </DialogTitle>
            <DialogDescription>
              Rotate your password or manage individual staff logins (recommended instead of sharing one account).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleChangePassword} className="space-y-4 border rounded-2xl p-4 bg-[#f7faf8]">
            <h4 className="font-semibold text-sm text-[#0a2b18] uppercase tracking-wider">Change Your Password</h4>
            <p className="text-xs text-muted-foreground">
              Minimum 10 characters with uppercase, lowercase, number, and special character.
            </p>
            <div className="space-y-2">
              <Label htmlFor="sec-cur-pw">Current Password</Label>
              <Input
                id="sec-cur-pw"
                type="password"
                value={pwForm.current_password}
                onChange={(e) => setPwForm(prev => ({ ...prev, current_password: e.target.value }))}
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="sec-new-pw">New Password</Label>
                <Input
                  id="sec-new-pw"
                  type="password"
                  value={pwForm.new_password}
                  onChange={(e) => setPwForm(prev => ({ ...prev, new_password: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sec-conf-pw">Confirm New Password</Label>
                <Input
                  id="sec-conf-pw"
                  type="password"
                  value={pwForm.confirm_password}
                  onChange={(e) => setPwForm(prev => ({ ...prev, confirm_password: e.target.value }))}
                  required
                />
              </div>
            </div>
            <Button type="submit" disabled={securityBusy} className="rounded-full bg-[#0a2b18] text-white hover:bg-[#1b4d32]">
              {securityBusy ? "Updating..." : "Update Password"}
            </Button>
          </form>

          {userProfile?.role === "Super Admin" && (
            <div className="space-y-4 border rounded-2xl p-4 bg-white">
              <h4 className="font-semibold text-sm text-[#0a2b18] uppercase tracking-wider">
                Admin Accounts ({staffUsers.length})
              </h4>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {staffUsers.map((u) => {
                  const isSelf = u.email?.toLowerCase() === userProfile?.email?.toLowerCase();
                  return (
                    <div key={u.id} className="flex items-center justify-between text-xs border rounded-xl px-3 py-2 bg-[#f7faf8]">
                      <div>
                        <span className="font-bold text-[#0a2b18]">{u.name}</span>{" "}
                        <span className="text-muted-foreground">({u.email})</span>{" "}
                        <span className="ml-1 px-2 py-0.5 rounded-full bg-[#d4af37]/20 text-[#8a610c] font-semibold">{u.role}</span>
                      </div>
                      {!isSelf && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700 h-7 px-2"
                          onClick={() => handleDeleteStaffUser(u.id, u.email)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleCreateStaffUser} className="space-y-3 pt-2 border-t">
                <p className="text-xs font-semibold text-[#0a2b18]">Add New Admin Access</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    placeholder="Admin Name"
                    value={newStaffForm.name}
                    onChange={(e) => setNewStaffForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                  <Input
                    type="email"
                    placeholder="Admin Email"
                    value={newStaffForm.email}
                    onChange={(e) => setNewStaffForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    type="password"
                    placeholder="Strong Password (10+ chars)"
                    value={newStaffForm.password}
                    onChange={(e) => setNewStaffForm(prev => ({ ...prev, password: e.target.value }))}
                    required
                  />
                  <Select value={newStaffForm.role} onValueChange={(v) => setNewStaffForm(prev => ({ ...prev, role: v }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Super Admin">Super Admin</SelectItem>
                      <SelectItem value="Editor">Editor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" disabled={securityBusy} className="rounded-full bg-gradient-gold text-navy-deep font-bold">
                  Add Admin Access
                </Button>
              </form>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
