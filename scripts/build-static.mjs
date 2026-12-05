// Builds a fully static copy of NOVA into ./dist for Vercel (or any static host).
// The Wisp relay can't run on Vercel, so the page connects to an external one.
import { cpSync, mkdirSync, rmSync, writeFileSync, renameSync } from "node:fs";
import { scramjetPath } from "@mercuryworkshop/scramjet/path";
import { libcurlPath } from "@mercuryworkshop/libcurl-transport";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";
import { uvPath } from "@titaniumnetwork-dev/ultraviolet";
import { stompPath } from "@sysce/stomp/path";
import { fileURLToPath } from "node:url";
const epoxyPath = fileURLToPath(new URL("../node_modules/@mercuryworkshop/epoxy-transport/dist", import.meta.url));

const WISP_URL = process.env.WISP_URL || "wss://nova-terminal-kctj.onrender.com/wisp/";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
cpSync("public", "dist", { recursive: true });
renameSync("dist/home.html", "dist/index.html");
cpSync(scramjetPath, "dist/scram", { recursive: true });
cpSync(libcurlPath, "dist/libcurl", { recursive: true });
cpSync(baremuxPath, "dist/baremux", { recursive: true });
cpSync(uvPath, "dist/uv", { recursive: true });
cpSync(stompPath, "dist/stomp", { recursive: true });
cpSync(epoxyPath, "dist/epoxy", { recursive: true });
writeFileSync("dist/config.js", `let _CONFIG = {};\nvar WISP_URL = ${JSON.stringify(WISP_URL)};\n`);
console.log("Static build done. Wisp relay:", WISP_URL);
