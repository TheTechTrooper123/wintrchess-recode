// Vercel Serverless Function: forwards Chess.com API requests.
// Browser requests are blocked by CORS/Cloudflare, so the page asks
// /chesscom-api/... which vercel.json rewrites to /api/chesscom?path=/...

const BROWSER_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    + "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const ALLOWED_PATH = /^\/pub\/player\/[^/?#]+(\/games\/\d{4}\/\d{2})?\/?$/;

export default async function handler(req, res) {
    res.setHeader("content-type", "application/json; charset=utf-8");

    if (req.method !== "GET") {
        res.statusCode = 405;
        res.end(JSON.stringify({ error: "Nur GET erlaubt." }));
        return;
    }

    const url = new URL(req.url ?? "/", "http://localhost");
    let path = url.searchParams.get("path") ?? "";

    if (!path && url.pathname.startsWith("/api/chesscom/")) {
        path = url.pathname.slice("/api/chesscom".length);
    }

    path = path.split("?")[0];

    if (!ALLOWED_PATH.test(path)) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: "Ungültiger Pfad." }));
        return;
    }

    try {
        const upstream = await fetch(`https://api.chess.com${path}`, {
            headers: {
                Accept: "application/json",
                "User-Agent": BROWSER_UA
            },
            signal: AbortSignal.timeout(25000)
        });
        const body = await upstream.text();

        res.statusCode = upstream.status;
        res.setHeader(
            "cache-control",
            "public, s-maxage=300, stale-while-revalidate=600"
        );
        res.end(body);
    } catch {
        res.statusCode = 502;
        res.end(JSON.stringify({ error: "Chess.com nicht erreichbar." }));
    }
}
