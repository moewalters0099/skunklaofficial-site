#!/usr/bin/env python3
"""Generate safe static journal pages from content/journal/*.md.

Supports basic paragraphs, headings, lists, and opt-in links. HTML is escaped.
"""
from pathlib import Path
from html import escape
from datetime import datetime
import re
import unicodedata
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "content" / "journal"
OUTPUT = ROOT / "blog"
START = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"index,follow\"><link rel=\"stylesheet\" href=\"../styles.css?v=20261110-brand5\">"
BANNER = (ROOT / "templates" / "blog-home-banner.html").read_text(encoding="utf-8").strip()
HEADER = BANNER + (ROOT / "templates" / "blog-public-header.html").read_text(encoding="utf-8").strip()
FOOTER = (ROOT / "templates" / "blog-home-footer.html").read_text(encoding="utf-8").strip()
FOOTER_STYLES = '<link rel="stylesheet" href="/assets/store-footer.css?v=2"><link rel="stylesheet" href="/assets/blog-home-footer.css"><link rel="stylesheet" href="/assets/blog-home-banner.css"><script defer src="/assets/public-header-cart.js"></script>'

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

def inline(text, allow_links):
    if not allow_links:
        return escape(text)
    parts = []
    end = 0
    for match in re.finditer(r"\[([^\]\n]+)\]\(([^\s)]+)\)", text):
        parts.append(escape(text[end:match.start()]))
        label, href = match.groups()
        url = urlsplit(href) if re.fullmatch(r"[a-zA-Z0-9:/?&=._%#~+-]+", href) else None
        if url and ((url.scheme == "https" and url.hostname) or
                    (href.startswith("/") and not href.startswith("//"))):
            parts.append(f'<a href="{escape(href, quote=True)}">{escape(label)}</a>')
        else:
            parts.append(escape(match.group()))
        end = match.end()
    parts.append(escape(text[end:]))
    return "".join(parts)


def markdown(text, allow_links=False):
    out, listing = [], False
    headings, used_ids = [], set()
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
            out.append("<li>" + inline(line[2:], allow_links) + "</li>")
        else:
            if listing:
                out.append("</ul>")
                listing = False
            level = len(line) - len(line.lstrip("#"))
            if 1 <= level <= 3 and line[level:level+1] == " ":
                label = line[level+1:]
                ascii_label = unicodedata.normalize("NFKD", label).encode("ascii", "ignore").decode()
                stem = "guide-" + (re.sub(r"[^a-z0-9]+", "-", ascii_label.lower()).strip("-") or "section")
                anchor, suffix = stem, 2
                while anchor in used_ids:
                    anchor = f"{stem}-{suffix}"
                    suffix += 1
                used_ids.add(anchor)
                headings.append((anchor, label))
                out.append(f'<h{level} id="{anchor}">{escape(label)}</h{level}>')
            else:
                out.append("<p>" + inline(line, allow_links) + "</p>")
    if listing:
        out.append("</ul>")
    return "\n".join(out), headings

def table_of_contents(headings):
    count = len(headings)
    if not count:
        return ""
    sections = "section" if count == 1 else "sections"
    links = "".join(f'<li><a href="#{anchor}">{escape(label)}</a></li>'
                    for anchor, label in headings)
    return (f'<details class="blog-toc"><summary><span>IN THIS GUIDE</span> '
            f'<small>{count} {sections}</small></summary>'
            f'<nav aria-label="In this guide"><ol>{links}</ol></nav></details>')


GUIDE_STYLES = '<link rel="stylesheet" href="/assets/blog-guides.css?v=category-views">'
HELP_CARD = (ROOT / "templates" / "blog-help-card.html").read_text(encoding="utf-8").strip()
POST_EXTRAS = (ROOT / "templates" / "blog-post-extras.html").read_text(encoding="utf-8").strip()
LOGO = "/assets/skunk-logo-black.svg"


def featured_media(image, alt, lazy=False):
    fallback = " blog-media-logo" if image == LOGO else ""
    loading = ' loading="lazy"' if lazy else ""
    return f'<div class="blog-media{fallback}"><img src="{escape(image, quote=True)}" alt="{escape(alt, quote=True)}"{loading} width="640" height="400"></div>'


def article_meta(category, minutes, date=""):
    published = f'<time datetime="{date}">{date}</time>' if date else ""
    return f'<div class="blog-meta"><span class="blog-category">{category}</span><span>{minutes} min read</span>{published}</div>'


def main():
    posts = []
    for source in sorted(CONTENT.glob("*.md")):
        if source.name == "README.md" or not re.fullmatch(r"[a-z0-9-]+", source.stem):
            continue
        meta, body = metadata(source.read_text(encoding="utf-8"))
        if not meta.get("title"):
            continue
        slug = source.stem
        title = escape(meta["title"], quote=True)
        date = escape(meta.get("date", "")[:10])
        summary = escape(meta.get("summary", ""))
        category = escape(meta.get("category") or "Digital Literacy", quote=True)
        minutes = max(1, (len((meta.get("summary", "") + " " + body).split()) + 219) // 220)
        image = meta.get("image", "")
        if not re.fullmatch(r"/assets/[\w./-]+\.(?:avif|gif|jpe?g|png|svg|webp)", image, flags=re.I) or ".." in image.split("/") or not (ROOT / image.lstrip("/")).is_file():
            image = LOGO
        alt = meta.get("image_alt", "") if image != LOGO else meta.get("fallback_alt", "")
        article_body, headings = markdown(body, allow_links=meta.get("links") == "true")
        seo_title = escape(meta["seo_title"]) if meta.get("seo_title") else f"{title} | SKUNKLA Blog"
        description = escape(meta.get("meta_description", ""), quote=True)
        seo_meta = f'<meta name="description" content="{description}">' if description else ""
        if meta.get("canonical") == "true":
            seo_meta += f'<link rel="canonical" href="https://skunklaofficial.com/blog/{slug}">'
        article = f'{START}<title>{seo_title}</title>{seo_meta}{FOOTER_STYLES}{GUIDE_STYLES}</head><body>{HEADER}<main id="main"><article class="journal-article"><header class="blog-intro blog-post-hero"><div class="blog-wrap"><nav class="blog-crumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/blog/">Blog</a><span aria-hidden="true">/</span><span aria-current="page">{title}</span></nav>{article_meta(category, minutes, date)}<h1>{title}</h1></div></header><div class="blog-post-content">{featured_media(image, alt)}{table_of_contents(headings)}<p class="blog-post-summary">{summary}</p><div class="article-body">{article_body}</div></div>{POST_EXTRAS.replace("<!-- blog-help -->", HELP_CARD)}</article></main>{FOOTER}</body></html>'
        (OUTPUT / (slug + ".html")).write_text(article, encoding="utf-8")
        posts.append((meta.get("date", ""), slug, title, summary, category, minutes, image, alt))
    posts.sort(reverse=True)
    cards = "".join(f'<article class="feature" data-category="{category}">{featured_media(image, alt, lazy=True)}<div class="blog-card-copy">{article_meta(category, minutes)}<h2>{title}</h2><p>{summary}</p><a href="./{slug}.html" aria-label="Read more: {title}">Read More →</a></div></article>' for date, slug, title, summary, category, minutes, image, alt in posts)
    if not cards:
        cards = '<p>Articles will appear here once published.</p>'
    index = f'{START}<title>Cannabis Blog &amp; Guides | SKUNKLA Official</title>{GUIDE_STYLES}<script defer src="/assets/blog-guides.js?v=edibles-skunkla"></script>{FOOTER_STYLES}</head><body>{HEADER}<main id="main"><section class="blog-intro"><div class="blog-wrap"><nav class="blog-crumb" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <span id="guide-crumb" aria-current="page">Blog</span></nav><span class="blog-intro-badge">Cannabis Blog &amp; Guides</span><h1>Cannabis Blog &amp; Guides</h1><h2>Cannabis Education From SKUNKLA — Strain Guides, Edible Tips &amp; Shipping Help.</h2><p>Explore practical cannabis guides from SKUNKLA, including strain education, edible dosing tips, product comparisons, ordering advice, and discreet shipping information. Whether you are choosing flower, vapes, concentrates, pre-rolls, or THC edibles, our blog is built to help you understand the products, compare options, and shop with more confidence. Read our latest guides to learn what to expect, how to pick the right cannabis product, and how to get the best experience from your order.</p></div></section><section class="blog-layout blog-wrap" aria-label="Blog posts"><div id="guide-results" tabindex="-1" role="region" aria-label="Guide results"><div class="blog-grid">{cards}</div><div id="guide-empty" class="blog-no-results" hidden><p role="status"></p><a href="/blog/">Browse all guides</a></div><nav id="guide-pages" class="blog-pages" aria-label="Blog pagination" hidden></nav></div><aside class="blog-sidebar" aria-label="Guide tools"><form class="blog-search" role="search" action="/blog/#guide-results" method="get"><input type="hidden" name="category" id="guide-query-category" disabled><label for="guide-query">Search Guides</label><div class="blog-search-row"><input id="guide-query" name="q" type="search" placeholder="Search articles…"><button type="submit" aria-label="Search articles"><span class="blog-search-icon" aria-hidden="true"></span></button></div><p id="guide-status" role="status"></p></form><section class="blog-categories" aria-labelledby="guide-categories"><h2 id="guide-categories">Categories</h2><ul><li><a data-guide-category="Edibles" href="/blog/?category=Edibles">Edibles</a></li><li><a data-guide-category="Flower" href="/blog/?category=Flower">Flower</a></li><li><a data-guide-category="Concentrates" href="/blog/?category=Concentrates">Concentrates</a></li><li><a data-guide-category="Vapes" href="/blog/?category=Vapes">Vapes</a></li><li><a data-guide-category="Buying Guides" href="/blog/?category=Buying%20Guides">Buying Guides</a></li></ul><a id="guide-clear-category" href="/blog/" hidden>Clear category</a></section>{HELP_CARD}</aside></section></main>{FOOTER}</body></html>'
    (OUTPUT / "index.html").write_text(index, encoding="utf-8")
    print(f"Generated {len(posts)} journal articles")

if __name__ == "__main__":
    main()
