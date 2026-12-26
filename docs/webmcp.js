import { readBoard, drawStroke } from "./paint.js";

const mcp = document.modelContext;
const status = document.querySelector("#status");
const calls = document.querySelector("#calls");
const dialog = document.querySelector("dialog");
const help = document.querySelector("#help");
const run = document.querySelector("#run");
const result = document.querySelector("#result");
const { width, height } = readBoard();
const colorPattern = "^#[0-9a-fA-F]{6}$";
const maxPoints = 1024;
const maxWidth = 40;
let callCount = 0;

function record(name) {
  callCount++;
  calls.classList.add("active");
  calls.textContent = `${callCount} tool call${callCount === 1 ? "" : "s"} · ${name}`;
}

const read = {
  name: "read_board",
  description: "Inspect this tab's white canvas. Returns dimensions and strokes in paint order with source, color, width and x/y points. White strokes erase. Request a PNG data URL only if needed.",
  annotations: { readOnlyHint: true, untrustedContentHint: true },
  inputSchema: {
    type: "object",
    properties: { includePng: { type: "boolean" } },
    additionalProperties: false,
  },
  execute(input) {
    record("read_board");
    return readBoard(input);
  },
};

function validPoint(point) {
  return Number.isInteger(point?.x) && point.x >= 0 && point.x < width &&
    Number.isInteger(point.y) && point.y >= 0 && point.y < height;
}

const draw = {
  name: "draw_stroke",
  description: `Add one connected stroke or a single dot to this ${width} × ${height} board. Origin is top left, x increases right, y increases down. The user can undo it.`,
  inputSchema: {
    type: "object",
    properties: {
      points: {
        type: "array", minItems: 1, maxItems: maxPoints,
        items: {
          type: "object",
          properties: {
            x: { type: "integer", minimum: 0, maximum: width - 1 },
            y: { type: "integer", minimum: 0, maximum: height - 1 },
          },
          required: ["x", "y"],
          additionalProperties: false,
        },
      },
      color: { type: "string", pattern: colorPattern, description: "Hex ink color, e.g. #3785f7" },
      width: { type: "integer", minimum: 1, maximum: maxWidth, description: "Brush diameter in pixels" },
    },
    required: ["points", "color", "width"],
    additionalProperties: false,
  },
  execute({ points, color, width }) {
    record("draw_stroke");
    if (!Array.isArray(points) || !points.length || points.length > maxPoints || !points.every(validPoint)) {
      return { error: `Provide 1–${maxPoints} points with integer coordinates inside the board.` };
    }
    if (typeof color !== "string" || !new RegExp(colorPattern).test(color) ||
        !Number.isInteger(width) || width < 1 || width > maxWidth) {
      return { error: `Use a #RRGGBB color and integer width from 1 to ${maxWidth}.` };
    }
    return drawStroke({ points, color, width });
  },
};

document.querySelector("#test").onclick = () => dialog.showModal();
run.hidden = true;
if (!mcp?.registerTool) {
  status.textContent = "WebMCP off";
  help.textContent = "You can still paint. To test the page tools, enable WebMCP for testing at chrome://flags/#enable-webmcp-testing in Chrome, relaunch and reopen this page.";
} else {
  try {
    await Promise.all([mcp.registerTool(read), mcp.registerTool(draw)]);
    status.textContent = "WebMCP ready";
    status.classList.add("ready");
    run.hidden = !mcp.getTools || !mcp.executeTool;
    help.textContent = run.hidden
      ? "The tools are registered. Use a WebMCP client in this tab to call read_board and draw_stroke. This browser lacks the page testing API."
      : "This test discovers both tools, reads the board, draws a star around the last point and reads it back. It uses the browser’s WebMCP API directly. You can undo the star.";
  } catch (error) {
    status.textContent = "WebMCP error";
    help.textContent = "Tool registration failed. " + error.message;
  }
}

function star(board) {
  const end = board.strokes.at(-1)?.points.at(-1);
  const x = Math.max(70, Math.min(board.width - 70, end?.x ?? board.width / 2));
  const y = Math.max(70, Math.min(board.height - 70, end?.y ?? board.height / 2));
  return Array.from({ length: 11 }, (_, i) => {
    const radius = i % 2 ? 28 : 64;
    const angle = i * Math.PI / 5;
    return { x: Math.round(x + radius * Math.sin(angle)), y: Math.round(y - radius * Math.cos(angle)) };
  });
}

// Use native discovery and execution for the smoke test, including the readback.
run.onclick = async () => {
  run.disabled = true;
  result.textContent = "";
  try {
    const tools = await mcp.getTools();
    async function call(name, args) {
      const tool = tools.find(t => t.name === name);
      if (!tool) throw new Error("Missing tool " + name);
      const response = await mcp.executeTool(tool, args);
      const data = typeof response === "string" ? JSON.parse(response) : response;
      if (data.error) throw new Error(data.error);
      return data;
    }
    const before = await call("read_board", {});
    const points = star(before);
    await call("draw_stroke", { points, color: "#5754ef", width: 8 });
    const after = await call("read_board", {});
    const last = after.strokes.at(-1);
    if (after.strokes.length !== before.strokes.length + 1 || last?.source !== "webmcp" ||
        !points.every((p, i) => p.x === last.points[i]?.x && p.y === last.points[i]?.y)) {
      throw new Error("The new stroke did not match the test star.");
    }
    dialog.close();
    calls.textContent = `${callCount} tool calls · Test passed`;
  } catch (error) {
    result.textContent = "Test failed. " + error.message;
  } finally {
    run.disabled = false;
  }
};
