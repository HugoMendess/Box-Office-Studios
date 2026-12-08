import { stateToTxt, txtToState } from "./txtdb";
import type { GameState } from "./types";

const DB_NAME = "box-office-studios-db";
const STORE = "saves";
const KEY = "current";

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export async function loadLocalDbSave(): Promise<GameState | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(KEY);
    req.onsuccess = () => {
      const raw = typeof req.result === "string" ? req.result : "";
      resolve(raw ? txtToState(raw) : null);
      db.close();
    };
    req.onerror = () => { resolve(null); db.close(); };
  });
}

export async function clearLocalDbSave() {
  const db = await openDb();
  if (!db) return;
  return new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(KEY);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); resolve(); };
  });
}

export async function persistLocalDb(state: GameState | null, txt?: string) {
  const db = await openDb();
  if (!db) return;
  return new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    if (state) store.put(txt || stateToTxt(state), KEY);
    else store.delete(KEY);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); resolve(); };
  });
}
