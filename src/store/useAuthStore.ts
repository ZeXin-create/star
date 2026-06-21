import { create } from "zustand";
import {
  apiFetch,
  clearToken,
  getAuthSessionEpoch,
  getToken,
  setAuthTokens,
  type AuthUser,
} from "@/lib/api";

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  setUser: (user: AuthUser | null) => void;
  completeSession: (user: AuthUser, token: string, refreshToken?: string) => void;
  fetchUser: () => Promise<AuthUser | null>;
  logout: () => void;
  init: () => Promise<void>;
}

function isStaleAuthRequest(epoch: number, tokenAtStart: string | null): boolean {
  return getAuthSessionEpoch() !== epoch || getToken() !== tokenAtStart;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  setUser: (user) => set({ user }),
  completeSession: (user, token, refreshToken) => {
    setAuthTokens(token, refreshToken);
    set({ user, isLoading: false });
  },
  fetchUser: async () => {
    const epoch = getAuthSessionEpoch();
    const tokenAtStart = getToken();
    if (!tokenAtStart) {
      set({ user: null, isLoading: false });
      return null;
    }

    const { data, status } = await apiFetch<AuthUser>("/api/auth/me");
    if (isStaleAuthRequest(epoch, tokenAtStart)) {
      return get().user;
    }

    if (status === 401 || !data) {
      clearToken();
      set({ user: null, isLoading: false });
      return null;
    }

    set({ user: data, isLoading: false });
    return data;
  },
  logout: () => {
    void apiFetch("/api/auth/logout", { method: "POST" });
    clearToken();
    set({ user: null, isLoading: false });
  },
  init: async () => {
    const token = getToken();
    const { user } = get();

    if (user && token) {
      set({ isLoading: false });
      return;
    }

    if (!token) {
      set({ user: null, isLoading: false });
      return;
    }

    set({ isLoading: true });
    await get().fetchUser();
  },
}));
