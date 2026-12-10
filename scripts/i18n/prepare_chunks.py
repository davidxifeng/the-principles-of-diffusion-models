#!/usr/bin/env python3
"""
Prepare incremental translation chunks with shared Diffusion Models glossary prompts
for SMOL subagents (e.g. openrouter/meta/muse-ember-1.1:free), or merge translated JSON chunks.

Usage:
  # Export only untranslated/changed keys into chunk prompt files under .i18n-work/
  python3 scripts/i18n/prepare_chunks.py export --out .i18n-work --chunk-size 34

  # Merge translated chunk JSONs back into src/i18n/locales/ and src/i18n/assets/zh/
  python3 scripts/i18n/prepare_chunks.py merge --in .i18n-work/translated
"""

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GLOSSARY_PATH = ROOT / "src/i18n/glossary.json"
LOCALES_DIR = ROOT / "src/i18n/locales"
ASSETS_EN_DIR = ROOT / "src/i18n/assets/en"
ASSETS_ZH_DIR = ROOT / "src/i18n/assets/zh"


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


def build_prompt(name: str, payload: dict, glossary: dict) -> str:
    terms = "\n".join(f"- {k} -> {v}" for k, v in glossary["terms"].items())
    avoid = "\n".join(
        f"- 禁止用「{r['bad']}」，统一用「{r['prefer']}」"
        for r in glossary.get("avoidVariants", [])
    )
    rules = "\n".join(f"- {r}" for r in glossary.get("styleRules", []))
    return (
        f"你是精通深度学习与扩散模型理论的资深中文学术译者，正在翻译《扩散模型原理》官网内容（批次：{name}）。\n\n"
        f"### 翻译原则\n{rules}\n\n"
        f"### 术语表\n{terms}\n\n"
        f"### 禁用译法\n{avoid}\n\n"
        "### 输出要求\n"
        "1. 仅输出合法 JSON 对象，key 与输入完全一致。\n"
        "2. 原样保留 {{mN}}、{{bmN}}、{{aN}}...{{/aN}}、{param} 与所有 HTML 标签。\n\n"
        f"### 待翻译 JSON\n{json.dumps(payload, ensure_ascii=False, indent=2)}\n"
    )


def cmd_export(out_dir: Path, chunk_size: int, all_keys: bool):
    glossary = load_json(GLOSSARY_PATH)
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest = []

    def emit_catalog(prefix: str, en_path: Path, zh_path: Path):
        en = load_json(en_path)
        zh = {} if all_keys else load_json(zh_path)
        todo = [(k, v) for k, v in en.items() if k not in zh]
        if not todo:
            return
        for i in range(0, len(todo), chunk_size):
            chunk = dict(todo[i : i + chunk_size])
            cid = f"{prefix}_part{i // chunk_size + 1}"
            (out_dir / f"{cid}.prompt.txt").write_text(
                build_prompt(cid, chunk, glossary), encoding="utf-8"
            )
            manifest.append(
                {"chunk": cid, "target": str(zh_path.relative_to(ROOT)), "keys": list(chunk.keys())}
            )

    emit_catalog("ui", LOCALES_DIR / "ui.en.json", LOCALES_DIR / "ui.zh.json")
    emit_catalog("blog", LOCALES_DIR / "blog.en.json", LOCALES_DIR / "blog.zh.json")
    for en_f in sorted(ASSETS_EN_DIR.glob("*.json")):
        emit_catalog(f"asset_{en_f.stem}", en_f, ASSETS_ZH_DIR / en_f.name)

    (out_dir / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"Exported {len(manifest)} pending translation chunks to {out_dir}")


def cmd_merge(in_dir: Path, manifest_path: Path):
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    merged = 0
    for item in manifest:
        tr_file = in_dir / f"{item['chunk']}.json"
        if not tr_file.exists():
            continue
        tr_data = load_json(tr_file)
        target_path = ROOT / item["target"]
        cur = load_json(target_path)
        for k in item["keys"]:
            if k in tr_data:
                cur[k] = tr_data[k]
                merged += 1
        target_path.parent.mkdir(parents=True, exist_ok=True)
        target_path.write_text(
            json.dumps(cur, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
    print(f"Merged {merged} translated entries from {in_dir}")


def main():
    p = argparse.ArgumentParser(description="Export/merge incremental SMOL translation chunks")
    sub = p.add_subparsers(dest="cmd", required=True)
    pe = sub.add_parser("export")
    pe.add_argument("--out", required=True)
    pe.add_argument("--chunk-size", type=int, default=34)
    pe.add_argument("--all", action="store_true")

    pm = sub.add_parser("merge")
    pm.add_argument("--in", dest="in_dir", required=True)
    pm.add_argument("--manifest", required=True)

    args = p.parse_args()
    if args.cmd == "export":
        cmd_export(Path(args.out), args.chunk_size, args.all)
    else:
        cmd_merge(Path(args.in_dir), Path(args.manifest))


if __name__ == "__main__":
    main()
