import { fetchData } from "@/utils/api-utils.js";
import { ref } from "vue";

interface SearchResult {
	QUERY?: string;
	AUTOCORRECT?: boolean;
	ORDER?: string[];
	TOP_RESULT?: any[];
}

const searchResult = ref<SearchResult>({});

let latestRequest = 0;

function performMainSearch(searchTerm) {
	const request = ++latestRequest;
	return fetchData("mainSearch", { term: searchTerm }).then((data) => {
		if (request !== latestRequest) return;
		if (data?.ERROR || !data?.TRACK || !data?.ARTIST || !data?.ALBUM || !data?.PLAYLIST) throw new Error("Recherche indisponible");
		searchResult.value = data;
	}).catch((error) => {
		if (request === latestRequest) throw error;
	});
}

export function useMainSearch() {
	return {
		searchResult,
		performMainSearch,
	};
}
