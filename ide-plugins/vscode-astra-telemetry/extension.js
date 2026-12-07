const vscode = require('vscode');
const http = require('http');

function fetchJson(urlStr, timeoutMs = 1200) {
  return new Promise((resolve, reject) => {
    const req = http.get(urlStr, { timeout: timeoutMs }, (res) => {
      let raw = '';
      res.on('data', (chunk) => (raw += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(raw) });
        } catch (err) {
          reject(new Error(`Non-JSON (${res.statusCode}) from ${urlStr}`));
        }
      });
    });
    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`Timeout calling ${urlStr}`));
    });
    req.on('error', reject);
  });
}

function postJson(urlStr, payload, timeoutMs = 1500) {
  return new Promise((resolve, reject) => {
    const body = Buffer.from(JSON.stringify(payload));
    const u = new URL(urlStr);
    const req = http.request(
      {
        hostname: u.hostname,
        port: u.port,
        path: u.pathname + u.search,
        method: 'POST',
        timeout: timeoutMs,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': body.length
        }
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => resolve({ status: res.statusCode, body: raw }));
      }
    );
    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`POST timeout to ${urlStr}`));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function getDiagnosticsSummary() {
  let errors = 0;
  let warnings = 0;
  for (const [, diags] of vscode.languages.getDiagnostics()) {
    for (const d of diags) {
      if (d.severity === vscode.DiagnosticSeverity.Error) errors += 1;
      else if (d.severity === vscode.DiagnosticSeverity.Warning) warnings += 1;
    }
  }
  return { errors, warnings };
}

function getActiveContext() {
  const ed = vscode.window.activeTextEditor;
  const diag = getDiagnosticsSummary();
  if (!ed) {
    return { activeFile: null, line: 0, character: 0, languageId: null, selectedText: '', diagnostics: diag };
  }
  const pos = ed.selection.active;
  const sel = ed.document.getText(ed.selection);
  return {
    activeFile: vscode.workspace.asRelativePath(ed.document.uri),
    line: pos.line + 1,
    character: pos.character + 1,
    languageId: ed.document.languageId,
    selectedText: sel.slice(0, 500),
    diagnostics: diag
  };
}

function activate(context) {
  const statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusItem.command = 'astraTelemetry.inspectTelemetry';
  statusItem.text = '$(pulse) Astra: init';
  statusItem.show();
  context.subscriptions.push(statusItem);

  let latestSnapshot = { mesh: null, context: getActiveContext(), error: null };

  async function refresh() {
    const cfg = vscode.workspace.getConfiguration('astraTelemetry');
    const baseUrl = cfg.get('baseUrl', 'http://127.0.0.1:8321');
    const ctx = getActiveContext();
    latestSnapshot.context = ctx;
    try {
      const res = await fetchJson(`${baseUrl}/api/heal`);
      latestSnapshot.mesh = res.data;
      latestSnapshot.error = null;
      const loc = ctx.activeFile ? `${ctx.activeFile}:${ctx.line}` : 'no-file';
      statusItem.text = `$(pulse) ${loc} | E:${ctx.diagnostics.errors} W:${ctx.diagnostics.warnings} | ${res.status}`;
    } catch (err) {
      latestSnapshot.error = err.message;
      const loc = ctx.activeFile ? `${ctx.activeFile}:${ctx.line}` : 'no-file';
      statusItem.text = `$(warning) ${loc} | E:${ctx.diagnostics.errors} W:${ctx.diagnostics.warnings} | offline`;
    }
  }

  context.subscriptions.push(
    vscode.commands.registerCommand('astraTelemetry.pushContext', async () => {
      const cfg = vscode.workspace.getConfiguration('astraTelemetry');
      const baseUrl = cfg.get('baseUrl', 'http://127.0.0.1:8321');
      const ctx = getActiveContext();
      try {
        const res = await postJson(`${baseUrl}/api/ide_context`, {
          ide: 'vscode',
          context: ctx
        });
        vscode.window.showInformationMessage(`Astra pushed IDE context (HTTP ${res.status})`);
      } catch (err) {
        vscode.window.showWarningMessage(`Astra context push failed: ${err.message}`);
      }
    }),
    vscode.commands.registerCommand('astraTelemetry.inspectTelemetry', async () => {
      await refresh();
      const doc = await vscode.workspace.openTextDocument({
        content: JSON.stringify(latestSnapshot, null, 2),
        language: 'json'
      });
      await vscode.window.showTextDocument(doc, { preview: true });
    }),
    vscode.window.onDidChangeActiveTextEditor(() => refresh()),
    vscode.window.onDidChangeTextEditorSelection(() => refresh()),
    vscode.languages.onDidChangeDiagnostics(() => refresh())
  );

  const pollMs = Math.max(2000, vscode.workspace.getConfiguration('astraTelemetry').get('pollMs', 5000));
  const timer = setInterval(refresh, pollMs);
  context.subscriptions.push({ dispose: () => clearInterval(timer) });
  refresh();
}

function deactivate() {}

module.exports = { activate, deactivate };
