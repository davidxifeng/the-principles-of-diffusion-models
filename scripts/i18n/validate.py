#!/usr/bin/env python3
"""
Automated i18n Quality Control & Validation Gate for The Principles of Diffusion Models.

Checks:
1. Key completeness (no missing or extra keys across ui, blog, and all 15 interactive assets)
2. Placeholder parity ({{m0}}, {{bm0}}, {{a0}}...{{/a0}}, {param})
3. Inline tag balance (<em>, <strong>, <code>, <i>, <b>, <sub>, <sup>)
4. Non-empty & untranslated English leakage detection
5. Glossary terminology consistency (glossary.json avoidVariants)
6. Length ratio sanity check (catches severe truncation or hallucinated expansion)

Exit code:
  0 -> All hard checks pass (warnings may still be printed)
  1 -> One or more hard errors found
"""

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GLOSSARY_PATH = ROOT / "src/i18n/glossary.json"
LOCALES_DIR = ROOT / "src/i18n/locales"
ASSETS_EN_DIR = ROOT / "src/i18n/assets/en"
ASSETS_ZH_DIR = ROOT / "src/i18n/assets/zh"

CJK_RE = re.compile(r"[\u4e00-\u9fff]")
MATH_PH_RE = re.compile(r"\{\{(b?m\d+)\}\}")
LINK_OPEN_RE = re.compile(r"\{\{a(\d+)\}\}")
LINK_CLOSE_RE = re.compile(r"\{\{/a(\d+)\}\}")
PARAM_RE = re.compile(r"(?<!\{)\{([a-zA-Z0-9_]+)\}(?!\})")
INLINE_TAGS = ["em", "strong", "code", "i", "b", "sub", "sup", "span"]

IDENTICAL_WHITELIST = {
    "arXiv",
    "BibTeX",
    "PDF",
    "ICLR Blogposts 2026",
    "ICLR'26 Blog Post Track",
    "CM",
    "CTM",
    "MF",
    "ODE",
    "SDE",
    "DDPM",
    "DDIM",
    "PF-ODE",
    "VP",
    "VE",
    "FM",
    "CFG",
    "CG",
    "DPM-Solver",
    "X",
    "GitHub",
    "Colab",
}


def strip_placeholders_and_tags(text: str) -> str:
    s = re.sub(r"\{\{/?(?:a|b?m)\d+\}\}", " ", text)
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\{[a-zA-Z0-9_]+\}", " ", s)
    return re.sub(r"\s+", " ", s).strip()
def looks_like_formula_or_symbol_only(text: str) -> bool:
    plain = strip_placeholders_and_tags(text)
    if not plain:
        return True
    if re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", plain):
        return True
    words = re.findall(r"[A-Za-z]{2,}", plain)
    if not words:
        return True
    math_tokens = {
        "sin", "cos", "exp", "log", "max", "min", "dt", "dx", "ds", "du",
        "eps", "snr", "mse", "kl", "nfe", "pdf", "ode", "sde", "pf", "vp",
        "ve", "cm", "ctm", "mf", "ddpm", "ddim", "cfg", "cg", "ot", "fm",
        "iclr", "cvpr", "cmu", "mit", "arxiv", "bibtex", "github", "colab",
        "rgb", "rgba", "px", "ms", "ok", "vs", "eq", "id", "ai", "sony",
    }
    meaningful = [w for w in words if w.lower() not in math_tokens]
    return len(meaningful) == 0


def check_tag_balance(en_text: str, zh_text: str, tags=INLINE_TAGS):
    issues = []
    for tag in tags:
        en_o = len(re.findall(rf"<{tag}\b[^>]*>", en_text))
        en_c = len(re.findall(rf"</{tag}\s*>", en_text))
        zh_o = len(re.findall(rf"<{tag}\b[^>]*>", zh_text))
        zh_c = len(re.findall(rf"</{tag}\s*>", zh_text))
        if en_o == en_c:
            if zh_o != zh_c:
                issues.append(f"unbalanced <{tag}> (open={zh_o}, close={zh_c})")
        else:
            if (zh_o, zh_c) != (en_o, en_c):
                issues.append(
                    f"partial <{tag}> mismatch vs EN: en=({en_o},{en_c}) zh=({zh_o},{zh_c})"
                )
    return issues


def validate_pair(scope: str, en_map: dict, zh_map: dict, avoid_variants: list, strict_cjk: bool = True):
    errors = []
    warnings = []

    en_keys = set(en_map.keys())
    zh_keys = set(zh_map.keys())

    missing = sorted(en_keys - zh_keys)
    extra = sorted(zh_keys - en_keys)
    for k in missing:
        errors.append(f"[{scope}] Missing key in ZH: {k}")
    for k in extra:
        errors.append(f"[{scope}] Extra unknown key in ZH: {k}")

    for k in sorted(en_keys & zh_keys):
        en_val = en_map[k]
        zh_val = zh_map[k]

        if not isinstance(zh_val, str) or not zh_val.strip():
            errors.append(f"[{scope}:{k}] Empty or non-string translation")
            continue

        en_math = sorted(MATH_PH_RE.findall(en_val))
        zh_math = sorted(MATH_PH_RE.findall(zh_val))
        if en_math != zh_math:
            errors.append(
                f"[{scope}:{k}] Math placeholder mismatch: en={en_math} zh={zh_math}"
            )

        en_lo = sorted(LINK_OPEN_RE.findall(en_val))
        zh_lo = sorted(LINK_OPEN_RE.findall(zh_val))
        zh_lc = sorted(LINK_CLOSE_RE.findall(zh_val))
        if en_lo != zh_lo or zh_lo != zh_lc:
            errors.append(
                f"[{scope}:{k}] Link placeholder mismatch: en={en_lo} zh_open={zh_lo} zh_close={zh_lc}"
            )

        en_params = sorted(PARAM_RE.findall(en_val))
        zh_params = sorted(PARAM_RE.findall(zh_val))
        if en_params != zh_params:
            errors.append(
                f"[{scope}:{k}] Interpolation param mismatch: en={en_params} zh={zh_params}"
            )

        for issue in check_tag_balance(en_val, zh_val):
            errors.append(f"[{scope}:{k}] {issue}")

        plain_en = strip_placeholders_and_tags(en_val)
        plain_zh = strip_placeholders_and_tags(zh_val)
        if (
            strict_cjk
            and plain_en not in IDENTICAL_WHITELIST
            and not looks_like_formula_or_symbol_only(en_val)
        ):
            if not CJK_RE.search(plain_zh):
                if len(re.findall(r"[A-Za-z]{3,}", plain_en)) >= 2:
                    errors.append(
                        f"[{scope}:{k}] Appears untranslated (no CJK): {zh_val[:80]!r}"
                    )
            elif plain_zh == plain_en and len(plain_en) > 12:
                errors.append(
                    f"[{scope}:{k}] Identical to English source: {zh_val[:80]!r}"
                )

        for rule in avoid_variants:
            bad = rule["bad"]
            if bad in zh_val:
                warnings.append(
                    f"[{scope}:{k}] Glossary variant '{bad}' -> prefer '{rule['prefer']}'"
                )

        if len(plain_en) >= 60:
            ratio = len(plain_zh) / max(len(plain_en), 1)
            if ratio < 0.14:
                errors.append(
                    f"[{scope}:{k}] Possible truncation (zh/en len ratio={ratio:.2f}, en={len(plain_en)}, zh={len(plain_zh)})"
                )
            elif ratio > 1.35:
                warnings.append(
                    f"[{scope}:{k}] Unusually verbose translation (ratio={ratio:.2f})"
                )

    return errors, warnings


def main():
    parser = argparse.ArgumentParser(description="Validate all i18n translation catalogs")
    parser.add_argument("--json", dest="json_out", help="Optional path to write JSON QA report")
    parser.add_argument("--scope", choices=["all", "ui", "blog", "assets"], default="all")
    parser.add_argument("--strict-glossary", action="store_true", help="Treat glossary warnings as errors")
    args = parser.parse_args()

    glossary = json.loads(GLOSSARY_PATH.read_text(encoding="utf-8"))
    avoid_variants = glossary.get("avoidVariants", [])

    all_errors = []
    all_warnings = []
    stats = {}

    def run_pair(name: str, en_path: Path, zh_path: Path, strict_cjk: bool = True):
        if not en_path.exists():
            all_errors.append(f"[{name}] Missing EN source file: {en_path}")
            return
        if not zh_path.exists():
            all_errors.append(f"[{name}] Missing ZH translation file: {zh_path}")
            return
        try:
            en_map = json.loads(en_path.read_text(encoding="utf-8"))
        except Exception as e:
            all_errors.append(f"[{name}] Invalid JSON in {en_path}: {e}")
            return
        try:
            zh_map = json.loads(zh_path.read_text(encoding="utf-8"))
        except Exception as e:
            all_errors.append(f"[{name}] Invalid JSON in {zh_path}: {e}")
            return

        errs, warns = validate_pair(name, en_map, zh_map, avoid_variants, strict_cjk=strict_cjk)
        all_errors.extend(errs)
        all_warnings.extend(warns)
        stats[name] = {
            "en_keys": len(en_map),
            "zh_keys": len(zh_map),
            "errors": len(errs),
            "warnings": len(warns),
        }

    if args.scope in ("all", "ui"):
        run_pair("ui", LOCALES_DIR / "ui.en.json", LOCALES_DIR / "ui.zh.json")

    if args.scope in ("all", "blog"):
        run_pair("blog", LOCALES_DIR / "blog.en.json", LOCALES_DIR / "blog.zh.json")

    if args.scope in ("all", "assets"):
        en_files = sorted(ASSETS_EN_DIR.glob("*.json"))
        if not en_files:
            all_warnings.append("[assets] No extracted asset EN files found yet")
        for en_file in en_files:
            zh_file = ASSETS_ZH_DIR / en_file.name
            run_pair(f"asset:{en_file.stem}", en_file, zh_file, strict_cjk=False)

    if args.strict_glossary and all_warnings:
        glossary_warns = [w for w in all_warnings if "Glossary variant" in w]
        all_errors.extend(glossary_warns)

    total_keys = sum(s["en_keys"] for s in stats.values())
    print(f"=== i18n QA Validation Summary ({len(stats)} catalogs, {total_keys} keys) ===")
    for name, s in stats.items():
        status = "PASS" if s["errors"] == 0 else "FAIL"
        print(
            f"  {status:4s} | {name:52s} | keys={s['zh_keys']:3d}/{s['en_keys']:3d} | err={s['errors']:2d} | warn={s['warnings']:2d}"
        )

    if all_warnings:
        print(f"\nWarnings ({len(all_warnings)}):")
        for w in all_warnings[:40]:
            print("  WARN:", w)
        if len(all_warnings) > 40:
            print(f"  ... and {len(all_warnings) - 40} more warnings")

    if all_errors:
        print(f"\nErrors ({len(all_errors)}):")
        for e in all_errors[:60]:
            print("  ERR: ", e)
        if len(all_errors) > 60:
            print(f"  ... and {len(all_errors) - 60} more errors")

    if args.json_out:
        report = {
            "stats": stats,
            "error_count": len(all_errors),
            "warning_count": len(all_warnings),
            "errors": all_errors,
            "warnings": all_warnings,
        }
        Path(args.json_out).write_text(
            json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )

    sys.exit(1 if all_errors else 0)


if __name__ == "__main__":
    main()
