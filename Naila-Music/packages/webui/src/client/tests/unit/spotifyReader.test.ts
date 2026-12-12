import {
	reconnectSpotifyReader,
	waitForReaderReady,
	type SpotifyReaderConnection,
} from "../../utils/spotifyReader";

function createReader(addListenerResult = true) {
	const listeners = new Map<string, () => void>();
	const reader: SpotifyReaderConnection = {
		addListener: vi.fn((event, callback) => {
			listeners.set(event, callback);
			return addListenerResult;
		}),
		removeListener: vi.fn((event) => {
			listeners.delete(event);
			return true;
		}),
		disconnect: vi.fn(),
		connect: vi.fn(async () => true),
	};
	return { reader, listeners };
}

describe("Spotify reader readiness", () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	test("resolves on the SDK ready event and removes its listener", async () => {
		const { reader, listeners } = createReader();
		const readiness = waitForReaderReady(reader);

		listeners.get("ready")?.();

		await expect(readiness.promise).resolves.toBeUndefined();
		expect(reader.removeListener).toHaveBeenCalledWith("ready", expect.any(Function));
		expect(listeners.has("ready")).toBe(false);
	});

	test("rejects when the SDK refuses the listener", async () => {
		const { reader } = createReader(false);
		const readiness = waitForReaderReady(reader);

		await expect(readiness.promise).rejects.toThrow("Impossible d’attendre le lecteur Spotify.");
		expect(reader.removeListener).toHaveBeenCalled();
	});

	test("rejects after the readiness timeout and cleans up", async () => {
		vi.useFakeTimers();
		const { reader, listeners } = createReader();
		const readiness = waitForReaderReady(reader, 15000);
		const assertion = expect(readiness.promise).rejects.toThrow("Le lecteur ne s’est pas reconnecté à temps.");

		await vi.advanceTimersByTimeAsync(15000);
		await assertion;
		expect(listeners.has("ready")).toBe(false);
	});

	test("can be cancelled and removes its listener", async () => {
		const { reader, listeners } = createReader();
		const readiness = waitForReaderReady(reader);

		readiness.cancel();

		await expect(readiness.promise).rejects.toThrow("Reconnexion annulée.");
		expect(listeners.has("ready")).toBe(false);
	});

	test("disconnects, reconnects and waits for the SDK ready event", async () => {
		const { reader, listeners } = createReader();
		reader.connect = vi.fn(async () => {
			listeners.get("ready")?.();
			return true;
		});

		await expect(reconnectSpotifyReader(reader)).resolves.toBeUndefined();
		expect(reader.disconnect).toHaveBeenCalledOnce();
		expect(reader.connect).toHaveBeenCalledOnce();
		expect(listeners.has("ready")).toBe(false);
	});

	test("does not disconnect when the SDK refuses the readiness listener", async () => {
		const { reader, listeners } = createReader(false);

		await expect(reconnectSpotifyReader(reader)).rejects.toThrow("Impossible d’attendre le lecteur Spotify.");
		expect(reader.disconnect).not.toHaveBeenCalled();
		expect(reader.connect).not.toHaveBeenCalled();
		expect(listeners.has("ready")).toBe(false);
	});

	test("cleans up when the SDK refuses to reconnect", async () => {
		const { reader, listeners } = createReader();
		reader.connect = vi.fn(async () => false);

		await expect(reconnectSpotifyReader(reader)).rejects.toThrow("Connexion au lecteur impossible.");
		expect(listeners.has("ready")).toBe(false);
	});
});
