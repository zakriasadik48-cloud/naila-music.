import { fetchData } from "@/utils/api-utils.js";
import { ref } from "vue";

interface SearchResult {
	QUERY?: string;
	AUTOCORRECT?: boolean;
	ORDER?: string[];
	TOP_RESULT?: any[];
}

const searchResult = ref<SearchResult>({});

function performMainSearch(searchTerm) {
	return fetchData("mainSearch", { term: searchTerm }).then((data) => {
		if (data?.ERROR || !data?.TRACK || !data?.ARTIST || !data?.ALBUM || !data?.PLAYLIST) throw new Error("Recherche indisponible");
		searchResult.value = data;
	});
}

export function useMainSearch() {
	return {
		searchResult,
		performMainSearch,
	};
}
