<script setup lang="ts">
import { useI18n } from "vue-i18n";
const { t } = useI18n();
</script>

<template>
	<div class="mb-8 flex flex-col items-start gap-6">
		<h1 class="text-5xl">Naila Music</h1>
		<p class="text-2xl text-purple-400">La musique, autrement.</p>
		<p class="max-w-xl leading-relaxed">Bienvenue dans votre univers musical. Retrouvez vos artistes préférés, explorez de nouveaux horizons et vivez votre passion pour la musique.</p>
		<p class="font-semibold">Le plaisir de la musique, en toute simplicité.</p>

		<h2 class="text-3xl leading-10">{{ t("about.titles.license") }}</h2>
		<p>
			<a
				rel="license"
				href="https://www.gnu.org/licenses/gpl-3.0.en.html"
				target="_blank"
			>
				<img
					alt="GNU General Public License"
					style="border-width: 0"
					src="https://www.gnu.org/graphics/gplv3-127x51.png"
				/>
			</a>
		</p>
		<i18n-t keypath="about.licencedUnder.text" tag="p">
			<template #gpl3>
				<a
					rel="license"
					href="https://www.gnu.org/licenses/gpl-3.0.en.html"
					target="_blank"
					>{{ t("about.licencedUnder.gpl3") }}</a
				>
			</template>
		</i18n-t>
	</div>
</template>

<style scoped>
ul {
	@apply pl-4;
}

ul li {
	@apply leading-6;
}

:link {
	text-decoration: none;
}
</style>
