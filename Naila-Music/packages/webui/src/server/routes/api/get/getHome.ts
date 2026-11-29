import { Deezer } from "deezer-sdk";
import { sessionDZ } from "../../../deemixApp.js";
import { type ApiHandler } from "../../../types.js";

const path: ApiHandler["path"] = "/getHome";

let homeCache: any;
let cachedAt = 0;

const handler: ApiHandler["handler"] = async (req, res) => {
	if (!sessionDZ[req.session.id]) sessionDZ[req.session.id] = new Deezer();
	const dz = sessionDZ[req.session.id];

	if (!homeCache || Date.now() - cachedAt >= 300000) {
		try {
			const fresh = await dz.api.get_chart(0, { limit: 30 });
			if (!fresh) throw new Error('Empty catalog');
			homeCache = fresh;
			cachedAt = Date.now();
		} catch {
			if (homeCache) { res.send(homeCache); return; }
			// Keep the original home view usable when the catalogue is unavailable.
			res.status(503).json({ playlists: { data: [] }, albums: { data: [] } });
			return;
		}
	}
	res.send(homeCache);
};

const apiHandler: ApiHandler = { path, handler };

export default apiHandler;
