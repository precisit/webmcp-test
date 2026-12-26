# WebMCP Paint

A small engineering experiment by Precisit AB. Can an agent use
[WebMCP](https://developer.chrome.com/docs/ai/webmcp) to read a person's
drawing, add a stroke and check the result in the same tab?

[Open the board on GitHub Pages](https://precisit.github.io/webmcp-test/)

**Keep the board tab open.** Each tab has its own drawing in memory.
Reloading clears it. The site has no backend or model keys.

## What you need

| Goal | Setup |
| --- | --- |
| Paint by hand | Open the board in a modern browser. |
| Test WebMCP in Chrome without a model | Follow [step 1](#1-enable-webmcp-and-test-the-board). |
| Draw with ChatGPT | Open the board in [ChatGPT Desktop's built-in browser](https://learn.chatgpt.com/docs/webmcp) and check **Site tools → Available site tools**. |
| Let Codex draw in your existing Chrome tab | Enable WebMCP, keep remote debugging on and configure MCP in Codex (steps 1–3). |

On eligible accounts, ChatGPT's built-in browser needs no Chrome debugging
connection or separate MCP server. Draw in that browser's tab to share the
board with ChatGPT. An existing Chrome tab keeps its own drawing.

## What worked in December 2026

**WebMCP ready** means the page registered its tools. Whether an agent can
discover and call them depends on how it connects to the page.

| Connection | Direct tool access | What happened |
| --- | --- | --- |
| ChatGPT Desktop → external Chrome | Unavailable in this test | ChatGPT ran the board's star test through the UI. The page made the tool calls. |
| ChatGPT Desktop → built-in browser | Yes | ChatGPT discovered both tools and their input schemas, drew a mountain landscape with 15 `draw_stroke` calls and verified all 15 strokes with `read_board`. |
| Codex → Chrome DevTools MCP 1.17.0 → Chrome 159 | Yes | Codex read a handwritten greeting, added a reply and verified the original strokes were intact. |

A tester reported both ChatGPT results from a separate desktop session,
including successful concurrent drawing calls in the built-in browser.

To check direct access, ask the agent to draw a custom shape using the page
tools and inspect its tool calls. Both the star test and direct agent calls
produce strokes with `"source": "webmcp"`. That field alone cannot identify
who called the tool.

## Chrome setup

Chrome offers a [testing flag and a time-limited origin trial](https://developer.chrome.com/docs/ai/webmcp).
This demo uses the flag. [Edge also supports WebMCP testing](https://learn.microsoft.com/en-us/microsoft-edge/web-ai/webmcp).
Given the setup and experimental API, we would keep WebMCP optional in a
production app.

### 1. Enable WebMCP and test the board

1. In Chrome on desktop, open `chrome://flags/#enable-webmcp-testing`.
   Set **WebMCP for testing** to **Enabled** and relaunch Chrome before drawing.
2. [Open the board](https://precisit.github.io/webmcp-test/). **WebMCP ready**
   means the page registered both tools. You can inspect them in
   [DevTools → Application → WebMCP](https://developer.chrome.com/docs/devtools/application/webmcp).
3. Make a dot near the middle. Select **Test WebMCP** (the terminal icon on
   small screens), then **Draw a test star**.

Expect a violet star around the dot and **3 tool calls · Test passed** on a
fresh board. The page reads, draws and reads back the result. Undo the star
and your dot should remain.

You can stop here or try [Chrome's example agent extensions](https://developer.chrome.com/docs/ai/webmcp#imitate_an_agent_to_test_your_tools).
The remaining steps connect Codex to an existing Chrome tab.

### 2. Let Codex connect to the same Chrome tab

Keep the board open. In another tab, open `chrome://inspect/#remote-debugging`,
enable **Allow remote debugging for this browser instance** and note the
local port. We used `9222`. Leave debugging enabled while testing.

**Use a browser session without sensitive data.** A debugging connection can
expose signed-in sessions, and a client may send drawings to its model provider.
Only approve a connection you initiated. See
[Chrome's connection guide](https://developer.chrome.com/docs/devtools/agents/get-started/configuration).

### 3. Configure Chrome DevTools MCP in Codex

Install [Node.js LTS](https://nodejs.org/) with `npx`. Add the following to
`.codex/config.toml` in a **trusted** local project. This repo ignores that
file. For user-wide setup, use `~/.codex/config.toml` instead.
See [Codex MCP configuration](https://learn.chatgpt.com/docs/extend/mcp).

```toml
[mcp_servers.webmcp]
command = "npx"
args = [
  "-y",
  "chrome-devtools-mcp@1.17.0",
  "--wsEndpoint=ws://127.0.0.1:9222/devtools/browser",
  "--categoryExperimentalWebmcp",
  "--no-usage-statistics",
  "--allowedUrlPattern=https://precisit.github.io/webmcp-test/*"
]
enabled_tools = [
  "list_pages",
  "list_webmcp_tools",
  "execute_webmcp_tool"
]
```

Match the port to step 2. The example enables the [experimental WebMCP tools](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md#webmcp)
and limits the server to the public demo. For local testing, replace the URL
pattern with `http://localhost:8000/*`.

Restart your Codex client (ChatGPT Desktop in our test) and check `/mcp` for
`webmcp`. Start with two dots on a blank board. Try this prompt and approve
Chrome's connection request when it appears.

> Use Chrome DevTools MCP to find the open WebMCP Paint tab. Keep it open
> without reloading. Discover its WebMCP tools, use `read_board` to locate
> the two dots, connect them with a green line using `draw_stroke`, then
> read again and tell me what changed.

Look for a new line in the original tab and an increased tool call count.
**Turn off remote debugging when you finish.**

### If the agent cannot connect

- **WebMCP off** — Check the flag and relaunch Chrome before drawing.
- **Server missing from Codex** — Check [project trust](https://learn.chatgpt.com/docs/config-file/config-basic)
  and restart the client.
- **Connection refused** — Check the debugging toggle and port. Turning debugging
  off broke our connection. After turning it back on, we called `list_pages`
  again because the tab ID changed. Codex reconnected without a restart.
- **HTTP 404 on `/json/version`** — Chrome's [approval-based connection uses WebSockets](https://github.com/ChromeDevTools/chrome-devtools-mcp/issues/2004).
  Use the `--wsEndpoint` above. It also avoided a macOS file permission error
  with `--autoConnect`.

## Page tools

| Tool | Example input | Result |
| --- | --- | --- |
| `read_board` | `{}` | Board dimensions and strokes in order, including source, color, width and points. Add `"includePng": true` to get a PNG data URL too. |
| `draw_stroke` | `{"points":[{"x":200,"y":150},{"x":500,"y":300}],"color":"#18b77c","width":8}` | Adds a stroke and returns the stroke count. One point makes a dot. |

Coordinates are integers on a 1000 × 600 canvas, regardless of display size.
The upper left is (0, 0). X increases right to 999 and Y increases down to 599.
Use 1–1024 points per tool call, a hex color (`#RRGGBB`) and a width of 1–40 px.
The eraser paints white. Undo, redo and clear are manual controls.

## Run locally

Serve just the public site from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [localhost:8000](http://localhost:8000/). There is no build or install step.
GitHub Pages serves `/docs` from `main`.

## License

[MIT](LICENSE) © 2026 Precisit AB
