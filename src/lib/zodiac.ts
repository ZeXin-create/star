export type ZodiacSign =
  | "aries"
  | "taurus"
  | "gemini"
  | "cancer"
  | "leo"
  | "virgo"
  | "libra"
  | "scorpio"
  | "sagittarius"
  | "capricorn"
  | "aquarius"
  | "pisces";

export const ZODIAC_LABELS: Record<ZodiacSign, string> = {
  aries: "白羊座 ♈",
  taurus: "金牛座 ♉",
  gemini: "双子座 ♊",
  cancer: "巨蟹座 ♋",
  leo: "狮子座 ♌",
  virgo: "处女座 ♍",
  libra: "天秤座 ♎",
  scorpio: "天蝎座 ♏",
  sagittarius: "射手座 ♐",
  capricorn: "摩羯座 ♑",
  aquarius: "水瓶座 ♒",
  pisces: "双鱼座 ♓",
};

/** Normalized star positions + edges for mini constellation SVG (viewBox 0 0 40 40). */
export const ZODIAC_STARS: Record<
  ZodiacSign,
  { points: [number, number][]; edges: [number, number][] }
> = {
  aries: {
    points: [
      [8, 28],
      [18, 12],
      [28, 18],
      [32, 8],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
  },
  taurus: {
    points: [
      [10, 10],
      [30, 12],
      [22, 22],
      [12, 30],
      [28, 32],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
  },
  gemini: {
    points: [
      [12, 8],
      [12, 32],
      [28, 8],
      [28, 32],
      [20, 20],
    ],
    edges: [
      [0, 1],
      [2, 3],
      [0, 4],
      [2, 4],
    ],
  },
  cancer: {
    points: [
      [10, 20],
      [18, 10],
      [26, 14],
      [32, 24],
      [20, 32],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
    ],
  },
  leo: {
    points: [
      [8, 30],
      [14, 14],
      [24, 8],
      [34, 16],
      [28, 28],
      [16, 32],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
    ],
  },
  virgo: {
    points: [
      [10, 8],
      [20, 12],
      [30, 10],
      [26, 22],
      [14, 28],
      [8, 34],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
    ],
  },
  libra: {
    points: [
      [8, 20],
      [32, 20],
      [14, 10],
      [26, 10],
      [20, 32],
    ],
    edges: [
      [0, 1],
      [2, 3],
      [2, 0],
      [3, 1],
      [0, 4],
      [1, 4],
    ],
  },
  scorpio: {
    points: [
      [6, 12],
      [14, 18],
      [22, 14],
      [28, 22],
      [34, 30],
      [30, 34],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
    ],
  },
  sagittarius: {
    points: [
      [8, 32],
      [16, 24],
      [24, 16],
      [32, 8],
      [28, 28],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
  },
  capricorn: {
    points: [
      [10, 10],
      [20, 8],
      [30, 16],
      [26, 28],
      [14, 32],
      [8, 22],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
    ],
  },
  aquarius: {
    points: [
      [8, 14],
      [16, 10],
      [24, 14],
      [32, 10],
      [20, 28],
      [12, 32],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [1, 4],
      [4, 5],
    ],
  },
  pisces: {
    points: [
      [10, 12],
      [10, 28],
      [30, 12],
      [30, 28],
      [20, 20],
    ],
    edges: [
      [0, 1],
      [2, 3],
      [0, 4],
      [2, 4],
      [1, 4],
      [3, 4],
    ],
  },
};

const ZODIAC_ORDER: ZodiacSign[] = [
  "aries",
  "taurus",
  "gemini",
  "cancer",
  "leo",
  "virgo",
  "libra",
  "scorpio",
  "sagittarius",
  "capricorn",
  "aquarius",
  "pisces",
];

export function zodiacFromBirthday(birthday: string | null | undefined): ZodiacSign {
  if (!birthday) return "leo";
  try {
    const d = new Date(birthday);
    if (Number.isNaN(d.getTime())) return "leo";
    const month = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return "aries";
    if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return "taurus";
    if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return "gemini";
    if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return "cancer";
    if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return "leo";
    if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return "virgo";
    if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return "libra";
    if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return "scorpio";
    if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return "sagittarius";
    if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return "capricorn";
    if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return "aquarius";
    return "pisces";
  } catch {
    return "leo";
  }
}

export function zodiacFromSeed(seed: string): ZodiacSign {
  const hash = seed.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return ZODIAC_ORDER[hash % ZODIAC_ORDER.length];
}

export function resolveZodiac(
  birthday: string | null | undefined,
  fallbackSeed: string,
): ZodiacSign {
  if (birthday) return zodiacFromBirthday(birthday);
  return zodiacFromSeed(fallbackSeed);
}
