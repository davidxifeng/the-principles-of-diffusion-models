#!/usr/bin/env python3
"""
Extract translatable strings (HTML rich blocks, SVG <text>, attributes, JS UI/Canvas labels)
from all 15 interactive HTML assets in public/assets/*.html into src/i18n/assets/en/<demo>.json.
"""

import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ASSETS_DIR = ROOT / "public/assets"
OUT_EN_DIR = ROOT / "src/i18n/assets/en"

# Match tags whose whole innerHTML (often containing <strong>/<em>/<code>) should be translated as one unit
RICH_TAGS = {"h1", "h2", "h3", "h4", "p", "button", "label", "th", "td", "li"}
RICH_CLASSES = {"desc", "note", "panel-title", "slider-label", "role", "subtitle", "caption", "legend", "badge", "hint", "info", "status", "formula-note", "tag", "tab"}


def norm(s: str) -> str:
    return re.sub(r"\s+", " ", s or "").strip()


def has_translatable_words(s: str) -> bool:
    plain = re.sub(r"<[^>]+>", " ", s)
    plain = re.sub(r"&[a-zA-Z0-9#]+;", " ", plain)
    words = re.findall(r"[A-Za-z]{2,}", plain)
    if not words:
        return False
    # Skip pure formula/variable/unit snippets
    skip = {
        "px", "em", "rem", "ms", "rgb", "rgba", "hsl", "svg", "id", "dx", "dt", "ds",
        "du", "exp", "log", "sin", "cos", "tan", "snr", "mse", "ode", "sde", "cm", "ctm", "mf",
        "vp", "ve", "ddpm", "ddim", "pf", "fm", "pdf", "nfe",
    }
    return any(w.lower() not in skip for w in words)


def extract_from_html(html: str) -> dict[str, str]:
    entries: dict[str, str] = {}

    def add(raw: str):
        key = norm(raw)
        if not key or len(key) > 1500:
            return
        if not has_translatable_words(key):
            return
        # Skip strings containing <input> or <select> or <canvas> or <svg>
        if re.search(r"<(?:input|select|canvas|svg|script|style|img|button)\b", key, re.I):
            return
        entries[key] = key

    # 1. <title>
    m_title = re.search(r"<title[^>]*>([\s\S]*?)</title>", html, re.I)
    if m_title:
        add(m_title.group(1))

    # Separate body without <script> and <style>
    body_clean = re.sub(r"<script\b[^>]*>[\s\S]*?</script>", "", html, flags=re.I)
    body_clean = re.sub(r"<style\b[^>]*>[\s\S]*?</style>", "", body_clean, flags=re.I)

    # 2. Rich block innerHTML for headings, p, button, label, div.desc/note/panel-title/etc., svg <text>
    for tag in ("h1", "h2", "h3", "h4", "p", "button", "label", "option", "th", "td", "li", "text"):
        for m in re.finditer(rf"<{tag}\b([^>]*)>([\s\S]*?)</{tag}>", body_clean, re.I):
            inner = m.group(2)
            # If inner contains nested interactive/form elements (like <input> inside <label>), skip innerHTML and let text nodes handle it
            if re.search(r"<(?:input|select|canvas|svg|div|p|table|ul|ol|button)\b", inner, re.I):
                continue
            add(inner)

    for m in re.finditer(r'<div\b[^>]*class="([^"]*)"[^>]*>([\s\S]*?)</div>', body_clean, re.I):
        cls_tokens = set(m.group(1).split())
        inner = m.group(2)
        if cls_tokens & RICH_CLASSES:
            if not re.search(r"<(?:input|select|canvas|svg|div|button)\b", inner, re.I):
                add(inner)

    # Also capture standalone <span> / <div ...> direct text nodes via HTMLParser
    class LeafTextCollector(HTMLParser):
        def __init__(self):
            super().__init__()
            self.ignore = 0
            self.texts = []
        def handle_starttag(self, tag, attrs):
            if tag in ("script", "style", "title"):
                self.ignore += 1
        def handle_endtag(self, tag):
            if tag in ("script", "style", "title") and self.ignore > 0:
                self.ignore -= 1
        def handle_data(self, data):
            if self.ignore == 0:
                t = norm(data)
                if t and has_translatable_words(t):
                    self.texts.append(t)

    col = LeafTextCollector()
    col.feed(body_clean)
    # Add leaf text nodes that aren't already substrings of a rich entry (to keep dictionary lean,
    # while still capturing text inside <span id="..."> or mixed <label><input/> text</label>)
    rich_keys = list(entries.keys())
    for t in col.texts:
        if t in entries:
            continue
        covered = any(t in rk for rk in rich_keys)
        if not covered:
            add(t)

    # 3. Extract JS string literals used in fillText(), textContent =, innerHTML =, button labels
    scripts = "\n".join(re.findall(r"<script\b[^>]*>([\s\S]*?)</script>", html, flags=re.I))
    # Static single/double quoted literals in fillText / textContent / innerHTML / title / label / desc / name
    js_patterns = [
        r"""fillText\s*\(\s*(['"])((?:\\.|(?!\1).)*)\1""",
        r"""textContent\s*=\s*(['"])((?:\\.|(?!\1).)*)\1""",
        r"""innerHTML\s*=\s*(['"])((?:\\.|(?!\1).)*)\1""",
        r"""\b(?:label|title|desc|note|sub|name|text|caption|btn)\s*:\s*(['"])((?:\\.|(?!\1).)*)\1""",
        r"""\?\s*(['"])((?:\\.|(?!\1).)*)\1\s*:\s*(['"])((?:\\.|(?!\3).)*)\3""",
    ]
    for pat in js_patterns:
        for m in re.finditer(pat, scripts):
            groups = m.groups()
            for idx in range(1, len(groups), 2):
                lit = groups[idx]
                if not lit or lit.startswith("#") or lit.startswith("rgb") or lit.startswith("hsl"):
                    continue
                if re.match(r"^[a-z0-9_-]+$", lit):  # skip CSS/ID tokens
                    continue
                if re.match(r"^[\d.]+px\b", lit):
                    continue
                if "font" in lit.lower() or "sans-serif" in lit.lower() or "monospace" in lit.lower():
                    continue
                add(lit)

    # Template literals in fillText(`...`) -> convert ${...} to {0}, {1} pattern rules!
    for m in re.finditer(r"fillText\s*\(\s*`([^`]*)`", scripts):
        tpl = m.group(1)
        idx = 0
        def repl_interp(_):
            nonlocal idx
            out = f"{{{idx}}}"
            idx += 1
            return out
        pattern_key = re.sub(r"\$\{[^}]+\}", repl_interp, tpl)
        if has_translatable_words(re.sub(r"\{\d+\}", "", pattern_key)):
            entries[pattern_key] = pattern_key

    return entries


def main():
    OUT_EN_DIR.mkdir(parents=True, exist_ok=True)
    html_files = sorted(ASSETS_DIR.glob("*.html"))
    total = 0
    for f in html_files:
        data = extract_from_html(f.read_text(encoding="utf-8"))
        out_path = OUT_EN_DIR / f"{f.stem}.json"
        out_path.write_text(
            json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        total += len(data)
        print(f"  {f.name:55s} -> {len(data):3d} entries")
    print(f"Extracted {total} total translatable strings across {len(html_files)} interactive HTML assets.")


if __name__ == "__main__":
    main()
