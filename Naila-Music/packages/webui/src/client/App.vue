<script setup lang="ts">
import TheDownloadBar from "@/components/downloads/TheDownloadBar.vue";
import BaseLoadingPlaceholder from "@/components/globals/BaseLoadingPlaceholder.vue";
import DeezerWarning from "@/components/globals/DeezerWarning.vue";
import TheContextMenu from "@/components/globals/TheContextMenu.vue";
import TheQualityModal from "@/components/globals/TheQualityModal.vue";
import TheTrackPreview from "@/components/globals/TheTrackPreview.vue";
import TheContent from "@/components/TheContent.vue";
import TheSearchBar from "@/components/TheSearchBar.vue";
import TheSidebar from "@/components/TheSidebar.vue";
import { pinia } from "@/stores";
import { useAppInfoStore } from "@/stores/appInfo";
import { socket } from "@/utils/socket";
import { onMounted, ref } from "vue";

const appInfoStore = useAppInfoStore(pinia);

const isSocketConnected = ref(false);
const loadingText = ref("Connecting to local server...");

function toggleMobileSidebar() {
	appInfoStore.toggleMobileSidebar();
}

onMounted(() => {
	isSocketConnected.value = socket.readyState === WebSocket.OPEN;

	socket.addEventListener("open", () => {
		isSocketConnected.value = true;
	});

	socket.addEventListener("error", (event) => {
		console.error(event);
		loadingText.value = "Couldn't connect to local server.";
	});
});
</script>

<template>
	<div id="app">
		<div class="app-container">
			<TheSidebar />

			<div class="content-container">
				<!-- Mobile header with hamburger -->
				<div class="mobile-header">
					<button
						class="hamburger-btn"
						aria-label="Toggle menu"
						@click="toggleMobileSidebar"
					>
						<svg viewBox="0 0 24 24">
							<rect x="3" y="5" width="18" height="2" rx="1" />
							<rect x="3" y="11" width="18" height="2" rx="1" />
							<rect x="3" y="17" width="18" height="2" rx="1" />
						</svg>
					</button>
					<TheSearchBar />
				</div>
				<DeezerWarning />
				<TheContent />
				<nav class="naila-mobile-nav" aria-label="Navigation principale">
					<router-link v-for="item in [{name:'Home',icon:'home',label:'Accueil'},{name:'Search',icon:'search',label:'Recherche'},{name:'Charts',icon:'trending_up',label:'Tendances'},{name:'Favorites',icon:'favorite',label:'Favoris'}]" :key="item.name" :to="{ name: item.name }"><i class="material-icons" aria-hidden="true">{{ item.icon }}</i><span>{{ item.label }}</span></router-link>
				</nav>
			</div>

			<TheDownloadBar />
		</div>

		<BaseLoadingPlaceholder
			:text="loadingText"
			:hidden="isSocketConnected"
			additional-classes="absolute top-0 left-0 w-screen h-screen bg-black bg-opacity-50 z-50"
		/>

		<TheTrackPreview />
		<TheQualityModal />

		<TheContextMenu />
	</div>
</template>

<style>
.app-container {
	display: flex;
	min-height: 100vh;
	min-height: 100dvh; /* Dynamic viewport height for mobile */
}

.content-container {
	width: 100%;
	display: flex;
	flex-direction: column;
	overflow-x: hidden;
}

/* Mobile header with hamburger + search bar */
.mobile-header {
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 10px;
}

.mobile-header #search {
	flex: 1;
	margin: 0;
}

.hamburger-btn {
	display: none;
	width: 48px;
	height: 48px;
	padding: 12px;
	border: none;
	background: var(--secondary-background);
	border-radius: 15px;
	cursor: pointer;
	flex-shrink: 0;
}

.hamburger-btn svg {
	width: 24px;
	height: 24px;
	fill: var(--foreground);
}

/* Mobile: show hamburger, add bottom padding */
@media (max-width: 767px) {
	.hamburger-btn {
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.content-container {
		padding-bottom: calc(80px + env(safe-area-inset-bottom, 0px));
	}
}

/* Desktop: restore original search bar margin */
@media (min-width: 768px) {
	.mobile-header {
		padding: 0;
	}

	.mobile-header #search {
		margin: 10px 10px 20px 10px;
	}
}
.naila-mobile-nav { display: none; }
@media (max-width: 767px) {
 .naila-mobile-nav { display: flex; position: fixed; bottom: 0; left: 0; right: 0; z-index: 20; background: var(--secondary-background); padding: 8px 4px calc(8px + env(safe-area-inset-bottom, 0px)); justify-content: space-around; }
 .naila-mobile-nav a { display: flex; flex: 1; min-height: 48px; align-items: center; justify-content: center; flex-direction: column; font-size: 11px; gap: 3px; }
 .naila-mobile-nav a { text-decoration: none; }
 .naila-sidebar { overflow-y: auto; height: 100dvh; }
 .naila-sidebar .naila-nav-item { flex-shrink: 0; }
 .naila-mobile-nav a.router-link-exact-active { color: #bba0ff; }
 .content-container { min-width: 0; }
 #content { min-width: 0; padding-bottom: 90px; }
 .release-grid { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 12px 10px !important; }
 .release-grid .release img { max-width: 100%; height: auto; }
 .release-grid .primary-text { font-size: 13px !important; line-height: 1.35; overflow-wrap: anywhere; }
 .release-grid .secondary-text { font-size: 11px !important; line-height: 1.35; overflow-wrap: anywhere; }
 .release { max-width: 100%; min-width: 0; }
 .table { display: block; max-width: 100%; overflow-x: auto; }
 input { font-size: 16px; }
}
@media (max-width: 767px) {
 #content table td, #content table th {
  font-size: 13px !important;
  line-height: 1.4;
 }
 #content table td a, #content table td p, #content table td span:not(.material-icons) {
  font-size: inherit !important;
  line-height: inherit;
 }
 #content table td { overflow-wrap: anywhere; }
 #content table td:lang(ar) { font-size: 12px !important; }
}
@media (max-width: 767px) {
 #content table { width: 100%; table-layout: fixed; }
 #content table th, #content table td { padding-left: 4px !important; padding-right: 4px !important; min-width: 0 !important; }
 #content table th:last-child, #content table td:last-child { width: 36px !important; padding-right: 8px !important; box-sizing: border-box; text-align: center; }
 #content table input[type="checkbox"] { flex-shrink: 0; margin: 0; max-width: 20px; }
}
@media (max-width: 767px) {
 .release-grid { width:100% !important; max-width:100% !important; min-width:0 !important; box-sizing:border-box; grid-template-columns:repeat(3,minmax(0,1fr)) !important; gap:8px !important; }
 .release-grid > *, .release-grid .release, .release-grid .release > * { min-width:0 !important; max-width:100% !important; box-sizing:border-box; }
 .release-grid .release { width:100% !important; }
 .release-grid img { width:100% !important; max-width:100% !important; object-fit:cover; }
}
@media (max-width: 767px) {
 .cover-container .download_overlay, button[aria-label="Open downloads"] { display: none !important; }
 .cover-container:hover .coverart { opacity: 1; }
}
</style>
