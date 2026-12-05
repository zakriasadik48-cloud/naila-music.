import { computed, onMounted, onUnmounted, ref } from "vue";

export type FavoriteTrack = {
 id: string;
 uri: string;
 name: string;
 artists: string[];
 image?: string;
};

const storagePrefix = "naila-favorites-v1:";

function asRecord(value: unknown): Record<string, unknown> | undefined {
 return value !== null && typeof value === "object" ? value as Record<string, unknown> : undefined;
}

function trackUri(value: unknown): string | undefined {
 const item = asRecord(value);
 const original = asRecord(item?.linked_from)?.uri;
 for (const uri of [original, item?.uri]) {
  if (typeof uri === "string" && /^spotify:track:[A-Za-z0-9]+$/.test(uri)) return uri;
 }
}

function coverUrl(value: unknown): string | undefined {
 if (typeof value !== "string") return;
 try {
  const url = new URL(value);
  if (url.protocol === "https:") return url.href;
 } catch {
  return;
 }
}

export function normalizeTrack(value: unknown): FavoriteTrack | undefined {
 const item = asRecord(value);
 const uri = trackUri(item);
 if (!item || !uri || typeof item.name !== "string" || !item.name.trim()) return;

 const artists = Array.isArray(item.artists)
  ? item.artists.flatMap(artist => {
    const name = typeof artist === "string" ? artist : asRecord(artist)?.name;
    return typeof name === "string" && name.trim() ? [name.trim()] : [];
   })
  : [];
 const albumImages = asRecord(item.album)?.images;
 const image = coverUrl(item.image)
  ?? (Array.isArray(albumImages) ? coverUrl(asRecord(albumImages[0])?.url) : undefined);
 return { id: uri.slice("spotify:track:".length), uri, name: item.name.trim(), artists, image };
}

function readFavorites(key: string) {
 const raw = localStorage.getItem(key);
 let items: unknown;
 try {
  items = raw ? JSON.parse(raw) : [];
 } catch {
  return [];
 }
 if (!Array.isArray(items)) return [];

 const seen = new Set<string>();
 const saved: FavoriteTrack[] = [];
 for (const item of items) {
  const track = normalizeTrack(item);
  if (!track || seen.has(track.uri)) continue;
  saved.push(track);
  seen.add(track.uri);
 }
 return saved;
}

export function useFavoriteTracks() {
 const favorites = ref<FavoriteTrack[]>([]);
 const favoriteStatus = ref("");
 const favoriteUris = computed(() => new Set(favorites.value.map(track => track.uri)));
 let storageKey: string | undefined;

 function refreshFavorites() {
  if (!storageKey) return;
  try {
   favorites.value = readFavorites(storageKey);
   favoriteStatus.value = "";
  } catch {
   favoriteStatus.value = "Impossible de charger tes favoris sur cet appareil.";
  }
 }

 function loadFavorites(accountId: unknown) {
  const key = typeof accountId === "string" && accountId ? storagePrefix + accountId : undefined;
  if (storageKey !== key) favorites.value = [];
  storageKey = key;
  favoriteStatus.value = "";
  refreshFavorites();
 }

 function isFavorite(item: unknown) {
  return favoriteUris.value.has(trackUri(item) ?? "");
 }

 async function toggleFavorite(item: unknown) {
  const track = normalizeTrack(item);
  if (!track) return;
  const key = storageKey;
  if (!key) {
   favoriteStatus.value = "Impossible d’associer ce favori à ton compte musical.";
   return;
  }
  const update = () => {
   if (storageKey !== key) return;
   const saved = readFavorites(key);
   const updated = saved.some(entry => entry.uri === track.uri)
    ? saved.filter(entry => entry.uri !== track.uri)
    : [track, ...saved];
   localStorage.setItem(key, JSON.stringify(updated));
   favorites.value = updated;
   favoriteStatus.value = "";
  };
  try {
   if (window.navigator?.locks) await window.navigator.locks.request(key, update);
   else update();
  } catch {
   favoriteStatus.value = "Impossible de modifier tes favoris sur cet appareil.";
  }
 }

 function onStorageChange(event: StorageEvent) {
  if (storageKey && (event.key === storageKey || event.key === null)) refreshFavorites();
 }
 onMounted(() => window.addEventListener("storage", onStorageChange));
 onUnmounted(() => {
  storageKey = undefined;
  window.removeEventListener("storage", onStorageChange);
 });

 return { favorites, favoriteStatus, loadFavorites, isFavorite, toggleFavorite };
}
