import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import test from "node:test";

const execFileAsync = promisify(execFile);
const projectRoot = new URL("../", import.meta.url).pathname;

test("the production build works at / and at /checkmates/", async () => {
  const outputDirectory = await mkdtemp(join(tmpdir(), "mates-subdomain-"));

  try {
    await execFileAsync(
      "npm",
      ["run", "build:subdomain", "--", "--outDir", outputDirectory],
      { cwd: projectRoot },
    );
    const html = await readFile(join(outputDirectory, "index.html"), "utf8");

    assert.match(html, /src="\.\/assets\//);
    assert.match(html, /href="\.\/favicon\.svg"/);
    assert.match(html, /rel="canonical" href="https:\/\/prasannakotyal\.com\/checkmates\/"/);
    assert.match(html, /property="og:url" content="https:\/\/prasannakotyal\.com\/checkmates\/"/);
    assert.doesNotMatch(html, /name="description" content="[^"]*\b467\b/);
    assert.doesNotMatch(html, /property="og:description" content="[^"]*\b467\b/);
    assert.doesNotMatch(html, /\/mates\//);
  } finally {
    await rm(outputDirectory, { recursive: true });
  }
});
