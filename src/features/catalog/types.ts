export const CASSETTE_GRADES = ["M", "NM", "VG+", "VG", "G", "F"] as const;
export type CassetteGrade = (typeof CASSETTE_GRADES)[number];

export const PLAYBACK_TEST_STATUSES = [
  "tested_working",
  "tested_with_issues",
  "not_tested",
] as const;
export type PlaybackTestStatus = (typeof PLAYBACK_TEST_STATUSES)[number];

export interface CassetteCondition {
  cassetteGrade: CassetteGrade;
  tapeGrade: CassetteGrade;
  jcardGrade: CassetteGrade;
  caseGrade: CassetteGrade;
  playbackTestStatus: PlaybackTestStatus;
  playbackTestNotesId: string;
  playbackTestNotesEn: string;
  physicalDefectsId: string;
  physicalDefectsEn: string;
}

export interface ProductTrack {
  side: "A" | "B";
  trackNumber: number;
  title: string;
  duration?: string;
  previewAudioUrl?: string;
}

export interface ProductCardItem {
  id: string;
  sku: string;
  slug: string;
  albumTitle: string;
  artistName: string;
  genreSlug: string;
  genreLabel: string;
  category: string;
  releaseYear: number | null;
  recordLabel: string;
  countryOfOrigin: string;
  sellingPriceIdr: number;
  compareAtPriceIdr?: number;
  stockQuantity: number;
  isFeatured: boolean;
  isNewArrival: boolean;
  isRareFind: boolean;
  imagePath: string;
  imageAlt: string;
  previewAudioUrl?: string;
  condition: CassetteCondition;
  tracks?: ProductTrack[];
}
