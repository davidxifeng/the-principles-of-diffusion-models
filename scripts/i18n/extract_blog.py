#!/usr/bin/env python3
"""
Lossless extractor for src/pages/BlogPost.tsx.
Parses the JSX article body into:
  - src/i18n/locales/blog.structure.json  (complete AST with math[], blockMath[], links[], anchorIds, media)
  - src/i18n/locales/blog.en.json         (flat { id: enText } catalog for translation)
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BLOG_TSX = ROOT / "src/pages/BlogPost.tsx"
OUT_STRUCT = ROOT / "src/i18n/locales/blog.structure.json"
OUT_EN = ROOT / "src/i18n/locales/blog.en.json"


def slugify(text: str) -> str:
    s = text.lower()
    s = re.sub(r"&", " and ", s)
    s = re.sub(r"[^\w\s-]", "", s)
    s = s.strip()
    s = re.sub(r"\s+", "-", s)
    s = re.sub(r"-+", "-", s)
    return s[:80]


def unescape_jsx_str(s: str) -> str:
    s = s.replace("&apos;", "'").replace("&amp;", "&").replace("&quot;", '"')
    s = s.replace("&lt;", "<").replace("&gt;", ">")
    return s


def extract_attr(tag_str: str, attr: str):
    m = re.search(rf'\b{attr}="([^"]*)"', tag_str)
    if m:
        return m.group(1)
    m = re.search(rf"\b{attr}='([^']*)'", tag_str)
    if m:
        return m.group(1)
    m = re.search(rf"\b{attr}=\{{([^}}]*)\}}", tag_str)
    if m:
        val = m.group(1).strip()
        if val.isdigit():
            return int(val)
        if (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
            return val[1:-1]
        return val
    return None


def extract_inline_rich(inner_jsx: str):
    """
    Convert inner JSX of <p>/<li>/<blockquote>/<h1-5> into:
      text with {{m0}}, {{bm0}}, {{a0}}...{{/a0}}, <em>...</em>, <strong>...</strong>
      + math: list[str]
      + block_math: list[str]
      + links: list[dict]
    """
    math_list = []
    block_math_list = []
    links_list = []

    s = re.sub(r"\{/\*[\s\S]*?\*/\}", "", inner_jsx)
    s = re.sub(r'\{\s*["\'](\s*)["\']\s*\}', r"\1", s)

    def repl_math(m):
        expr = m.group(1)
        idx = len(math_list)
        math_list.append(expr)
        return f"{{{{m{idx}}}}}"

    s = re.sub(r'<InlineMath\s+math="((?:[^"\\]|\\.)*)"\s*/>', repl_math, s)

    def repl_block_math(m):
        expr = m.group(1)
        idx = len(block_math_list)
        block_math_list.append(expr)
        return f" {{{{bm{idx}}}}} "

    s = re.sub(r'<BlockMath\s+math="((?:[^"\\]|\\.)*)"\s*/>', repl_block_math, s)

    def repl_link(m):
        attrs = m.group(1)
        body = m.group(2)
        href = extract_attr(attrs, "href") or ""
        target = extract_attr(attrs, "target")
        rel = extract_attr(attrs, "rel")
        cls = extract_attr(attrs, "className")
        meta = {"href": href}
        if target:
            meta["target"] = target
        if rel:
            meta["rel"] = rel
        if cls:
            meta["className"] = cls
        idx = len(links_list)
        links_list.append(meta)
        clean_body = re.sub(r"\s+", " ", body).strip()
        return f"{{{{a{idx}}}}}{clean_body}{{{{/a{idx}}}}}"

    s = re.sub(r"<a\b([^>]*)>([\s\S]*?)</a>", repl_link, s)

    s = unescape_jsx_str(s)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"(\{\{/a\d+\}\})\s+([.,;:!?])", r"\1\2", s)

    return s, math_list, block_math_list, links_list


def strip_plain_for_slug(text: str) -> str:
    s = re.sub(r"</?(?:em|strong|code)>", "", text)
    s = re.sub(r"\{\{/?(?:a|b?m)\d+\}\}", "", s)
    return re.sub(r"\s+", " ", s).strip()


class BlockParser:
    def __init__(self, content: str):
        self.s = re.sub(r"\{/\*[\s\S]*?\*/\}", "", content)
        self.pos = 0
        self.n = len(self.s)
        self.counter = 0
        self.en = {}
        self.used_anchors = set()

    def next_id(self, prefix: str) -> str:
        self.counter += 1
        return f"{prefix}_{self.counter:03d}"

    def unique_anchor(self, title: str, explicit_id: str | None = None) -> str:
        base = explicit_id or slugify(title)
        aid = base
        suffix = 2
        while aid in self.used_anchors:
            aid = f"{base}-{suffix}"
            suffix += 1
        self.used_anchors.add(aid)
        return aid

    def skip_ws(self):
        while self.pos < self.n and self.s[self.pos].isspace():
            self.pos += 1

    def find_matching_close(self, tag: str, start_after_open: int) -> tuple[int, int]:
        depth = 1
        p = start_after_open
        open_re = re.compile(rf"<{tag}\b[^>]*>")
        close_re = re.compile(rf"</{tag}\s*>")
        while p < self.n:
            m_open = open_re.search(self.s, p)
            m_close = close_re.search(self.s, p)
            if not m_close:
                raise ValueError(f"Unclosed <{tag}> near pos {start_after_open}")
            if m_open and m_open.start() < m_close.start():
                if not m_open.group(0).endswith("/>"):
                    depth += 1
                p = m_open.end()
            else:
                depth -= 1
                if depth == 0:
                    return m_close.start(), m_close.end()
                p = m_close.end()
        raise ValueError(f"Unclosed <{tag}>")

    def read_open_tag(self):
        assert self.s[self.pos] == "<"
        p = self.pos + 1
        in_str = None
        brace_depth = 0
        while p < self.n:
            ch = self.s[p]
            if in_str:
                if ch == "\\" and p + 1 < self.n:
                    p += 2
                    continue
                if ch == in_str:
                    in_str = None
            else:
                if ch in ('"', "'"):
                    in_str = ch
                elif ch == "{":
                    brace_depth += 1
                elif ch == "}":
                    brace_depth -= 1
                elif ch == ">" and brace_depth == 0:
                    full = self.s[self.pos : p + 1]
                    m = re.match(r"<([A-Za-z][A-Za-z0-9]*)", full)
                    assert m, f"Bad tag at {self.pos}: {full[:60]}"
                    return m.group(1), full, full.endswith("/>"), p + 1
            p += 1
        raise ValueError(f"Unterminated tag at {self.pos}")

    def parse_children(self, end_pos: int):
        nodes = []
        while True:
            self.skip_ws()
            if self.pos >= end_pos:
                break
            if self.s[self.pos] != "<":
                raise ValueError(
                    f"Unexpected text at pos {self.pos}: {self.s[self.pos:self.pos+80]!r}"
                )
            tag, full, self_closing, after_open = self.read_open_tag()

            if tag == "BlockMath":
                math_expr = extract_attr(full, "math")
                assert math_expr is not None
                nodes.append({"type": "blockMath", "math": math_expr})
                self.pos = after_open
                continue

            if tag == "InteractivePanel":
                panel_id = extract_attr(full, "id")
                title = extract_attr(full, "title")
                src = extract_attr(full, "src")
                height = extract_attr(full, "height")
                assert panel_id and title and src and height is not None
                self.used_anchors.add(panel_id)
                tid = self.next_id("panel")
                self.en[tid] = title
                nodes.append(
                    {
                        "type": "interactive",
                        "panelId": panel_id,
                        "titleId": tid,
                        "src": src,
                        "height": height,
                    }
                )
                self.pos = after_open
                continue

            if tag == "img":
                src = extract_attr(full, "src")
                alt = extract_attr(full, "alt") or ""
                cls = extract_attr(full, "className") or ""
                aid = self.next_id("img")
                self.en[aid] = alt
                nodes.append(
                    {
                        "type": "image",
                        "src": src,
                        "altId": aid,
                        "imgClassName": cls,
                    }
                )
                self.pos = after_open
                continue

            if self_closing:
                self.pos = after_open
                continue

            close_start, close_end = self.find_matching_close(tag, after_open)
            inner = self.s[after_open:close_start]
            cls = extract_attr(full, "className") or ""

            if tag == "section":
                self.pos = after_open
                children = self.parse_children(close_start)
                self.pos = close_end
                nodes.append({"type": "section", "children": children})
            elif tag in ("h1", "h2", "h3", "h4", "h5"):
                text, math_list, bm_list, links_list = extract_inline_rich(inner)
                nid = self.next_id(tag)
                self.en[nid] = text
                anchor_id = self.unique_anchor(strip_plain_for_slug(text), extract_attr(full, "id"))
                node = {
                    "type": "heading",
                    "id": nid,
                    "level": int(tag[1]),
                    "anchorId": anchor_id,
                    "className": cls,
                }
                if math_list:
                    node["math"] = math_list
                if bm_list:
                    node["blockMath"] = bm_list
                if links_list:
                    node["links"] = links_list
                nodes.append(node)
                self.pos = close_end
            elif tag == "p":
                text, math_list, bm_list, links_list = extract_inline_rich(inner)
                nid = self.next_id("p")
                self.en[nid] = text
                node = {"type": "paragraph", "id": nid, "className": cls}
                if math_list:
                    node["math"] = math_list
                if bm_list:
                    node["blockMath"] = bm_list
                if links_list:
                    node["links"] = links_list
                nodes.append(node)
                self.pos = close_end
            elif tag == "blockquote":
                text, math_list, bm_list, links_list = extract_inline_rich(inner)
                nid = self.next_id("q")
                self.en[nid] = text
                node = {"type": "blockquote", "id": nid, "className": cls}
                if math_list:
                    node["math"] = math_list
                if bm_list:
                    node["blockMath"] = bm_list
                if links_list:
                    node["links"] = links_list
                nodes.append(node)
                self.pos = close_end
            elif tag in ("ul", "ol"):
                self.pos = after_open
                raw_items = self.parse_list_items(close_start)
                self.pos = close_end
                nodes.append(
                    {
                        "type": "list",
                        "ordered": tag == "ol",
                        "className": cls,
                        "items": raw_items,
                    }
                )
            elif tag == "div":
                self.pos = after_open
                sub = self.parse_children(close_start)
                self.pos = close_end
                if len(sub) == 1 and sub[0]["type"] == "blockMath":
                    sub[0]["wrapperClassName"] = cls
                    nodes.append(sub[0])
                elif len(sub) == 1 and sub[0]["type"] == "image":
                    sub[0]["wrapperClassName"] = cls
                    nodes.append(sub[0])
                else:
                    nodes.append({"type": "callout", "className": cls, "children": sub})
            else:
                raise ValueError(f"Unsupported block tag <{tag}> at pos {self.pos}")

        return nodes

    def parse_list_items(self, end_pos: int):
        items = []
        while True:
            self.skip_ws()
            if self.pos >= end_pos:
                break
            tag, full, self_closing, after_open = self.read_open_tag()
            assert not self_closing
            close_start, close_end = self.find_matching_close(tag, after_open)
            inner = self.s[after_open:close_start]
            cls = extract_attr(full, "className") or ""
            if tag == "li":
                text, math_list, bm_list, links_list = extract_inline_rich(inner)
                nid = self.next_id("li")
                self.en[nid] = text
                item = {"type": "li", "id": nid, "className": cls}
                if math_list:
                    item["math"] = math_list
                if bm_list:
                    item["blockMath"] = bm_list
                if links_list:
                    item["links"] = links_list
                items.append(item)
                self.pos = close_end
            elif tag == "div":
                self.pos = after_open
                sub = self.parse_children(close_start)
                self.pos = close_end
                assert len(sub) == 1 and sub[0]["type"] == "image"
                sub[0]["wrapperClassName"] = cls
                items.append(sub[0])
            else:
                raise ValueError(f"Unexpected tag <{tag}> inside list")
        return items


def main():
    src = BLOG_TSX.read_text(encoding="utf-8")

    m_hdr = re.search(r"<header[^>]*>([\s\S]*?)</header>", src)
    assert m_hdr
    hdr = m_hdr.group(1)

    m_h1 = re.search(r"<h1[^>]*>([\s\S]*?)</h1>", hdr)
    m_lead = re.search(r'<p className="mt-8[^>]*>([\s\S]*?)</p>', hdr)
    assert m_h1 and m_lead

    title_en = re.sub(r"\s+", " ", m_h1.group(1)).strip()
    lead_en = re.sub(r"\s+", " ", m_lead.group(1)).strip()

    m_body = re.search(r'<div className="space-y-8">([\s\S]*?)</div>\s*</article>', src)
    assert m_body
    body_jsx = m_body.group(1)

    parser = BlockParser(body_jsx)
    en_catalog = {
        "blog.badge": "Accepted to ICLR 2026 Blogpost Track!",
        "blog.title": title_en,
        "blog.lead": lead_en,
        "blog.date": "Date: April 27, 2026",
    }
    nodes = parser.parse_children(len(parser.s))
    en_catalog.update(parser.en)

    OUT_STRUCT.parent.mkdir(parents=True, exist_ok=True)
    OUT_STRUCT.write_text(
        json.dumps(nodes, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    OUT_EN.write_text(
        json.dumps(en_catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    def count_type(ns, t):
        c = 0
        for n in ns:
            if n["type"] == t:
                c += 1
            if "children" in n:
                c += count_type(n["children"], t)
            if "items" in n:
                c += count_type(n["items"], t)
        return c

    def count_field(ns, field):
        c = 0
        for n in ns:
            c += len(n.get(field, [])) if isinstance(n.get(field), list) else 0
            if "children" in n:
                c += count_field(n["children"], field)
            if "items" in n:
                c += count_field(n["items"], field)
        return c

    bm_standalone = count_type(nodes, "blockMath")
    bm_inline = count_field(nodes, "blockMath")
    print(f"Extracted {len(en_catalog)} translatable blog entries -> {OUT_EN.relative_to(ROOT)}")
    print(f"  headings: {count_type(nodes, 'heading')}")
    print(f"  paragraphs: {count_type(nodes, 'paragraph')}")
    print(f"  blockquotes: {count_type(nodes, 'blockquote')}")
    print(f"  list items: {count_type(nodes, 'li')}")
    print(f"  BlockMath: {bm_standalone} standalone + {bm_inline} inline = {bm_standalone + bm_inline}")
    print(f"  InlineMath: {count_field(nodes, 'math')}")
    print(f"  InteractivePanels: {count_type(nodes, 'interactive')}")
    print(f"  Images: {count_type(nodes, 'image')}")


if __name__ == "__main__":
    main()
