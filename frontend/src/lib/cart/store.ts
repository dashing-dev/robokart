import { addToLines, removeLine, sanitizeLines, setLineQuantity, type CartLine } from "./lines";

/**
 * Tiny external store for the cart, persisted to localStorage (IDs + quantities only) and read
 * through useSyncExternalStore so server and first client render agree (empty), then update.
 * Storage may be unavailable (private mode, blocked): the cart then works for the current page
 * session only. Every storage access is wrapped in try/catch.
 */

const KEY = "robokart.cart.v1";
const EMPTY: CartLine[] = [];

let snapshot: CartLine[] = EMPTY;
let initialised = false;
const listeners = new Set<() => void>();

function read(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? sanitizeLines(JSON.parse(raw)) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

function init() {
  if (initialised || typeof window === "undefined") return;
  initialised = true;
  snapshot = read();
  // Keep multiple tabs in sync.
  window.addEventListener("storage", (event) => {
    if (event.key === KEY || event.key === null) {
      snapshot = read();
      emit();
    }
  });
}

function commit(next: CartLine[]) {
  snapshot = next.length === 0 ? EMPTY : next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(snapshot));
  } catch {
    // Storage unavailable: keep the in-memory cart.
  }
  emit();
}

export const cartStore = {
  subscribe(listener: () => void) {
    init();
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot(): CartLine[] {
    init();
    return snapshot;
  },
  getServerSnapshot(): CartLine[] {
    return EMPTY;
  },
  add(line: CartLine) {
    init();
    commit(addToLines(snapshot, line));
  },
  setQuantity(productId: string, quantity: number) {
    init();
    commit(setLineQuantity(snapshot, productId, quantity));
  },
  remove(productId: string) {
    init();
    commit(removeLine(snapshot, productId));
  },
  clear() {
    init();
    commit(EMPTY);
  },
};
