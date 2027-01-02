"""Write the data of the interactive heat map, _static/js/interactive/distillation.js.

The 27 variables of the distillation column, recorded on 253 days. A reader's browser needs two
things: every correlation exactly, and the points of a pair well enough to draw them. So the
correlations are stored with six decimals, and each value as one of 256 steps between the smallest
and the largest of its variable, which keeps the file below 10 kB compressed. The two orders by
clustering are those of ``cluster_order`` in the chapter.

Usage::

    uv run --with pandas --with scipy python tools/heatmap_data.py
"""

import base64
import json
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.cluster.hierarchy import leaves_list, linkage
from scipy.spatial.distance import squareform

OUT = Path(__file__).resolve().parents[1] / "_static" / "js" / "interactive" / "distillation.js"
URL = "https://openmv.net/file/distillation-tower.csv"


def cluster_order(distance: np.ndarray) -> list[int]:
    """The places of the variables, so that those a small distance apart sit together."""
    distance = distance.copy()
    np.fill_diagonal(distance, 0.0)
    tree = linkage(squareform(distance, checks=False), method="average", optimal_ordering=True)
    return leaves_list(tree).tolist()


def module(data: pd.DataFrame) -> str:
    """The text of the JavaScript file."""
    r = data.corr().to_numpy()
    low, high = data.min().to_numpy(), data.max().to_numpy()
    steps = np.round((data.to_numpy() - low) / (high - low) * 255).astype(np.uint8)
    pairs = np.round(r[np.triu_indices(len(r), 1)] * 1e6).astype(int).tolist()
    ends = [[float(f"{a:.3g}"), float(f"{b:.3g}")] for a, b in zip(low, high, strict=True)]
    parts = {
        "NAMES": list(data.columns),
        "ENDS": ends,
        "CLUSTERS": {"signed": cluster_order(1 - r), "absolute": cluster_order(1 - np.abs(r))},
        "PAIRS": pairs,
    }
    lines = [
        "// Made by tools/heatmap_data.py from openmv.net/info/distillation-tower: change that file, not this one.",
        "// NAMES and the smallest and largest value (ENDS) of each variable, two orders by clustering, the correlation of",
        "// each pair times a million (PAIRS, row by row above the diagonal), and the values of each variable in 256 steps.",
        *(
            f"export const {name} = {json.dumps(value, separators=(',', ':'))};"
            for name, value in parts.items()
        ),
        f'export const STEPS = "{base64.b64encode(steps.T.tobytes()).decode()}";',
    ]
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    OUT.write_text(module(pd.read_csv(URL, index_col=0)))
    print(f"wrote {OUT}: {OUT.stat().st_size / 1000:.0f} kB")
