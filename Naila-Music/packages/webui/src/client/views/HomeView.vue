<script setup lang="ts">
import CoverContainer from "@/components/globals/CoverContainer.vue";
import { getHomeData } from "@/data/home";
import { pinia } from "@/stores";
import { useLoginStore } from "@/stores/login";
import { sendAddToQueue } from "@/utils/downloads";
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";

const loginStore = useLoginStore(pinia);

const { t } = useI18n();

const playlists = ref([]);
const albums = ref([]);
const genres = ["Rap", "R&B", "Pop", "Raï", "Chaâbi", "Musique orientale", "Rock", "Jazz", "Afro", "Électro", "Classique", "Reggae"];

const isLoggedIn = computed(() => loginStore.isLoggedIn);

function addToQueue(e) {
	sendAddToQueue(e.currentTarget.dataset.link);
}
function initHome(data) {
	const {
		playlists: { data: playlistData },
		albums: { data: albumData },
	} = data;

	playlists.value = playlistData;
	albums.value = albumData;
}

onMounted(async () => {
	const homeData = await getHomeData();

	initHome(homeData);
});
</script>

<template>
	<div id="home_tab">
		<header class="naila-hero">
			<div class="naila-hero-copy">
				<p class="naila-eyebrow"><span></span>{{ t("naila.eyebrow") }}</p>
				<h1>{{ t("naila.headline") }}</h1>
				<p class="naila-hero-intro">{{ t("naila.intro") }}</p>
				<router-link :to="{ name: 'Search' }" class="naila-hero-action">
					<i class="material-icons" aria-hidden="true">search</i>{{ t("sidebar.search") }}
				</router-link>
			</div>
			<div class="naila-hero-art" aria-hidden="true">
				<div class="naila-orbit naila-orbit-outer"></div>
				<div class="naila-orbit naila-orbit-inner"></div>
				<div class="naila-record"><div class="naila-record-center"><img src="@/assets/naila-icon.svg?url" alt="" /></div></div>
			</div>
		</header>
		<section class="naila-home-section mt-6">
			<h2 class="mb-4 text-3xl">Explorer</h2>
			<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
				<router-link class="rounded-xl bg-purple-900 p-4 font-semibold" :to="{ name: 'Charts' }">Top titres</router-link>
				<a class="rounded-xl bg-purple-900 p-4 font-semibold" href="#naila-albums">Albums populaires</a>
				<a class="rounded-xl bg-purple-900 p-4 font-semibold" href="#naila-playlists">Playlists</a>
				<router-link class="rounded-xl bg-purple-900 p-4 font-semibold" :to="{ name: 'Favorites' }">Favoris</router-link>
				<router-link class="rounded-xl bg-purple-900 p-4 font-semibold" :to="{ name: 'Search' }">Recherche</router-link>
			</div>
			<h2 class="mb-4 mt-8 text-3xl">Genres musicaux</h2>
			<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
				<router-link v-for="genre in genres" :key="genre" class="rounded-xl bg-purple-900 p-4 font-semibold" :to="{ name: 'Search', query: { term: genre } }">{{ genre }}</router-link>
			</div>
		</section>

		<section
			v-if="!isLoggedIn"
			ref="notLogged"
			class="naila-account-card"
		>
			<h2 class="naila-account-title">{{ t("naila.account") }}</h2>
			<p id="home_not_logged_text" class="mb-4">{{ t("home.needTologin") }}</p>
			<router-link
				v-slot="{ navigate }"
				custom
				name="button"
				:to="{ name: 'Settings' }"
			>
				<button
					role="link"
					class="btn btn-primary"
					@click="navigate"
					@keypress.enter="() => navigate()"
				>
					{{ t("home.openSettings") }}
				</button>
			</router-link>
		</section>

		<section
			id="naila-playlists"
			v-if="playlists.length"
			class="naila-home-section"
		>
			<h2 class="mb-6 text-3xl">{{ t("home.sections.popularPlaylists") }}</h2>
			<div class="release-grid">
				<router-link
					v-for="release in playlists"
					:key="release.id"
					v-slot="{ navigate }"
					custom
					:to="{ name: 'Playlist', params: { id: release.id } }"
					tabindex="0"
					@keyup.enter="
						$router.push({ name: 'Playlist', params: { id: release.id } })
					"
				>
					<div
						role="link"
						class="release cursor-pointer"
						@click="navigate"
						@keypress.enter="() => navigate()"
					>
						<CoverContainer
							is-rounded
							:cover="release.picture_medium"
							:link="release.link"
							@click.stop="addToQueue"
						/>
						<p class="primary-text">{{ release.title }}</p>
						<p class="secondary-text">
							{{
								`${t("globals.by", { artist: release.user.name })} - ${t(
									"globals.listTabs.trackN",
									release.nb_tracks
								)}`
							}}
						</p>
					</div>
				</router-link>
			</div>
		</section>

		<section
			id="naila-albums"
			v-if="albums.length"
			class="naila-home-section"
		>
			<h2 class="mb-6 text-3xl">{{ t("home.sections.popularAlbums") }}</h2>
			<div class="release-grid">
				<router-link
					v-for="release in albums"
					:key="release.id"
					v-slot="{ navigate }"
					custom
					:to="{ name: 'Album', params: { id: release.id } }"
					:data-id="release.id"
					tabindex="0"
					@keyup.enter="
						$router.push({ name: 'Album', params: { id: release.id } })
					"
				>
					<div
						role="link"
						class="release cursor-pointer"
						@click="navigate"
						@keypress.enter="() => navigate()"
					>
						<CoverContainer
							is-rounded
							:cover="release.cover_medium"
							:link="release.link"
							@click.stop="addToQueue"
						/>
						<p class="primary-text">{{ release.title }}</p>
						<p class="secondary-text">
							{{ `${t("globals.by", { artist: release.artist.name })}` }}
						</p>
					</div>
				</router-link>
			</div>
		</section>
	</div>
</template>
