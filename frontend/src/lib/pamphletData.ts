import defaultPamphletImg from "../images/admission-pamphlet-default.jpg";

export const ADMISSION_PAMPHLET_PAGE_SLUG = "admission-pamphlet-config";
export const DEFAULT_PAMPHLET_IMAGE = defaultPamphletImg;

export interface AdmissionPamphletConfig {
  enabled: boolean;
  image: string;
  title?: string;
  updatedAt?: string;
}

const LOCAL_STORAGE_KEY = "brotherhood_admission_pamphlet_v1";

export function getLocalPamphletOverride(): AdmissionPamphletConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.enabled === "boolean") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLocalPamphletOverride(cfg: AdmissionPamphletConfig) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cfg));
}

export function extractPamphletConfigFromPages(pages?: any[]): AdmissionPamphletConfig {
  if (Array.isArray(pages)) {
    const cfgPage = pages.find((p) => p?.slug === ADMISSION_PAMPHLET_PAGE_SLUG);
    if (cfgPage && cfgPage.content_blocks && typeof cfgPage.content_blocks.enabled === "boolean") {
      return {
        enabled: cfgPage.content_blocks.enabled,
        image: cfgPage.content_blocks.image || "",
        title: cfgPage.content_blocks.title || "Admissions Open",
        updatedAt: cfgPage.content_blocks.updatedAt,
      };
    }
  }

  const localOverride = getLocalPamphletOverride();
  if (localOverride) {
    return localOverride;
  }

  return {
    enabled: true,
    image: DEFAULT_PAMPHLET_IMAGE,
    title: "Admissions Open 2027-2028",
  };
}
