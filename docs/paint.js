const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const { width, height } = canvas;
const pen = document.querySelector("#pen");
const eraser = document.querySelector("#eraser");
const colors = document.querySelector("#colors");
const brush = document.querySelector("#width");
const undo = document.querySelector("#undo");
const redo = document.querySelector("#redo");
const clear = document.querySelector("#clear");
const coords = document.querySelector("#coords");
const count = document.querySelector("#count");
const empty = document.querySelector("#empty");

const palette = {
  Ink: "#242439", Coral: "#f55252", Orange: "#ff913d", Yellow: "#ffcd38",
  Green: "#18b77c", Blue: "#3785f7", Violet: "#7954ee", Pink: "#ef63a6",
};
let color = palette.Ink;
let strokes = [];
let draft;
let pointer;
const past = [];
const future = [];

function select(ink) {
  color = ink;
  const erasing = color === "#ffffff";
  eraser.setAttribute("aria-pressed", erasing);
  pen.setAttribute("aria-pressed", !erasing);
  for (const swatch of colors.children) {
    swatch.setAttribute("aria-pressed", swatch.value === color);
  }
}

for (const [name, hex] of Object.entries(palette)) {
  const button = document.createElement("button");
  button.title = name;
  button.setAttribute("aria-label", name);
  button.style.setProperty("--color", hex);
  button.value = hex;
  button.onclick = () => select(hex);
  colors.append(button);
}
select(color);
let previousInk = color;
eraser.onclick = () => {
  if (color !== "#ffffff") previousInk = color;
  select("#ffffff");
};
pen.onclick = () => { if (color === "#ffffff") select(previousInk); };
brush.oninput = () => { document.querySelector("#size").value = brush.value + " px"; };

function paint({ points, color, width }) {
  ctx.beginPath();
  const first = points[0];
  if (points.length === 1) {
    ctx.fillStyle = color;
    ctx.arc(first.x, first.y, width / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.moveTo(first.x, first.y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.stroke();
}

function render() {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  strokes.forEach(paint);
  if (draft) paint(draft);
  empty.hidden = Boolean(strokes.length || draft);
  count.textContent = strokes.length + (strokes.length === 1 ? " stroke" : " strokes");
  undo.disabled = !past.length || !!draft;
  redo.disabled = !future.length || !!draft;
  clear.disabled = !strokes.length || !!draft;
}

// Completed strokes never change. History shares their point arrays.
function commit(next) {
  past.push(strokes);
  if (past.length > 50) past.shift();
  future.length = 0;
  strokes = next;
  render();
}

undo.onclick = () => {
  future.push(strokes);
  strokes = past.pop();
  render();
};
redo.onclick = () => {
  past.push(strokes);
  strokes = future.pop();
  render();
};
clear.onclick = () => commit([]);

function position(event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.round((event.clientX - rect.left) * width / rect.width);
  const y = Math.round((event.clientY - rect.top) * height / rect.height);
  return { x: Math.max(0, Math.min(width - 1, x)), y: Math.max(0, Math.min(height - 1, y)) };
}

canvas.onpointerdown = event => {
  if (draft || event.button !== 0) return;
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
  draft = { source: "human", color, width: Number(brush.value), points: [position(event)] };
  render();
};

canvas.onpointermove = event => {
  const point = position(event);
  coords.textContent = `x ${point.x}   y ${point.y}`;
  if (event.pointerId !== pointer) return;
  const last = draft.points.at(-1);
  if (point.x === last.x && point.y === last.y) return;
  draft.points.push(point);
  paint({ ...draft, points: [last, point] });
};
canvas.onpointerleave = () => { coords.textContent = "x —   y —"; };
canvas.onlostpointercapture = event => {
  if (event.pointerId !== pointer) return;
  const stroke = draft;
  draft = pointer = undefined;
  commit([...strokes, stroke]);
};

export function readBoard({ includePng = false } = {}) {
  const board = { width, height, strokes: draft ? [...strokes, draft] : strokes };
  if (includePng) board.png = canvas.toDataURL();
  return board;
}

export function drawStroke({ points, color, width }) {
  if (draft) return { error: "Wait for the current pen stroke to finish, then retry." };
  commit([...strokes, { source: "webmcp", points, color, width }]);
  return { strokeCount: strokes.length };
}

render();
