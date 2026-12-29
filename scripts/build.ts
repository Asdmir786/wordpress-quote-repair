import { copyFileSync, cpSync, mkdirSync } from "node:fs";
mkdirSync("dist/assets", { recursive: true });
cpSync("media", "dist/assets", { recursive: true });
copyFileSync(
  "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  "dist/assets/sans.woff2",
);
await Bun.write(
  "dist/assets/site.css",
  (
    await Promise.all(
      [
        "site",
        "desk",
        "responsive",
        "story",
        "workspace",
        "repair",
        "transitions",
        "receipt",
        "fold",
        "inbox",
      ].map((name) => Bun.file("src/" + name + ".css").text()),
    )
  ).join("\n"),
);
const result = await Bun.build({
  entrypoints: ["src/app.tsx"],
  target: "browser",
  outdir: "dist/assets",
  minify: true,
  splitting: true,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
});
if (!result.success)
  throw new AggregateError(result.logs, "Storefront build failed");
console.log("Foldform storefront compiled");
