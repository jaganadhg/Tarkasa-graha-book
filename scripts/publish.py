"""Decorate the Quarto book and build a local search index. No extra packages."""
from html import escape
import json
import os
from pathlib import Path
import re
import unicodedata
from urllib.parse import urlencode

from study import chapters, checks, figures, related_terms, scan_offset, scan_url, terms, word_forms

output = Path("_book")
titles = {}
records = {}
for slug, start, pages in chapters:
    source = Path(slug + ".qmd").read_text()
    titles[slug] = source.splitlines()[0].removeprefix("# ")
    entries = re.findall(r"^## (.+?) \{#s(\d+)\}\n\n\[(.*?)\]\{.sa lang=sa-Deva\}\n\n(.*?)(?=\n## |\Z)", source, re.M | re.S)
    assert len(entries) == len(pages), slug
    for j, (title, n, sa, en) in enumerate(entries):
        number = int(n)
        assert number == start + j == len(records) + 1
        records[number] = dict(n=number, url=f"{slug}.html#s{n}", title=title, page=pages[j],
                               sa=sa.replace("\\\n", " "), en=" ".join(en.split("<!--")[0].replace("*", "").split()))
assert len(records) == 81
section_terms = {n: [] for n in records}
by_name = {}
for term in terms:
    sa, roman, gloss, n = term
    section_terms[n].append(term)
    by_name[f"{roman}@{n}"] = term
    # An ambiguous headword must be qualified with its passage number.
    by_name[roman] = term if roman not in by_name else None
for n, names in related_terms.items():
    for name in names.split():
        term = by_name[name]
        assert term and term not in section_terms[n], (n, name)
        section_terms[n].append(term)
for n, record in records.items():
    # Index each definition at its main passage, and the headwords wherever shown.
    record["terms"] = " ".join(gloss for _, _, gloss, num in section_terms[n] if num == n)
    record["forms"] = " ".join([word_forms.get(n, "")] + [t[0] for t in section_terms[n]])
(output / "assets/passages.js").write_text("const passages = " + json.dumps(list(records.values()), ensure_ascii=False) + ";\n")


def icon(name):
    return f'<svg aria-hidden="true"><use href="#{name}"></use></svg>'


def illustration(i):
    return f'<span class="art art-{i}" aria-hidden="true"></span>'


def passage_links(start, count, local=False):
    links = []
    for num in range(start, start + count):
        r = records[num]
        href = f"#s{num}" if local else r["url"]
        links.append(f'<a href="{href}"><small>§{num}</small>{escape(r["title"])}</a>')
    return "".join(links)


def contents():
    grid, listing = [], []
    for i, (slug, start, pages) in enumerate(chapters, 1):
        last = start + len(pages) - 1
        grid.append(f'''<a class="card" href="{slug}.html">{illustration(i)}
        <div><span class="kicker">Chapter {i:02}</span><h3>{titles[slug]}</h3>
        <small>Passages {start}–{last}</small></div>{icon("arrow")}</a>''')
        listing.append(f'<section><h3>{i:02} · {titles[slug]}</h3>{passage_links(start, len(pages))}</section>')
    return (f'<div id="chapters">{"".join(grid)}</div>'
            f'<div id="passages" hidden>{"".join(listing)}</div>')


def figure(slug):
    title, art, items = figures[slug]
    steps = "".join(f'<details name="example" {"open" if i == 0 else ""}><summary>{name}</summary>'
                    f'<p>{text}</p></details>' for i, (name, text) in enumerate(items))
    image = illustration(art) if art else '<div class="weave" role="img" aria-label="Interlaced green and gold threads"></div>'
    return f'''<figure><figcaption><span class="kicker">Explore</span>{title}</figcaption>
    <div class="explore">{image}<div>{steps}</div></div></figure>'''


def quiz(slug):
    question, choices, correct, explanation = checks[slug]
    buttons = "".join(f'<button type="button" aria-pressed="false">{choice}</button>' for choice in choices)
    return f'''<div class="quiz js" data-answer="{correct}" role="group" aria-labelledby="question">
    <span class="kicker">Check your understanding</span><h2 id="question">{question}</h2>
    <div>{buttons}</div><p role="status" data-why="{explanation}"></p></div>'''


def turn(index, delta):
    other = index + delta
    if other == -1:
        name, url = "Contents", "index.html#contents"
    elif other == len(chapters):
        name, url = "Glossary", "glossary.html"
    else:
        key = chapters[other][0]
        name, url = titles[key], key + ".html"
    return f'<a href="{url}">{icon("arrow")}{name}</a>'


def vocabulary(n):
    items = []
    for sa, roman, gloss, target in section_terms[n]:
        link = "" if n == target else f' <a href="{records[target]["url"]}">§{target}</a>'
        items.append(f'<li><span class="sa" lang="sa-Deva">{sa}</span> <em>{roman}</em> · {escape(gloss)}{link}</li>')
    return "".join(items)


def chapter(html, index):
    slug, start, pages = chapters[index]
    end = start + len(pages) - 1
    nav = f'''<aside><a class="kicker" href="index.html#contents">{icon("list")} Chapters</a>
    <nav aria-label="Chapters">''' + "".join(
        f'<a href="{s}.html" ' + ('aria-current="page"' if s == slug else '') +
        f'><small>{i:02}</small>{titles[s]}</a>' for i, (s, _, _) in enumerate(chapters, 1)) + '</nav></aside>'
    heading = f'''<div class="reader">{nav}<article><div class="chapter-heading">
    <div><div class="kicker">Chapter {index+1:02} &nbsp; · &nbsp; Passages {start}–{end}</div>
    <h1>{titles[slug]}</h1></div>{illustration(index+1)}</div>'''
    jump = f'''<details class="jump"><summary>Jump to a passage {icon("down")}</summary>
    <nav aria-label="In this chapter">{passage_links(start, len(pages), True)}</nav></details>'''
    html = html.replace('<section id="s' + str(start) + '"', jump + '<section id="s' + str(start) + '"')
    for n in range(start, end + 1):
        title = escape(records[n]["title"], quote=False)
        page = records[n]["page"]
        meta = f'''<div class="meta"><a class="kicker" href="#s{n}">§ {n}</a>
        <a class="scan" href="{scan_url}#page={page + scan_offset}" target="_blank" rel="noopener"
           aria-label="Open printed page {page} in the source PDF (36 MB, new tab)"
           title="View the 1930 edition (PDF, 36 MB, new tab)">p. {page} ↗</a>
        <button class="plain js mark" data-n="{n}" aria-label="Bookmark passage {n}" title="Bookmark passage {n}" aria-pressed="false">{icon("bookmark")}</button></div>'''
        h = f"<h2>{title}</h2>"
        assert h in html, (slug, n, h)
        html = html.replace(h, meta + h, 1)
        vocab = vocabulary(n)
        if vocab:
            pos = html.index("</section>", html.index(f'id="s{n}"'))
            note = f'<details class="vocab"><summary>Key terms</summary><ul>{vocab}</ul></details>'
            html = html[:pos] + note + html[pos:]
    tail = f'''{quiz(slug)}<nav class="turn" aria-label="Continue reading">
    {turn(index, -1)}{turn(index, 1)}</nav></article></div>'''
    return heading + html.replace("<!-- example -->", figure(slug)) + tail


def report_link():
    # GitHub Actions sets this for the repository publishing the book.
    repo = os.environ.get("GITHUB_REPOSITORY", "")
    if not re.fullmatch(r"[\w.-]+/[\w.-]+", repo):
        return ("<p>Open an issue in the book’s GitHub repository or send your "
                "correction to the person who shared this copy with you.</p>")
    body = ("**Passage number or page**\n\n"
            "**Text as displayed and script used**\n\n"
            "**Suggested correction**\n\n"
            "**Source or explanation (optional)**\n")
    query = urlencode({"body": body})
    return f'<p><a href="https://github.com/{repo}/issues/new?{query}">Suggest a correction on GitHub</a></p>'


def glossary():
    def sort_key(term):
        return "".join(c for c in unicodedata.normalize("NFD", term[1]) if not unicodedata.combining(c))

    controls = '''<div class="js term-search">
    <label for="term-filter">Find a Sanskrit term or English meaning</label>
    <input id="term-filter" type="search" autocomplete="off" spellcheck="false" aria-controls="glossary-list">
    <span role="status" id="term-count"></span></div>'''
    return controls + '<div class="gloss" id="glossary-list">' + "".join(
        f'<a href="{records[n]["url"]}"><span class="sa" lang="sa-Deva">{sa}</span><em>{roman}</em>'
        f'<span>{escape(gloss)}</span><small>§{n}</small></a>'
        for sa, roman, gloss, n in sorted(terms, key=sort_key)) + "</div>"


for i, slug in enumerate([c[0] for c in chapters] + ["index", "glossary", "about"]):
    file = output / f"{slug}.html"
    if not file.exists():
        continue
    html = file.read_text()
    if 'data-edition="reader"' in html:
        continue  # already processed in an incremental preview
    head, body = html.split('<main id="main" class="wrap">')
    content, tail = body.split("</main>")
    content = re.sub(r'<header id="title-block-header".*?</header>', "", content, flags=re.S)
    if slug == "index":
        content = re.sub(r'<h1 class="unnumbered">.*?</h1>', "", content)
        content = content.replace("<!-- contents -->", contents())
    elif slug in ("about", "glossary"):
        name = "Glossary" if slug == "glossary" else "About this book"
        if slug == "glossary":
            content = content.replace("<!-- terms -->", glossary())
        else:
            content = content.replace("<!-- report -->", report_link())
        content = f'<article class="info {slug}"><h1>{name}</h1>' + content + '</article>'
    else:
        content = chapter(content, i)
    if slug != "index":
        head = head.replace("</title>", " · Tarkasaṃgraha</title>")
    head = head.replace("<body>", '<body data-edition="reader">')
    file.write_text('<!DOCTYPE html>\n' + head.lstrip().removeprefix("<!DOCTYPE html>") +
                    '<main id="main" class="wrap">' + content + "</main>" + tail)
(output / ".nojekyll").touch()
