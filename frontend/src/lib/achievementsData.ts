export type AchievementType = "best_student" | "board_topper" | "sports";

export interface AchievementItem {
  id: string | number;
  external_id?: string;
  type: AchievementType;
  title: string;
  name: string;
  grade: string;
  reason: string;
  description?: string;
  score?: string;
  stream?: string;
  award?: string;
  category?: string;
  year?: string;
  image?: string;
  sort_order?: number;
}

export const PRIMARY_BEST_CLASSES = [
  "Pre-KG",
  "LKG",
  "UKG",
  "Std I",
  "Std II",
  "Std III",
  "Std IV",
  "Std V",
] as const;

export const SECONDARY_BEST_CLASSES = [
  "Class VI",
  "Class VII",
  "Class VIII",
  "Class IX",
  "Class X",
  "Class XI",
  "Class XII",
] as const;

export const BEST_STUDENT_SECTIONS = ["A", "B", "C", "D"] as const;

export function inferBestStudentWing(grade?: string, stream?: string): "Primary" | "Secondary" {
  const combined = `${grade || ""} ${stream || ""}`.trim().toLowerCase();
  if (combined.includes("primary")) return "Primary";
  if (combined.includes("secondary") || combined.includes("senior")) return "Secondary";
  if (
    /\b(pre-?kg|lkg|ukg|nursery|kg|std\.?\s*(i|ii|iii|iv|v|1|2|3|4|5)|class\s*(i|ii|iii|iv|v|1|2|3|4|5))\b/i.test(
      combined
    )
  ) {
    return "Primary";
  }
  return "Secondary";
}

export function parseBestStudentGrade(grade?: string): {
  wing: "Primary" | "Secondary";
  className: string;
  section: string;
} {
  const raw = (grade || "").trim();
  const wing = inferBestStudentWing(raw);
  const secMatch = raw.match(/(?:sec(?:tion)?\s*[-:.]?\s*|-\s*)([A-D])\b/i);
  const section = secMatch ? secMatch[1].toUpperCase() : "A";
  let className = raw
    .replace(/\s*[-–·]\s*(?:sec(?:tion)?\s*)?[A-D]\b/i, "")
    .replace(/\s*\(?\s*sec(?:tion)?\s*[A-D]\s*\)?/i, "")
    .trim();
  if (!className) {
    className = wing === "Primary" ? "Std V" : "Class XII";
  }
  return { wing, className, section };
}

export function formatBestStudentGrade(className: string, section: string): string {
  const cls = (className || "").trim();
  const sec = (section || "").trim().toUpperCase();
  if (!cls) return "";
  return sec ? `${cls} - ${sec}` : cls;
}

export function groupBestStudentsByStandard(items: AchievementItem[]) {
  const classOrder = [...PRIMARY_BEST_CLASSES, ...SECONDARY_BEST_CLASSES];
  const groups = new Map<string, { className: string; items: AchievementItem[] }>();

  items.forEach((item) => {
    const parsed = parseBestStudentGrade(item.grade);
    const key = parsed.className.toLowerCase();
    if (!groups.has(key)) {
      groups.set(key, { className: parsed.className, items: [] });
    }
    groups.get(key)!.items.push(item);
  });

  return Array.from(groups.values())
    .map((grp) => ({
      className: grp.className,
      items: [...grp.items].sort((a, b) => {
        const secA = parseBestStudentGrade(a.grade).section;
        const secB = parseBestStudentGrade(b.grade).section;
        if (secA !== secB) return secA.localeCompare(secB);
        return (a.sort_order ?? 0) - (b.sort_order ?? 0);
      }),
    }))
    .sort((a, b) => {
      const idxA = classOrder.findIndex((c) => c.toLowerCase() === a.className.toLowerCase());
      const idxB = classOrder.findIndex((c) => c.toLowerCase() === b.className.toLowerCase());
      if (idxA !== -1 && idxB !== -1 && idxA !== idxB) return idxA - idxB;
      if (idxA !== -1 && idxB === -1) return -1;
      if (idxA === -1 && idxB !== -1) return 1;
      return a.className.localeCompare(b.className);
    });
}

export const DEFAULT_ACHIEVEMENTS: AchievementItem[] = [
  // 1. BEST STUDENTS OF THE MONTH — PRIMARY & SECONDARY WINGS (24)
  {
    id: "ach-bs-p1",
    external_id: "ach-bs-p1",
    type: "best_student",
    title: "Best Student of the Month",
    name: "D. R. Harshavardhan",
    grade: "LKG",
    score: "Quarterly",
    reason: "Best Student of the Month (Quarterly) — LKG, Primary Wing.",
  },
  {
    id: "ach-bs-p2",
    external_id: "ach-bs-p2",
    type: "best_student",
    title: "Best Student of the Month",
    name: "J. Josylin Ferona",
    grade: "UKG",
    score: "Quarterly",
    reason: "Best Student of the Month (Quarterly) — UKG, Primary Wing.",
  },
  {
    id: "ach-bs-p3",
    external_id: "ach-bs-p3",
    type: "best_student",
    title: "Best Student of the Month",
    name: "P. Shouthiksha",
    grade: "Std I",
    reason: "Best Student of the Month — Std I, Primary Wing.",
  },
  {
    id: "ach-bs-p4",
    external_id: "ach-bs-p4",
    type: "best_student",
    title: "Best Student of the Month",
    name: "B. Subhiksha Mukthi",
    grade: "Std II",
    reason: "Best Student of the Month — Std II, Primary Wing.",
  },
  {
    id: "ach-bs-p5",
    external_id: "ach-bs-p5",
    type: "best_student",
    title: "Best Student of the Month",
    name: "I. Gabriel",
    grade: "Std II",
    reason: "Best Student of the Month — Std II, Primary Wing.",
  },
  {
    id: "ach-bs-p6",
    external_id: "ach-bs-p6",
    type: "best_student",
    title: "Best Student of the Month",
    name: "S. Thayushri",
    grade: "Std III",
    reason: "Best Student of the Month — Std III, Primary Wing.",
  },
  {
    id: "ach-bs-p7",
    external_id: "ach-bs-p7",
    type: "best_student",
    title: "Best Student of the Month",
    name: "S. Vibikshan",
    grade: "Std IV",
    reason: "Best Student of the Month — Std IV, Primary Wing.",
  },
  {
    id: "ach-bs-p8",
    external_id: "ach-bs-p8",
    type: "best_student",
    title: "Best Student of the Month",
    name: "P. Yazhini",
    grade: "Std V",
    reason: "Best Student of the Month — Std V, Primary Wing.",
  },
  {
    id: "ach-bs-1",
    external_id: "ach-bs-1",
    type: "best_student",
    title: "Best Student of the Month",
    name: "Sivanesh D.",
    grade: "Class VI - A",
    score: "474/500",
    reason: "Scored 474/500 in Class VI - A with exemplary conduct and academic dedication.",
  },
  {
    id: "ach-bs-2",
    external_id: "ach-bs-2",
    type: "best_student",
    title: "Best Student of the Month",
    name: "Angeline Josh",
    grade: "Class VI - B",
    score: "467/500",
    reason: "Scored 467/500 in Class VI - B with consistent academic excellence.",
  },
  {
    id: "ach-bs-3",
    external_id: "ach-bs-3",
    type: "best_student",
    title: "Best Student of the Month",
    name: "Lakshaya Sree M. K.",
    grade: "Class VII",
    score: "470/500",
    reason: "Scored 470/500 in Class VII with outstanding classroom engagement.",
  },
  {
    id: "ach-bs-4",
    external_id: "ach-bs-4",
    type: "best_student",
    title: "Best Student of the Month",
    name: "Tamilarasu S.",
    grade: "Class VIII - A",
    score: "473/500",
    reason: "Scored 473/500 in Class VIII - A with disciplined academic performance.",
  },
  {
    id: "ach-bs-5",
    external_id: "ach-bs-5",
    type: "best_student",
    title: "Best Student of the Month",
    name: "Deva A.",
    grade: "Class VIII - B",
    score: "486/500",
    reason: "Scored 486/500 in Class VIII - B with top scholastic consistency.",
  },
  {
    id: "ach-bs-6",
    external_id: "ach-bs-6",
    type: "best_student",
    title: "Best Student of the Month",
    name: "Nakshathra",
    grade: "Class IX - A",
    score: "489/500",
    reason: "Scored 489/500 in Class IX - A with exemplary diligence and values.",
  },
  {
    id: "ach-bs-7",
    external_id: "ach-bs-7",
    type: "best_student",
    title: "Best Student of the Month",
    name: "Sridivya Krishna",
    grade: "Class IX - B",
    score: "461/500",
    reason: "Scored 461/500 in Class IX - B with steady academic progress.",
  },
  {
    id: "ach-bs-8",
    external_id: "ach-bs-8",
    type: "best_student",
    title: "Best Student of the Month",
    name: "V. Hemalatha",
    grade: "Class X - A",
    score: "453/500",
    reason: "Scored 453/500 in Class X - A with committed board preparation.",
  },
  {
    id: "ach-bs-9",
    external_id: "ach-bs-9",
    type: "best_student",
    title: "Best Student of the Month",
    name: "D. Harini",
    grade: "Class X - B",
    score: "465/500",
    reason: "Scored 465/500 in Class X - B with consistent academic excellence.",
  },
  {
    id: "ach-bs-10",
    external_id: "ach-bs-10",
    type: "best_student",
    title: "Best Student of the Month",
    name: "Sahana Sri V.",
    grade: "Class XI - A",
    score: "518/600",
    reason: "Scored 518/600 in Class XI - A with strong analytical and scholastic focus.",
  },
  {
    id: "ach-bs-11",
    external_id: "ach-bs-11",
    type: "best_student",
    title: "Best Student of the Month",
    name: "T. Samjitha",
    grade: "Class XI - B",
    score: "526/600",
    reason: "Scored 526/600 in Class XI - B with exemplary classroom leadership.",
  },
  {
    id: "ach-bs-12",
    external_id: "ach-bs-12",
    type: "best_student",
    title: "Best Student of the Month",
    name: "A. Rouch Aswin",
    grade: "Class XI - C",
    score: "354/600",
    reason: "Best Student of the Month in Class XI - C for character and participation.",
  },
  {
    id: "ach-bs-13",
    external_id: "ach-bs-13",
    type: "best_student",
    title: "Best Student of the Month",
    name: "K. Somiya",
    grade: "Class XII - A",
    score: "520/600",
    reason: "Scored 520/600 in Class XII - A with dedicated senior academic performance.",
  },
  {
    id: "ach-bs-14",
    external_id: "ach-bs-14",
    type: "best_student",
    title: "Best Student of the Month",
    name: "A. Monisha",
    grade: "Class XII - B",
    score: "571/600",
    reason: "Scored 571/600 in Class XII - B with outstanding scholastic distinction.",
  },
  {
    id: "ach-bs-15",
    external_id: "ach-bs-15",
    type: "best_student",
    title: "Best Student of the Month",
    name: "M. Akshaya",
    grade: "Class XII - C",
    score: "527/600",
    reason: "Scored 527/600 in Class XII - C with exemplary leadership and academics.",
  },
  {
    id: "ach-bs-16",
    external_id: "ach-bs-16",
    type: "best_student",
    title: "Best Student of the Month",
    name: "P. Gayathri",
    grade: "Class XII - C",
    score: "581/600",
    reason: "Scored 581/600 in Class XII - C with top academic brilliance.",
  },

  // 2. SCHOOL TOPPERS (6)
  {
    id: "ach-top-1",
    external_id: "ach-top-1",
    type: "board_topper",
    title: "First Place",
    name: "S. Gowrishwari",
    grade: "Class XII - Sec B",
    score: "541 Marks",
    stream: "S.No 1",
    reason: "Class XII • Sec B • 541 Marks • First Place",
  },
  {
    id: "ach-top-2",
    external_id: "ach-top-2",
    type: "board_topper",
    title: "Second Place",
    name: "I. Sairam",
    grade: "Class XII - Sec A",
    score: "531 Marks",
    stream: "S.No 2",
    reason: "Class XII • Sec A • 531 Marks • Second Place",
  },
  {
    id: "ach-top-3",
    external_id: "ach-top-3",
    type: "board_topper",
    title: "Third Place",
    name: "S. Thanzeela Fathima",
    grade: "Class XII - Sec B",
    score: "514 Marks",
    stream: "S.No 3",
    reason: "Class XII • Sec B • 514 Marks • Third Place",
  },
  {
    id: "ach-top-4",
    external_id: "ach-top-4",
    type: "board_topper",
    title: "First Place",
    name: "L. Kamalesh",
    grade: "Class X - Sec A",
    score: "474 Marks",
    stream: "S.No 4",
    reason: "Class X • Sec A • 474 Marks • First Place",
  },
  {
    id: "ach-top-5",
    external_id: "ach-top-5",
    type: "board_topper",
    title: "Second Place",
    name: "G. Sanjay",
    grade: "Class X - Sec B",
    score: "470 Marks",
    stream: "S.No 5",
    reason: "Class X • Sec B • 470 Marks • Second Place",
  },
  {
    id: "ach-top-6",
    external_id: "ach-top-6",
    type: "board_topper",
    title: "Third Place",
    name: "P. Yogeshwaran",
    grade: "Class X - Sec B",
    score: "463 Marks",
    stream: "S.No 6",
    reason: "Class X • Sec B • 463 Marks • Third Place",
  },

  // 3. SPORTS & ATHLETIC HONORS (9)
  {
    id: "ach-sp-1",
    external_id: "ach-sp-1",
    type: "sports",
    title: "Carom",
    name: "D. Divas",
    grade: "Sports & Athletics",
    award: "Winner",
    category: "sports",
    reason: "Carom",
  },
  {
    id: "ach-sp-2",
    external_id: "ach-sp-2",
    type: "sports",
    title: "Table Tennis",
    name: "A. Priya Sharma",
    grade: "Sports & Athletics",
    award: "Winner",
    category: "sports",
    reason: "Table Tennis",
  },
  {
    id: "ach-sp-3",
    external_id: "ach-sp-3",
    type: "sports",
    title: "Badminton",
    name: "P. Dhanya Shree",
    grade: "Sports & Athletics",
    award: "Winner",
    category: "sports",
    reason: "Badminton",
  },
  {
    id: "ach-sp-4",
    external_id: "ach-sp-4",
    type: "sports",
    title: "Badminton",
    name: "L. Shangavai",
    grade: "Sports & Athletics",
    award: "Winner",
    category: "sports",
    reason: "Badminton",
  },
  {
    id: "ach-sp-5",
    external_id: "ach-sp-5",
    type: "sports",
    title: "Athletic / Triple Jump",
    name: "V. Deepshan",
    grade: "Sports & Athletics",
    award: "III Place",
    category: "sports",
    reason: "Athletic / Triple Jump",
  },
  {
    id: "ach-sp-6",
    external_id: "ach-sp-6",
    type: "sports",
    title: "Silambam (Double Stick)",
    name: "N. Divya Dharshini",
    grade: "Sports & Athletics",
    award: "I Place",
    category: "sports",
    reason: "Silambam (Double Stick)",
  },
  {
    id: "ach-sp-7",
    external_id: "ach-sp-7",
    type: "sports",
    title: "Silambam (Single)",
    name: "G. Kavinilaa",
    grade: "Sports & Athletics",
    award: "II Place",
    category: "sports",
    reason: "Silambam (Single)",
  },
  {
    id: "ach-sp-8",
    external_id: "ach-sp-8",
    type: "sports",
    title: "Silambam (National)",
    name: "J. Yashvanth",
    grade: "Sports & Athletics",
    award: "II Place",
    category: "sports",
    reason: "Silambam (National)",
  },
  {
    id: "ach-sp-9",
    external_id: "ach-sp-9",
    type: "sports",
    title: "Swimming (National)",
    name: "H. Saisankar",
    grade: "Sports & Athletics",
    award: "III Place",
    category: "sports",
    reason: "Swimming (National)",
  },
];

const LOCAL_STORAGE_KEY = "brotherhood_achievements_v2";

export interface AchievementLocalOverrides {
  added: AchievementItem[];
  modified: Record<string, Partial<AchievementItem>>;
  deleted: string[];
  order?: Record<string, number>;
}

export function getLocalAchievementOverrides(): AchievementLocalOverrides {
  if (typeof window === "undefined") return { added: [], modified: {}, deleted: [], order: {} };
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return { added: [], modified: {}, deleted: [], order: {} };
    const parsed = JSON.parse(raw);
    return {
      added: Array.isArray(parsed.added) ? parsed.added : [],
      modified: parsed.modified && typeof parsed.modified === "object" ? parsed.modified : {},
      deleted: Array.isArray(parsed.deleted) ? parsed.deleted : [],
      order: parsed.order && typeof parsed.order === "object" ? parsed.order : {},
    };
  } catch {
    return { added: [], modified: {}, deleted: [], order: {} };
  }
}

export function saveLocalAchievementOverride(data: {
  added?: AchievementItem[];
  modified?: Record<string, Partial<AchievementItem>>;
  deleted?: string[];
  order?: Record<string, number>;
}) {
  if (typeof window === "undefined") return;
  const current = getLocalAchievementOverrides();
  const next: AchievementLocalOverrides = {
    added: data.added !== undefined ? data.added : current.added,
    modified: data.modified !== undefined ? data.modified : current.modified,
    deleted: data.deleted !== undefined ? data.deleted : current.deleted,
    order: data.order !== undefined ? data.order : (current.order || {}),
  };
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
}

export function getCategoryOfAchievement(item: Partial<AchievementItem>): AchievementType {
  if (item.type === "best_student" || item.type === "board_topper" || item.type === "sports") {
    return item.type;
  }
  if (item.category === "best_student" || item.category === "board_topper" || item.category === "sports") {
    return item.category;
  }
  const tLower = (item.title || "").toLowerCase();
  const dLower = (item.description || item.reason || "").toLowerCase();

  if (tLower.includes("best student")) return "best_student";
  if (
    tLower.includes("championship") ||
    tLower.includes("trophy") ||
    tLower.includes("tournament") ||
    tLower.includes("sports") ||
    tLower.includes("olympiad") ||
    tLower.includes("chess") ||
    tLower.includes("relay") ||
    tLower.includes("football") ||
    tLower.includes("athletic")
  ) {
    return "sports";
  }
  if (
    tLower.includes("rank") ||
    tLower.includes("topper") ||
    tLower.includes("centum") ||
    tLower.includes("distinction") ||
    tLower.includes("board") ||
    dLower.includes("score:") ||
    dLower.includes("/ 600") ||
    dLower.includes("/ 500") ||
    dLower.includes("% marks")
  ) {
    return "board_topper";
  }
  return "best_student";
}

function splitFirstDash(raw: string): [string, string] {
  const idx = raw.indexOf(" - ");
  if (idx === -1) return [raw.trim(), ""];
  return [raw.slice(0, idx).trim(), raw.slice(idx + 3).trim()];
}

function extractTrailingParens(raw: string): { name: string; grade: string } {
  const match = raw.match(/^(.+?)\s*\(([^()]+)\)\s*$/);
  if (match) {
    return { name: match[1].trim(), grade: match[2].trim() };
  }
  return { name: raw.trim(), grade: "" };
}

function parseLegacyDescription(rawDesc: string): {
  score: string;
  stream: string;
  reason: string;
} {
  let remaining = (rawDesc || "").trim();
  let score = "";
  let stream = "";

  const scoreMatch = remaining.match(/^Score:\s*(.+?)\.(?:\s+|$)/i);
  if (scoreMatch) {
    score = scoreMatch[1].trim();
    remaining = remaining.slice(scoreMatch[0].length).trim();
  }

  const streamMatch = remaining.match(/^Stream:\s*(.+?)\.(?:\s+|$)/i);
  if (streamMatch) {
    stream = streamMatch[1].trim();
    remaining = remaining.slice(streamMatch[0].length).trim();
  }

  return {
    score,
    stream,
    reason: remaining || rawDesc,
  };
}

function parseApiAchievement(apiItem: any): AchievementItem {
  const rawTitle = (apiItem.title || "").trim();
  const rawDesc = (apiItem.description || "").trim();
  const type = getCategoryOfAchievement({
    type: apiItem.category,
    category: apiItem.category,
    title: rawTitle,
    description: rawDesc,
  });

  const [leftTitle, rightTitle] = splitFirstDash(rawTitle);
  const { name: parenName, grade: parenGrade } = extractTrailingParens(rightTitle);
  const parsedDesc = parseLegacyDescription(rawDesc);

  let title = leftTitle || (type === "best_student" ? "Best Student of the Month" : type === "board_topper" ? "Board Topper" : "Sports Honor");
  let name = apiItem.student_name || parenName || rawTitle || "Outstanding Student";
  let award = apiItem.award || undefined;

  if (type === "sports") {
    // Handle legacy seeded sports title format like "Overall Champions Trophy - Zonal Athletic Meet"
    const leftLower = leftTitle.toLowerCase();
    if (
      !apiItem.award &&
      rightTitle &&
      (leftLower.includes("trophy") || leftLower.includes("medal") || leftLower.includes("prize") || leftLower.includes("cup"))
    ) {
      award = leftTitle;
      title = rightTitle;
      name = apiItem.student_name || leftTitle;
    } else if (!award) {
      award = apiItem.student_name || rightTitle || leftTitle;
    }
  }

  const grade = apiItem.grade || parenGrade || (type === "board_topper" ? "Class XII" : "Secondary Wing");
  const score = apiItem.score || parsedDesc.score || undefined;
  const stream = apiItem.stream || parsedDesc.stream || undefined;
  const reason = parsedDesc.reason || rawDesc || "Awarded for exceptional performance, perseverance, and dedication.";

  return {
    id: apiItem.id || `ach-${rawTitle.toLowerCase()}`,
    external_id: apiItem.external_id || undefined,
    type,
    title,
    name,
    grade,
    score,
    stream,
    award,
    year: apiItem.year || undefined,
    reason,
    description: rawDesc,
    image: apiItem.image || "",
    category: type,
    sort_order: typeof apiItem.sort_order === "number" ? apiItem.sort_order : 0,
  };
}

function getEffectiveSortRank(item: AchievementItem, fallbackIdx: number): number {
  const s = Number(item.sort_order || 0);
  if (s > 0) return s;
  return 100000 + fallbackIdx;
}

function sortCategoryItems(
  items: AchievementItem[],
  orderOverrides?: Record<string, number>
): AchievementItem[] {
  const indexed = items.map((item, idx) => {
    const idKey = String(item.id || "").toLowerCase().trim();
    const extKey = String(item.external_id || "").toLowerCase().trim();
    const overrideOrder =
      (orderOverrides && idKey && orderOverrides[idKey]) ||
      (orderOverrides && extKey && orderOverrides[extKey]) ||
      undefined;

    const effectiveItem: AchievementItem =
      typeof overrideOrder === "number" && overrideOrder > 0
        ? { ...item, sort_order: overrideOrder }
        : item;

    return { item: effectiveItem, idx };
  });

  indexed.sort((a, b) => {
    const rankA = getEffectiveSortRank(a.item, a.idx);
    const rankB = getEffectiveSortRank(b.item, b.idx);
    if (rankA !== rankB) return rankA - rankB;
    return a.idx - b.idx;
  });

  // Expose clean 1-based normalized positions while preserving order
  return indexed.map(({ item }, positionIdx) => ({
    ...item,
    sort_order: item.sort_order && item.sort_order > 0 ? item.sort_order : positionIdx + 1,
  }));
}

export function getMergedAchievements(apiAchievements?: any[]): {
  all: AchievementItem[];
  bestStudents: AchievementItem[];
  boardToppers: AchievementItem[];
  sports: AchievementItem[];
} {
  const overrides = getLocalAchievementOverrides();
  const deletedSet = new Set(
    (overrides.deleted || []).map((id) => String(id).toLowerCase().trim()).filter(Boolean)
  );

  const map = new Map<string, AchievementItem>();

  DEFAULT_ACHIEVEMENTS.forEach((item) => {
    const idKey = String(item.id).toLowerCase().trim();
    const extKey = String(item.external_id || "").toLowerCase().trim();
    if (deletedSet.has(idKey) || (extKey && deletedSet.has(extKey))) {
      return;
    }

    let merged: AchievementItem = { ...item };
    const mod = overrides.modified[String(item.id)] || (item.external_id ? overrides.modified[item.external_id] : undefined);
    if (mod) {
      merged = { ...merged, ...mod };
    }
    merged.type = getCategoryOfAchievement(merged);
    map.set(idKey, merged);
  });

  if (Array.isArray(apiAchievements) && apiAchievements.length > 0) {
    apiAchievements.forEach((apiItem) => {
      const parsed = parseApiAchievement(apiItem);
      const apiIdKey = String(parsed.id || "").toLowerCase().trim();
      const extKey = String(parsed.external_id || "").toLowerCase().trim();
      const nameKey = (parsed.name || "").toLowerCase().trim();
      const titleKey = (parsed.title || "").toLowerCase().trim();
      const rawTitleKey = (apiItem.title || "").toLowerCase().trim();

      if (
        deletedSet.has(apiIdKey) ||
        (extKey && deletedSet.has(extKey))
      ) {
        return;
      }

      let matchKey: string | null = null;
      for (const [k, v] of map.entries()) {
        const vExt = String(v.external_id || "").toLowerCase().trim();
        const vName = (v.name || "").toLowerCase().trim();
        const vTitle = (v.title || "").toLowerCase().trim();
        const vAward = (v.award || "").toLowerCase().trim();

        const matchesId = k === apiIdKey || (extKey && (k === extKey || vExt === extKey));
        const matchesStudent =
          parsed.type === v.type &&
          nameKey &&
          vName === nameKey &&
          (!titleKey || vTitle === titleKey);
        const matchesSports =
          parsed.type === "sports" &&
          v.type === "sports" &&
          (!nameKey || !vName || vName === nameKey) &&
          ((titleKey && (vTitle === titleKey || vTitle.includes(titleKey) || titleKey.includes(vTitle))) ||
            (vAward && titleKey && vAward === titleKey));

        if (matchesId || matchesStudent || matchesSports) {
          matchKey = k;
          break;
        }
      }

      if (matchKey) {
        const existing = map.get(matchKey)!;
        const nextSort =
          parsed.sort_order && parsed.sort_order > 0 ? parsed.sort_order : existing.sort_order;
        map.set(matchKey, {
          ...existing,
          ...parsed,
          id: existing.id && !String(existing.id).startsWith("ach-") ? existing.id : parsed.id,
          external_id: existing.external_id || parsed.external_id,
          // Keep richer default metadata if API row was legacy-seeded without it
          grade: apiItem.grade ? parsed.grade : (existing.grade || parsed.grade),
          score: parsed.score || existing.score,
          stream: parsed.stream || existing.stream,
          award: parsed.award || existing.award,
          image: parsed.image || existing.image,
          sort_order: nextSort,
        });
      } else {
        map.set(apiIdKey || `ach-${nameKey}-${titleKey}`, parsed);
      }
    });
  }

  (overrides.added || []).forEach((rawItem) => {
    const itemType = getCategoryOfAchievement(rawItem);
    const item: AchievementItem = {
      ...rawItem,
      type: itemType,
      reason: rawItem.reason || rawItem.description || "",
    };
    const idKey = String(item.id || "").toLowerCase().trim();
    const extKey = String(item.external_id || "").toLowerCase().trim();
    const nameKey = (item.name || "").toLowerCase().trim();
    const titleKey = (item.title || "").toLowerCase().trim();
    if (
      deletedSet.has(idKey) ||
      (extKey && deletedSet.has(extKey))
    ) {
      return;
    }

    let matchKey: string | null = null;
    for (const [k, v] of map.entries()) {
      const vExt = String(v.external_id || "").toLowerCase().trim();
      const vName = (v.name || "").toLowerCase().trim();
      const vTitle = (v.title || "").toLowerCase().trim();
      if (
        k === idKey ||
        (extKey && (k === extKey || vExt === extKey)) ||
        (v.type === item.type && nameKey && vName === nameKey && (!titleKey || vTitle === titleKey))
      ) {
        matchKey = k;
        break;
      }
    }

    if (matchKey) {
      const existing = map.get(matchKey)!;
      map.set(matchKey, {
        ...existing,
        ...item,
        id: existing.id || item.id,
        external_id: existing.external_id || item.external_id,
        sort_order:
          item.sort_order && item.sort_order > 0 ? item.sort_order : existing.sort_order,
      });
    } else {
      map.set(idKey || nameKey || titleKey, item);
    }
  });

  // Final deduplication pass
  const uniqueAchievements: AchievementItem[] = [];
  const seenKeys = new Set<string>();

  for (const ach of map.values()) {
    const normalized: AchievementItem = {
      ...ach,
      type: getCategoryOfAchievement(ach),
      reason: ach.reason || ach.description || "",
    };
    const n = (normalized.name || "").toLowerCase().trim();
    const t = (normalized.title || "").toLowerCase().trim();
    const typ = normalized.type;
    const dedupKey = `${n}|${t}|${typ}`;
    if (!seenKeys.has(dedupKey)) {
      seenKeys.add(dedupKey);
      uniqueAchievements.push(normalized);
    }
  }

  const bestStudents = sortCategoryItems(
    uniqueAchievements.filter((a) => a.type === "best_student"),
    overrides.order
  );
  const boardToppers = sortCategoryItems(
    uniqueAchievements.filter((a) => a.type === "board_topper"),
    overrides.order
  );
  const sports = sortCategoryItems(
    uniqueAchievements.filter((a) => a.type === "sports"),
    overrides.order
  );

  return {
    all: [...bestStudents, ...boardToppers, ...sports],
    bestStudents,
    boardToppers,
    sports,
  };
}

function matchesItemIdentity(a: AchievementItem, b: AchievementItem): boolean {
  const aId = String(a.id || "").toLowerCase().trim();
  const bId = String(b.id || "").toLowerCase().trim();
  if (aId && bId && aId === bId) return true;
  const aExt = String(a.external_id || "").toLowerCase().trim();
  const bExt = String(b.external_id || "").toLowerCase().trim();
  if (aExt && bExt && aExt === bExt) return true;
  if (aExt && bId && aExt === bId) return true;
  if (bExt && aId && bExt === aId) return true;
  return false;
}

/**
 * Insert or reposition an item at a 1-based position within a category list,
 * and renumber every item's sort_order sequentially (1..N).
 */
export function insertAndReindexCategory(
  categoryItems: AchievementItem[],
  item: AchievementItem,
  desiredPosition1Based: number
): AchievementItem[] {
  const filtered = categoryItems.filter((existing) => !matchesItemIdentity(existing, item));
  const clampedPos = Math.max(1, Math.min(desiredPosition1Based, filtered.length + 1));
  const next = [...filtered];
  next.splice(clampedPos - 1, 0, item);
  return next.map((entry, idx) => ({
    ...entry,
    sort_order: idx + 1,
  }));
}

/**
 * Move an existing item inside a category list to a new 1-based position
 * and renumber every item's sort_order sequentially (1..N).
 */
export function moveItemInCategory(
  categoryItems: AchievementItem[],
  itemId: string | number,
  targetPosition1Based: number
): AchievementItem[] {
  const targetKey = String(itemId).toLowerCase().trim();
  const currentIdx = categoryItems.findIndex(
    (entry) =>
      String(entry.id).toLowerCase().trim() === targetKey ||
      String(entry.external_id || "").toLowerCase().trim() === targetKey
  );
  if (currentIdx === -1) return categoryItems;

  const next = [...categoryItems];
  const [moved] = next.splice(currentIdx, 1);
  const clampedIdx = Math.max(0, Math.min(targetPosition1Based - 1, next.length));
  next.splice(clampedIdx, 0, moved);
  return next.map((entry, idx) => ({
    ...entry,
    sort_order: idx + 1,
  }));
}

export function buildAchievementApiPayload(item: AchievementItem) {
  const type = getCategoryOfAchievement(item);
  let title = item.title || "";
  let description = item.reason || item.description || "";

  if (type === "board_topper") {
    title = item.grade
      ? `${item.title} - ${item.name} (${item.grade})`
      : `${item.title} - ${item.name}`;
    description = `${item.score ? `Score: ${item.score}. ` : ""}${item.stream ? `Stream: ${item.stream}. ` : ""}${item.reason || ""}`;
  } else if (type === "sports") {
    title = item.name ? `${item.title} - ${item.name}` : item.title;
  } else {
    title = item.grade
      ? `${item.title} - ${item.name} (${item.grade})`
      : `${item.title} - ${item.name}`;
  }

  return {
    title,
    description,
    image: item.image || "",
    category: type,
    student_name: item.name || "",
    grade: item.grade || "",
    score: item.score || "",
    stream: item.stream || "",
    award: item.award || "",
    year: item.year || "",
    external_id: item.external_id || (String(item.id).startsWith("ach-") ? String(item.id) : undefined),
    sort_order: item.sort_order ?? 0,
  };
}

export function buildReorderRequestItems(orderedItems: AchievementItem[]) {
  return orderedItems.map((item, idx) => {
    const payload = buildAchievementApiPayload({
      ...item,
      sort_order: idx + 1,
    });
    return {
      id: String(item.id || ""),
      ...payload,
      sort_order: idx + 1,
    };
  });
}
