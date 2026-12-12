<script setup lang="ts">
import BaseLoadingPlaceholder from "@/components/globals/BaseLoadingPlaceholder.vue";
import PreviewControls from "@/components/globals/PreviewControls.vue";
import ResultsError from "@/components/search/ResultsError.vue";
import { formatTitle } from "@/data/search";
import { emitter } from "@/utils/emitter";
import { convertDuration } from "@/utils/utils";
import { useI18n } from "vue-i18n";

interface Props {
	viewInfo?: {
		error: string;
		data: any[];
		hasLoaded: boolean;
	};
	itemsToShow?: number;
	wantHeaders?: boolean;
}

const { viewInfo, itemsToShow = 6, wantHeaders = false } = defineProps<Props>();

const { t } = useI18n();

const playPausePreview = (e: MouseEvent) => {
	emitter.emit("trackPreview:playPausePreview", e);
};
</script>

<template>
	<section>
		<BaseLoadingPlaceholder v-if="!viewInfo?.hasLoaded" />

		<template v-else>
			<ResultsError v-if="viewInfo.error" :error="viewInfo.error" />
			<div v-else-if="viewInfo.data.length === 0">
				<h1 class="text-center">{{ t("search.noResultsTrack") }}</h1>
			</div>

			<template v-else>
			<div class="mobile-search-tracks">
				<article v-for="track in viewInfo.data.slice(0, itemsToShow)" :key="track.trackLink" class="mobile-track">
					<button class="mobile-cover" :data-preview="track.trackPreview" :data-title="formatTitle(track)" :data-artist="track.artistName" :data-album="track.albumTitle" :data-cover="track.albumPicture" :disabled="!track.trackPreview" aria-label="Écouter" @click="playPausePreview($event)"><img :src="track.albumPicture" alt="" /><PreviewControls v-if="track.trackPreview" /></button>
					<div class="mobile-info"><strong>{{ formatTitle(track) }}</strong><router-link :to="{ name: 'Artist', params: { id: track.artistID } }">{{ track.artistName }}</router-link><router-link :to="{ name: 'Album', params: { id: track.albumID } }">{{ track.albumTitle }}</router-link><small>{{ convertDuration(track.trackDuration) }}</small></div>
					<button :data-link="track.trackLink" class="mobile-download" aria-label="Télécharger" @click.stop="$emit('add-to-queue', $event)"><i class="material-icons">get_app</i></button>
				</article>
			</div>
			<table class="table--tracks table w-full">
				<thead v-if="wantHeaders">
					<tr class="capitalize">
						<th class="h-12 pb-3" colspan="2">
							{{ t("globals.listTabs.title", 1) }}
						</th>
						<th class="h-12 pb-3">{{ t("globals.listTabs.artist", 1) }}</th>
						<th class="h-12 pb-3">{{ t("globals.listTabs.album", 1) }}</th>
						<th class="h-12 pb-3">
							<i class="material-icons">timer</i>
						</th>
						<th class="h-12 pb-3" style="width: 3.5rem"></th>
					</tr>
				</thead>

				<tbody>
					<tr
						v-for="track in viewInfo.data.slice(0, itemsToShow)"
						:key="track.trackLink"
					>
						<td class="table__icon table__icon--big">
							<span
								class="relative inline-block cursor-pointer rounded"
								:data-preview="track.trackPreview" :data-title="formatTitle(track)" :data-artist="track.artistName" :data-album="track.albumTitle" :data-cover="track.albumPicture"
								@click="playPausePreview($event)"
							>
								<PreviewControls v-if="track.trackPreview" />

								<img class="coverart rounded" :src="track.albumPicture" />
							</span>
						</td>

						<td class="table__cell table__cell--large">
							<div
								class="table__cell-content table__cell-content--vertical-center break-words"
							>
								<i
									v-if="track.isTrackExplicit"
									class="material-icons title-icon"
									>explicit</i
								>
								{{ formatTitle(track) }}
							</div>
						</td>

						<router-link
							v-slot="{ navigate }"
							custom
							:to="{ name: 'Artist', params: { id: track.artistID } }"
						>
							<td
								role="link"
								class="table__cell table__cell--medium table__cell--center break-words"
								@click="navigate"
							>
								<span class="cursor-pointer hover:underline">
									{{ track.artistName }}
								</span>
							</td>
						</router-link>

						<router-link
							v-slot="{ navigate }"
							custom
							:to="{ name: 'Album', params: { id: track.albumID } }"
						>
							<td
								role="link"
								class="table__cell table__cell--medium table__cell--center break-words"
								@click="navigate"
							>
								<span class="cursor-pointer hover:underline">
									{{ track.albumTitle }}
								</span>
							</td>
						</router-link>

						<td class="table__cell table__cell--small table__cell--center">
							{{ convertDuration(track.trackDuration) }}
						</td>

						<td
							class="table__cell--center group cursor-pointer"
							:data-link="track.trackLink"
							aria-label="download"
							@click.stop="$emit('add-to-queue', $event)"
						>
							<i
								class="material-icons group-hover:text-primary transition-colors duration-150 ease-in-out"
								:title="t('globals.download_hint')"
							>
								get_app
							</i>
						</td>
					</tr>
				</tbody>
			</table>
			</template>
		</template>
	</section>
</template>

<style scoped>
.mobile-search-tracks { display: none; }
@media (max-width: 767px) {
.table--tracks { display: none !important; }
.mobile-search-tracks { display: block; width: 100%; min-width: 0; }
.mobile-track { display: grid; grid-template-columns: 56px minmax(0,1fr) 36px; gap: 12px; align-items: center; padding: 12px 8px; border-bottom: 1px solid rgba(160,140,200,.2); }
.mobile-track button { background: transparent; border: 0; color: #bba4ff; padding: 0; }
.mobile-track button.mobile-download { appearance: none; -webkit-appearance: none; display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 50%; background: #302544 !important; color: #bba4ff !important; border: 1px solid #66518d; box-shadow: none; }
.mobile-download i { font-size: 21px; color: inherit; }
.mobile-info a { color: #bba4ff; text-decoration: none; }
.mobile-cover { position: relative; width: 56px; height: 56px; }
.mobile-cover img { width: 56px; height: 56px; object-fit: cover; border-radius: 6px; }
.mobile-info { min-width: 0; display: flex; flex-direction: column; gap: 3px; overflow-wrap: anywhere; font-size: .85rem; }
.mobile-info strong { font-size: .95rem; }
.mobile-info a, .mobile-info small { opacity: .8; }
.mobile-cover :deep(.preview_controls) { opacity: 1; }
}
</style>
