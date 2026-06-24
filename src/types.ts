export const CATEGORIES = ["JAMZ", "FEELZ", "DANCE", "SEXY"] as const;

export type Category = (typeof CATEGORIES)[number];

export type Song = {
  id: string;
  title: string;
  artist: string;
  category: Category;
};

export type GeneratedBoard = {
  id: string;
  roundNumber: number;
  category: Category;
  songs: Array<Song | null>;
  hasFreeSpace: boolean;
};

export type GeneratedSheet = {
  id: string;
  sheetNumber: number;
  boards: GeneratedBoard[];
};

export type GeneratorSettings = {
  count: number;
  freeSpace: boolean;
  seed: string;
};

export type ImportResult = {
  added: number;
  skipped: number;
  errors: string[];
};
