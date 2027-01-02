"""Put an interactive tool in the HTML edition, and its static figure in every other.

.. code-block:: rst

    .. interactive:: influence
        :ask: Can you move the line even more than model B does?

        .. figure:: ../figures/least-squares/influence-of-outliers.png
            :alt: ...

            The caption, for both editions.

The argument names the script, ``_static/js/interactive/influence.js``. ``:ask:`` is the
question the reader answers before moving anything. The content is the static figure, an
ordinary ``image`` or ``figure`` directive. With ``:keep:`` the figure stays in HTML too, above
the tool: for a figure whose parts the text refers to ("the two shaded panels").

* In HTML the content sits in a ``<div class="pid-interactive">``. When the reader gets near
  it, ``loader.js`` puts the question and the tool in the image's place, above its caption.
  Without JavaScript, in print, or when a script cannot be loaded, the image stays.
* LaTeX, text and epub get the content alone. The question is left out, since there is
  nothing to move.

Only a page that holds a tool loads the loader and the stylesheet. Everything comes from the
book's own ``_static``, and nothing is sent anywhere. To add a tool, see ``CONTRIBUTING.md``.
"""

from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path
from typing import Any

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx import addnodes
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

logger = logging.getLogger(__name__)

TOOLS = Path(__file__).resolve().parents[1] / "_static" / "js" / "interactive"


class interactive(nodes.General, nodes.Element, addnodes.translatable):
    """The static figure of a tool, with the tool's name and question.

    The question is a message of the page's catalogue, like its paragraphs.
    """

    def preserve_original_messages(self) -> None:
        self["original-ask"] = self["ask"]

    def apply_translated_message(self, original_message: str, translated_message: str) -> None:
        if original_message == self["original-ask"]:
            self["ask"] = translated_message

    def extract_original_messages(self) -> list[str]:
        return [self["original-ask"]] if self["original-ask"] else []


class Interactive(SphinxDirective):
    """``.. interactive:: <name>``, with the static figure as its content."""

    required_arguments = 1
    has_content = True
    option_spec = {"ask": directives.unchanged_required, "keep": directives.flag}

    def run(self) -> list[nodes.Node]:
        self.assert_has_content()
        node = interactive(
            tool=self.arguments[0], ask=self.options.get("ask", ""), keep="keep" in self.options
        )
        self.set_source_info(node)
        self.state.nested_parse(self.content, self.content_offset, node)
        if not (TOOLS / f"{node['tool']}.js").is_file():
            logger.warning("interactive: no script %s.js in %s", node["tool"], TOOLS, location=node)
            return node.children
        return [node]


def script(name: str) -> str:
    """The script's address beside ``loader.js``, with a hash: a changed tool is fetched again."""
    return f"{name}.js?v={hashlib.sha256((TOOLS / f'{name}.js').read_bytes()).hexdigest()[:8]}"


def shared() -> dict[str, str]:
    """The files that the tools import from each other, each with its address as ``script`` gives it.

    A browser, and the server's cache, keep a file for hours. A new tool with an old copy of a file
    that it imports does not start.
    """
    found = {
        n
        for f in TOOLS.glob("*.js")
        for n in re.findall(r'from "\./([\w-]+)\.js"', f.read_text("utf-8"))
    }
    return {f"{name}.js": script(name) for name in sorted(found)}


def visit_html(self: Any, node: interactive) -> None:
    data = {"data-tool": node["tool"], "data-script": script(node["tool"]), "data-ask": node["ask"]}
    if node["keep"]:
        data["data-keep"] = ""
    self.body.append(self.starttag(node, "div", CLASS="pid-interactive", **data))


def depart_html(self: Any, node: interactive) -> None:
    self.body.append("</div>\n")


def content_only(self: Any, node: interactive) -> None:
    """Other builders show the static figure as if the directive were not there."""


def add_assets(app: Any, pagename: str, templatename: str, context: dict, doctree: Any) -> None:
    """Load the loader and the stylesheet only on a page that holds a tool."""
    if doctree is not None and next(doctree.findall(interactive), None) is not None:
        # The import map turns every import of a shared file into its address with a hash. It has to
        # come before the first module.
        folder = context["pathto"]("_static/js/interactive/", resource=True)
        imports = {folder + name: folder + address for name, address in shared().items()}
        app.add_js_file(None, body=json.dumps({"imports": imports}), type="importmap", priority=400)
        app.add_js_file("js/interactive/loader.js", type="module")
        app.add_css_file("css/interactive.css")


def setup(app: Any) -> dict[str, Any]:
    plain = (content_only, content_only)
    app.add_node(interactive, html=(visit_html, depart_html), epub=plain, latex=plain, text=plain)
    app.add_directive("interactive", Interactive)
    app.connect("html-page-context", add_assets)
    return {"version": "1.0", "parallel_read_safe": True, "parallel_write_safe": True}
