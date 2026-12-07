import { spawn } from "node:child_process";

const pageUrl = "http://127.0.0.1:3175/skills";
const healthCheckUrls = [pageUrl, "http://127.0.0.1:3001/api/skills"];
const readyTimeoutMs = 60_000;
const pollIntervalMs = 500;
const pnpmCommand = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

let devProcess = null;
let isStopping = false;

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    if (!isStopping && devProcess) {
      isStopping = true;
      devProcess.kill(signal);
    }
  });
}

void start();

async function start() {
  if (await servicesAreReady()) {
    console.log("前后端已在运行，正在打开技能管理页面。");
    openBrowser(pageUrl);
    return;
  }

  devProcess = spawn(pnpmCommand, ["dev"], {
    cwd: process.cwd(),
    stdio: "inherit"
  });

  devProcess.once("exit", (code, signal) => {
    if (signal) {
      process.exitCode = 1;
      return;
    }

    process.exitCode = code ?? 1;
  });

  await openWhenReady();
}

async function openWhenReady() {
  const deadline = Date.now() + readyTimeoutMs;

  while (Date.now() < deadline && isDevelopmentServerRunning()) {
    if (await servicesAreReady()) {
      console.log("前后端已就绪，正在打开技能管理页面。");
      openBrowser(pageUrl);
      return;
    }

    await delay(pollIntervalMs);
  }

  if (isDevelopmentServerRunning()) {
    console.error("前后端未在 60 秒内就绪；请检查上方启动日志。");
  }
}

async function servicesAreReady() {
  const checks = await Promise.all(healthCheckUrls.map(isReady));
  return checks.every(Boolean);
}

function isDevelopmentServerRunning() {
  return devProcess?.exitCode === null;
}

async function isReady(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(750) });
    return response.ok;
  } catch {
    return false;
  }
}

function openBrowser(url) {
  const command = getBrowserCommand(url);

  if (!command) {
    console.log(`服务已就绪，请在浏览器打开 ${url}`);
    return;
  }

  const browserProcess = spawn(command.executable, command.args, {
    detached: true,
    stdio: "ignore"
  });

  browserProcess.unref();
}

function getBrowserCommand(url) {
  if (process.platform === "darwin") {
    return { executable: "open", args: [url] };
  }

  if (process.platform === "win32") {
    return { executable: "cmd", args: ["/c", "start", "", url] };
  }

  if (process.platform === "linux") {
    return { executable: "xdg-open", args: [url] };
  }

  return null;
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
