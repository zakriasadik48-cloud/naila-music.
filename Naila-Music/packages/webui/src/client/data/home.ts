import { fetchData } from "@/utils/api-utils";

export async function getHomeData() {
	return fetchData("getHome");
}
