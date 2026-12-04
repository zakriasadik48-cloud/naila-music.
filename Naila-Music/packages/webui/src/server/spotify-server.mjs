import express from "express";
import { timingSafeEqual, createHash, createHmac, createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { resolve } from "node:path";
const app=express();
app.disable("x-powered-by");
const user=process.env.NAILA_HTTP_USER;
const password=process.env.NAILA_HTTP_PASSWORD;
if(!user || !password) throw Error("Private access credentials required");
const digest=s=>createHash("sha256").update(s).digest();
const expected=digest("Basic "+Buffer.from(user+":"+password).toString("base64"));
const privateCookie = "__Host-naila-access";
const privateDuration = 30 * 24 * 60 * 60 * 1000;
const privateKey = scryptSync(password, "naila-private-access-v1:" + user, 32);
const signAccess = (expiry) => createHmac("sha256", privateKey).update(expiry).digest("base64url");
function hasPrivateSession(req) {
 const cookie = (req.headers.cookie ?? "").split(/;\s*/).find(value => value.startsWith(privateCookie + "="));
 const [expiry, signature] = cookie?.slice(privateCookie.length + 1).split(".") ?? [];
 return Boolean(expiry && signature && Number(expiry) > Date.now() &&
  timingSafeEqual(digest(signature), digest(signAccess(expiry))));
}
app.get("/healthz",(_,res)=>res.status(204).end());
app.use((req,res,next)=>{
 res.set("Cache-Control","private, no-store");
 res.set("Referrer-Policy","no-referrer");
 res.set("X-Content-Type-Options","nosniff");
 if (hasPrivateSession(req)) return next();
 if(!timingSafeEqual(digest(req.headers.authorization||""),expected)){
 res.set("WWW-Authenticate",'Basic realm="Naila Music"');return res.status(401).end();
 }
 const expiry = String(Date.now() + privateDuration);
 res.cookie(privateCookie, expiry + "." + signAccess(expiry), {
  path: "/", secure: true, httpOnly: true, sameSite: "lax", maxAge: privateDuration,
 });
 next();
});
const appOrigin = "https://naila-music.onrender.com";
const spotifyClient = "a81111100b2b427ebeb1f23b27a1d879";
const cookieName = "__Secure-naila-spotify";
const sessionDuration = 30 * 24 * 60 * 60 * 1000;
const sessionKey = scryptSync(password, "naila-spotify-session-v1:" + user, 32);
const cookieOptions = { httpOnly: true, secure: true, sameSite: "strict", path: "/api/spotify/session" };

function readSession(req) {
 const cookie = (req.headers.cookie ?? "").split(/;\s*/).find(value => value.startsWith(cookieName + "="));
 if (!cookie) return null;
 try {
  const packed = Buffer.from(cookie.slice(cookieName.length + 1), "base64url");
  const cipher = createDecipheriv("aes-256-gcm", sessionKey, packed.subarray(0, 12));
  cipher.setAuthTag(packed.subarray(12, 28));
  const data = JSON.parse(Buffer.concat([cipher.update(packed.subarray(28)), cipher.final()]));
  return data.expiresAt > Date.now() ? data : null;
 } catch {
  return null;
 }
}

function saveSession(res, refreshToken, expiresAt) {
 const iv = randomBytes(12);
 const cipher = createCipheriv("aes-256-gcm", sessionKey, iv);
 const encrypted = Buffer.concat([cipher.update(JSON.stringify({ refreshToken, expiresAt })), cipher.final()]);
 const cookie = Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
 res.cookie(cookieName, cookie, { ...cookieOptions, maxAge: sessionDuration });
}

app.use("/api/spotify/session", (req, res, next) => {
 if (req.get("Origin") !== appOrigin) return res.sendStatus(403);
 next();
});
app.delete("/api/spotify/session", (_, res) => {
 res.clearCookie(cookieName, cookieOptions).status(204).end();
});
app.post("/api/spotify/session", express.json({ limit: "4kb" }), async (req, res) => {
 const signingIn = typeof req.body?.code === "string" && req.body.code.length > 0;
 const session = signingIn ? null : readSession(req);
 if (!signingIn && !session) return res.status(401).json({ error: "no_session" });
 if (signingIn && !/^[A-Za-z0-9._~-]{43,128}$/.test(req.body.verifier ?? "")) {
  return res.status(400).json({ error: "invalid_verifier" });
 }
 const grant = signingIn
  ? { grant_type: "authorization_code", code: req.body.code, code_verifier: req.body.verifier, redirect_uri: appOrigin + "/spotify/callback" }
  : { grant_type: "refresh_token", refresh_token: session.refreshToken };
 try {
  const upstream = await fetch("https://accounts.spotify.com/api/token", {
   method: "POST",
   body: new URLSearchParams({ client_id: spotifyClient, ...grant }),
   signal: AbortSignal.timeout(12000),
  });
  const result = await upstream.json();
  if (result.error === "invalid_grant") {
   if (!signingIn) res.clearCookie(cookieName, cookieOptions);
   return res.status(signingIn ? 400 : 401).json({ error: "invalid_grant" });
  }
  const refreshToken = result.refresh_token ?? session?.refreshToken;
  if (!upstream.ok || !result.access_token || !refreshToken || !Number.isFinite(result.expires_in)) {
   return res.status(502).json({ error: result.error === "invalid_client" ? "invalid_client" : "spotify_unavailable" });
  }
  saveSession(res, refreshToken, Date.now() + sessionDuration);
  return res.json({ access_token: result.access_token, expires_in: result.expires_in });
 } catch {
  return res.status(502).json({ error: "spotify_unavailable" });
 }
});
const root=resolve("dist/public");
app.use(express.static(root));
app.get(["/","/spotify/callback"],(_,res)=>res.sendFile(resolve(root,"index.html")));
app.listen(Number(process.env.PORT||10000),"0.0.0.0");
