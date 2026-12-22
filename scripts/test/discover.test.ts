import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

const ROOT = join(import.meta.dir, "../..");

/** Run the real discover script against the fake API and an empty database. */
async function discover(args: string[], env: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), "curated-"));
  const proc = Bun.spawn(
    [
      "bun", "--preload", "./scripts/test/fake-api.ts", "scripts/discover-cafes.ts",
      "--area", "Kotabaru", "--pages", "1", "--output", join(dir, "report"), ...args,
    ],
    {
      cwd: ROOT,
      env: { PATH: process.env.PATH!, GOOGLE_PLACES_API_KEY: "test-key", DB_PATH: join(dir, "test.db"), ...env },
      stderr: "inherit",
    }
  );
  const out = await new Response(proc.stdout).text();
  expect(await proc.exited).toBe(0);
  return {
    out,
    db: join(dir, "test.db"),
    sent: JSON.parse(out.match(/SENT (.*)/)![1]) as Record<string, number>,
    report: JSON.parse(readFileSync(join(dir, "report.json"), "utf-8")),
  };
}

test("dry run reports exactly the requests it sent", async () => {
  const { report, sent } = await discover(["--dry-run", "--no-llm"]);
  expect(report.apiCalls).toEqual(sent);
});

test("the count includes retries", async () => {
  const { report, sent, out } = await discover(["--dry-run", "--no-llm"], { FAKE_FAIL_FIRST: "1" });
  expect(report.apiCalls).toEqual(sent);
  const total = Object.values(sent).reduce((a, b) => a + b, 0);
  expect(out).toContain(`API calls:       ${total} `);
});

test("the count includes OpenAI, and boolean LLM values are understood", async () => {
  const { report, sent } = await discover(["--dry-run"], { OPENAI_API_KEY: "test-key" });
  expect(sent.openai).toBeGreaterThan(0);
  expect(report.apiCalls).toEqual(sent);
  expect(report.candidates[0].prayerRoom.status).toBe("onsite");
});

test("a cafe listed twice is inserted once, thin evidence is not inserted, and no API key is stored", async () => {
  const { db, report } = await discover(["--no-llm"]);
  const rows = new Database(db, { readonly: true }).query("SELECT * FROM places").all() as Array<{ name: string }>;
  expect(rows).toHaveLength(1);
  expect(rows[0].name).toStartWith("Zebra");
  expect(report.rejected.duplicateInRun).toBe(1);
  expect(report.candidates.find((c: { name: string }) => c.name === "Thin Evidence").verdict).toBe("unknown");
  expect(JSON.stringify(rows)).not.toContain("test-key");
});
