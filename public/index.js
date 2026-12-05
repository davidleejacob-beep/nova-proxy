"use strict";
const form = document.getElementById("sj-form");
const address = document.getElementById("sj-address");
const searchEngine = document.getElementById("sj-search-engine");
const error = document.getElementById("sj-error");
const errorCode = document.getElementById("sj-error-code");
const wrapper = document.getElementById("sj-frame-wrapper");
const iframe = document.getElementById("sj-frame");
const urlBox = document.getElementById("sj-frame-url");

const { ScramjetController } = $scramjetLoadController();
const scramjet = new ScramjetController({
	files: {
		wasm: "/scram/scramjet.wasm.wasm",
		all: "/scram/scramjet.all.js",
		sync: "/scram/scramjet.sync.js",
	},
});
scramjet.init();

const connection = new BareMux.BareMuxConnection("/baremux/worker.js");
let frame = null;
let ready = null;
const ENGINES = ["scramjet", "ultraviolet", "stomp"];
let engine = "scramjet";
try { const saved = localStorage.getItem("nv-engine"); if (ENGINES.includes(saved)) engine = saved; } catch (e) {}
const engineBtn = document.getElementById("nv-engine");
engineBtn.textContent = engine;
engineBtn.addEventListener("click", () => {
	engine = ENGINES[(ENGINES.indexOf(engine) + 1) % ENGINES.length];
	engineBtn.textContent = engine;
	try { localStorage.setItem("nv-engine", engine); } catch (e) {}
});
let stompCtl = null;
let stompFrame = null;
let stompReady = null;
function setupStomp() {
	if (!stompReady) {
		stompReady = (async () => {
			stompCtl = new StompController({
				serviceworker: await StompController.register("/stomp/"),
				transport: { module: "/epoxy/index.mjs", options: [{ wisp: wispUrl() }] },
				directory: "/stomp/",
				codec: "xor",
			});
			await stompCtl.wait();
			stompFrame = stompCtl.createFrame();
			stompFrame.element.className = "frame";
			stompFrame.element.style.display = "none";
			wrapper.appendChild(stompFrame.element);
		})();
	}
	return stompReady;
}
function showEngineFrame() {
	iframe.style.display = engine === "stomp" ? "none" : "";
	if (stompFrame) stompFrame.element.style.display = engine === "stomp" ? "" : "none";
}
let uvReady = null;
function setupUV() {
	if (!uvReady) uvReady = navigator.serviceWorker.register("/uv-sw.js", { scope: "/uv/service/" }).then(() => navigator.serviceWorker.ready);
	return uvReady;
}
function uvUrl(url) {
	return __uv$config.prefix + __uv$config.encodeUrl(url);
}
function uvDecode() {
	try {
		const p = iframe.contentWindow.location.pathname;
		if (p.startsWith(__uv$config.prefix)) return __uv$config.decodeUrl(p.slice(__uv$config.prefix.length));
	} catch (e) {}
	return null;
}

function wispUrl() {
	if (typeof WISP_URL === "string" && WISP_URL) return WISP_URL;
	return (location.protocol === "https:" ? "wss" : "ws") + "://" + location.host + "/wisp/";
}

// Register the service worker and transport once, in parallel, as soon as the page loads.
function setup() {
	if (ready) return ready;
	ready = (async () => {
		await registerSW();
		if ((await connection.getTransport()) !== "/libcurl/index.mjs") {
			await connection.setTransport("/libcurl/index.mjs", [{ websocket: wispUrl() }]);
		}
		frame = scramjet.createFrame(iframe);
		setInterval(() => {
			try {
				if (!wrapper.classList.contains("open")) return;
				if (engine === "ultraviolet") { const u = uvDecode(); if (u) urlBox.textContent = u; }
				else if (engine === "stomp") { if (stompFrame && stompFrame.url) urlBox.textContent = stompFrame.url; }
				else if (frame) urlBox.textContent = frame.url.href;
			} catch (e) {}
		}, 500);
	})();
	return ready;
}
setup().catch(() => { ready = null; });

async function launch(raw) {
	error.textContent = "";
	errorCode.textContent = "";
	try {
		await setup();
	} catch (err) {
		ready = null;
		error.textContent = "Failed to start the proxy.";
		errorCode.textContent = String(err);
		return;
	}
	const url = search(raw, searchEngine.value);
	urlBox.textContent = url;
	wrapper.classList.add("open");
	if (engine === "stomp") {
		try { await setupStomp(); } catch (err) {
			stompReady = null;
			error.textContent = "Failed to start STomp.";
			errorCode.textContent = String(err);
			wrapper.classList.remove("open");
			return;
		}
		showEngineFrame();
		stompFrame.go(url);
		return;
	}
	showEngineFrame();
	if (engine === "ultraviolet") {
		try { await setupUV(); } catch (err) {
			uvReady = null;
			error.textContent = "Failed to start Ultraviolet.";
			errorCode.textContent = String(err);
			wrapper.classList.remove("open");
			return;
		}
		iframe.src = uvUrl(url);
	} else {
		frame.go(url);
	}
}

form.addEventListener("submit", (e) => {
	e.preventDefault();
	if (address.value.trim()) launch(address.value.trim());
});
document.getElementById("sj-back").addEventListener("click", () => (engine === "stomp" ? stompFrame && stompFrame.back() : engine === "ultraviolet" ? iframe.contentWindow.history.back() : frame && frame.back()));
document.getElementById("sj-forward").addEventListener("click", () => (engine === "stomp" ? stompFrame && stompFrame.forward() : engine === "ultraviolet" ? iframe.contentWindow.history.forward() : frame && frame.forward()));
document.getElementById("sj-reload").addEventListener("click", () => (engine === "stomp" ? stompFrame && stompFrame.reload() : engine === "ultraviolet" ? iframe.contentWindow.location.reload() : frame && frame.reload()));
document.getElementById("sj-home").addEventListener("click", () => closeFrame());
document.getElementById("sj-close").addEventListener("click", () => closeFrame());
function closeFrame() {
	wrapper.classList.remove("open");
	if (engine === "ultraviolet") iframe.src = "about:blank";
	if (stompFrame) stompFrame.element.src = "about:blank";
	address.value = "";
	address.focus();
}
