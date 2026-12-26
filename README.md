# WebMCP Paint

A small engineering experiment by Precisit AB. Can a browser agent discover
what a person just drew, add a stroke using [WebMCP](https://developer.chrome.com/docs/ai/webmcp),
and read back the result in the same tab?

[Open the board on GitHub Pages](https://precisit.github.io/webmcp-test/)

The experiment uses a single canvas and two page tools, `read_board` and
`draw_stroke`. Both the person and the agent work on the same in-memory drawing.
Reloading starts over. A second tab has its own board.

## Try it

1. Open the board in Chrome. If it says **WebMCP off**, enable **WebMCP for
   testing** at `chrome://flags/#enable-webmcp-testing`, relaunch Chrome and
   reopen the board. See [Chrome's WebMCP guide](https://developer.chrome.com/docs/ai/webmcp)
   for current availability. Drawing works with the flag off too.
2. Click near the middle to make a dot. Choose **Test WebMCP** (the terminal
   icon on small screens), then **Draw a test star**.
3. Look for a violet star around the dot and **3 tool calls · Test passed**.
   Undo should remove the star and leave your dot.

The test uses the browser's [imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api)
to discover the tools, read the board, draw and read back the new stroke.
It runs without an AI model.

## Try a browser agent

Connect a WebMCP-capable client to the **same tab**. Clear the canvas, draw two
dots and try this prompt.

> Use the page tools to find the two dots. Connect them with a green line,
> then read the board again and tell me what changed.

Watch the call counter and drawing together. The site has no backend or model
keys. A connected client may send tool results to its model provider, so use
test drawings only.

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
