export interface SpotifyReaderEvents {
	addListener(event: "ready", callback: () => void): boolean;
	removeListener(event: "ready", callback: () => void): boolean;
}

export function waitForReaderReady(instance: SpotifyReaderEvents, timeoutMs = 15000) {
	let settled = false;
	let timeout: ReturnType<typeof setTimeout>;
	let resolveReady!: () => void;
	let rejectReady!: (error: Error) => void;

	const promise = new Promise<void>((resolve, reject) => {
		resolveReady = resolve;
		rejectReady = reject;
	});
	const finish = (error?: Error) => {
		if (settled) return;
		settled = true;
		clearTimeout(timeout);
		instance.removeListener("ready", onReady);
		if (error) rejectReady(error);
		else resolveReady();
	};
	const onReady = () => finish();

	timeout = setTimeout(
		() => finish(new Error("Le lecteur ne s’est pas reconnecté à temps.")),
		timeoutMs
	);
	if (!instance.addListener("ready", onReady)) {
		finish(new Error("Impossible d’attendre le lecteur Spotify."));
	}

	return {
		promise,
		cancel: () => finish(new Error("Reconnexion annulée.")),
	};
}
