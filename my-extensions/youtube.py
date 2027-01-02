#!/usr/bin/env python


import re

from docutils import nodes

# from sphinx.util.compat import Directive
from docutils.parsers.rst import Directive, directives

CONTROL_HEIGHT = 30

# YouTube refuses to play (error 153) when the browser does not tell it which site the player is on.
REFERRER_POLICY = "strict-origin-when-cross-origin"


def get_size(d, key):
    if key not in d:
        return None
    m = re.match(r"(\d+)(|%|px)$", d[key])
    if not m:
        raise ValueError(f"invalid size {d[key]!r}")
    return int(m.group(1)), m.group(2) or "px"


def css(d):
    return "; ".join(sorted("{}: {}".format(*kv) for kv in d.items()))


def video_id(url):
    """Return the id of the video in a "https://www.youtube.com/watch?v=..." address."""
    match = re.search(r"[?&]v=([\w-]{11})(?![\w-])", url)
    if not match:
        raise ValueError(f"no YouTube video id in {url!r}")
    return match[1]


def embed_url(url):
    """Return the address of the player of a video, in its playlist when the address names one."""
    playlist = "&".join(re.findall(r"(?:list|index)=[\w-]+", url))
    return f"https://www.youtube.com/embed/{video_id(url)}" + (f"?{playlist}" if playlist else "")


class youtube(nodes.General, nodes.Element):
    pass


def visit_youtube_node_text(self, node):
    text_to_add = "[YouTube video: {}]".format(node["id"])
    self.states[-1].append((-1, text_to_add))


# The video in the PDF's margin: a QR code to scan from paper, with a play button in its middle, and a
# caption. #1 is the video's id, and #2 the address that the link around both opens.
# Level Q restores up to a quarter of the code, and the button's white ring covers about 9% of it. Scan
# the codes again after changing either. The code holds the short address, without the playlist, because
# a longer one makes it denser.
# It is placed from the edge of the page, so a video in an indented box or list is in the margin too.
# #3 is the number of videos right before it, and moves it below theirs instead of on top of them.
LATEX_MACROS = r"""
\newsavebox{\pidvideobox}
\newcommand{\pidvideo}[3]{%
  \sbox{\pidvideobox}{\parbox[t]{16mm}{\vspace{0pt}\raggedright\href{#2}{%
    \begin{tikzpicture}[x=15mm,y=15mm]
      \node[inner sep=0pt] {\color{accent}\qrcode[height=15mm,level=Q,nolink]{https://youtu.be/#1}};
      \fill[white] (0,0) circle (.165);
      \fill[accent] (0,0) circle (.13);
      \fill[white] (-.04,-.065) -- (-.04,.065) -- (.075,0) -- cycle;
    \end{tikzpicture}\\[0.6ex]
    {\footnotesize\color{accent}Watch the video}}}}%
  \begin{textblock*}{0mm}(0mm,-1cm)
    \begin{tikzpicture}[remember picture,overlay]
      \node[anchor=north west,inner sep=0pt] at ([xshift=13mm]current page.west |- 0,{-#3*30mm}) {\usebox{\pidvideobox}};
    \end{tikzpicture}%
  \end{textblock*}}
"""


def visit_youtube_node_latex(self, node):
    url = node["id"]
    before = 0
    for sibling in reversed(node.parent[: node.parent.index(node)]):
        if isinstance(sibling, youtube):
            before += 1
        elif not isinstance(sibling, (nodes.comment, nodes.target)):
            break
    self.body.append(f"\n\n\\pidvideo{{{video_id(url)}}}{{{url}}}{{{before}}}\n\n")


def visit_youtube_node_html(self, node):
    aspect = node["aspect"]
    width = node["width"]
    height = node["height"]

    if aspect is None:
        aspect = 16, 9

    if (height is None) and (width is not None) and (width[1] == "%"):
        style = {
            "padding-top": f"{CONTROL_HEIGHT}px",
            "padding-bottom": f"{width[0] * aspect[1] / aspect[0]:f}%",
            "width": f"{int(width[0])}{width[1]}",
            "position": "relative",
        }
        self.body.append(self.starttag(node, "div", style=css(style)))
        style = {
            "position": "absolute",
            "top": "0",
            "left": "0",
            "width": "100%",
            "height": "100%",
            "border": "0",
        }
        attrs = {
            "src": embed_url(node["id"]),
            "referrerpolicy": REFERRER_POLICY,
            "style": css(style),
        }
        self.body.append(self.starttag(youtube(), "iframe", **attrs))
        self.body.append("</iframe></div>")
    else:
        if width is None:
            if height is None:
                width = 560, "px"
            else:
                width = height[0] * aspect[0] / aspect[1], "px"
        if height is None:
            height = width[0] * aspect[1] / aspect[0], "px"
        style = {
            "width": f"{int(width[0])}{width[1]}",
            "max-width": "100%",  # a phone is narrower than the video
            "aspect-ratio": f"{int(width[0])} / {int(height[0] + CONTROL_HEIGHT)}",
            "border": "0",
        }
        attrs = {
            "src": embed_url(node["id"]),
            "referrerpolicy": REFERRER_POLICY,
            "style": css(style),
        }
        # A browser does not parse what is written inside an iframe, where starttag would put every label but the
        # first, so each label goes before the frame as an empty span.
        self.body.append("".join(f'<span id="{label}"></span>' for label in node["ids"]))
        self.body.append(self.starttag(youtube(), "iframe", **attrs))
        self.body.append("</iframe>")


def depart_youtube_node(self, node):
    pass


class YouTube(Directive):
    has_content = True
    required_arguments = 1
    optional_arguments = 0
    final_argument_whitespace = False
    option_spec = {
        "width": directives.unchanged,
        "height": directives.unchanged,
        "aspect": directives.unchanged,
    }

    def run(self):
        if "aspect" in self.options:
            aspect = self.options.get("aspect")
            m = re.match(r"(\d+):(\d+)", aspect)
            if m is None:
                raise ValueError(f"invalid aspect ratio {aspect!r}")
            aspect = tuple(int(x) for x in m.groups())
        else:
            aspect = None
        width = get_size(self.options, "width")
        height = get_size(self.options, "height")
        return [youtube(id=self.arguments[0], aspect=aspect, width=width, height=height)]


def add_latex_macros(app, config):
    config.latex_elements["preamble"] = config.latex_elements.get("preamble", "") + LATEX_MACROS


def setup(app):
    app.add_node(
        youtube,
        html=(visit_youtube_node_html, depart_youtube_node),
        text=(visit_youtube_node_text, depart_youtube_node),
        latex=(visit_youtube_node_latex, depart_youtube_node),
    )
    app.add_directive("youtube", YouTube)
    app.add_latex_package("tikz")
    app.add_latex_package("qrcode")
    app.connect("config-inited", add_latex_macros)

    return {"parallel_read_safe": True}
