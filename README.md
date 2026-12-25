# IRIS AIM · 5 solutions in action

Live: https://eyeofeye.github.io/aim-agentic-flows/

- `index.html` + `AIM_Agentic_0N_*.html`: one animated run per solution (navy theme)
- `electric/`: the same five pages in the Factory Energy AI "electric" look
- `tv.html`: TV mode, plays all five solutions in a loop (press F for full screen)
- `tools/readiness-card/`: AI Readiness for Factory Card — https://eyeofeye.github.io/aim-agentic-flows/tools/readiness-card/
- `tools/process-diagnostic/`: Process Diagnostic Plan — https://eyeofeye.github.io/aim-agentic-flows/tools/process-diagnostic/
- Example values come from the AIM demo, not measured results.

## Animation engine: Rust compiled to WebAssembly

Everything that moves on the pages is written in Rust (`rust/engine/src/lib.rs`) and compiled to
WebAssembly: node and wire layout, the step timeline, data particles, the typed agent log, the
human-gate card, counters, controls and keys, and the step reports to TV mode. The only JavaScript
is the loader that wasm-bindgen generates. The WebAssembly is embedded in each page, so pages also
open offline.

Rebuild the engine:

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.130
cd rust/engine && cargo build --release --target wasm32-unknown-unknown
wasm-bindgen --target no-modules --no-typescript --out-dir ../../src/wasm target/wasm32-unknown-unknown/release/aim_engine.wasm
```

## Build the pages

The pages are generated from `src/data/*.json`, `src/templates/` and `src/wasm/`.

- Rust builder (main): `cd rust && cargo run --release -- .. ../src`
- Python reference builder: `python3 src/build_anim.py .`

Both produce byte-identical output. `rust/parity/build-anim-rs` is the
[rust-anything](https://github.com/erkamyaman/rust-anything) bridge that recorded the Python
functions and checked the Rust port against them (`rust-anything diff`).
