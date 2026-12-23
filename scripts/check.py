"""Run after quarto render. Check links within the site, assets and book structure."""
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit
from study import figures, related_terms, scan_url, terms


class BookPage(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids, self.links = set(), []
        self.path = path
        self.source = path.read_text()
        self.feed(self.source)
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            element = attrs["id"]
            assert element not in self.ids, (self.path, element)
            self.ids.add(element)
        for key in ("href", "src"):
            if key in attrs:
                self.links.append(attrs[key])


root = Path("_book").resolve()
pages = {p: BookPage(p) for p in root.glob("*.html")}
assert len(pages) == 11 and not list(root.rglob("*.pdf"))
for path, page in pages.items():
    assert page.source.count("<h1") == 1, path
    assert not re.search(r"<!-- (contents|example|terms|report) -->", page.source)
    assert "OpenAI models" in page.source
    assert {"about.html#edition", "about.html#corrections"}.issubset(page.links), path
    for url in page.links:
        link = urlsplit(url)
        if link.scheme:
            assert link.scheme == "https"
            continue
        target = (root / unquote(link.path)).resolve() if link.path else path
        assert root in target.parents and target.is_file(), (path, url)
        if link.fragment:
            assert unquote(link.fragment) in pages[target].ids, (path, url)

assert scan_url in pages[root / "about.html"].links
assets = root / "assets"
for url in re.findall(r'url\("?([^")]+)"?\)', (assets / "book.css").read_text()):
    assert (assets / url).is_file(), url
records = json.loads((assets / "passages.js").read_text().split(" = ", 1)[1].strip().removesuffix(";"))
assert [r["n"] for r in records] == list(range(1, 82))
glossary = pages[root / "glossary.html"].source
assert glossary.count('<span class="sa" lang="sa-Deva">') == len(terms)
for sa, roman, _, n in terms:
    url = records[n-1]["url"]
    assert f'<a href="{url}"><span class="sa" lang="sa-Deva">{sa}</span><em>{roman}</em>' in glossary, roman
for label, _ in figures["categories"][2]:
    assert label.lower() in records[1]["en"], label
assert "categories of things" not in records[1]["en"]
assert "Sound." in records[32]["terms"] and "Verbal testimony." in records[58]["terms"]
for n, count in ((2, 7), (3, 9), (4, 24), (5, 5), (9, 4), (52, 5)):
    assert len(related_terms[n].split()) == count
for passage in records:
    name, anchor = passage["url"].split("#")
    page = pages[root / name]
    section = page.source.split(f'<section id="{anchor}"', 1)[1].split("</section>")[0]
    assert f'href="{scan_url}#page={passage["page"] + 77}"' in section, passage["n"]
    assert passage["sa"] in re.sub(r"<br>\s*", " ", section), passage["n"]
    assert len(passage["en"]) > 15 and '</span></p>\n<p>' in section
    assert f'href="{passage["url"]}"' in pages[root / "index.html"].source
    for term in related_terms.get(passage["n"], "").split():
        assert f'<em>{term.split("@")[0]}</em>' in section, (passage["n"], term)
assert sum(p.source.count('class="quiz js"') for p in pages.values()) == 8
print(f"Checked {len(pages)} pages, {sum(len(p.links) for p in pages.values())} links, 81 passage pairs and 8 quizzes.")
