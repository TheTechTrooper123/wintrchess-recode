import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { execFile } from "node:child_process";
import type { IncomingMessage, ServerResponse } from "node:http";

const BROWSER_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    + "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const ALLOWED_PATH = /^\/pub\/player\/[^/?#]+(\/games\/\d{4}\/\d{2})?\/?$/;

/**
 * Chess.com blocks direct cross-origin browser requests (CORS) and
 * challenges Node HTTP clients. A curl request with a browser User-Agent
 * works, so the dev/preview server forwards the request with curl.
 */
function chessComProxy(): Plugin {
    function middleware(
        req: IncomingMessage,
        res: ServerResponse,
        next: () => void
    ) {
        const url = req.url ?? "";

        if (!url.startsWith("/chesscom-api/")) {
            next();
            return;
        }

        const path = url.slice("/chesscom-api".length).split("?")[0];

        if (!ALLOWED_PATH.test(path)) {
            res.statusCode = 400;
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify({ error: "Ungültiger Pfad." }));
            return;
        }

        execFile(
            "curl",
            [
                "-sS",
                "--max-time",
                "25",
                "-H",
                "Accept: application/json",
                "-H",
                `User-Agent: ${BROWSER_UA}`,
                "-w",
                "\n__STATUS__%{http_code}",
                `https://api.chess.com${path}`
            ],
            { maxBuffer: 32 * 1024 * 1024 },
            (error, stdout) => {
                res.setHeader("content-type", "application/json");

                if (error) {
                    res.statusCode = 502;
                    res.end(JSON.stringify({ error: "Chess.com nicht erreichbar." }));
                    return;
                }

                const marker = "\n__STATUS__";
                const index = stdout.lastIndexOf(marker);
                const body = index >= 0 ? stdout.slice(0, index) : stdout;
                const status = index >= 0
                    ? Number(stdout.slice(index + marker.length))
                    : 200;

                res.statusCode = Number.isFinite(status) && status > 0
                    ? status
                    : 502;
                res.end(body);
            }
        );
    }

    return {
        name: "chesscom-api-proxy",
        configureServer(server) {
            server.middlewares.use(middleware);
        },
        configurePreviewServer(server) {
            server.middlewares.use(middleware);
        }
    };
}

const allowedHosts = (process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS ?? "")
    .split(",")
    .map(host => host.trim())
    .filter(Boolean);

export default defineConfig({
    plugins: [react(), chessComProxy()],
    server: { allowedHosts },
    preview: { allowedHosts },
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
            "@core": fileURLToPath(new URL("./src/core", import.meta.url))
        }
    }
});
