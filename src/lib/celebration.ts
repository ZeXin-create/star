const FIRST_UPLOAD_KEY = "stellar-first-upload-celebrated";

export function hasCelebratedFirstUpload(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(FIRST_UPLOAD_KEY) === "1";
  } catch {
    return true;
  }
}

export function markFirstUploadCelebrated(): void {
  try {
    localStorage.setItem(FIRST_UPLOAD_KEY, "1");
  } catch {
    // ignore
  }
}
