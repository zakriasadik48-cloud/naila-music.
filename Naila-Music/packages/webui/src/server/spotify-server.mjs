import express from "express";
import { timingSafeEqual, createHash } from "node:crypto";
import { resolve } from "node:path";
const app=express();
app.disable("x-powered-by");
const user=process.env.NAILA_HTTP_USER;
const password=process.env.NAILA_HTTP_PASSWORD;
if(!user || !password) throw Error("Private access credentials required");
const digest=s=>createHash("sha256").update(s).digest();
const expected=digest("Basic "+Buffer.from(user+":"+password).toString("base64"));
app.get("/healthz",(_,res)=>res.status(204).end());
app.use((req,res,next)=>{
 res.set("Cache-Control","private, no-store");
 res.set("Referrer-Policy","no-referrer");
 res.set("X-Content-Type-Options","nosniff");
 if(!timingSafeEqual(digest(req.headers.authorization||""),expected)){
 res.set("WWW-Authenticate",'Basic realm="Naila Music"');return res.status(401).end();
 }
 next();
});
const root=resolve("dist/public");
app.use(express.static(root));
app.get(["/","/spotify/callback"],(_,res)=>res.sendFile(resolve(root,"index.html")));
app.listen(Number(process.env.PORT||10000),"0.0.0.0");
