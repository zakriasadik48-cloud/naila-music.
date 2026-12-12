import { waitForReaderReady, type SpotifyReaderEvents } from "../../utils/spotifyReader";

function createReader(addListenerResult = true) {
	const listeners = new Map<string, () => void>();
	const reader: SpotifyReaderEvents = {
		addListener: vi.fn((event, callback) => {
			listeners.set(event, callback);
			return addListenerResult;
		}),
		removeListener: vi.fn((event) => {
			listeners.delete(event);
			return true;
		}),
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
});
