import { fetchData } from "@/utils/api-utils";
import { ref } from "vue";

interface Result {
	next?: string;
	total?: number;
	type?: string;
	data?: any[];
	error?: string;
}

const result = ref<Result>({});

let activeTerm = "";
let generation = 0;

function performSearch({ term, type, start = 0, nb = 30 }) {
	if (term !== activeTerm) { activeTerm = term; generation++; }
	const requestGeneration = generation;
	fetchData("search", {
		term,
		type,
		start,
		nb,
	}).then((data) => {
		if (requestGeneration === generation) result.value = data;
	}).catch(() => {
		if (requestGeneration === generation) result.value = { type, error: "Recherche temporairement indisponible" };
	});
}

export function useSearch() {
	return {
		result,
		performSearch,
	};
}
