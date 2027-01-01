"""The web player of a video (my-extensions/youtube.py)."""

import importlib
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
youtube = importlib.import_module("my-extensions.youtube")


@pytest.mark.parametrize("width", [None, (100, "%")])
def test_player_tells_youtube_which_site_it_is_on(width):
    """Without a referrer YouTube shows "Error 153" in place of the video."""
    body = []
    translator = SimpleNamespace(
        body=body,
        starttag=lambda node, tag, **attrs: f"<{tag} " + " ".join(f'{k}="{v}"' for k, v in attrs.items()) + ">",
    )
    url = "https://www.youtube.com/watch?v=tXOCOMtSWrc"
    youtube.visit_youtube_node_html(translator, youtube.youtube(id=url, aspect=None, width=width, height=None))
    frame = next(part for part in body if part.startswith("<iframe"))
    assert 'referrerpolicy="strict-origin-when-cross-origin"' in frame
