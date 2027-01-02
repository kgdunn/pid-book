.. _APPS_mixed_level_profile_case_study:

A mixed-level split-plot design with a profile response
=======================================================

This case study draws the :ref:`design-and-analysis-of-experiments
<SECTION-design-analysis-experiments>` and :ref:`latent-variable-modelling
<SECTION_latent_variable_modelling>` chapters together on one problem and carries it from the first
design decision to the final answer. A laboratory has a working colour reagent, under review on cost
and stability, and five candidate replacements. **The question is which candidate develops colour the
same way as the incumbent, and at what process settings.** Answering it needs both a design that can
support the model, and a model that fits a curve rather than a single number.

The design is a sixty-run split-plot over a six-level categorical factor, the compound, and four
continuous process factors, built with the :ref:`information matrix <DOE-optimal-designs>`, the
:ref:`coordinate-exchange search <DOE-exchange-algorithms>`, a :ref:`categorical factor with several
levels <DOE-categorical-factors>`, and hard-to-change factors that force the run order. The response
is a ten-point colour-development curve, modelled with projection to latent structures so the
correlated time points are fitted jointly. From there the study checks if each continuous factor
interacts with the chemical compound, describes the curves by the few shapes they differ in, inverts
the model to read which candidate reaches the incumbent's curve and at what settings, and closes on
what it would take to bring a seventh compound into the same model.

The worked example runs end to end with the ``process_improve`` library.

The problem
-----------

An analytical laboratory develops a coloured metal-chelate complex using an arylazo *chromogen*, and
reads the depth of colour as absorbance at the complex's maximum-absorbance wavelength. The colour
is not read once: it is followed as it develops, logging absorbance at ten equally spaced time
points from mixing to plateau, so each run yields a ten-point **colour-development curve**. Two
reagents can reach the same absorbance at the plateau yet differ in whether the colour keeps
drifting at long times, so the whole curve, not its endpoint, is the response.

The incumbent chromogen works but is under review on cost and shelf-stability grounds. Five cheaper
candidate analogs are screened against it. The categorical factor is therefore the compound
identity, at six levels, a reference plus five analogs of one scaffold: three carry a single
substituent (B, D and E), and two replace the pyridine ring with another heteroaryl ring (C and F):

.. list-table:: The six chromogens (categorical factor ``compound``)
    :widths: 12 60
    :header-rows: 1

    *   - Level
        - Chromogen
    *   - A
        - 4-(2-pyridylazo)benzene-1,3-diol (reference / incumbent)
    *   - B
        - 4-(2-pyridylazo)-6-methylbenzene-1,3-diol
    *   - C
        - 4-(2-thiazolylazo)benzene-1,3-diol
    *   - D
        - 4-(2-pyridylazo)-6-chlorobenzene-1,3-diol
    *   - E
        - 4-(5-methyl-2-pyridylazo)benzene-1,3-diol
    *   - F
        - 4-(2-quinolylazo)benzene-1,3-diol

.. _kg-split-plot-design:

Four continuous process factors act alongside the compound. Two of them, the co-solvent fraction
and the temperature, are slow to reset between runs (the co-solvent needs re-equilibration, the
bath needs to settle), so a fully randomized order is impractical and the design is run as a
split-plot: the two hard-to-change factors are held over a block of runs (a whole plot) while the
easy-to-change factors are reset within it. Switching between compounds is quick, just a different
reagent, so the compound is an easy-to-change factor and is reset freely within each whole plot
rather than held across it.

.. list-table:: The four continuous factors
    :widths: 22 20 22 20
    :header-rows: 1

    *   - Factor
        - Low
        - High
        - Change cost
    *   - Concentration
        - 2 µmol/L
        - 8 µmol/L
        - easy
    *   - Co-solvent fraction
        - 5% v/v
        - 25% v/v
        - hard
    *   - pH
        - 4.0
        - 7.0
        - easy
    *   - Temperature
        - 15 °C
        - 35 °C
        - hard

The study has five questions. The first three ask whether a process factor acts *differently*
depending on which compound is used, that is, whether there is a compound-by-factor interaction on
colour intensity, for the co-solvent, the pH, and the temperature in turn. The fourth asks which
chemical compound's colour-development *shape* stays closest to the reference. The fifth asks which
changes to the process settings bring each compound's curve closest to the reference curve.

Building the design
-------------------

A categorical factor enters the model through indicator columns, as set out in the
:ref:`categorical-factor section <DOE-categorical-factors>`, and a squared term on such a factor is
meaningless (an indicator equals its own square). The library builds the right model automatically
when the factor is declared categorical: the continuous factors get their quadratic terms, the
compound enters as a main effect plus its interactions, and no square is attempted on the compound.
The whole design is one call to ``generate_design`` with ``design_type="i_optimal"``, a run
``budget``, the ``hard_to_change`` factors and ``model_type="quadratic"``.

The worked example uses ``process_improve`` (``pip install process-improve``). Its coordinate
exchange builds the split-plot design directly: it sets the hard-to-change factors once per whole
plot, and chooses the runs for a model in which the runs of one whole plot share an error, with half
the variance of the run-to-run error.

.. code-block:: python

    import numpy as np
    import pandas as pd
    import plotly.graph_objects as go
    from process_improve.experiments import Factor, generate_design

    compounds = list("ABCDEF")
    cont = {
        "concentration": (2.0, 8.0),
        "co_solvent": (5.0, 25.0),
        "pH": (4.0, 7.0),
        "temperature": (15.0, 35.0),
    }
    factors = [Factor(name="compound", type="categorical", levels=compounds)] + [
        Factor(name=n, type="continuous", low=lo, high=hi)
        for n, (lo, hi) in cont.items()
    ]

    # random_state seeds the coordinate exchange's random restarts
    design = generate_design(factors, design_type="i_optimal", budget=60,
                             hard_to_change=["co_solvent", "temperature"],
                             model_type="quadratic", random_state=42)

    print(design.n_runs)  # 60
    print(design.design["compound"].value_counts().sort_index().to_dict())
    # {'A': 10, 'B': 10, 'C': 10, 'D': 10, 'E': 10, 'F': 10}

    order = design.design.sort_values("RunOrder").reset_index(drop=True)
    changes = {n: int((order[n].diff().iloc[1:] != 0).sum()) for n in cont}
    print(changes)  # level changes across the sixty runs
    # {'concentration': 44, 'co_solvent': 16, 'pH': 42, 'temperature': 14}
    runs_per_plot = design.design.groupby("WholePlot").size()
    print(len(runs_per_plot), sorted(set(runs_per_plot)))  # whole plots, runs in each
    # 20 [3]
    x = np.arange(len(order))
    fig = go.Figure()
    for name in ["co_solvent", "temperature", "concentration", "pH"]:
        fig.add_scatter(x=x, y=order[name], mode="lines", line_shape="hv", name=name)
    fig.update_layout(xaxis_title="run order", yaxis_title="coded level")
    fig.show()

The sixty runs spread evenly across the six compounds, ten per compound, and the continuous factors
fill the coded range. The design has 20 whole plots of three consecutive runs each (its
``WholePlot`` column), and the hard-to-change factors hold their level within a whole plot, the
grouping a split-plot is meant to produce. Two consecutive whole plots can share the level of a
hard-to-change factor, which is why these factors change 16 and 14 times and not 19 times; the
factor is still reset between such whole plots, so that each whole plot has its own whole-plot
error.

.. figure:: ../figures/doe/colour-split-plot-run-order.png
    :align: center
    :width: 750px
    :alt: Two step plots of coded level against run order for the sixty runs. Top: the co-solvent and the temperature each hold a level for several runs at a time. Bottom: the concentration and the pH change at most runs.

    The split-plot run order. The two hard-to-change factors (top) hold their level over blocks of
    runs, changing 16 and 14 times across the sixty runs; the two easy-to-change factors (bottom)
    are reset at most runs, changing 44 and 42 times. The thin vertical lines separate the 20 whole
    plots.

Judging the design before running it
-------------------------------------

Before a single experiment is even run, the design can be scored on how well it will support the
model, using ``evaluate_design`` on the same quadratic model. The prediction variance at a point in
the factor region is the variance of the model's predicted response there, in units of the error
variance :math:`\sigma^2`. The scores below treat the sixty runs as independent: ``evaluate_design``
is called without the whole-plot error that the construction of the design assumed.

* The **average prediction variance** averages it over the whole factor region; lower is better. The
  I-optimal criterion minimizes this average, here in the version that includes the whole-plot
  error.
* The :ref:`fraction-of-design-space (FDS) curve <DOE-fds-plot>` shows how the prediction variance is
  distributed, from the best-predicted point to the worst, on the same scale.
* The :ref:`D-efficiency <DOE-judging-and-comparing-designs>` summarises the information determinant
  :math:`|\mathbf{X}^T\mathbf{X}|`, and the G-efficiency the single worst-predicted point; higher is
  better for both.

The two efficiencies are normalized per run and differently from each other, so they are read down a
column rather than across the row: D-efficiency scales as
:math:`100\,|\mathbf{X}^T\mathbf{X}|^{1/p}/N`, and G-efficiency as :math:`100\,p/(N v_\text{max})`,
with :math:`p` model terms, :math:`N` runs and :math:`v_\text{max}` the largest prediction variance.
The six-level compound is in :ref:`orthogonal coding <DOE-orthogonal-coding>`, so that a design
running every compound equally often would score 100; the code says so with
``categorical_coding="orthogonal"``, so the scores do not depend on the library's default.

.. code-block:: python

    from process_improve.experiments import evaluate_design

    def score(criterion, budget):
        d = generate_design(factors, design_type=criterion, budget=budget,
                            hard_to_change=["co_solvent", "temperature"],
                            model_type="quadratic", random_state=42)
        m = evaluate_design(d, model="quadratic",
                            metric=["d_efficiency", "average_prediction_variance",
                                    "g_efficiency", "fds"],
                            categorical_coding="orthogonal")
        return d, m

    print("design, n, D-eff, average prediction variance, G-eff, FDS median, FDS max")
    fig = go.Figure()
    for criterion, colour in [("i_optimal", "#1f5fa8"), ("d_optimal", "#c0392b")]:
        for budget, dash, width in [(60, "solid", 4), (48, "dash", 2)]:
            _, m = score(criterion, budget)
            q = m["fds"]["quantiles"]
            print(f"{criterion}, {budget}, {m['d_efficiency']:.1f}, "
                  f"{m['average_prediction_variance']:.3g}, {m['g_efficiency']:.1f}, "
                  f"{q['0.5']:.2f}, {q['1']:.2f}")
            # i_optimal, 60, 58.9, 0.41, 40.5, 0.39, 1.65
            # i_optimal, 48, 54.5, 0.6, 26.9, 0.55, 3.10
            # d_optimal, 60, 68.3, 0.625, 62.2, 0.62, 1.07
            # d_optimal, 48, 63.9, 1.49, 30.5, 1.47, 2.74
            fig.add_scatter(x=[float(k) for k in q], y=list(q.values()),
                            mode="lines+markers",
                            line=dict(color=colour, dash=dash, width=width),
                            name=f"{criterion}, n={budget}")
    fig.update_layout(xaxis_title="Fraction of design space",
                      yaxis_title="Prediction variance")
    fig.show()

Scoring the :ref:`I-optimal and D-optimal designs <DOE-optimal-designs>` at 48 and 60 runs lays out
the trade-off. The I-optimal criterion minimizes the average prediction variance, and the D-optimal
criterion maximizes the joint precision of all coefficients in the model, so each design leads on its
own criterion: at both run counts the D-optimal design has the higher D-efficiency, and the I-optimal
design has the lower average prediction variance.

.. list-table:: Design quality by criterion and run count (quadratic model)
    :widths: 26 14 14 14 16 16
    :header-rows: 1

    *   - Design
        - :math:`\uparrow` D-eff
        - :math:`\downarrow` Average prediction variance
        - :math:`\uparrow` G-eff
        - :math:`\downarrow` FDS median
        - :math:`\downarrow` FDS max
    *   - I-optimal, n = 60
        - 58.9
        - 0.410
        - 40.5
        - 0.39
        - 1.65
    *   - I-optimal, n = 48
        - 54.5
        - 0.600
        - 26.9
        - 0.55
        - 3.10
    *   - D-optimal, n = 60
        - 68.3
        - 0.625
        - 62.2
        - 0.62
        - 1.07
    *   - D-optimal, n = 48
        - 63.9
        - 1.49
        - 30.5
        - 1.47
        - 2.74

.. figure:: ../figures/doe/colour-fds-curves.png
    :align: center
    :width: 720px
    :alt: Four curves of the prediction variance against the fraction of the design space: an I-optimal and a D-optimal design, each with 60 and with 48 runs. Each curve rises slowly and then steeply near a fraction of 1.0. Over most of the range the I-optimal design with 60 runs is the lowest and the D-optimal design with 48 runs the highest.

    Fraction-of-design-space curves. Each curve reads as the fraction of the region (horizontal)
    whose prediction variance, in units of :math:`\sigma^2`, is at or below a given level
    (vertical). The I-optimal design at 60 runs is lowest over most of the region; near the
    worst-case (right) end the D-optimal design at 60 runs edges below it, matching its higher
    G-efficiency. The D-optimal design at 48 runs is highest over almost all of the region. Only at
    the worst-predicted points near the region's edge does the I-optimal design at 48 runs rise
    steeply past it.

The purpose here is to predict and compare colour across the whole factor region, not to estimate
a single coefficient as precisely as possible, so the I-optimal criterion matches the goal, and the
sixty-run design is carried forward. The forty-eight-run designs cost twelve fewer runs, and have a
higher average and worst-case prediction variance under both criteria.

The two run counts also differ in the errors they can estimate. Under the quadratic model the
sixty-run design leaves 20 residual degrees of freedom: 14 between its 20 whole plots, and 6 within
them, which estimate the run-to-run error. The forty-eight-run designs leave 8, all between their 16
whole plots, so they give no estimate of the run-to-run error.

The colour-development response
-------------------------------

Each run produces a ten-point curve. For this worked example the curves are generated from a known
ground truth: the colour amplitude is a compound-specific linear function of the coded factors, and
the curve shape is a common rise-to-plateau plus a compound-specific late drift. Compound A, the
reference, has no late drift; the analogs drift by varying amounts.

.. code-block:: python

    time_points = np.arange(10)
    noise_sd = 0.03  # measurement-noise standard deviation
    ref = 1.0 - np.exp(-time_points / 2.0); ref = ref / ref.max()
    tail = np.clip((time_points - 4) / 5.0, 0, None); tail = tail / tail.max()

    # ground truth: late-time drift, and amplitude slopes for co-solvent, pH, temperature
    truth = {
        "A": (0.00, -0.05, -0.06, +0.02),
        "B": (0.05, -0.08, -0.10, +0.03),
        "C": (0.20, -0.20, -0.28, +0.12),
        "D": (0.30, -0.25, -0.30, +0.14),
        "E": (0.35, -0.10, -0.08, +0.05),
        "F": (-0.10, -0.15, -0.22, -0.10)}

    rng = np.random.default_rng(20260710)
    rows = []
    for _, r in design.design.iterrows():
        drift, s_co, s_ph, s_tp = truth[r["compound"]]
        amp = max(1.0 + 0.35 * r["concentration"] + s_co * r["co_solvent"]
                  + s_ph * r["pH"] + s_tp * r["temperature"], 0.05)
        rows.append(amp * np.clip(ref + drift * tail, 0, None)
                    + rng.normal(0, noise_sd, time_points.size))
    curves = pd.DataFrame(np.vstack(rows), columns=[f"t{t}" for t in time_points],
                          index=design.design.index)
    developed = curves.drop(columns="t0")  # the readings that the models use

    mean_curve = pd.concat([design.design["compound"], curves],
                           axis=1).groupby("compound").mean()
    fig = go.Figure()
    for c in compounds:
        fig.add_scatter(x=time_points, y=mean_curve.loc[c], mode="lines+markers", name=c)
    fig.update_layout(xaxis_title="time point", yaxis_title="mean absorbance")
    fig.show()

The reading at ``t0`` is taken at mixing, before any colour forms, so it holds only measurement noise.
The models below use the nine developed readings, ``t1`` to ``t9``.

The mean curves share the early rise and separate at long times. Compounds A and B plateau together
and stay flat, while C, D and E keep climbing and F settles slightly lower. That late-time spread is
the shape difference the fourth question is about, and it is invisible in the endpoint alone.

.. figure:: ../figures/doe/colour-development-curves.png
    :align: center
    :width: 720px
    :alt: Six curves of mean absorbance against time point, from 0 to 9, one curve per chromogen, A to F. The curves rise together to about 0.9 at time point 4 and then separate: at time point 9 they lie between about 0.9, for F, and about 1.3, for E.

    Mean colour-development curve for each chromogen (A to C solid, D to F dashed). The curves rise
    together to about the fourth time point, then diverge: the reference A and the analog B level off
    close together, while C, D and E keep developing colour and F drifts down.

Modelling the profile with PLS
------------------------------

A ten-point curve has ten correlated responses, so a separate regression per time point would
ignore that the points move together. A projection-to-latent-structures (PLS) model regresses all
ten at once against the factors, using a few latent components that capture the shared movement.

The factor block ``X`` has to be fully numeric, so the six-level compound is expanded into indicator
columns, one per level: each run takes a single 1 in the column for its compound and 0 in the others.

.. code-block:: python

    pd.get_dummies(pd.Series(compounds, name="compound")).astype(int)

.. _kg-coding-schemes-for-a-categorical-factor:

.. list-table:: Indicator coding of the six compound levels
    :widths: 20 10 10 10 10 10 10
    :header-rows: 1
    :stub-columns: 1

    *   - Compound
        - A
        - B
        - C
        - D
        - E
        - F
    *   - A
        - 1
        - 0
        - 0
        - 0
        - 0
        - 0
    *   - B
        - 0
        - 1
        - 0
        - 0
        - 0
        - 0
    *   - C
        - 0
        - 0
        - 1
        - 0
        - 0
        - 0
    *   - D
        - 0
        - 0
        - 0
        - 1
        - 0
        - 0
    *   - E
        - 0
        - 0
        - 0
        - 0
        - 1
        - 0
    *   - F
        - 0
        - 0
        - 0
        - 0
        - 0
        - 1

.. _profile-coding-intro:

All six indicators cannot enter the model alongside the intercept: they sum to one in every row, so
one is redundant and :math:`\mathbf{X}^T\mathbf{X}` is singular (the :ref:`categorical-factor section
<DOE-categorical-factors>` sets this out). The redundancy is removed in one of two common ways, and
the choice fixes what each compound coefficient means:

- *Reference (treatment) coding* drops one level. Taking A as the reference leaves the five columns
  B to F; a run of compound A is all zeros (that is, carried by the intercept) across all columns for
  B, C, D, E and F. Each coefficient is then that compound's **difference from A**: the change in
  colour from switching the chemical to that compound while every continuous factor, the concentration
  included, is held at the same value.
- *Sum (effects) coding* keeps a contrast for all levels except one (so five of the six compounds
  here), with the compound effects constrained to sum to zero across the six levels, so the omitted
  compound is the negative sum of the other five. Each compound's coefficient is then its effect
  expressed as a difference from a hypothetical average compound (the mean of all six), and a
  continuous factor's main effect is its average slope across the six compounds.

Either way five numbers describe the compound. In a full-rank least-squares fit the two codings give
the same predictions, the same :math:`R^2`, and the same interaction tests; only the coefficients,
and their standard errors, change with the choice. A PLS model with fewer components than columns
does depend on the coding, as a :ref:`later section <profile-categorical-coding>` shows. The
main-effects PLS just below uses reference coding (where we drop A); in the interaction analysis
later we will use and show the sum coding.

.. code-block:: python

    dummies = pd.get_dummies(design.design["compound"], prefix="cmp").astype(float)
    X = pd.concat([design.design[list(cont)].astype(float),
                   dummies.drop(columns=["cmp_A"])], axis=1)

The four continuous factors keep their coded :math:`-1` to :math:`+1` values, and the compound
contributes via the five indicators B to F. This is called a main-effects model: each compound
shifts the colour by a fixed amount through its indicator, and the continuous factors act the same
way for every compound. ``PLS(scale=True)`` centres and scales both blocks to unit variance, so that
each reading has the same weight, and returns its predictions on the original absorbance scale. Two
components are enough for a first look at the scores and the :math:`\mathbf{W}^*`/:math:`\mathbf{C}`
loadings:

.. code-block:: python

    from plotly.subplots import make_subplots
    from process_improve.multivariate.methods import PLS

    pls = PLS(n_components=2, scale=True).fit(X, developed)
    # Cumulative R2Y by component
    print(", ".join(f"{v:.2f}" for v in pls.r2_cumulative_))
    # 0.86, 0.88

    scores = np.asarray(pls.scores_)  # X scores, one row per run
    wstar = pls.direct_weights_  # W*: X-space weights, indexed by factor
    cw = pls.y_weights_  # C: Y-space weights, indexed by time point

    fig = make_subplots(rows=1, cols=2, subplot_titles=("scores", "W* and C loadings"))
    for c in compounds:
        m = (design.design["compound"] == c).to_numpy()
        fig.add_scatter(x=scores[m, 0], y=scores[m, 1], mode="markers", name=c,
                        row=1, col=1)
    fig.add_scatter(x=wstar.iloc[:, 0], y=wstar.iloc[:, 1], mode="markers+text",
                    text=list(wstar.index), name="factor (W*)", row=1, col=2)
    fig.add_scatter(x=cw.iloc[:, 0], y=cw.iloc[:, 1], mode="lines+markers+text",
                    text=list(cw.index), name="time point (C)", row=1, col=2)
    fig.show()

The model reports its own goodness of fit through ``pls.r2_cumulative_``, the cumulative
:math:`R^2_Y` as each component is added: 0.86 after the first component and 0.88 after the second,
so one component already captures most of the response variation: the nine readings move together
along a single main direction.

The score plot places each run in the latent space. The runs spread along the first component,
because the optimal design was chosen to fill the factor region, and the compounds separate along the
second, which the loadings explain. The relationship
between the factors and the response is read instead from the loadings plot, which places the factor
weights :math:`\mathbf{W}^*` and the response-point weights :math:`\mathbf{C}` on the same axes. The
first component is an amplitude direction: the concentration sits with the time points from ``t1``
onward at high values in the first component, because raising the concentration lifts the whole
curve. The second component is a late-development direction: the compound indicators spread along
it, with C, D and E (which keep developing colour) opposite F and B, and the late time point ``t9``
falls on the same side as the compounds that drift upward. A factor and a response point lying in the
same direction means that factor raises the colour at those times.

Since reference (treatment) coding is used here, compound A is the baseline: a run of A is all zeros
across the columns for B to F, absorbed into the intercept, so A has no indicator column and no
marker in the loadings plot. Because the model mean-centres each indicator column, a plotted
compound weight, B to F, reflects how that compound's runs differ from the average of all sixty runs
along the component, not its difference from A; only the regression coefficients are differences
from A. Compound A still appears in the score plot, since every run has a score; only its compound
*weight* is absent.

.. figure:: ../figures/doe/colour-pls-scores-loadings.png
    :align: center
    :width: 760px
    :alt: Two panels. Left: the PLS scores t2 against t1, one point per run, coloured by chromogen; the runs of chromogen F lie apart at the top, with t2 near 2, and the runs of D and E lie at the bottom. Right: the weights on component 2 against component 1; the concentration and the time points t1 to t9 lie near 0.9 on component 1, chromogen F has the largest weight on component 2, and D and E the most negative.

    Left: the first two PLS scores, one point per run, coloured by chromogen, with the percent of the
    response variance each component explains on its axis. Right: the factor weights
    :math:`\mathbf{W}^*` and the response-point weights :math:`\mathbf{C}` on the same axes.
    Component 1 is an amplitude direction (concentration with the time points from ``t1`` onward);
    component 2 separates the compounds by late-time development, with ``t9`` on the side of C, D and
    E, the compounds that keep developing colour. Compound A, the reference level, has no indicator
    column and so no point in the loadings panel.

Testing the compound-by-factor interactions for colour peak, using two models
-----------------------------------------------------------------------------

Now we can ask whether a process factor moves the colour differently for different compounds.
Reducing each curve to its peak absorbance, the largest of its ten readings, gives a single
response. For a compound that drifts upward the peak is most often the last reading, so it carries
the late drift as well as the colour intensity. Two models are fitted to the peak: an analysis of
variance and a PLS regression, both with explicit compound-by-factor interaction terms. The compound
is written with sum-to-zero (effects) coding through ``C(compound, Sum)``, so each compound effect
is a departure from a hypothetical average compound; the formula validator accepts the patsy
contrast helper directly. F-tests on the interaction terms answer the first three questions, and the
two fits are then set side by side on the peak to show they agree.

The analysis treats the sixty runs as independent. That is valid here: the simulation adds no error for
the whole plots, and a split-plot analysis of the same data estimates the variance between them as
zero (the last lines of the code). In a laboratory the runs of a whole plot share the error of one
reset of the co-solvent and the temperature, and the tests of those two factors need that whole-plot
error. Use ``analysis_type=["split_plot"]`` for the tests in that case.

.. _kg-joint-f-test-of-a-categorical-interaction:

.. code-block:: python

    from patsy import dmatrix
    from process_improve.experiments import analyze_experiment

    adf = design.design[["compound"] + list(cont)].copy()
    adf["compound"] = adf["compound"].astype(str)
    adf["peak"] = curves.max(axis=1).to_numpy()

    rhs = "C(compound, Sum)*(concentration + co_solvent + pH + temperature)"
    res = analyze_experiment(adf, response_column="peak", model="peak ~ " + rhs,
                             analysis_type=["anova"], coding="coded")
    print(f'{res["model_summary"]["r_squared"]:.3f}')
    # 0.999
    anova = pd.DataFrame(res["anova_table"])
    print(anova)
    for _, row in anova[anova["source"].str.contains(":")].iterrows():
        print(f"{row['source']}: F = {row['F']:.0f}, p = {row['p_value']:.0e}")
    # C(compound, Sum):concentration: F = 67, p = 2e-15
    # C(compound, Sum):co_solvent: F = 154, p = 2e-20
    # C(compound, Sum):pH: F = 292, p = 2e-24
    # C(compound, Sum):temperature: F = 154, p = 2e-20

    # The design also supports the ten second-order terms: do they add anything?
    squares = " + ".join(f"I({n}**2)" for n in cont)
    second = f"{rhs} + {squares} + ({' + '.join(cont)})**2"
    sse, df = {}, {}
    for name, formula in [("interactions", rhs), ("quadratic", second)]:
        M = dmatrix(formula, adf, return_type="dataframe").to_numpy()
        residual = adf["peak"] - M @ np.linalg.lstsq(M, adf["peak"], rcond=None)[0]
        sse[name], df[name] = float(residual @ residual), len(M) - np.linalg.matrix_rank(M)
    extra = df["interactions"] - df["quadratic"]
    f_ratio = ((sse["interactions"] - sse["quadratic"]) / extra) / (sse["quadratic"] / df["quadratic"])
    print(f"{extra} second-order terms: F = {f_ratio:.1f}")
    # 10 second-order terms: F = 1.0

    # Do the runs of a whole plot share an error? The estimated variance between the whole plots:
    whole = analyze_experiment(adf.assign(WholePlot=design.design["WholePlot"]),
                               response_column="peak", model="peak ~ " + rhs,
                               analysis_type=["split_plot"])["split_plot"]
    print(f"{whole['variance_components']['whole_plot']:.4f}")
    # 0.0000

The model explains 99.9% of the variation in peak colour, and all four interaction terms are
significant: the compound-by-pH term is the strongest (:math:`F = 292`), then compound-by-co-solvent
and compound-by-temperature (both :math:`F = 154`), and compound-by-concentration (:math:`F = 67`).
The design was built for a quadratic model, and could have shown curvature. It shows none: the ten
second-order terms of the process factors add nothing (:math:`F = 1.0`), so they are left out.

.. admonition:: An interaction term is a joint test of five coefficients

    Each of those interaction terms is not a single coefficient but five. Sum-to-zero coding gives
    each of the six compounds a departure from the average, and the sixth is fixed by the other five,
    so a compound-by-factor interaction carries five free coefficients, one short of the six
    compounds. The F-test is a single joint test of all five at once: it weighs the drop in the
    residual sum of squares when the five interaction coefficients are added against the residual that
    remains, so a significant F says the compounds' slopes on that factor are not all equal, without
    pointing to which compound differs. There is no universal F cutoff: the threshold depends on the
    numerator degrees of freedom (five here), the residual degrees of freedom, and the significance
    level. All four joint tests clear it well.

The first three questions are answered: the co-solvent, the pH and the temperature act differently
across the compounds, which is how the response was constructed. The fourth interaction was not asked
about, and matters as much for what follows: a model with one concentration slope for all compounds
would predict the late readings wrongly. As the
:ref:`categorical-factor section
<DOE-categorical-factors>` noted, these interaction terms are also what make a robust operating point
reachable, a setting where the compounds give nearly the same colour.

The same interaction terms can be modelled with a PLS model, using the peak as its single response.
Building the model matrix from the formula right-hand side (dropping the intercept, since ``PLS``
centres the columns) and fitting five components, its ``beta_coefficients_`` line up against the
least-squares coefficients term by term:

.. code-block:: python

    X_int = dmatrix(rhs, adf, return_type="dataframe").drop(columns=["Intercept"])
    # 60 runs by 29 model terms
    print(X_int.shape)  # (60, 29)

    ols = analyze_experiment(adf, response_column="peak", model="peak ~ " + rhs,
                             analysis_type=["coefficients"])["coefficients"]
    se = {c["term"]: c["std_error"] for c in ols}
    ols = {c["term"]: c["coefficient"] for c in ols}

    pls_peak = PLS(n_components=5, scale=True).fit(X_int, adf[["peak"]])
    beta = pls_peak.beta_coefficients_.iloc[:, 0]

    coef = pd.DataFrame({"OLS": [ols[t] for t in X_int.columns], "PLS": beta.to_numpy(),
                         "SE": [se[t] for t in X_int.columns]},
                        index=X_int.columns).sort_values("OLS")
    gap = (coef["PLS"] - coef["OLS"]).abs()
    print(f"largest gap {gap.max():.3f}, within one SE: {int((gap <= coef['SE']).sum())} of "
          f"{len(gap)}, largest {(gap / coef['SE']).max():.1f} SE")
    # largest gap 0.007, within one SE: 29 of 29, largest 1.0 SE
    fig = go.Figure()
    fig.add_scatter(x=coef["OLS"], y=coef.index, mode="markers", name="least squares")
    fig.add_scatter(x=coef["PLS"], y=coef.index, mode="markers", name="PLS")
    fig.show()

The expanded model matrix ``X_int`` has 29 terms: the five compound contrasts, the four process
factors and their twenty interaction columns. Five components are far fewer than that, and yet every
PLS coefficient is within one standard error of its least-squares estimate. The concentration
coefficient (0.39, it raises the peak for every compound) and the pH main effect (:math:`-0.20`, the
average pH slope) are the same in both.

The five largest and five smallest least-squares coefficients, with the five-component PLS estimate
beside each and the least-squares standard error, t-statistic, and p-value (the nineteen middle terms
are omitted):

.. list-table:: PLS and least-squares coefficients for the peak colour intensity (largest and smallest)
    :widths: 26 12 16 14 10 14
    :header-rows: 1

    *   - Term
        - PLS
        - Least squares
        - Std. error
        - t
        - p-value
    *   - ``concentration``
        - +0.393
        - +0.393
        - 0.003
        - +120.1
        - <0.001
    *   - ``cmpE``
        - +0.201
        - +0.207
        - 0.006
        - +33.5
        - <0.001
    *   - ``cmpD``
        - +0.153
        - +0.154
        - 0.006
        - +25.2
        - <0.001
    *   - ``cmpA:pH``
        - +0.132
        - +0.135
        - 0.007
        - +18.3
        - <0.001
    *   - ``cmpD:temperature``
        - +0.129
        - +0.128
        - 0.007
        - +18.3
        - <0.001
    *   - (19 terms omitted)
        -
        -
        -
        -
        -
    *   - ``cmpC:pH``
        - -0.142
        - -0.143
        - 0.008
        - -19.1
        - <0.001
    *   - ``cmpD:co_solvent``
        - -0.159
        - -0.154
        - 0.007
        - -22.2
        - <0.001
    *   - ``co_solvent``
        - -0.157
        - -0.156
        - 0.003
        - -47.3
        - <0.001
    *   - ``cmpD:pH``
        - -0.181
        - -0.178
        - 0.007
        - -25.7
        - <0.001
    *   - ``pH``
        - -0.201
        - -0.202
        - 0.003
        - -60.8
        - <0.001

.. figure:: ../figures/doe/colour-coefficient-comparison.png
    :align: center
    :width: 620px
    :alt: A dot plot of the 29 model coefficients for the peak colour intensity, sorted from the largest at the top to the most negative at the bottom. Each row shows the least-squares estimate as a dot with a band of one standard error, and the PLS estimate as a cross. The coefficient of the concentration is the largest, near 0.4, and that of the pH the most negative, near -0.2.

    Coefficients for the peak colour intensity from ordinary least squares and from PLS with five
    components, fitted to the same interaction model under sum coding. The bands are :math:`\pm` one
    standard error on the least-squares estimate, and every PLS point falls inside its band. Terms are
    sorted by the least-squares coefficient; the ``cmp`` prefix marks a compound's departure from the
    average under sum coding.

The interaction model on the full curve
---------------------------------------

When multiple correlated responses are worth modelling, fitting a separate model to each is laborious,
and it throws away the fact that the responses move together. PLS builds one model with the entire
colour profile as the response. The interaction terms just fitted to the peak are handed to PLS again,
now against the nine developed readings at once, so the model returns a predicted development curve
rather than a single number.

The number of components to keep is guided by the in-sample :math:`R^2_Y` and the cross-validated
:math:`Q^2_Y`, the fraction of the response variation that the model predicts for runs it did not see:
leave out each run in turn, refit, and predict the held-out curve. ``cross_validate`` returns one
:math:`Q^2_Y` per reading; the code averages them:

.. code-block:: python

    rows = []
    for a in range(1, 9):
        fitted = PLS(n_components=a, scale=True).fit(X_int, developed)
        cv = fitted.cross_validate(X_int, developed, cv="loo", show_progress=False)
        rows.append({"R2Y": fitted.r2_cumulative_.iloc[-1], "Q2Y": cv["q_squared"].mean()})
    print(pd.DataFrame(rows, index=range(1, 9)).round(3).T.to_string())
    #          1      2      3      4      5      6      7      8
    # R2Y  0.864  0.953  0.971  0.979  0.986  0.991  0.992  0.993
    # Q2Y  0.458  0.773  0.868  0.924  0.939  0.959  0.963  0.971

:math:`R^2_Y` rises with every component, as it must. :math:`Q^2_Y` rises too, and each component after
the sixth adds less than 0.01, so six are kept. Leaving out a run of a designed experiment removes a
location that the remaining runs do not surround, which makes the prediction close to an
extrapolation; :math:`Q^2_Y` is nevertheless 0.96.

Scores and loadings of the interaction model
--------------------------------------------

The score and loading plots shown so far were for the main-effects model. The interaction model, with
its six components, has its own:

.. code-block:: python

    pls_full = PLS(n_components=6, scale=True).fit(X_int, developed)
    print(", ".join(f"{v:.2f}" for v in pls_full.r2_cumulative_))
    # 0.86, 0.95, 0.97, 0.98, 0.99, 0.99

    tscore = np.asarray(pls_full.scores_)  # X scores, one row per run
    # Correlation of concentration with the first score
    print(f"{np.corrcoef(adf['concentration'], tscore[:, 0])[0, 1]:.2f}")
    # 0.72
    wstar = pls_full.direct_weights_  # W*: the 29 model terms
    cw = pls_full.y_weights_  # C: the nine readings

    palette = ["#1f5fa8", "#c0392b", "#2e8b57", "#8e44ad", "#d68910", "#17a2b8"]
    colour_of = dict(zip(compounds, palette))

    # Score plot: four encodings on one point. Colour is the compound (as before);
    # marker shape is the pH (down triangle below the centre, circle at or above it);
    # marker size grows with the concentration; and the co-solvent is an open,
    # outline-only marker below the centre and a filled marker at or above it (the
    # "-open" symbol suffix draws the outline only).
    base = np.where(adf["pH"] < 0, "triangle-down", "circle")
    symbol = np.where(adf["co_solvent"] < 0, np.char.add(base, "-open"), base)
    size = 8 + 5 * (adf["concentration"] + 1)  # coded concentration in [-1, 1]

    fig = make_subplots(rows=1, cols=2, subplot_titles=("scores", "W* and C loadings"))
    for c in compounds:
        m = (adf["compound"] == c).to_numpy()
        fig.add_scatter(x=tscore[m, 0], y=tscore[m, 1], mode="markers", name=c,
                        row=1, col=1,
                        marker=dict(color=colour_of[c], symbol=symbol[m], size=size[m],
                                    line=dict(width=1, color=colour_of[c])))

    # Loadings: each compound term (main effect or interaction) takes its compound's
    # colour, the other factor terms are black, and the nine readings are red.
    def term_colour(name):
        for c in compounds:
            if f"[S.{c}]" in name:
                return colour_of[c]
        return "black"

    fig.add_scatter(x=wstar.iloc[:, 0], y=wstar.iloc[:, 1], mode="markers+text",
                    text=list(wstar.index), name="model term (W*)", row=1, col=2,
                    marker=dict(color=[term_colour(t) for t in wstar.index]))
    fig.add_scatter(x=cw.iloc[:, 0], y=cw.iloc[:, 1], mode="markers+text",
                    text=list(cw.index), name="time point (C)", row=1, col=2,
                    marker=dict(color="#c0392b"))
    fig.show()

A joint number can hide a reading that is fitted poorly, so check the fit reading by reading too:

.. code-block:: python

    r2y = pls_full.r2y_per_variable_.iloc[:, -1]  # cumulative R2Y of each reading
    q2y = pls_full.cross_validate(X_int, developed, cv="loo", show_progress=False)["q_squared"]
    print(f"R2Y from {r2y.min():.2f} to {r2y.max():.2f}, Q2Y from {q2y.min():.2f} to {q2y.max():.2f}")
    # R2Y from 0.98 to 1.00, Q2Y from 0.94 to 0.97

Colour still marks the compound, so the six compounds are told apart as before. The added encoding
puts three more factors on the same axes: the marker shape is the pH (a down triangle below the
centre of its range, a circle at or above the centre), the marker size is proportional to the
concentration (a larger marker is a higher concentration), and the marker fill marks the co-solvent
(an open, outline-only marker below the centre, a filled marker at or above it). A single run now
shows its compound together with its pH, concentration, and co-solvent at a glance, so the score
plot can be read against the factors directly rather than by cross-referencing a separate table of
run settings. In the loadings panel each compound term carries its compound's colour, so a compound
and its interaction terms are followed across the plot; the continuous-factor terms are black and
the response points red.

Component 1 is again the amplitude direction, and the encoding shows what drives it. The
concentration weight sits far out on component 1 with the time points from ``t1`` onward, so a run's
component-1 score tracks how high its whole curve rises. The large markers (high concentration) fall
to the right and the small markers to the left, and the concentration and the first score correlate
at 0.72. The down triangles (pH below the centre) also lie to the right of the circles on average,
because the simulated pH slopes are negative for every compound. Reading shape and size together,
the runs high on component 1 are the high-concentration, low-pH runs, which is where the deepest
colour is expected.

Component 2 carries 9% of the response variation. The loadings place the concentration, with the
readings, at its negative end, and the pH, the co-solvent and all five compound-by-temperature terms at
its positive end, so it carries the compound-specific slopes alongside a second part of the amplitude.

Five compound-F runs stand apart below the others, and four of them are at the high temperature, which
the encoding does not show. Under sum coding an F run carries :math:`-1` in every compound contrast, so
at the high temperature it takes :math:`-1` in all five compound-by-temperature columns and lands at
the negative end of component 2: a property of the coding that the :ref:`coding section
<profile-categorical-coding>` returns to.

.. figure:: ../figures/doe/colour-pls-interaction-scores-loadings.png
    :align: center
    :width: 780px
    :alt: Two panels. Left: the PLS scores t2 against t1, one marker per run; colour shows the chromogen, shape the pH, size the concentration and fill the co-solvent. Five runs of chromogen F lie below the other runs, with t2 between about -2 and -7. Right: the weights on component 2 against component 1 for the process factors, the compound terms and the time points; the concentration and the later time points lie at the far right, and the pH and the co-solvent at the left.

    Left: the first two PLS scores of the interaction model on the full curve, one point per run.
    Colour is the chromogen, marker shape is the pH (down triangle below the centre, circle at or
    above it), marker size is proportional to the concentration, and the marker fill marks the
    co-solvent (open, outline-only below the centre; filled at or above it), and each axis gives the
    percent of the response variance its component explains. High-concentration and low-pH runs sit
    to the right along component 1, the amplitude direction. Right: the W* weights for the 29 model
    terms and the C weights for the nine readings on the same axes. Each compound term and its
    label are coloured like its compound in the score plot, with the labels listed beside the
    cluster; the continuous-factor terms are black, and the time points are red. Concentration and
    the time points from ``t1`` onward sit together at high component 1; along component 2 the
    concentration sits opposite the pH, the co-solvent and the compound-by-temperature terms.

.. _profile-functional-route:

Modelling the curve one shape at a time
---------------------------------------

The curves can also be modelled in two steps: first describe the few shapes in which they differ, then
model how much of each shape a run carries. *Functional principal component analysis* (FPCA) does the
first step. It smooths each run's ten readings with a penalised spline, and finds the shape functions,
the *eigenfunctions*, whose weighted sum, added to the mean curve, rebuilds every smoothed curve. A
run's weight on a shape is its *score*, and each score gets an analysis of variance of its own.
``analyze_functional_experiment`` keeps the shapes that carry 99% of the curves' variance, and any
later one whose score the factors explain:

.. code-block:: python

    from process_improve.experiments import analyze_functional_experiment

    profile = curves.set_axis(time_points, axis=1)  # each column is the time of a reading
    run_settings = adf[["compound", *cont]]
    shared_slope = ("C(compound, Sum)*(co_solvent + pH + temperature)"
                    " + concentration")  # one concentration slope for all compounds
    fda = analyze_functional_experiment(run_settings, profile, model=rhs)
    fda_shared = analyze_functional_experiment(run_settings, profile, model=shared_slope)
    kept = fda.components.loc[fda.components["kept"], "variance_ratio"]
    print(", ".join(f"{name} {part:.1%}" for name, part in kept.items()))
    # FPC 1 97.8%, FPC 2 2.0%
    for name in kept.index:  # the height score, then the drift score
        table = pd.DataFrame(fda.scores[name]["anova_table"]).set_index("source")
        term = table.loc["C(compound, Sum):concentration"]
        print(f"{name}: F = {term['F']:.0f}, p = {term['p_value']:.0e}")
        # FPC 1: F = 32, p = 4e-11
        # FPC 2: F = 33, p = 3e-11

The first shape is the height of the curve. The second sets the late readings against the earlier ones:
a curve scores high on it when it keeps rising after the plateau, and that late drift differs by
chromogen. The compound-by-concentration term is significant on both shapes. It arises because the
drift is multiplied by the height of the curve: raising the concentration lifts the late readings more
for a chromogen that drifts more.

The curves are simulated, so the predictions of each model can be compared with the true curves at the
settings of the sixty runs. The root-mean-square gap, in units of the measurement noise:

.. code-block:: python

    def true_curve(compound, coded):  # the ground truth defined earlier
        drift, s_co, s_ph, s_tp = truth[compound]
        amp = max(1.0 + 0.35 * coded[0] + s_co * coded[1] + s_ph * coded[2]
                  + s_tp * coded[3], 0.05)
        return amp * np.clip(ref + drift * tail, 0, None)

    true_curves = np.vstack([true_curve(r["compound"], [r[n] for n in cont])
                             for _, r in run_settings.iterrows()])
    X_full = dmatrix(rhs, adf, return_type="dataframe")  # keep the intercept: full rank
    beta_curve = np.linalg.lstsq(X_full.to_numpy(), developed.to_numpy(), rcond=None)[0]
    fits = {"PLS, six components": np.asarray(pls_full.predict(X_int)),
            "least squares, each reading": X_full.to_numpy() @ beta_curve,
            "two shapes": fda.predict(run_settings, random_state=1)["curve"].to_numpy()[:, 1:],
            "two shapes, one concentration slope":
                fda_shared.predict(run_settings, random_state=1)["curve"].to_numpy()[:, 1:]}
    for name, fitted in fits.items():
        print(f"{name}: {np.sqrt(np.mean((fitted - true_curves[:, 1:]) ** 2)) / noise_sd:.2f}")
        # PLS, six components: 0.64
        # least squares, each reading: 0.71
        # two shapes: 0.47
        # two shapes, one concentration slope: 0.90

Two shapes come closer to the true curves than six PLS components, or than a separate regression for
each reading, because the smoothing and the small number of shapes leave out noise that the other two
models fit. Without the compound-by-concentration term the same two shapes are almost twice as far
away. The error is largest for the chromogens whose drift is furthest from the average of the six;
chromogen D at high concentration, with the other factors centred, shows it:

.. code-block:: python

    at = pd.DataFrame([{"compound": "D", "concentration": 1.0, "co_solvent": 0.0, "pH": 0.0,
                        "temperature": 0.0}])
    true_d = true_curve("D", [1, 0, 0, 0])
    fig = make_subplots(rows=1, cols=2, subplot_titles=("shapes", "chromogen D: predicted minus true"))
    for name, shape in fda.fpca.eigenfunctions_.iloc[:, :2].items():
        fig.add_scatter(x=time_points, y=shape, mode="lines+markers", name=name, row=1, col=1)
    for name, fitted in [("one concentration slope", fda_shared), ("one slope per compound", fda)]:
        band = fitted.predict(at, random_state=1)
        gap, high, low = (band[key].iloc[0] - true_d
                          for key in ("curve", "pointwise_high", "pointwise_low"))
        print(f"{name}: ends {gap.iloc[-1]:+.3f}, band +/- {(high - gap).iloc[-1]:.3f}")
        # one concentration slope: ends -0.068, band +/- 0.063
        # one slope per compound: ends +0.001, band +/- 0.021
        fig.add_scatter(x=time_points, y=gap, mode="lines", name=name, row=1, col=2)
        fig.add_scatter(x=time_points, y=high, mode="lines", line=dict(width=0), showlegend=False,
                        row=1, col=2)
        fig.add_scatter(x=time_points, y=low, mode="lines", line=dict(width=0), fill="tonexty",
                        name=f"95% band, {name}", row=1, col=2)
    fig.show()

.. figure:: ../figures/doe/colour-fpca-shapes-and-bands.png
    :align: center
    :width: 780px
    :alt: Two panels. Left: the two eigenfunctions against the time point. The first rises from 0 to a plateau near 0.45; the second falls to -0.4 at time points 3 and 4, and then rises to 0.7 at time point 9. Right: the difference between the predicted and the true curve of chromogen D. With one concentration slope for all compounds the difference falls steadily after time point 4, to -0.07 at time point 9, and its band widens; with one slope per compound it stays near zero in a narrow band.

    Left: the two shapes in which the sixty curves differ, each with its part of the curves' variance
    in square brackets: the height of the curve, and the late drift. Right: chromogen D at high
    concentration, as the difference from its true curve, with 95% bands. With one concentration slope
    for all compounds the late readings are predicted too low.

The band shows how much the fitted curve would move with new noise. It does not allow for a term that
the model lacks: with one concentration slope, the true curve ends outside the band.

.. _profile-model-diagnostics:

Model diagnostics: SPE and Hotelling's T2
-----------------------------------------

Before the model is used to answer the fourth question, it is worth checking where its own runs sit
relative to it. Two diagnostics summarise that. Hotelling's :math:`T^2` measures how far a run lies
from the centre *within* the model plane, scaled by the score spread. The squared prediction error
(SPE) is computed on the model matrix, not on the curve: it is the square root of the summed squared
residual between a run's row of the standardised model matrix (the 29 columns of ``X_int``, after
the centring and scaling that ``scale=True`` applies) and the reconstruction of that row from the
run's six scores and the X-loadings, which is what ``spe_`` returns. It measures the part of the
row that lies *off* the plane, in the 23 directions the six components do not span, so the SPE
values quoted here are the run's off-plane distance in scaled model-matrix units. Each has a 95%
limit, from ``hotellings_t2_limit`` and ``spe_limit``. The :math:`T^2` limit is the one for the runs
the model was fitted to, ``judged_rows="fitted"`` (:ref:`which observations a limit judges
<LVM-Hotellings-T2-judged-rows>`).

New rows are needed here and in the inversion that follows, so a small helper builds a model-matrix
row for one setting with the same coding as the fitted matrix:

.. code-block:: python

    from patsy import build_design_matrices

    info = dmatrix(rhs, adf, return_type="dataframe").design_info

    def encode(compound, concentration, co_solvent, pH, temperature):
        row = pd.DataFrame({"compound": [compound],
                            "concentration": [concentration],
                            "co_solvent": [co_solvent],
                            "pH": [pH],
                            "temperature": [temperature]})
        design_row = build_design_matrices([info], row, return_type="dataframe")[0]
        return design_row.drop(columns=["Intercept"])

The fourth question asks which candidate develops colour like the reference compound A. To make that
precise, take compound A at the centre point, the nominal mid-range value of every continuous factor,
as the *goal*: the colour-development profile to reproduce. Projecting the goal onto the model gives
its score and its own SPE and :math:`T^2`, so it can be checked the same way as any run before it is
used. The projection is ``diagnose``, which returns the scores, SPE, :math:`T^2` and predicted curve
for new rows:

.. code-block:: python

    goal_x = encode("A", concentration=0, co_solvent=0, pH=0, temperature=0)
    goal = pls_full.diagnose(goal_x)
    goal_t2 = float(goal.cumulative_hotellings_t2.iloc[0, -1])  # last column: all components
    print(f"SPE {float(goal.spe.iloc[0]):.1f}, T2 {goal_t2:.2f}")
    # SPE 1.7, T2 1.06

    t2 = pls_full.hotellings_t2_.iloc[:, -1]  # per-run T2, all six components
    spe = pls_full.spe_.iloc[:, -1]  # per-run SPE, all six components
    # the limit for the runs the model was fitted to
    t2_limit = pls_full.hotellings_t2_limit(judged_rows="fitted")
    spe_limit = pls_full.spe_limit()
    print(f"limits: T2 {t2_limit:.1f}, SPE {spe_limit:.1f}")
    # limits: T2 11.9, SPE 5.7
    flagged = design.design["compound"][((t2 > t2_limit) | (spe > spe_limit)).to_numpy()]
    print(int((t2 > t2_limit).sum()), int((spe > spe_limit).sum()), sorted(set(flagged)),
          f"{t2.max():.1f}")  # runs over T2, over SPE, their compounds, largest T2
    # 9 4 ['B', 'F'] 27.2
    # fraction of the standardised model matrix that the six components reproduce
    print(f"{1 - float((spe ** 2).sum()) / ((len(X_int) - 1) * X_int.shape[1]):.2f}")
    # 0.41

    # Same four-way encoding as the score plot (colour_of, symbol, size defined above),
    # so the same run is trackable across the two figures: colour = compound,
    # shape = pH, size = concentration, open/filled = co-solvent.
    fig = go.Figure()
    for c in compounds:
        m = (design.design["compound"] == c).to_numpy()
        fig.add_scatter(x=t2[m], y=spe[m], mode="markers", name=c,
                        marker=dict(color=colour_of[c], symbol=symbol[m], size=size[m],
                                    line=dict(width=1, color=colour_of[c])))
    fig.add_scatter(x=[goal_t2], y=[float(goal.spe.iloc[0])],
                    mode="markers", name="goal: A at centre",
                    marker=dict(symbol="star", size=16, color="black"))
    fig.add_vline(x=t2_limit, line_dash="dash")
    fig.add_hline(y=pls_full.spe_limit(), line_dash="dash")
    fig.update_layout(xaxis_title="Hotelling's T2", yaxis_title="SPE")
    fig.show()

The goal's SPE is 1.7 and its :math:`T^2` is 1.06, both well inside the 95% limits of 5.7 and 11.9
drawn for the runs, and the two limits for a new row such as the goal are wider still. Its coded
settings are all zero, the centre of the studied region, so the model's prediction there can be
used as an inversion target.

The six components reproduce 41% of the standardised model matrix: the columns of a designed model
matrix are close to orthogonal, so six directions cannot summarise them and more than half of an
average row is residual. The SPE and :math:`T^2` here therefore show how the coding places a row
relative to the six components; whether a setting lies inside the studied region is read from its coded
settings.

Most of the sixty runs also fall inside both limits. Nine are beyond the :math:`T^2` limit (the largest
at 27) and four beyond the SPE limit, and all but one of them are compound F. Those outliers are mostly
a property of the sum-based coding used for the compound, not of F particularly. The :ref:`next section
<profile-categorical-coding>` writes the same model in three different ways and shows the outliers move
from F to another level, or spread over several compounds, as the coding changes. In the three codings
of the next section, compound A at the centre is a low-leverage, well-reconstructed point: its
:math:`T^2` stays below 1.5 and its SPE between 0.8 and 2.3.

.. figure:: ../figures/doe/colour-pls-t2-spe.png
    :align: center
    :width: 680px
    :alt: A scatter plot of SPE against Hotelling's T2 for the sixty runs, with dashed limits at a T2 of 11.9 and an SPE of 5.7. Most runs lie in the lower-left rectangle, inside both limits; all but one of the runs beyond a limit have the colour of chromogen F. A star near the lower-left corner marks the goal.

    Hotelling's :math:`T^2` against SPE for the sixty runs, with the 95% limits as dashed lines. Each
    run carries the same encoding as the interaction score plot (colour = chromogen, shape = pH, size
    = concentration, open/filled = co-solvent), so the same run can be tracked across the two figures.
    A run in the lower-left rectangle is within both limits. All but one of the runs past a limit are
    compound F, a consequence of F being the omitted sum-coding level rather than a fault in those runs. The
    reference goal, chromogen A at the centre point (star), sits well inside both limits, so its
    predicted profile can be used as an inversion target.

.. _profile-categorical-coding:

Coding the categorical factor
-----------------------------

The compound factor has entered the models through two codings already: reference coding (where A is
dropped) for the main-effects PLS model, and sum-to-zero coding, written ``C(compound, Sum)``, in the
interaction analysis. The diagnostics here raised it because it seemed suspicious that every outlier
belonged to the omitted sum-coding level. So we write the model with other codings to verify if it was
truly F, or the choice of coding.

Sum coding and treatment coding were both set out :ref:`earlier <profile-coding-intro>`: sum coding
makes each column a compound's departure from the average of all six, with one level omitted and
carried as the negative sum of the other five; treatment coding makes each column a compound's
difference from a reference level, here A, the all-zero row. A third coding is added here for the
comparison:

- **Cell-means coding**, ``0 + C(compound)``: every compound has its own indicator column, with no
  intercept and no omitted level. In the interaction model below only the compound main effect is
  written this way: the formula keeps the ``*`` operator, so each compound-by-factor slope is still
  a treatment contrast against A.

The UCLA statistical consulting group's `coding systems for categorical variables
<https://stats.oarc.ucla.edu/spss/faq/coding-systems-for-categorical-variables-in-regression-analysis/>`__
page lays out these and further schemes with worked contrast matrices.

As an aside, all three span the same model space: any fit written in one can be rewritten in the
others, and a
full-rank ordinary least squares fit returns the same predictions whichever is used. A small
illustration, a three-level factor and one continuous factor, makes the point and shows where it
stops holding:

.. code-block:: python

    rng = np.random.default_rng(0)
    n = 30
    g = np.array(["A"] * 11 + ["B"] * 10 + ["C"] * 9); rng.shuffle(g)
    xcol = rng.normal(size=n)
    # not `truth`, which the case study uses later
    level_means = {"A": 0.0, "B": 1.0, "C": -0.5}
    y = np.array([level_means[v] for v in g]) + 0.7 * xcol + 0.1 * rng.normal(size=n)
    demo = pd.DataFrame({"g": g, "x": xcol}); ydf = pd.DataFrame({"y": y})

    X_sum = dmatrix("C(g, Sum) + x", demo,
                    return_type="dataframe").drop(columns=["Intercept"])
    X_trt = dmatrix("C(g, Treatment) + x", demo,
                    return_type="dataframe").drop(columns=["Intercept"])
    for a in (1, 2, 3):  # three model terms, so three components is full rank
        p_sum = PLS(n_components=a, scale=True).fit(X_sum, ydf).predictions_
        p_trt = PLS(n_components=a, scale=True).fit(X_trt, ydf).predictions_
        print(f"{a} -> {float(np.max(np.abs(np.asarray(p_sum) - np.asarray(p_trt)))):.2f}")
    # 1 -> 0.37
    # 2 -> 0.17
    # 3 -> 0.00

At three components, which is full rank for a three-term model, PLS returns the ordinary least
squares fit, and the predictions agree across the two codings (the last line of the output). A PLS
kept at one or two components does not: its predictions differ by 0.37 and 0.17 between sum and
treatment coding. The reason is in how each method builds its fit. Ordinary least squares projects
the response onto the column space of the model, and that subspace is the same for every coding, so
the fitted values are identical.

.. admonition:: Projection onto the column space

    The columns of the model matrix span a flat subspace, a "plane" through the origin, inside the
    space in which each of the runs is one axis. That plane holds every fitted-value vector the model
    can produce. The data vector :math:`\mathbf{y}` usually lies off it, so least squares takes the
    fitted values :math:`\hat{\mathbf{y}}` as the closest point on the plane: the foot of the
    perpendicular dropped from :math:`\mathbf{y}`, the residual being that perpendicular. Sum,
    treatment, and cell-means coding are three bases for the *same* plane, and a perpendicular
    projection depends only on the plane, not on the basis. So :math:`\hat{\mathbf{y}}` is identical
    under all three codings; only the coefficients, its coordinates in the chosen basis, change.

PLS builds its components to :ref:`maximise the covariance <LVM_PLS_mathematical_interpretation>`
between a score direction and the response; the leading directions depend on the actual numbers in the
model matrix, which the coding sets, so a PLS truncated below full rank keeps a coding-specific
summary. Scaling the columns changes their relative variance, and so changes which covariance
directions the early components take up; that centring and scaling are consequential choices in a
component model, not neutral preprocessing, is the subject of `Bro and Smilde (2003)
<https://literature.learnche.org/item/36/centering-and-scaling-in-component-analysis>`__. At full rank
the truncation is gone and PLS spans the same space as least squares, so the dependence disappears;
below full rank it remains.

The interaction model here keeps six of a possible twenty-nine components, well below full rank, so
the coding has an effect. Its cumulative :math:`R^2_Y` is 0.99 under every coding, but each truncation
keeps a different part of the same model space. The clearest place to see the effect is the leverage
diagnostic. Refitting the six-component model under each coding and reading Hotelling's :math:`T^2` per
run:

.. code-block:: python

    rhs_sum = rhs  # C(compound, Sum)*... from earlier
    rhs_trt = rhs.replace("Sum", "Treatment")
    rhs_cell = "0 + C(compound)*(concentration + co_solvent + pH + temperature)"

    def fit_coding(formula, order=("A", "B", "C", "D", "E", "F")):
        frame = adf.copy()
        frame["compound"] = pd.Categorical(frame["compound"].astype(str),
                                           categories=list(order))
        mat = dmatrix(formula, frame, return_type="dataframe")
        X = mat.drop(columns=["Intercept"], errors="ignore")
        return PLS(n_components=6, scale=True).fit(X, developed), mat.design_info

    # the goal, compound A at the centre point, to project under each coding
    centre_a = pd.DataFrame({"compound": ["A"], "concentration": [0.0], "co_solvent": [0.0],
                             "pH": [0.0], "temperature": [0.0]})

    panels = [("sum, F omitted", rhs_sum, ("A", "B", "C", "D", "E", "F")),
              ("sum, A omitted", rhs_sum, ("F", "E", "D", "C", "B", "A")),
              ("treatment, A reference", rhs_trt, ("A", "B", "C", "D", "E", "F")),
              ("cell-means", rhs_cell, ("A", "B", "C", "D", "E", "F"))]

    fig = make_subplots(rows=2, cols=2, subplot_titles=[p[0] for p in panels])
    for k, (title, formula, order) in enumerate(panels):
        model, coding_info = fit_coding(formula, order)
        t2 = model.hotellings_t2_.iloc[:, -1]
        goal_row = build_design_matrices([coding_info], centre_a, return_type="dataframe")[0]
        goal_k = model.diagnose(goal_row.drop(columns=["Intercept"], errors="ignore"))
        r, c = divmod(k, 2)
        for comp in compounds:
            sel = (adf["compound"] == comp).to_numpy()
            fig.add_scatter(x=[comp] * int(sel.sum()), y=t2[sel], mode="markers",
                            marker=dict(color=colour_of[comp]), row=r + 1, col=c + 1,
                            showlegend=False)
        fig.add_hline(y=model.hotellings_t2_limit(judged_rows="fitted"), line_dash="dash",
                      row=r + 1, col=c + 1)
        print(f"{title}: R2Y {model.r2_cumulative_.iloc[-1]:.2f}, "
              f"{int((t2 > model.hotellings_t2_limit(judged_rows='fitted')).sum())} over, "
              f"max {t2.max():.1f}, "
              f"goal T2 {float(goal_k.cumulative_hotellings_t2.iloc[0, -1]):.2f}, "
              f"SPE {float(goal_k.spe.iloc[0]):.1f}")
        # sum, F omitted: R2Y 0.99, 9 over, max 27.2, goal T2 1.06, SPE 1.7
        # sum, A omitted: R2Y 0.99, 9 over, max 29.4, goal T2 4.31, SPE 1.4
        # treatment, A reference: R2Y 0.99, 6 over, max 16.5, goal T2 1.46, SPE 0.8
        # cell-means: R2Y 0.99, 6 over, max 15.8, goal T2 0.46, SPE 2.3
    fig.show()

Under sum coding with F omitted, eight of the nine runs past the 95% :math:`T^2` limit of 11.9 are
compound F, and the largest reaches 27. Omit A instead, by reversing the level order, and seven of the
nine flagged runs are compound A, at a :math:`T^2` up to 29, while F now sits inside. Under treatment or
cell-means coding, where no level is written at the far corner of the contrast space, six runs pass the
limit, spread over several compounds, and the largest :math:`T^2` is 16.5.

The omitted level's runs carry :math:`-1` in every sum contrast, which places them at the
:math:`(-1, \ldots, -1)` corner of the contrast space; ``scale=True`` puts the contrasts on a common
scale, so those runs sit farthest from the centre and take the highest leverage. That effect belongs to
the parameterization and moves with whichever level is omitted. This is why the diagnostics flagged F so
strongly: not because of its chemical features, but because of the coding choice.

.. figure:: ../figures/doe/colour-coding-diagnostics.png
    :align: center
    :width: 760px
    :alt: Four panels of Hotelling's T2 by chromogen, one panel per coding, each with a dashed limit at 11.9. Sum coding with F omitted: eight runs of F and one of B are over the limit. Sum coding with A omitted: seven runs of A and two of B. Treatment coding with A as the reference: six runs, of A, B, D and F. Cell-means coding: six runs, of A, B and D.

    Hotelling's :math:`T^2` for each run at six components, under four codings of the same interaction
    model. The dashed line is the 95% limit for the runs the model was fitted to (11.9). The runs far
    over the limit follow the omitted sum-coding level, F when F is dropped and A when A is dropped;
    under treatment and cell-means coding, which place no level at the far corner of the contrast space,
    the runs over the limit are spread over several compounds.

Two things do not move with the coding. The interaction F-tests and the full-rank least-squares
fitted values are the same under all three, because they use the whole column space; the
coefficients differ, as coordinates in different bases. And the goal projection stays inside both
limits under all three: in none of them is A the level that sum coding carries as :math:`-1` in
every contrast, so compound A at the centre point keeps its :math:`T^2` below 1.5 and its SPE
between 0.8 and 2.3, as the block above prints. (Omit A instead, as the second panel does, and A's
own runs become the flagged ones.) The goal check the inversion relies on does not depend on the
choice among the three.

The practical risk is a false alarm. A run past the :math:`T^2` or SPE limit is the usual signal to
investigate that run, and sometimes to set it aside, and here that signal falls on the runs of the
omitted level for a reason that has nothing to do with the response. Dropping compound F would be
unfortunate, since the validation reveals it to be one of the closest matches to the reference. So a
coding choice would remove a leading candidate.

The advice is then to try an alternative coding when unsure about removing outliers involved with
coded columns in the model. Alternatively verify in the raw data, which is a step that should be done
in any case when identifying an outlier. Recall designed experiments are in general sparse datasets
that place runs at the edges of the region on purpose, so high leverage there is expected and is not
by itself a reason to drop data. This is in contrast to analysing regular datasets that include a high
degree of redundancy.

What else depends on the coding is any reading taken from the truncated scores. The inversion in the
next section therefore works from the predicted curve of the full-rank fit, which is the same under
every coding.

Which compound matches the reference
------------------------------------

The process factors can bring every candidate's curve to the height of the reference, and none of them
can change its shape. That answers the last two questions together: each candidate has many settings
that match the reference as closely as that candidate can, and the candidates differ in the mismatch
that remains.

The settings come from model inversion: run the model backwards, from the desired output, the *goal*,
to the factor settings that produce it. The :ref:`product-development section
<LVM_model_inversion_example>` does this for a PCA model, and the method goes back to Jaeckle and
MacGregor's 1998 paper on `product design through multivariate statistical analysis of process data
<https://literature.learnche.org/item/61/product-design-through-multivariate-statistical-analysis-of-process-data>`__.
They count first how many quality dimensions can be specified independently. Here that number is
smaller than the nine readings, and smaller than the four factors too.

To find it, hold the compound fixed and ask how the predicted curve changes with one coded unit of each
factor. The model has no squared terms, so the predicted curve is linear in the four factors: the curve
at the centre, plus one *step* per factor. The singular values of the four steps give the size of the
change in each independent direction. The model is the least squares fit of each reading, with the terms
used so far:

.. code-block:: python

    candidates = ["B", "C", "D", "E", "F"]

    def model_row(compound, coded):
        row = pd.DataFrame({"compound": [compound], **{n: [v] for n, v in zip(cont, coded)}})
        return build_design_matrices([X_full.design_info], row)[0][0]

    def centre_and_steps(compound, beta):
        """The predicted curve at the centre, and its change per coded unit of each factor."""
        centre = model_row(compound, [0, 0, 0, 0])
        steps = np.array([model_row(compound, unit) - centre for unit in np.eye(4)])
        return centre @ beta, (steps @ beta).T

    for c in candidates:
        _, steps = centre_and_steps(c, beta_curve)
        print(c, np.linalg.svd(steps, compute_uv=False).round(2))
        # B [0.99 0.05 0.03 0.01]
        # C [1.42 0.05 0.03 0.02]
        # D [1.59 0.04 0.03 0.02]
        # E [1.13 0.04 0.04 0.02]
        # F [1.13 0.04 0.03 0.01]

    # The same calculation when the factors do nothing: the model is fitted to noise alone
    residual = developed.to_numpy() - X_full.to_numpy() @ beta_curve
    sd = np.sqrt((residual ** 2).sum(axis=0) / (len(X_full) - X_full.shape[1]))
    hat = np.linalg.pinv(X_full.to_numpy())
    rng = np.random.default_rng(1)
    largest = [np.linalg.svd(centre_and_steps("D", hat @ rng.normal(0, sd, developed.shape))[1],
                             compute_uv=False)[0] for _ in range(200)]
    print(f"{np.percentile(largest, 95):.2f}")
    # 0.05

Each candidate has one direction that changes the curve, and three that do not: their singular values
are the size that noise alone gives when the factors do nothing. So the data determine one thing about
the settings, the height of the curve. The inversion uses that direction, leaves out the other three,
and takes the smallest move from the centre that does it. The goal is compound A at the centre:

.. code-block:: python

    y_goal = model_row("A", [0, 0, 0, 0]) @ beta_curve  # chromogen A at the centre

    def rms(gap):
        return float(np.sqrt(np.mean(gap ** 2)))

    def invert(compound, beta=beta_curve, goal=y_goal, keep=0.1):
        """The smallest move from the centre that brings the predicted curve closest to the goal.

        Directions with a singular value below `keep` times the largest are left out."""
        y0, steps = centre_and_steps(compound, beta)
        coded = np.linalg.lstsq(steps, goal - y0, rcond=keep)[0]
        return coded, rms(y0 + steps @ coded - goal)

    middle = np.array([(lo + hi) / 2 for lo, hi in cont.values()])
    half_range = np.array([(hi - lo) / 2 for lo, hi in cont.values()])
    for c in candidates:
        coded, gap = invert(c)
        reached = rms(true_curve(c, coded)[1:] - true_curve("A", [0, 0, 0, 0])[1:])
        print(c, coded.round(2), (middle + half_range * coded).round(1), f"{gap:.3f} {reached:.3f}")
        # B [-0.07  0.02  0.02 -0.01] [ 4.8 15.2  5.5 24.9] 0.011 0.017
        # C [-0.12  0.07  0.1  -0.04] [ 4.6 15.7  5.6 24.6] 0.052 0.058
        # D [-0.15  0.1   0.13 -0.06] [ 4.5 16.   5.7 24.4] 0.078 0.083
        # E [-0.37  0.1   0.08 -0.06] [ 3.9 16.   5.6 24.4] 0.094 0.095
        # F [ 0.06 -0.03 -0.04 -0.02] [ 5.2 14.7  5.4 24.8] 0.043 0.034

.. list-table:: Settings that bring each candidate closest to the reference (chromogen A at the centre)
    :widths: 18 16 14 8 14 16 16
    :header-rows: 1

    *   - Chromogen
        - Concentration (µmol/L)
        - Co-solvent (% v/v)
        - pH
        - Temperature (°C)
        - Predicted mismatch
        - Mismatch in the true model
    *   - A (reference)
        - 5.0
        - 15.0
        - 5.5
        - 25.0
        - 0
        - 0
    *   - B
        - 4.8
        - 15.2
        - 5.5
        - 24.9
        - 0.011
        - 0.017
    *   - F
        - 5.2
        - 14.7
        - 5.4
        - 24.8
        - 0.043
        - 0.034
    *   - C
        - 4.6
        - 15.7
        - 5.6
        - 24.6
        - 0.052
        - 0.058
    *   - D
        - 4.5
        - 16.0
        - 5.7
        - 24.4
        - 0.078
        - 0.083
    *   - E
        - 3.9
        - 16.0
        - 5.6
        - 24.4
        - 0.094
        - 0.095

Every recipe is inside the studied ranges, and none moves a factor by more than 0.37 coded units. The
mismatch is the root-mean-square gap to the reference curve over ``t1`` to ``t9``, in absorbance: as the
model predicts it, and when the recipe is put into the true model, which in a laboratory would be a
confirmation run. B comes closest, at about half the measurement noise of 0.03. F is at about once the
noise, C at twice, and D and E at about three times.

An inversion that uses all four directions also tries to remove the difference in shape, which no
setting can do. Least squares then makes large moves in the three directions that hardly change the
curve, and noise decides those moves. To see it, measure the same sixty runs again, forty times, and
invert each new set of curves both ways:

.. code-block:: python

    rng = np.random.default_rng(7)
    settings = {"one direction": [], "all four directions": []}
    for _ in range(40):  # the same sixty runs, measured again
        again = hat @ (true_curves[:, 1:] + rng.normal(0, noise_sd, developed.shape))
        goal = model_row("A", [0, 0, 0, 0]) @ again
        for c in candidates:
            settings["one direction"].append([c, *invert(c, again, goal)[0]])
            settings["all four directions"].append([c, *invert(c, again, goal, keep=None)[0]])
    for name, found in settings.items():
        found = pd.DataFrame(found, columns=["compound", *cont]).set_index("compound")
        print(f"{name}: inside the studied ranges {(found.abs() <= 1).all(axis=1).mean():.0%}, "
              f"largest coded setting {found.abs().to_numpy().max():.1f}")
        # one direction: inside the studied ranges 100%, largest coded setting 0.4
        # all four directions: inside the studied ranges 12%, largest coded setting 35.7

.. figure:: ../figures/doe/colour-inversion-stability.png
    :align: center
    :width: 760px
    :alt: Eight panels in two rows, one column per process factor, each with one row of dots per candidate and the studied range shaded. Top row, all four directions: the forty settings of each candidate scatter over many coded units, far outside the studied range, and ten settings lie beyond 8 coded units. Bottom row, one direction: the forty settings of each candidate lie almost on top of each other, near the centre of the studied range.

    The settings that match the reference, from forty repeats of the same sixty runs with new noise.
    Top: solving for all four directions. Bottom: using only the direction that the data determine,
    which gives the same settings every time.

.. _profile-constrained-inversion:

The three directions that do not change the curve are useful: they are the *operating window* of each
candidate, the settings that give the same curve. The choice among them can be made on other grounds.
`Muteki and MacGregor (2007)
<https://literature.learnche.org/item/170/sequential-design-of-mixture-experiments-for-the-development-of-new-products>`__
pose an inversion as a constrained optimization, with bounds that keep the solution where the model is
valid. Here, keep the co-solvent and the temperature, which are slow to change, at their centre, and
look for the recipe that uses the least chromogen. The predicted curve is linear in the factors, so
this is a linear programme: minimize the concentration, subject to the required move along the one
direction and to the studied ranges:

.. code-block:: python

    from scipy.optimize import linprog

    for c in candidates:
        y0, steps = centre_and_steps(c, beta_curve)
        u, s, vt = np.linalg.svd(steps, full_matrices=False)
        move = u[:, 0] @ (y_goal - y0) / s[0]  # the move needed along the one direction
        # co-solvent and temperature stay at the centre; concentration and pH in their ranges
        cheapest = linprog([1, 0, 0, 0], A_eq=[vt[0]], b_eq=[move],
                           bounds=[(-1, 1), (0, 0), (-1, 1), (0, 0)]).x
        reached = rms(true_curve(c, cheapest)[1:] - true_curve("A", [0, 0, 0, 0])[1:])
        print(c, (middle + half_range * cheapest).round(1), f"{reached:.3f}")
        # B [ 3.9 15.   4.  25. ] 0.017
        # C [ 2.  15.   4.1 25. ] 0.058
        # D [ 2.  15.   4.3 25. ] 0.084
        # E [ 3.1 15.   4.  25. ] 0.095
        # F [ 3.4 15.   4.  25. ] 0.035

The match is as close as before, with 1.1 to 3.0 µmol/L less chromogen than at the centre. A lower pH
deepens the colour of every candidate, and takes the place of part of the concentration. These recipes
lie at the edge of the studied ranges, where the predictions are less precise, so they need a
confirmation run.

.. figure:: ../figures/doe/colour-operating-window.png
    :align: center
    :width: 560px
    :alt: Concentration, from 2 to 8 µmol/L, against pH, from 4 to 7, with one rising straight line for each candidate, B to F. A star marks the reference at pH 5.5 and 5 µmol/L. An open circle marks the lowest concentration on each line: for B, F and E at pH 4, with 3.9, 3.4 and 3.1 µmol/L; for C and D at 2 µmol/L, with a pH of 4.1 and 4.3.

    The operating window of each candidate, with the co-solvent and the temperature at their centre.
    Every setting on a candidate's line brings it equally close to the reference (star). The open
    circles mark the recipe with the least chromogen.

Adding a new chromogen
----------------------

The six compounds were fixed when the design was built. Suppose a seventh, G, becomes available
after the study. Two practical questions follow: how does each of the three coding options we have
seen take a new level in, and how many runs does it take to place G in the model. Writing the
seven-level factor three ways shows what each coding does with it:

.. code-block:: python

    seven = pd.DataFrame({"compound": ["A", "B", "C", "D", "E", "F", "G"],
                          "co_solvent": 0.0, "pH": 0.0, "temperature": 0.0,
                          "concentration": 0.0})
    for label, formula in [("sum", "C(compound, Sum)"),
                           ("treatment", "C(compound, Treatment)"),
                           ("cell-means", "0 + C(compound)")]:
        print(label, list(dmatrix(formula, seven, return_type="dataframe").columns))

.. list-table:: Does adding compound G force any re-coding of the existing sixty runs?
    :widths: 12 14 12 14 12 14 12
    :header-rows: 2

    *   - Compound
        - Sum (effects)
        - Sum (effects)
        - Treatment
        - Treatment
        - Cell-means
        - Cell-means
    *   -
        - existing (1-60)
        - after G
        - existing (1-60)
        - after G
        - existing (1-60)
        - after G
    *   - A
        - own
        - own
        - baseline
        - baseline
        - own
        - own
    *   - B
        - own
        - own
        - own
        - own
        - own
        - own
    *   - C
        - own
        - own
        - own
        - own
        - own
        - own
    *   - D
        - own
        - own
        - own
        - own
        - own
        - own
    *   - E
        - own
        - own
        - own
        - own
        - own
        - own
    *   - F
        - omitted
        - own
        - own
        - own
        - own
        - own
    *   - G
        - -
        - omitted
        - -
        - own
        - -
        - own

In the table, "own" is that compound's own contrast (sum, treatment) or indicator (cell-means),
"baseline" is the treatment reference, and "-" marks a compound not yet in the model. Where a
compound's entry changes between its two columns, the existing sixty rows must be re-coded.

Each coding now has one more column, but they differ in what happens to the six compounds already in
the model. Under cell-means a column for G appears, its own indicator, and the A-to-F indicators keep
their values. Under treatment coding a column for G appears too, the contrast of G against the
reference A, and the existing contrasts keep their meaning. Under sum coding no column for G appears
at all: G becomes the omitted level, carried as the negative sum of the others, and the new column
belongs to F, which the six-level model had omitted. Every existing departure is now measured against
an average that includes G, so all six are redefined. For carrying the fitted results forward,
treatment and cell-means leave what is already known untouched; sum coding rewrites it.

The efficient route is to augment the existing design rather than start again. The number of new runs
follows from how many terms G brings. The model gives each compound its own mean and its own slopes on
the four process factors, so G carries five terms. Five terms need at least five runs of G, with every
factor at two levels. Five runs estimate the five terms and leave nothing over to check them; eight
give three residual degrees of freedom to test the fit. Showing curvature would also need centre runs.

Those runs have to use G. None of the sixty existing runs did, so G's mean and slopes cannot be read
from them. What the sixty runs still provide is a pooled estimate of the measurement error, which
tightens the tests on G's five terms from only a handful of runs. Holding the sixty runs fixed and
adding a small G block is the ``fixed_runs`` (prior) path of the optimal-design construction: the new
runs are placed to estimate G's terms with the least added variance, given what the sixty already
cover. Under cell-means or treatment coding the sixty runs enter the refit unchanged; under sum coding
the matrix is re-referenced first.

To see what the extra runs buy, hold the sixty runs fixed and add a G block of two sizes: the five-run
minimum, as the five corners that estimate the terms most precisely together, and an eight-run half
fraction of the :math:`2^4` factorial. Then score each augmented design against the seven-level
interaction model:

.. code-block:: python

    import itertools

    base = design.design[["compound"] + list(cont)].astype({"compound": str})
    corners = list(itertools.product([-1, 1], repeat=4))  # concentration, co-solvent, pH, temperature

    def information(block):  # the determinant of X'X for a mean and four slopes
        M = np.column_stack([np.ones(len(block)), block])
        return np.linalg.det(M.T @ M)

    five = max(itertools.combinations(corners, 5), key=information)
    half = [run for run in corners if np.prod(run) == 1]  # the half fraction I = ABCD

    def g_block(rows):
        return pd.DataFrame([{"compound": "G", **dict(zip(cont, run))} for run in rows])

    # the compound as a plain factor, so that categorical_coding sets its coding
    rhs_plain = rhs.replace("C(compound, Sum)", "compound")
    # base has no G: patsy fits the six-level model
    for label, block in [("base", base.iloc[:0]),
                         ("+5", g_block(five)), ("+8", g_block(half))]:
        aug = pd.concat([base, block], ignore_index=True)
        m = evaluate_design(aug, model=rhs_plain,
                            metric=["d_efficiency", "average_prediction_variance",
                                    "g_efficiency", "fds"],
                            categorical_coding="orthogonal")
        q = m["fds"]["quantiles"]
        print(label, len(aug), round(m["d_efficiency"], 1),
              f"{m['average_prediction_variance']:.3g}",
              round(m["g_efficiency"], 1), round(q["0.5"], 2), round(q["1"], 2))
    # base 60 74.1 0.299 51.0 0.29 0.98
    # +5   65 74.8 0.331 44.1 0.31 1.22
    # +8   68 77.2 0.298 52.5 0.29 0.98

.. list-table:: Design quality before and after adding compound G (interaction model)
    :widths: 30 16 16 16
    :header-rows: 1

    *   - Criterion
        - Base (60, A-F)
        - 60 + 5 G (65)
        - 60 + 8 G (68)
    *   - :math:`\uparrow` D-efficiency
        - 74.1
        - 74.8
        - 77.2
    *   - :math:`\downarrow` Average prediction variance
        - 0.299
        - 0.331
        - 0.298
    *   - :math:`\uparrow` G-efficiency
        - 51.0
        - 44.1
        - 52.5
    *   - :math:`\downarrow` FDS median
        - 0.29
        - 0.31
        - 0.29
    *   - :math:`\downarrow` FDS max
        - 0.98
        - 1.22
        - 0.98

The base column scores the six-level interaction model (29 terms); with no G runs it cannot estimate
the seven-level model at all, so G runs must be added; the sixty runs are kept because they already
estimate the other terms and the error variance. The +5 and +8
columns score that seven-level model (34 terms), so the base and augmented columns carry a different
number of parameters and are not directly comparable.

The D-efficiency row has the compound in :ref:`orthogonal coding <DOE-orthogonal-coding>`, as in the
design scoring at the start, and its :math:`1/p` root allows for the number of terms: the five-run
block leaves it nearly unchanged and the eight-run block raises it. It is worth recalling what the
two criteria measure. D-optimality maximizes the information determinant
:math:`|\mathbf{X}^T\mathbf{X}|`, which sharpens the coefficient estimates; I-optimality minimizes
the prediction variance averaged over the factor region. The aim here is to predict the
colour-development curve across that region, not to pin down coefficients as precisely as possible,
so the average prediction variance is the row to watch.

The eight-run block gives a lower average prediction variance than the five-run block (0.298 against
0.331); it also lowers the worst-case prediction variance (FDS max 0.98 against 1.22) and buys residual
degrees of freedom to check G's fit. These numbers use the interaction model throughout, so they are
not comparable to the quadratic-model scores of the six-level design; the five-run count itself is a
property of the smaller interaction model.

One route could place G before any run. If the compounds carried measured molecular descriptors, a
model built on those descriptors could predict G from its structure, a prediction to be confirmed by
a few runs. This is the statistical molecular design that `Muteki, MacGregor and Ueda (2007)
<https://literature.learnche.org/item/146/mixture-designs-and-models-for-the-simultaneous-selection-of-ingredients-and-their-ratios>`__
combine with mixture designs.
Here the compounds are unordered categories with no descriptors, so each one is independent and G is
known only once it is run.

.. _profile-ground-truth-check:

Checking the inversion against the known ground truth
-----------------------------------------------------

Because the curves here are generated from a known ground truth, the inverted settings can be checked
against the best that any setting could give. The process factors move only the amplitude, so how close
a candidate can come is set by its fixed shape, its late-time drift. Its *best attainable match* is the
smallest root-mean-square deviation from the reference, over the developed curve, at any amplitude:

.. code-block:: python

    goal_curve = true_curve("A", [0, 0, 0, 0])  # the reference profile to reproduce

    def best_emulation(compound):  # best amplitude for the compound's shape
        # truth[c][0] is the drift
        shape = np.clip(ref + truth[compound][0] * tail, 0, None)
        # fit on t1 onward
        return float(shape[1:] @ goal_curve[1:] / (shape[1:] @ shape[1:])) * shape

    for c in candidates:
        best = rms(best_emulation(c)[1:] - goal_curve[1:])
        inverted = rms(true_curve(c, invert(c)[0])[1:] - goal_curve[1:])
        print(f"{c}: best attainable {best:.3f}, inverted settings {inverted:.3f}")
        # B: best attainable 0.015, inverted settings 0.017
        # C: best attainable 0.058, inverted settings 0.058
        # D: best attainable 0.083, inverted settings 0.083
        # E: best attainable 0.095, inverted settings 0.095
        # F: best attainable 0.033, inverted settings 0.034

The inverted settings come within 0.002 of the best attainable match of every candidate. What remains
is the drift, and the candidates line up by its size:

.. list-table:: How close each candidate can be brought to the reference (developed curve, t1 onward)
    :widths: 20 20 22 26
    :header-rows: 1

    *   - Chromogen
        - Late-time drift
        - Best emulation RMSE
        - In units of the noise (0.03)
    *   - A (reference)
        - 0.00
        - 0
        - 0
    *   - B
        - +0.05
        - 0.015
        - 0.5
    *   - F
        - -0.10
        - 0.033
        - 1.1
    *   - C
        - +0.20
        - 0.058
        - 1.9
    *   - D
        - +0.30
        - 0.083
        - 2.8
    *   - E
        - +0.35
        - 0.095
        - 3.2

.. figure:: ../figures/doe/colour-inversion-validation.png
    :align: center
    :width: 780px
    :alt: Two panels. Left: absorbance against time point for the reference curve of chromogen A and the closest curve of each candidate; the curves cross near time point 6 and fan out after it. Right: the emulation error of each candidate, as an RMSE, with vertical lines at one and at two times the noise; B has the lowest error and is the only candidate below one times the noise, followed by F, C, D and E.

    Left: the reference curve (chromogen A at the centre point) with the closest emulation each
    candidate can reach, the best amplitude for its fixed shape. The candidates track the reference
    early and separate at the tail, by their late-time drift. Right: the error against the
    measurement-noise scale, for each candidate's best attainable match (open marker) and for its
    inverted settings in the true model (filled marker), ordered by drift. The two markers of a
    candidate almost coincide.

The developed part of the curve makes the accuracy plainer. Dropping the first time point, where
every curve is near zero, and tightening the vertical axis to the plotted range (so it does not start
at zero) shows the closest curve each candidate could give at any amplitude, computed from the
generating model, against the reference at the scale of the differences that remain:

.. code-block:: python

    fig = go.Figure()
    fig.add_scatter(x=time_points[1:], y=goal_curve[1:], mode="lines+markers",
                    name="A (reference)", line=dict(width=4, color="black"))
    for c in ["B", "F", "C", "D", "E"]:  # ordered by drift, closest first
        fig.add_scatter(x=time_points[1:], y=best_emulation(c)[1:],
                        mode="lines+markers", name=c)
    fig.update_layout(xaxis_title="time point (t0 omitted)", yaxis_title="absorbance")
    fig.show()

At this scale B and F sit on the reference through the developed curve, and C stays within a narrow
band; D and E separate at the tail, the late-time drift amplitude cannot remove.

.. figure:: ../figures/doe/colour-emulation-detail.png
    :align: center
    :width: 680px
    :alt: Absorbance against time point, from 1 to 9, for the reference curve of chromogen A and the closest curve of each of the five candidates, on a vertical axis from about 0.35 to 1.15. The curve of B stays closest to the reference. The curve of F is above the reference until time point 6 and below it after; the curves of C, D and E are below the reference until time point 6 and above it after.

    The developed part of the curve (t0 omitted, vertical axis tightened to the plotted range so it
    excludes zero), showing the closest curve each candidate could give at any amplitude, computed
    from the generating model, against the reference. B and F track the reference across the whole
    developed curve; C stays close; D and E lift away at the tail, by their late-time drift. The
    legend gives each candidate's RMSE to the reference.

So the answer to which compound matches the reference is a ranking by the shape of the curve: B is
closest, then F, then C, while D and E stay at about three times the noise however the factors are set.
The settings do not separate the candidates, since each one reaches its best match inside the studied
ranges. Another candidate is worth testing if its curve has the shape of the reference, whatever its
height.

The model that generated the data
---------------------------------

Because the study was simulated, the model that generated the curves is known, and the recovered
results can be set against it. Each curve was built from three parts: a common rise-to-plateau shape,
a compound-specific late-time drift added to that shape, and an amplitude that scales the whole curve.
The amplitude is linear in the coded factors, with a concentration slope shared by every compound and
per-compound slopes on co-solvent, pH and temperature. Compound A, the reference, has zero drift; the
analogs drift by the amounts set at the start:

.. code-block:: python

    gen = pd.DataFrame(truth, index=["drift", "co_solvent", "pH", "temperature"]).T
    gen["concentration"] = 0.35  # shared amplitude slope, identical for every compound
    print(gen[["drift", "concentration", "co_solvent", "pH", "temperature"]])

.. list-table:: The generative model: late-time drift and the amplitude slopes on the coded factors
    :widths: 18 16 16 16 12 16
    :header-rows: 1

    *   - Compound
        - Late-time drift
        - Concentration
        - Co-solvent
        - pH
        - Temperature
    *   - A (reference)
        - 0.00
        - 0.35
        - -0.05
        - -0.06
        - +0.02
    *   - B
        - +0.05
        - 0.35
        - -0.08
        - -0.10
        - +0.03
    *   - C
        - +0.20
        - 0.35
        - -0.20
        - -0.28
        - +0.12
    *   - D
        - +0.30
        - 0.35
        - -0.25
        - -0.30
        - +0.14
    *   - E
        - +0.35
        - 0.35
        - -0.10
        - -0.08
        - +0.05
    *   - F
        - -0.10
        - 0.35
        - -0.15
        - -0.22
        - -0.10

Set against what the analysis recovered, the generative model lines up on the readings the study
leaned on. The drift column orders the compounds B, F, C, D, E by distance from the reference, the
same order the ground-truth inversion check produced, and A's zero
drift is why it serves as the reference. The concentration slope is shared and positive, matching the
single amplitude direction the first PLS component picked out. Across the six compounds the
per-compound slopes spread most on pH, which also has the largest interaction F-test; the spreads on
temperature and co-solvent are closer to each other, and their two F-tests tie at 154. The recovered
coefficients are departures from the average compound rather than the raw slopes, so they do not
equal the table entries term for term, but their signs and relative sizes track it. They are also
coefficients of the peak, which is the amplitude multiplied by the largest value of the compound's
shape (1 plus the drift for a compound that drifts upward): that factor scales every slope, and it
gives the compounds different mean peaks although the generating amplitude has no compound main
effect. The compound-by-concentration interaction of the peak comes from the same product: the
amplitude has one concentration slope, and the drift multiplies it by a different factor for each
compound.

A single design, several questions
----------------------------------

One run of ``generate_design`` produced a sixty-run split-plot design over a six-level categorical
factor and four continuous factors, scored for prediction variance with ``evaluate_design``, and the
ten-point response was modelled with ``PLS`` and reduced to interaction tests with
``analyze_experiment`` and to two shapes with ``analyze_functional_experiment``, all through the
library's documented public interface. The chapter's own code
built the indicator columns for the compound, the model matrices, the model inversions and the
augmentation block, with pandas, patsy, NumPy and SciPy.

The study answered several questions from a single design:

- the chemical compound interacts significantly with the co-solvent, the pH and the temperature
  (objectives 1 to 3);
- inverting the model gave, for each candidate, settings inside the studied ranges that bring its curve
  as close to the reference as it can come, and a window of other settings that do the same; compound B
  matches to within about half the measurement noise and compound F to about once the noise (objectives
  4 and 5);
- only one direction in the four factors changes the curve, and an inversion that uses the other three
  returns settings decided by noise;
- the choice of categorical coding changed which runs the diagnostics flagged, so we compared the sum,
  reference, and cell-means codings and how each was interpreted;
- a new compound was introduced as an extra level of the categorical factor, augmenting the original
  sixty runs rather than repeating them.

The same design also supported several other analyses, including a comparison between the
least-squares analysis of variance and PLS. It also showed an interaction that no question had asked
about, between the compound and the concentration, because it had been built for a model that contains
it. Choose the design for the most flexible model, and you can then answer questions you have not yet
thought to ask.
