import type { SavedSetup } from "./types";

const STORAGE_KEY = "hold_on_family_setup_v1";
const SETUP_EVENT = "holdon:setup-changed";

export const EMPTY_SETUP: SavedSetup = {
  contactName: "",
  whatsappNumber: "",
  safeWord: "",
};

let cachedRaw: string | null | undefined;
let cachedValue: SavedSetup = EMPTY_SETUP;

/**
 * Reads optional calm-time family setup from localStorage safely.
 * Returns a referentially stable snapshot for useSyncExternalStore.
 */
export function loadSetup(): SavedSetup {
  if (typeof window === "undefined") {
    return EMPTY_SETUP;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedValue;
    }
    cachedRaw = raw;

    if (!raw) {
      cachedValue = EMPTY_SETUP;
      return cachedValue;
    }

    const parsed = JSON.parse(raw) as Partial<SavedSetup> | null;
    if (!parsed || typeof parsed !== "object") {
      cachedValue = EMPTY_SETUP;
      return cachedValue;
    }

    cachedValue = {
      contactName:
        typeof parsed.contactName === "string" ? parsed.contactName.trim() : "",
      whatsappNumber:
        typeof parsed.whatsappNumber === "string"
          ? parsed.whatsappNumber.trim()
          : "",
      safeWord:
        typeof parsed.safeWord === "string" ? parsed.safeWord.trim() : "",
    };
    return cachedValue;
  } catch {
    return EMPTY_SETUP;
  }
}

export function getServerSetupSnapshot(): SavedSetup {
  return EMPTY_SETUP;
}

export function subscribeSetup(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      onStoreChange();
    }
  };
  const handleCustom = () => onStoreChange();

  window.addEventListener("storage", handleStorage);
  window.addEventListener(SETUP_EVENT, handleCustom);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(SETUP_EVENT, handleCustom);
  };
}

/**
 * Persists optional family setup to localStorage safely.
 */
export function saveSetup(setup: SavedSetup): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const cleaned: SavedSetup = {
      contactName: setup.contactName.trim(),
      whatsappNumber: setup.whatsappNumber.trim(),
      safeWord: setup.safeWord.trim(),
    };
    const serialized = JSON.stringify(cleaned);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedValue = cleaned;
    window.dispatchEvent(new Event(SETUP_EVENT));
    return true;
  } catch {
    return false;
  }
}

/**
 * Clears saved family setup from localStorage safely.
 */
export function clearSetup(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(STORAGE_KEY);
    cachedRaw = null;
    cachedValue = EMPTY_SETUP;
    window.dispatchEvent(new Event(SETUP_EVENT));
  } catch {
    // Ignore blocked storage errors
  }
}
