import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { IncomingMessage } from "node:http";
import type { RequestHandler } from "express";

// Render terminates HTTPS before forwarding traffic to this process.
export function privateAccess() {
	if (process.env.NAILA_PRIVATE === "0") {
		const protect: RequestHandler = (_req, _res, next) => next();
		return { protect, allowSocket: (req: IncomingMessage) => !req.headers.origin || req.headers.origin === `https://${req.headers.host}` };
	}
	const username = process.env.NAILA_HTTP_USER;
	const password = process.env.NAILA_HTTP_PASSWORD;
	if (!username || username.includes(":") || !password) {
		throw new Error("Configure NAILA_HTTP_USER and NAILA_HTTP_PASSWORD before starting Naila Music.");
	}

	const digest = (value: string) => createHash("sha256").update(value).digest();
	const expected = digest(Buffer.from(username + ":" + password).toString("base64"));
	const challenge = 'Basic realm="Naila Music", charset="UTF-8"';
	const socketTicket = randomBytes(32).toString("hex");
	const cookieName = "__Host-naila-ws";

	function hasCredentials(req: IncomingMessage) {
		const match = /^Basic ([a-zA-Z0-9+/]+=*)$/i.exec(req.headers.authorization ?? "");
		return Boolean(match && timingSafeEqual(digest(match[1]!), expected));
	}

	function sameOrigin(req: IncomingMessage) {
		if (!req.headers.origin) return true;
		try {
			const origin = new URL(req.headers.origin);
			return origin.protocol === "https:" && origin.host === req.headers.host;
		} catch {
			return false;
		}
	}

	const protect: RequestHandler = (req, res, next) => {
		res.set("Cache-Control", "private, no-store");
		if (!hasCredentials(req)) {
			res.set("WWW-Authenticate", challenge).sendStatus(401);
			return;
		}
		if (!["GET", "HEAD", "OPTIONS"].includes(req.method) &&
			(!sameOrigin(req) || req.headers["sec-fetch-site"] === "cross-site")) {
			res.sendStatus(403);
			return;
		}
		// Safari can send cookies on a WebSocket upgrade without replaying Basic auth.
		if (req.cookies?.[cookieName] !== socketTicket) {
			res.cookie(cookieName, socketTicket, { httpOnly: true, sameSite: "strict", secure: true, path: "/" });
		}
		next();
	};

	function allowSocket(req: IncomingMessage) {
		const cookies = (req.headers.cookie ?? "").split(";").map(cookie => cookie.trim());
		return sameOrigin(req) && (hasCredentials(req) || cookies.includes(cookieName + "=" + socketTicket));
	}

	return { protect, allowSocket };
}
