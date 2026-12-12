<script setup lang="ts">
import { reconnectSpotifyReader } from "@/utils/spotifyReader";
import { computed, nextTick, ref, onMounted, onUnmounted } from "vue";
import { normalizeTrack, useFavoriteTracks, type FavoriteTrack } from "@/composables/useFavoriteTracks";
import { useMusicLibrary, type LocalPlaylist, type ListeningEntry } from "@/composables/useMusicLibrary";
const clientId = "a81111100b2b427ebeb1f23b27a1d879";
const redirect = "https://naila-music.onrender.com/spotify/callback";
const status = ref("Connecte ton compte musical.");
const connecting = ref(false);
const connected = ref(false), ready = ref(false), query = ref(""), tracks = ref<any[]>([]), current = ref<any>(null);
type Category = { label: string; query?: string; artists?: string[]; playlist?: boolean };
const categoryGroups: { label: string; items: Category[] }[] = [
 { label: "Maghreb et Orient", items: [
  { label: "Raï", artists: ["Cheb Hasni","Cheb Mami","Khaled","Cheikha Rimitti"] },
  { label: "Chaâbi marocain", artists: ["Najat Aatabou","Daoudi","Hajja Hamdaouia"] },
  { label: "Chaâbi algérien", artists: ["El Hadj M'Hamed El Anka","Dahmane El Harrachi","Abdelkader Chaou"] },
  { label: "Kabyle", artists: ["Idir","Matoub Lounès","Aït Menguellet","Takfarinas"] },
  { label: "Amazigh", artists: ["Fatima Tabaamrant","Rways Lhaj Belaid","Oudaden"] },
  { label: "Gnawa", artists: ["Hamid El Kasri","Majid Bekkas","Maâlem Mahmoud Guinia"] },
  { label: "Musique orientale", artists: ["Fairuz","Oum Kalthoum","Warda","Abdel Halim Hafez"] },
  { label: "Andalouse", artists: ["Ahmed Piro","Orchestre de Fès","Mohamed Briouel"] },
  { label: "Staïfi", artists: ["Samir Staifi","Katchou","Khalas"] },
  { label: "Rap maghrébin", artists: ["ElGrandeToto","Soolking","Balti"] },
  { label: "Rap marocain", artists: ["ElGrandeToto","Dizzy DROS","Don Bigg"] },
  { label: "Rap algérien", artists: ["Lotfi Double Kanon","Didine Canon 16","Soolking"] },
  { label: "Rap tunisien", artists: ["Balti","Klay BBJ","Samara"] },
  { label: "Malouf", artists: ["Mohamed Tahar Fergani","Zied Gharsa","Lotfi Bouchnak"] },
  { label: "Dabké", artists: ["Omar Souleyman","Fares Karam","Tony Hanna"] },
  { label: "Khaliji", artists: ["Mohammed Abdu","Abdul Majeed Abdullah","Rashed Al Majed"] },
 ] },
 { label: "Genres", items: [
  { label: "Pop" },
  { label: "Rap et hip-hop", query: "hip hop" },
  { label: "R&B" },
  { label: "Soul" },
  { label: "Rock" },
  { label: "Rock indépendant", query: "indie rock" },
  { label: "Alternatif", query: "alternative rock" },
  { label: "Punk" },
  { label: "Métal", query: "metal" },
  { label: "Jazz" },
  { label: "Blues" },
  { label: "Funk" },
  { label: "Disco" },
  { label: "Électro", query: "electronic" },
  { label: "House" },
  { label: "Techno" },
  { label: "Trance" },
  { label: "Drum and bass" },
  { label: "Reggae" },
  { label: "Dancehall" },
  { label: "Ska" },
  { label: "Country" },
  { label: "Folk" },
  { label: "Classique", query: "classical" },
  { label: "Opéra", query: "opera" },
  { label: "Gospel" },
  { label: "Chanson française", query: "chanson" },
  { label: "Variété française", artists: ["Louane","Vianney","Clara Luciani","Julien Doré","Florent Pagny","Patrick Bruel","Jean-Jacques Goldman","Francis Cabrel","Zaz","Zaho de Sagazan"] },
  { label: "Rap français", artists: ["Ninho","Jul","SCH","Niska","Gazo","Orelsan","Nekfeu","Soprano","Gims","Kaaris","Booba"] },
  { label: "K-pop" },
  { label: "J-pop" },
 ] },
 { label: "Musiques du monde", items: [
  { label: "Afrobeats" },
  { label: "Amapiano" },
  { label: "Afro house" },
  { label: "Mbalax" },
  { label: "Coupé-décalé" },
  { label: "Soukous" },
  { label: "Zouk" },
  { label: "Kompa" },
  { label: "Reggaeton" },
  { label: "Salsa" },
  { label: "Bachata" },
  { label: "Merengue" },
  { label: "Cumbia" },
  { label: "Samba" },
  { label: "Bossa nova" },
  { label: "MPB" },
  { label: "Flamenco" },
  { label: "Fado" },
  { label: "Bollywood" },
  { label: "Bhangra" },
  { label: "Musiques turques", query: "turkish music" },
  { label: "Persan", query: "persian music" },
 ] },
 { label: "Ambiances et moments", items: [
  { label: "Détente", query: "chill", playlist: true },
  { label: "Concentration", query: "focus", playlist: true },
  { label: "Sommeil", query: "sleep music", playlist: true },
  { label: "Sport", query: "workout music", playlist: true },
  { label: "Fête", query: "party music", playlist: true },
  { label: "Romance", query: "love songs", playlist: true },
  { label: "Piano calme", query: "peaceful piano", playlist: true },
  { label: "Lo-fi", query: "lofi", playlist: true },
  { label: "Acoustique", query: "acoustic", playlist: true },
  { label: "Méditation", query: "meditation music", playlist: true },
  { label: "Bandes originales", query: "soundtrack", playlist: true },
  { label: "Jeux vidéo", query: "video game soundtrack", playlist: true },
  { label: "Années 1980", query: "year:1980-1989" },
  { label: "Années 1990", query: "year:1990-1999" },
  { label: "Années 2000", query: "year:2000-2009" },
  { label: "Années 2010", query: "year:2010-2019" },
 ] },
];
const homeGenreLabels = ["Raï", "Chaâbi marocain", "Chaâbi algérien", "Kabyle", "Gnawa", "Rap maghrébin", "Rap français", "Variété française"];
const homeGenres = homeGenreLabels.flatMap(label => categoryGroups.flatMap(group => group.items.filter(category => category.label === label)));
const frenchGenres = homeGenres.filter(category => category.label === "Rap français" || category.label === "Variété française");
const mixOptions = [...homeGenres, ...categoryGroups.flatMap(group => group.items.filter(category => ["Pop","R&B","Jazz","Afrobeats","Détente","Acoustique"].includes(category.label)))];
const mixPreferences = ref<string[]>([]);
const editingMix = ref(false);
const mixStorageNotice = ref("");
let mixStorageKey: string | null = null;
const preferredGenres = computed(() => mixOptions.filter(category => mixPreferences.value.includes(category.label)));
function loadMixPreferences(account: unknown) {
 mixStorageKey = typeof account === "string" && account ? "naila.mix.preferences.v1." + account : null;
 mixPreferences.value = [];
 editingMix.value = false;
 mixStorageNotice.value = "";
 if (!mixStorageKey) return;
 try {
  const saved: unknown = JSON.parse(localStorage.getItem(mixStorageKey) ?? "[]");
  if (Array.isArray(saved)) mixPreferences.value = mixOptions.filter(category => saved.includes(category.label)).map(category => category.label);
 } catch { mixStorageNotice.value = "Les préférences enregistrées ne sont pas accessibles sur cet appareil."; }
}
function toggleMixPreference(label: string) {
 if (!mixOptions.some(category => category.label === label)) return;
 mixPreferences.value = mixPreferences.value.includes(label) ? mixPreferences.value.filter(value => value !== label) : [...mixPreferences.value, label];
 saveMixPreferences();
}
function saveMixPreferences() {
 try {
  if (!mixStorageKey) throw Error("Compte indisponible");
  localStorage.setItem(mixStorageKey, JSON.stringify(mixPreferences.value));
  mixStorageNotice.value = "";
 } catch { mixStorageNotice.value = "Tes choix sont utilisables pour cette session, mais ne peuvent pas être enregistrés."; }
}
function openMixGenre(category: Category) {
 resultsOrigin.value = "mix";
 resultsView.value = "mix";
 browseGenre(category);
}
const recentReleases = ref(false);
function recentDate(track: any): string {
 const date = track?.album?.release_date;
 return track?.album?.release_date_precision === "day" && typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "";
}
function isRecent(track: any) {
 const date = recentDate(track);
 if (!date) return false;
 const cutoff = new Date();
 cutoff.setUTCDate(cutoff.getUTCDate() - 90);
 return date >= cutoff.toISOString().slice(0, 10) && date <= new Date().toISOString().slice(0, 10);
}
function recentYearFilter() {
 const year = new Date().getUTCFullYear();
 const cutoff = new Date();
 cutoff.setUTCDate(cutoff.getUTCDate() - 90);
 const startYear = cutoff.getUTCFullYear();
 return "year:" + (startYear === year ? String(year) : startYear + "-" + year);
}
async function browseRecent(category: Category) {
 rememberResultsOrigin();
 resultsView.value = "explorer";
 selectView("explorer");
 selectedDiscovery.value = "";
 selectedCategory.value = category;
 selectedArtist.value = null;
 query.value = category.label;
 const version = ++searchVersion;
 recentReleases.value = true;
 activeType.value = "track";
 activeArtist = null;
 searchLabel.value = "Sorties récentes · " + category.label;
 tracks.value = [];
 nextOffset.value = null;
 searchError.value = "";
 searching.value = true;
 void nextTick(() => resultsSection.value?.scrollIntoView({ block: "start" }));
 const artists = (category.artists ?? []).slice(0, 4);
 const results = await Promise.allSettled(artists.map(async artist => {
  const params = new URLSearchParams({ q: 'artist:"' + artist + '" ' + recentYearFilter(), type: "track", limit: "10" });
  const result = await api("search?" + params);
  return (result?.tracks?.items ?? []).filter((item: any) => item?.id && item.uri && item.external_urls?.spotify
   && item.is_playable !== false && isRecent(item)
   && item.artists?.some((entry: { name: string }) => artistKey(entry.name) === artistKey(artist)));
 }));
 if (version !== searchVersion) return;
 const seen = new Set<string>();
 tracks.value = results.flatMap(result => result.status === "fulfilled" ? result.value : []).filter((item: any) => {
  if (seen.has(item.id)) return false;
  seen.add(item.id);
  return true;
 }).sort((a: any, b: any) => recentDate(b).localeCompare(recentDate(a)));
 if (results.some(result => result.status === "rejected")) searchError.value = tracks.value.length ? "Certaines recherches ont échoué. Choisis un artiste pour réessayer." : "Les sorties sont momentanément indisponibles. Choisis un artiste pour réessayer.";
 searching.value = false;
}
const discoverySelections = [
 { name: "Les classiques du raï", artists: "Cheb Hasni · Cheikha Rimitti · Khaled", tracks: [
  "7HNRvWLRGgrHkxScEyZpV9", "69r64jfxYq5CrtVZL46D5r", "2SR0zBvcRRBbrArL3hVeC3",
 ] },
 { name: "Voix de Kabylie", artists: "Idir · Matoub Lounès · Aït Menguellet", tracks: [
  "06eEMrvlkBmLLaezDSDcEl", "1xqbB4hcMfj2nSHVSEvMT8", "4JGDzAJ0tE3d628SZLgCtz",
 ] },
 { name: "Les rythmes gnawa", artists: "Hamid El Kasri · Majid Bekkas · Mahmoud Guinia", tracks: [
  "5cUl2Mva55DQhY8IoCBlNV", "3f4OposXKIAxQSQeDR7M91", "3xvilq4J4yEf5ARDtqKGAu",
 ] },
] as const;
const expandedGuestSelections = ref<string[]>([]);
function toggleGuestSelection(name: string) {
 expandedGuestSelections.value = expandedGuestSelections.value.includes(name)
  ? expandedGuestSelections.value.filter(value => value !== name)
  : [...expandedGuestSelections.value, name];
}
const selectedDiscovery = ref("");
const selectedCategory = ref<Category | null>(null);
const searchLabel = ref("");
const resultsSection = ref<HTMLElement | null>(null);
const openCategoryGroup = ref<string | null>(null);
const searchError = ref("");
const searching = ref(false);
const nextOffset = ref<number | null>(null);
let searchVersion = 0;
let activeQuery = "";
const searchTypes = {
 track: { label: "Titres", empty: "Aucun morceau trouvé.", more: "Plus de morceaux" },
 artist: { label: "Artistes", empty: "Aucun artiste trouvé.", more: "Plus d’artistes" },
 album: { label: "Albums", empty: "Aucun album trouvé.", more: "Plus d’albums" },
 playlist: { label: "Playlists", empty: "Aucune playlist trouvée.", more: "Plus de playlists" },
};
type SearchType = keyof typeof searchTypes;
type CatalogEntry = { id: string; name: string; uri: string; images?: { url: string }[]; external_urls: { spotify: string } };
const searchType = ref<SearchType>("track");
const artistProfile = ref<CatalogEntry | null>(null);
const albumProfile = ref<CatalogEntry | null>(null);
const playlistProfile = ref<CatalogEntry | null>(null);
const playlistAccessDenied = ref(false);
const catalogProfile = computed(() => resultsView.value === "recherche" ? playlistProfile.value ?? albumProfile.value ?? artistProfile.value : null);
const activeType = ref<SearchType>("track");
let activeArtist: string | null = null;
let catalogSearchQuery = "";
const selectedArtist = ref<string | null>(null);
const artistKey = (name: string) => name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
function browseArtist(artist: string) {
 selectedArtist.value = artist;
 const recent = recentReleases.value;
 void search('artist:"' + artist + '"' + (recent ? " " + recentYearFilter() : ""), (recent ? "Sorties récentes · " : "") + (selectedCategory.value?.label ? selectedCategory.value.label + " · " : "") + artist, 0, "track", artist, recent);
}
function browseGenre(category: Category) {
 recentReleases.value = false;
 selectedDiscovery.value = "";
 selectedCategory.value = category;
 query.value = category.label;
 selectedArtist.value = null;
 if (category.artists?.length) {
  browseArtist(category.artists[0]);
  return;
 }
 const term = category.query ?? category.label;
 const filter = category.playlist || term.startsWith("year:") ? term : 'genre:"' + term + '"';
 void search(filter, category.label, 0, category.playlist ? "playlist" : "track");
}
function submitSearch() {
 if (!query.value.trim()) return;
 resultsOrigin.value = "recherche";
 resultsView.value = "recherche";
 selectedDiscovery.value = "";
 selectedCategory.value = null;
 selectedArtist.value = null;
 artistProfile.value = null;
 albumProfile.value = null;
 playlistProfile.value = null;
 void search(query.value, query.value, 0, searchType.value);
}
function chooseSearchType(type: SearchType) {
 if (searchType.value === type && !catalogProfile.value) return;
 searchType.value = type;
 if (searchLabel.value && resultsView.value === "recherche") submitSearch();
}
function openArtistProfile(artist: CatalogEntry) {
 catalogSearchQuery = activeQuery;
 artistProfile.value = artist;
 showArtistCatalog("track");
}
function openAlbumProfile(album: CatalogEntry) {
 if (!artistProfile.value) catalogSearchQuery = activeQuery;
 albumProfile.value = album;
 void search(album.id, album.name);
}
function openPlaylistProfile(playlist: CatalogEntry) {
 catalogSearchQuery = activeQuery;
 playlistProfile.value = playlist;
 void search(playlist.id, playlist.name);
}
function showArtistCatalog(type: "track" | "album") {
 const artist = artistProfile.value;
 if (artist) void search('artist:"' + artist.name.replace(/"/g, "") + '"', artist.name, 0, type);
}
type View = "accueil" | "explorer" | "univers" | "mix" | "recherche" | "favoris" | "lecteur";
type MainView = Exclude<View, "lecteur">;
const view = ref<View>("accueil");
const resultsOrigin = ref<"accueil" | "univers" | "explorer" | "mix" | "recherche">("explorer");
const resultsView = ref<"explorer" | "mix" | "recherche">("explorer");
const lastMainView = ref<MainView>("accueil");
function rememberResultsOrigin() {
 if (view.value === "accueil" || view.value === "univers" || view.value === "mix" || view.value === "recherche") resultsOrigin.value = view.value;
 else resultsOrigin.value = "explorer";
}
function clearResults() {
 searchVersion++;
 searching.value = false;
 searchError.value = "";
 searchLabel.value = "";
 artistProfile.value = null;
 albumProfile.value = null;
 playlistProfile.value = null;
 playlistAccessDenied.value = false;
 tracks.value = [];
 nextOffset.value = null;
 selectedCategory.value = null;
 selectedDiscovery.value = "";
 selectedArtist.value = null;
 recentReleases.value = false;
 query.value = "";
}
function returnFromResults() {
 if (catalogProfile.value) {
  if (albumProfile.value && artistProfile.value) {
   albumProfile.value = null;
   showArtistCatalog("album");
   return;
  }
  query.value = catalogSearchQuery;
  submitSearch();
  return;
 }
 clearResults();
 const origin = resultsOrigin.value;
 if (origin === "explorer") openCategories();
 else selectView(origin);
}
const viewScroll: Record<MainView, number> = { accueil: 0, explorer: 0, univers: 0, mix: 0, recherche: 0, favoris: 0 };
const { favorites, favoriteStatus, loadFavorites, isFavorite, toggleFavorite } = useFavoriteTracks();
const { playlists, history, libraryStatus, loadLibrary, savePlaylist, renamePlaylist, togglePlaylistPin, deletePlaylist, recordTrack } = useMusicLibrary();
const pinnedPlaylists = computed(() => playlists.value.filter(playlist => playlist.pinned));
const librarySection = ref<"favoris" | "playlists" | "historique">("favoris");
function selectView(nextView: View) {
 if (view.value === nextView) return;
 if (view.value !== "lecteur") viewScroll[view.value] = window.scrollY;
 if (nextView !== "lecteur") lastMainView.value = nextView;
 view.value = nextView;
 void nextTick(() => window.scrollTo({ top: nextView === "lecteur" ? 0 : viewScroll[nextView] }));
}
function openMainTab(tab: "accueil" | "univers" | "mix" | "recherche" | "favoris") {
 if (tab === "univers") { openCategories(); return; }
 if ((tab === "mix" || tab === "recherche") && resultsView.value !== tab) clearResults();
 selectView(tab);
}
function openCategories(group: string | null = null) {
 openCategoryGroup.value = group;
 viewScroll.univers = 0;
 selectView("univers");
 void nextTick(() => window.scrollTo({ top: 0 }));
}
function chooseCategory(category: Category) {
 rememberResultsOrigin();
 resultsView.value = "explorer";
 selectView("explorer");
 browseGenre(category);
}
const paused = ref(true);
const cover = ref("");
const playbackPending = ref(false);
const resultQueue = ref<FavoriteTrack[]>([]);
const stagedQueue = ref<FavoriteTrack[]>([]);
const nativeQueue = ref<FavoriteTrack[]>([]);
const queueNeedsPlayback = ref(false);
const queueStatus = ref("");
const queuePlaylistName = ref("");
const repeatOne = ref(false);
const nativeAdjacent = ref<{ previous?: string; next?: string }>({});
const nativeSkips = ref({ previous: false, next: false });
const duration = ref(0);
const position = ref(0);
const seekingRestricted = ref(false);
const scrub = ref<{ trackUri: string; position: number } | null>(null);
let positionAnchor = { position: 0, sampledAt: 0 };
let playerStateRevision = 0;
let progressTimer: number | undefined;
const canSeek = computed(() => ready.value && Boolean(current.value?.uri) && duration.value > 0 && !seekingRestricted.value);
const displayPosition = computed(() => {
 const draft = scrub.value;
 return draft && draft.trackUri === current.value?.uri ? draft.position : position.value;
});
const resultIndex = computed(() => {
 const track = current.value;
 if (!track) return -1;
 return resultQueue.value.findIndex(item => item.uri === track.uri || item.uri === track.linked_from?.uri);
});
const queueTracks = computed(() => {
 if (!current.value) return stagedQueue.value;
 const index = resultIndex.value;
 const uri = normalizeTrack(current.value)?.uri;
 return index >= 0 ? resultQueue.value.slice(index + 1) : nativeQueue.value.filter(track => track.uri !== uri);
});
const nextTrackName = computed(() => queueTracks.value[0]?.name ?? "");
const canGoPrevious = computed(() => resultIndex.value >= 0
 ? resultIndex.value > 0
 : nativeSkips.value.previous);
const canGoNext = computed(() => resultIndex.value >= 0 ? queueTracks.value.length > 0 : nativeSkips.value.next);
let token = "", expires = 0, player: any, device = "", disposed = false;
let refreshing: Promise<string> | null = null;
const sdkWindow = window as any;

function formatTime(milliseconds: number) {
 const seconds = Math.max(0, Math.floor(milliseconds / 1000));
 return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function clampPosition(milliseconds: number) {
 return Math.min(duration.value, Math.max(0, Math.round(milliseconds)));
}

function anchorPosition(milliseconds: number) {
 position.value = clampPosition(milliseconds);
 positionAnchor = { position: position.value, sampledAt: performance.now() };
}

function tickPosition() {
 if (!ready.value || paused.value || !current.value) return;
 const elapsed = Math.max(0, performance.now() - positionAnchor.sampledAt);
 position.value = clampPosition(positionAnchor.position + elapsed);
}

function beginPositionPreview() {
 if (!canSeek.value || playbackPending.value) return;
 scrub.value = { trackUri: current.value.uri, position: position.value };
}

function previewPosition(event: Event) {
 if (!scrub.value) beginPositionPreview();
 const draft = scrub.value;
 const value = (event.target as HTMLInputElement).valueAsNumber;
 if (draft && draft.trackUri === current.value?.uri && Number.isFinite(value)) {
  draft.position = clampPosition(value);
 }
}

function cancelPositionPreview() {
 scrub.value = null;
}

async function seekPosition(event: Event) {
 const draft = scrub.value;
 const trackUri = current.value?.uri;
 const target = (event.target as HTMLInputElement).valueAsNumber;
 cancelPositionPreview();
 if (!draft || draft.trackUri !== trackUri || !canSeek.value || !Number.isFinite(target)) return;
 const playerInstance = player;
 const revision = playerStateRevision;
 const milliseconds = clampPosition(target);
 await runPlaybackAction(async () => {
  await playerInstance.seek(milliseconds);
  if (player === playerInstance && current.value?.uri === trackUri && playerStateRevision === revision) {
   anchorPosition(milliseconds);
  }
 }, "Impossible d’avancer dans ce morceau. Réessaie.", false);
}
async function showUnfinishedSignIn() {
 if (location.pathname !== "/" || connected.value || connecting.value || document.visibilityState !== "visible") return;
 connecting.value = true;
 try {
  if (await restoreSession()) {
   await openPlayer();
   return;
  }
  if (sessionStorage.getItem("naila_spotify_state")) {
   status.value = "Spotify n’a pas terminé la connexion. Réessaie dans le même onglet Safari.";
  }
 } catch (error) {
  status.value = error instanceof Error ? error.message : "Connexion Spotify indisponible.";
 } finally {
  connecting.value = false;
 }
}
async function authorize(readPlaylists = false) {
 connecting.value = true;
 status.value = "Ouverture de la connexion…";
 try {
 const verifier = Array.from(crypto.getRandomValues(new Uint8Array(48)), x => x.toString(16).padStart(2,"0")).join("");
 const state = crypto.randomUUID();
 const digest = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier));
 const challenge = btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
 sessionStorage.setItem("naila_spotify_verifier",verifier);
 sessionStorage.setItem("naila_spotify_state",state);
 location.assign("https://accounts.spotify.com/authorize?"+new URLSearchParams({client_id:clientId,redirect_uri:redirect,response_type:"code",state,code_challenge_method:"S256",code_challenge:challenge,scope:"streaming user-read-private user-read-email user-read-playback-state user-modify-playback-state" + (readPlaylists ? " playlist-read-private" : "")}));
 } catch { connecting.value = false; status.value="Impossible d’ouvrir Spotify depuis ce navigateur."; }
}
async function restoreSession(credentials?: { code: string; verifier: string }) {
 const response = await fetch("/api/spotify/session", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(credentials ?? {}),
  signal: AbortSignal.timeout(15000),
 });
 const data = await response.json();
 if (response.status === 401 && !credentials) return "";
 if (!response.ok || !data.access_token) {
  if (data.error === "invalid_grant") throw Error("Spotify a refusé le code de connexion. Relance la connexion depuis Naila Music.");
  if (data.error === "invalid_client") throw Error("Spotify a refusé la configuration de l’application.");
  throw Error("Spotify est temporairement indisponible. Réessaie dans un instant.");
 }
 token = data.access_token;
 expires = Date.now() + data.expires_in * 1000;
 return token;
}
async function access() {
 if (token && Date.now() < expires - 60000) return token;
 refreshing ??= restoreSession().finally(() => { refreshing = null; });
 const restored = await refreshing;
 if (restored) return restored;
 connected.value = false;
 loadFavorites(undefined);
 loadLibrary(undefined);
 loadMixPreferences(undefined);
 stagedQueue.value = [];
 resultQueue.value = [];
 queueNeedsPlayback.value = false;
 ready.value = false;
 player?.disconnect();
 player = undefined;
 current.value = null;
 throw Error("La session Spotify a expiré. Reconnecte ton compte.");
}
async function api(path:string, options:RequestInit={}) {
 const response=await fetch("https://api.spotify.com/v1/"+path,{...options,signal:options.signal ?? AbortSignal.timeout(15000),headers:{Authorization:"Bearer "+await access(),"Content-Type":"application/json"}});
 if (path === "me" && response.status === 403) throw Error("Spotify refuse l’accès à ce compte. Si Naila Music est en mode développement, vérifie que ce compte est autorisé dans le tableau de bord Spotify.");
 if(!response.ok) throw Error("Spotify : erreur "+response.status);
 return response.status===204?null:response.json();
}
function applyPlayerState(state: any) {
 playerStateRevision++;
 const trackWindow = state?.track_window;
 const previousUri = current.value?.uri;
 current.value = trackWindow?.current_track ?? null;
 if (previousUri !== current.value?.uri) queueNeedsPlayback.value = false;
 cover.value = current.value?.album?.images?.[0]?.url ?? "";
 paused.value = state?.paused ?? true;
 duration.value = current.value && Number.isFinite(state?.duration) ? Math.max(0, state.duration) : 0;
 seekingRestricted.value = Boolean(state?.disallows?.seeking);
 anchorPosition(current.value && Number.isFinite(state?.position) ? state.position : 0);
 nativeQueue.value = normalizeQueue(trackWindow?.next_tracks ?? []);
 nativeAdjacent.value = {
  previous: normalizeTrack(trackWindow?.previous_tracks?.at(-1))?.uri,
  next: normalizeTrack(trackWindow?.next_tracks?.[0])?.uri,
 };
 repeatOne.value = state?.repeat_mode === 2;
 if (!current.value || !paused.value) void recordTrack(current.value);
 nativeSkips.value = {
  previous: Boolean(trackWindow?.previous_tracks?.length && !state?.disallows?.skipping_prev),
  next: Boolean(trackWindow?.next_tracks?.length && !state?.disallows?.skipping_next),
 };
}

function syncVisiblePlayer() {
 if (document.visibilityState !== "visible" || !ready.value || !player || playbackPending.value) return;
 const playerInstance = player;
 const revision = playerStateRevision;
 void playerInstance.getCurrentState().then((state: any) => {
  if (player === playerInstance && ready.value && playerStateRevision === revision && !playbackPending.value) {
   applyPlayerState(state);
  }
 }).catch(() => {});
}

function initializePlayer() {
 if(disposed || player) return;
 // Let the official SDK publish the current artwork, metadata and media controls.
 player=new sdkWindow.Spotify.Player({name:"Naila Music",enableMediaSession:true,getOAuthToken:(cb:(t:string)=>void)=>{access().then(cb).catch(()=>{status.value="Session expirée.";});},volume:0.8});
 player.addListener("ready", ({ device_id }: any) => {
  device = device_id;
  ready.value = true;
  status.value = "Lecteur prêt.";
  syncVisiblePlayer();
 });
 player.addListener("not_ready", () => {
  playerStateRevision++;
  ready.value = false;
  device = "";
  cancelPositionPreview();
  if (!playbackPending.value) status.value = "Lecteur indisponible. Reconnecte-le.";
 });
 player.addListener("player_state_changed", applyPlayerState);
 progressTimer ??= window.setInterval(tickPosition, 250);
 document.addEventListener("visibilitychange", syncVisiblePlayer);
 window.addEventListener("focus", syncVisiblePlayer);
 window.addEventListener("pageshow", syncVisiblePlayer);
 player.addListener("autoplay_failed", () => {
  status.value = "Appuie sur Reprendre dans le lecteur pour lancer la lecture.";
 });
 for(const event of ["initialization_error","authentication_error","account_error","playback_error"]) player.addListener(event,({message}:any)=>{status.value=message;});
 player.connect().then((ok:boolean)=>{if(!ok)status.value="Connexion au lecteur impossible.";}).catch(()=>{status.value="Connexion au lecteur impossible. Vérifie ta connexion et reconnecte Spotify.";});
}
async function search(term: string, label = term, offset = 0, type: SearchType = "track", artist: string | null = null, recent = false) {
 const cleaned = term.trim();
 if (!cleaned) return;
 const version = ++searchVersion;
 const album = resultsView.value === "recherche" ? albumProfile.value : null;
 const playlist = resultsView.value === "recherche" ? playlistProfile.value : null;
 const profile = resultsView.value === "recherche" && !album ? artistProfile.value : null;
 if (offset === 0) {
  activeQuery = cleaned;
  activeType.value = type;
  activeArtist = artist;
  recentReleases.value = recent;
  searchLabel.value = label.trim();
  tracks.value = [];
  nextOffset.value = null;
 }
 searching.value = true;
 searchError.value = "";
 playlistAccessDenied.value = false;
 if (offset === 0 && (resultsView.value !== "recherche" || catalogProfile.value)) {
  void nextTick(() => resultsSection.value?.scrollIntoView({ block: "start" }));
 }
 try {
  const params = new URLSearchParams({ q: cleaned, type, limit: "10", offset: String(offset) });
  const pagination = new URLSearchParams({ limit: "10", offset: String(offset) });
  let result;
  if (playlist) {
   pagination.set("limit", "50");
   result = await api("playlists/" + encodeURIComponent(playlist.id) + "/items?" + pagination);
  } else if (album) result = await api("albums/" + encodeURIComponent(album.id) + "/tracks?" + pagination);
  else if (profile && type === "album") result = await api("artists/" + encodeURIComponent(profile.id) + "/albums?" + pagination);
  else result = (await api("search?" + params))[type + "s"];
  if (version !== searchVersion) return;
  const seen = new Set(tracks.value.map(track => track.id));
  if (!Array.isArray(result?.items)) throw Error("Spotify n’a pas renvoyé de résultats exploitables.");
  const page = playlist ? result.items.map((entry: any, index: number) => {
   const item = entry?.item ?? entry?.track;
   return {
    ...item,
    name: item?.name || "Élément indisponible",
    playlistPosition: offset + index,
    unavailable: entry?.is_local || item?.is_local || item?.type !== "track" || !item?.uri || item?.is_playable === false,
   };
  }) : result.items.filter((item: any) =>
   item?.id && item.uri && item.external_urls?.spotify && !seen.has(item.id) && item.is_playable !== false
   && (!profile || type !== "track" || item.artists?.some((entry: { id: string }) => entry.id === profile.id))
   && (!artist || item.artists?.some((entry: { name: string }) => artistKey(entry.name) === artistKey(artist)))
   && (!recent || isRecent(item))
  );
  const combined = [...tracks.value, ...(album ? page.map((track: object) => ({ ...track, album })) : page)];
  tracks.value = recent ? combined.sort((a, b) => recentDate(b).localeCompare(recentDate(a))) : combined;
  nextOffset.value = result.next && result.limit > 0 ? offset + result.limit : null;
 } catch (error) {
  if (version === searchVersion) {
   const message = error instanceof Error ? error.message : "";
   playlistAccessDenied.value = Boolean(playlist && message === "Spotify : erreur 403");
   searchError.value = playlistAccessDenied.value ? "Ce compte peut consulter le contenu des playlists qu’il possède ou auxquelles il collabore, après autorisation de lecture."
    : message === "Spotify : erreur 429" ? "Spotify limite temporairement les recherches. Réessaie dans un instant."
    : message === "Spotify : erreur 403" && profile && type === "album" ? "La discographie est indisponible pour cette session Spotify."
    : "La recherche est indisponible. Réessaie dans un instant.";
  }
 } finally {
  if (version === searchVersion) searching.value = false;
 }
}
async function openDiscovery(selection: typeof discoverySelections[number]) {
 resultsOrigin.value = "mix";
 resultsView.value = "mix";
 const version = ++searchVersion;
 selectedDiscovery.value = selection.name;
 recentReleases.value = false;
 selectedCategory.value = null;
 selectedArtist.value = null;
 query.value = "";
 activeType.value = "track";
 searchLabel.value = selection.name;
 searchError.value = "";
 tracks.value = [];
 nextOffset.value = null;
 searching.value = true;
 void nextTick(() => resultsSection.value?.scrollIntoView({ block: "start" }));
 const results = await Promise.allSettled(selection.tracks.map(id => api("tracks/" + id)));
 if (version !== searchVersion) return;
 tracks.value = results.flatMap(result => {
  if (result.status !== "fulfilled" || result.value?.is_playable === false || !normalizeTrack(result.value)) return [];
  return [result.value];
 });
 if (tracks.value.length < selection.tracks.length) {
  searchError.value = tracks.value.length ? "Certains titres de cette sélection sont indisponibles." : "Cette sélection est momentanément indisponible.";
 }
 searching.value = false;
}
const playbackBatchSize = 50;

function normalizeQueue(items: readonly unknown[]) {
 const unique = new Map<string, FavoriteTrack>();
 for (const item of items) {
  if ((item as { is_playable?: boolean } | null)?.is_playable === false) continue;
  const track = normalizeTrack(item);
  if (track && !unique.has(track.uri)) unique.set(track.uri, track);
 }
 return [...unique.values()];
}

async function reconnectReader() {
 const instance = player;
 if (!instance || playbackPending.value) return;
 playbackPending.value = true;
 playerStateRevision++;
 ready.value = false;
 device = "";
 status.value = "Reconnexion du lecteur…";
 try {
  // Preserve Safari's user activation from this explicit button press.
  void instance.activateElement().catch(() => undefined);
  await reconnectSpotifyReader(instance);
  if (player !== instance) return;
  status.value = "Lecteur prêt.";
 } catch {
  if (player === instance) status.value = "Connexion au lecteur impossible. Réessaie.";
 } finally {
  playbackPending.value = false;
  syncVisiblePlayer();
 }
}

async function startPlayback(selection: { uris: string[]; position_ms?: number } | { context_uri: string; offset?: { position: number } }) {
 if (!device) throw Error("Le lecteur est indisponible.");
 await api("me/player/play?device_id=" + encodeURIComponent(device), {
  method: "PUT",
  body: JSON.stringify(selection),
 });
}

async function runPlaybackAction(action: () => Promise<unknown>, errorMessage: string, activate = true) {
 if (!ready.value || !player || playbackPending.value) return;
 playbackPending.value = true;
 playerStateRevision++;
 status.value = "Lecteur prêt.";
 try {
  if (activate) await player.activateElement();
  await action();
 } catch (error) {
  const message = error instanceof Error ? error.message : "";
  status.value = message === "Spotify : erreur 401" ? "Session Spotify expirée. Reconnecte-toi." : message === "Spotify : erreur 403" ? "Spotify refuse cette commande de lecture." : message === "Spotify : erreur 404" ? "Lecteur Spotify indisponible. Réessaie après reconnexion." : message === "Spotify : erreur 429" ? "Spotify limite temporairement les commandes. Réessaie plus tard." : errorMessage;
 } finally {
  playbackPending.value = false;
  syncVisiblePlayer();
 }
}

async function startQueue(queue: FavoriteTrack[], index: number, positionMs?: number) {
 const uris = queue.slice(index, index + playbackBatchSize).map(track => track.uri);
 if (!uris.length) return;
 await startPlayback(positionMs === undefined ? { uris } : { uris, position_ms: positionMs });
 resultQueue.value = queue;
 stagedQueue.value = [];
 queueNeedsPlayback.value = false;
}

function preserveEarlierTracks(before: FavoriteTrack[], after: FavoriteTrack[]) {
 const upcomingUris = new Set(after.map(track => track.uri));
 return before.filter(track => !upcomingUris.has(track.uri));
}

async function play(
 item: { uri: string },
 context: boolean | { uri: string; position: number } = false,
 source: readonly unknown[] = tracks.value,
 includeStaged = true,
) {
 await runPlaybackAction(async () => {
  if (context) {
   await startPlayback(typeof context === "object"
    ? { context_uri: context.uri, offset: { position: context.position } }
    : { context_uri: item.uri });
   resultQueue.value = [];
   stagedQueue.value = [];
   queueNeedsPlayback.value = false;
  } else {
   const chosen = normalizeTrack(item);
   if (!chosen) throw Error();
   const queue = normalizeQueue(source);
   const index = queue.findIndex(track => track.uri === chosen.uri);
   const after = index < 0 ? [] : queue.slice(index + 1);
   const upcoming = normalizeQueue([chosen, ...(includeStaged ? stagedQueue.value : []), ...after]);
   const before = preserveEarlierTracks(index < 0 ? [] : queue.slice(0, index), upcoming);
   const selection = [...before, ...upcoming];
   await startQueue(selection, before.length);
  }
  queueStatus.value = "";
  selectView("lecteur");
 }, "Impossible de lancer la lecture. Réessaie.");
}

function playFavorite(item: FavoriteTrack) {
 return play(item, false, favorites.value, false);
}

function playSavedPlaylist(playlist: LocalPlaylist) {
 if (playlist.tracks.length) return play(playlist.tracks[0], false, playlist.tracks, false);
}

async function renameSavedPlaylist(id: string, event: Event) {
 const form = event.target as HTMLFormElement;
 const name = new FormData(form).get("playlistName");
 if (typeof name === "string" && await renamePlaylist(id, name)) {
  form.closest("details")?.removeAttribute("open");
 }
}

function playHistory(entry: ListeningEntry) {
 return play(entry.track, false, [entry.track], false);
}

function currentQueuePrefix() {
 const index = resultIndex.value;
 if (index >= 0) return resultQueue.value.slice(0, index + 1);
 return normalizeQueue([current.value]);
}

async function playQueueTrack(index: number) {
 if (!queueTracks.value[index]) return;
 const upcoming = queueTracks.value;
 const prefix = preserveEarlierTracks(currentQueuePrefix(), upcoming);
 const queue = [...prefix, ...upcoming];
 await runPlaybackAction(async () => {
  await startQueue(queue, prefix.length + index);
  queueStatus.value = "";
  selectView("lecteur");
 }, "Impossible de lancer ce morceau de la file.");
}

async function setUpcomingQueue(tracks: FavoriteTrack[], message: string) {
 if (playbackPending.value) return;
 const currentUri = current.value?.uri;
 if (!currentUri) {
  stagedQueue.value = tracks;
  queueStatus.value = message;
  return;
 }
 const prefix = preserveEarlierTracks(currentQueuePrefix(), tracks);
 if (!prefix.length) return;
 const newQueue = [...prefix, ...tracks];
 if (paused.value) {
  resultQueue.value = newQueue;
  queueNeedsPlayback.value = true;
  queueStatus.value = message;
  return;
 }
 await runPlaybackAction(async () => {
  if (current.value?.uri !== currentUri) throw Error();
  await startQueue(newQueue, prefix.length - 1, position.value);
  queueStatus.value = message;
 }, "Impossible de mettre à jour la file. Réessaie.");
}

function enqueueTrack(item: unknown, placement: "next" | "end") {
 const track = normalizeTrack(item);
 if (!track) return;
 if (normalizeTrack(current.value)?.uri === track.uri) {
  queueStatus.value = "Ce morceau est déjà en cours de lecture.";
  return;
 }
 const planned = queueTracks.value.filter(queued => queued.uri !== track.uri);
 return setUpcomingQueue(
  placement === "next" ? [track, ...planned] : [...planned, track],
  placement === "next" ? "Morceau placé en tête de la file." : "Morceau ajouté à la file.",
 );
}

function moveQueueTrack(index: number, direction: -1 | 1) {
 const queue = [...queueTracks.value];
 const destination = index + direction;
 if (!queue[index] || !queue[destination]) return;
 [queue[index], queue[destination]] = [queue[destination], queue[index]];
 return setUpcomingQueue(queue, "Ordre de la file mis à jour.");
}

function removeQueueTrack(index: number) {
 const queue = queueTracks.value;
 if (!queue[index]) return;
 return setUpcomingQueue(queue.filter((_, position) => position !== index), "Morceau retiré de la file.");
}

function shuffleQueue() {
 const original = queueTracks.value;
 if (original.length < 2) return;
 const shuffled = [...original];
 for (let index = shuffled.length - 1; index > 0; index--) {
  const other = Math.floor(Math.random() * (index + 1));
  [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
 }
 if (shuffled.every((track, index) => track === original[index])) {
  [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
 }
 return setUpcomingQueue(shuffled, "File mélangée.");
}

async function toggleRepeatOne() {
 const repeat = !repeatOne.value;
 await runPlaybackAction(async () => {
  const params = new URLSearchParams({ state: repeat ? "track" : "off", device_id: device });
  await api("me/player/repeat?" + params, { method: "PUT" });
  repeatOne.value = repeat;
 }, "Impossible de modifier la répétition.", false);
}

async function saveQueueAsPlaylist() {
 if (await savePlaylist(queuePlaylistName.value, queueTracks.value)) {
  queuePlaylistName.value = "";
  queueStatus.value = "Playlist enregistrée dans ta bibliothèque.";
 }
}

async function changeTrack(direction: "previous" | "next") {
 const previous = direction === "previous";
 if (!(previous ? canGoPrevious.value : canGoNext.value)) return;
 await runPlaybackAction(async () => {
  const index = resultIndex.value;
  const queue = resultQueue.value;
  const target = index + (previous ? -1 : 1);
  const planned = index >= 0 ? queue[target] : undefined;
  if (planned && planned.uri !== nativeAdjacent.value[direction]) {
   await startQueue(queue, target);
   return;
  }
  await (previous ? player.previousTrack() : player.nextTrack());
 }, previous ? "Impossible de lancer le morceau précédent." : "Impossible de passer au morceau suivant.");
}

async function toggle() {
 await runPlaybackAction(async () => {
  const index = resultIndex.value;
  if (paused.value && queueNeedsPlayback.value && index >= 0) {
   await startQueue(resultQueue.value, index, position.value);
   return;
  }
  await player.togglePlay();
 }, "Impossible de modifier la lecture.");
}
async function openPlayer() {
 const profile = await api("me");
 loadFavorites(profile?.id);
 loadLibrary(profile?.id);
 loadMixPreferences(profile?.id);
 connected.value = true;
 status.value = "Préparation du lecteur…";
 if (sdkWindow.Spotify) return initializePlayer();
 sdkWindow.onSpotifyWebPlaybackSDKReady = initializePlayer;
 const script = document.createElement("script");
 script.src = "https://sdk.scdn.co/spotify-player.js";
 script.onerror = () => { status.value = "SDK Spotify indisponible."; };
 document.head.appendChild(script);
}
onMounted(async () => {
 connecting.value = true;
 const isCallback = location.pathname === "/spotify/callback";
 status.value = isCallback ? "Vérification de la connexion…" : "Restauration de ta session…";
 try {
  if (isCallback) {
   const params = new URLSearchParams(location.search);
   const verifier = sessionStorage.getItem("naila_spotify_verifier");
   const state = sessionStorage.getItem("naila_spotify_state");
   sessionStorage.removeItem("naila_spotify_verifier");
   sessionStorage.removeItem("naila_spotify_state");
   window.history.replaceState(null, "", "/");
   const code = params.get("code");
   if (params.get("error") === "access_denied") throw Error("L’autorisation a été refusée sur Spotify.");
   if (params.has("error")) throw Error("Spotify a interrompu l’autorisation. Réessaie depuis Naila Music.");
   if (!state || !verifier || state !== params.get("state")) throw Error("Le retour Spotify n’a pas retrouvé la session d’origine. Ouvre Naila Music dans Safari et connecte-toi dans le même onglet.");
   if (!code) throw Error("Spotify n’a pas renvoyé de code de connexion.");
   await restoreSession({ code, verifier });
  } else if (!await restoreSession()) {
   status.value = "Connecte ton compte musical.";
   if (sessionStorage.getItem("naila_spotify_state")) status.value = "Spotify n’a pas terminé la connexion. Réessaie dans le même onglet Safari.";
   window.addEventListener("pageshow", showUnfinishedSignIn);
   document.addEventListener("visibilitychange", showUnfinishedSignIn);
   return;
  }
  await openPlayer();
 } catch (error) {
  status.value = error instanceof Error && !["TimeoutError", "TypeError"].includes(error.name)
   ? error.message
   : "Le service Spotify n’a pas répondu. Vérifie ta connexion Internet et réessaie.";
 } finally {
  connecting.value = false;
 }
});
onUnmounted(() => {
 window.removeEventListener("pageshow", showUnfinishedSignIn);
 document.removeEventListener("visibilitychange", showUnfinishedSignIn);
 document.removeEventListener("visibilitychange", syncVisiblePlayer);
 window.removeEventListener("focus", syncVisiblePlayer);
 window.removeEventListener("pageshow", syncVisiblePlayer);
 if (progressTimer !== undefined) window.clearInterval(progressTimer);
 disposed = true;
 player?.disconnect();
 token = "";
});
</script>
<template>
<main class="naila-shell" :class="{ 'has-mini-player': connected && current && view !== 'lecteur' }">
<div class="naila-content">
<header class="brand">
  <img src="/naila-icon.svg" width="48" height="48" alt="">
  <h1>Naila Music</h1>
  <button v-if="connected" class="header-player" type="button" @click="view === 'lecteur' ? selectView(lastMainView) : selectView('lecteur')" :aria-label="view === 'lecteur' ? 'Retour à la page précédente' : 'Ouvrir le lecteur'">{{ view === "lecteur" ? "← Retour" : "♫ Lecteur" }}</button>
</header>
<p v-if="!connected || !ready || status !== 'Lecteur prêt.'" class="player-status" role="status">{{ status }}</p>
<button v-if="connected && player && !ready && !playbackPending && status !== 'Préparation du lecteur…'" class="connect-button" type="button" @click="reconnectReader()">Reconnecter le lecteur</button>
<p v-if="favoriteStatus" class="player-status" role="status">{{ favoriteStatus }}</p>
<p v-if="queueStatus" class="player-status" role="status">{{ queueStatus }}</p>
<p v-if="libraryStatus" class="player-status" role="status">{{ libraryStatus }}</p>
<template v-if="!connected">
<section class="guest-spotify" aria-labelledby="guest-spotify-title">
 <h2 id="guest-spotify-title">Découvrir sans connecter Naila</h2>
 <p>Lecteur officiel Spotify · extraits ou écoute selon ta session Spotify.</p>
 <div v-for="selection in discoverySelections" :key="selection.name" class="guest-selection">
  <h3>{{ selection.name }}</h3>
  <div v-for="(trackId, index) in selection.tracks" :key="trackId" class="guest-track" >
  <iframe v-if="index === 0 || expandedGuestSelections.includes(selection.name)" :src="'https://open.spotify.com/embed/track/' + trackId" :title="'Spotify · ' + selection.name" width="100%" height="152" style="border:0;border-radius:12px" loading="lazy" allow="encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe>
  </div>
  <button type="button" class="guest-expand" :aria-expanded="expandedGuestSelections.includes(selection.name)" @click="toggleGuestSelection(selection.name)">{{ expandedGuestSelections.includes(selection.name) ? "Voir moins" : "Découvrir les autres titres" }}</button>
 </div>
 <p>Pour rechercher tout le catalogue et utiliser le lecteur Naila, connecte ton compte Spotify.</p>
</section>
<section class="guest-radio" aria-labelledby="guest-radio-title">
 <h2 id="guest-radio-title">Écouter la radio sans compte</h2>
 <p>Radios en direct proposées par leurs éditeurs. Chaque station s’ouvre dans son lecteur officiel.</p>
 <nav class="guest-stations" aria-label="Radios officielles">
  <a href="https://embed.radiofrance.fr/mouv/player?id_station=6" target="_blank" rel="noopener noreferrer">Mouv’ · Rap et hip-hop</a>
  <a href="https://embed.radiofrance.fr/fip/player?id_station=95" target="_blank" rel="noopener noreferrer">FIP Hip-Hop</a>
  <a href="https://embed.radiofrance.fr/fip/player?id_station=78" target="_blank" rel="noopener noreferrer">FIP Pop</a>
  <a href="https://embed.radiofrance.fr/fip/player?id_station=69" target="_blank" rel="noopener noreferrer">FIP Monde</a>
  <a href="https://embed.radiofrance.fr/fip/player?id_station=70" target="_blank" rel="noopener noreferrer">FIP Nouveautés</a>
  <a href="https://embed.radiofrance.fr/fip/player?id_station=7" target="_blank" rel="noopener noreferrer">FIP · Tous styles</a>
 </nav>
 <p>La lecture est assurée par les plateformes officielles ; Naila ne diffuse ni ne réhéberge leurs flux.</p>
</section>
<button class="connect-button" :disabled="connecting" @click="authorize()">Connecter mon compte musical</button>
</template>
<template v-else>
<section v-show="view === 'accueil'" class="home-page" aria-labelledby="home-title">
  <h2 id="home-title">Votre univers musical</h2>
  <div class="home-hero">
    <button class="home-feature home-feature-culture" type="button" @click="openCategories(categoryGroups[0].label)">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z"/></svg>
      <strong>Scènes du Maghreb</strong><span>Explorez les cultures</span>
    </button>
    <button class="home-feature home-feature-selection" type="button" @click="openMainTab('mix')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 10v4m4-8v12m4-15v18m4-15v12m4-8v4"/></svg>
      <strong>Mix Naila</strong><span>Découvrez nos sélections</span>
    </button>
  </div>
  <section class="home-section" aria-labelledby="home-genres">
    <header class="home-section-heading"><h2 id="home-genres">Explorer les univers</h2><button type="button" @click="openCategories()">Tout voir</button></header>
    <div class="home-genres">
      <button v-for="(category, index) in homeGenres" :key="category.label" type="button" :class="'home-genre-' + index" @click="chooseCategory(category)">
        <span class="home-note" aria-hidden="true">♫</span><strong>{{ category.label }}</strong>
      </button>
    </div>
  </section>
  <section class="home-section" aria-labelledby="home-new-releases">
    <h2 id="home-new-releases">Sorties récentes françaises</h2>
    <div class="home-genres">
      <button v-for="category in frenchGenres" :key="category.label" type="button" class="french-release-card" @click="browseRecent(category)">
        <span class="home-note" aria-hidden="true">♫</span><strong>{{ category.label }}<small>90 derniers jours</small></strong>
      </button>
    </div>
  </section>
  <section class="home-section" aria-labelledby="home-library-title">
    <h2 id="home-library-title">Ma musique</h2>
    <div class="home-shortcuts">
      <button type="button" @click="librarySection = 'favoris'; selectView('favoris')"><span aria-hidden="true">♡</span> Favoris</button>
      <button type="button" @click="librarySection = 'playlists'; selectView('favoris')"><span aria-hidden="true">♫</span> Playlists</button>
      <button type="button" @click="librarySection = 'historique'; selectView('favoris')"><span aria-hidden="true">◷</span> Historique</button>
    </div>
  </section>
</section>
<section v-show="view === 'univers'" class="category-browser universe-page" aria-labelledby="category-title">
  <button class="universe-back" type="button" @click="selectView('accueil')">← Accueil</button>
  <h2 id="category-title">Tous les univers</h2>
  <p class="category-intro">Explore la musique par famille. Ouvre une catégorie pour voir ses genres.</p>
  <div class="universe-groups">
    <section v-for="(group, index) in categoryGroups" :key="group.label" class="universe-group">
      <button type="button" class="universe-group-toggle" :class="'universe-group-' + index" :aria-expanded="openCategoryGroup === group.label" :aria-controls="'universe-group-' + index" @click="openCategoryGroup = openCategoryGroup === group.label ? null : group.label">
        <span class="universe-group-symbol" aria-hidden="true">{{ ['◎','♫','◇','☾'][index] }}</span>
        <span class="universe-group-label"><strong>{{ group.label }}</strong><small>{{ group.items.length }} genres</small></span>
        <span aria-hidden="true">{{ openCategoryGroup === group.label ? '−' : '+' }}</span>
      </button>
      <div v-show="openCategoryGroup === group.label" :id="'universe-group-' + index" class="genres">
        <button v-for="(category, genreIndex) in group.items" :key="category.label" type="button"
          :class="'category-tone-' + (genreIndex % 6)" :aria-pressed="selectedCategory?.label === category.label"
          @click="chooseCategory(category)"><span class="category-note" aria-hidden="true">♫</span><span>{{ category.label }}</span></button>
      </div>
    </section>
  </div>
</section>
<div v-show="view === 'explorer' || view === 'mix' || view === 'recherche'" class="explore-page">
<h2 v-if="view === 'recherche'">Recherche</h2>
<form v-show="view === 'recherche'" class="search-form" role="search" @submit.prevent="submitSearch">
  <label class="search-field">
    <span class="search-icon" aria-hidden="true"></span>
    <input v-model="query" type="search" enterkeyhint="search" placeholder="Titres, artistes, albums…" aria-label="Rechercher dans Spotify">
  </label>
  <button type="submit">Rechercher</button>
</form>
<div v-show="view === 'recherche'" class="artist-options search-filters" role="group" aria-label="Type de recherche">
  <button v-for="(option, type) in searchTypes" :key="type" type="button" :aria-pressed="searchType === type"
    @click="chooseSearchType(type)">{{ option.label }}</button>
</div>
<h2 v-if="view === 'mix'">Mix Naila</h2>
<p v-if="view === 'mix'" class="category-intro">La musique à ton image, selon les styles que tu choisis.</p>
<section v-if="view === 'mix'" class="mix-personal" aria-labelledby="mix-personal-title">
  <header class="mix-personal-header">
    <div><h2 id="mix-personal-title">Mes univers</h2><p>À retrouver à chaque visite sur cet appareil.</p></div>
    <button type="button" class="mix-settings" :aria-expanded="editingMix" aria-controls="mix-preferences" @click="editingMix = !editingMix">{{ editingMix ? "Terminer" : "Mes goûts" }}</button>
  </header>
  <div v-if="editingMix || !mixPreferences.length" id="mix-preferences" class="mix-preference-panel">
    <p>Choisis les styles que tu aimes. Tes choix sont enregistrés ici, sans analyser tes écoutes.</p>
    <div class="mix-preference-grid" role="group" aria-label="Styles préférés">
      <button v-for="category in mixOptions" :key="category.label" type="button" :aria-pressed="mixPreferences.includes(category.label)" @click="toggleMixPreference(category.label)">
        <span aria-hidden="true">{{ mixPreferences.includes(category.label) ? "✓" : "+" }}</span>{{ category.label }}
      </button>
    </div>
    <button v-if="mixPreferences.length" type="button" class="mix-finish" @click="editingMix = false">Voir mes univers</button>
  </div>
  <p v-if="mixStorageNotice" role="status" class="category-intro">{{ mixStorageNotice }}</p>
  <div v-if="preferredGenres.length && !editingMix" class="home-genres mix-personal-genres">
    <button v-for="(category, index) in preferredGenres" :key="category.label" :class="'home-genre-' + (index % 8)" type="button" @click="openMixGenre(category)">
      <span class="home-note" aria-hidden="true">♫</span><strong>{{ category.label }}</strong>
    </button>
  </div>
</section>
<section v-if="view === 'mix' && pinnedPlaylists.length" class="discovery" aria-labelledby="pinned-title">
  <h2 id="pinned-title">Tes playlists épinglées</h2>
  <div class="discovery-cards">
    <button v-for="playlist in pinnedPlaylists" :key="playlist.id" type="button"
      :disabled="!ready || playbackPending" @click="playSavedPlaylist(playlist)">
      <strong>{{ playlist.name }}</strong>
      <span>{{ playlist.tracks.length }} {{ playlist.tracks.length === 1 ? "morceau" : "morceaux" }} · Lire</span>
    </button>
  </div>
</section>
<section v-show="view === 'mix'" class="discovery" aria-labelledby="discovery-title">
  <h2 id="discovery-title">Sélections Naila</h2>
  <div class="discovery-cards">
    <button v-for="selection in discoverySelections" :key="selection.name" type="button"
      :aria-pressed="selectedDiscovery === selection.name" @click="openDiscovery(selection)">
      <strong>{{ selection.name }}</strong>
      <span>{{ selection.artists }}</span>
    </button>
  </div>
</section>
<section v-show="view === 'explorer' && !searchLabel" class="discover" aria-label="Tous les univers">
  <button class="explore-universe-link" type="button" @click="openCategories()">Voir tous les univers <span aria-hidden="true">→</span></button>
</section>
<section v-if="searchLabel" v-show="view === resultsView" ref="resultsSection" class="search-results" aria-labelledby="result-title" :aria-busy="searching">
  <button class="results-back" type="button" @click="returnFromResults">{{ catalogProfile ? (playlistProfile ? "← Résultats playlists" : albumProfile ? (artistProfile ? "← Discographie" : "← Résultats albums") : "← Résultats artistes") : resultsOrigin === "mix" ? "← Retour aux sélections" : resultsOrigin === "recherche" ? "← Nouvelle recherche" : "← Retour aux catégories" }}</button>
  <header v-if="catalogProfile" class="artist-profile">
    <img v-if="catalogProfile.images?.[0]?.url" :src="catalogProfile.images[0].url" alt="">
    <h2 id="result-title">{{ catalogProfile.name }}</h2>
  </header>
  <h2 v-else id="result-title">{{ searchLabel }}</h2>
  <div v-if="(albumProfile || playlistProfile) && catalogProfile" class="artist-options search-filters">
    <button type="button" :disabled="!ready || playbackPending" @click="play(catalogProfile, true)">{{ playlistProfile ? "Lire la playlist" : "Lire l’album" }}</button>
  </div>
  <div v-else-if="catalogProfile" class="artist-options search-filters" role="group" aria-label="Catalogue de l’artiste">
    <button type="button" :aria-pressed="activeType === 'track'" @click="showArtistCatalog('track')">Titres</button>
    <button type="button" :aria-pressed="activeType === 'album'" @click="showArtistCatalog('album')">Discographie</button>
    <button v-if="activeType === 'track' && tracks.length" type="button" :disabled="!ready || playbackPending"
      @click="play(tracks[0])">Lire les titres</button>
  </div>
  <p v-if="recentReleases" class="category-intro">Sorties datées des 90 derniers jours, parmi les artistes proposés. Choisis un artiste pour élargir la recherche. Liste non exhaustive.</p>
  <p v-if="selectedCategory?.artists" class="category-intro">Artistes de la sélection Naila — choisis un artiste pour afficher ses titres.</p>
  <div v-if="selectedCategory?.artists" class="artist-options" aria-label="Artistes de la sélection">
    <button v-for="artist in selectedCategory.artists" :key="artist" type="button"
      :aria-pressed="selectedArtist === artist" @click="browseArtist(artist)">{{ artist }}</button>
  </div>
  <p v-if="activeType === 'playlist' && resultsView !== 'recherche'">Playlists</p>
  <p v-if="searchError" role="alert">{{ searchError }}</p>
  <p v-else-if="searching" role="status">Recherche en cours…</p>
  <p v-else-if="!tracks.length">{{ searchTypes[activeType].empty }}</p>
  <button v-if="playlistAccessDenied" type="button" :disabled="connecting" @click="authorize(true)">Autoriser la lecture de mes playlists</button>
  <div v-for="track in tracks" :key="track.playlistPosition ?? track.id" class="track catalog-result">
    <img v-if="(track.album?.images ?? track.images)?.[0]" :src="(track.album?.images ?? track.images)[0].url" alt="" loading="lazy">
    <span v-else class="track-art-placeholder" aria-hidden="true"></span>
    <div>
      <p class="track-title">{{ track.name }}</p>
      <p v-if="track.artists">{{ track.artists.map(artist => artist.name).join(", ") }}</p>
      <p v-if="activeType === 'album' && track.release_date">{{ track.release_date.slice(0, 4) }} · {{ track.album_type === "single" ? "Single" : track.album_type === "compilation" ? "Compilation" : "Album" }}</p>
      <p v-if="track.unavailable">Lecture indisponible dans Naila</p>
      <p v-if="recentReleases && recentDate(track)" class="release-date">Sortie : {{ recentDate(track).split("-").reverse().join("/") }}</p>
    </div>
    <div class="track-actions">
      <button v-if="activeType !== 'track' && resultsView === 'recherche'" class="artist-open" type="button"
        :aria-label="'Ouvrir ' + track.name"
        @click="activeType === 'artist' ? openArtistProfile(track) : activeType === 'album' ? openAlbumProfile(track) : openPlaylistProfile(track)">Ouvrir</button>
      <button v-else-if="!track.unavailable" class="track-play" type="button" :aria-label="'Lire ' + track.name"
        :disabled="!ready || playbackPending"
        @click="play(track, playlistProfile && catalogProfile ? { uri: playlistProfile.uri, position: track.playlistPosition } : activeType === 'playlist')">
        <span aria-hidden="true"></span>
      </button>
      <template v-if="activeType === 'track' && !track.unavailable">
        <button class="favorite-button" type="button" :aria-pressed="isFavorite(track)"
          :aria-label="'Favori : ' + track.name"
          @click="toggleFavorite(track)">
          <span aria-hidden="true">{{ isFavorite(track) ? "♥" : "♡" }}</span>
        </button>
        <details class="track-menu" name="track-queue-options">
          <summary :aria-label="'Options pour ' + track.name"><span aria-hidden="true">⋯</span></summary>
          <div class="track-menu-actions">
            <button type="button" @click="enqueueTrack(track, 'next')">Lire ensuite</button>
            <button type="button" @click="enqueueTrack(track, 'end')">Ajouter à la file</button>
          </div>
        </details>
      </template>
    </div>
  </div>
  <button class="more-results" v-if="nextOffset !== null" :disabled="searching"
    @click="search(activeQuery, searchLabel, nextOffset, activeType, activeArtist, recentReleases)">
    {{ searchTypes[activeType].more }}
  </button>
  <footer v-if="tracks.length || catalogProfile" class="catalog-attribution">
    <img src="/spotify-attribution.svg" alt="Données fournies par Spotify">
    <details class="catalog-credits" :key="searchLabel">
      <summary>Crédits</summary>
      <ul>
        <li v-if="catalogProfile">
          <a :href="catalogProfile.external_urls.spotify" target="_blank" rel="noopener noreferrer">{{ catalogProfile.name }} sur Spotify</a>
        </li>
        <template v-for="track in tracks" :key="track.playlistPosition ?? track.id">
          <li v-if="track.external_urls?.spotify">
            <a :href="track.external_urls.spotify" target="_blank" rel="noopener noreferrer">{{ track.name }} sur Spotify</a>
          </li>
        </template>
      </ul>
    </details>
  </footer>
</section>
</div>
<section v-show="view === 'lecteur'" class="now-playing" aria-labelledby="player-title">
  <h2 id="player-title">Lecteur</h2>
  <template v-if="current">
    <div class="record-sleeve">
      <img v-if="cover" class="album-artwork" :src="cover" alt="">
      <img v-else src="/naila-icon.svg" width="80" height="80" alt="">
    </div>

    <header class="record-info">
      <div>
        <h3>{{ current.name }}</h3>
        <p>{{ current.artists.map(artist => artist.name).join(", ") }}</p>
      </div>
      <button class="favorite-button" type="button" :aria-pressed="isFavorite(current)"
        :aria-label="'Favori : ' + current.name"
        @click="toggleFavorite(current)">
        <span aria-hidden="true">{{ isFavorite(current) ? "♥" : "♡" }}</span>
      </button>
    </header>

    <div class="player-controls">
      <div class="player-progress">
        <input
          class="progress-input"
          type="range"
          min="0"
          step="1000"
          aria-label="Progression du morceau"
          :aria-valuetext="formatTime(displayPosition) + ' sur ' + formatTime(duration)"
          :value="displayPosition"
          :max="duration"
          :disabled="!canSeek || playbackPending"
          :style="{ '--seek-fill': duration > 0 ? (Math.min(1, Math.max(0, displayPosition / duration)) * 100) + '%' : '0%' }"
          @pointerdown="beginPositionPreview"
          @pointercancel="cancelPositionPreview"
          @input="previewPosition"
          @change="seekPosition"
          @blur="cancelPositionPreview"
        >
        <div class="progress-times" aria-hidden="true">
          <span>{{ formatTime(displayPosition) }}</span>
          <span>−{{ formatTime(duration - displayPosition) }}</span>
        </div>
      </div>

      <div class="transport" role="group" aria-label="Commandes de lecture" :aria-busy="playbackPending">
        <button class="transport-step" type="button" aria-label="Morceau précédent"
          :disabled="!ready || playbackPending || !canGoPrevious" @click="changeTrack('previous')">
          <span class="step-icon step-icon-previous" aria-hidden="true"></span>
          <span>Précédent</span>
        </button>
        <button class="play-control" type="button" :aria-label="paused ? 'Reprendre' : 'Mettre en pause'"
          :disabled="!ready || playbackPending" @click="toggle">
          <span class="play-symbol" :class="{ 'play-symbol-paused': paused }" aria-hidden="true"></span>
        </button>
        <button class="transport-step" type="button" aria-label="Morceau suivant"
          :disabled="!ready || playbackPending || !canGoNext" @click="changeTrack('next')">
          <span class="step-icon" aria-hidden="true"></span>
          <span>Suivant</span>
        </button>
      </div>
      <button class="queue-repeat" type="button" :aria-pressed="repeatOne"
        :disabled="!ready || playbackPending" aria-label="Répéter ce morceau" @click="toggleRepeatOne">
        <svg class="repeat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
          <path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/>
          <path d="m11 10 1-1v6" />
        </svg><span>Répéter</span>
      </button>
    </div>
  </template>
  <div v-else class="player-empty">
    <img src="/naila-icon.svg" width="52" height="52" alt="">
    <p>Choisis un morceau dans Explorer.</p>
    <button type="button" @click="openCategories()">Explorer</button>
  </div>
  <details class="queue-panel" :open="!current && queueTracks.length > 0">
    <summary class="queue-summary">
      <span>À suivre</span>
      <span v-if="queueTracks.length" class="queue-count">
        {{ queueTracks.length }} {{ queueTracks.length === 1 ? "morceau" : "morceaux" }}
      </span>
    </summary>
    <div class="queue-body">
      <template v-if="queueTracks.length">
        <div class="queue-actions">
          <button v-if="!current" class="queue-primary" type="button"
            :disabled="!ready || playbackPending" @click="playQueueTrack(0)">Lire la file</button>
          <button type="button" :disabled="queueTracks.length < 2 || playbackPending"
            @click="shuffleQueue">Mélanger la file</button>
        </div>
        <ol class="queue-list" aria-label="Morceaux à suivre">
          <li v-for="(track, index) in queueTracks" :key="track.id + ':' + index">
            <div class="queue-track">
              <div class="queue-track-info">
                <p class="track-title">{{ track.name }}</p>
                <p v-if="track.artists.length">{{ track.artists.join(", ") }}</p>
              </div>
              <div class="queue-track-actions">
                <button class="track-play" type="button" :aria-label="'Lire ' + track.name"
                  :disabled="!ready || playbackPending" @click="playQueueTrack(index)"><span aria-hidden="true"></span></button>
                <button type="button" :aria-label="'Monter ' + track.name"
                  :disabled="index === 0 || playbackPending" @click="moveQueueTrack(index, -1)"><span aria-hidden="true">↑</span></button>
                <button type="button" :aria-label="'Descendre ' + track.name"
                  :disabled="index === queueTracks.length - 1 || playbackPending" @click="moveQueueTrack(index, 1)"><span aria-hidden="true">↓</span></button>
                <button type="button" :aria-label="'Retirer de la file : ' + track.name"
                  :disabled="playbackPending" @click="removeQueueTrack(index)"><span aria-hidden="true">×</span></button>
              </div>
            </div>
          </li>
        </ol>
        <form class="queue-save" @submit.prevent="saveQueueAsPlaylist">
          <label for="queue-playlist-name">Nom de la playlist</label>
          <input id="queue-playlist-name" v-model="queuePlaylistName" type="text" maxlength="80" required>
          <button class="queue-primary" type="submit"
            :disabled="!queuePlaylistName.trim()">Enregistrer la file</button>
        </form>
      </template>
      <p v-else-if="nextTrackName">{{ nextTrackName }}</p>
      <p v-else>La file est vide.</p>
    </div>
  </details>
</section>
<section v-show="view === 'favoris'" class="favorites-page" aria-labelledby="library-title">
  <h2 id="library-title">Ma musique</h2>
  <div class="library-switcher" role="group" aria-label="Collections">
    <button type="button" :aria-pressed="librarySection === 'favoris'" @click="librarySection = 'favoris'">Favoris</button>
    <button type="button" :aria-pressed="librarySection === 'playlists'" @click="librarySection = 'playlists'">Playlists</button>
    <button type="button" :aria-pressed="librarySection === 'historique'" @click="librarySection = 'historique'">Historique</button>
  </div>
  <section v-if="librarySection === 'favoris'" aria-labelledby="favorites-title">
  <header class="favorites-heading">
    <div>
      <h3 id="favorites-title">Favoris</h3>
      <p v-if="favorites.length">{{ favorites.length }} {{ favorites.length === 1 ? "morceau" : "morceaux" }}</p>
    </div>
    <button v-if="favorites.length" class="play-favorites" type="button" aria-label="Lire tous mes favoris"
      :disabled="!ready || playbackPending" @click="playFavorite(favorites[0])">
      Tout lire
    </button>
  </header>
  <div v-if="!favorites.length" class="favorites-empty">
    <span aria-hidden="true">♡</span>
    <p>Aucun morceau favori.</p>
    <button type="button" @click="openCategories()">Explorer les morceaux</button>
  </div>
  <ul v-else class="favorites-list">
    <li v-for="favorite in favorites" :key="favorite.id" class="track">
      <img v-if="favorite.image" :src="favorite.image" alt="" loading="lazy">
      <span v-else class="track-art-placeholder" aria-hidden="true"></span>
      <div>
        <p class="track-title">{{ favorite.name }}</p>
        <p>{{ favorite.artists.join(", ") }}</p>
      </div>
      <div class="track-actions">
        <button class="track-play" type="button" :aria-label="'Lire ' + favorite.name"
          :disabled="!ready || playbackPending" @click="playFavorite(favorite)">
          <span aria-hidden="true"></span>
        </button>
        <button class="favorite-button" type="button" :aria-pressed="isFavorite(favorite)"
          :aria-label="'Favori : ' + favorite.name"
          @click="toggleFavorite(favorite)">
          <span aria-hidden="true">{{ isFavorite(favorite) ? "♥" : "♡" }}</span>
        </button>
        <details class="track-menu" name="track-queue-options">
          <summary :aria-label="'Options pour ' + favorite.name"><span aria-hidden="true">⋯</span></summary>
          <div class="track-menu-actions">
            <button type="button" @click="enqueueTrack(favorite, 'next')">Lire ensuite</button>
            <button type="button" @click="enqueueTrack(favorite, 'end')">Ajouter à la file</button>
          </div>
        </details>
      </div>
    </li>
  </ul>
  </section>
  <section v-else-if="librarySection === 'playlists'" class="library-panel" aria-label="Playlists">
    <div v-if="!playlists.length" class="favorites-empty">
      <p>Aucune playlist enregistrée.</p>
      <button type="button" @click="selectView('lecteur')">Ouvrir le lecteur</button>
    </div>
    <ul v-else class="favorites-list" aria-label="Playlists enregistrées" role="list">
      <li v-for="playlist in playlists" :key="playlist.id" class="track">
        <span class="track-art-placeholder library-placeholder" aria-hidden="true">♫</span>
        <div>
          <p class="track-title">{{ playlist.name }}</p>
          <p v-if="playlist.pinned" class="playlist-pinned">Épinglée</p>
          <p>{{ playlist.tracks.length }} {{ playlist.tracks.length === 1 ? "morceau" : "morceaux" }}</p>
        </div>
        <div class="track-actions">
          <button class="track-play" type="button" :aria-label="'Lire ' + playlist.name"
            :disabled="!ready || playbackPending || !playlist.tracks.length" @click="playSavedPlaylist(playlist)">
            <span aria-hidden="true"></span>
          </button>
          <details class="track-menu" name="playlist-options">
            <summary :aria-label="'Options pour ' + playlist.name"><span aria-hidden="true">⋯</span></summary>
            <div class="track-menu-actions">
              <form class="playlist-rename" @submit.prevent="renameSavedPlaylist(playlist.id, $event)">
                <label>
                  Nom de la playlist
                  <input name="playlistName" type="text" :value="playlist.name" maxlength="80" required>
                </label>
                <button type="submit">Renommer</button>
              </form>
              <button type="button" :aria-pressed="playlist.pinned" @click="togglePlaylistPin(playlist.id)">{{ playlist.pinned ? "Désépingler" : "Épingler la playlist" }}</button>
              <button type="button" @click="deletePlaylist(playlist.id)">Supprimer la playlist</button>
            </div>
          </details>
        </div>
        <details v-if="playlist.tracks.length" class="saved-playlist-tracks">
          <summary>Voir les titres</summary>
          <ol>
            <li v-for="(track, index) in playlist.tracks" :key="track.id + ':' + index">
              <button type="button" :disabled="!ready || playbackPending" @click="play(track, false, playlist.tracks, false)">
                {{ track.name }}<span v-if="track.artists.length"> · {{ track.artists.join(", ") }}</span>
              </button>
            </li>
          </ol>
        </details>
      </li>
    </ul>
  </section>
  <section v-else class="library-panel" aria-label="Historique Naila">
    <div v-if="!history.length" class="favorites-empty">
      <p>Aucun morceau écouté dans Naila Music.</p>
      <button type="button" @click="openCategories()">Explorer les morceaux</button>
    </div>
    <ul v-else class="favorites-list" aria-label="Historique Naila" role="list">
      <li v-for="(item, index) in history" :key="item.track.id + ':' + item.playedAt + ':' + index" class="track">
        <img v-if="item.track.image" :src="item.track.image" alt="" loading="lazy">
        <span v-else class="track-art-placeholder" aria-hidden="true"></span>
        <div>
          <p class="track-title">{{ item.track.name }}</p>
          <p>{{ item.track.artists.join(", ") }}</p>
          <p class="history-date">{{ new Date(item.playedAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) }}</p>
        </div>
        <div class="track-actions">
          <button class="track-play" type="button" :aria-label="'Lire ' + item.track.name"
            :disabled="!ready || playbackPending" @click="playHistory(item)">
            <span aria-hidden="true"></span>
          </button>
        </div>
      </li>
    </ul>
  </section>
</section>
<div class="music-dock">
  <section v-if="current && view !== 'lecteur'" class="mini-player" aria-label="Lecture en cours">
    <button class="mini-track" type="button" @click="selectView('lecteur')" :aria-label="'Ouvrir le lecteur : ' + current.name">
      <img v-if="cover" :src="cover" alt="">
      <span class="mini-track-info"><strong>{{ current.name }}</strong><span>{{ current.artists.map(artist => artist.name).join(", ") }}</span></span>
    </button>
    <button class="mini-toggle" type="button" :disabled="!ready || playbackPending" :aria-label="paused ? 'Reprendre la lecture' : 'Mettre en pause'" @click="toggle">{{ paused ? "▶" : "Ⅱ" }}</button>
  </section>
<nav class="music-nav" aria-label="Navigation principale">
  <div class="music-nav-inner home-nav premium-nav">
    <button type="button" :aria-current="(view === 'accueil') ? 'page' : undefined" :aria-pressed="view === 'accueil'" @click="openMainTab('accueil')">
      <span class="premium-nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/></svg></span>
      <span class="premium-nav-label">Accueil</span>
    </button>
    <button type="button" :aria-current="(view === 'explorer' || view === 'univers') ? 'page' : undefined" :aria-pressed="view === 'explorer' || view === 'univers'" @click="openMainTab('univers')">
      <span class="premium-nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/></svg></span>
      <span class="premium-nav-label">Explorer</span>
    </button>
    <button type="button" :aria-current="(view === 'mix') ? 'page' : undefined" :aria-pressed="view === 'mix'" @click="openMainTab('mix')">
      <span class="premium-nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4m4-8v12m4-15v18m4-15v12m4-8v4"/></svg></span>
      <span class="premium-nav-label">Mix Naila</span>
    </button>
    <button type="button" :aria-current="(view === 'recherche') ? 'page' : undefined" :aria-pressed="view === 'recherche'" @click="openMainTab('recherche')">
      <span class="premium-nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg></span>
      <span class="premium-nav-label">Recherche</span>
    </button>
    <button type="button" :aria-current="(view === 'favoris') ? 'page' : undefined" :aria-pressed="view === 'favoris'" @click="openMainTab('favoris')">
      <span class="premium-nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 8.6c0 4.1-4.9 7.7-8.8 11.1C8.1 16.3 3.2 12.7 3.2 8.6a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z"/></svg></span>
      <span class="premium-nav-label">Ma musique</span>
    </button>
  </div>
</nav>
</div>
</template>
</div>
</main>
</template>
<style scoped>
.naila-shell .music-nav-inner.home-nav { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 2px; width: min(100%, 620px); }
.naila-shell .music-nav-inner.home-nav button { min-width: 0; padding-inline: 1px; font-size: clamp(.61rem, 2.45vw, .75rem); }
.home-page .genres { padding-inline: 0; }
.playlist-pinned { color: var(--naila-accent); font-size: .78rem; font-weight: 650; }
.naila-shell {
  --naila-surface: #161120;
  --naila-surface-raised: #21172e;
  --naila-line: #3e3150;
  --naila-text: #f7f0ff;
  --naila-muted: #c9b9db;
  --naila-accent: #d7baff;
  --naila-ink: #27143d;
  box-sizing: border-box;
  min-height: 100vh;
  min-height: 100svh;
  padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right))
    calc(92px + env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
  color: var(--naila-text);
  background: radial-gradient(ellipse at 75% -5%, #342049, transparent 37rem), #110d18;
}
.naila-content {
  width: min(100%, 760px);
  margin-inline: auto;
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-block: 4px 20px;
}
.brand img { flex: none; }
.brand h1 {
  margin: 0;
  font-size: clamp(1.7rem, 6vw, 2.45rem);
  font-weight: 750;
  line-height: 1.15;
  letter-spacing: -.045em;
}
.naila-shell :is(button, input, summary) { font: inherit; }
.naila-shell :is(button, input, summary):focus-visible {
  outline: 2px solid var(--naila-accent);
  outline-offset: 3px;
}
.naila-shell button {
  min-height: 44px;
  padding: 8px 13px;
  border: 1px solid transparent;
  border-radius: 12px;
  color: var(--naila-text);
  background: var(--naila-surface-raised);
  font-weight: 650;
  line-height: 1.25;
  cursor: pointer;
}
.naila-shell button:disabled {
  opacity: .5;
  cursor: default;
}
.naila-shell .connect-button,
.naila-shell .search-form button {
  color: var(--naila-ink);
  background: var(--naila-accent);
}
.player-status {
  overflow-wrap: anywhere;
  margin-block: 0 16px;
  padding: 10px 12px;
  border-inline-start: 2px solid #9876bf;
  color: var(--naila-muted);
  background: #21172e;
  font-size: .9rem;
  line-height: 1.5;
}
.search-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: stretch;
  gap: 8px;
}
.naila-shell .search-form input {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  min-height: 48px;
  padding: 10px 12px;
  border: 1px solid var(--naila-line);
  border-radius: 12px;
  color: var(--naila-text);
  background: var(--naila-surface);
  font-size: 16px;
}
.search-form input::placeholder { color: var(--naila-muted); }
.discover { margin-block: 26px; }
.naila-shell h2 {
  margin: 0 0 13px;
  font-size: clamp(1.2rem, 4vw, 1.45rem);
  font-weight: 720;
  line-height: 1.2;
}
.discover details {
  margin-top: 8px;
  border: 1px solid var(--naila-line);
  border-radius: 14px;
  background: var(--naila-surface);
}
.discover details[open] { padding-bottom: 10px; }
.discover summary {
  min-height: 44px;
  padding: 12px;
  cursor: pointer;
  font-weight: 650;
  line-height: 1.3;
}
.genres {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  padding-inline: 10px;
}
.naila-shell .genres button {
  min-width: 0;
  min-height: 48px;
  padding: 10px 12px;
  border-color: #49365e;
  text-align: left;
  overflow-wrap: anywhere;
  background: linear-gradient(135deg, #342347, #251932);
}
.naila-shell .genres button[aria-pressed="true"],
.naila-shell .artist-options button[aria-pressed="true"] {
  border-color: var(--naila-accent);
  color: var(--naila-accent);
}
.search-results {
  scroll-margin-top: max(16px, env(safe-area-inset-top));
}
.artist-options {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}
.artist-options button { border-color: var(--naila-line); }
.naila-shell .search-filters { gap: 6px; margin-block: 8px 12px; }
.naila-shell .search-filters button { min-height: 44px; padding-inline: 10px; }
.naila-shell .artist-open { min-height: 44px; padding-inline: 10px; }
.artist-profile {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-block: 8px 12px;
}
.artist-profile img { width: 64px; height: 64px; object-fit: contain; }
.catalog-attribution { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 12px; margin-top: 16px; }
.catalog-attribution img { display: block; width: 70px; height: auto; margin-block: 4px; }
.catalog-credits { color: var(--naila-muted); font-size: .82rem; }
.catalog-credits summary { cursor: pointer; }
.catalog-credits a { color: var(--naila-text); }
.saved-playlist-tracks { grid-column: 2 / -1; }
.saved-playlist-tracks summary { cursor: pointer; min-height: 44px; align-content: center; }
.saved-playlist-tracks ol { padding-inline-start: 20px; }
.naila-shell .saved-playlist-tracks button {
  min-height: 44px;
  padding-inline: 8px;
  text-align: start;
  white-space: normal;
}
.catalog-result.track img { object-fit: contain; border-radius: 0; }
.track {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  min-height: 64px;
  padding-block: 8px;
  border-bottom: 1px solid var(--naila-line);
}
.track img, .track-art-placeholder {
  width: 48px;
  height: 48px;
  border-radius: 7px;
  object-fit: cover;
  background: var(--naila-surface-raised);
}
.track div {
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--naila-muted);
  font-size: .84rem;
  line-height: 1.35;
}
.track .track-title {
  color: var(--naila-text);
  font-size: .95rem;
  font-weight: 670;
}
.track button {
  border-color: var(--naila-line);
  white-space: nowrap;
}
.naila-shell .more-results { margin-top: 12px; }
.now-playing {
  max-width: 470px;
  margin-inline: auto;
}
.record-sleeve {
  display: grid;
  place-items: center;
  width: min(100%, 410px);
  width: min(100%, 410px, 45svh);
  aspect-ratio: 1;
  margin-inline: auto;
  overflow: hidden;
  border: 1px solid #6b517e;
  border-radius: 22px;
  background: radial-gradient(ellipse at 20% 5%, #513163, #22182e 70%);
  box-shadow: 0 16px 38px #09060d80;
}
.album-artwork { display: block; width: 100%; height: 100%; object-fit: contain; }
.record-info {
  margin: 15px 0 7px;
  overflow-wrap: anywhere;
}
.record-info h3 {
  font-size: clamp(1.4rem, 5.2vw, 2rem);
  line-height: 1.18;
  font-weight: 750;
  letter-spacing: -.025em;
}
.record-info p { margin-top: 4px; color: var(--naila-muted); }
.player-controls {
  padding: 6px 12px 12px;
  border: 1px solid var(--naila-line);
  border-radius: 20px;
  background: linear-gradient(150deg, #2e203a, #1d1528);
}
.naila-shell .progress-input {
  display: block;
  width: 100%;
  height: 44px;
  margin: 0;
  accent-color: var(--naila-accent);
  -webkit-appearance: none;
  appearance: none;
  background: transparent;
  cursor: pointer;
}
.progress-input::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 4px;
  background: linear-gradient(to right, var(--naila-accent) var(--seek-fill), #503d61 var(--seek-fill));
}
.progress-input::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  margin-top: -6px;
  border: 2px solid #302044;
  border-radius: 50%;
  background: var(--naila-accent);
}
.progress-input::-moz-range-track {
  height: 4px;
  border-radius: 4px;
  background: linear-gradient(to right, var(--naila-accent) var(--seek-fill), #503d61 var(--seek-fill));
}
.progress-input::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border: 2px solid #302044;
  border-radius: 50%;
  background: var(--naila-accent);
}
.progress-input:disabled { opacity: .5; cursor: default; }
.progress-times {
  display: flex;
  justify-content: space-between;
  margin-top: -9px;
  color: var(--naila-muted);
  font-size: .79rem;
  font-variant-numeric: tabular-nums;
}
.transport {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 64px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  width: min(100%, 350px);
  margin: 10px auto 0;
}
.naila-shell .transport-step {
  display: grid;
  justify-items: center;
  gap: 5px;
  min-height: 50px;
  padding: 6px 4px;
  color: var(--naila-text);
  background: transparent;
  font-size: .79rem;
}
.naila-shell .play-control {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  padding: 0;
  border: 1px solid #ead8fe;
  border-radius: 50%;
  color: var(--naila-ink);
  background: linear-gradient(150deg, #f1e0ff, #ceacf6);
  box-shadow: 0 6px 16px #10091c70;
}
.play-symbol, .step-icon {
  position: relative;
  display: block;
  width: 18px;
  height: 18px;
}
.play-symbol {
  width: 22px;
  height: 23px;
  background: linear-gradient(to right, transparent 13%, currentColor 13% 39%, transparent 39% 61%, currentColor 61% 87%, transparent 87%);
}
.play-symbol-paused {
  transform: translateX(2px);
  background: currentColor;
  clip-path: polygon(8% 0, 100% 50%, 8% 100%);
}
.step-icon::before, .step-icon::after {
  position: absolute;
  content: "";
  background: currentColor;
}
.step-icon::before {
  inset: 0 5px 0 0;
  clip-path: polygon(0 0, 100% 50%, 0 100%);
}
.step-icon::after {
  inset: 0 0 0 auto;
  width: 2px;
  border-radius: 1px;
}
.step-icon-previous { transform: scaleX(-1); }
.player-empty {
  padding: 12px;
  border: 1px solid var(--naila-line);
  border-radius: 14px;
  background: var(--naila-surface);
}
.player-empty {
  display: grid;
  justify-items: start;
  gap: 12px;
  padding: 18px;
}
@media (min-width: 640px) {
  .player-controls { padding-inline: 18px; }
}
.music-nav {
  position: fixed;
  z-index: 3;
  inset: auto 0 0;
  padding: 7px max(16px, env(safe-area-inset-right)) calc(7px + env(safe-area-inset-bottom))
    max(16px, env(safe-area-inset-left));
  border-top: 1px solid var(--naila-line);
  background: #161020;
  background: #161020f5;
}
.music-nav-inner {
  display: grid;
  grid-template-columns: 1fr 1fr;
  width: min(100%, 420px);
  gap: 8px;
  margin-inline: auto;
}
.naila-shell .music-nav button {
  background: transparent;
  color: var(--naila-muted);
}
.naila-shell .music-nav button[aria-pressed="true"] {
  border-color: #624777;
  background: #332144;
  color: var(--naila-text);
}
@media (min-width: 640px) {
  .naila-shell { padding-inline: 32px; }
  .genres { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .track { grid-template-columns: 52px minmax(0, 1fr) auto; }
  .track img, .track-art-placeholder { width: 52px; height: 52px; }
}
.naila-shell {
  background:
    radial-gradient(ellipse at 86% 0, #3c2353, transparent 35rem),
    radial-gradient(ellipse at 0 42%, #22142d, transparent 30rem),
    #110d18;
}
.brand {
  gap: 13px;
  padding-block: 4px 20px;
}
.brand img {
  border-radius: 12px;
  box-shadow: 0 8px 18px #09060d70;
}
.brand h1 {
  font-size: clamp(1.75rem, 6vw, 2.45rem);
  font-weight: 780;
}
.naila-shell .search-form {
  padding: 5px;
  border: 1px solid #543b68;
  border-radius: 17px;
  background: #1d1429;
  box-shadow: 0 7px 20px #0e0a1560;
}
.search-field {
  position: relative;
  min-width: 0;
}
.naila-shell .search-field input {
  min-height: 44px;
  padding: 8px 7px 8px 33px;
  border: 0;
  background: transparent;
}
.search-icon, .naila-nav-explore {
  position: relative;
  width: 13px;
  height: 13px;
  border: 1.5px solid currentColor;
  border-radius: 50%;
}
.search-icon::after, .naila-nav-explore::after {
  position: absolute;
  right: -5px;
  bottom: -3px;
  width: 6px;
  height: 1.5px;
  border-radius: 2px;
  background: currentColor;
  content: "";
  transform: rotate(45deg);
}
.search-icon {
  position: absolute;
  top: 14px;
  left: 10px;
  color: var(--naila-muted);
  pointer-events: none;
}
.naila-shell .search-form button { padding-inline: 12px; }
.discover details { background: #1b1426; }
.discover details[open] { border-color: #543b68; }
.discover summary { padding-inline: 14px; }
.naila-shell .genres button {
  min-height: 52px;
  background: linear-gradient(140deg, #362349, #261a34);
}
.naila-shell .search-results h2 { overflow-wrap: anywhere; }
.track-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}
.naila-shell .favorite-button, .naila-shell .track-play {
  display: grid;
  flex: none;
  place-items: center;
  min-width: 44px;
  min-height: 44px;
  padding: 0;
  border: 1px solid #4d3a61;
  border-radius: 12px;
  color: var(--naila-accent);
  background: #21172e;
}
.naila-shell .favorite-button span {
  font-family: system-ui, sans-serif;
  font-size: 1.4rem;
  line-height: 1;
}
.naila-shell .favorite-button[aria-pressed="true"] {
  border-color: #9474b1;
  background: #36234a;
}
.track-play span, .naila-nav-player {
  display: block;
  width: 12px;
  height: 14px;
  background: currentColor;
  clip-path: polygon(0 0, 100% 50%, 0 100%);
}
.record-info {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
  gap: 10px;
}
.favorites-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 12px;
  margin-bottom: 12px;
}
.favorites-heading h2 { margin: 0; }
.favorites-heading p {
  margin: 4px 0 0;
  color: var(--naila-muted);
  font-size: .88rem;
}
.naila-shell .play-favorites {
  color: var(--naila-ink);
  background: var(--naila-accent);
}
.favorites-list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.favorites-empty {
  display: grid;
  justify-items: start;
  gap: 12px;
  padding: 20px;
  border: 1px solid var(--naila-line);
  border-radius: 17px;
  background: linear-gradient(145deg, #2b1d3c, var(--naila-surface));
}
.favorites-empty > span {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 1px solid #593f72;
  border-radius: 12px;
  color: var(--naila-accent);
  font-family: system-ui, sans-serif;
  font-size: 1.5rem;
  line-height: 1;
}
.favorites-empty > p { margin: 0; }
.naila-shell .favorites-empty button {
  color: var(--naila-ink);
  background: var(--naila-accent);
}
.music-nav-inner {
  width: min(100%, 520px);
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.naila-shell .music-nav button {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 4px;
  min-height: 53px;
  padding: 4px;
  font-size: .8rem;
}
.naila-nav-icon { align-self: center; }
.naila-nav-heart { font: 1.3rem / 1 system-ui, sans-serif; }
.naila-shell .music-nav button[aria-pressed="true"] {
  color: #f3e5ff;
  background: #332144;
}
@media (hover: hover) {
  .naila-shell .track-play:hover, .naila-shell .favorite-button:hover {
    border-color: var(--naila-accent);
  }
}
.discovery { margin-block: 24px; }
.discovery-cards { display: grid; gap: 8px; }
.naila-shell .discovery-cards button {
  display: grid;
  justify-items: start;
  align-content: center;
  gap: 5px;
  min-width: 0;
  min-height: 64px;
  padding: 10px 13px;
  border-color: #543b68;
  background: linear-gradient(135deg, #38234e, #241a30);
  text-align: left;
}
.discovery-cards button span { color: var(--naila-muted); font-size: .82rem; }
.naila-shell .discovery-cards button[aria-pressed="true"] { border-color: var(--naila-accent); }
@media (min-width: 580px) {
  .discovery-cards { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
.naila-shell .queue-repeat {
  display: block;
  width: min(100%, 350px);
  margin: 8px auto 0;
  color: var(--naila-muted);
  background: transparent;
  font-size: .85rem;
}
.naila-shell .queue-repeat[aria-pressed="true"] {
  border-color: #9474b1;
  color: var(--naila-accent);
  background: #36234a;
}
.queue-panel {
  margin-top: 14px;
  padding-inline: 12px;
  border: 1px solid var(--naila-line);
  border-radius: 15px;
  background: var(--naila-surface);
}
.queue-summary {
  min-height: 44px;
  padding-block: 10px;
  cursor: pointer;
  font-weight: 690;
}
.queue-count {
  margin-left: 8px;
  color: var(--naila-muted);
  font-size: .8rem;
  font-weight: 500;
}
.queue-body { padding-bottom: 12px; }
.queue-body > p { overflow-wrap: anywhere; color: var(--naila-muted); }
.queue-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}
.naila-shell .queue-primary {
  color: var(--naila-ink);
  background: var(--naila-accent);
}
.queue-list {
  margin: 0;
  padding-inline-start: 24px;
}
.queue-list > li {
  padding: 8px 0 8px 4px;
  border-bottom: 1px solid var(--naila-line);
}
.queue-list > li::marker {
  color: var(--naila-muted);
  font-size: .8rem;
  font-variant-numeric: tabular-nums;
}
.queue-track {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 5px;
}
.queue-track-info {
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--naila-muted);
  font-size: .84rem;
  line-height: 1.35;
}
.queue-track-info .track-title {
  color: var(--naila-text);
  font-size: .95rem;
  font-weight: 670;
}
.queue-track-actions {
  display: grid;
  grid-template-columns: repeat(4, 44px);
  gap: 5px;
}
.naila-shell .queue-track-actions button,
.naila-shell .track-menu summary {
  display: grid;
  place-items: center;
  width: 44px;
  min-height: 44px;
  padding: 0;
  border: 1px solid #4d3a61;
  border-radius: 12px;
  color: var(--naila-accent);
  background: #21172e;
}
.queue-track-actions button:not(.track-play) {
  font-size: 1.15rem;
}
.queue-save {
  display: grid;
  justify-items: start;
  gap: 7px;
  margin-top: 16px;
}
.queue-save label { color: var(--naila-muted); font-size: .9rem; }
.naila-shell .queue-save input,
.naila-shell .playlist-rename input {
  width: 100%;
  min-height: 44px;
  padding: 8px 11px;
  border: 1px solid #4d3a61;
  border-radius: 12px;
  color: var(--naila-text);
  background: var(--naila-surface-raised);
  font-size: 16px;
  line-height: 1.3;
}
.track-menu { position: relative; flex: none; }
.naila-shell .track-menu summary {
  list-style: none;
  cursor: pointer;
  font-size: 1.35rem;
  line-height: 1;
}
.track-menu summary::-webkit-details-marker { display: none; }
.track-menu[open] summary { border-color: var(--naila-accent); }
.track-menu-actions {
  position: absolute;
  z-index: 2;
  inset-block-end: calc(100% + 6px);
  inset-inline-end: 0;
  display: grid;
  gap: 4px;
  width: max-content;
  max-width: min(13.5rem, calc(100vw - 32px));
  padding: 6px;
  border: 1px solid #624977;
  border-radius: 13px;
  background: #1d1429;
  box-shadow: 0 8px 22px #09060d90;
}
.naila-shell .track-menu-actions button { padding-inline: 10px; text-align: left; }
.playlist-rename { display: grid; gap: 5px; padding: 4px; }
.playlist-rename label { display: grid; gap: 4px; }
.library-switcher {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  padding: 4px;
  margin-bottom: 15px;
  border: 1px solid var(--naila-line);
  border-radius: 14px;
  background: var(--naila-surface);
}
.naila-shell .library-switcher button {
  min-width: 0;
  padding-inline: 3px;
  color: var(--naila-muted);
  background: transparent;
  font-size: .86rem;
}
.naila-shell .library-switcher button[aria-pressed="true"] {
  border-color: #694d7d;
  color: var(--naila-text);
  background: #36234a;
}
.favorites-heading h3 { margin: 0; font-size: 1.1rem; font-weight: 700; }
.library-placeholder {
  display: grid;
  place-items: center;
  color: var(--naila-accent);
  font-size: 1.35rem;
}
.history-date { opacity: .8; }
@media (min-width: 440px) {
  .queue-track {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
  }
}
/* Keep the playback controls and navigation together, including safe-area padding. */
.music-dock { position: fixed; z-index: 3; inset: auto 0 0; background: #161020; }
.music-dock .music-nav { position: static; }
.naila-shell.has-mini-player { padding-bottom: calc(172px + env(safe-area-inset-bottom)); }
.mini-player { display: flex; align-items: center; gap: 8px; width: min(100%, 760px); box-sizing: border-box; margin-inline: auto; padding: 6px max(16px, env(safe-area-inset-right)) 6px max(16px, env(safe-area-inset-left)); }
.naila-shell .mini-track { display: flex; flex: 1; min-width: 0; align-items: center; gap: 10px; text-align: left; padding: 4px 8px; }
.mini-track img { width: 44px; height: 44px; object-fit: cover; border-radius: 6px; flex: none; }
.mini-track-info { display: grid; min-width: 0; gap: 3px; }
.mini-track-info > * { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.mini-track-info > span { color: var(--naila-muted); font-size: .8rem; }
.naila-shell .mini-toggle { flex: none; min-width: 48px; }

.naila-shell .queue-repeat { display: flex; align-items: center; justify-content: center; gap: 7px; }
.repeat-icon { width: 20px; height: 20px; flex: none; }
@media (max-width: 639px) {
  .record-sleeve {
    width: min(76%, 290px);
    width: min(76%, 290px, 34svh);
    border-radius: 17px;
  }
  .record-info { width: min(100%, 350px); margin: 12px auto 8px; }
  .record-info h3 { font-size: clamp(1.15rem, 4.7vw, 1.55rem); }
  .record-info p { font-size: .9rem; }
  .player-controls { box-sizing: border-box; width: min(100%, 350px); margin-inline: auto; padding: 3px 12px 5px; border-radius: 16px; }
  .transport { grid-template-columns: minmax(0, 1fr) 52px minmax(0, 1fr); gap: 6px; margin-top: 5px; }
  .naila-shell .play-control { width: 52px; height: 52px; }
  .naila-shell .transport-step { min-height: 44px; gap: 3px; padding-block: 4px; font-size: .75rem; }
  .play-symbol { width: 19px; height: 20px; }
  .step-icon { width: 15px; height: 15px; }
  .naila-shell .queue-repeat { width: fit-content; min-height: 44px; margin-top: 2px; padding: 4px 12px; }
  .queue-panel { margin-top: 10px; }
}

.home-page .home-hero { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
.naila-shell .home-feature { display:grid; align-content:start; justify-items:start; gap:5px; min-width:0; min-height:116px; padding:12px; text-align:left; overflow-wrap:anywhere; border:1px solid #ffffff25; }
.home-feature svg { width:27px; height:27px; margin-bottom:3px; color:#f0d7ae; }
.home-feature strong { font-size:.94rem; line-height:1.2; }
.home-feature span { color:#eee0f1; font-size:.77rem; font-weight:500; line-height:1.35; }
.naila-shell .home-feature-culture { background:linear-gradient(145deg,#344d40,#202f29); }
.naila-shell .home-feature-selection { background:linear-gradient(145deg,#59406d,#2e2043); }
.home-section { margin-top:20px; }
.home-section-heading { display:flex; align-items:center; justify-content:space-between; gap:6px; margin-bottom:4px; }
.home-section-heading h2 { margin:0; }
.naila-shell .home-section-heading button { background:transparent; color:var(--naila-accent); font-size:.8rem; flex:none; padding-inline:5px; }
.home-genres { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
.naila-shell .home-genres button { min-width:0; min-height:65px; padding:9px 10px; display:flex; align-items:center; gap:8px; text-align:left; border:1px solid #ffffff20; font-size:.86rem; overflow-wrap:anywhere; }
.home-note { color:#f6d9ba; font-size:1.2rem; flex:none; }
.naila-shell .home-genre-0 { background:#563447; }
.naila-shell .home-genre-1 { background:#59412e; }
.naila-shell .home-genre-2 { background:#344c49; }
.naila-shell .home-genre-3 { background:#3d4160; }
.naila-shell .home-genre-4 { background:#4d3e61; }
.naila-shell .home-genre-5 { background:#53404b; }
.home-shortcuts { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; }
.naila-shell .home-shortcuts button { display:grid; justify-items:center; gap:3px; min-width:0; min-height:58px; padding:6px 2px; font-size:.75rem; border:1px solid var(--naila-line); }
.home-shortcuts span { color:var(--naila-accent); font-size:1.2rem; }
@media(min-width:640px) { .home-genres { grid-template-columns:repeat(3,minmax(0,1fr)); } }

.category-browser { scroll-margin-block-start: 16px; }
.category-intro { color:var(--naila-muted); font-size:.85rem; margin:0 0 12px; }
.category-browser details { margin-top:8px; }
.category-browser summary { display:flex; align-items:center; gap:9px; min-height:44px; padding:8px 12px; box-sizing:border-box; list-style:none; font-size:.92rem; }
.category-browser summary::-webkit-details-marker { display:none; }
.category-browser summary::before { content:""; width:7px; height:7px; flex:none; border-right:2px solid currentColor; border-bottom:2px solid currentColor; transform:rotate(-45deg); }
.category-browser details[open] > summary::before { transform:rotate(45deg); }
.category-heading { flex:1; min-width:0; }
.category-count { font-size:.75rem; color:var(--naila-muted); font-variant-numeric:tabular-nums; }
.category-browser .genres { gap:6px; padding-inline:8px; }
.naila-shell .category-browser .genres button { display:flex; align-items:center; gap:7px; min-height:44px; min-width:0; padding:7px 8px; text-align:left; font-size:.8rem; line-height:1.25; border:1px solid #ffffff25; overflow-wrap:anywhere; }
.category-note { color:#f6d9ba; flex:none; font-size:.95rem; }
.naila-shell .category-browser .genres .category-tone-0 { background:#563447; }
.naila-shell .category-browser .genres .category-tone-1 { background:#59412e; }
.naila-shell .category-browser .genres .category-tone-2 { background:#344c49; }
.naila-shell .category-browser .genres .category-tone-3 { background:#3d4160; }
.naila-shell .category-browser .genres .category-tone-4 { background:#4d3e61; }
.naila-shell .category-browser .genres .category-tone-5 { background:#53404b; }
.naila-shell .category-browser .genres button[aria-pressed="true"] { border-color:#f6d9ba; box-shadow:inset 0 0 0 1px #f6d9ba; }

.universe-page { padding-block: 0 16px; }
.naila-shell .universe-back { background:transparent; color:var(--naila-accent); padding-inline:0; margin-bottom:5px; }
.universe-groups { display:grid; gap:10px; }
.universe-group { min-width:0; }
.naila-shell .universe-group-toggle { display:flex; align-items:center; gap:12px; width:100%; min-height:72px; padding:12px; text-align:left; border:1px solid #ffffff25; }
.universe-group-symbol { color:#f0d7ae; font-size:1.55rem; flex:none; }
.universe-group-label { flex:1; min-width:0; display:grid; gap:4px; }
.universe-group-label small { color:#e4d7e9; font-size:.8rem; font-weight:500; }
.naila-shell .universe-group-0 { background:#344c49; }
.naila-shell .universe-group-1 { background:#4d3e61; }
.naila-shell .universe-group-2 { background:#59412e; }
.naila-shell .universe-group-3 { background:#3d4160; }
.universe-group .genres { padding:8px 0 2px; }
.naila-shell .explore-universe-link { display:flex; align-items:center; justify-content:space-between; width:100%; border-color:var(--naila-line); text-align:left; }

.naila-shell .home-genre-6 { background:#34445f; }
.naila-shell .home-genre-7 { background:#644155; }
.naila-shell .french-release-card { background:#433351; }
.french-release-card small { display:block; font-size:.72rem; color:#e4d7ed; font-weight:500; margin-top:4px; }
.release-date { font-size:.76rem; color:var(--naila-muted); }

.naila-shell .results-back { display:inline-flex; align-items:center; min-height:44px; margin:0 0 10px; padding:6px 12px; color:var(--naila-accent); border-color:var(--naila-line); background:var(--naila-surface); font-size:.86rem; }

.naila-shell .header-player { margin-left:auto; flex:none; padding:6px 9px; font-size:.75rem; color:var(--naila-accent); border-color:var(--naila-line); }
.brand h1 { min-width:0; overflow-wrap:anywhere; }
.nav-search { position:relative; display:block; width:16px; height:16px; border:2px solid currentColor; border-radius:50%; margin:3px 4px 4px 0; box-sizing:border-box; }
.nav-search::after { content:""; position:absolute; width:8px; height:2px; background:currentColor; right:-6px; bottom:-3px; transform:rotate(45deg); }

/* Consistent optical sizes, independent of the selected destination. */
.music-dock .music-nav { padding:6px max(8px, env(safe-area-inset-right)) calc(6px + env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left)); background:#161020; }
.naila-shell .music-nav-inner.premium-nav { grid-template-columns:repeat(5,minmax(0,1fr)); gap:2px; align-items:stretch; }
.naila-shell .premium-nav button {
  box-sizing:border-box; width:100%; min-width:0; height:56px; min-height:56px;
  padding:3px 0; border:1px solid transparent; border-radius:12px;
  display:grid; grid-template-rows:28px 15px; align-content:center; justify-items:center; gap:3px;
  background:transparent; color:var(--naila-muted);
}
.naila-shell .premium-nav button[aria-pressed="true"] { border-color:transparent; background:transparent; color:var(--naila-accent); }
.premium-nav-icon { display:grid; place-items:center; box-sizing:border-box; width:40px; height:28px; border-radius:10px; }
.premium-nav-icon svg { display:block; width:23px; height:23px; flex:none; }
.premium-nav button[aria-pressed="true"] .premium-nav-icon { background:#3c294f; }
.premium-nav-label { display:block; width:100%; text-align:center; font-size:clamp(.61rem,2.55vw,.75rem); line-height:15px; font-weight:650; white-space:nowrap; }
@media (max-width:340px) { .premium-nav-label { font-size:.58rem; } }

.mix-personal { margin-block:18px 24px; padding:14px; border:1px solid var(--naila-line); border-radius:18px; background:linear-gradient(145deg,#2c203a,#191222); }
.mix-personal-header { display:flex; align-items:center; justify-content:space-between; gap:10px; }
.mix-personal-header h2 { margin:0 0 4px; font-size:1.12rem; }
.mix-personal-header p,.mix-preference-panel p { margin:0; color:var(--naila-muted); font-size:.8rem; line-height:1.5; }
.naila-shell .mix-settings { flex:none; border-color:var(--naila-line); color:var(--naila-accent); font-size:.78rem; }
.mix-preference-panel { margin-top:14px; }
.mix-preference-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; margin-block:10px; }
.naila-shell .mix-preference-grid button { display:flex; align-items:center; gap:6px; min-width:0; padding:8px; text-align:left; font-size:.77rem; overflow-wrap:anywhere; border:1px solid var(--naila-line); }
.naila-shell .mix-preference-grid button[aria-pressed="true"] { border-color:var(--naila-accent); background:#49345e; color:var(--naila-text); }
.naila-shell .mix-preference-grid button span { color:var(--naila-accent); flex:none; }
.naila-shell .mix-finish { width:100%; background:var(--naila-accent); color:var(--naila-ink); }
.mix-personal-genres { margin-top:12px; }

/* Mobile density: preserve touch targets, safe areas and 16px search input. */
@media (max-width: 639px) {
  .naila-shell {
    padding-top: max(10px, env(safe-area-inset-top));
    padding-inline: max(12px, env(safe-area-inset-left)) max(12px, env(safe-area-inset-right));
    padding-bottom: calc(80px + env(safe-area-inset-bottom));
  }
  .naila-shell.has-mini-player { padding-bottom: calc(150px + env(safe-area-inset-bottom)); }
  .brand { gap: 8px; padding-block: 0 10px; }
  .brand img { width: 32px; height: 32px; border-radius: 9px; }
  .brand h1 { font-size: clamp(1.15rem, 5vw, 1.375rem); line-height: 1.2; }
  .naila-shell h2 { font-size: 1.125rem; margin-bottom: 8px; }
  .home-section-heading h2 { margin: 0; }
  .player-status { margin-bottom: 10px; padding: 7px 9px; }
  .naila-shell .search-form { padding: 3px; gap: 4px; border-radius: 13px; }
  .naila-shell .search-form button { min-height: 44px; padding-inline: 9px; font-size: .85rem; }
  .naila-shell .search-form input { min-height: 44px; font-size: 16px; }
  .discover { margin-block: 16px; }
  .home-section { margin-top: 12px; }
  .home-page .home-hero { gap: 6px; }
  .naila-shell .home-feature { min-height: 94px; padding: 9px; gap: 3px; }
  .home-feature svg { width: 22px; height: 22px; margin-bottom: 1px; }
  .home-genres { gap: 6px; }
  .naila-shell .home-genres button { min-height: 52px; padding: 6px 8px; }
  .naila-shell .home-shortcuts button { min-height: 50px; }
  .mix-personal { margin-block: 12px 16px; padding: 10px; }
  .music-dock .music-nav { padding-block: 3px calc(3px + env(safe-area-inset-bottom)); }
  .naila-shell .premium-nav button { height: 48px; min-height: 48px; grid-template-rows: 24px 14px; gap: 2px; padding: 2px 0; }
  .premium-nav-icon { height: 24px; width: 36px; }
  .premium-nav-icon svg { width: 22px; height: 22px; }
  .premium-nav-label { line-height: 14px; }
  .mini-player { padding-block: 3px; }
  .naila-shell .mini-track { padding-block: 2px; }
  .mini-track img { width: 40px; height: 40px; }
}

.guest-radio { margin: 16px 0 20px; padding: 14px; border: 1px solid var(--naila-line); border-radius: 16px; }
.guest-radio h2 { margin-top: 0; }
.guest-radio p { color: var(--naila-muted); font-size: .85rem; line-height: 1.5; }
.guest-stations { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.guest-stations a { display: flex; align-items: center; min-width: 0; min-height: 44px; padding: 8px; border: 1px solid var(--naila-line); border-radius: 12px; color: var(--naila-accent); text-decoration: none; overflow-wrap: anywhere; }
.guest-stations a:focus-visible { outline: 2px solid var(--naila-accent); outline-offset: 3px; }
@media (max-width: 360px) { .guest-stations { grid-template-columns: minmax(0, 1fr); } }

.guest-spotify { margin: 12px 0 20px; }
.guest-spotify p { color: var(--naila-muted); font-size: .85rem; line-height: 1.5; }
.guest-selection { margin: 12px 0; }
.guest-selection h3 { font-size: .95rem; margin: 0 0 6px; }
.guest-selection iframe { display:block; max-width:100%; }
.guest-track:has(iframe) { margin-bottom: 8px; }
.guest-expand { min-height: 44px; padding: 8px 12px; color: inherit; background: transparent; border: 1px solid currentColor; border-radius: 10px; font: inherit; cursor: pointer; }
.guest-expand:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
</style>
