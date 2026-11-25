# KillerTools MCP

KillerTools MCP lets an MCP capable agent call the utilities from [KillerTools](https://killertools.net). The public Cloudflare Worker exposes 74 operations across 64 website tools. The optional local server exposes those operations plus 20 file, secret, and browser operations, covering all 81 active website tools. Each MCP tool supplies a description and bounded input schema to the agent when it connects. The [operation map](coverage.json) lists every website tool and its MCP operations.

This repository owns the website's TypeScript utilities, the public MCP Worker, and an optional local JavaScript server. [KillerMCP](https://github.com/SteveTheKiller/KillerMCP) owns the native MCP host, desktop app adapters, and Windows installer. It uses the separate [KillerTools](https://github.com/SteveTheKiller/KillerTools) .NET engine to offer the website utilities alongside installed Killer apps.

## Connect to the public server

Add this streamable HTTP endpoint to an MCP client:

```text
https://mcp.killertools.net
```

For Codex, run:

```powershell
codex mcp add killertools --url https://mcp.killertools.net
codex mcp get killertools
```

Open a new agent chat after adding the server so it discovers the tools. You can then ask naturally, for example, "Use KillerTools to calculate 192.168.10.0/24" or "Look up Windows event 4625 with KillerTools." The agent receives tool names, descriptions, and input schemas through MCP, so it does not need a separate prompt containing all 74 definitions. Ask for a specific operation when you want predictable behavior, such as `lookup_domain_rdap` for registration data or `lookup_domain_dns` for DNS records.

The public endpoint has no sign-in. Public tool inputs are sent to Cloudflare, and some lookup tools contact external data providers. Avoid sending passwords, private files, tokens, or client data to the public endpoint. Requests are limited to 64 KiB, and the Worker has a rate limit binding of 120 requests per minute per connecting IP. Shared IPs share that limit.

## Optional local JavaScript server

The public URL above needs no installation and provides 64 website tools. The other 17 handle local files, secrets, or browser input, so they need a server running on your computer. The signed [KillerMCP installer](https://github.com/SteveTheKiller/KillerMCP/releases/latest/download/KillerMCP-Setup.exe) provides all 81 website tools through the native KillerTools engine and registers one local connection with supported agent clients. The steps below are for developers working directly with the separate JavaScript server.

For access to every website tool on your machine, connect an MCP client to the local stdio server. This developer setup requires Node 24 or later, pnpm, and installed dependencies to build `dist/killermcp.mjs`. The built file contains the shared tools, local tools, and browser companion. It runs without Wrangler, a source checkout, or installed packages, but still needs Node when used directly. Use the Node executable as the command, with the absolute path to `dist/killermcp.mjs` as its argument. A package-manager script prints status text to standard output and cannot be used as the MCP stdio command. Run `pnpm smoke:local` to build the bundle and test all 94 operations.

### Developer setup for Codex on Windows

Install Node 24 or later and pnpm, then clone this repository. In PowerShell, run these commands from the repository root:

```powershell
pnpm install
Push-Location mcp
pnpm install
pnpm smoke:local
Pop-Location
$nodePath = (Get-Command node).Source
$serverPath = (Resolve-Path .\mcp\dist\killermcp.mjs).Path
codex mcp add killertools_local -- $nodePath $serverPath
codex mcp get killertools_local
```

Open a new Codex chat after adding the server so it discovers the tools. Other MCP clients can use the same local stdio command and argument. You can connect both servers, but their 74 shared operations may appear twice. Use `killertools_local` for the complete set, or the hosted connection when you do not want a local installation.

The stdio server also provides `open_browser_companion_local`. Open its private localhost URL in a browser to use camera capture, live device information, keycode events, HTML editing, and signature drawing. Interact with the page first, then ask the agent to retrieve the latest value with the matching `get_browser_*_local` tool. Its result includes an update timestamp. Camera access begins when the user clicks Enable camera. Real camera capture has not been verified on hardware yet.

The public Worker covers calculations, data conversion, network and reference lookup, catalog search, text processing, and formatting. The local server adds file, secret, and browser operations. The full split is in [TOOL_INVENTORY.md](TOOL_INVENTORY.md). The local tools run on the user's machine, but the MCP client and agent may still receive their inputs and outputs. Use the client's normal data handling rules for secrets. Local file tools read only the paths supplied in a tool call, and only inside one folder: `KILLERTOOLS_FILE_ROOT` when it is set, otherwise the server's working directory. Links and `..` cannot lead outside it. Base64 decoding creates a new file and never overwrites an existing one. Review file paths before allowing an agent to use them.

The Worker accepts MCP requests at `/` and `/openai`, rejects request bodies over 64 KiB, and applies per-operation input bounds. Both endpoints serve the same 74 tools. Network and reference lookup results depend on their data sources being available. The local source also includes QR output that can encode Wi-Fi credentials. KillerScripts catalog lookup reads a fixed GitHub URL and caches the result in each Worker instance for ten minutes. Domain registration lookup uses the IANA RDAP bootstrap directory.

## OpenAI directory package

The [submission packet](OPENAI-SUBMISSION.md) contains the package build steps, review prompts, brand copy and remaining publication requirements. The live directory endpoint at `/openai` exposes the same 74 operations as the root connection. Every public operation declares a title and read-only, destructive and open-world annotations. KillerMCP is listed in Claude's directory as a plugin from the [KillerMCP repository](https://github.com/SteveTheKiller/KillerMCP/tree/main/claude-plugin). The hosted privacy and service terms are served at `/privacy` and `/terms`.

The directory endpoint and legal pages are deployed. The OpenAI draft uses the verified business identity Steve the Killer, includes 18 translated descriptions, and has a verified domain and a successful MCP scan. All five positive and three negative prompts passed in ChatGPT using the directory endpoint. The [review walkthrough](https://mcp.killertools.net/review/) uses actual client captures and is served from `review-assets` alongside the Worker. Deploying the service does not publish the directory listing.

## Local development

From the repository root, install the website dependencies with `pnpm install`. Then run `pnpm install` in this directory and `pnpm dev`. Connect an MCP client to `http://127.0.0.1:8787/` (use the port printed by Wrangler).

Run `pnpm coverage` to compare every registered website tool with the [MCP operation map](coverage.json). With the local Worker running, run `pnpm smoke` from this directory to verify MCP initialization, discovery, calls, validation, and concurrent requests. Set `MCP_URL` to test a different endpoint.

## Public deployment

The Worker is separate from the website's GitHub Pages workflow. It is live at `https://mcp.killertools.net`. Before deploying a new version, confirm the signed-in Cloudflare account owns the active `killertools.net` zone and rate limit namespace `26092501` is not shared with another Worker.

Run `pnpm typecheck`, `pnpm smoke` against the local Worker, and `pnpm exec wrangler deploy --dry-run` before an authorized deployment. After deployment, run `pnpm smoke` with `MCP_URL=https://mcp.killertools.net` and check a second MCP client. The public connection and installer page is available at [killertools.net/mcp](https://killertools.net/mcp).
