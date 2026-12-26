import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import test from "node:test";

const execFileAsync = promisify(execFile);
const projectRoot = new URL("../", import.meta.url).pathname;

test("the production build works under /checkmates/", async () => {
  const outputDirectory = await mkdtemp(join(tmpdir(), "checkmates-build-"));

  try {
    await execFileAsync(
      "npm",
      ["run", "build", "--", "--outDir", outputDirectory],
      { cwd: projectRoot },
    );
    const html = await readFile(join(outputDirectory, "index.html"), "utf8");

    assert.match(html, /src="\.\/assets\//);
    assert.match(html, /href="\.\/favicon\.svg"/);
    assert.match(html, /rel="canonical" href="https:\/\/prasannakotyal\.com\/checkmates\/"/);
    assert.match(html, /property="og:url" content="https:\/\/prasannakotyal\.com\/checkmates\/"/);
    assert.match(html, /rel="preload" href="\.\/assets\/noto-sans[^"]*\.woff2"/);
    assert.doesNotMatch(html, /mates\.prasannakotyal\.com|\/mates\//);
  } finally {
    await rm(outputDirectory, { recursive: true });
  }
});
