const { execSync } = require("child_process");
const port = process.argv[2] || "5000";

function run(command, options = {}) {
  return execSync(command, { encoding: "utf8", timeout: 5000, ...options });
}

function getPidsOnPort(p) {
  try {
    const out = run(`netstat -ano | findstr :${p}`);
    const pids = new Set();
    for (const line of out.trim().split("\n").filter(l => l.includes("LISTENING"))) {
      const pid = line.trim().split(/\s+/).pop();
      if (pid && pid !== "0") pids.add(pid);
    }
    return [...pids];
  } catch (e) {
    return [];
  }
}

function getWindowsProcesses() {
  try {
    const command = [
      "Get-CimInstance Win32_Process",
      "| Select-Object ProcessId,ParentProcessId,Name,CommandLine",
      "| ConvertTo-Json -Compress",
    ].join(" ");
    const out = run(`powershell -NoProfile -Command "${command}"`, { timeout: 10000 });
    if (!out.trim()) return [];
    const parsed = JSON.parse(out);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch (e) {
    return [];
  }
}

function getAncestorPids(processes, pid) {
  const byPid = new Map(processes.map((p) => [String(p.ProcessId), p]));
  const ancestors = new Set();
  let current = byPid.get(String(pid));

  while (current && current.ParentProcessId) {
    const parentPid = String(current.ParentProcessId);
    if (ancestors.has(parentPid)) break;
    ancestors.add(parentPid);
    current = byPid.get(parentPid);
  }

  return ancestors;
}

function isProjectBackendWrapper(processInfo) {
  const commandLine = String(processInfo.CommandLine || "").toLowerCase();
  return (
    commandLine.includes("nodemon server.js") ||
    commandLine.includes("nodemon server/server.js") ||
    commandLine.includes("node server/server.js") ||
    commandLine.includes("node scripts/kill-port.js && nodemon server.js") ||
    commandLine.includes("node server/scripts/kill-port.js && nodemon server/server.js")
  );
}

function killStaleBackendWrappers() {
  const processes = getWindowsProcesses();
  const currentTree = getAncestorPids(processes, process.pid);
  currentTree.add(String(process.pid));

  const stalePids = processes
    .filter((p) => !currentTree.has(String(p.ProcessId)))
    .filter(isProjectBackendWrapper)
    .map((p) => String(p.ProcessId));

  for (const pid of stalePids) {
    killPid(pid);
  }
}

function killPid(pid) {
  try {
    run(`taskkill /F /T /PID ${pid}`, { timeout: 10000 });
    return true;
  } catch (e) {
    return false;
  }
}

killStaleBackendWrappers();

// Kill all PIDs on port, retry up to 5 times with delay
for (let attempt = 0; attempt < 5; attempt++) {
  const pids = getPidsOnPort(port);
  if (pids.length === 0) {
    if (attempt > 0) console.log(`Port ${port} is now free`);
    process.exit(0);
  }
  for (const pid of pids) {
    killPid(pid);
  }
  // Wait for OS to release the port
  if (getPidsOnPort(port).length > 0) {
    run(`ping -n 2 127.0.0.1 > nul`);
  }
}

const remaining = getPidsOnPort(port);
if (remaining.length > 0) {
  console.error(`Could not free port ${port}. PIDs still listening: ${remaining.join(", ")}`);
  process.exit(1);
}
