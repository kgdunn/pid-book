"""Make the data of the tool on the number of components: _static/js/interactive/components-data.js.

Twenty simulated data sets of 40 observations and 8 variables, with three true components, each at six
levels of noise. For 1 to 7 components: R2, Q2 from the element-wise k-fold scheme of process-improve, and
the Q2 of the row-wise procedure, in which a left-out value helps to predict itself. In percent.

Usage:  uv run --with 'process-improve[all]' tools/make_components_data.py
"""

import json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import pandas as pd

N, K, TRUE, MOST, GROUPS = 40, 8, 3, 7, 7
STRENGTH = np.array([1.6, 1.15, 0.8])  # standard deviations of the scores
NOISE = [0.1, 0.3, 0.5, 0.7, 0.9, 1.1]
OUT = Path(__file__).parents[1] / "_static" / "js" / "interactive" / "components-data.js"


def simulate(seed: int, noise: float) -> np.ndarray:
    """One data set: three components and noise. The same seed has the same components at every level of noise."""
    rng = np.random.default_rng(seed)
    scores = rng.standard_normal((N, TRUE)) * STRENGTH
    loadings = np.linalg.qr(rng.standard_normal((K, TRUE)))[0] * np.sqrt(K / TRUE)
    return scores @ loadings.T + noise * rng.standard_normal((N, K))


def row_wise(x: np.ndarray) -> list[float]:
    """Q2 if each left-out row is predicted from its own scores."""
    groups = np.arange(len(x)) % GROUPS
    press, total = np.zeros(MOST), 0.0
    for g in range(GROUPS):
        kept, left = x[groups != g], x[groups == g]
        mean, sd = kept.mean(axis=0), kept.std(axis=0, ddof=1)
        p = np.linalg.svd((kept - mean) / sd, full_matrices=False)[2].T
        row = (left - mean) / sd
        total += (row**2).sum()
        press += [((row - row @ p[:, :a] @ p[:, :a].T) ** 2).sum() for a in range(1, MOST + 1)]
    return list(1 - press / total)


def one(case: tuple[int, float]) -> list[list[int]]:
    """R2, Q2 and the row-wise Q2 of one data set, in percent."""
    from process_improve.multivariate import PCA

    x = simulate(*case)
    z = (x - x.mean(axis=0)) / x.std(axis=0, ddof=1)
    s2 = np.linalg.svd(z, compute_uv=False) ** 2
    q2 = PCA.select_n_components(
        pd.DataFrame(x),
        max_components=MOST,
        cv=GROUPS,
        cv_scheme="ekf",
        n_repeats=3,
        random_state=1,
    ).q2
    return [
        [round(100 * float(v)) for v in row]
        for row in (np.cumsum(s2)[:MOST] / s2.sum(), q2, row_wise(x))
    ]


if __name__ == "__main__":
    cases = [(seed, noise) for noise in NOISE for seed in range(20)]
    with ProcessPoolExecutor(3) as pool:
        made = list(pool.map(one, cases))
    levels = [made[20 * i : 20 * (i + 1)] for i in range(len(NOISE))]
    OUT.write_text(
        "// Made by tools/make_components_data.py: change it there. For each level of noise, 20 simulated data sets; for each of\n"
        "// them R2, Q2 and the row-wise Q2 in percent, with 1 to 7 components.\n"
        f"export const NOISE = {json.dumps(NOISE)};\nexport const SETS = [\n"
        + "".join(f"  {json.dumps(level, separators=(',', ':'))},\n" for level in levels)
        + "];\n"
    )
    for noise, level in zip(NOISE, levels, strict=True):
        best = [int(np.argmax(q2)) + 1 for _, q2, _ in level]
        print(noise, {a: best.count(a) for a in sorted(set(best))}, level[0])
