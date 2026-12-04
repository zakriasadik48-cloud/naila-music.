<script setup lang="ts">
import { nextTick, ref, onMounted, onUnmounted } from "vue";
const clientId = "a81111100b2b427ebeb1f23b27a1d879";
const redirect = "https://naila-music.onrender.com/spotify/callback";
const status = ref("Connecte ton compte Spotify Premium.");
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
const view = ref<"explorer" | "lecteur">("explorer");
const paused = ref(true);
const cover = ref("");
let token = "", expires = 0, player: any, device = "", disposed = false;
let refreshing: Promise<string> | null = null;
const sdkWindow = window as any;
function showUnfinishedSignIn() {
 if (location.pathname === "/" && !connected.value && sessionStorage.getItem("naila_spotify_state")) {
  connecting.value = false;
  status.value = "Spotify n’a pas terminé la connexion. Réessaie dans le même onglet Safari.";
 }
}
async function authorize() {
 connecting.value = true;
 status.value = "Ouverture de Spotify…";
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
function initializePlayer() {
 if(disposed || player) return;
 player=new sdkWindow.Spotify.Player({name:"Naila Music",getOAuthToken:(cb:(t:string)=>void)=>{access().then(cb).catch(()=>{status.value="Session expirée.";});},volume:0.8});
 player.addListener("ready",({device_id}:any)=>{device=device_id;ready.value=true;status.value="Lecteur prêt.";});
 player.addListener("not_ready",()=>{ready.value=false;device="";});
 player.addListener("player_state_changed", (state:any) => {
  current.value = state?.track_window?.current_track ?? null;
  cover.value = current.value?.album?.images?.[0]?.url ?? "";
  paused.value = state?.paused ?? true;
 });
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
async function play(track:any) {
 try { if(!ready.value)throw Error("Lecteur non disponible."); await player.activateElement(); await api("me/player/play?device_id="+encodeURIComponent(device),{method:"PUT",body:JSON.stringify({uris:[track.uri]})}); view.value = "lecteur"; } catch(e:any){status.value=e.message;}
}
async function toggle(){try{await player.activateElement();await player.togglePlay();}catch(e:any){status.value=e.message;}}
async function openPlayer() {
 await api("me");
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
 status.value = isCallback ? "Vérification de la connexion Spotify…" : "Restauration de la session Spotify…";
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
   status.value = "Connecte ton compte Spotify Premium.";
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
async function forgetSpotify() {
 try {
  if (refreshing) await refreshing.catch(() => "");
  const response = await fetch("/api/spotify/session", { method: "DELETE", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw Error();
  location.reload();
 } catch {
  status.value = "Impossible d’oublier la connexion Spotify. Réessaie.";
 }
}
onUnmounted(() => {
 window.removeEventListener("pageshow", showUnfinishedSignIn);
 disposed = true;
 player?.disconnect();
 token = "";
});
</script>
<template>
<main class="naila-shell">
<header class="brand">
  <img src="/naila-icon.svg" width="48" height="48" alt="">
  <h1>Naila Music</h1>
</header>
<p v-if="!connected || !ready || status !== 'Lecteur prêt.'" class="player-status" role="status">{{ status }}</p>
<button v-if="!connected" :disabled="connecting" @click="authorize">Connecter Spotify</button>
<template v-else>
<div v-show="view === 'explorer'">
<form @submit.prevent="submitSearch"><input v-model="query" placeholder="Rechercher un morceau ou un artiste" aria-label="Recherche"/><button>Rechercher</button></form>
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
  <div class="result-heading">
    <h2 id="result-title">{{ searchLabel }}</h2>
    <a v-if="tracks.length" class="source" href="https://open.spotify.com/" aria-label="Source du catalogue : Spotify">
      <img src="https://open.spotifycdn.com/cdn/images/favicon32.b64ecc03.png" width="24" height="24" alt="">
    </a>
  </div>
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
    <div>
      <a :href="track.external_urls.spotify">{{ track.name }}</a>
      <p v-if="track.artists">{{ track.artists.map((artist: { name: string }) => artist.name).join(", ") }}</p>
    </div>
    <button v-if="activeType === 'track'" :disabled="!ready" @click="play(track)">Lire</button>
  </div>
  <button v-if="nextOffset !== null" :disabled="searching"
    @click="search(activeQuery, searchLabel, nextOffset, activeType, activeArtist)">
    {{ activeType === "playlist" ? "Plus de playlists" : "Plus de morceaux" }}
  </button>
</section>
</div>
<section v-show="view === 'lecteur'" class="now-playing">
  <h2>Lecteur</h2>
  <template v-if="current">
    <div class="record-sleeve">
      <img v-if="cover" class="album-artwork" :src="cover" alt="">
      <img v-else class="cover-fallback" src="/naila-icon.svg" width="96" height="96" alt="">
    </div>
    <div class="record-info">
      <div>
        <h3>{{ current.name }}</h3>
        <p>{{ current.artists.map((artist: { name: string }) => artist.name).join(", ") }}</p>
      </div>
      <a class="source" :href="'https://open.spotify.com/track/' + current.id" aria-label="Source du morceau : Spotify">
        <img src="https://open.spotifycdn.com/cdn/images/favicon32.b64ecc03.png" width="24" height="24" alt="">
      </a>
    </div>
    <button class="play-control" :disabled="!ready" @click="toggle">
      <span aria-hidden="true">{{ paused ? "▶" : "Ⅱ" }}</span>
      {{ paused ? "Reprendre" : "Mettre en pause" }}
    </button>
  </template>
  <p v-else>Choisis un morceau dans Explorer.</p>
</section>
<nav class="music-nav" aria-label="Navigation principale">
  <button :aria-pressed="view === 'explorer'" @click="view = 'explorer'">Explorer</button>
  <button :aria-pressed="view === 'lecteur'" @click="view = 'lecteur'">Lecteur</button>
</nav>
</template>
<footer v-if="connected" class="account">
  <details>
    <summary>Compte</summary>
    <button type="button" @click="forgetSpotify">Se déconnecter</button>
  </details>
</footer>
</main>
</template>
<style scoped>
.naila-shell{max-width:760px;margin:auto;padding:24px 16px 80px;color:#f5efff;background:#201331;min-height:100vh}.naila-shell h1{font-size:2rem;font-weight:bold}.naila-shell button{background:#7951bb;color:white;padding:12px;border-radius:12px;margin:6px;min-height:44px}.naila-shell input{width:100%;padding:12px;font-size:16px;background:#392650;color:white;border-radius:10px}.track{display:flex;align-items:center;gap:12px;padding:12px 0}.track img{width:56px;height:56px;object-fit:cover}.track div{flex:1;min-width:0;overflow-wrap:anywhere}
.brand{padding:28px 0}.eyebrow{font-size:.72rem;letter-spacing:.15em;color:#c5a9ff}.brand h1{font-size:clamp(2rem,8vw,3rem);line-height:1.2}.brand p{color:#d5c7e9}.discover{margin:24px 0}.discover h2{font-size:1.2rem;font-weight:600}.genres{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px}.genres button{margin:0;text-align:left;background:linear-gradient(135deg,#54347e,#302044);border:1px solid #73549a;min-height:64px}.naila-shell button:focus-visible,.naila-shell input:focus-visible{outline:2px solid #e1ccff;outline-offset:3px}.naila-shell button:disabled{opacity:.5}.track a{color:inherit;text-decoration:underline}
.now-playing { margin: 24px auto; max-width: 440px; text-align: center; }
.music-nav { display: flex; justify-content: center; background: #100b19; border-top: 1px solid #5b4276; }
.music-nav button[aria-pressed="false"] { background: transparent; }
@media (max-width: 767px) {
  .music-nav { position: fixed; inset: auto 0 0; z-index: 1; padding-bottom: env(safe-area-inset-bottom); }
  .naila-shell { padding-bottom: calc(80px + env(safe-area-inset-bottom)); }
}
.discover details { margin-top: 12px; padding: 12px; border: 1px solid #5b4276; border-radius: 12px; }
.discover summary { cursor: pointer; min-height: 36px; align-content: center; font-weight: 600; }
.genres button[aria-pressed="true"] { border-color: #e1ccff; background: #7951bb; }
.search-results h2 { font-size: 1.3rem; font-weight: 700; }
.artist-options { display: flex; flex-wrap: wrap; gap: 4px; padding: 8px 0; }
.artist-options button[aria-pressed="false"] { background: #392650; }

.naila-shell {
  background: radial-gradient(ellipse at 70% 0%, #2f1e46, transparent 38rem), #120e1b;
}
.brand { display: flex; align-items: center; gap: 14px; padding: 18px 0 24px; }
.brand img { flex: none; }
.brand h1 { font-size: clamp(1.7rem, 6vw, 2.4rem); letter-spacing: -.045em; }
.player-status { color: #d7c6ec; margin-bottom: 16px; }
.now-playing { max-width: 470px; text-align: left; }
.now-playing h2 { margin-bottom: 16px; font-size: 1.15rem; color: #ddcfee; }
.record-sleeve {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  background: #191414;
  border: 1px solid #594679;
  box-shadow: 0 20px 50px #09070e80;
}
.album-artwork { display: block; width: 100%; height: 100%; object-fit: contain; }
.record-info, .result-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.record-info { margin: 22px 0; }
.record-info h3 { font-size: clamp(1.35rem, 5vw, 2rem); line-height: 1.2; font-weight: 700; }
.record-info p { margin-top: 6px; color: #d7c6ec; }
.source {
  display: grid;
  flex: none;
  place-items: center;
  width: 48px;
  height: 48px;
  background: #000;
  border-radius: 12px;
}
.source img { display: block; }
.naila-shell .play-control {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: 100%;
  margin: 0;
  min-height: 54px;
  color: #201331;
  background: #dac2ff;
  font-weight: 700;
}
.account { margin-top: 32px; color: #d7c6ec; }
.account summary { cursor: pointer; min-height: 44px; align-content: center; }
</style>
