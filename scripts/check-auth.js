// Auth takeover check: node scripts/check-auth.js
// Boots a throwaway copy of the app, so the real data/ is never written.
const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

const root = path.join(__dirname, "..");
const modules = path.join(root, "node_modules");
const bcrypt = require(path.join(modules, "bcrypt"));
const jwt = require(path.join(modules, "jsonwebtoken"));

const copy = fs.mkdtempSync(path.join(os.tmpdir(), "qr-auth-check-"));
for (const entry of ["server.js", "package.json", "lib", "controllers", "routes", "public"]) {
  fs.cpSync(path.join(root, entry), path.join(copy, entry), { recursive: true });
}

// Seed an admin the way an earlier run with no ADMIN_PASSWORD would have left it.
const usersPath = path.join(copy, "data", "users.json");
fs.mkdirSync(path.dirname(usersPath));
fs.writeFileSync(usersPath, JSON.stringify([
  { id: "user-seed", username: "admin", passwordHash: bcrypt.hashSync("abc123456789", 10), role: "admin", createdAt: new Date().toISOString() }
]));

const port = 3999;
const base = `http://localhost:${port}/api/auth`;
const env = { ...process.env, PORT: String(port), NODE_PATH: modules };
for (const key of ["NODE_ENV", "JWT_SECRET", "ADMIN_USERNAME", "ADMIN_PASSWORD", "PERSISTENCE_MODE"]) {
  delete env[key];
}

const post = (route, body) =>
  fetch(base + route, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

async function waitForServer(server) {
  for (let i = 0; i < 100; i += 1) {
    assert.strictEqual(server.exitCode, null, "server exited during startup");
    try {
      await fetch(`${base}/me`);
      return;
    } catch (_err) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error("server did not start");
}

async function main() {
  const server = spawn(process.execPath, ["server.js"], { cwd: copy, env, stdio: ["ignore", "ignore", "inherit"] });
  let failed = 0;
  const check = async (name, fn) => {
    try {
      await fn();
      console.log(`PASS ${name}`);
    } catch (err) {
      failed += 1;
      console.log(`FAIL ${name}: ${err.message}`);
    }
  };

  try {
    await waitForServer(server);

    await check("unauthenticated reset request yields no token", async () => {
      const res = await post("/reset/request", { username: "admin" });
      const body = await res.text();
      assert.ok(!body.includes("resetToken"), `got ${res.status} ${body}`);
      assert.ok(!fs.readFileSync(usersPath, "utf-8").includes("resetToken"), "token was stored");
    });

    await check("default admin password is rejected", async () => {
      const res = await post("/login", { username: "admin", password: "abc123456789" });
      assert.strictEqual(res.status, 401);
    });

    await check("JWT signed with the default secret is rejected", async () => {
      const forged = jwt.sign({ sub: "user-seed" }, "dev-only-secret-change-in-production");
      const res = await fetch(`${base}/me`, { headers: { Authorization: `Bearer ${forged}` } });
      assert.strictEqual(res.status, 401);
    });

    await check("register and login still work", async () => {
      const creds = { username: "checkuser", password: "check-password-1" };
      assert.strictEqual((await post("/register", creds)).status, 201);
      const { token } = await (await post("/login", creds)).json();
      const res = await fetch(`${base}/me`, { headers: { Authorization: `Bearer ${token}` } });
      assert.strictEqual(res.status, 200);
    });

    // Production must still refuse to start without the secrets.
    await check("production startup requires JWT_SECRET and ADMIN_PASSWORD", async () => {
      const { buildConfig, validateConfig } = require(path.join(root, "lib", "config"));
      delete process.env.JWT_SECRET;
      delete process.env.ADMIN_PASSWORD;
      process.env.NODE_ENV = "production";
      const errors = validateConfig(buildConfig()).join("\n");
      assert.match(errors, /JWT_SECRET/);
      assert.match(errors, /ADMIN_PASSWORD/);
    });
  } finally {
    if (server.exitCode === null) {
      server.kill();
      await new Promise((resolve) => server.once("exit", resolve));
    }
    fs.rmSync(copy, { recursive: true, force: true });
  }

  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
