<template>
	<span hidden aria-hidden="true"></span>
	<div v-if="playbackError" role="status" class="naila-playback-error">{{ playbackError }} <button type="button" aria-label="Fermer" @click="playbackError = ''">×</button></div>
</template>

<script setup lang="ts">
import { pinia } from "@/stores";
import { useAppInfoStore } from "@/stores/appInfo";
import { emitter } from "@/utils/emitter";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

const preview = ref<HTMLAudioElement | null>(null);
const previewStopped = ref(false);
const playbackError = ref("");

const appInfoStore = useAppInfoStore(pinia);
const previewVolume = computed(() => appInfoStore.previewVolume);



let activeUrl = "";
let observer: MutationObserver | undefined;
let requestId = 0;

const syncControls = () => {
 const playing = Boolean(activeUrl && preview.value && !preview.value.paused && !preview.value.ended);
 previewStopped.value = !playing;
 document.querySelectorAll<HTMLElement>("[data-preview]").forEach(el => {
  const active = playing && el.getAttribute("data-preview") === activeUrl;
  if (active) el.setAttribute("playing", "true");
  else el.removeAttribute("playing");
  const icon = el.matches("i") ? el : el.querySelector(".preview_controls, .preview_playlist_controls");
  if (icon) {
   const label = active ? "pause" : "play_arrow";
   if (icon.textContent?.trim() !== label) icon.textContent = label;
   if (active) icon.classList.remove("opacity-0");
  }
 });
};

const syncMediaState = () => {
 syncControls();
 if ("mediaSession" in navigator) navigator.mediaSession.playbackState = !activeUrl ? "none" : preview.value?.paused ? "paused" : "playing";
};

const resetPlayback = () => {
 activeUrl = "";
 syncMediaState();
 if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
};

const showPlaybackError = (message = "Lecture impossible. Réessayez ou choisissez un autre titre.") => {
 resetPlayback();
 playbackError.value = message;
};

const playPausePreview = async (e: MouseEvent) => {
 e.preventDefault();
 e.stopPropagation();
 const target = e.currentTarget as HTMLElement | null;
 const audio = preview.value;
 if (!target || !audio) return;
 const url = target.getAttribute("data-preview");
 if (!url || url === "undefined" || url === "null") {
  playbackError.value = "Aucun extrait disponible pour ce titre.";
  return;
 }
 playbackError.value = "";
 const id = ++requestId;
 if (activeUrl === url && !audio.paused && !audio.ended) {
  audio.pause();
  return;
 }
 if (activeUrl !== url || audio.ended) {
  audio.pause();
  activeUrl = url;
  audio.src = url;
  if ("mediaSession" in navigator && typeof MediaMetadata !== "undefined") {
   const cover = target.getAttribute("data-cover");
   try {
    navigator.mediaSession.metadata = new MediaMetadata({
     title: target.getAttribute("data-title") || "Naila Music",
     artist: target.getAttribute("data-artist") || "",
     album: target.getAttribute("data-album") || "",
     artwork: cover ? [{ src: cover }] : [],
    });
   } catch { /* Metadata must not prevent playback. */ }
  }
 }
 audio.volume = Math.max(0, Math.min(1, previewVolume.value / 100));
 try { await audio.play(); }
 catch { if (id === requestId) showPlaybackError(); }
 if (id === requestId) syncMediaState();
};

const previewMouseEnter = (e: MouseEvent) => {
	if (!e) return;

	if (e.currentTarget) {
		(e.currentTarget as HTMLElement).classList.remove("opacity-0");
	}
};

const previewMouseLeave = (e: MouseEvent) => {
	if (!e) return;

	const { currentTarget: obj } = e;
	const parentIsPlaying = (obj as HTMLElement)?.parentElement?.hasAttribute(
		"playing"
	);

	if ((parentIsPlaying && previewStopped.value) || !parentIsPlaying) {
		if (obj) {
			(obj as HTMLElement).classList.add("opacity-0");
		}
	}
};

const onAudioError = () => showPlaybackError();

// Lifecycle hooks
onMounted(() => {
 const audio = document.createElement("audio");
 audio.id = "preview-track";
 audio.setAttribute("playsinline", "");
 audio.preload = "none";
 document.body.appendChild(audio);
 preview.value = audio;
 audio.addEventListener("ended", resetPlayback);
 audio.addEventListener("play", syncMediaState);
 audio.addEventListener("pause", syncMediaState);
 audio.addEventListener("error", onAudioError);
 observer = new MutationObserver(syncControls);
 observer.observe(document.body, { childList: true, subtree: true });
	if ("mediaSession" in navigator) {
		try {
			navigator.mediaSession.setActionHandler("play", () => { if (activeUrl) void preview.value?.play().catch(() => showPlaybackError()); });
			navigator.mediaSession.setActionHandler("pause", () => { preview.value?.pause(); });
		} catch { /* Unsupported browser controls */ }
	}

	emitter.on("trackPreview:playPausePreview", playPausePreview);
	emitter.on("trackPreview:previewMouseEnter", previewMouseEnter);
	emitter.on("trackPreview:previewMouseLeave", previewMouseLeave);
});

onBeforeUnmount(() => {
 observer?.disconnect();
 const audio = preview.value;
 if (audio) {
  audio.removeEventListener("ended", resetPlayback);
  audio.removeEventListener("play", syncMediaState);
  audio.removeEventListener("pause", syncMediaState);
  audio.removeEventListener("error", onAudioError);
  audio.pause();
  audio.remove();
  preview.value = null;
 }
	if ("mediaSession" in navigator) {
		try { navigator.mediaSession.setActionHandler("play", null); navigator.mediaSession.setActionHandler("pause", null); } catch { /* Unsupported browser controls */ }
	}
	emitter.off("trackPreview:playPausePreview", playPausePreview);
	emitter.off("trackPreview:previewMouseEnter", previewMouseEnter);
	emitter.off("trackPreview:previewMouseLeave", previewMouseLeave);
});
</script>

<style scoped>
.naila-playback-error { position: fixed; bottom: calc(90px + env(safe-area-inset-bottom, 0px)); left: 12px; right: 12px; z-index: 45; background: #302544; color: #fff; padding: 12px; border-radius: 12px; font-size: 13px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.naila-playback-error button { color: inherit; background: transparent; border: 0; font-size: 24px; }
</style>
