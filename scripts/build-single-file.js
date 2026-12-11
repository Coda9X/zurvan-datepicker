import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, transform } from "esbuild";
const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const outputDirectory = resolve(projectRoot, "dist");
const stylesheetPaths = [
    "src/styles/zurvan-date-picker.css",
    "src/styles/demo.css",
    "src/styles/settings-panel.css",
];
const [html, ...stylesheets] = await Promise.all([
    readFile(resolve(projectRoot, "index.html"), "utf8"),
    ...stylesheetPaths.map((path) => readFile(resolve(projectRoot, path), "utf8")),
]);
if (html === undefined || stylesheets.some((stylesheet) => stylesheet === undefined)) {
    throw new Error("Could not read the standalone HTML entry files.");
}
const scriptBuild = await build({
    absWorkingDir: projectRoot,
    entryPoints: ["src/demo/demo.ts"],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2022",
    minify: true,
    write: false,
});
const script = scriptBuild.outputFiles[0]?.text;
if (!script)
    throw new Error("The browser bundle was empty.");
const cssBuild = await transform(stylesheets.join("\n"), {
    loader: "css",
    minify: true,
    target: "chrome120",
});
const inlineScript = script.replace(/<\/script/gi, "<\\/script");
const stylesheetLinks = /\s*<link\s+rel="stylesheet"\s+href="[^"]+"\s*>/g;
const moduleEntry = '<script type="module" src="dist/src/demo/demo.js"></script>';
const moduleEntryIndex = html.lastIndexOf(moduleEntry);
if (!stylesheetLinks.test(html) || moduleEntryIndex < 0) {
    throw new Error("The HTML entry no longer matches the expected standalone build structure.");
}
const standaloneWithStyles = html
    .replace(stylesheetLinks, "")
    .replace("</head>", `<style>${cssBuild.code}</style>\n  </head>`);
const standaloneModuleIndex = standaloneWithStyles.lastIndexOf(moduleEntry);
if (standaloneModuleIndex < 0)
    throw new Error("Could not locate the demo module tag after adding inline styles.");
const standalone = `${standaloneWithStyles.slice(0, standaloneModuleIndex)}<script>${inlineScript}</script>${standaloneWithStyles.slice(standaloneModuleIndex + moduleEntry.length)}`;
const withoutInlineScript = standalone.replace(/<script>[\s\S]*?<\/script>/, "");
if (withoutInlineScript.includes(moduleEntry) || /<link\s+rel="stylesheet"/.test(withoutInlineScript)) {
    throw new Error("The standalone HTML still references an external script or stylesheet.");
}
await mkdir(outputDirectory, { recursive: true });
const outputPath = resolve(outputDirectory, "zurvan-standalone.min.html");
await writeFile(outputPath, standalone, "utf8");
process.stdout.write(`Standalone HTML: ${outputPath} (${Buffer.byteLength(standalone)} bytes)\n`);
//# sourceMappingURL=build-single-file.js.map