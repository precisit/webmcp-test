# WebMCP Paint

A small engineering experiment by Precisit AB. Can a browser agent discover
what a person just drew, add a stroke using [WebMCP](https://developer.chrome.com/docs/ai/webmcp),
and read back the result in the same tab?

[Open the board on GitHub Pages](https://precisit.github.io/webmcp-test/)

The experiment uses a single canvas and two page tools, `read_board` and
`draw_stroke`. Both the person and the agent work on the same in-memory drawing.
Reloading starts over. A second tab has its own board.

## Run locally

Serve just the public site from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [localhost:8000](http://localhost:8000/). There is no build or install step.
GitHub Pages serves `/docs` from `main`.

## License

[MIT](LICENSE) © 2026 Precisit AB
