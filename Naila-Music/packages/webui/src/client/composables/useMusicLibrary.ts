import { computed, onMounted, onUnmounted, ref } from "vue";
import { normalizeTrack, type FavoriteTrack } from "./useFavoriteTracks";

export type LocalPlaylist = { id: string; name: string; tracks: FavoriteTrack[]; pinned: boolean };
export type ListeningEntry = { track: FavoriteTrack; playedAt: number };

type Library = { playlists: LocalPlaylist[]; history: ListeningEntry[] };

const storagePrefix = "naila-library-v1:";
const historyLimit = 50;
const playlistNameLimit = 80;
const emptyLibrary = (): Library => ({ playlists: [], history: [] });

function asRecord(value: unknown): Record<string, unknown> | undefined {
 return value !== null && typeof value === "object" ? value as Record<string, unknown> : undefined;
}

function trackList(items: unknown): FavoriteTrack[] {
 if (!Array.isArray(items)) return [];
 return items.flatMap(item => {
  const track = normalizeTrack(item);
  return track ? [track] : [];
 });
}

function cleanName(value: unknown): string {
 return typeof value === "string" ? value.trim().slice(0, playlistNameLimit) : "";
}

function readLibrary(key: string): Library {
 const raw = localStorage.getItem(key);
 let saved: Record<string, unknown> | undefined;
 try {
  saved = asRecord(raw ? JSON.parse(raw) : null);
 } catch {
  return emptyLibrary();
 }
 const playlists: LocalPlaylist[] = [];
 const playlistIds = new Set<string>();
 for (const item of Array.isArray(saved?.playlists) ? saved.playlists : []) {
  const playlist = asRecord(item);
  const id = playlist?.id;
  const name = cleanName(playlist?.name);
  if (typeof id !== "string" || !id || !name || playlistIds.has(id)) continue;
  const tracks = trackList(playlist?.tracks);
  if (!tracks.length) continue;
  playlists.push({ id, name, tracks, pinned: playlist?.pinned === true });
  playlistIds.add(id);
 }

 const entries: ListeningEntry[] = [];
 for (const item of Array.isArray(saved?.history) ? saved.history : []) {
  const entry = asRecord(item);
  const track = normalizeTrack(entry?.track);
  const playedAt = entry?.playedAt;
  if (track && typeof playedAt === "number" && Number.isFinite(playedAt) && playedAt > 0 && playedAt <= 8.64e15) {
   entries.push({ track, playedAt });
  }
 }
 const seen = new Set<string>();
 const history = entries.sort((a, b) => b.playedAt - a.playedAt).filter(entry => {
  if (seen.has(entry.track.uri)) return false;
  seen.add(entry.track.uri);
  return true;
 }).slice(0, historyLimit);
 return { playlists, history };
}

export function useMusicLibrary() {
 const library = ref<Library>(emptyLibrary());
 const playlists = computed(() => [...library.value.playlists].sort((a, b) => Number(b.pinned) - Number(a.pinned)));
 const history = computed(() => library.value.history);
 const libraryStatus = ref("");
 let storageKey: string | undefined;
 let accountVersion = 0;
 let lastPlayedUri: string | undefined;

 function refreshLibrary() {
  if (!storageKey) return;
  try {
   library.value = readLibrary(storageKey);
  } catch {
   libraryStatus.value = "Impossible de charger ta bibliothèque sur cet appareil.";
  }
 }

 function loadLibrary(accountId: unknown) {
  const key = typeof accountId === "string" && accountId ? storagePrefix + accountId : undefined;
  if (storageKey !== key) {
   accountVersion++;
   library.value = emptyLibrary();
   lastPlayedUri = undefined;
  }
  storageKey = key;
  libraryStatus.value = "";
  refreshLibrary();
 }

 async function updateLibrary(
  change: (saved: Library) => Library | undefined,
  errorMessage: string,
  reportSuccess = true,
 ): Promise<boolean> {
  const key = storageKey;
  const version = accountVersion;
  if (!key) return false;
  const update = () => {
   if (accountVersion !== version) return false;
   const changed = change(readLibrary(key));
   if (!changed) return false;
   localStorage.setItem(key, JSON.stringify(changed));
   library.value = changed;
   if (reportSuccess) libraryStatus.value = "";
   return true;
  };
  try {
   const locks = window.navigator?.locks;
   return locks ? await locks.request(key, update) : update();
  } catch {
   if (accountVersion === version) libraryStatus.value = errorMessage;
   return false;
  }
 }

 async function savePlaylist(name: string, items: unknown[]): Promise<boolean> {
  const title = cleanName(name);
  if (!title) {
   libraryStatus.value = "Donne un nom à ta playlist.";
   return false;
  }
  const tracks = trackList(items);
  if (!tracks.length) {
   libraryStatus.value = "Ajoute au moins un morceau à la file de lecture.";
   return false;
  }
  return updateLibrary(saved => ({
   ...saved,
   playlists: [{ id: crypto.randomUUID(), name: title, tracks, pinned: false }, ...saved.playlists],
  }), "Impossible d’enregistrer ta playlist sur cet appareil.");
 }

 async function renamePlaylist(id: string, name: string): Promise<boolean> {
  const title = cleanName(name);
  if (!title) {
   libraryStatus.value = "Donne un nom à ta playlist.";
   return false;
  }
  return updateLibrary(saved => {
   if (!saved.playlists.some(playlist => playlist.id === id)) return;
   return {
    ...saved,
    playlists: saved.playlists.map(playlist => playlist.id === id ? { ...playlist, name: title } : playlist),
   };
  }, "Impossible de renommer ta playlist sur cet appareil.");
 }

 async function togglePlaylistPin(id: string): Promise<boolean> {
  return updateLibrary(saved => {
   if (!saved.playlists.some(playlist => playlist.id === id)) return;
   return {
    ...saved,
    playlists: saved.playlists.map(playlist => playlist.id === id ? { ...playlist, pinned: !playlist.pinned } : playlist),
   };
  }, "Impossible de modifier l’épinglage de ta playlist sur cet appareil.");
 }

 async function deletePlaylist(id: string): Promise<boolean> {
  return updateLibrary(saved => {
   const remaining = saved.playlists.filter(playlist => playlist.id !== id);
   return remaining.length < saved.playlists.length ? { ...saved, playlists: remaining } : undefined;
  }, "Impossible de supprimer ta playlist sur cet appareil.");
 }

 async function recordTrack(item: unknown): Promise<boolean> {
  const track = normalizeTrack(item);
  if (!track) {
   lastPlayedUri = undefined;
   return false;
  }
  if (!storageKey || track.uri === lastPlayedUri) return false;
  lastPlayedUri = track.uri;
  const entry = { track, playedAt: Date.now() };
  return updateLibrary(saved => ({
   ...saved,
   history: [entry, ...saved.history.filter(previous => previous.track.uri !== track.uri)].slice(0, historyLimit),
  }), "Impossible d’enregistrer ton historique sur cet appareil.", false);
 }

 function onStorageChange(event: StorageEvent) {
  if (storageKey && (event.key === storageKey || event.key === null)) refreshLibrary();
 }
 onMounted(() => window.addEventListener("storage", onStorageChange));
 onUnmounted(() => {
  accountVersion++;
  storageKey = undefined;
  window.removeEventListener("storage", onStorageChange);
 });

 return { playlists, history, libraryStatus, loadLibrary, savePlaylist, renamePlaylist, togglePlaylistPin, deletePlaylist, recordTrack };
}
