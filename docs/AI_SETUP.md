# Developer AI Setup

Status: **Proposed setup guide**, reviewed against official sources on **2026-12-19**. The repository currently
contains documentation only: no application, agent runtime, dependencies or executable checks are installed here.
Commands below are instructions to run during authorized onboarding, not recorded test results.

This is the shared guide for all three developers and their coding assistants. Start with [AGENTS.md](../AGENTS.md)
and [CONTRIBUTING.md](../CONTRIBUTING.md). Architecture and mode contracts live in
[ARCHITECTURE.md §3.1](ARCHITECTURE.md#31-ai-execution-modes); financial rules remain in
[FINANCIAL_DOMAIN.md](FINANCIAL_DOMAIN.md). Do not implement business features during setup.

## 1. Budget, consent and local configuration

The team API budget is **EUR 0**. Use local inference on existing hardware; do not buy API credits, enable billing,
rent GPUs or depend on promotional cloud credits. Electricity, storage and download bandwidth still use local
resources. BYOK is an optional visitor-owned route, not a team-funded service or a promise of free provider usage.

Before each installation, upgrade, service configuration change or model download, explain its purpose, source,
estimated size and changes, and obtain explicit developer authorization. Approval to inspect the machine does not
authorize installation. Do not execute every code block as a setup script. Never ask anyone to paste a private key
into a coding-assistant conversation.

| Setting | Local value |
| --- | --- |
| Provider / protocol | Ollama / OpenAI-compatible Chat Completions |
| Base URL | `http://localhost:11434/v1` |
| Model | `qwen3.5:4b` or `qwen3.5:9b`, selected after inspection |
| API key field | `ollama` (dummy value, ignored by the local server) |

Ollama implements a [subset of the OpenAI API](https://docs.ollama.com/api/openai-compatibility), including chat,
streaming and tools. API compatibility does not establish that a particular model reliably calls tools.
The dummy value provides no authentication: protect the server with loopback binding and explicit browser origins.

## 2. Inspect the developer's machine first

Run only the commands for the current OS, in the environment where Ollama will run. Record OS/version and CPU
architecture, CPU, GPU and usable GPU memory, total/available RAM, and free space on the actual model-storage disk.
Keep raw hardware output local. Missing commands or denied access mean **unknown**, never zero memory or no GPU.
For WSL, containers and remote IDEs, distinguish host resources and host loopback from the shell's environment.
Check the configured `OLLAMA_MODELS` directory if set. Default model locations are `~/.ollama/models` on macOS,
`%USERPROFILE%\.ollama\models` on Windows and `/usr/share/ollama/.ollama/models` for the standard Linux service
([official storage guidance](https://docs.ollama.com/faq#where-are-models-stored)). Inspect free space there, not only
on the repository disk; do not dump unrelated environment settings.

### Windows (PowerShell)

```powershell
Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, OSArchitecture, TotalVisibleMemorySize, FreePhysicalMemory
Get-CimInstance Win32_Processor | Select-Object Name, NumberOfCores, NumberOfLogicalProcessors
Get-CimInstance Win32_VideoController | Select-Object Name, DriverVersion
Get-PSDrive -PSProvider FileSystem | Select-Object Name, Used, Free
Get-Command git, node, npm, ollama, curl.exe -ErrorAction SilentlyContinue | Select-Object Name, Source
if (Get-Command nvidia-smi -ErrorAction SilentlyContinue) {
    nvidia-smi --query-gpu=name,memory.total,memory.free,driver_version --format=csv
}
```

Windows memory values above are KiB; drive values are bytes. Do not infer VRAM from `Win32_VideoController.AdapterRAM`
(it can misreport large GPUs). For non-NVIDIA GPUs, check the vendor utility or Task Manager GPU memory.

### macOS (Terminal)

```sh
sw_vers
uname -m
sysctl -n machdep.cpu.brand_string
sysctl -n hw.memsize
vm_stat
system_profiler SPDisplaysDataType
df -h "$HOME"
command -v git node npm ollama curl
```

Use Activity Monitor's memory pressure and available memory when choosing a model. Apple Silicon shares memory
between CPU and GPU; do not add those capacities together.

### Linux (Terminal)

```sh
cat /etc/os-release
uname -m
lscpu
free -h
df -h "$HOME"
command -v git node npm ollama curl lspci nvidia-smi
```

If present, use `lspci` to identify display controllers and
`nvidia-smi --query-gpu=name,memory.total,memory.free,driver_version --format=csv` for NVIDIA memory.
Check RAM limits inside virtual environments. If the model directory is on another disk, inspect that disk too.

### Tool inventory

Run `git --version`, `node --version`, `npm --version` and `ollama --version` only when installed. Check a current
browser manually; the official conformance check needs Chrome/Chromium. Node.js **22+** is needed for official
agent scripts, not to use the Ollama HTTP API. Git and a browser suffice to read this documentation.
There is no `package.json`: do not run `npm install`, scaffold a framework or add SDKs during this task.

## 3. Choose 4B or 9B

**Official:** the [Qwen 3.5 library](https://ollama.com/library/qwen3.5) lists tools, thinking and vision.
The [4B tag](https://ollama.com/library/qwen3.5:4b) and [9B tag](https://ollama.com/library/qwen3.5:9b) currently
list roughly **3.3–4.0 GB** and **6.6–7.6 GB** artifacts, respectively, depending on backend/variant.
Tag contents can change; confirm the selected artifact before approval and record its local ID after downloading.
Download size is not runtime memory usage: context, cache, vision components and parallel requests add memory.

**Proposed conservative starting points**, not official minimum requirements or measured RiskMesh benchmarks:

| Observed hardware and headroom | Recommendation |
| --- | --- |
| At least 16 GiB total RAM, about 8 GiB available; at least 15 GB free disk | Start with `qwen3.5:4b`. A supported GPU with about 6 GiB free VRAM helps; CPU execution can be slow. |
| At least 24–32 GiB total RAM, about 16 GiB available; at least 25 GB free disk | Consider `qwen3.5:9b`. Prefer about 12 GiB free supported GPU memory, or adequate Apple unified-memory headroom. |
| Less headroom, unsupported acceleration, or measurements unavailable | Keep 4B as the first candidate, report uncertainty and test only with consent. If it cannot fit, defer local inference; do not buy hardware or silently use cloud inference. |

On comparable hardware, 4B usually uses less memory and responds faster. 9B has more capacity and may follow complex
instructions or choose tools better, at greater memory and latency cost. This is an expectation to test, not a
guarantee; the family-level benchmarks do not prove either size works with our network.
Start with short text-only requests, one model/request at a time and a modest context (for example 4096 tokens).
Then measure the full network's context requirements; truncated instructions are a failure, not a successful demo.
[Larger contexts consume more memory](https://docs.ollama.com/context-length). Check `ollama ps` for actual
offloading/context and the [supported hardware list](https://docs.ollama.com/gpu) before promising GPU acceleration.

## 4. Install Ollama only after approval

1. Compare the detected OS/GPU against the current official requirements. Record the chosen installer/version.
2. Obtain approval for installation, including any separately needed driver update. Use stable official releases.
3. Follow the platform steps below. Do not install Docker, a Python SDK or an OpenAI SDK for these checks.
4. Open a new terminal if PATH changed, then run `ollama --version`. Start just one server instance.

| OS | Official installation path |
| --- | --- |
| Windows | Follow [Windows instructions](https://docs.ollama.com/windows): download the official `OllamaSetup.exe` from [Ollama](https://ollama.com/download/windows), run it after approval, open Ollama and a new PowerShell window. Check storage on the user profile/model disk, not just the repo disk. |
| macOS | Follow [macOS instructions](https://docs.ollama.com/macos): download the official macOS app, place it in Applications, launch it and approve the CLI link if requested. Check current OS and CPU requirements first. |
| Linux | Follow [Linux instructions](https://docs.ollama.com/linux). After approval, download `https://ollama.com/install.sh` to a temporary file with `curl -fsSL https://ollama.com/install.sh -o /tmp/riskmesh-ollama-install.sh`, inspect it, then run `sh /tmp/riskmesh-ollama-install.sh`. Explain any sudo/service changes before execution. |

The desktop app or Linux service normally owns the server. Use `ollama serve` only when no server is already
listening. Keep `OLLAMA_HOST=127.0.0.1:11434`; never bind to `0.0.0.0`, publish the port, add a reverse proxy or
create a tunnel. If available in the installed version, set `OLLAMA_NO_CLOUD=1` to disable cloud features; see
the [local-only FAQ](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features).

## 5. Download one selected model only after separate approval

First run `ollama list`. If the exact selected tag is already present, reuse it. Otherwise explain the download and
storage needs, obtain approval, then run **one** of:

```sh
ollama pull qwen3.5:4b
```

```sh
ollama pull qwen3.5:9b
```

Record `ollama list` (tag, ID, size) and `ollama show qwen3.5:4b` (substitute 9B if selected).
Never use an unqualified `qwen3.5`/`latest` tag, a cloud tag or a second model without approval.
`ollama run` can download a missing model: confirm presence before using it. Once present, a first local check is:

```sh
ollama run qwen3.5:4b "Reply with a short greeting."
ollama ps
```

Expected evidence: a model-generated greeting and the loaded model/device information. Output wording is not a
test assertion. Record actual behavior and elapsed time, not an assumed pass.

## 6. Configure browser access

The browser sends requests directly to Ollama. CORS on RiskMesh's public manifests is a different setting from
Ollama's allowed caller origins. Per the [Ollama FAQ](https://docs.ollama.com/faq), configure `OLLAMA_ORIGINS` with
only the exact trusted RiskMesh page origins (scheme, hostname and port, without a path). For example,
`http://localhost:3000,http://127.0.0.1:3000` covers two possible local dev URLs; neither is an existing app here.
Use the actual dev port once chosen. Never use `*`, extension wildcards or an untrusted site origin.

After approval, set variables in the process that owns the server, then restart it:

- **Windows desktop:** quit Ollama from the tray, set user environment variables `OLLAMA_HOST` and `OLLAMA_ORIGINS`
  via Windows Settings, then relaunch from Start. Variables set in another PowerShell process do not reconfigure
  the running desktop app.
- **macOS desktop:** use `launchctl setenv OLLAMA_HOST "127.0.0.1:11434"` and
  `launchctl setenv OLLAMA_ORIGINS "http://localhost:3000,http://127.0.0.1:3000"`, then restart the app.
- **Linux systemd:** `sudo systemctl edit ollama.service`, add the following override, then run
  `sudo systemctl daemon-reload` and `sudo systemctl restart ollama.service`:

```ini
[Service]
Environment="OLLAMA_HOST=127.0.0.1:11434"
Environment="OLLAMA_ORIGINS=http://localhost:3000,http://127.0.0.1:3000"
```

For an approved manually started server, use the equivalent session variables before `ollama serve`:

```powershell
$env:OLLAMA_HOST = '127.0.0.1:11434'
$env:OLLAMA_ORIGINS = 'http://localhost:3000,http://127.0.0.1:3000'
ollama serve
```

```sh
OLLAMA_HOST=127.0.0.1:11434 OLLAMA_ORIGINS=http://localhost:3000,http://127.0.0.1:3000 ollama serve
```

A hosted HTTPS RiskMesh page needs its own exact origin approved in Ollama, the relevant loopback URL allowed in
the page's CSP `connect-src`, and any browser local-network permission granted. CORS alone does not override CSP,
mixed-content or browser local-network policy. Test each target browser; never disable browser security or expose
Ollama to fix access. A local HTTP page and a loopback server are the simpler developer path.
Inspect the listener (Windows `Get-NetTCPConnection -LocalPort 11434`, Linux `ss -ltn`, or macOS
`lsof -nP -iTCP:11434 -sTCP:LISTEN`) and confirm loopback only.

## 7. Verify the API and tool calling

### HTTP reachability

On PowerShell, run `Invoke-RestMethod http://localhost:11434/v1/models`; on macOS/Linux, run
`curl -fsS http://localhost:11434/v1/models`. Expect the selected installed model in `data`.
For the server version, query `http://localhost:11434/api/version` the same way.
These are shell checks, so they do **not** prove browser CORS works.

### Browser round trip (no SDK)

After the application exists, open its actual allowed origin and run this in the browser developer console.
Until then, mark browser/runtime checks **Not run: no application origin/runtime yet**.
Use only a previously downloaded model. The probe reads a fixed nonfinancial status; it is not an application
feature or an agent-network substitute. The [show API](https://docs.ollama.com/api-reference/show-model-details)
reports capabilities; [tool calling](https://docs.ollama.com/capabilities/tool-calling) requires returning the
assistant tool call and its result in a follow-up request.

```javascript
await (async () => {
  const model = 'qwen3.5:4b'; // Use the selected, installed tag.
  const base = 'http://localhost:11434';
  const post = async (path, body) => {
    const response = await fetch(base + path, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ollama' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(180000)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status} at ${path}`);
    return response.json();
  };
  const details = await post('/api/show', { model });
  if (!details.capabilities?.includes('tools')) throw new Error('Model does not advertise tools');
  const tools = [{ type: 'function', function: {
    name: 'read_setup_status',
    description: 'Read the fixed local setup probe status.',
    parameters: { type: 'object', properties: {}, additionalProperties: false }
  } }];
  const messages = [
    { role: 'system', content: 'Use read_setup_status to answer. Never invent the status.' },
    { role: 'user', content: 'Read the setup status using the tool, then report it briefly.' }
  ];
  const first = await post('/v1/chat/completions', { model, stream: false, messages, tools });
  const assistant = first.choices?.[0]?.message;
  const calls = assistant?.tool_calls;
  if (!Array.isArray(calls) || calls.length !== 1) throw new Error('Expected exactly one structured tool call');
  const call = calls[0];
  if (!call.id || call.type !== 'function' || call.function?.name !== 'read_setup_status') {
    throw new Error('Unexpected tool call');
  }
  const args = JSON.parse(call.function.arguments);
  if (!args || Array.isArray(args) || typeof args !== 'object' || Object.keys(args).length) {
    throw new Error('Expected empty tool arguments');
  }
  // Execute only this allow-listed local read, never arbitrary model-generated code.
  const result = { status: 'riskmesh-setup-ready' };
  const second = await post('/v1/chat/completions', {
    model, stream: false, tools,
    messages: [...messages, assistant,
      { role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) }]
  });
  const finalMessage = second.choices?.[0]?.message;
  if (finalMessage?.tool_calls?.length || !finalMessage?.content?.includes(result.status)) {
    throw new Error('Tool result was not returned in a final answer');
  }
  console.log({ model, tool: call.function.name, answer: finalMessage.content });
})();
```

Expected evidence: successful browser OPTIONS/POST traffic, a structured call with valid arguments and an answer
containing the actual tool status. Plain text describing a call is a failure. Record the Ollama version, tag/ID,
browser/version, origin, device/context, latency and actual result. Test each selected size separately.

Once the runtime is integrated, also verify streamed tool calls and the **real published network**: instructions
loaded from its resolved JSON, front agent delegation, a grounded read, tool-result handling, and visible trace.
Then test peer consent and key isolation per [TESTING.md](TESTING.md). A successful isolated probe is not evidence
that the multi-agent network works or that every model follows instructions reliably.

## 8. Official specification and validation

**Official:** the [Rules](https://cognizant-agenticweb.devpost.com/rules) require the specification at the submission
period's start. The current [official FAQ](https://github.com/cognizant-ai-labs/agentic-web#faq) explicitly accepts
MVP Profile 0.2 or 0.3. Keep ADR-001's **0.2 baseline**, compatible with
[Profile 0.3](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md).
The spec profile, repository release tag, runtime commit and model tag are different version identifiers.
Record the runtime's full upstream commit and retain its Apache-2.0 license when integration is authorized.

**Verification update (2026-12-19):** the upstream repository now publishes
[`conformance/check_site.mjs`](https://github.com/cognizant-ai-labs/agentic-web/blob/main/conformance/check_site.mjs).
The older "not published" observation in [HACKATHON.md O-03](HACKATHON.md#9-discrepancies-and-open-questions)
and future-validator wording in [TESTING.md](TESTING.md) describe the earlier 2026-12-11 review.
Use the [current official conformance guide](https://github.com/cognizant-ai-labs/agentic-web/blob/main/conformance/README.md).

After authorized acquisition of the official repo, run from **its root**, substituting a real RiskMesh URL:

```sh
node conformance/check_site.mjs https://your-riskmesh-site.example/
node conformance/check_site.mjs http://localhost:3000/ --local-site
```

It requires Node.js 22+ and Chrome/Chromium, with no npm packages; upstream labels Windows untested.
No provider key is needed for scripted checks. Without one, a real-model check may be skipped: preserve that
qualification in the report. `--files-only` omits browser checks and is not a complete Stage One pass.
Do not add paid credentials for validation. A scripted validator run does not replace the real local-model smoke.
The [validator's network rules](https://github.com/cognizant-ai-labs/agentic-web/blob/main/conformance/how_it_works.md#what-leaves-the-machine)
reject other loopback/private endpoints, including Ollama on a different port, even with `--local-site`.
Consequently, do not claim that a local-only Demo configuration passes this validator. Exercise the explicit BYOK
path for its scripted browser check, without supplying a paid key, and retain any skipped-real-request qualification
or failure in the report. Keep a separate real Ollama smoke test. Confirm this combination against the pinned
validator and actual UI before claiming submission readiness; never expose or proxy Ollama as a workaround.

During implementation, also run the official `skills/agentify-website/scripts/build_network.mjs` with the HOCON
path, `--manifest <manifest-path> --check`, and `check_partner.mjs <network-url> --origin <caller-origin>` as specified
in [TESTING.md](TESTING.md). None of these scripts or network artifacts exists in RiskMesh yet.

## 9. Troubleshooting

| Symptom | Check and resolution |
| --- | --- |
| `ollama` not found | Reopen the terminal, verify the approved installation and PATH. Do not reinstall blindly. |
| Connection refused | Check app/service status and loopback listener. Start the existing service; do not open a firewall port. |
| Port already in use | A desktop app/service may already be running. Use it instead of launching a second `ollama serve`. |
| Model missing / HTTP 404 | Compare `ollama list` with the exact selected tag and check `/v1` occurs once in the base URL. Ask before pulling. |
| Shell works, browser fails / HTTP 403 | Inspect browser network errors: actual origin versus `OLLAMA_ORIGINS`, owning server process restart, CSP and local-network permission. A shell success bypasses CORS. |
| Hosted HTTPS page cannot reach loopback | Check browser policy and CSP, then test from the approved local page. Never disable browser security or expose Ollama publicly. Hosted-browser compatibility remains a release check. |
| Out of memory / very slow / timeout | Inspect available RAM/VRAM and `ollama ps`. Reduce context/concurrency, close competing apps, or request approval to try 4B. Never silently change to a cloud model. |
| GPU unused | Compare hardware/drivers with official support and actual offloading. CPU fallback can work slowly. Request approval before driver changes. |
| Prose instead of `tool_calls`, invalid JSON, repeated calls | Check `/api/show`, tag and Ollama version; simplify the prompt/schema and rerun. A tools badge is insufficient. Report failure; do not fake a result or claim network readiness. |
| No useful answer before token/time limit | Check thinking output and context budget. Test supported reasoning settings against the installed version; changing generation limits can affect tool reliability. |
| BYOK authentication/CORS failure | The visitor checks endpoint, provider browser support, model and account limits privately. Never paste the key into logs or send it through a RiskMesh proxy. |

See [official troubleshooting](https://docs.ollama.com/troubleshooting). Inspect logs locally; redact credentials,
prompts and personal data before sharing selected diagnostics.

## 10. Onboarding handoff

Each developer records a short sanitized setup report in their manual review notes: hardware summary, installed
tool versions, model recommendation and why, approved actions, local model ID, API/browser/tool/network results,
and unresolved errors. Mark unavailable checks **Not run** with reasons. Do not commit machine-specific paths,
private keys or raw logs. Compare these reports across the three developers before choosing the demo model.
