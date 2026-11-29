<template>
	<audio
		id="preview-track"
		ref="preview"
		
		@timeupdate="onTimeUpdate"
		@ended="resetPlayback"
		@play="syncMediaState"
		@pause="syncMediaState"
		@error="showPlaybackError()"
		playsinline
		preload="none"
	/>
	<div v-if="playbackError" role="status" class="naila-playback-error">{{ playbackError }} <button type="button" aria-label="Fermer" @click="playbackError = ''">×</button></div>
</template>

<script setup lang="ts">
import router from "@/router";
import { pinia } from "@/stores";
import { useAppInfoStore } from "@/stores/appInfo";
import { emitter } from "@/utils/emitter";
import { adjustVolume } from "@/utils/adjust-volume";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

const preview = ref<HTMLAudioElement | null>(null);
const previewStopped = ref(false);
const playbackError = ref("");

const appInfoStore = useAppInfoStore(pinia);
const previewVolume = computed(() => appInfoStore.previewVolume);



const syncMediaState = () => {
	if ("mediaSession" in navigator) navigator.mediaSession.playbackState = preview.value?.paused ? "paused" : "playing";
};

const resetPlayback = () => {
	if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "none";
	previewStopped.value = true;
	document.querySelectorAll("[playing]").forEach(el => el.removeAttribute("playing"));
	document.querySelectorAll(".preview_controls, .preview_playlist_controls").forEach(el => { el.textContent = "play_arrow"; });
};

const showPlaybackError = (message = "Lecture impossible. Réessayez ou choisissez un autre titre.") => {
 resetPlayback();
 playbackError.value = message;
};

const onTimeUpdate = async () => {
	if (!preview.value?.duration || isNaN(preview.value.duration)) return;

	let duration = preview.value?.duration;

	if (!isFinite(duration)) {
		duration = 30;
	}

	if (duration - preview.value.currentTime >= 1) return;
	if (previewStopped.value) return;

	await adjustVolume(preview.value, 0, { duration: 800 });

	previewStopped.value = true;

	document
		.querySelectorAll("a[playing] > .preview_controls")
		.forEach((control) => {
			control.classList.add("opacity-0");
		});

	document.querySelectorAll("[playing]").forEach((el) => {
		el.removeAttribute("playing");
	});

	document
		.querySelectorAll(".preview_controls, .preview_playlist_controls")
		.forEach((el) => {
			el.textContent = "play_arrow";
		});
};

const playPausePreview = async (e: MouseEvent) => {
	e.preventDefault();
	e.stopPropagation();

	const { currentTarget: obj } = e;

	if (!obj || !preview.value) return;

	playbackError.value = "";
	const targetElement = obj as HTMLElement;
	const icon =
		targetElement.tagName === "I"
			? targetElement
			: targetElement.querySelector("i");

	if (targetElement.hasAttribute("playing")) {
		if (preview.value?.paused) {
			try { await preview.value.play(); } catch { showPlaybackError(); return; }
			previewStopped.value = false;

			if (icon) icon.innerText = "pause";

			await adjustVolume(preview.value, previewVolume.value / 100, {
				duration: 500,
			});
		} else {
			previewStopped.value = true;

			if (icon) icon.innerText = "play_arrow";

			await adjustVolume(preview.value, 0, { duration: 250 });
			preview.value.pause();
		}
	} else {
		document.querySelectorAll("*").forEach((el) => {
			el.removeAttribute("playing");
		});
		targetElement.setAttribute("playing", "true");

		document
			.querySelectorAll(".preview_controls, .preview_playlist_controls")
			.forEach((el) => {
				el.textContent = "play_arrow";
			});

		document.querySelectorAll(".preview_controls").forEach((el) => {
			el.classList.add("opacity-0");
		});

		if (icon) {
			icon.innerText = "pause";
			icon.classList.remove("opacity-0");
		}

		previewStopped.value = false;

		const url = targetElement.getAttribute("data-preview");
		if (!url || url === "undefined" || url === "null") { preview.value.pause(); showPlaybackError("Aucun extrait disponible pour ce titre."); if (icon) icon.innerText = "play_arrow"; return; }
		preview.value.pause();
		preview.value.src = url;
		preview.value.volume = previewVolume.value / 100;
		try { await preview.value.play(); } catch { showPlaybackError(); if (icon) icon.innerText = "play_arrow"; }

	}
};

const stopStackedTabsPreview = async () => {
	const controls = Array.prototype.slice.call(
		document.querySelectorAll(".preview_playlist_controls[playing]")
	);

	if (controls.length === 0 || !preview.value) return;

	await adjustVolume(preview.value, 0, { duration: 250 });
	preview.value.pause();

	previewStopped.value = true;

	controls.forEach((control) => {
		control.removeAttribute("playing");
		control.innerText = "play_arrow";
	});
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

// Lifecycle hooks
onMounted(() => {
	if ("mediaSession" in navigator) {
		try {
			navigator.mediaSession.setActionHandler("play", () => { void preview.value?.play().catch(resetPlayback); });
			navigator.mediaSession.setActionHandler("pause", () => { preview.value?.pause(); });
		} catch { /* Unsupported browser controls */ }
	}
	router.beforeEach((_, __, next) => {
		stopStackedTabsPreview();
		next();
	});

	emitter.on("trackPreview:playPausePreview", playPausePreview);
	emitter.on("trackPreview:previewMouseEnter", previewMouseEnter);
	emitter.on("trackPreview:previewMouseLeave", previewMouseLeave);
});

onBeforeUnmount(() => {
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
