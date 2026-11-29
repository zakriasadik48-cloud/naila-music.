import vue from "@vitejs/plugin-vue";
import { readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import { defineConfig, type Plugin } from "vite";
import svgLoader from "vite-svg-loader";

import { deflateSync } from "node:zlib";
function nailaIconPlugin(): Plugin {
 return { name: "naila-touch-icon", generateBundle() {
 const chunk = (name: string, data: Buffer) => {
 const body = Buffer.concat([Buffer.from(name), data]); let crc = 0xffffffff;
 for (const b of body) { crc ^= b; for(let i=0;i<8;i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0); }
 const len = Buffer.alloc(4), end = Buffer.alloc(4); len.writeUInt32BE(data.length); end.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
 return Buffer.concat([len, body, end]);
 };
 const size=180, raw=Buffer.alloc(size*(size*3+1)), hdr=Buffer.alloc(13); hdr.writeUInt32BE(size,0); hdr.writeUInt32BE(size,4); hdr[8]=8; hdr[9]=2;
 const dist=(x:number,y:number,a:number,b:number,c:number,d:number)=>{const t=Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)));return Math.hypot(x-a-t*(c-a),y-b-t*(d-b));};
 for(let y=0;y<size;y++) for(let x=0;x<size;x++){const u=x*96/size,v=y*96/size;const n=Math.min(dist(u,v,23,70,23,27),dist(u,v,23,27,60,70),dist(u,v,60,70,60,26))<4.5;const bars=Math.min(dist(u,v,72,38,72,58),dist(u,v,82,44,82,52))<2.5;const i=y*(size*3+1)+1+x*3;const rgb=n||bars?[197,169,255]:[42,34,65];raw.set(rgb,i);}
 const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",hdr),chunk("IDAT",deflateSync(raw)),chunk("IEND",Buffer.alloc(0))]);
 this.emitFile({type:"asset",fileName:"naila-touch.png",source:png});
 }};
}

// Auto-syncs route segments: router/index.ts → index.html "var known" (for base-path detection).
// Single source of truth. Build fails on invalid route syntax.
function routeSegmentsPlugin(): Plugin {
	return {
		name: "route-segments",
		transformIndexHtml(html) {
			const routerPath = fileURLToPath(
				new URL("src/client/router/index.ts", import.meta.url),
			);
			const source = readFileSync(routerPath, "utf-8")
				.split("\n")
				.filter((line) => !line.trim().startsWith("//"))
				.join("\n");

			const allPathCount = (source.match(/\bpath\s*:/g) ?? []).length;
			const stringPathCount = (source.match(/\bpath\s*:\s*"/g) ?? []).length;
			if (stringPathCount === 0) {
				throw new Error(
					`route-segments: no route paths found in ${routerPath}`,
				);
			}
			if (allPathCount !== stringPathCount) {
				throw new Error(
					`route-segments: found ${allPathCount} "path:" occurrences in ${routerPath}, but only ${stringPathCount} double-quoted string literals - a route path uses unsupported syntax (single quotes, template literal, or a variable)`,
				);
			}

			const segments = new Set<string>();
			for (const match of source.matchAll(/\bpath\s*:\s*"([^"]+)"/g)) {
				if (match[1] !== "/") {
					const firstSegment = match[1].split("/")[1];
					if (firstSegment) segments.add(firstSegment);
				}
			}
			if (segments.size === 0) {
				throw new Error(
					`route-segments: no non-root route segments found in ${routerPath}`,
				);
			}

			const updated = html.replace(
				/var known = \[[^\]]*\]/,
				() => `var known = ${JSON.stringify([...segments])}`,
			);
			if (updated === html) {
				throw new Error(
					"route-segments: no 'var known = [...]' placeholder found in index.html",
				);
			}
			return updated;
		},
	};
}

// https://vitejs.dev/config/
export default defineConfig({
	base: "./",
	build: {
		outDir: "dist/public",
	},
	resolve: {
		alias: {
			"@": fileURLToPath(new URL("src/client", import.meta.url)),
		},
	},
	plugins: [vue(), svgLoader(), routeSegmentsPlugin(), nailaIconPlugin()],
	server: { hmr: { port: 3001 } },
});
