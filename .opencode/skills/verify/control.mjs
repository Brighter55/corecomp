#!/usr/bin/env node
/**
 * Launch, inspect, drive, and clean up an isolated CoreComp verification stack.
 *
 *   node .opencode/skills/verify/control.mjs launch
 *   node .opencode/skills/verify/control.mjs doctor
 *   node .opencode/skills/verify/control.mjs drive .opencode/skills/verify/journeys/portfolio-stealth.mjs
 *   node .opencode/skills/verify/control.mjs cleanup
 *
 * The stack runs MOCK=True on its own ports (API 8010, app 4183) and its own
 * Redis DB (3). It seeds a dedicated verify@corecomp.test user in the local
 * Postgres database and restores it on every launch and cleanup.
 */
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");
const CLIENT_DIR = path.join(ROOT, "client");
const SERVER_DIR = path.join(ROOT, "server");
const DJANGO_DIR = path.join(SERVER_DIR, "corecomp");
const WORK_DIR = path.join(ROOT, ".audit", "verify");
const ARTIFACTS_DIR = path.join(WORK_DIR, "artifacts");
const STATE_FILE = path.join(WORK_DIR, "run.json");
const VERIFY_BUILD = "dist-verify";
const VITE_BIN = path.join(CLIENT_DIR, "node_modules", "vite", "bin", "vite.js");
const SEED_SCRIPT = path.join(HERE, "seed_portfolio.py");

const API_PORT = 8010;
const APP_PORT = 4183;
const API_ORIGIN = `http://localhost:${API_PORT}`;
const APP_ORIGIN = `http://localhost:${APP_PORT}`;
const EMAIL = "verify@corecomp.test";
const DATABASE_URL =
  process.env.CORECOMP_VERIFY_DATABASE_URL ??
  "postgresql://corecomp:corecomp@localhost:5432/corecomp";
const REDIS_URL =
  process.env.CORECOMP_VERIFY_REDIS_URL ?? "redis://localhost:6379/3";

function pythonExe() {
  if (process.env.CORECOMP_PYTHON) return process.env.CORECOMP_PYTHON;
  const inVenv = ["Scripts/python.exe", "bin/python"];
  for (const rel of [".venv", "venv"]) {
    for (const exe of inVenv) {
      const candidate = path.join(SERVER_DIR, rel, exe);
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  try {
    const out = execFileSync("pipenv", ["--venv"], {
      cwd: SERVER_DIR,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      shell: process.platform === "win32",
    });
    for (const line of out.trim().split(/\r?\n/).reverse()) {
      const dir = line.trim();
      if (!dir || !fs.existsSync(dir)) continue;
      for (const exe of inVenv) {
        const candidate = path.join(dir, exe);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  } catch {
    // fall through
  }
  return process.platform === "win32" ? "python" : "python3";
}

const PYTHON = pythonExe();

const VERIFY_ENV = {
  ...process.env,
  DJANGO_SECRET_KEY: "verify-only-not-a-real-secret-padded-to-32-bytes",
  DEBUG: "False",
  ALLOWED_HOSTS: "localhost,127.0.0.1",
  DATABASE_URL,
  REDIS_CACHE_LOCATION: REDIS_URL,
  MOCK: "True",
  FRONTEND_BASE_URL: APP_ORIGIN,
  CORS_ALLOWED_ORIGINS: APP_ORIGIN,
  CSRF_TRUSTED_ORIGINS: APP_ORIGIN,
  CSRF_COOKIE_DOMAIN: "localhost",
  AUTH_COOKIE_SECURE: "False",
  CSRF_COOKIE_SECURE: "False",
  AUTH_COOKIE_SAMESITE: "Lax",
  CSRF_COOKIE_SAMESITE: "Lax",
  AUTH_COOKIE_DOMAIN: "None",
  GOOGLE_CLIENT_ID: "verify-placeholder.apps.googleusercontent.com",
  VITE_GOOGLE_CLIENT_ID: "verify-placeholder.apps.googleusercontent.com",
  VITE_LOGO_DEV_PUBLISHABLE_KEY: "pk_verify_placeholder",
  VITE_BACKEND_BASE_URL: API_ORIGIN,
  PYTHONIOENCODING: "utf-8",
  FORCE_COLOR: "0",
};

function mkdirp(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function readState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
  } catch {
    return null;
  }
}

function writeState(state) {
  mkdirp(WORK_DIR);
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

function runSync(cmd, args, options = {}) {
  try {
    return execFileSync(cmd, args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      ...options,
    });
  } catch (error) {
    const out = error.stdout ? `\nstdout:\n${error.stdout}` : "";
    const err = error.stderr ? `\nstderr:\n${error.stderr}` : "";
    throw new Error(
      `Command failed: ${cmd} ${args.join(" ")}${out}${err}\n${error.message}`,
    );
  }
}

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    const done = (value) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(value);
    };
    socket.setTimeout(600);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
  });
}

async function waitForPort(port, open, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await isPortOpen(port)) === open) return;
    await sleep(300);
  }
  throw new Error(`Timed out waiting for port ${port} to be ${open ? "open" : "closed"}`);
}

async function waitForHttp(url, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  let last = "";
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
      if (response.status === 200) return;
      last = `HTTP ${response.status}`;
    } catch (error) {
      last = error.message;
    }
    await sleep(400);
  }
  throw new Error(`Timed out waiting for ${url} (${last})`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isAlive(pid) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function commandLine(pid) {
  if (!pid || !isAlive(pid)) return "";
  try {
    if (process.platform === "win32") {
      return runSync(
        "powershell.exe",
        [
          "-NoProfile",
          "-Command",
          `(Get-CimInstance Win32_Process -Filter "ProcessId = ${pid}" -ErrorAction SilentlyContinue).CommandLine`,
        ],
      ).trim();
    }
    return runSync("ps", ["-p", String(pid), "-o", "args="]).trim();
  } catch {
    return "";
  }
}

function pidSpeaksFor(pid, expected) {
  const cmd = commandLine(pid);
  return Boolean(cmd) && expected.every((part) => cmd.includes(part));
}

function stopPid(pid, expected) {
  if (!pid || !isAlive(pid)) return `pid ${pid}: not running`;
  if (!pidSpeaksFor(pid, expected)) {
    return `pid ${pid}: SKIPPED (command line was not this verification process)`;
  }
  if (process.platform === "win32") {
    execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    process.kill(pid, "SIGTERM");
  }
  return `pid ${pid}: stopped`;
}

function ensureRedis() {
  return isPortOpen(6379).then(async (open) => {
    if (open) return;
    try {
      runSync("docker", ["compose", "up", "-d"], { cwd: SERVER_DIR });
    } catch (error) {
      throw new Error(
        `Redis is not reachable at localhost:6379 and docker compose up -d failed. ` +
          `Start Docker Desktop and retry.\n${error.message}`,
      );
    }
    await waitForPort(6379, true, 30000);
  });
}

async function ensureServices() {
  await ensureRedis();
  if (!(await isPortOpen(5432))) {
    throw new Error(
      "Postgres is not reachable at localhost:5432. Start the postgresql-x64-17 service and retry.",
    );
  }
}

async function launch() {
  mkdirp(ARTIFACTS_DIR);
  const existing = readState();
  if (existing) {
    const healthy = await checkHealth(existing);
    if (healthy.ok) {
      console.log(`Already running (runId ${existing.runId}).`);
      printUrls(existing);
      return;
    }
    console.log("Found a stale verification state; cleaning it up before launching.");
    await cleanup({ quiet: true });
  }

  for (const [name, port] of [
    ["API", API_PORT],
    ["app", APP_PORT],
  ]) {
    if (await isPortOpen(port)) {
      throw new Error(
        `Port ${port} (${name}) is already in use by another process. ` +
          `Refusing to touch it. Stop it or set the verification port in control.mjs.`,
      );
    }
  }

  await ensureServices();
  if (!fs.existsSync(VITE_BIN)) {
    throw new Error(`Vite not found at ${VITE_BIN}. Run npm install in client/.`);
  }

  const runId = new Date().toISOString().replace(/[:.]/g, "-");
  const runDir = path.join(ARTIFACTS_DIR, runId);
  const logsDir = path.join(runDir, "logs");
  mkdirp(logsDir);

  console.log("Building the verification frontend bundle...");
  runSync(
    process.execPath,
    [VITE_BIN, "build", "--outDir", VERIFY_BUILD, "--emptyOutDir"],
    { cwd: CLIENT_DIR, env: VERIFY_ENV, timeout: 240000 },
  );

  console.log("Migrating, flushing Redis DB 3, and seeding symbols...");
  const prepOut = runSync(PYTHON, ["manage.py", "e2e_prepare"], {
    cwd: DJANGO_DIR,
    env: VERIFY_ENV,
    timeout: 120000,
  }).trim();
  if (prepOut) console.log(prepOut);

  console.log("Seeding the verification portfolio account...");
  const seedOut = runSync(
    PYTHON,
    [SEED_SCRIPT, "--reset", "--email", EMAIL],
    { cwd: ROOT, env: VERIFY_ENV, timeout: 60000 },
  ).trim();
  console.log(seedOut);

  const apiLog = path.join(logsDir, "api.log");
  const appLog = path.join(logsDir, "app.log");
  const apiFd = fs.openSync(apiLog, "a");
  const appFd = fs.openSync(appLog, "a");

  const api = spawn(
    PYTHON,
    ["manage.py", "runserver", "--noreload", String(API_PORT)],
    {
      cwd: DJANGO_DIR,
      env: VERIFY_ENV,
      detached: true,
      stdio: ["ignore", apiFd, apiFd],
      windowsHide: true,
    },
  );
  const app = spawn(
    process.execPath,
    [
      VITE_BIN,
      "preview",
      "--outDir",
      VERIFY_BUILD,
      "--port",
      String(APP_PORT),
      "--strictPort",
    ],
    {
      cwd: CLIENT_DIR,
      env: VERIFY_ENV,
      detached: true,
      stdio: ["ignore", appFd, appFd],
      windowsHide: true,
    },
  );
  fs.closeSync(apiFd);
  fs.closeSync(appFd);
  api.unref();
  app.unref();

  const state = {
    runId,
    startedAt: new Date().toISOString(),
    apiOrigin: API_ORIGIN,
    appOrigin: APP_ORIGIN,
    apiPort: API_PORT,
    appPort: APP_PORT,
    apiPid: api.pid,
    appPid: app.pid,
    python: PYTHON,
    email: EMAIL,
    artifactDir: runDir,
    logs: { api: apiLog, app: appLog },
  };
  writeState(state);

  try {
    await Promise.all([
      waitForHttp(`${API_ORIGIN}/admin/login/`, 60000),
      waitForHttp(`${APP_ORIGIN}/`, 60000),
    ]);
  } catch (error) {
    console.error("Verification stack failed to become ready.");
    console.error(`API log: ${apiLog}\nApp log: ${appLog}`);
    for (const log of [apiLog, appLog]) {
      try {
        console.error(`--- ${path.basename(log)} ---\n${fs.readFileSync(log, "utf8")}`);
      } catch {
        // ignore
      }
    }
    await cleanup({ quiet: true });
    throw error;
  }

  console.log(`Verification stack ready (runId ${runId}).`);
  printUrls(state);
}

function printUrls(state) {
  console.log(`  Backend:  ${state.apiOrigin}`);
  console.log(`  Frontend: ${state.appOrigin}`);
  console.log(`  Artifacts: ${state.artifactDir}`);
}

async function checkHealth(state) {
  const lines = [];
  let ok = true;
  const check = (name, pass, detail) => {
    lines.push(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `: ${detail}` : ""}`);
    if (!pass) ok = false;
  };

  if (!state) {
    return { ok: false, lines: ["FAIL  state: no verification run. Run launch first."] };
  }

  check(
    "backend process",
    isAlive(state.apiPid) &&
      pidSpeaksFor(state.apiPid, ["runserver", String(state.apiPort)]),
    `pid ${state.apiPid}`,
  );
  check(
    "frontend process",
    isAlive(state.appPid) &&
      pidSpeaksFor(state.appPid, ["vite", "preview", String(state.appPort)]),
    `pid ${state.appPid}`,
  );

  try {
    const response = await fetch(`${state.apiOrigin}/admin/login/`, {
      signal: AbortSignal.timeout(3000),
    });
    check("backend HTTP", response.status === 200, `${response.status} /admin/login/`);
  } catch (error) {
    check("backend HTTP", false, error.message);
  }

  try {
    const response = await fetch(`${state.appOrigin}/`, {
      signal: AbortSignal.timeout(3000),
    });
    check("frontend HTTP", response.status === 200, `${response.status} /`);
  } catch (error) {
    check("frontend HTTP", false, error.message);
  }

  check("redis port", await isPortOpen(6379), "localhost:6379");

  try {
    const raw = runSync(PYTHON, [SEED_SCRIPT, "--check", "--email", state.email], {
      cwd: ROOT,
      env: VERIFY_ENV,
      timeout: 30000,
    }).trim();
    const info = JSON.parse(raw);
    check(
      "portfolio seed",
      info.exists && info.transactions >= 2,
      `${info.transactions} transactions for ${state.email}`,
    );
  } catch (error) {
    check("portfolio seed", false, error.message.split("\n")[0]);
  }

  return { ok, lines };
}

async function doctor() {
  const state = readState();
  const result = await checkHealth(state);
  for (const line of result.lines) console.log(line);
  if (result.ok) {
    console.log(`doctor: healthy at ${state.appOrigin} (runId ${state.runId})`);
  } else {
    console.log("doctor: unhealthy. Fix the failures above before driving the app.");
    process.exitCode = 1;
  }
  return result;
}

async function drive(journeyArg) {
  if (!journeyArg) throw new Error("Usage: control.mjs drive <journey.mjs>");
  const state = readState();
  const health = await checkHealth(state);
  if (!health.ok) {
    for (const line of health.lines) console.log(line);
    throw new Error("Verification stack is unhealthy. Run launch or fix doctor failures first.");
  }

  let journeyPath = path.resolve(process.cwd(), journeyArg);
  if (!fs.existsSync(journeyPath)) {
    journeyPath = path.resolve(HERE, journeyArg);
  }
  if (!fs.existsSync(journeyPath)) {
    throw new Error(`Journey not found: ${journeyArg}`);
  }

  const playwrightPath = path.join(
    CLIENT_DIR,
    "node_modules",
    "playwright",
    "index.mjs",
  );
  const expectPath = path.join(
    CLIENT_DIR,
    "node_modules",
    "@playwright",
    "test",
    "index.mjs",
  );
  if (!fs.existsSync(playwrightPath)) {
    throw new Error("Playwright is not installed. Run npm install in client/.");
  }
  const { chromium } = await import(pathToFileURL(playwrightPath).href);
  const { expect } = await import(pathToFileURL(expectPath).href);

  const tokenOut = runSync(
    PYTHON,
    [path.join(ROOT, "scripts", "e2e_mint_token.py"), "--email", state.email],
    { cwd: ROOT, env: VERIFY_ENV, timeout: 30000 },
  ).trim();
  const token = JSON.parse(tokenOut).access_token;

  const journeyName = path.basename(journeyPath).replace(/\.[^.]+$/, "");
  const stamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-")
    .slice(0, 19);
  const artifactDir = path.join(ARTIFACTS_DIR, state.runId, `${journeyName}-${stamp}`);
  mkdirp(artifactDir);

  const startedAt = new Date().toISOString();
  const browser = await chromium.launch({ headless: process.env.VERIFY_HEADED !== "1" });
  const contexts = [];
  const pageErrors = [];
  const consoleErrors = [];
  const artifacts = [];

  async function newPage({ authenticated = true, localStorage = {} } = {}) {
    const context = await browser.newContext({
      baseURL: state.appOrigin,
      viewport: { width: 1440, height: 1000 },
    });
    contexts.push(context);
    if (authenticated) {
      await context.addCookies([
        {
          name: "access_token",
          value: token,
          domain: "localhost",
          path: "/",
          httpOnly: true,
          secure: false,
          sameSite: "Lax",
        },
        {
          name: "csrftoken",
          value: "A".repeat(32),
          domain: "localhost",
          path: "/",
          httpOnly: false,
          secure: false,
          sameSite: "Lax",
        },
      ]);
    }
    const entries = Object.entries(localStorage);
    if (entries.length) {
      await context.addInitScript((pairs) => {
        for (const [key, value] of pairs) localStorage.setItem(key, value);
      }, entries);
    }
    const page = await context.newPage();
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    return page;
  }

  const page = await newPage({ authenticated: true });

  async function shoot(name, target = page) {
    const file = path.join(artifactDir, `${name}.png`);
    await target.screenshot({ path: file, fullPage: true });
    artifacts.push(file);
    return file;
  }

  async function snapshot(name, target = page) {
    const file = path.join(artifactDir, `${name}.aria.txt`);
    const text = await target.locator("body").ariaSnapshot();
    fs.writeFileSync(file, text);
    artifacts.push(file);
    return file;
  }

  let result;
  let failure = null;
  try {
    const mod = await import(pathToFileURL(journeyPath).href);
    result = await mod.default({
      page,
      newPage,
      browser,
      expect,
      shoot,
      snapshot,
      artifacts: artifactDir,
      baseURL: state.appOrigin,
      apiOrigin: state.apiOrigin,
      email: state.email,
    });
  } catch (error) {
    failure = error;
    try {
      await shoot("failure");
    } catch {
      // ignore screenshot failure
    }
  } finally {
    for (const context of contexts) {
      try {
        await context.close();
      } catch {
        // ignore
      }
    }
    try {
      await browser.close();
    } catch {
      // ignore
    }
  }

  const summary = {
    journey: journeyName,
    runId: state.runId,
    appOrigin: state.appOrigin,
    artifactDir,
    startedAt,
    finishedAt: new Date().toISOString(),
    ok: failure === null,
    result: result ?? null,
    error: failure ? String(failure.stack || failure) : null,
    pageErrors,
    consoleErrors,
    artifacts,
  };
  const resultFile = path.join(artifactDir, "result.json");
  fs.writeFileSync(resultFile, JSON.stringify(summary, null, 2));
  console.log(`Artifacts: ${artifactDir}`);
  console.log(`Result:    ${resultFile}`);
  if (failure) {
    throw failure;
  }
  if (pageErrors.length || consoleErrors.length) {
    console.log(`Page errors: ${pageErrors.length}, console errors: ${consoleErrors.length}`);
  }
  console.log(`Journey "${journeyName}" passed.`);
}

async function cleanup({ quiet = false } = {}) {
  const say = (message) => {
    if (!quiet) console.log(message);
  };
  const state = readState();
  if (state) {
    say(stopPid(state.apiPid, ["runserver", String(state.apiPort)]));
    say(stopPid(state.appPid, ["vite", "preview", String(state.appPort)]));
    try {
      fs.rmSync(STATE_FILE, { force: true });
    } catch {
      // ignore
    }
  } else {
    say("No verification state file; nothing to stop.");
  }

  try {
    const out = runSync(PYTHON, [SEED_SCRIPT, "--clear", "--email", EMAIL], {
      cwd: ROOT,
      env: VERIFY_ENV,
      timeout: 30000,
    }).trim();
    say(out);
  } catch (error) {
    say(`Could not clear verification account: ${error.message.split("\n")[0]}`);
  }

  try {
    fs.rmSync(path.join(CLIENT_DIR, VERIFY_BUILD), { recursive: true, force: true });
  } catch {
    // ignore
  }
  say(`Cleanup complete. Evidence kept under ${ARTIFACTS_DIR}`);
}

const command = process.argv[2];
try {
  if (command === "launch") {
    await launch();
  } else if (command === "doctor") {
    await doctor();
  } else if (command === "drive") {
    await drive(process.argv[3]);
  } else if (command === "cleanup") {
    await cleanup();
  } else {
    console.log(
      "Usage: node .opencode/skills/verify/control.mjs <launch|doctor|drive <journey>|cleanup>",
    );
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error.message || error);
  process.exitCode = 1;
}
