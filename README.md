# IRIS AIM · 5 solutions in action

Live: https://eyeofeye.github.io/aim-agentic-flows/

- `index.html` + `AIM_Agentic_0N_*.html`: one animated run per solution (navy theme)
- `electric/`: the same five pages in the Factory Energy AI "electric" look
- `tv.html`: TV mode, plays all five solutions in a loop (press F for full screen)
- Example values come from the AIM demo, not measured results.

## Build

The pages are generated from `src/data/*.json` and `src/templates/`.

- Rust builder (main): `cd rust && cargo run --release -- .. ../src`
- Python reference builder: `python3 src/build_anim.py .`

Both produce byte-identical output. `rust/parity/build-anim-rs` is the
[rust-anything](https://github.com/erkamyaman/rust-anything) bridge that recorded the Python
functions and checked the Rust port against them (`rust-anything diff`).
