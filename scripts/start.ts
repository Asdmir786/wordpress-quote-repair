import { existsSync, cpSync, copyFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import "./build";
const runtime = resolve(".runtime");
const root = runtime + "/wordpress";
const content = root + "/wp-content";
const env = {
  ...process.env,
  FOLD_ROOT: runtime,
  FOLD_URL: "http://127.0.0.1:4375",
};
const php = ["php", "-d", "extension=pdo_sqlite", "-d", "extension=sqlite3"];
function run(...args: string[]) {
  const result = Bun.spawnSync([...php, ...args], {
    env,
    stdout: "inherit",
    stderr: "inherit",
  });
  if (!result.success) throw new Error("WordPress setup failed");
}
mkdirSync(runtime + "/db", { recursive: true });
async function archive(name: string, url: string) {
  const file = resolve(runtime, name);
  if (existsSync(file)) return file;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not fetch " + name);
  await Bun.write(file, response);
  return file;
}
if (!existsSync(content + "/plugins/sqlite-database-integration/db.copy")) {
  run(
    "scripts/extract.php",
    await archive("wordpress.zip", "https://wordpress.org/wordpress-7.2.zip"),
    await archive(
      "sqlite.zip",
      "https://downloads.wordpress.org/plugin/sqlite-database-integration.3.2.1.zip",
    ),
  );
}
mkdirSync(content + "/mu-plugins", { recursive: true });
copyFileSync(
  content + "/plugins/sqlite-database-integration/db.copy",
  content + "/db.php",
);
copyFileSync("wordpress/enquiries.php", content + "/mu-plugins/enquiries.php");
copyFileSync("scripts/wp-config.php", root + "/wp-config.php");
cpSync("wordpress/theme", content + "/themes/foldform", { recursive: true });
cpSync("dist/assets", root + "/assets", { recursive: true });
run("scripts/install.php");
const server = Bun.spawn(
  [
    ...php,
    "-d",
    "zend_extension=opcache",
    "-d",
    "opcache.enable_cli=1",
    "-d",
    "opcache.revalidate_freq=0",
    "-S",
    "127.0.0.1:4375",
    "-t",
    root,
    resolve("scripts/router.php"),
  ],
  { env, stdout: "inherit", stderr: "inherit" },
);
process.on("SIGINT", () => server.kill());
process.on("SIGTERM", () => server.kill());
process.exitCode = await server.exited;
