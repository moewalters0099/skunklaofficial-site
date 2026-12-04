#!/usr/bin/env python3
"""Generate safe static journal pages from content/journal/*.md.

Only basic paragraphs, headings, and lists are supported. HTML is escaped.
"""
from pathlib import Path
from html import escape
from datetime import datetime
import re

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "content" / "journal"
OUTPUT = ROOT / "blog"
START = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"index,follow\"><link rel=\"stylesheet\" href=\"../styles.css?v=20261110-brand5\">"
HEADER = '<div class="announcement">WELCOME TO THE OFFICIAL SKUNKLA WEBSITE</div><header class="site-header"><a class="brand" href="../index.html"><img class="brand-image" src="../assets/skunk-logo-black.svg" alt="SKUNKLA"></a><nav aria-label="Main navigation"><a href="../index.html">Home</a><a href="/about">About</a><a href="./index.html">Blog</a><a href="../contact.html">Contact</a></nav></header>'
FOOTER = '''<footer class="blog-footer">
  <div class="blog-footer-grid">
    <div class="blog-footer-brand">
      <a class="blog-footer-logo" href="/"><img src="/assets/skunk-logo-black.svg" alt="SKUNKLA home" width="164" height="48" loading="lazy"></a>
      <p><strong>Cannabis education from SKUNKLA</strong></p>
      <p>Explore cannabis guides, learn about SKUNKLA, and browse the informational catalog.</p>
    </div>
    <nav aria-label="Collections">
      <h2>Collections</h2>
      <ul>
        <li><a href="/category-flower.html">Flower</a></li>
        <li><a href="/category-edibles.html">Edibles</a></li>
        <li><a href="/category-vapes.html">Vapes</a></li>
        <li><a href="/catalog.html">View catalog</a></li>
      </ul>
    </nav>
    <nav aria-label="Legal">
      <h2>Legal</h2>
      <ul>
        <li><a href="/terms-and-conditions.html">Terms and Conditions</a></li>
        <li><a href="/privacy-policy.html">Privacy Policy</a></li>
      </ul>
    </nav>
    <nav aria-label="Company">
      <h2>Company</h2>
      <ul>
        <li><a href="/about.html">About</a></li>
        <li><a href="/contact.html">Contact Us</a></li>
        <li><a href="/blog/" aria-current="location">Blog</a></li>
      </ul>
    </nav>
  </div>
  <div class="blog-footer-bottom">
    <small>© 2026 SKUNKLA. All rights reserved.</small>
    <small id="blog-site-notice">Informational website · No online purchases or payments</small>
  </div>
</footer>'''
INDEX_FOOTER = FOOTER.replace('aria-current="location"', 'aria-current="page"')
FOOTER_STYLES = '<link rel="stylesheet" href="/assets/blog-footer.css">'

def metadata(text):
    if not text.startswith("---\n"):
        return {}, text
    parts = text.split("---\n", 2)
    if len(parts) < 3:
        return {}, text
    data = {}
    for line in parts[1].splitlines():
        if ":" in line:
            key, value = line.split(":", 1)
            data[key.strip()] = value.strip().strip('"').strip("'")
    return data, parts[2]

def markdown(text):
    out, listing = [], False
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            if listing:
                out.append("</ul>")
                listing = False
            continue
        if line.startswith("- "):
            if not listing:
                out.append("<ul>")
                listing = True
            out.append("<li>" + escape(line[2:]) + "</li>")
        else:
            if listing:
                out.append("</ul>")
                listing = False
            level = len(line) - len(line.lstrip("#"))
            if 1 <= level <= 3 and line[level:level+1] == " ":
                out.append(f"<h{level}>{escape(line[level+1:])}</h{level}>")
            else:
                out.append("<p>" + escape(line) + "</p>")
    if listing:
        out.append("</ul>")
    return "\n".join(out)

def main():
    posts = []
    for source in sorted(CONTENT.glob("*.md")):
        if source.name == "README.md" or not re.fullmatch(r"[a-z0-9-]+", source.stem):
            continue
        meta, body = metadata(source.read_text(encoding="utf-8"))
        if not meta.get("title"):
            continue
        slug = source.stem
        title = escape(meta["title"])
        date = escape(meta.get("date", "")[:10])
        summary = escape(meta.get("summary", ""))
        article = f'{START}<title>{title} | SKUNKLA Blog</title>{FOOTER_STYLES}</head><body>{HEADER}<main id="main"><article class="journal-article"><a href="./index.html">← Back to Blog</a><p class="kicker">{date}</p><h1>{title}</h1><p>{summary}</p><div class="article-body">{markdown(body)}</div></article></main>{FOOTER}</body></html>'
        (OUTPUT / (slug + ".html")).write_text(article, encoding="utf-8")
        posts.append((meta.get("date", ""), slug, title, summary, escape(meta.get("category", ""), quote=True)))
    posts.sort(reverse=True)
    cards = "".join(f'<article class="feature" data-category="{category}"><img src="/assets/skunk-logo-black.svg" alt="" width="300" height="105" loading="lazy"><span class="kicker">{escape(date[:10])}</span><h2>{title}</h2><p>{summary}</p><a href="./{slug}.html">Read article →</a></article>' for date, slug, title, summary, category in posts)
    if not cards:
        cards = '<p>Articles will appear here once published.</p>'
    index = f'{START}<title>Cannabis Blog &amp; Guides | SKUNKLA Official</title><link rel="stylesheet" href="/assets/blog-guides.css?v=categories"><script defer src="/assets/blog-guides.js?v=categories"></script>{FOOTER_STYLES}</head><body>{HEADER}<main id="main"><section class="blog-intro"><div class="blog-wrap"><nav class="blog-crumb" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <span aria-current="page">Blog</span></nav><span class="blog-intro-badge">Cannabis Blog &amp; Guides</span><h1>Cannabis Blog &amp; Guides</h1><h2>Cannabis Education From SKUNKLA — Strain Guides, Edible Tips &amp; Shipping Help.</h2><p>Explore practical cannabis guides from SKUNKLA, including strain education, edible dosing tips, product comparisons, ordering advice, and discreet shipping information. Whether you are choosing flower, vapes, concentrates, pre-rolls, or THC edibles, our blog is built to help you understand the products, compare options, and shop with more confidence. Read our latest guides to learn what to expect, how to pick the right cannabis product, and how to get the best experience from your order.</p></div></section><section class="blog-layout blog-wrap" aria-label="Blog posts"><div id="guide-results" tabindex="-1" role="region" aria-label="Guide results"><div class="blog-grid">{cards}</div><p id="guide-empty" class="blog-no-results" hidden></p><nav id="guide-pages" class="blog-pages" aria-label="Blog pagination" hidden></nav></div><aside class="blog-sidebar" aria-label="Guide tools"><form class="blog-search" role="search"><label for="guide-query">Search Guides</label><div class="blog-search-row"><input id="guide-query" type="search" placeholder="Search articles…"><button type="submit" aria-label="Search articles"><span class="blog-search-icon" aria-hidden="true"></span></button></div><p id="guide-status" role="status"></p></form><section class="blog-categories" aria-labelledby="guide-categories"><h2 id="guide-categories">Categories</h2><ul><li><button type="button" data-guide-category="Edibles" aria-pressed="false">Edibles</button></li><li><button type="button" data-guide-category="Flower" aria-pressed="false">Flower</button></li><li><button type="button" data-guide-category="Concentrates" aria-pressed="false">Concentrates</button></li><li><button type="button" data-guide-category="Vapes" aria-pressed="false">Vapes</button></li><li><button type="button" data-guide-category="Buying Guides" aria-pressed="false">Buying Guides</button></li></ul><button id="guide-clear-category" type="button" hidden>Clear category</button></section></aside></section></main>{INDEX_FOOTER}</body></html>'
    (OUTPUT / "index.html").write_text(index, encoding="utf-8")
    print(f"Generated {len(posts)} journal articles")

if __name__ == "__main__":
    main()
