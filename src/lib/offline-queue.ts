import { openOfflineDb } from "@/lib/offline-db";

const STORE = "requests";
const UPLOAD_STORE = "uploads";

export interface QueuedRequest {
  id: string;
  path: string;
  method: string;
  headers: Record<string, string>;
  body: string | null;
  createdAt: number;
}

export interface QueuedUpload {
  id: string;
  albumId: string;
  fileName: string;
  fileType: string;
  contentHash: string | null;
  blob: Blob;
  createdAt: number;
}

const openDb = openOfflineDb;

function txStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        tx.oncomplete = () => db.close();
        tx.onerror = () => reject(tx.error);
      }),
  );
}

export function isMutatingMethod(method?: string): boolean {
  const m = (method ?? "GET").toUpperCase();
  return m !== "GET" && m !== "HEAD";
}

export async function enqueueRequest(
  path: string,
  options: RequestInit = {},
): Promise<void> {
  const headers: Record<string, string> = {};
  if (options.headers instanceof Headers) {
    options.headers.forEach((v, k) => {
      headers[k] = v;
    });
  } else if (options.headers && typeof options.headers === "object") {
    Object.assign(headers, options.headers as Record<string, string>);
  }

  let body: string | null = null;
  if (typeof options.body === "string") {
    body = options.body;
  }

  const item: QueuedRequest = {
    id: crypto.randomUUID(),
    path,
    method: (options.method ?? "GET").toUpperCase(),
    headers,
    body,
    createdAt: Date.now(),
  };

  await txStore(STORE, "readwrite", (s) => s.add(item));
}

export async function enqueueUpload(
  albumId: string,
  file: File,
  contentHash: string | null,
): Promise<void> {
  const item: QueuedUpload = {
    id: crypto.randomUUID(),
    albumId,
    fileName: file.name,
    fileType: file.type,
    contentHash,
    blob: file,
    createdAt: Date.now(),
  };
  await txStore(UPLOAD_STORE, "readwrite", (s) => s.add(item));
}

export async function listQueuedRequests(): Promise<QueuedRequest[]> {
  return txStore<QueuedRequest[]>(STORE, "readonly", (s) => s.getAll());
}

export async function listQueuedUploads(): Promise<QueuedUpload[]> {
  return txStore<QueuedUpload[]>(UPLOAD_STORE, "readonly", (s) => s.getAll());
}

export async function removeQueuedRequest(id: string): Promise<void> {
  await txStore(STORE, "readwrite", (s) => s.delete(id));
}

export async function removeQueuedUpload(id: string): Promise<void> {
  await txStore(UPLOAD_STORE, "readwrite", (s) => s.delete(id));
}

export async function flushOfflineQueue(
  fetchFn: (path: string, options: RequestInit) => Promise<{ ok: boolean }>,
): Promise<number> {
  const requests = await listQueuedRequests();
  let flushed = 0;

  for (const item of requests.sort((a, b) => a.createdAt - b.createdAt)) {
    const { ok } = await fetchFn(item.path, {
      method: item.method,
      headers: item.headers,
      body: item.body ?? undefined,
    });
    if (!ok) break;
    await removeQueuedRequest(item.id);
    flushed += 1;
  }

  const uploads = await listQueuedUploads();
  for (const item of uploads.sort((a, b) => a.createdAt - b.createdAt)) {
    const formData = new FormData();
    formData.append(
      "files",
      new File([item.blob], item.fileName, { type: item.fileType }),
    );
    const headers: Record<string, string> = {};
    if (item.contentHash) {
      headers["X-Content-Hash"] = item.contentHash;
    }
    const { ok } = await fetchFn(`/api/albums/${item.albumId}/photos`, {
      method: "POST",
      headers,
      body: formData,
    });
    if (!ok) break;
    await removeQueuedUpload(item.id);
    flushed += 1;
  }

  return flushed;
}
