export interface SchoolEventItem {
  id: string | number;
  title: string;
  description: string;
  event_date: string;
  event_time?: string;
  venue?: string;
  category: string;
  status: string;
  cover_image?: string;
  is_featured?: boolean;
}

export const DEFAULT_EVENTS: SchoolEventItem[] = [
  { id: "ev-1", title: "School Reopens for Classes I to XII", description: "Commencement of Academic Year 2026–2027 with school prayer and welcome assembly.", event_date: "2026-06-01", event_time: "08:45 AM - 03:30 PM", venue: "Main Campus", category: "Reopening", status: "Published" },
  { id: "ev-2", title: "Reopening for Kindergarten (LKG & UKG)", description: "Joyful first day celebration for pre-primary toddlers with activity corners.", event_date: "2026-06-08", event_time: "09:00 AM - 12:30 PM", venue: "Kindergarten Block", category: "Reopening", status: "Published" },
  { id: "ev-3", title: "Investiture Ceremony & Leadership Badges", description: "Installation of the Student Council, House Captains, and Prefectorial Board.", event_date: "2026-06-20", event_time: "09:30 AM - 12:00 PM", venue: "School Auditorium", category: "Celebration", status: "Published" },
  { id: "ev-4", title: "Field Trip (Std XI & XII Streams)", description: "Educational botanical and industrial tour for senior secondary science and commerce streams.", event_date: "2026-06-27", event_time: "08:00 AM - 05:00 PM", venue: "Regional Science Park", category: "Field Trip", status: "Published" },
  { id: "ev-5", title: "Kamaraj's Birthday & Tamil Ilakkiya Mantram", description: "Special assembly honoring educational development and Tamil oratorical competitions.", event_date: "2026-07-15", event_time: "10:00 AM - 01:00 PM", venue: "Main Auditorium", category: "Celebration", status: "Published" },
  { id: "ev-6", title: "I Mid-Term Examinations (VI to XII)", description: "First formal term examination evaluating unit syllabus mastery.", event_date: "2026-07-16", event_time: "09:30 AM - 12:30 PM", venue: "Examination Halls", category: "Exam", status: "Published" },
  { id: "ev-7", title: "Independence Day Celebrations", description: "Flag hoisting ceremony, patriotic choir songs, march-past, and cultural pageantry.", event_date: "2026-08-15", event_time: "08:00 AM - 10:30 AM", venue: "School Sports Grounds", category: "Celebration", status: "Published" },
  { id: "ev-8", title: "Annual Sports Day & Zonal Athletic Finals", description: "Inter-house athletic tournament, sprint heats, high jump, and medal presentations.", event_date: "2026-08-29", event_time: "08:30 AM - 04:30 PM", venue: "Athletic Stadium", category: "Athletics", status: "Published" },
  { id: "ev-9", title: "Teachers' Day Felicitation Assembly", description: "Student-led cultural honors, speech recitals, and teacher appreciation ceremony.", event_date: "2026-09-05", event_time: "10:00 AM - 01:00 PM", venue: "Main Auditorium", category: "Celebration", status: "Published" },
  { id: "ev-10", title: "Founder's Day Memorial Thanksgiving", description: "School founder remembrance service, alumni felicitation, and scholarship awards.", event_date: "2026-09-18", event_time: "09:30 AM - 12:30 PM", venue: "School Chapel & Hall", category: "Celebration", status: "Published" },
  { id: "ev-11", title: "Quarterly Examinations (I to XII)", description: "Term I comprehensive examinations across all academic subjects.", event_date: "2026-09-21", event_time: "09:00 AM - 12:30 PM", venue: "Classrooms", category: "Exam", status: "Published" },
  { id: "ev-12", title: "Children's Day Gala & Food Carnival", description: "Fun stalls, science discovery stations, game arenas, and student food fest.", event_date: "2026-11-14", event_time: "09:00 AM - 03:00 PM", venue: "School Courtyard", category: "Celebration", status: "Published" },
  { id: "ev-13", title: "Christmas Carol Service & Pageant", description: "Choral ensemble, live nativity play, festive brass band, and charity gift drive.", event_date: "2026-12-05", event_time: "04:30 PM - 07:30 PM", venue: "School Amphitheater", category: "Celebration", status: "Published" },
  { id: "ev-18", title: "Half Yearly Examinations End (I to XII)", description: "Completion of Term II Half Yearly assessment across Primary, Middle, and Senior Secondary wings.", event_date: "2026-12-23", event_time: "09:00 AM - 12:30 PM", venue: "Examination Halls", category: "Exam", status: "Published" },
  { id: "ev-19", title: "Christmas Celebration & Winter Holiday", description: "School Christmas holiday following the Term II festive assembly.", event_date: "2026-12-25", event_time: "Full Day", venue: "School Campus", category: "Holiday", status: "Published" },
  { id: "ev-20", title: "School Reopens for Term – III", description: "Students return for the final academic term of 2026–2027 across all classes.", event_date: "2027-01-04", event_time: "08:45 AM - 03:30 PM", venue: "Main Campus", category: "Reopening", status: "Published", is_featured: true },
  { id: "ev-21", title: "Pongal Harvest Festival Celebration", description: "Traditional Tamil harvest festival celebration with cultural programs and folk performances.", event_date: "2027-01-14", event_time: "09:00 AM - 01:00 PM", venue: "School Grounds", category: "Celebration", status: "Published", is_featured: true },
  { id: "ev-22", title: "Republic Day Celebrations", description: "Patriotic parade, flag hoisting, and student salutations on campus.", event_date: "2027-01-26", event_time: "08:00 AM - 10:00 AM", venue: "Parade Ground", category: "Celebration", status: "Published" },
  { id: "ev-23", title: "Senior Class XII Farewell Day", description: "Passing of the torch ceremony and blessing service for the outgoing Class XII batch.", event_date: "2027-02-20", event_time: "05:00 PM - 08:30 PM", venue: "Grand Auditorium", category: "Celebration", status: "Published" },
  { id: "ev-24", title: "National Science Day & STEM Exhibition", description: "Student STEM projects, working science models, and laboratory showcases.", event_date: "2027-02-28", event_time: "09:30 AM - 03:30 PM", venue: "Science Laboratories", category: "Celebration", status: "Published" },
  { id: "ev-25", title: "KG Graduation Day", description: "Celebrating young Kindergarten graduates advancing to Primary School.", event_date: "2027-03-31", event_time: "10:00 AM - 12:30 PM", venue: "Main Auditorium", category: "Celebration", status: "Published" },
  { id: "ev-14", title: "Pongal Harvest Festival & Folk Dances", description: "Traditional sweet pongal preparation, pot breaking, and traditional folk art forms.", event_date: "2026-01-14", event_time: "09:00 AM - 01:00 PM", venue: "Open Grounds", category: "Celebration", status: "Published" },
  { id: "ev-15", title: "Republic Day Parade & Salutations", description: "Patriotic parade, student speeches, scouts & guides troop salute.", event_date: "2026-01-26", event_time: "08:00 AM - 10:00 AM", venue: "Parade Ground", category: "Celebration", status: "Published" },
  { id: "ev-16", title: "National Science Day & STEM Exhibition", description: "Robotics demonstrations, working models, eco-science displays by junior inventors.", event_date: "2026-02-28", event_time: "09:30 AM - 03:30 PM", venue: "Science Laboratories", category: "Celebration", status: "Published" },
  { id: "ev-17", title: "Senior Class XII Farewell Banquet", description: "Passing of the torch ceremony and blessing service for outgoing Class XII batch.", event_date: "2026-02-20", event_time: "05:00 PM - 08:30 PM", venue: "Grand Auditorium", category: "Celebration", status: "Published" },
];

const LOCAL_STORAGE_KEY = "brotherhood_events_v2";

export function getLocalEventOverrides(): {
  added: SchoolEventItem[];
  modified: Record<string, Partial<SchoolEventItem>>;
  deleted: string[];
} {
  if (typeof window === "undefined") return { added: [], modified: {}, deleted: [] };
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return { added: [], modified: {}, deleted: [] };
    return JSON.parse(raw);
  } catch {
    return { added: [], modified: {}, deleted: [] };
  }
}

export function saveLocalEventOverride(data: {
  added?: SchoolEventItem[];
  modified?: Record<string, Partial<SchoolEventItem>>;
  deleted?: string[];
}) {
  if (typeof window === "undefined") return;
  const current = getLocalEventOverrides();
  const next = {
    added: data.added !== undefined ? data.added : current.added,
    modified: data.modified !== undefined ? data.modified : current.modified,
    deleted: data.deleted !== undefined ? data.deleted : current.deleted,
  };
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
}

export function getMergedEvents(apiEvents?: any[]): SchoolEventItem[] {
  const overrides = getLocalEventOverrides();
  const deletedSet = new Set((overrides.deleted || []).map((id) => String(id).toLowerCase().trim()));

  const map = new Map<string, SchoolEventItem>();

  DEFAULT_EVENTS.forEach((item) => {
    const idKey = String(item.id).toLowerCase();
    const titleKey = item.title.toLowerCase().trim();
    if (deletedSet.has(idKey) || deletedSet.has(titleKey)) return;

    let merged = { ...item };
    if (overrides.modified[item.id]) {
      merged = { ...merged, ...overrides.modified[item.id] };
    }
    map.set(idKey, merged);
  });

  if (Array.isArray(apiEvents) && apiEvents.length > 0) {
    apiEvents.forEach((apiItem) => {
      const apiId = String(apiItem.id || "");
      const titleKey = (apiItem.title || "").toLowerCase().trim();
      if (deletedSet.has(apiId.toLowerCase()) || deletedSet.has(titleKey)) return;

      let matchKey: string | null = null;
      for (const [k, v] of map.entries()) {
        if (k === apiId.toLowerCase() || (v.title && v.title.toLowerCase().trim() === titleKey)) {
          matchKey = k;
          break;
        }
      }

      const formatted: SchoolEventItem = {
        id: apiItem.id || `ev-${titleKey}`,
        title: apiItem.title || "School Event",
        description: apiItem.description || "School event and academic milestone.",
        event_date: apiItem.event_date || "2026-06-01",
        event_time: apiItem.event_time || "08:45 AM - 03:30 PM",
        venue: apiItem.venue || "School Campus",
        category: apiItem.category || "Celebration",
        status: apiItem.status || "Published",
        cover_image: apiItem.cover_image || "",
        is_featured: Boolean(apiItem.is_featured),
      };

      if (matchKey) {
        map.set(matchKey, { ...map.get(matchKey)!, ...formatted });
      } else {
        map.set(apiId.toLowerCase() || `ev-${titleKey}`, formatted);
      }
    });
  }

  (overrides.added || []).forEach((item) => {
    const idKey = String(item.id || "").toLowerCase().trim();
    const titleKey = (item.title || "").toLowerCase().trim();
    if (deletedSet.has(idKey) || (titleKey && deletedSet.has(titleKey))) return;

    let matchKey: string | null = null;
    for (const [k, v] of map.entries()) {
      if (k === idKey || (v.title && v.title.toLowerCase().trim() === titleKey)) {
        matchKey = k;
        break;
      }
    }

    if (matchKey) {
      const existing = map.get(matchKey)!;
      map.set(matchKey, { ...existing, ...item, id: existing.id || item.id });
    } else {
      map.set(idKey || titleKey, item);
    }
  });

  // Final deduplication pass by title and event_date
  const uniqueEvents: SchoolEventItem[] = [];
  const seenEvents = new Set<string>();

  for (const ev of map.values()) {
    const key = `${(ev.title || "").toLowerCase().trim()}|${ev.event_date || ""}`;
    if (!seenEvents.has(key)) {
      seenEvents.add(key);
      uniqueEvents.push(ev);
    }
  }

  return uniqueEvents.sort((a, b) => a.event_date.localeCompare(b.event_date));
}

export const MAX_HOME_LATEST_NEWS = 5;

export function parseLocalEventDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

export interface CombinedLatestNewsItem {
  id: string;
  title: string;
  summary: string;
  news_date: string;
  formattedDate: string;
  category: string;
  status: string;
  source: "news" | "event";
  isLiveOnHome: boolean;
  sortTimestamp: number;
  createdTimestamp: number;
  raw: any;
}

/**
 * Merges Admin-published Latest News with previously completed school events
 * sorted newest-first by date. The top 5 published items appear on the Home Page
 * so adding a new highlight naturally rotates out only the oldest item by date.
 */
export function getCombinedLatestNews(options: {
  apiLatestNews?: any[];
  apiEvents?: any[];
  mergedEvents?: SchoolEventItem[];
  includeDrafts?: boolean;
}): CombinedLatestNewsItem[] {
  const { apiLatestNews = [], apiEvents = [], mergedEvents, includeDrafts = false } = options;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const resolvedEvents = (mergedEvents || getMergedEvents(apiEvents)).filter(
    (ev) => !ev.status || ev.status.toLowerCase() !== "draft"
  );

  const combined: CombinedLatestNewsItem[] = [];
  const seenKeys = new Set<string>();

  const rawNews = Array.isArray(apiLatestNews) ? apiLatestNews : [];
  rawNews.forEach((n: any) => {
    const status = n.status || "Published";
    if (!includeDrafts && status.toLowerCase() !== "published") return;

    const dt = parseLocalEventDate(n.news_date) || (n.created_at ? new Date(n.created_at) : null);
    const newsDateStr = n.news_date || (dt ? dt.toISOString().slice(0, 10) : "");
    const title = (n.title || "").trim();
    const dedupKey = `${title.toLowerCase()}|${newsDateStr}`;
    if (title && !seenKeys.has(dedupKey)) {
      seenKeys.add(dedupKey);
    }

    combined.push({
      id: String(n.id),
      title,
      summary: n.summary || "",
      news_date: newsDateStr,
      formattedDate: dt
        ? dt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
        : "Latest",
      category: n.category || "School News",
      status,
      source: "news",
      isLiveOnHome: false,
      sortTimestamp: dt ? dt.getTime() : 0,
      createdTimestamp: n.created_at ? new Date(n.created_at).getTime() : 0,
      raw: n,
    });
  });

  resolvedEvents.forEach((ev) => {
    const dt = parseLocalEventDate(ev.event_date);
    if (!dt || dt >= today) return;

    const title = (ev.title || "").trim();
    const dedupKey = `${title.toLowerCase()}|${ev.event_date || ""}`;
    if (seenKeys.has(dedupKey)) return;
    seenKeys.add(dedupKey);

    combined.push({
      id: String(ev.id),
      title,
      summary: ev.description || "",
      news_date: ev.event_date || "",
      formattedDate: dt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      category: ev.category || "Completed Event",
      status: ev.status || "Published",
      source: "event",
      isLiveOnHome: false,
      sortTimestamp: dt.getTime(),
      createdTimestamp: 0,
      raw: ev,
    });
  });

  combined.sort((a, b) => {
    if (b.sortTimestamp !== a.sortTimestamp) {
      return b.sortTimestamp - a.sortTimestamp;
    }
    if (a.source !== b.source) {
      return a.source === "news" ? -1 : 1;
    }
    return b.createdTimestamp - a.createdTimestamp;
  });

  let liveCount = 0;
  return combined.map((item) => {
    const isPublished = !item.status || item.status.toLowerCase() === "published";
    if (isPublished && liveCount < MAX_HOME_LATEST_NEWS) {
      liveCount += 1;
      return { ...item, isLiveOnHome: true };
    }
    return item;
  });
}
