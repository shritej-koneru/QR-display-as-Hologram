// Rate limit spoofing check: node scripts/check-rate-limit.js
// Boots a throwaway copy of the app, so the real data/ is never written.
const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

const root = path.join(__dirname, "..");
const port = 3998;

async function startServer(copy, extraEnv) {
  const env = { ...process.env, PORT: String(port), NODE_PATH: path.join(root, "node_modules"), ...extraEnv };
  for (const key of ["NODE_ENV", "JWT_SECRET", "ADMIN_USERNAME", "ADMIN_PASSWORD", "PERSISTENCE_MODE", "RENDER", "TRUST_PROXY_HOPS"]) {
    if (!(key in extraEnv)) delete env[key];
  }
  const server = spawn(process.execPath, ["server.js"], { cwd: copy, env, stdio: ["ignore", "pipe", "pipe"] });
  server.output = "";
  for (const stream of [server.stdout, server.stderr]) {
    stream.on("data", (chunk) => (server.output += chunk));
  }
  for (let i = 0; i < 100; i += 1) {
    assert.strictEqual(server.exitCode, null, `server exited during startup\n${server.output}`);
    try {
      await fetch(`http://localhost:${port}/api/auth/me`);
      return server;
    } catch (_err) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  server.kill();
  throw new Error("server did not start");
}

// Sends `count` bad logins and returns the status codes. authLimiter allows 20.
async function attempts(count, forwardedFor) {
  const statuses = [];
  for (let i = 0; i < count; i += 1) {
    const res = await fetch(`http://localhost:${port}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Forwarded-For": forwardedFor(i) },
      body: JSON.stringify({ username: "nobody", password: "wrong-password-1" })
    });
    statuses.push(res.status);
  }
  return statuses;
}

async function main() {
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), "qr-limit-check-"));
  for (const entry of ["server.js", "package.json", "lib", "controllers", "routes", "public"]) {
    fs.cpSync(path.join(root, entry), path.join(copy, entry), { recursive: true });
  }

  let failed = 0;
  const check = async (name, extraEnv, fn) => {
    const server = await startServer(copy, extraEnv);
    try {
      await fn().finally(() => assert.ok(!server.output.includes("ERR_ERL_"), `express-rate-limit warned: ${server.output.match(/ERR_ERL_\w+/)}`));
      console.log(`PASS ${name}`);
    } catch (err) {
      failed += 1;
      console.log(`FAIL ${name}: ${err.message}`);
    } finally {
      if (server.exitCode === null) {
        server.kill();
        await new Promise((resolve) => server.once("exit", resolve));
      }
    }
  };

  try {
    await check("direct run: spoofed X-Forwarded-For does not reset the limit", {}, async () => {
      const statuses = await attempts(25, (i) => `198.51.100.${i}`);
      assert.deepStrictEqual(statuses.slice(20), [429, 429, 429, 429, 429], `got ${statuses}`);
    });

    // What Node receives on Render: <caller-sent>, <real client>, <Cloudflare>, <Render 10.x>,
    // plus one more proxy as the socket peer (localhost here).
    const render = (client, spoof) => `${spoof}, ${client}, 172.71.0.1, 10.0.0.1`;
    await check("Render chain: limit follows the real client, not the spoofed prefix", { RENDER: "true" }, async () => {
      const statuses = await attempts(25, (i) => render("203.0.113.5", `198.51.100.${i}`));
      assert.deepStrictEqual(statuses.slice(20), [429, 429, 429, 429, 429], `got ${statuses}`);
      const other = await attempts(1, () => render("203.0.113.6", "198.51.100.1"));
      assert.deepStrictEqual(other, [401], "a different client shares the exhausted bucket");
    });
  } finally {
    fs.rmSync(copy, { recursive: true, force: true });
  }

  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
