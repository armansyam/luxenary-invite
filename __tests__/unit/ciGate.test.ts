/**
 * Gerbang CI deploy.sh (scripts/lib-ci-gate.sh): hanya run yang selesai dan sukses yang meloloskan deploy. Keadaan lain,
 * termasuk GitHub tidak terjangkau dan commit tanpa run, harus menahan deploy.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { promisify } from "node:util";
import type { AddressInfo } from "node:net";

const run = promisify(execFile);
const root = path.join(__dirname, "../..");
const SHA = "a".repeat(40);

let server: http.Server;
let base = "";
let reply: { code: number; body: string } = { code: 200, body: "" };
let requested = "";

const runs = (status: string, conclusion: string | null) => ({
  code: 200,
  body: JSON.stringify({ total_count: 1, workflow_runs: [{ id: 1, head_sha: SHA, status, conclusion }] }, null, 2),
});

async function gate(env: Record<string, string> = {}) {
  try {
    const { stdout } = await run("bash", ["-c", `git() { echo "https://github.com/contoh/repo.git"; }; . scripts/lib-ci-gate.sh; require_ci_success ${SHA}`], {
      cwd: root,
      env: { ...process.env, CI_STATUS_API: base, SKIP_CI_CHECK: "", ...env },
    });
    return { ok: true, stdout };
  } catch (err) {
    return { ok: false, stdout: (err as { stdout: string }).stdout };
  }
}

describe("gerbang CI deploy", () => {
  beforeAll(async () => {
    server = http.createServer((req, res) => {
      requested = req.url ?? "";
      res.statusCode = reply.code;
      res.end(reply.body);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

  it("run selesai dan sukses: lolos, dan yang ditanyakan adalah commit itu", async () => {
    reply = runs("completed", "success");
    expect((await gate()).ok).toBe(true);
    expect(requested).toBe(`/repos/contoh/repo/actions/workflows/ci.yml/runs?head_sha=${SHA}&per_page=1`);
  });

  it.each([
    ["gagal", runs("completed", "failure")],
    ["dibatalkan", runs("completed", "cancelled")],
    ["masih berjalan", runs("in_progress", null)],
    ["antre", runs("queued", null)],
    ["commit tanpa run", { code: 200, body: JSON.stringify({ total_count: 0, workflow_runs: [] }, null, 2) }],
    ["API menolak", { code: 403, body: '{"message":"API rate limit exceeded"}' }],
    ["isi bukan JSON", { code: 200, body: "<html></html>" }],
  ])("%s: deploy ditahan", async (_label, response) => {
    reply = response;
    expect((await gate()).ok).toBe(false);
  });

  it("GitHub tidak terjangkau: deploy ditahan", async () => {
    expect((await gate({ CI_STATUS_API: "http://127.0.0.1:1" })).ok).toBe(false);
  });

  it("SKIP_CI_CHECK=1 meloloskan dengan peringatan", async () => {
    reply = runs("completed", "failure");
    const result = await gate({ SKIP_CI_CHECK: "1" });
    expect(result.ok).toBe(true);
    expect(result.stdout).toContain("dilewati");
  });

  it("deploy.sh memeriksa gerbang sebelum npm ci dan mengembalikan kode saat ditahan", () => {
    const source = readFileSync(path.join(root, "deploy.sh"), "utf8");
    const at = source.indexOf("require_ci_success");
    expect(at).toBeGreaterThan(-1);
    expect(at).toBeLessThan(source.indexOf("npm ci gagal!"));
    expect(source.slice(at, at + 500)).toContain('git reset --keep "$PREVIOUS_COMMIT"');
  });
});
