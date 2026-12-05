<script setup lang="ts">
import { computed, nextTick, ref, onMounted, onUnmounted } from "vue";
import { useFavoriteTracks, type FavoriteTrack } from "@/composables/useFavoriteTracks";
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
  { label: "Chanson française" },
  { label: "Rap français" },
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
const selectedCategory = ref<Category | null>(null);
const searchLabel = ref("");
const resultsSection = ref<HTMLElement | null>(null);
const searchError = ref("");
const searching = ref(false);
const nextOffset = ref<number | null>(null);
let searchVersion = 0;
let activeQuery = "";
let activeType: "track" | "playlist" = "track";
let activeArtist: string | null = null;
const selectedArtist = ref<string | null>(null);
const artistKey = (name: string) => name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
function browseArtist(artist: string) {
 selectedArtist.value = artist;
 void search('artist:"' + artist + '"', selectedCategory.value?.label ?? artist, 0, "track", artist);
}
function browseGenre(category: Category) {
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
 selectedCategory.value = null;
 selectedArtist.value = null;
 void search(query.value);
}
type View = "explorer" | "favoris" | "lecteur";
const view = ref<View>("explorer");
const viewScroll = { explorer: 0, favoris: 0 };
const { favorites, favoriteStatus, loadFavorites, isFavorite, toggleFavorite } = useFavoriteTracks();
function selectView(nextView: View) {
 if (view.value === nextView) return;
 if (view.value !== "lecteur") viewScroll[view.value] = window.scrollY;
 view.value = nextView;
 void nextTick(() => window.scrollTo({ top: nextView === "lecteur" ? 0 : viewScroll[nextView] }));
}
const paused = ref(true);
const cover = ref("");
const playbackPending = ref(false);
type QueuedTrack = { uri: string; name?: string; is_playable?: boolean };
const resultQueue = ref<QueuedTrack[]>([]);
const nativeSkips = ref({ previous: false, next: false });
const nativeNextName = ref("");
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
const nextTrackName = computed(() => {
 const index = resultIndex.value;
 return (index >= 0 ? resultQueue.value[index + 1]?.name : null) || nativeNextName.value;
});
const canGoPrevious = computed(() => resultIndex.value >= 0
 ? resultIndex.value > 0
 : nativeSkips.value.previous);
const canGoNext = computed(() => nativeSkips.value.next
 || (resultIndex.value >= 0 && resultIndex.value + 1 < resultQueue.value.length));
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
function showUnfinishedSignIn() {
 if (location.pathname === "/" && !connected.value && sessionStorage.getItem("naila_spotify_state")) {
  connecting.value = false;
  status.value = "Spotify n’a pas terminé la connexion. Réessaie dans le même onglet Safari.";
 }
}
async function authorize() {
 connecting.value = true;
 status.value = "Ouverture de la connexion…";
 try {
 const verifier = Array.from(crypto.getRandomValues(new Uint8Array(48)), x => x.toString(16).padStart(2,"0")).join("");
 const state = crypto.randomUUID();
 const digest = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier));
 const challenge = btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
 sessionStorage.setItem("naila_spotify_verifier",verifier);
 sessionStorage.setItem("naila_spotify_state",state);
 location.assign("https://accounts.spotify.com/authorize?"+new URLSearchParams({client_id:clientId,redirect_uri:redirect,response_type:"code",state,code_challenge_method:"S256",code_challenge:challenge,scope:"streaming user-read-private user-read-email user-read-playback-state user-modify-playback-state"}));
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
 current.value = trackWindow?.current_track ?? null;
 cover.value = current.value?.album?.images?.[0]?.url ?? "";
 paused.value = state?.paused ?? true;
 duration.value = current.value && Number.isFinite(state?.duration) ? Math.max(0, state.duration) : 0;
 seekingRestricted.value = Boolean(state?.disallows?.seeking);
 anchorPosition(current.value && Number.isFinite(state?.position) ? state.position : 0);
 nativeNextName.value = trackWindow?.next_tracks?.[0]?.name ?? "";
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
  if (player === playerInstance && playerStateRevision === revision && !playbackPending.value) {
   applyPlayerState(state);
  }
 }).catch(() => {});
}

function initializePlayer() {
 if(disposed || player) return;
 player=new sdkWindow.Spotify.Player({name:"Naila Music",getOAuthToken:(cb:(t:string)=>void)=>{access().then(cb).catch(()=>{status.value="Session expirée.";});},volume:0.8});
 player.addListener("ready",({device_id}:any)=>{device=device_id;ready.value=true;status.value="Lecteur prêt.";});
 player.addListener("not_ready",()=>{ready.value=false;device="";cancelPositionPreview();});
 player.addListener("player_state_changed", applyPlayerState);
 progressTimer ??= window.setInterval(tickPosition, 250);
 document.addEventListener("visibilitychange", syncVisiblePlayer);
 player.addListener("autoplay_failed", () => {
  status.value = "Appuie sur Reprendre dans le lecteur pour lancer la lecture.";
 });
 for(const event of ["initialization_error","authentication_error","account_error","playback_error"]) player.addListener(event,({message}:any)=>{status.value=message;});
 player.connect().then((ok:boolean)=>{if(!ok)status.value="Connexion au lecteur impossible.";});
}
async function search(term: string, label = term, offset = 0, type: "track" | "playlist" = "track", artist: string | null = null) {
 const cleaned = term.trim();
 if (!cleaned) return;
 const version = ++searchVersion;
 if (offset === 0) {
  activeQuery = cleaned;
  activeType = type;
  activeArtist = artist;
  searchLabel.value = label.trim();
  tracks.value = [];
  nextOffset.value = null;
 }
 searching.value = true;
 searchError.value = "";
 if (offset === 0) {
  void nextTick(() => resultsSection.value?.scrollIntoView({ block: "start" }));
 }
 try {
  const params = new URLSearchParams({ q: cleaned, type, limit: "10", offset: String(offset) });
  const result = (await api("search?" + params))[type === "track" ? "tracks" : "playlists"];
  if (version !== searchVersion) return;
  const seen = new Set(tracks.value.map(track => track.id));
  const page = result.items.filter((item: any) =>
   item?.id && item.uri && item.external_urls?.spotify && !seen.has(item.id)
   && (!artist || item.artists?.some((entry: { name: string }) => artistKey(entry.name) === artistKey(artist)))
  );
  tracks.value = [...tracks.value, ...page];
  nextOffset.value = result.next ? offset + result.limit : null;
 } catch (error) {
  if (version === searchVersion) {
   searchError.value = error instanceof Error ? error.message : "Recherche indisponible.";
  }
 } finally {
  if (version === searchVersion) searching.value = false;
 }
}
const playbackBatchSize = 50;

async function startPlayback(selection: { uris: string[] } | { context_uri: string }) {
 if (!device) throw Error("Le lecteur est indisponible.");
 await api("me/player/play?device_id=" + encodeURIComponent(device), {
  method: "PUT",
  body: JSON.stringify(selection),
 });
}

async function runPlaybackAction(action: () => Promise<unknown>, errorMessage: string, activate = true) {
 if (!ready.value || !player || playbackPending.value) return;
 playbackPending.value = true;
 status.value = "Lecteur prêt.";
 try {
  if (activate) await player.activateElement();
  await action();
 } catch {
  status.value = errorMessage;
 } finally {
  playbackPending.value = false;
 }
}

async function play(item: QueuedTrack, playlist = false, source: readonly QueuedTrack[] = tracks.value) {
 const queue = playlist ? [] : Array.from(new Map<string, QueuedTrack>(
  source
   .filter((track: QueuedTrack) => track?.uri?.startsWith("spotify:track:") && track.is_playable !== false)
   .map((track: QueuedTrack) => [track.uri, { uri: track.uri, name: track.name }]),
 ).values());
 const index = queue.findIndex(track => track.uri === item.uri);
 await runPlaybackAction(async () => {
  const selection = playlist
   ? { context_uri: item.uri }
   : { uris: index < 0 ? [item.uri] : queue.slice(index, index + playbackBatchSize).map(track => track.uri) };
  await startPlayback(selection);
  resultQueue.value = index < 0 && !playlist ? [{ uri: item.uri, name: item.name }] : queue;
  selectView("lecteur");
 }, "Impossible de lancer la lecture. Réessaie.");
}

function playFavorite(item: FavoriteTrack) {
 return play(item, false, favorites.value);
}

async function changeTrack(direction: "previous" | "next") {
 const previous = direction === "previous";
 if (!(previous ? canGoPrevious.value : canGoNext.value)) return;
 const index = resultIndex.value;
 const queue = resultQueue.value;
 await runPlaybackAction(async () => {
  if (index >= 0) {
   const target = index + (previous ? -1 : 1);
   if (queue[target]) {
    await startPlayback({ uris: queue.slice(target, target + playbackBatchSize).map(track => track.uri) });
    return;
   }
  }
  await (previous ? player.previousTrack() : player.nextTrack());
 }, previous ? "Impossible de lancer le morceau précédent." : "Impossible de passer au morceau suivant.");
}

async function toggle() {
 await runPlaybackAction(() => player.togglePlay(), "Impossible de modifier la lecture.");
}
async function openPlayer() {
 const profile = await api("me");
 loadFavorites(profile?.id);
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
   history.replaceState(null, "", "/");
   const code = params.get("code");
   if (params.get("error") === "access_denied") throw Error("L’autorisation a été refusée sur Spotify.");
   if (params.has("error")) throw Error("Spotify a interrompu l’autorisation. Réessaie depuis Naila Music.");
   if (!state || !verifier || state !== params.get("state")) throw Error("Le retour Spotify n’a pas retrouvé la session d’origine. Ouvre Naila Music dans Safari et connecte-toi dans le même onglet.");
   if (!code) throw Error("Spotify n’a pas renvoyé de code de connexion.");
   await restoreSession({ code, verifier });
  } else if (!await restoreSession()) {
   status.value = "Connecte ton compte musical.";
   showUnfinishedSignIn();
   window.addEventListener("pageshow", showUnfinishedSignIn);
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
 document.removeEventListener("visibilitychange", syncVisiblePlayer);
 if (progressTimer !== undefined) window.clearInterval(progressTimer);
 disposed = true;
 player?.disconnect();
 token = "";
});
</script>
<template>
<main class="naila-shell">
<div class="naila-content">
<header class="brand">
  <img src="/naila-icon.svg" width="48" height="48" alt="">
  <h1>Naila Music</h1>
</header>
<p v-if="!connected || !ready || status !== 'Lecteur prêt.'" class="player-status" role="status">{{ status }}</p>
<p v-if="favoriteStatus" class="player-status" role="status">{{ favoriteStatus }}</p>
<button class="connect-button" v-if="!connected" :disabled="connecting" @click="authorize">Connecter mon compte musical</button>
<template v-else>
<div v-show="view === 'explorer'" class="explore-page">
<form class="search-form" role="search" @submit.prevent="submitSearch">
  <label class="search-field">
    <span class="search-icon" aria-hidden="true"></span>
    <input v-model="query" type="search" enterkeyhint="search" placeholder="Titre ou artiste" aria-label="Rechercher un titre ou un artiste">
  </label>
  <button type="submit">Rechercher</button>
</form>
<section class="discover" aria-labelledby="category-title">
  <h2 id="category-title">Catégories musicales</h2>
  <details v-for="(group, index) in categoryGroups" :key="group.label" :open="index === 0">
    <summary>{{ group.label }}</summary>
    <div class="genres">
      <button v-for="category in group.items" :key="category.label"
        :aria-pressed="selectedCategory?.label === category.label"
        @click="browseGenre(category)">{{ category.label }}</button>
    </div>
  </details>
</section>
<section v-if="searchLabel" ref="resultsSection" class="search-results" aria-labelledby="result-title" :aria-busy="searching">
  <h2 id="result-title">{{ searchLabel }}</h2>
  <div v-if="selectedCategory?.artists" class="artist-options" aria-label="Artistes de la sélection">
    <button v-for="artist in selectedCategory.artists" :key="artist" type="button"
      :aria-pressed="selectedArtist === artist" @click="browseArtist(artist)">{{ artist }}</button>
  </div>
  <p v-if="activeType === 'playlist'">Playlists</p>
  <p v-if="searchError" role="alert">{{ searchError }}</p>
  <p v-else-if="searching" role="status">Recherche en cours…</p>
  <p v-else-if="!tracks.length">{{ activeType === "playlist" ? "Aucune playlist trouvée." : "Aucun morceau trouvé." }}</p>
  <div v-for="track in tracks" :key="track.id" class="track">
    <img v-if="(track.album?.images ?? track.images)?.[0]" :src="(track.album?.images ?? track.images)[0].url" alt="" loading="lazy">
    <span v-else class="track-art-placeholder" aria-hidden="true"></span>
    <div>
      <p class="track-title">{{ track.name }}</p>
      <p v-if="track.artists">{{ track.artists.map((artist: { name: string }) => artist.name).join(", ") }}</p>
    </div>
    <div class="track-actions">
      <button class="track-play" type="button" :aria-label="'Lire ' + track.name"
        :disabled="!ready || playbackPending" @click="play(track, activeType === 'playlist')">
        <span aria-hidden="true"></span>
      </button>
      <template v-if="activeType !== 'playlist'">
        <button class="favorite-button" type="button" :aria-pressed="isFavorite(track)"
          :aria-label="'Favori : ' + track.name"
          @click="toggleFavorite(track)">
          <span aria-hidden="true">{{ isFavorite(track) ? "♥" : "♡" }}</span>
        </button>
      </template>
    </div>
  </div>
  <button class="more-results" v-if="nextOffset !== null" :disabled="searching"
    @click="search(activeQuery, searchLabel, nextOffset, activeType, activeArtist)">
    {{ activeType === "playlist" ? "Plus de playlists" : "Plus de morceaux" }}
  </button>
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
        <p>{{ current.artists.map((artist: { name: string }) => artist.name).join(", ") }}</p>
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
    </div>

    <div v-if="nextTrackName" class="player-next">
      <span>À suivre</span>
      <p>{{ nextTrackName }}</p>
    </div>
  </template>
  <div v-else class="player-empty">
    <img src="/naila-icon.svg" width="52" height="52" alt="">
    <p>Choisis un morceau dans Explorer.</p>
    <button type="button" @click="selectView('explorer')">Explorer</button>
  </div>
</section>
<section v-show="view === 'favoris'" class="favorites-page" aria-labelledby="favorites-title">
  <header class="favorites-heading">
    <div>
      <h2 id="favorites-title">Favoris</h2>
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
    <button type="button" @click="selectView('explorer')">Explorer les morceaux</button>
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
      </div>
    </li>
  </ul>
</section>
<nav class="music-nav" aria-label="Navigation principale">
  <div class="music-nav-inner">
    <button type="button" :aria-pressed="view === 'explorer'" @click="selectView('explorer')">
      <span class="naila-nav-icon naila-nav-explore" aria-hidden="true"></span>
      <span>Explorer</span>
    </button>
    <button type="button" :aria-pressed="view === 'favoris'" @click="selectView('favoris')">
      <span class="naila-nav-icon naila-nav-heart" aria-hidden="true">♡</span>
      <span>Favoris</span>
    </button>
    <button type="button" :aria-pressed="view === 'lecteur'" @click="selectView('lecteur')">
      <span class="naila-nav-icon naila-nav-player" aria-hidden="true"></span>
      <span>Lecteur</span>
    </button>
  </div>
</nav>
</template>
</div>
</main>
</template>
<style scoped>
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
.player-next, .player-empty {
  padding: 12px;
  border: 1px solid var(--naila-line);
  border-radius: 14px;
  background: var(--naila-surface);
}
.player-next {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: baseline;
  gap: 10px;
  margin-top: 12px;
  font-size: .88rem;
}
.player-next span { color: var(--naila-muted); }
.player-next p {
  overflow: hidden;
  margin: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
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
</style>
