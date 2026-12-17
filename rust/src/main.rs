use std::path::PathBuf;

fn main() {
    let mut args = std::env::args().skip(1);
    let out = PathBuf::from(args.next().unwrap_or_else(|| "..".into()));
    let src = PathBuf::from(args.next().unwrap_or_else(|| "../src".into()));
    let b = aim_anim_builder::Builder::new(&src).unwrap_or_else(|e| { eprintln!("error: {e}"); std::process::exit(1) });
    if let Err(e) = b.build_all(&out) { eprintln!("error: {e}"); std::process::exit(1) }
    println!("built {}", out.display());
}
