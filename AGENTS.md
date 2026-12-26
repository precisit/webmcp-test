# Working on WebMCP Paint

Keep the experiment small. The question is whether a person and an agent can
take turns drawing on one board through the browser's native WebMCP API.

- Use plain HTML, CSS and JavaScript in `docs/`. Keep asset paths relative for
  GitHub Pages. Serve only `docs/` locally with the command in the README.
- Share one drawing model between pointer input and tool calls. Keep painting
  usable when WebMCP is unavailable. Report failures clearly and never fake
  successful discovery or execution.
- For a smoke check, draw by hand, discover the tools, read the mark, add a
  stroke via WebMCP and read again. Confirm the visible board agrees. Check
  manual drawing once with WebMCP off. A small manual check is enough.
- This repository and its Pages site are public. Keep plans, credentials,
  machine details, screenshots and test output outside `docs/` and out of Git.
  New files are ignored by default. Allowlist individual public files in
  `.gitignore`, stage named paths and review `git diff --cached` before committing.
  Never force-add ignored files.
- Preserve the MIT license and Precisit AB copyright.
