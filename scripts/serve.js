import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const port = Number(process.argv[2] ?? 8000);
const contentTypes = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
};
const server = createServer(async (request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
        response.writeHead(405, { Allow: "GET, HEAD", "Cache-Control": "no-store" }).end();
        return;
    }
    let requestedPath;
    try {
        requestedPath = decodeURIComponent(new URL(request.url ?? "/", "http://127.0.0.1").pathname);
    }
    catch {
        response.writeHead(400, { "Cache-Control": "no-store" }).end();
        return;
    }
    const filePath = resolve(projectRoot, `.${requestedPath === "/" ? "/index.html" : requestedPath}`);
    const relativePath = relative(projectRoot, filePath);
    if (relativePath === "." || relativePath === ".." || relativePath.startsWith(`..${sep}`)) {
        response.writeHead(403, { "Cache-Control": "no-store" }).end();
        return;
    }
    try {
        const fileInfo = await stat(filePath);
        if (!fileInfo.isFile())
            throw new Error("Not a file.");
        response.writeHead(200, {
            "Cache-Control": "no-store, no-cache, must-revalidate",
            "Content-Length": fileInfo.size,
            "Content-Type": contentTypes[extname(filePath)] ?? "application/octet-stream",
            "X-Content-Type-Options": "nosniff",
        });
        if (request.method === "HEAD")
            response.end();
        else
            createReadStream(filePath).pipe(response);
    }
    catch {
        response.writeHead(404, { "Cache-Control": "no-store" }).end("Not found");
    }
});
if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new RangeError("Port must be between 1 and 65535.");
server.listen(port, "127.0.0.1", () => {
    process.stdout.write(`Zurvan showcase: http://127.0.0.1:${port}/\n`);
});
//# sourceMappingURL=serve.js.map