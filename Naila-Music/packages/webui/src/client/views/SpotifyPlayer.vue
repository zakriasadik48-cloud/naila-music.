<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
const clientId = "a81111100b2b427ebeb1f23b27a1d879";
const redirect = "https://naila-music.onrender.com/spotify/callback";
const status = ref("Connecte ton compte Spotify Premium.");
const connecting = ref(false);
const connected = ref(false), ready = ref(false), query = ref(""), tracks = ref<any[]>([]), current = ref<any>(null);
const genres = ["Raï","Chaâbi marocain","Chaâbi algérien","Kabyle","Amazigh","Gnawa","Musique orientale","Andalouse","Staïfi","Rap maghrébin"];
function browseGenre(genre:string){query.value=genre;void search();}
const view = ref<"explorer" | "lecteur">("explorer");
const paused = ref(true);
const cover = ref("");
let token = "", refresh = "", expires = 0, player: any, device = "", disposed = false;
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
async function exchange(params: Record<string,string>) {
 const response = await fetch("https://accounts.spotify.com/api/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({...params,client_id:clientId}),signal:AbortSignal.timeout(15000)});
 const data = await response.json();
 if (!response.ok || !data.access_token) {
  if (data.error === "invalid_grant") throw Error("Spotify a refusé le code de connexion. Relance la connexion depuis Naila Music.");
  if (data.error === "invalid_client") throw Error("Spotify a refusé la configuration de l’application.");
  throw Error("Spotify n’a pas accepté la connexion. Réessaie dans un instant.");
 }
 token=data.access_token; refresh=data.refresh_token || refresh; expires=Date.now()+Number(data.expires_in)*1000;
 return token;
}
async function access() {
 if(token && Date.now()<expires-60000) return token;
 if(!refresh) throw Error("Reconnecte Spotify.");
 if(!refreshing) refreshing=exchange({grant_type:"refresh_token",refresh_token:refresh}).finally(()=>{refreshing=null;});
 return refreshing;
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
 player.addListener("ready",({device_id}:any)=>{device=device_id;ready.value=true;status.value="Lecteur Spotify prêt.";});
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
async function search() {
 if(!query.value.trim()) return;
 try { const data=await api("search?"+new URLSearchParams({q:query.value.trim(),type:"track",limit:"10"}));tracks.value=data.tracks.items; } catch(e:any){status.value=e.message;}
}
async function play(track:any) {
 try { if(!ready.value)throw Error("Lecteur non disponible."); await player.activateElement(); await api("me/player/play?device_id="+encodeURIComponent(device),{method:"PUT",body:JSON.stringify({uris:[track.uri]})}); view.value = "lecteur"; } catch(e:any){status.value=e.message;}
}
async function toggle(){try{await player.activateElement();await player.togglePlay();}catch(e:any){status.value=e.message;}}
onMounted(async()=>{
 const params=new URLSearchParams(location.search);
 if(location.pathname!=="/spotify/callback") {
  showUnfinishedSignIn();
  window.addEventListener("pageshow", showUnfinishedSignIn);
  return;
 }
 connecting.value = true;
 status.value = "Vérification de la connexion Spotify…";
 const verifier=sessionStorage.getItem("naila_spotify_verifier"), state=sessionStorage.getItem("naila_spotify_state");
 sessionStorage.removeItem("naila_spotify_verifier");sessionStorage.removeItem("naila_spotify_state");
 history.replaceState(null,"","/");
 try {
 const code=params.get("code");
 if (params.get("error") === "access_denied") throw Error("L’autorisation a été refusée sur Spotify.");
 if (params.has("error")) throw Error("Spotify a interrompu l’autorisation. Réessaie depuis Naila Music.");
 if (!state || !verifier || state !== params.get("state")) throw Error("Le retour Spotify n’a pas retrouvé la session d’origine. Ouvre Naila Music dans Safari et connecte-toi dans le même onglet.");
 if (!code) throw Error("Spotify n’a pas renvoyé de code de connexion.");
 await exchange({grant_type:"authorization_code",code,redirect_uri:redirect,code_verifier:verifier});
 await api("me");connected.value=true;status.value="Compte connecté. Initialisation du lecteur…";
 if(sdkWindow.Spotify)initializePlayer();else{
 sdkWindow.onSpotifyWebPlaybackSDKReady=initializePlayer;
 const script=document.createElement("script");script.src="https://sdk.scdn.co/spotify-player.js";script.onerror=()=>{status.value="SDK Spotify indisponible.";};document.head.appendChild(script);
 }
 } catch (error) {
  status.value = error instanceof Error && !["TimeoutError", "TypeError"].includes(error.name)
   ? error.message
   : "Le service Spotify n’a pas répondu. Vérifie ta connexion Internet et réessaie.";
 } finally {
  connecting.value = false;
 }
});
onUnmounted(()=>{window.removeEventListener("pageshow", showUnfinishedSignIn);disposed=true;player?.disconnect();token="";refresh="";});
</script>
<template>
<main class="spotify-shell">
<header class="brand"><span class="eyebrow">TON UNIVERS MUSICAL</span><h1>Naila Music</h1><p>Tes musiques, tes émotions, ton univers</p></header><p role="status">{{status}}</p>
<button v-if="!connected" :disabled="connecting" @click="authorize">Connecter Spotify</button>
<template v-else>
<div v-show="view === 'explorer'">
<form @submit.prevent="search"><input v-model="query" placeholder="Rechercher un morceau ou un artiste" aria-label="Recherche"/><button>Rechercher</button></form>
<section class="discover"><h2>Explorer tes univers</h2><div class="genres"><button v-for="genre in genres" :key="genre" @click="browseGenre(genre)">{{genre}}</button></div></section>
<div v-for="track in tracks" :key="track.id" class="track"><img v-if="track.album.images.length" :src="track.album.images[0].url" alt=""/><div><a :href="track.external_urls.spotify">{{track.name}}</a><p>{{track.artists.map((a:any)=>a.name).join(", ")}}</p></div><button :disabled="!ready" @click="play(track)">Lire</button></div>
</div>
<section v-show="view === 'lecteur'" class="now-playing">
  <h2>Lecteur</h2>
  <template v-if="current">
    <img v-if="cover" :src="cover" alt="">
    <a :href="'https://open.spotify.com/track/' + current.id">{{ current.name }}</a>
    <p>{{ current.artists.map((artist: { name: string }) => artist.name).join(", ") }}</p>
    <button :disabled="!ready" @click="toggle">{{ paused ? "Reprendre" : "Mettre en pause" }}</button>
  </template>
  <p v-else>Choisis un morceau dans Explorer.</p>
</section>
<nav class="music-nav" aria-label="Navigation principale">
  <button :aria-pressed="view === 'explorer'" @click="view = 'explorer'">Explorer</button>
  <button :aria-pressed="view === 'lecteur'" @click="view = 'lecteur'">Lecteur</button>
</nav>
</template>
<footer class="provider"><a href="https://www.spotify.com/">Musique fournie par Spotify</a></footer>
</main>
</template>
<style scoped>
.spotify-shell{max-width:760px;margin:auto;padding:24px 16px 80px;color:#f5efff;background:#201331;min-height:100vh}.spotify-shell h1{font-size:2rem;font-weight:bold}.spotify-shell button{background:#7951bb;color:white;padding:12px;border-radius:12px;margin:6px;min-height:44px}.spotify-shell input{width:100%;padding:12px;font-size:16px;background:#392650;color:white;border-radius:10px}.track{display:flex;align-items:center;gap:12px;padding:12px 0}.track img{width:56px;height:56px;object-fit:cover}.track div{flex:1;min-width:0;overflow-wrap:anywhere}
.brand{padding:28px 0}.eyebrow{font-size:.72rem;letter-spacing:.15em;color:#c5a9ff}.brand h1{font-size:clamp(2rem,8vw,3rem);line-height:1.2}.brand p{color:#d5c7e9}.discover{margin:24px 0}.discover h2{font-size:1.2rem;font-weight:600}.genres{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px}.genres button{margin:0;text-align:left;background:linear-gradient(135deg,#54347e,#302044);border:1px solid #73549a;min-height:64px}.spotify-shell button:focus-visible,.spotify-shell input:focus-visible{outline:2px solid #e1ccff;outline-offset:3px}.spotify-shell button:disabled{opacity:.5}.track a{color:inherit;text-decoration:underline}
.provider{margin-top:32px;font-size:.85rem;color:#c5b5dc}.provider a{color:inherit;text-decoration:underline}
.now-playing { margin: 24px auto; max-width: 440px; text-align: center; }
.now-playing img { display: block; width: 100%; aspect-ratio: 1; object-fit: contain; margin: 16px 0; }
.now-playing a { font-size: 1.3rem; font-weight: 700; }
.music-nav { display: flex; justify-content: center; background: #100b19; border-top: 1px solid #5b4276; }
.music-nav button[aria-pressed="false"] { background: transparent; }
@media (max-width: 767px) {
  .music-nav { position: fixed; inset: auto 0 0; z-index: 1; padding-bottom: env(safe-area-inset-bottom); }
  .spotify-shell { padding-bottom: calc(80px + env(safe-area-inset-bottom)); }
}
</style>
