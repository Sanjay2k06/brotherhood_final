import christmasProg1 from "../images/gallery photos/christmas programme.JPG";
import christmasProg2 from "../images/gallery photos/christamas progamme.JPG";
import foundersDay from "../images/gallery photos/founders day.jpeg";
import investiture1 from "../images/gallery photos/investiture ceremony.jpg";
import investiture2 from "../images/gallery photos/investiture ceremony.jpeg";
import pongal1 from "../images/gallery photos/pongal celebration.jpeg";
import pongal2 from "../images/gallery photos/pongal celebratioin.jpeg";
import roadSafety1 from "../images/gallery photos/road safety programme.jpeg";
import roadSafety2 from "../images/gallery photos/road safety prog.jpeg";
import welcomeSchool1 from "../images/gallery photos/welcome back to school.jpeg";
import welcomeSchool2 from "../images/gallery photos/welcome back 2 school.jpeg";
import fruitsDay1 from "../images/gallery photos/Fruits Day.jpeg";
import fruitsDay2 from "../images/gallery photos/friuts day.jpeg";
import fruitsDay3 from "../images/gallery photos/fruitsdayy.jpeg";
import yellowDay from "../images/gallery photos/yellow day.jpeg";
import worldFoodDay from "../images/gallery photos/world foodday.jpeg";
import { BACKEND_URL } from "../config";

export const GALLERY_CONFIG_PAGE_SLUG = "gallery-folders-config";
export const FOLDER_PATH_SEP = " / ";

export interface GalleryFolderItem {
  id: string;
  path: string;
  name: string;
  parentPath: string | null;
  description: string;
  date: string;
  photos: GalleryPhotoItem[];
  subfolders?: GalleryFolderItem[];
  totalPhotosCount?: number;
}

export interface GalleryTreeResult {
  rootFolders: GalleryFolderItem[];
  allFolders: GalleryFolderItem[];
  folderByPath: Map<string, GalleryFolderItem>;
  folderById: Map<string, GalleryFolderItem>;
}

export interface GalleryPhotoItem {
  id?: string | number;
  src: string;
  title: string;
  desc: string;
  folderId: string;
  folderName: string;
  date?: string;
}

export const STATIC_IMAGE_MAP: Record<string, string> = {
  "christmas programme.jpg": christmasProg1,
  "christamas progamme.jpg": christmasProg2,
  "founders day.jpeg": foundersDay,
  "investiture ceremony.jpg": investiture1,
  "investiture ceremony.jpeg": investiture2,
  "pongal celebration.jpeg": pongal1,
  "pongal celebratioin.jpeg": pongal2,
  "road safety programme.jpeg": roadSafety1,
  "road safety prog.jpeg": roadSafety2,
  "welcome back to school.jpeg": welcomeSchool1,
  "welcome back 2 school.jpeg": welcomeSchool2,
  "fruits day.jpeg": fruitsDay1,
  "friuts day.jpeg": fruitsDay2,
  "fruitsdayy.jpeg": fruitsDay3,
  "yellow day.jpeg": yellowDay,
  "world foodday.jpeg": worldFoodDay,
};

export function resolveGalleryImageSrc(rawSrc: string): string {
  if (!rawSrc) return christmasProg1;
  if (rawSrc.startsWith("data:") || rawSrc.startsWith("blob:")) return rawSrc;

  // Auto-correct any typo in Render domain or localhost references
  let cleaned = rawSrc.replace("brotherhood-api-ysbt.onrender.com", "brotherhood-api-ysb1.onrender.com");
  cleaned = cleaned.replace(/^https?:\/\/(127\.0\.0\.1|localhost):8000/, BACKEND_URL);

  // 1. If it's a bundled static photo, resolve to bundled asset
  const filename = decodeURIComponent(cleaned.split("/").pop() || "").toLowerCase();
  if (STATIC_IMAGE_MAP[filename]) {
    return STATIC_IMAGE_MAP[filename];
  }

  // 2. If it points to an upload (e.g. /uploads/..., http://127.0.0.1:8000/uploads/..., https://.../uploads/...)
  if (cleaned.includes("/uploads/")) {
    const uploadFilename = cleaned.split("/uploads/").pop();
    if (uploadFilename) {
      return `${BACKEND_URL}/uploads/${uploadFilename}`;
    }
  }

  // 3. If relative path starting with /images/
  if (cleaned.startsWith("/images/")) {
    const filenameOnly = decodeURIComponent(cleaned.split("/").pop() || "").toLowerCase();
    if (STATIC_IMAGE_MAP[filenameOnly]) {
      return STATIC_IMAGE_MAP[filenameOnly];
    }
    return christmasProg1;
  }

  // 4. If HTTP URL and on HTTPS site, upgrade to HTTPS or route through BACKEND_URL
  if (typeof window !== "undefined" && window.location.protocol === "https:" && cleaned.startsWith("http://")) {
    return cleaned.replace("http://", "https://");
  }

  return cleaned;
}

export const DEFAULT_GALLERY_FOLDERS: Array<{
  id: string;
  name: string;
  path?: string;
  parentPath?: string | null;
  description: string;
  date: string;
}> = [
  {
    id: "annual-day",
    name: "Annual Day",
    path: "Annual Day",
    parentPath: null,
    description: "Annual Day Cultural Extravaganza, Stage Performances & Prize Distribution",
    date: "Annual Event",
  },
  {
    id: "annual-day--annual-day-2025",
    name: "Annual Day 2025",
    path: "Annual Day / Annual Day 2025",
    parentPath: "Annual Day",
    description: "Annual Day 2025 Cultural Celebrations & Student Honours",
    date: "2025",
  },
  {
    id: "annual-day--annual-day-2026",
    name: "Annual Day 2026",
    path: "Annual Day / Annual Day 2026",
    parentPath: "Annual Day",
    description: "Annual Day 2026 Stage Highlights, Drama & Felicitation",
    date: "2026",
  },
  {
    id: "christmas-celebration",
    name: "Christmas Celebration",
    description: "Annual Christmas Pageant, Choral Presentations & Nativity Celebrations",
    date: "December",
  },
  {
    id: "pongal-celebration",
    name: "Pongal Celebration",
    description: "Traditional Tamil Harvest Festival, Cultural Attire & Festive Unity",
    date: "January",
  },
  {
    id: "investiture-ceremony",
    name: "Investiture Ceremony",
    description: "Student Council Oath of Office, Badge Investiture & Leadership Installation",
    date: "February",
  },
  {
    id: "fruits-day",
    name: "Fruits Day Celebration",
    description: "Primary and Kindergarten Fresh Fruit Exhibition, Nutrition Awareness & Tasting",
    date: "April",
  },
  {
    id: "road-safety",
    name: "Road Safety Programme",
    description: "Road Safety Patrol (RSP) Drills & Civic Traffic Awareness Demonstration",
    date: "April",
  },
  {
    id: "welcome-back",
    name: "Welcome Back to School",
    description: "Reopening Day Greetings, Student Welcoming & Assembly",
    date: "April",
  },
  {
    id: "founders-day",
    name: "Founder's Day",
    description: "Founder's Day Commemoration & Thanksgiving Gathering",
    date: "April",
  },
  {
    id: "yellow-day",
    name: "Yellow Day Celebration",
    description: "Kindergarten Color Recognition & Sensory Learning Festivities",
    date: "April",
  },
  {
    id: "world-food-day",
    name: "World Food Day",
    description: "World Food Day Assembly, Nutrition Awareness & Gratitude",
    date: "April",
  },
];

export const INITIAL_GALLERY_PHOTOS: GalleryPhotoItem[] = [
  {
    src: christmasProg1,
    title: "Annual Christmas Pageant & Choral Performance",
    desc: "Students and choir ensemble presenting traditional Christmas carols, drama, and festive goodwill.",
    folderId: "christmas-celebration",
    folderName: "Christmas Celebration",
    date: "December",
  },
  {
    src: christmasProg2,
    title: "Nativity Presentation & Carol Recital",
    desc: "Joyful celebration of Brotherhood unity, student music, and holiday messages.",
    folderId: "christmas-celebration",
    folderName: "Christmas Celebration",
    date: "December",
  },
  {
    src: pongal1,
    title: "Traditional Pongal Harvest Gathering",
    desc: "Faculty and students in traditional attire celebrating the harvest festival with thanksgiving.",
    folderId: "pongal-celebration",
    folderName: "Pongal Celebration",
    date: "January",
  },
  {
    src: pongal2,
    title: "Pongal Cultural Festivities & Kolam",
    desc: "Campus cultural displays, music, and community joy commemorating Tamil heritage.",
    folderId: "pongal-celebration",
    folderName: "Pongal Celebration",
    date: "January",
  },
  {
    src: investiture1,
    title: "Badge Investiture & Leadership Pledge",
    desc: "Student council office bearers receiving their badges and swearing loyalty to the institution.",
    folderId: "investiture-ceremony",
    folderName: "Investiture Ceremony",
    date: "February",
  },
  {
    src: investiture2,
    title: "Student Council Oath of Office",
    desc: "Elected prefects and captains pledging to uphold school values, leadership, and discipline.",
    folderId: "investiture-ceremony",
    folderName: "Investiture Ceremony",
    date: "February",
  },
  {
    src: fruitsDay1,
    title: "Primary Section Fruits Day Celebration",
    desc: "Primary students learning healthy dietary habits, nutrition values, and fruit identification.",
    folderId: "fruits-day",
    folderName: "Fruits Day Celebration",
    date: "April",
  },
  {
    src: fruitsDay2,
    title: "Fresh Fruits Exhibition & Display",
    desc: "Hands-on exhibition promoting fresh fruits, vitamin nutrition, and healthy living.",
    folderId: "fruits-day",
    folderName: "Fruits Day Celebration",
    date: "April",
  },
  {
    src: fruitsDay3,
    title: "Kindergarten Fruit Carnival",
    desc: "Creative sensory learning and vibrant colorful fruit baskets for kindergarteners.",
    folderId: "fruits-day",
    folderName: "Fruits Day Celebration",
    date: "April",
  },
  {
    src: roadSafety1,
    title: "Road Safety Patrol Demonstration",
    desc: "RSP cadets demonstrating traffic signals, pedestrian crossing etiquette, and road vigilance.",
    folderId: "road-safety",
    folderName: "Road Safety Programme",
    date: "April",
  },
  {
    src: roadSafety2,
    title: "Traffic Awareness & Safety Campaign",
    desc: "Cadet parade and safety drills along the East Coast Road neighborhood.",
    folderId: "road-safety",
    folderName: "Road Safety Programme",
    date: "April",
  },
  {
    src: welcomeSchool1,
    title: "School Reopening Day Welcome",
    desc: "Students returning enthusiastically to classrooms, laboratories, and friends.",
    folderId: "welcome-back",
    folderName: "Welcome Back to School",
    date: "April",
  },
  {
    src: welcomeSchool2,
    title: "Campus Reopening Morning Assembly",
    desc: "Staff warmly welcoming students back for the commencement of the academic term.",
    folderId: "welcome-back",
    folderName: "Welcome Back to School",
    date: "April",
  },
  {
    src: foundersDay,
    title: "Founder's Day Commemoration",
    desc: "Honoring Founder Rev. M. Anton Cruz and celebrating decades of school legacy and service.",
    folderId: "founders-day",
    folderName: "Founder's Day",
    date: "April",
  },
  {
    src: yellowDay,
    title: "Kindergarten Yellow Day Celebration",
    desc: "Little learners exploring sunshine yellow colors, craft activities, and joyful games.",
    folderId: "yellow-day",
    folderName: "Yellow Day Celebration",
    date: "April",
  },
  {
    src: worldFoodDay,
    title: "World Food Day Observance",
    desc: "Teaching students the value of food sharing, nourishment awareness, and mindful consumption.",
    folderId: "world-food-day",
    folderName: "World Food Day",
    date: "April",
  },
];

export const splitFolderPath = (rawPath: string): string[] => {
  return (rawPath || "")
    .split(/[/>]+/)
    .map((part) => part.trim())
    .filter(Boolean);
};

export const normalizeFolderPath = (rawPath: string): string => {
  return splitFolderPath(rawPath).join(FOLDER_PATH_SEP);
};

export const getParentFolderPath = (rawPath: string): string | null => {
  const parts = splitFolderPath(rawPath);
  if (parts.length <= 1) return null;
  return parts.slice(0, -1).join(FOLDER_PATH_SEP);
};

export const getFolderLeafName = (rawPath: string): string => {
  const parts = splitFolderPath(rawPath);
  return parts[parts.length - 1] || rawPath || "General";
};

export const toFolderId = (path: string): string => {
  const parts = splitFolderPath(path);
  if (parts.length <= 1) {
    return (parts[0] || path || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }
  return parts
    .map((part) =>
      part
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
    )
    .filter(Boolean)
    .join("--");
};

export function extractGalleryConfigFromPages(pages: any[]): {
  pageId: string | null;
  customFolderMeta: Record<string, any>;
  deletedFolderIds: string[];
  deletedPhotoIds: string[];
} {
  if (!Array.isArray(pages)) {
    return { pageId: null, customFolderMeta: {}, deletedFolderIds: [], deletedPhotoIds: [] };
  }
  const configPage = pages.find((p) => p?.slug === GALLERY_CONFIG_PAGE_SLUG);
  const blocks = configPage?.content_blocks || {};
  return {
    pageId: configPage?.id ? String(configPage.id) : null,
    customFolderMeta:
      blocks.customFolderMeta && typeof blocks.customFolderMeta === "object"
        ? blocks.customFolderMeta
        : {},
    deletedFolderIds: Array.isArray(blocks.deletedFolderIds) ? blocks.deletedFolderIds : [],
    deletedPhotoIds: Array.isArray(blocks.deletedPhotoIds) ? blocks.deletedPhotoIds : [],
  };
}

export function buildGalleryTree(
  apiImages: any[],
  deletedFolderIds: string[] = [],
  customFolderMeta: Record<string, any> = {},
  deletedPhotoIds: string[] = []
): GalleryTreeResult {
  const deletedLower = deletedFolderIds.map((d) => (d || "").toLowerCase().trim()).filter(Boolean);

  const isDeletedFolder = (pathOrName: string, id: string) => {
    const normPath = normalizeFolderPath(pathOrName).toLowerCase();
    const parts = splitFolderPath(pathOrName);
    const idLower = (id || "").toLowerCase().trim();

    if (deletedLower.includes(normPath) || (idLower && deletedLower.includes(idLower))) {
      return true;
    }

    // If an ancestor folder was deleted, hide all nested descendants as well
    let prefix = "";
    for (let i = 0; i < parts.length; i++) {
      prefix = i === 0 ? parts[i] : `${prefix}${FOLDER_PATH_SEP}${parts[i]}`;
      const pLower = prefix.toLowerCase();
      const pId = toFolderId(prefix);
      if (deletedLower.includes(pLower) || deletedLower.includes(pId)) {
        return true;
      }
    }

    // Legacy single-segment name match only for top-level folders
    if (parts.length === 1 && deletedLower.includes(parts[0].toLowerCase())) {
      return true;
    }
    return false;
  };

  const isDeletedPhoto = (photoIdOrTitleOrSrc: string) => {
    if (!photoIdOrTitleOrSrc) return false;
    const clean = photoIdOrTitleOrSrc.toLowerCase().trim();
    if (clean === "cfgh" || clean.includes("cfgh") || clean === "kjnhcg a" || clean.includes("kjnhcg")) {
      return true;
    }
    return deletedPhotoIds.some((d) => {
      const dClean = (d || "").toLowerCase().trim();
      return dClean === clean || (dClean.length > 2 && clean.includes(dClean));
    });
  };

  const folderMap = new Map<string, GalleryFolderItem>();

  const ensureFolderPath = (
    rawPath: string,
    meta?: { id?: string; description?: string; date?: string }
  ): GalleryFolderItem | null => {
    const parts = splitFolderPath(rawPath);
    if (parts.length === 0) return null;

    let currentFolder: GalleryFolderItem | null = null;
    for (let i = 0; i < parts.length; i++) {
      const subParts = parts.slice(0, i + 1);
      const path = subParts.join(FOLDER_PATH_SEP);
      const key = path.toLowerCase();
      const id = i === parts.length - 1 && meta?.id ? meta.id : toFolderId(path);

      if (isDeletedFolder(path, id)) {
        return null;
      }

      if (!folderMap.has(key)) {
        const isLeaf = i === parts.length - 1;
        const parentPath = i > 0 ? parts.slice(0, i).join(FOLDER_PATH_SEP) : null;
        folderMap.set(key, {
          id,
          path,
          name: parts[i],
          parentPath,
          description: isLeaf
            ? meta?.description || (parentPath ? `${parts[i]} album inside ${parentPath}` : "Celebration and event photographic archive")
            : `${parts[i]} albums and year-wise photo collections`,
          date: isLeaf ? meta?.date || "Academic Year" : "Event Collection",
          photos: [],
          subfolders: [],
          totalPhotosCount: 0,
        });
      } else if (i === parts.length - 1 && meta) {
        const existing = folderMap.get(key)!;
        if (meta.description) existing.description = meta.description;
        if (meta.date) existing.date = meta.date;
      }

      currentFolder = folderMap.get(key)!;
    }

    return currentFolder;
  };

  // 1. Initialize default folders (including nested Annual Day -> 2025 / 2026 & standalone folders)
  DEFAULT_GALLERY_FOLDERS.forEach((df) => {
    const targetPath = normalizeFolderPath(df.path || df.name);
    const created = ensureFolderPath(targetPath, {
      id: df.id,
      description: df.description,
      date: df.date,
    });
    if (!created) return;

    const folderPhotos = INITIAL_GALLERY_PHOTOS
      .filter(
        (p) =>
          p.folderId === df.id ||
          normalizeFolderPath(p.folderName || "").toLowerCase() === targetPath.toLowerCase()
      )
      .filter(
        (p) =>
          !isDeletedPhoto(String(p.id || "")) &&
          !isDeletedPhoto(p.title || "") &&
          !isDeletedPhoto(p.src || "")
      )
      .map((p) => ({ ...p, folderName: targetPath }));

    created.photos.push(...folderPhotos);
  });

  // 2. Add custom folders & subfolders from metadata
  Object.entries(customFolderMeta).forEach(([rawKey, meta]: [string, any]) => {
    const targetPath = normalizeFolderPath(
      meta?.path || (meta?.parentPath ? `${meta.parentPath}${FOLDER_PATH_SEP}${meta.name || rawKey}` : meta?.name || rawKey)
    );
    if (!targetPath) return;
    ensureFolderPath(targetPath, {
      id: toFolderId(targetPath),
      description: meta?.description || undefined,
      date: meta?.date || undefined,
    });
  });

  // 3. Populate photos from apiImages (supporting both standalone "Folder" and nested "Parent / Child")
  if (Array.isArray(apiImages) && apiImages.length > 0) {
    apiImages.forEach((img) => {
      const rawCategory = normalizeFolderPath((img.category || "General").trim());
      const key = rawCategory.toLowerCase();
      const fId = toFolderId(rawCategory);

      if (isDeletedFolder(rawCategory, fId)) return;
      if (
        (img.id && isDeletedPhoto(String(img.id))) ||
        (img.title && isDeletedPhoto(img.title)) ||
        (img.description && isDeletedPhoto(img.description)) ||
        (img.image && isDeletedPhoto(img.image))
      ) {
        return;
      }

      const targetFolder = ensureFolderPath(rawCategory, { id: fId });
      if (!targetFolder) return;

      const resolvedSrc = resolveGalleryImageSrc(img.image);
      const photoItem: GalleryPhotoItem = {
        id: img.id,
        src: resolvedSrc,
        title: img.title || `${targetFolder.name} Photo`,
        desc: img.description || "Brotherhood Matriculation Higher Secondary School Celebration",
        folderId: targetFolder.id,
        folderName: targetFolder.path,
        date: img.created_at
          ? new Date(img.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" })
          : "Recent",
      };

      const filename = (img.image || "").split("/").pop()?.toLowerCase();
      const existingIdx = targetFolder.photos.findIndex((p) => {
        const pFilename = (p.src || "").split("/").pop()?.toLowerCase();
        return (
          (filename && pFilename && (pFilename.includes(filename) || filename.includes(pFilename))) ||
          ((p.title || "").toLowerCase() === (photoItem.title || "").toLowerCase() && Boolean(p.title)) ||
          p.src === photoItem.src
        );
      });

      if (existingIdx !== -1) {
        targetFolder.photos[existingIdx].id = img.id;
        targetFolder.photos[existingIdx].title = photoItem.title;
        targetFolder.photos[existingIdx].desc = photoItem.desc;
        if (img.image && (img.image.startsWith("http") || img.image.startsWith("data:"))) {
          targetFolder.photos[existingIdx].src = resolvedSrc;
        }
      } else {
        targetFolder.photos.push(photoItem);
      }
      folderMap.set(key, targetFolder);
    });
  }

  // 4. Purge deleted photos & wire parent -> subfolders tree
  folderMap.forEach((folder) => {
    folder.photos = folder.photos.filter(
      (p) =>
        !isDeletedPhoto(String(p.id || "")) &&
        !isDeletedPhoto(p.title || "") &&
        !isDeletedPhoto(p.desc || "") &&
        !isDeletedPhoto(p.src || "")
    );
    folder.subfolders = [];
  });

  const rootFolders: GalleryFolderItem[] = [];
  const folderById = new Map<string, GalleryFolderItem>();

  folderMap.forEach((folder) => {
    folderById.set(folder.id.toLowerCase(), folder);
    if (folder.parentPath) {
      const parent = folderMap.get(folder.parentPath.toLowerCase());
      if (parent) {
        parent.subfolders!.push(folder);
        return;
      }
    }
    rootFolders.push(folder);
  });

  const computeTotalPhotos = (folder: GalleryFolderItem): number => {
    const childSum = (folder.subfolders || []).reduce((acc, sub) => acc + computeTotalPhotos(sub), 0);
    folder.totalPhotosCount = folder.photos.length + childSum;
    return folder.totalPhotosCount;
  };
  rootFolders.forEach(computeTotalPhotos);

  return {
    rootFolders,
    allFolders: Array.from(folderMap.values()),
    folderByPath: folderMap,
    folderById,
  };
}

export function getMergedGalleryFolders(
  apiImages: any[],
  deletedFolderIds: string[] = [],
  customFolderMeta: Record<string, any> = {},
  deletedPhotoIds: string[] = []
): GalleryFolderItem[] {
  return buildGalleryTree(apiImages, deletedFolderIds, customFolderMeta, deletedPhotoIds).allFolders;
}

export function getFolderCoverSrc(folder: GalleryFolderItem): string {
  if (folder.photos.length > 0) {
    return resolveGalleryImageSrc(folder.photos[0].src);
  }
  for (const sub of folder.subfolders || []) {
    if (sub.photos.length > 0) {
      return resolveGalleryImageSrc(sub.photos[0].src);
    }
  }
  return resolveGalleryImageSrc("");
}
