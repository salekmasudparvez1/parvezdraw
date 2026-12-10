export type CanvasPresetCategory = "print" | "social" | "video" | "freeform";

export interface CanvasPreset {
  id: string;
  name: string;
  width: number;
  height: number;
  ratioLabel: string;
  subtitle: string;
  category: CanvasPresetCategory;
  /** Optional physical size label (e.g., 210 × 297 mm) */
  physicalLabel?: string;
}

export const ARTBOARD_ELEMENT_ID = "vision-artboard-frame";

export const CANVAS_PRESETS: CanvasPreset[] = [
  {
    id: "a4",
    name: "A4 Document",
    width: 794,
    height: 1123,
    ratioLabel: "1:1.414",
    subtitle: "Standard print sheet",
    physicalLabel: "210 × 297 mm",
    category: "print",
  },
  {
    id: "reels",
    name: "Reels / Story / TikTok",
    width: 1080,
    height: 1920,
    ratioLabel: "9:16",
    subtitle: "Vertical video & story",
    category: "social",
  },
  {
    id: "ig-post",
    name: "Social Post (Square)",
    width: 1080,
    height: 1080,
    ratioLabel: "1:1",
    subtitle: "Instagram & square feed",
    category: "social",
  },
  {
    id: "ig-portrait",
    name: "Portrait Post",
    width: 1080,
    height: 1350,
    ratioLabel: "4:5",
    subtitle: "Tall social feed card",
    category: "social",
  },
  {
    id: "presentation",
    name: "Presentation / Full HD",
    width: 1920,
    height: 1080,
    ratioLabel: "16:9",
    subtitle: "Widescreen deck & video",
    category: "video",
  },
  {
    id: "youtube",
    name: "YouTube Thumbnail",
    width: 1280,
    height: 720,
    ratioLabel: "16:9",
    subtitle: "HD video thumbnail",
    category: "video",
  },
  {
    id: "fb-post",
    name: "Facebook / LinkedIn Post",
    width: 1200,
    height: 630,
    ratioLabel: "1.91:1",
    subtitle: "Shared link & feed banner",
    category: "social",
  },
  {
    id: "x-banner",
    name: "Social Header Banner",
    width: 1500,
    height: 500,
    ratioLabel: "3:1",
    subtitle: "X / profile cover",
    category: "social",
  },
  {
    id: "a3",
    name: "A3 Poster",
    width: 1123,
    height: 1587,
    ratioLabel: "1:1.414",
    subtitle: "Large print layout",
    physicalLabel: "297 × 420 mm",
    category: "print",
  },
  {
    id: "a5",
    name: "A5 Flyer",
    width: 559,
    height: 794,
    ratioLabel: "1:1.414",
    subtitle: "Compact leaflet & note",
    physicalLabel: "148 × 210 mm",
    category: "print",
  },
  {
    id: "letter",
    name: "US Letter",
    width: 816,
    height: 1056,
    ratioLabel: "8.5:11",
    subtitle: "North American print",
    physicalLabel: "8.5 × 11 in",
    category: "print",
  },
  {
    id: "uhd-4k",
    name: "4K Ultra HD",
    width: 3840,
    height: 2160,
    ratioLabel: "16:9",
    subtitle: "High-res display frame",
    category: "video",
  },
  {
    id: "infinite",
    name: "Infinite Whiteboard",
    width: 0,
    height: 0,
    ratioLabel: "Freeform",
    subtitle: "Unbounded canvas space",
    category: "freeform",
  },
];

export const findCanvasPresetById = (id?: string | null): CanvasPreset | undefined =>
  id ? CANVAS_PRESETS.find((preset) => preset.id === id) : undefined;
