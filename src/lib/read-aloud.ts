/** Web Speech API helpers for accessibility read-aloud mode */

const READ_ALOUD_KEY = "stellar-read-aloud";

export function isReadAloudEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(READ_ALOUD_KEY) === "1";
  } catch {
    return false;
  }
}

export function setReadAloudEnabled(enabled: boolean) {
  try {
    localStorage.setItem(READ_ALOUD_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopReadAloud() {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

export function pauseReadAloud() {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.pause();
}

export function resumeReadAloud() {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.resume();
}

export function isReadAloudPaused(): boolean {
  if (!isSpeechSupported()) return false;
  return window.speechSynthesis.paused;
}

export function isReadAloudSpeaking(): boolean {
  if (!isSpeechSupported()) return false;
  return window.speechSynthesis.speaking;
}

export function speakPageText(text: string, lang = "zh-CN") {
  if (!isSpeechSupported() || !text.trim()) return;
  stopReadAloud();

  const utterance = new SpeechSynthesisUtterance(text.trim());
  utterance.lang = lang;
  utterance.rate = 0.95;
  utterance.pitch = 1;

  const voices = window.speechSynthesis.getVoices();
  const zhVoice =
    voices.find((v) => v.lang.startsWith("zh")) ??
    voices.find((v) => v.lang.includes("CN"));
  if (zhVoice) utterance.voice = zhVoice;

  window.speechSynthesis.speak(utterance);
}

export function buildPageSpeech(params: {
  isCover?: boolean;
  title?: string;
  caption?: string;
  pageIndex?: number;
}): string {
  const parts: string[] = [];
  if (params.isCover && params.title) {
    parts.push(`封面，${params.title}`);
  }
  if (params.caption?.trim()) {
    parts.push(params.caption.trim());
  } else if (!params.isCover && params.pageIndex != null) {
    parts.push(`第 ${params.pageIndex + 1} 页`);
  }
  return parts.join("。");
}
