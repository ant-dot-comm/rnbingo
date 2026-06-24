import { useMemo, useState } from "react";
import jsPDF from "jspdf";
import {
  AlertTriangle,
  Download,
  FileDown,
  Music2,
  Pencil,
  Plus,
  Printer,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { CATEGORIES, type Category, type GeneratedBoard, type GeneratedSheet, type GeneratorSettings, type Song } from "./types";
import {
  countByCategory,
  createSongId,
  normalizeText,
  parseGroupedSongList,
  songKey,
  starterSongs,
} from "./data/starterSongs";

type View = "dashboard" | "manager" | "generator";

const SONGS_STORAGE_KEY = "rnbingo:songs:v1";
const TOTAL_SHEETS_STORAGE_KEY = "rnbingo:total-sheets:v1";

const categoryStyles: Record<Category, { color: string; bg: string; text: string; ring: string }> = {
  JAMZ: { color: "#f7941d", bg: "bg-jamz/15", text: "text-jamz", ring: "ring-jamz/35" },
  FEELZ: { color: "#3ca342", bg: "bg-feelz/15", text: "text-feelz", ring: "ring-feelz/35" },
  DANCE: { color: "#1673d2", bg: "bg-dance/15", text: "text-dance", ring: "ring-dance/35" },
  SEXY: { color: "#e11931", bg: "bg-sexy/15", text: "text-sexy", ring: "ring-sexy/35" },
};

const TEMPLATE_IMAGE_URL = "/rnbingo-template.png";
const SHEET_CATEGORY_ORDER: Category[] = ["JAMZ", "FEELZ", "DANCE", "SEXY"];
const TEMPLATE_PIXEL_WIDTH = 769;
const TEMPLATE_PIXEL_HEIGHT = 1024;
const GRID_DIVIDER_GAP_PX = 4;

const boardGridLayout: Record<Category, { left: number; top: number; width: number; height: number }> = {
  JAMZ: { left: 3, top: 22.8783, width: 44.6034, height: 35.1562 },
  FEELZ: { left: 51.6658, top: 22.0703, width: 45.6034, height: 35.1562 },
  DANCE: { left: 3.574, top: 63.5742, width: 45.6034, height: 34.7148 },
  SEXY: { left: 51.6658, top: 63.5742, width: 45.6034, height: 34.7148 },
};

const toTemplatePercent = (value: number) => `${value}%`;

const emptySong = { title: "", artist: "", category: "JAMZ" as Category };

const loadSongs = () => {
  try {
    const stored = localStorage.getItem(SONGS_STORAGE_KEY);
    if (stored) return JSON.parse(stored) as Song[];
  } catch {
    localStorage.removeItem(SONGS_STORAGE_KEY);
  }

  localStorage.setItem(SONGS_STORAGE_KEY, JSON.stringify(starterSongs));
  return starterSongs;
};

const loadTotalSheets = () => {
  const stored = Number(localStorage.getItem(TOTAL_SHEETS_STORAGE_KEY) ?? localStorage.getItem("rnbingo:total-cards:v1"));
  return Number.isFinite(stored) ? stored : 0;
};

const saveSongs = (songs: Song[]) => {
  localStorage.setItem(SONGS_STORAGE_KEY, JSON.stringify(songs));
};

const saveTotalSheets = (count: number) => {
  localStorage.setItem(TOTAL_SHEETS_STORAGE_KEY, String(count));
};

const createRandom = (seed: string) => {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return () => {
    hash += hash << 13;
    hash ^= hash >>> 7;
    hash += hash << 3;
    hash ^= hash >>> 17;
    hash += hash << 5;
    return (hash >>> 0) / 4294967296;
  };
};

const shuffleWith = <T,>(items: T[], random: () => number) => {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
};

const csvEscape = (value: string) => {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
};

const parseCsvLine = (line: string) => {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];

    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      cells.push(normalizeText(current));
      current = "";
    } else {
      current += char;
    }
  }

  cells.push(normalizeText(current));
  return cells;
};

const parseBulkImport = (input: string, existingSongs: Song[]) => {
  const trimmed = input.trim();
  if (!trimmed) {
    return { songs: [], result: { added: 0, skipped: 0, errors: ["Paste songs before importing."] } };
  }

  const lines = trimmed.split(/\r?\n/).filter(Boolean);
  const firstLine = lines[0]?.toLowerCase() ?? "";
  const looksLikeCsv = firstLine.includes("title") && firstLine.includes("artist") && firstLine.includes("category");

  if (!looksLikeCsv) return parseGroupedSongList(trimmed, existingSongs);

  const seen = new Set(existingSongs.map(songKey));
  const songs: Song[] = [];
  const errors: string[] = [];
  let skipped = 0;

  lines.slice(1).forEach((line, index) => {
    const [title, artist, categoryValue] = parseCsvLine(line);
    const category = categoryValue?.toUpperCase() as Category;

    if (!title || !artist || !CATEGORIES.includes(category)) {
      skipped += 1;
      errors.push(`CSV row ${index + 2}: expected title, artist, and one of ${CATEGORIES.join(", ")}.`);
      return;
    }

    const song: Song = {
      id: createSongId({ title, artist, category }, existingSongs.length + songs.length),
      title,
      artist,
      category,
    };
    const key = songKey(song);

    if (seen.has(key)) {
      skipped += 1;
      return;
    }

    seen.add(key);
    songs.push(song);
  });

  return { songs, result: { added: songs.length, skipped, errors } };
};

const generateSheets = (songs: Song[], settings: GeneratorSettings) => {
  const neededSongs = settings.freeSpace ? 24 : 25;
  const random = createRandom(settings.seed || `${Date.now()}-${Math.random()}`);
  const categoryCounts = countByCategory(songs);
  const missingCategories = CATEGORIES.filter((category) => categoryCounts[category] < neededSongs);

  if (missingCategories.length > 0) {
    throw new Error(
      `${missingCategories.join(", ")} ${missingCategories.length === 1 ? "needs" : "need"} at least ${neededSongs} songs because every page includes all four categories.`,
    );
  }

  const generated: GeneratedSheet[] = [];
  const signatures = new Set<string>();

  for (let index = 0; index < settings.count; index += 1) {
    const boards = SHEET_CATEGORY_ORDER.map<GeneratedBoard>((category, categoryIndex) => {
      const pool = songs.filter((song) => song.category === category);
      let picked = shuffleWith(pool, random).slice(0, neededSongs);
      let signature = `${category}:${picked.map((song) => song.id).join("|")}`;
      let retries = 0;

      while (signatures.has(signature) && retries < 25) {
        picked = shuffleWith(pool, random).slice(0, neededSongs);
        signature = `${category}:${picked.map((song) => song.id).join("|")}`;
        retries += 1;
      }

      signatures.add(signature);

      const boardSongs: Array<Song | null> = [...picked];
      if (settings.freeSpace) boardSongs.splice(12, 0, null);

      return {
        id: `${settings.seed || "batch"}-${index + 1}-${category}`,
        roundNumber: categoryIndex + 1,
        category,
        songs: boardSongs,
        hasFreeSpace: settings.freeSpace,
      };
    });

    generated.push({
      id: `${settings.seed || "batch"}-sheet-${index + 1}`,
      sheetNumber: index + 1,
      boards,
    });
  }

  return generated;
};

const downloadCsv = (songs: Song[]) => {
  const rows = [
    ["Title", "Artist", "Category"],
    ...songs.map((song) => [song.title, song.artist, song.category]),
  ];
  const csv = rows.map((row) => row.map(csvEscape).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "rnbingo-set-list.csv";
  link.click();
  URL.revokeObjectURL(url);
};

const drawWrappedText = (
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
  maxFontSize: number,
) => {
  let fontSize = maxFontSize;
  let lines = doc.splitTextToSize(text.toUpperCase(), width - 10) as string[];

  while ((lines.length > 4 || lines.length * fontSize * 1.05 > height - 8) && fontSize > 5) {
    fontSize -= 0.75;
    doc.setFontSize(fontSize);
    lines = doc.splitTextToSize(text.toUpperCase(), width - 10) as string[];
  }

  doc.setFontSize(fontSize);
  const lineHeight = fontSize * 1.08;
  const startY = y + height / 2 - ((lines.length - 1) * lineHeight) / 2 + fontSize / 3;
  lines.forEach((line, index) => {
    doc.text(line, x + width / 2, startY + index * lineHeight, { align: "center" });
  });
};

const drawPdfSongText = (
  doc: jsPDF,
  song: Song | null,
  x: number,
  y: number,
  width: number,
  height: number,
) => {
  if (!song) {
    doc.setFont("AveriaSansLibre", "bold");
    drawWrappedText(doc, "FREE", x, y, width, height, 6.2);
    return;
  }

  let textSize = 5.35;
  let titleLines = doc.splitTextToSize(song.title.toUpperCase(), width - 4) as string[];
  let artistLines = doc.splitTextToSize(song.artist.toUpperCase(), width - 4) as string[];

  while (
    (titleLines.length > 3 || artistLines.length > 2 || (titleLines.length + artistLines.length) * textSize * 1.02 > height - 4) &&
    textSize > 3.75
  ) {
    textSize -= 0.25;
    doc.setFontSize(textSize);
    titleLines = doc.splitTextToSize(song.title.toUpperCase(), width - 4) as string[];
    artistLines = doc.splitTextToSize(song.artist.toUpperCase(), width - 4) as string[];
  }

  titleLines = titleLines.slice(0, 3);
  artistLines = artistLines.slice(0, 2);

  const lineHeight = textSize * 1.04;
  const totalHeight = (titleLines.length + artistLines.length) * lineHeight + 1.5;
  let cursorY = y + height / 2 - totalHeight / 2 + textSize;

  doc.setFont("AveriaSansLibre", "bold");
  doc.setFontSize(textSize);
  titleLines.forEach((line) => {
    doc.text(line, x + width / 2, cursorY, { align: "center" });
    cursorY += lineHeight;
  });

  doc.setFont("AveriaSansLibre", "normal");
  doc.setFontSize(textSize);
  artistLines.forEach((line) => {
    doc.text(line, x + width / 2, cursorY, { align: "center" });
    cursorY += lineHeight;
  });
};

const loadImageDataUrl = async (url: string) =>
  new Promise<string>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Could not prepare the printable template image."));
        return;
      }
      context.drawImage(image, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    image.onerror = () => reject(new Error("Could not load the printable template image."));
    image.src = url;
  });

const arrayBufferToBase64 = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;

  for (let index = 0; index < bytes.length; index += chunkSize) {
    const chunk = bytes.subarray(index, index + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
};

const loadFontBase64 = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load font asset: ${url}`);
  return arrayBufferToBase64(await response.arrayBuffer());
};

const setupPdfFonts = async (doc: jsPDF) => {
  const [regular, bold] = await Promise.all([
    loadFontBase64("/fonts/AveriaSansLibre-Regular.ttf"),
    loadFontBase64("/fonts/AveriaSansLibre-Bold.ttf"),
  ]);

  doc.addFileToVFS("AveriaSansLibre-Regular.ttf", regular);
  doc.addFont("AveriaSansLibre-Regular.ttf", "AveriaSansLibre", "normal");
  doc.addFileToVFS("AveriaSansLibre-Bold.ttf", bold);
  doc.addFont("AveriaSansLibre-Bold.ttf", "AveriaSansLibre", "bold");
};

const drawPdfBoardSongs = (doc: jsPDF, board: GeneratedBoard, pageWidth: number, pageHeight: number) => {
  const layout = boardGridLayout[board.category];
  const gridX = (layout.left / 100) * pageWidth;
  const gridY = (layout.top / 100) * pageHeight;
  const gridWidth = (layout.width / 100) * pageWidth;
  const gridHeight = (layout.height / 100) * pageHeight;
  const cellWidth = gridWidth / 5;
  const cellHeight = gridHeight / 5;
  const gapX = (GRID_DIVIDER_GAP_PX / TEMPLATE_PIXEL_WIDTH) * pageWidth;
  const gapY = (GRID_DIVIDER_GAP_PX / TEMPLATE_PIXEL_HEIGHT) * pageHeight;

  doc.setTextColor(18, 17, 24);

  board.songs.forEach((song, songIndex) => {
    const cellX = gridX + (songIndex % 5) * cellWidth + gapX / 2;
    const cellY = gridY + Math.floor(songIndex / 5) * cellHeight + gapY / 2;
    drawPdfSongText(doc, song, cellX + 2, cellY + 2, cellWidth - gapX - 4, cellHeight - gapY - 4);
  });
};

const exportPdf = async (sheets: GeneratedSheet[]) => {
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "letter" });
  const pageWidth = 612;
  const pageHeight = 792;
  const [templateImage] = await Promise.all([loadImageDataUrl(TEMPLATE_IMAGE_URL), setupPdfFonts(doc)]);

  sheets.forEach((sheet, index) => {
    if (index > 0) doc.addPage();
    doc.addImage(templateImage, "PNG", 0, 0, pageWidth, pageHeight);
    sheet.boards.forEach((board) => drawPdfBoardSongs(doc, board, pageWidth, pageHeight));
  });

  doc.save("rnbingo-sheets.pdf");
};

const Badge = ({ category }: { category: Category }) => (
  <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-black ${categoryStyles[category].bg} ${categoryStyles[category].text}`}>
    {category}
  </span>
);

const SpraySvg = ({ color, className = "" }: { color: string; className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 180 72" className={className}>
    <path d="M10 51c32-27 69-35 155-32" fill="none" stroke={color} strokeLinecap="round" strokeWidth="9" />
    <path d="M24 60c28-13 75-20 136-19" fill="none" stroke="#111118" strokeLinecap="round" strokeWidth="4" />
    <circle cx="29" cy="18" r="6" fill={color} />
    <circle cx="49" cy="10" r="3" fill={color} />
    <circle cx="158" cy="58" r="5" fill={color} />
  </svg>
);

const PrintSheet = ({ sheet }: { sheet: GeneratedSheet }) => (
  <article className="bingo-sheet relative overflow-hidden rounded-[1.75rem] bg-paper shadow-card">
    {sheet.boards.map((board) => {
      const layout = boardGridLayout[board.category];

      return (
        <div
          key={board.id}
          className="template-category-grid"
          style={{
            left: toTemplatePercent(layout.left),
            top: toTemplatePercent(layout.top),
            width: toTemplatePercent(layout.width),
            height: toTemplatePercent(layout.height),
          }}
        >
          {board.songs.map((song, index) => (
            <div key={`${board.id}-${song?.id ?? "free"}-${index}`} className="template-cell">
              {song ? (
                <>
                  <span className="template-song-title">{song.title}</span>
                  <span className="template-song-artist">{song.artist}</span>
                </>
              ) : (
                <span className="template-song-title">FREE</span>
              )}
            </div>
          ))}
        </div>
      );
    })}
  </article>
);

function App() {
  const [view, setView] = useState<View>("dashboard");
  const [songs, setSongs] = useState<Song[]>(loadSongs);
  const [totalSheets, setTotalSheets] = useState(loadTotalSheets);
  const [form, setForm] = useState(emptySong);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<Category | "ALL">("ALL");
  const [bulkText, setBulkText] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [sheets, setSheets] = useState<GeneratedSheet[]>([]);
  const [settings, setSettings] = useState<GeneratorSettings>({
    count: 25,
    freeSpace: false,
    seed: "",
  });

  const counts = useMemo(() => countByCategory(songs), [songs]);
  const lowCategories = CATEGORIES.filter((category) => counts[category] < 25);
  const filteredSongs = useMemo(() => {
    const query = search.toLowerCase();
    return songs.filter((song) => {
      const matchesFilter = categoryFilter === "ALL" || song.category === categoryFilter;
      const matchesSearch = `${song.title} ${song.artist}`.toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [categoryFilter, search, songs]);

  const persistSongs = (nextSongs: Song[]) => {
    setSongs(nextSongs);
    saveSongs(nextSongs);
  };

  const persistTotalSheets = (nextTotal: number) => {
    setTotalSheets(nextTotal);
    saveTotalSheets(nextTotal);
  };

  const addOrUpdateSong = () => {
    setError("");
    setNotice("");
    const title = normalizeText(form.title);
    const artist = normalizeText(form.artist);

    if (!title || !artist) {
      setError("Song title and artist are required.");
      return;
    }

    const nextSong: Song = {
      id: editingId ?? createSongId({ title, artist, category: form.category }, songs.length),
      title,
      artist,
      category: form.category,
    };
    const duplicate = songs.find((song) => song.id !== editingId && songKey(song) === songKey(nextSong));

    if (duplicate) {
      setError(`Duplicate found: "${duplicate.title}" by ${duplicate.artist} is already in ${duplicate.category}.`);
      return;
    }

    const nextSongs = editingId ? songs.map((song) => (song.id === editingId ? nextSong : song)) : [...songs, nextSong];
    persistSongs(nextSongs);
    setForm(emptySong);
    setEditingId(null);
    setNotice(editingId ? "Song updated." : "Song added.");
  };

  const deleteSong = (song: Song) => {
    if (!window.confirm(`Delete "${song.title}" by ${song.artist}?`)) return;
    persistSongs(songs.filter((item) => item.id !== song.id));
    setNotice("Song deleted.");
  };

  const startEditing = (song: Song) => {
    setEditingId(song.id);
    setForm({ title: song.title, artist: song.artist, category: song.category });
    setView("manager");
  };

  const handleBulkImport = () => {
    setError("");
    setNotice("");
    const parsed = parseBulkImport(bulkText, songs);
    if (parsed.songs.length) persistSongs([...songs, ...parsed.songs]);
    setNotice(`Imported ${parsed.result.added} songs. Skipped ${parsed.result.skipped}.`);
    setError(parsed.result.errors.slice(0, 4).join(" "));
    if (parsed.result.added) setBulkText("");
  };

  const handleGenerate = () => {
    setError("");
    setNotice("");
    try {
      const generated = generateSheets(songs, settings);
      setSheets(generated);
      persistTotalSheets(totalSheets + generated.length);
      setNotice(`Generated ${generated.length} four-category sheets${settings.seed ? ` with repeat code "${settings.seed}"` : ""}.`);
    } catch (generationError) {
      setError(generationError instanceof Error ? generationError.message : "Could not generate sheets.");
    }
  };

  const handleDownloadPdf = async () => {
    setError("");
    setNotice("");
    try {
      await exportPdf(sheets);
    } catch (pdfError) {
      setError(pdfError instanceof Error ? pdfError.message : "Could not export the PDF.");
    }
  };

  const resetToSeed = () => {
    if (!window.confirm("Replace your current local set list with the starter set list?")) return;
    persistSongs(starterSongs);
    setNotice("Starter set list restored.");
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-ink text-white shadow-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <button className="group flex items-center gap-3 text-left focus-ring rounded-xl" onClick={() => setView("dashboard")}>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-ink">
              <Music2 aria-hidden="true" />
            </span>
            <span>
              <span className="block font-display text-4xl leading-none tracking-tight">
                R<span className="text-pink-500">&amp;Bingo</span>
              </span>
              <span className="text-xs font-bold uppercase tracking-[0.35em] text-white/60">DJ sheet generator</span>
            </span>
          </button>
          <nav className="flex flex-wrap gap-2" aria-label="Primary">
            {[
              ["dashboard", "Dashboard"],
              ["manager", "Manage Set List"],
              ["generator", "Generate Pages"],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setView(key as View)}
                className={`rounded-full px-4 py-2 text-sm font-black uppercase tracking-wide transition focus-ring ${
                  view === key ? "bg-white text-ink" : "bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8">
        {(notice || error) && (
          <div className="mb-6 grid gap-3" role="status" aria-live="polite">
            {notice && <div className="rounded-2xl border border-green-200 bg-green-50 px-4 py-3 font-bold text-green-800">{notice}</div>}
            {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 font-bold text-red-800">{error}</div>}
          </div>
        )}

        {view === "dashboard" && (
          <section className="grid gap-6">
            <div className="relative overflow-hidden rounded-[2rem] bg-ink p-8 text-white shadow-card">
              <SpraySvg color="#e11931" className="absolute right-10 top-5 h-24 w-64 opacity-80" />
              <Sparkles className="absolute bottom-6 right-8 h-12 w-12 text-jamz" aria-hidden="true" />
              <p className="mb-2 text-sm font-black uppercase tracking-[0.4em] text-white/55">Production-ready browser app</p>
              <h1 className="max-w-3xl font-display text-6xl leading-none tracking-tight md:text-8xl">
                R<span className="text-pink-500">&amp;Bingo</span>
              </h1>
              <p className="mt-4 max-w-2xl text-lg font-semibold text-white/75">
                Manage the DJ set list, generate randomized four-category bingo sheets, and export multi-page PDFs for R&amp;B party nights.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button onClick={() => setView("manager")} className="rounded-full bg-white px-5 py-3 font-black uppercase text-ink focus-ring">
                  Manage Set List
                </button>
                <button onClick={() => setView("generator")} className="rounded-full bg-pink-600 px-5 py-3 font-black uppercase text-white focus-ring">
                  Generate Pages
                </button>
              </div>
            </div>

            {lowCategories.length > 0 && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
                <AlertTriangle className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
                <p className="font-bold">
                  {lowCategories.join(", ")} {lowCategories.length === 1 ? "has" : "have"} fewer than 25 songs. Add more songs before
                  generating no-free-space sheets.
                </p>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-3">
              <StatCard label="Total Songs" value={songs.length} />
              <StatCard label="Generated Sheets" value={totalSheets} />
              <StatCard label="Ready Categories" value={`${CATEGORIES.length - lowCategories.length}/${CATEGORIES.length}`} />
            </div>

            <div className="grid gap-4 md:grid-cols-4">
              {CATEGORIES.map((category) => (
                <div key={category} className={`rounded-3xl bg-white p-5 shadow-sm ring-2 ${categoryStyles[category].ring}`}>
                  <Badge category={category} />
                  <p className="mt-4 font-display text-5xl leading-none">{counts[category]}</p>
                  <p className="mt-1 text-sm font-bold uppercase tracking-wide text-slate-500">Songs</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {view === "manager" && (
          <section className="grid gap-6 lg:grid-cols-[380px_1fr]">
            <div className="space-y-6">
              <Panel title={editingId ? "Edit Song" : "Add Song"} icon={<Plus aria-hidden="true" />}>
                <div className="grid gap-4">
                  <label className="grid gap-2 text-sm font-black uppercase tracking-wide">
                    Song Title
                    <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="input" />
                  </label>
                  <label className="grid gap-2 text-sm font-black uppercase tracking-wide">
                    Artist
                    <input value={form.artist} onChange={(event) => setForm({ ...form, artist: event.target.value })} className="input" />
                  </label>
                  <label className="grid gap-2 text-sm font-black uppercase tracking-wide">
                    Category
                    <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as Category })} className="input">
                      {CATEGORIES.map((category) => (
                        <option key={category}>{category}</option>
                      ))}
                    </select>
                  </label>
                  <div className="flex gap-2">
                    <button onClick={addOrUpdateSong} className="btn-primary flex-1">{editingId ? "Save Changes" : "Add Song"}</button>
                    {editingId && (
                      <button
                        onClick={() => {
                          setEditingId(null);
                          setForm(emptySong);
                        }}
                        className="btn-secondary"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </Panel>

              <Panel title="Bulk Import" icon={<Upload aria-hidden="true" />}>
                <p className="mb-3 text-sm font-semibold text-slate-600">
                  Paste grouped songs under JAMZ, FEELZ, DANCE, and SEXY headings, or CSV with Title, Artist, Category.
                </p>
                <textarea
                  value={bulkText}
                  onChange={(event) => setBulkText(event.target.value)}
                  className="input min-h-40 resize-y font-mono text-sm normal-case"
                  placeholder={'JAMZ:\n"Song Title" - Artist'}
                />
                <button onClick={handleBulkImport} className="btn-primary mt-3 w-full">Import Songs</button>
              </Panel>
            </div>

            <Panel title="Set List Manager" icon={<Music2 aria-hidden="true" />}>
              <div className="mb-4 flex flex-wrap gap-3">
                <label className="relative min-w-64 flex-1">
                  <span className="sr-only">Search songs</span>
                  <Search className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-slate-400" aria-hidden="true" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="input pl-10"
                    placeholder="Search song or artist"
                  />
                </label>
                <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as Category | "ALL")} className="input w-44">
                  <option value="ALL">All categories</option>
                  {CATEGORIES.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
                <button onClick={() => downloadCsv(songs)} className="btn-secondary inline-flex items-center gap-2">
                  <Download className="h-4 w-4" aria-hidden="true" /> CSV Export
                </button>
                <button onClick={resetToSeed} className="btn-danger">Restore Seed</button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <div className="max-h-[680px] overflow-auto">
                  <table className="w-full min-w-[720px] text-left">
                    <thead className="sticky top-0 bg-slate-950 text-xs uppercase tracking-wide text-white">
                      <tr>
                        <th className="px-4 py-3">Title</th>
                        <th className="px-4 py-3">Artist</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {filteredSongs.map((song) => (
                        <tr key={song.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-black">{song.title}</td>
                          <td className="px-4 py-3 text-slate-700">{song.artist}</td>
                          <td className="px-4 py-3"><Badge category={song.category} /></td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-2">
                              <button onClick={() => startEditing(song)} className="icon-btn" aria-label={`Edit ${song.title}`}>
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button onClick={() => deleteSong(song)} className="icon-btn text-red-700" aria-label={`Delete ${song.title}`}>
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Panel>
          </section>
        )}

        {view === "generator" && (
          <section className="grid gap-6 lg:grid-cols-[380px_1fr]">
            <Panel title="Sheet Generator" icon={<Shuffle aria-hidden="true" />}>
              <div className="grid gap-4">
                <label className="grid gap-2 text-sm font-black uppercase tracking-wide">
                  Number of Pages
                  <input
                    type="number"
                    min={1}
                    max={250}
                    value={settings.count}
                    onChange={(event) => setSettings({ ...settings, count: Math.max(1, Number(event.target.value)) })}
                    className="input"
                  />
                </label>
                <label className="grid gap-2 text-sm font-black uppercase tracking-wide">
                  Repeat Code
                  <input
                    value={settings.seed}
                    onChange={(event) => setSettings({ ...settings, seed: event.target.value })}
                    className="input"
                    placeholder="Optional, e.g. friday-night-01"
                  />
                  <span className="text-xs font-semibold normal-case tracking-normal text-slate-500">
                    Optional: use the same repeat code later to recreate the exact same shuffled batch.
                  </span>
                </label>
                <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 font-black uppercase tracking-wide">
                  <input
                    type="checkbox"
                    checked={settings.freeSpace}
                    onChange={(event) => setSettings({ ...settings, freeSpace: event.target.checked })}
                    className="h-5 w-5 accent-pink-600 focus-ring"
                  />
                  Include center free space
                </label>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm font-bold text-slate-600">
                  Every generated page uses the template background and fills all four boards: JAMZ, FEELZ, DANCE, and SEXY.
                </div>
                <button onClick={handleGenerate} className="btn-primary">Generate Pages</button>
                <div className="grid grid-cols-2 gap-2">
                  <button disabled={!sheets.length} onClick={handleDownloadPdf} className="btn-secondary disabled:opacity-40">
                    <FileDown className="mr-2 inline h-4 w-4" aria-hidden="true" /> PDF
                  </button>
                  <button disabled={!sheets.length} onClick={() => window.print()} className="btn-secondary disabled:opacity-40">
                    <Printer className="mr-2 inline h-4 w-4" aria-hidden="true" /> Print
                  </button>
                </div>
              </div>
            </Panel>

            <Panel title="Print Preview" icon={<Printer aria-hidden="true" />}>
              {sheets.length === 0 ? (
                <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-slate-50 p-10 text-center">
                  <p className="font-display text-4xl uppercase text-slate-400">No pages yet</p>
                  <p className="mt-2 font-semibold text-slate-500">Choose how many full four-category pages to generate.</p>
                </div>
              ) : (
                <div className="print-pages">
                  {sheets.map((sheet) => (
                    <div key={sheet.id} className="print-slot">
                      <PrintSheet sheet={sheet} />
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </section>
        )}
      </main>
    </div>
  );
}

const StatCard = ({ label, value }: { label: string; value: number | string }) => (
  <div className="rounded-3xl bg-white p-6 shadow-sm">
    <p className="text-sm font-black uppercase tracking-wide text-slate-500">{label}</p>
    <p className="mt-3 font-display text-6xl leading-none text-ink">{value}</p>
  </div>
);

const Panel = ({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) => (
  <section className="rounded-3xl bg-white p-5 shadow-card">
    <div className="mb-5 flex items-center gap-3">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ink text-white">{icon}</span>
      <h2 className="font-display text-3xl uppercase tracking-tight text-ink">{title}</h2>
    </div>
    {children}
  </section>
);

export default App;
