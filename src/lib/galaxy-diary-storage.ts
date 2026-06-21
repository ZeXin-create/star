export interface GalaxyDiaryEntry {
  id: string;
  text: string;
  nickname: string;
  createdAt: string;
  kind?: "message" | "wish";
  /** Override text shown on 3D floating sprites */
  floatLabel?: string;
}

const STORAGE_KEY = "galaxy-diary-entries";
const MAX_ENTRIES = 20;

const MOCK_ENTRIES: GalaxyDiaryEntry[] = [
  {
    id: "mock-1",
    text: "今夜星河很静，把思念寄存在这里。",
    nickname: "匿名旅人",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "mock-2",
    text: "和 TA 的共同相册，是我们私人的小宇宙。",
    nickname: "星尘恋人",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "mock-3",
    text: "路过银河，留下一句祝福。",
    nickname: "拾光者",
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
];

export function loadDiaryEntries(): GalaxyDiaryEntry[] {
  if (typeof window === "undefined") return MOCK_ENTRIES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(MOCK_ENTRIES));
      return MOCK_ENTRIES;
    }
    const parsed = JSON.parse(raw) as GalaxyDiaryEntry[];
    return parsed.slice(0, MAX_ENTRIES);
  } catch {
    return MOCK_ENTRIES;
  }
}

export function saveDiaryEntry(text: string, nickname: string): GalaxyDiaryEntry[] {
  const trimmed = text.trim().slice(0, 50);
  const nick = nickname.trim().slice(0, 16) || "匿名旅人";
  const entry: GalaxyDiaryEntry = {
    id: `d-${Date.now()}`,
    text: trimmed,
    nickname: nick,
    createdAt: new Date().toISOString(),
  };
  const prev = loadDiaryEntries();
  const next = [entry, ...prev].slice(0, MAX_ENTRIES);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export { MAX_ENTRIES as GALAXY_DIARY_MAX };
