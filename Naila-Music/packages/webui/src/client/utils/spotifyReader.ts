export interface SpotifyReaderEvents {
	addListener(event: "ready", callback: () => void): boolean;
	removeListener(event: "ready", callback: () => void): boolean;
}

export interface SpotifyReaderConnection extends SpotifyReaderEvents {
	disconnect(): void;
	connect(): Promise<boolean>;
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
	const registered = instance.addListener("ready", onReady);
	if (!registered) finish(new Error("Impossible d’attendre le lecteur Spotify."));

	return {
		promise,
		registered,
		cancel: () => finish(new Error("Reconnexion annulée.")),
	};
}

export async function reconnectSpotifyReader(instance: SpotifyReaderConnection, timeoutMs = 15000) {
	const readiness = waitForReaderReady(instance, timeoutMs);
	void readiness.promise.catch(() => undefined);
	try {
		if (!readiness.registered) await readiness.promise;
		instance.disconnect();
		if (!await instance.connect()) throw new Error("Connexion au lecteur impossible.");
		await readiness.promise;
	} catch (error) {
		readiness.cancel();
		throw error;
	}
}
