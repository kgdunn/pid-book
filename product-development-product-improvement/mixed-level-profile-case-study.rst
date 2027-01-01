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
interacts with the chemical compound, inverts the model, including a constrained inversion that lets
the solution leave the model plane, to read which candidate reaches the incumbent's curve and at
what settings, and closes on what it would take to bring a seventh compound into the same model.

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
    are reset at most runs, changing 44 and 42 times.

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
    :alt: Four curves of scaled prediction variance against the fraction of the design space: an I-optimal and a D-optimal design, each with 60 and with 48 runs. Each curve rises slowly and then steeply near a fraction of 1.0. Over most of the range the I-optimal design with 60 runs is the lowest and the D-optimal design with 48 runs the highest.

    Fraction-of-design-space curves. Each curve reads as the fraction of the region (horizontal)
    whose prediction variance, in units of :math:`\sigma^2`, is at or below a given level
    (vertical). The I-optimal design at 60 runs is lowest over most of the region; near the
    worst-case (right) end the D-optimal design at 60 runs edges below it, matching its higher
    G-efficiency. The D-optimal design at 48 runs is highest over almost all of the region. Only at
    the worst-predicted points near the region's edge does the I-optimal design at 48 runs rise
    steeply past it.

The purpose here is to predict and compare colour across the whole factor region, not to estimate
a single coefficient as precisely as possible, so the I-optimal criterion matches the goal, and the
sixty-run design is carried forward. The forty-eight-run designs cost twelve fewer runs but leave
only 8 residual degrees of freedom against 20, and they have a higher average and worst-case
prediction variance under both criteria: the choice between them is the usual one between budget and
precision.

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

    mean_curve = pd.concat([design.design["compound"], curves],
                           axis=1).groupby("compound").mean()
    fig = go.Figure()
    for c in compounds:
        fig.add_scatter(x=time_points, y=mean_curve.loc[c], mode="lines+markers", name=c)
    fig.update_layout(xaxis_title="time point", yaxis_title="mean absorbance")
    fig.show()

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
way for every compound. The response columns share one unit but differ in variance (the early points
carry far less variance than the plateau), and the blocks are standardized before fitting, a choice
that gives the early, low-signal points the same weight as the plateau. ``PLS(scale=True)`` does
this internally, mean-centering and scaling both the factor block and the response block to unit
variance, but we return and show predictions on the original absorbance scale, so raw ``X`` and raw
``curves`` can be passed straight in. Fitting it, and reading the scores and the
:math:`\mathbf{W}^*`/:math:`\mathbf{C}` loadings:

.. code-block:: python

    from plotly.subplots import make_subplots
    from process_improve.multivariate.methods import PLS

    pls = PLS(n_components=5, scale=True).fit(X, curves)
    # Cumulative R2Y by component
    print(", ".join(f"{v:.2f}" for v in pls.r2_cumulative_))
    # 0.77, 0.80, 0.81, 0.81, 0.81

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
:math:`R^2_Y` as each component is added: 0.77 after the first component and 0.81 after five, so one
component already
captures most of the response variation, and the ten time points move together along a single main
direction.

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

Now we can ask how the co-solvent, the pH, or the temperature moves the colour for different
compounds. Reducing each curve to its peak absorbance, the largest of its ten readings, gives a
single response. For a compound that drifts upward the peak is most often the last reading, so it
carries the late drift as well as the colour intensity. Two models are fitted to the peak: an
analysis of variance and a PLS regression, both with explicit compound-by-factor interaction terms.
The compound is written with sum-to-zero (effects) coding through ``C(compound, Sum)``, so each
compound effect is a departure from a hypothetical average compound; the formula validator accepts
the patsy contrast helper directly. F-tests on the interaction terms answer the first three
questions, and the two fits are then set side by side on the peak to show they agree.

.. _kg-joint-f-test-of-a-categorical-interaction:

.. code-block:: python

    from process_improve.experiments import analyze_experiment

    adf = design.design[["compound"] + list(cont)].copy()
    adf["compound"] = adf["compound"].astype(str)
    adf["peak"] = curves.max(axis=1).to_numpy()

    rhs = ("C(compound, Sum)*co_solvent + C(compound, Sum)*pH "
           "+ C(compound, Sum)*temperature + concentration")
    res = analyze_experiment(adf, response_column="peak", model="peak ~ " + rhs,
                             analysis_type=["anova"], coding="coded")
    print(f'{res["model_summary"]["r_squared"]:.3f}')
    # 0.987
    anova = pd.DataFrame(res["anova_table"])
    print(anova)
    for _, row in anova[anova["source"].str.contains(":")].iterrows():
        print(f"{row['source']}: F = {row['F']:.0f}, p = {row['p_value']:.0e}")
    # C(compound, Sum):co_solvent: F = 15, p = 7e-08
    # C(compound, Sum):pH: F = 28, p = 2e-11
    # C(compound, Sum):temperature: F = 15, p = 7e-08

The model explains 99% of the variation in peak colour. All three interaction terms are significant:
the compound-by-pH term is the strongest (:math:`F = 28`, :math:`p = 2 \times 10^{-11}`), then
compound-by-co-solvent and compound-by-temperature (both :math:`F = 15`), each with
:math:`p < 10^{-6}`.

.. admonition:: An interaction term is a joint test of five coefficients

    Each of those interaction terms is not a single coefficient but five. Sum-to-zero coding gives
    each of the six compounds a departure from the average, and the sixth is fixed by the other five,
    so a compound-by-factor interaction carries five free coefficients, one short of the six
    compounds. The F-test is a single joint test of all five at once: it weighs the drop in the
    residual sum of squares when the five interaction coefficients are added against the residual that
    remains, so a significant F says the compounds' slopes on that factor are not all equal, without
    pointing to which compound differs. There is no universal F cutoff: the threshold depends on the
    numerator degrees of freedom (five here), the residual degrees of freedom, and the significance
    level. All three joint tests clear it well.

These three significant interactions answer the first three questions: the process factors do act
differently across compounds, which is how the response was constructed. As the
:ref:`categorical-factor section
<DOE-categorical-factors>` noted, these interaction terms are also what make a robust operating point
reachable, a setting where the compounds give nearly the same colour.

The same interaction terms can be modelled with a PLS model, using the peak as its single response.
Building the model matrix from the formula right-hand side (dropping the intercept, since ``PLS``
centres the columns) and fitting three components, its ``beta_coefficients_`` line up against the
least-squares coefficients term by term:

.. code-block:: python

    from patsy import dmatrix

    X_int = dmatrix(rhs, adf, return_type="dataframe").drop(columns=["Intercept"])
    # 60 runs by 24 model terms
    print(X_int.shape)  # (60, 24)

    ols = analyze_experiment(adf, response_column="peak", model="peak ~ " + rhs,
                             analysis_type=["coefficients"])["coefficients"]
    se = {c["term"]: c["std_error"] for c in ols}
    ols = {c["term"]: c["coefficient"] for c in ols}

    pls_peak = PLS(n_components=3, scale=True).fit(X_int, adf[["peak"]])
    beta = pls_peak.beta_coefficients_.iloc[:, 0]

    coef = pd.DataFrame({"OLS": [ols[t] for t in X_int.columns], "PLS": beta.to_numpy(),
                         "SE": [se[t] for t in X_int.columns]},
                        index=X_int.columns).sort_values("OLS")
    gap = (coef["PLS"] - coef["OLS"]).abs()
    print(f"largest gap {gap.max():.3f}, within one SE: {int((gap <= coef['SE']).sum())} of "
          f"{len(gap)}, largest {(gap / coef['SE']).max():.1f} SE")
    # largest gap 0.049, within one SE: 12 of 24, largest 2.4 SE
    fig = go.Figure()
    fig.add_scatter(x=coef["OLS"], y=coef.index, mode="markers", name="least squares")
    fig.add_scatter(x=coef["PLS"], y=coef.index, mode="markers", name="PLS")
    fig.show()

The expanded model matrix ``X_int`` has 24 terms: the five compound contrasts, the three continuous
factors that interact with the compound, their fifteen interaction columns, and the concentration.
Three components is well short of that full rank, yet on the single peak response the PLS and
least-squares coefficients differ by at most about 0.05 across the 24 terms. The concentration
coefficient (about 0.40, it raises the peak for every compound) and the pH main effect (about
:math:`-0.20`, the average pH slope) match closely; the three-component PLS pulls several of the
compound terms toward zero, the shrinkage from describing the response with fewer directions than
the model has terms.

The five largest and five smallest least-squares coefficients, with the three-component PLS estimate
beside each and the least-squares standard error, t-statistic, and p-value (the fourteen middle terms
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
        - +0.408
        - +0.396
        - 0.011
        - +37.5
        - <0.001
    *   - ``cmpE``
        - +0.155
        - +0.204
        - 0.020
        - +10.2
        - <0.001
    *   - ``cmpD``
        - +0.127
        - +0.155
        - 0.020
        - +7.8
        - <0.001
    *   - ``cmpD:temperature``
        - +0.107
        - +0.130
        - 0.023
        - +5.8
        - <0.001
    *   - ``cmpA:pH``
        - +0.111
        - +0.129
        - 0.024
        - +5.4
        - <0.001
    *   - (14 terms omitted)
        -
        -
        -
        -
        -
    *   - ``cmpC:pH``
        - -0.127
        - -0.145
        - 0.024
        - -6.0
        - <0.001
    *   - ``co_solvent``
        - -0.152
        - -0.154
        - 0.011
        - -14.5
        - <0.001
    *   - ``cmpD:co_solvent``
        - -0.125
        - -0.156
        - 0.022
        - -6.9
        - <0.001
    *   - ``cmpD:pH``
        - -0.152
        - -0.181
        - 0.022
        - -8.0
        - <0.001
    *   - ``pH``
        - -0.211
        - -0.200
        - 0.011
        - -18.6
        - <0.001

.. figure:: ../figures/doe/colour-coefficient-comparison.png
    :align: center
    :width: 620px
    :alt: A dot plot of the 24 model coefficients for the peak colour intensity, sorted from the largest at the top to the most negative at the bottom. Each row shows the least-squares estimate as a dot with a band of one standard error, and the PLS estimate as a cross. The coefficient of the concentration is the largest, near 0.4, and that of the pH the most negative, near -0.2.

    Coefficients for the peak colour intensity from ordinary least squares and from PLS with three
    components, fitted to the same interaction model under sum coding. The bands are :math:`\pm` one
    standard error on the least-squares estimate; the PLS point falls inside the band for 12 of the
    24 terms and within two standard errors for 23 of them. Terms are sorted by the
    least-squares coefficient; the ``cmp`` prefix marks a compound's departure from the average under
    sum coding.

The PLS point falls inside the :math:`\pm` one-standard-error band for 12 of the 24 terms, and the
largest gap is 2.4 standard errors, so the low-rank shrinkage is of the same order as the estimation
uncertainty. On this single peak response the two fits agree on the sign of every term, and the
three-component PLS reports most compound terms somewhat closer to zero.

The interaction model on the full curve
---------------------------------------

When multiple correlated responses are worth modelling, fitting a separate model to each is laborious,
and it throws away the fact that the responses move together. PLS builds one model with the entire
colour profile as the response. The interaction terms just fitted to the peak are handed to PLS again,
now against all ten time points at once, so the model returns a predicted development curve rather than
a single number:

.. code-block:: python

    pls_int = PLS(n_components=5, scale=True).fit(X_int, curves)
    print(", ".join(f"{v:.2f}" for v in pls_int.r2_cumulative_))
    # 0.78, 0.86, 0.88, 0.90, 0.90

Fitted to the full curve, the interaction model's cumulative :math:`R^2_Y` rises from 0.78 at one
component to 0.90 at five, above the main-effects model's 0.81, because the compound-specific slopes on
co-solvent, pH and temperature, the interactions the analysis of variance found significant, are now in
the factor block. PLS fits these terms to all ten time points at once, returning a predicted
development curve, where the analysis of variance fitted the same terms to the single peak of each
curve.

How many components to keep is a modelling choice, guided by the in-sample :math:`R^2_Y` and the
cross-validated :math:`Q^2_Y`. The :math:`Q^2_Y` is the fraction of the response variation the model
predicts for runs it did not see: leave out each run in turn, refit, and predict the held-out curve.
``pls.cross_validate`` returns a per-response :math:`Q^2_Y`; averaged over the ten time points at
each number of components:

.. code-block:: python

    q2 = []
    for a in range(1, 6):
        fitted = PLS(n_components=a, scale=True).fit(X_int, curves)
        cv = fitted.cross_validate(X_int, curves, cv="loo")
        q2.append(float(cv["q_squared"].mean()))
    print(np.round(q2, 2))
    # [0.56 0.77 0.8  0.76 0.77]

.. list-table:: In-sample :math:`R^2_Y` and leave-one-out :math:`Q^2_Y` by component
    :widths: 22 26 26
    :header-rows: 1

    *   - Component
        - :math:`R^2_Y` (cumulative)
        - :math:`Q^2_Y` (leave-one-out)
    *   - 1
        - 0.78
        - 0.56
    *   - 2
        - 0.86
        - 0.77
    *   - 3
        - 0.88
        - 0.80
    *   - 4
        - 0.90
        - 0.76
    *   - 5
        - 0.90
        - 0.77

:math:`R^2_Y` rises with every component, as it must: each component can only reduce the residual on
the data the model is fitted to. The :math:`Q^2_Y` here should be read with caution, because this is
a designed experiment. A design places its runs to span the whole factor region, with few or no
repeats, so leaving a run out removes a location the remaining runs do not surround, and predicting
it is closer to extrapolation than to interpolation. A low :math:`Q^2_Y` then reflects the spread of
the design as much as any fault in the model. Where a design has replicate runs at some locations,
cross-validating over those replicates is informative, though still to be read with care; with a
single replicated run, as here, a modest :math:`Q^2_Y` is expected.

Read with that caution, the table still shows :math:`R^2_Y` rising to 0.90 while the :math:`Q^2_Y`
averaged over the ten time points changes little beyond the second component. Three components are
kept for the analysis that follows, the number at which that average is highest. At three components
the interaction model's :math:`R^2_Y` is 0.88.

Scores and loadings of the interaction model
--------------------------------------------

The full-curve fit above settled on three components; the score and loading plots shown before that
were for the main-effects model. Refitting the interaction model to the whole profile at three
components gives its scores and loadings for the expanded model:

.. code-block:: python

    pls_full = PLS(n_components=3, scale=True).fit(X_int, curves)
    print(", ".join(f"{v:.2f}" for v in pls_full.r2_cumulative_))
    # 0.78, 0.86, 0.88

    tscore = np.asarray(pls_full.scores_)  # X scores, one row per run
    # Correlation of concentration with the first score
    print(f"{np.corrcoef(adf['concentration'], tscore[:, 0])[0, 1]:.2f}")
    # 0.72
    wstar = pls_full.direct_weights_  # W*: the 24 model terms
    cw = pls_full.y_weights_  # C: the ten time points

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
    # colour, the other factor terms are black, and the ten time points are red.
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

The model keeps three components, the number at which the average leave-one-out :math:`Q^2_Y` above
is highest. Taken over the ten time points jointly, its :math:`R^2_Y` is 0.88. A single joint number
can hide a profile that is fitted well in some places and poorly in others, so it is worth reading
the fit one time point at a time. ``r2y_per_variable_`` gives the in-sample :math:`R^2_Y` per
response (its last column, at three components), and the leave-one-out :math:`Q^2_Y` per response
comes from ``cross_validate``:

.. code-block:: python

    # cumulative R2Y per time point, three components
    r2y = pls_full.r2y_per_variable_.iloc[:, -1]
    # leave-one-out Q2Y per point
    q2y = pls_full.cross_validate(X_int, curves, cv="loo")["q_squared"]
    print(pd.DataFrame({"R2Y": np.round(r2y, 2), "Q2Y": np.round(q2y, 2)}))
    # t0  0.11 -0.11
    # t1  0.97  0.90
    # t9  0.94  0.86

.. list-table:: :math:`R^2_Y` and leave-one-out :math:`Q^2_Y` per time point (three-component model)
    :widths: 26 18 22
    :header-rows: 1

    *   - Time point
        - :math:`R^2_Y`
        - :math:`Q^2_Y`
    *   - t0
        - 0.11
        - -0.11
    *   - t1
        - 0.97
        - 0.90
    *   - t2
        - 0.97
        - 0.89
    *   - t3
        - 0.98
        - 0.91
    *   - t4
        - 0.98
        - 0.91
    *   - t5
        - 0.99
        - 0.92
    *   - t6
        - 0.98
        - 0.91
    *   - t7
        - 0.97
        - 0.90
    *   - t8
        - 0.95
        - 0.88
    *   - t9
        - 0.94
        - 0.86

From ``t1`` onward every point is explained to between 0.94 and 0.99; only ``t0`` is low, at 0.11. At
``t0`` the colour has barely begun to form, so the absorbance is near zero and mostly measurement
noise, with little systematic variation for any factor to explain. The developed part of the curve,
which is what the study is about, is fitted well throughout; the joint 0.88 is held down by that one
near-zero point.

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

Component 2 carries 8% of the response variation. The loadings place the concentration, with the
time points, at its negative end, and the pH, the co-solvent and all five compound-by-temperature
terms at its positive end, so it carries the compound-specific slopes alongside a second share of the
amplitude.

Four compound-F runs stand apart at the lower left. Their markers differ in shape, size and fill;
what they share is the high temperature, which the encoding does not show. Under sum coding an F run
carries :math:`-1` in every compound contrast, so at the high temperature it takes :math:`-1` in all
five compound-by-temperature columns and lands at the negative end of component 2, a property of the
coding that the :ref:`coding section <profile-categorical-coding>` returns to. The run with the
largest Hotelling's :math:`T^2`, which the :ref:`diagnostics section <profile-model-diagnostics>`
discusses, is also compound F but sits inside the cloud here: most of its leverage lies on the third
component, which this plot does not show.

.. figure:: ../figures/doe/colour-pls-interaction-scores-loadings.png
    :align: center
    :width: 780px
    :alt: Two panels. Left: the PLS scores t2 against t1, one marker per run; colour shows the chromogen, shape the pH, size the concentration and fill the co-solvent. Four runs of chromogen F lie far below the other runs, with t2 between about -4 and -6. Right: the weights on component 2 against component 1 for the process factors, the compound terms and the time points; the concentration and the later time points lie at the far right, and the pH and the co-solvent at the left.

    Left: the first two PLS scores of the interaction model on the full curve, one point per run.
    Colour is the chromogen, marker shape is the pH (down triangle below the centre, circle at or
    above it), marker size is proportional to the concentration, and the marker fill marks the
    co-solvent (open, outline-only below the centre; filled at or above it), and each axis gives the
    percent of the response variance its component explains. High-concentration and low-pH runs sit
    to the right along component 1, the amplitude direction. Right: the W* weights for the 24 model
    terms and the C weights for the ten time points on the same axes. Each compound term and its
    label are coloured like its compound in the score plot, with the labels listed beside the
    cluster; the continuous-factor terms are black, and the time points are red. Concentration and
    the time points from ``t1`` onward sit together at high component 1; along component 2 the
    concentration sits opposite the pH, the co-solvent and the compound-by-temperature terms.

.. _profile-functional-route:

Modelling the curve one shape at a time
---------------------------------------

The curves can also be modelled in two steps: describe, from the curves alone, the few shapes in
which they differ, then model how much of each shape every run carries. Each shape then has an
analysis of variance of its own, which shows the terms that shape needs, and the shapes together
rebuild the predicted curve, with a band around it. PLS takes one step instead, finding directions
that are at once predictable from the factors and descriptive of the curves.

Functional principal component analysis (FPCA) describes the shapes. It smooths each run's ten
readings with a penalised spline, then finds the shape functions, the *eigenfunctions*, whose
weighted sum, added to the mean curve, rebuilds every smoothed curve; a run's weight on a shape is
its *score*.
``analyze_functional_experiment`` keeps the shapes that carry 99% of the curves' variance, and any
later one whose score the factors explain, and fits the model used so far to each score:

.. code-block:: python

    from process_improve.experiments import analyze_functional_experiment

    profile = curves.set_axis(time_points, axis=1)  # each column is the time of a reading
    run_settings = adf[["compound", *cont]]
    fda = analyze_functional_experiment(run_settings, profile, model=rhs)
    kept = fda.components.loc[fda.components["kept"], "variance_ratio"]
    print(", ".join(f"{name} {share:.1%}" for name, share in kept.items()))
    # FPC 1 97.8%, FPC 2 2.0%

The first shape is the height of the curve. The second sets the late readings against the earlier
ones: a curve scores high on it when it keeps rising after the plateau. That late drift differs by
chromogen.

The fit treats the 60 runs as independent, and the simulated curves carry no whole-plot error. For
measured split-plot data, add the ``WholePlot`` column to the settings: the function then tests the
hard-to-change factors against the whole-plot error, and resamples the runs of a whole plot together
when it builds the band.

A shape's own analysis of variance can test a term the model lacks. In the ground truth the drift
is a shape of each chromogen multiplied by the curve's height, so the concentration changes the
drift by a different amount for each chromogen: a compound-by-concentration interaction, which the
model fitted so far leaves out. Without a ground truth, a plot of each score's residuals against
the concentration, one chromogen at a time, points to the same term. Added to the model, the term is
significant on both scores, since the first shape is also non-zero over the late readings, and the
curves predicted at the 60 runs' settings come closer to the true ones, by their root-mean-square
gap in units of the measurement noise:

.. code-block:: python

    wider = rhs + " + C(compound, Sum):concentration"
    fda_wider = analyze_functional_experiment(run_settings, profile, model=wider)
    for name in ("FPC 1", "FPC 2"):  # the height score, then the drift score
        table = pd.DataFrame(fda_wider.scores[name]["anova_table"]).set_index("source")
        term = table.loc["C(compound, Sum):concentration"]
        print(f"{name}: F = {term['F']:.0f}, p = {term['p_value']:.0e}")
        # FPC 1: F = 32, p = 4e-11
        # FPC 2: F = 33, p = 3e-11

    def true_profile(r):  # the ground truth the curves were simulated from, at one run's settings
        drift, s_co, s_ph, s_tp = truth[r["compound"]]
        amp = max(1.0 + 0.35 * r["concentration"] + s_co * r["co_solvent"]
                  + s_ph * r["pH"] + s_tp * r["temperature"], 0.05)
        return amp * np.clip(ref + drift * tail, 0, None)

    true_profiles = np.vstack([true_profile(r) for _, r in run_settings.iterrows()])
    for name, fitted in [("model so far", fda), ("with the interaction", fda_wider)]:
        gap = fitted.predict(run_settings, random_state=1)["curve"].to_numpy() - true_profiles
        print(f"{name}: {np.sqrt(np.mean(gap ** 2)) / noise_sd:.2f}")
        # model so far: 0.87
        # with the interaction: 0.48

The gap is largest for the chromogens whose drift is furthest from the average of the six: F, which
drifts down, and E and D, which drift up the most. For chromogen D at high concentration, with the
other factors centred, the curve predicted without the interaction ends more than twice the
measurement noise below the true one, and its 95% band is three times as wide there:

.. code-block:: python

    at = pd.DataFrame([{"compound": "D", "concentration": 1.0, "co_solvent": 0.0, "pH": 0.0,
                        "temperature": 0.0}])
    true_d = true_profile(at.iloc[0])
    fig = make_subplots(rows=1, cols=2, subplot_titles=("shapes", "chromogen D, high concentration"))
    for name, shape in fda.fpca.eigenfunctions_.iloc[:, :2].items():
        fig.add_scatter(x=time_points, y=shape, mode="lines+markers", name=name, row=1, col=1)
    fig.add_scatter(x=time_points, y=true_d, mode="lines+markers", name="true curve", row=1, col=2)
    for name, fitted in [("model so far", fda), ("with the interaction", fda_wider)]:
        band = fitted.predict(at, random_state=1)
        curve, high, low = (band[key].iloc[0] for key in ("curve", "pointwise_high", "pointwise_low"))
        end, half = curve.iloc[-1] - true_d[-1], high.iloc[-1] - curve.iloc[-1]
        print(f"{name}: ends {end:+.3f}, band +/- {half:.3f}")
        # model so far: ends -0.068, band +/- 0.063
        # with the interaction: ends +0.001, band +/- 0.021
        fig.add_scatter(x=time_points, y=curve, mode="lines", name=name, row=1, col=2)
        fig.add_scatter(x=time_points, y=high, mode="lines", line=dict(width=0), showlegend=False,
                        row=1, col=2)
        fig.add_scatter(x=time_points, y=low, mode="lines", line=dict(width=0), fill="tonexty",
                        name=f"95% band, {name}", row=1, col=2)
    fig.show()

.. figure:: ../figures/doe/colour-fpca-shapes-and-bands.png
    :align: center
    :width: 780px
    :alt: colour-fpca-shapes-and-bands.py

    Left: the two shapes the 60 runs' curves differ in, each with its share of the curves' variance
    in square brackets: the height of the curve and the late drift. Right: chromogen D at high
    concentration, the other factors centred. Without the compound-by-concentration term the
    predicted curve (dashed) falls below the true curve from the fifth time point on, and its 95%
    band (shaded) widens over the late time points; with the term, the predicted curve lies on the
    true one from the third time point on.

The band shows how much the fitted curve would move with new noise. It does not allow for a term the
model lacks: without the interaction, the true curve of chromogen D ends outside the band.

The sections that follow keep the model fitted so far, without the compound-by-concentration term.

.. _profile-model-diagnostics:

Model diagnostics: SPE and Hotelling's T2
-----------------------------------------

Before the model is used to answer the fourth question, it is worth checking where its own runs sit
relative to it. Two diagnostics summarise that. Hotelling's :math:`T^2` measures how far a run lies
from the centre *within* the model plane, scaled by the score spread. The squared prediction error
(SPE) is computed on the model matrix, not on the curve: it is the square root of the summed squared
residual between a run's row of the standardised model matrix (the 24 columns of ``X_int``, after
the centring and scaling that ``scale=True`` applies) and the reconstruction of that row from the
run's three scores and the X-loadings, which is what ``spe_`` returns. It measures the part of the
row that lies *off* the plane, in the 21 directions the three components do not span, so the SPE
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
    # SPE 1.6, T2 0.06

    t2 = pls_full.hotellings_t2_.iloc[:, -1]  # per-run T2 at three components
    spe = pls_full.spe_.iloc[:, -1]  # per-run SPE at three components
    # the limit for the runs the model was fitted to
    t2_limit = pls_full.hotellings_t2_limit(judged_rows="fitted")
    spe_limit = pls_full.spe_limit()
    print(f"limits: T2 {t2_limit:.1f}, SPE {spe_limit:.1f}")
    # limits: T2 7.5, SPE 6.2
    flagged = design.design["compound"][((t2 > t2_limit) | (spe > spe_limit)).to_numpy()]
    print(int((t2 > t2_limit).sum()), int((spe > spe_limit).sum()), sorted(set(flagged)),
          f"{t2.max():.1f}")  # runs over T2, over SPE, their compounds, largest T2
    # 6 3 ['F'] 20.2
    # fraction of the standardised model matrix that the three components reproduce
    print(f"{1 - float((spe ** 2).sum()) / ((len(X_int) - 1) * X_int.shape[1]):.2f}")
    # 0.29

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

The goal's SPE is 1.6 and its :math:`T^2` is 0.06, both well inside the 95% limits of 6.2 and 7.5
drawn for the runs, and the :math:`T^2` limit for a new row such as the goal is wider still. Its
coded settings are all zero, the centre of the studied region, so the model's prediction there can
be used as an inversion target.

The three components reproduce 29% of the standardised model matrix: the columns of a designed model
matrix are close to orthogonal, so three directions cannot summarise them and most of every row is
residual. The SPE and :math:`T^2` here therefore show how the coding places a row relative to the
three components; whether a setting lies inside the studied region is read from its coded settings.

Most of the sixty runs also fall inside both limits. The exceptions, six beyond the
:math:`T^2` limit (the largest at 20) and three beyond the SPE limit, are all compound F. Those
outliers are, somewhat surprisingly, mostly a property of the sum-based coding used for the compound,
not of F particularly. The :ref:`next section <profile-categorical-coding>` writes the same model in
three different ways and shows the outliers move from F to another level, or shrink to a few runs
just past the :math:`T^2` limit, as the coding changes. No matter which coding is used, we find
compound A projects to a low-leverage, well-reconstructed point (its :math:`T^2` stays below 0.6 and
its SPE between 1.0 and 2.3).

.. figure:: ../figures/doe/colour-pls-t2-spe.png
    :align: center
    :width: 680px
    :alt: A scatter plot of SPE against Hotelling's T2 for the sixty runs, with dashed limits at a T2 of 7.5 and an SPE of 6.2. Most runs lie in the lower-left rectangle, inside both limits; every run beyond a limit has the colour of chromogen F. A star near the lower-left corner marks the goal.

    Hotelling's :math:`T^2` against SPE for the sixty runs, with the 95% limits as dashed lines. Each
    run carries the same encoding as the interaction score plot (colour = chromogen, shape = pH, size
    = concentration, open/filled = co-solvent), so the same run can be tracked across the two figures.
    A run in the lower-left rectangle is within both limits. Every run past a limit is compound F,
    mostly a consequence of F being the omitted sum-coding level rather than a fault in those runs. The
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

The interaction model here keeps three of a possible twenty-four components, well below full rank, so
the coding has an effect. Its cumulative :math:`R^2_Y` at three components is 0.88 under sum coding
and 0.90 under both treatment and cell-means coding (printed by the block below): the same model
space, but a rank-three truncation keeps a different part of it in each case.

The clearest place to see the effect is the leverage diagnostic. Refitting the three-component model
under each coding and reading Hotelling's :math:`T^2` per run:

.. code-block:: python

    rhs_sum = rhs  # C(compound, Sum)*... from earlier
    rhs_trt = rhs.replace("Sum", "Treatment")
    rhs_cell = ("0 + C(compound)*co_solvent + C(compound)*pH "
                "+ C(compound)*temperature + concentration")

    def fit_coding(formula, order=("A", "B", "C", "D", "E", "F")):
        frame = adf.copy()
        frame["compound"] = pd.Categorical(frame["compound"].astype(str),
                                           categories=list(order))
        mat = dmatrix(formula, frame, return_type="dataframe")
        X = mat.drop(columns=["Intercept"], errors="ignore")
        return PLS(n_components=3, scale=True).fit(X, curves), mat.design_info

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
        # sum, F omitted: R2Y 0.88, 6 over, max 20.2, goal T2 0.06, SPE 1.6
        # sum, A omitted: R2Y 0.88, 6 over, max 17.8, goal T2 3.47, SPE 1.8
        # treatment, A reference: R2Y 0.90, 3 over, max 8.6, goal T2 0.02, SPE 1.0
        # cell-means: R2Y 0.90, 2 over, max 8.5, goal T2 0.56, SPE 2.3
    fig.show()

Under sum coding with F omitted, the six runs past the 95% :math:`T^2` limit of 7.5 are all compound
F, and the largest reaches 20. Omit A instead, by reversing the level order, and the six flagged runs
become compound A, at a :math:`T^2` up to 18, while F now sits inside. Under treatment or cell-means
coding, where no level is written at the far corner of the contrast space, three runs and two runs
respectively pass the limit, none by much: the largest :math:`T^2` is 8.6. A few runs just past a
95% limit is what that limit allows among sixty. The omitted level's runs carry :math:`-1` in every sum contrast,
which places them at the :math:`(-1, \ldots, -1)` corner of the contrast space; ``scale=True`` puts
the contrasts on a common scale, so those runs sit farthest from the centre and take the highest
leverage. That effect belongs to the parameterization and moves with whichever level is omitted. This
is why the diagnostics flagged F so strongly: not because of its chemical features, but because of
the coding choice.

.. figure:: ../figures/doe/colour-coding-diagnostics.png
    :align: center
    :width: 760px
    :alt: Four panels of Hotelling's T2 by chromogen, one panel per coding, each with a dashed limit at 7.5. Sum coding with F omitted: six runs of F are over the limit. Sum coding with A omitted: six runs of A. Treatment coding with A as the reference: three runs, of C and F. Cell-means coding: two runs of C.

    Hotelling's :math:`T^2` for each run at three components, under four codings of the same
    interaction model. The dashed line is the 95% limit for the runs the model was fitted to (7.5).
    The runs far over the limit follow the omitted sum-coding level, F when F is dropped and A when
    A is dropped; treatment and cell-means coding, which place no level at the far corner of the
    contrast space, leave three and two runs just over it. The high
    leverage of the omitted level is a property of the coding, not of the chemistry.

Two things do not move with the coding. The interaction F-tests and the full-rank least-squares
fitted values are the same under all three, because they use the whole column space; the
coefficients differ, as coordinates in different bases. And the goal projection stays inside both
limits under all three: in none of them is A the level that sum coding carries as :math:`-1` in
every contrast, so compound A at the centre point keeps its :math:`T^2` below 0.6 and its SPE
between 1.0 and 2.3, as the block above prints. (Omit A instead, as the second panel does, and A's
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

What else depends on the coding is any reading taken from the truncated score, including the model
inversion in the next section, where the reachable set of candidates changes with the coding.

Which compound matches the reference
------------------------------------

The six compounds develop colour differently, and the goal is to compensate with the four continuous
factors so that each one reproduces compound A's output. With degrees of freedom to spare, many
settings could do this.

One theme runs through this book: do not search for them by trial and error. The systematic
alternative is model inversion, running the model backwards from the desired output (the goal) to the
input factors that produce it.

The :ref:`product-development section <LVM_model_inversion_example>` sets this out for a PCA model,
using the loadings to map a target score to a recipe; here the same idea is applied to the PLS
interaction model, with the compound held fixed and the continuous factors as the manipulated
variables. The starting point for the method is Jaeckle and MacGregor's 1998 paper on `product design
through multivariate statistical analysis of process data
<https://literature.learnche.org/item/61/product-design-through-multivariate-statistical-analysis-of-process-data>`__.

There is one nuance though. We do not go backwards from the ten-dimensional raw output; those ten time
points are not ten independent specifications. As Jaeckle and MacGregor (1998) put it, the correlation
among the outputs has to be respected: a latent-variable model turns the correlated outputs into a
smaller set of independent directions, and the number of significant components is the number of
quality dimensions that can be specified independently. So we invert in the latent-variable space:
find the goal as a three-dimensional vector in the score space (three components, and PLS constructs
these score directions to be orthogonal). Three independent targets against four continuous factors,
so the match is solvable with one free direction to spare.

The forward map is ``pls_full.transform(X)``: it standardizes the model-matrix row and multiplies by
the direct weights :math:`\mathbf{W}^*`. Holding the compound fixed makes this map *affine* in the
four continuous factors, a linear map plus a constant offset. With the compound fixed, its contrast
columns become constants and its interaction columns become constants times a continuous factor, so
the score is :math:`\mathbf{t} = \mathbf{A}\mathbf{x} + \mathbf{b}`: a matrix :math:`\mathbf{A}` times
the four coded factors :math:`\mathbf{x}`, plus an offset :math:`\mathbf{b}`, with no factor squared.
Matching the three-component goal score is then a small linear system, :math:`\mathbf{A}\mathbf{x}`
equal to the goal score minus :math:`\mathbf{b}`: three equations in four unknowns, solved in one
step. The code builds :math:`\mathbf{A}` and :math:`\mathbf{b}` without algebra, by reading the score
at the centre (which gives the offset :math:`\mathbf{b}`) and along each continuous factor in turn
(each unit step gives one column of :math:`\mathbf{A}`). Four factors against three components leaves
one free direction, the operating window; the least-squares solution is the minimum adjustment from
the nominal centre.

.. code-block:: python

    t_goal = pls_full.transform(goal_x).to_numpy().ravel()

    def compensate(compound):
        base = pls_full.transform(encode(compound, 0, 0, 0, 0)).to_numpy().ravel()
        step = np.column_stack([
            pls_full.transform(encode(compound, *[float(k == j) for k in range(4)]))
            .to_numpy().ravel() - base
            for j in range(4)])
        coded, *_ = np.linalg.lstsq(step, t_goal - base, rcond=None)
        return coded  # coded [concentration, co_solvent, pH, temperature]

    for c in ["B", "C", "D", "E", "F"]:
        print(c, np.round(compensate(c), 2))
        # B [-0.   -0.47  0.47 -0.1 ]
        # C [ 0.45 -0.62  1.13 -0.2 ]
        # D [ 1.49  1.44  0.84 -0.28]
        # E [ 0.61 -0.76  3.06 -0.15]
        # F [ 0.27 -2.06  1.47 -0.6 ]

Converting each coded setting to real units gives the recipe that the score match proposes for each
candidate. Because the response here is simulated, each recipe can
also be run back through the true simulator to measure how close it actually gets, reported as a
root-mean-square error on the developed curve (``t1`` onward, since ``t0`` is noise) alongside the best
attainable match, the closest any amplitude of that compound's fixed shape can reach (the
:ref:`ground-truth check <profile-ground-truth-check>` below sets this out). The first two rows give
the low and high level of each factor:

.. list-table:: Score-match settings for the reference goal (chromogen A at centre)
    :widths: 18 15 15 10 15 15 15
    :header-rows: 1

    *   - Chromogen
        - Concentration (µmol/L)
        - Co-solvent (% v/v)
        - pH
        - Temperature (°C)
        - Best match RMSE (t1-t9)
        - Validated RMSE (t1-t9)
    *   - Low level
        - 2
        - 5
        - 4.0
        - 15
        -
        -
    *   - High level
        - 8
        - 25
        - 7.0
        - 35
        -
        -
    *   - A (reference)
        - 5.0
        - 15.0
        - 5.5
        - 25.0
        - 0
        - 0
    *   - B
        - 5.0
        - 10.3
        - 6.2
        - 24.0
        - 0.015
        - 0.017
    *   - C
        - 6.4
        - 8.8
        - 7.2
        - 23.0
        - 0.058
        - 0.063
    *   - D
        - 9.5
        - 29.4
        - 6.8
        - 22.2
        - 0.083
        - 0.083
    *   - E
        - 6.8
        - 7.4
        - 10.1
        - 23.5
        - 0.095
        - 0.205
    *   - F
        - 5.8
        - -5.6
        - 7.7
        - 19.0
        - 0.033
        - 0.086

Chromogen B stays inside the ranges, with less co-solvent and a higher pH than the centre. Chromogen
C needs a pH just above the studied high level, D a higher concentration and more co-solvent than
the study used, and E a pH of 10.1, far above the window. F needs a pH above the high level and a
co-solvent fraction below zero, which cannot be made up. This table is the inversion read under sum
coding. Because the three-component score is coding-dependent, as the :ref:`coding section
<profile-categorical-coding>` showed, so is the reachable set, and the paragraphs below repeat the
inversion under the other codings and under a reading that does not depend on the coding at all. The
validated column shows the score-match recipe reaching its low-rank target but not always the best
attainable match (E at 0.205 against 0.095, F at 0.086 against 0.033); the coding-invariant curve
match below closes most of that gap.

.. figure:: ../figures/doe/colour-pls-inversion.png
    :align: center
    :width: 720px
    :alt: A dot plot with one row per factor (concentration, co-solvent, pH and temperature) and one dot per chromogen, B to F, on a coded scale where a shaded band from -1 to +1 is the studied range. All the temperature settings are inside the band. Outlined dots mark the settings outside it: D for the concentration; D and F for the co-solvent; and C, E and F for the pH.

    The inverted continuous-factor settings that place each candidate on the three-component score
    of the reference goal, in coded units, one row per factor, with light dashed separators between
    the rows. The shaded band between the dashed lines at :math:`-1` and :math:`+1` is the studied
    range. Only B is reachable within the ranges; C needs a pH just above the studied window, D a
    higher concentration and co-solvent, E a pH far above the window, and F a lower co-solvent and a
    higher pH. A setting outside the window is marked with a heavy outline.

The compensation figure shows the coded settings directly; a Plotly version, with the studied range
shaded and light separators between the factor rows:

.. code-block:: python

    factor_names = ["concentration", "co_solvent", "pH", "temperature"]
    coded = pd.DataFrame({c: compensate(c) for c in ["B", "C", "D", "E", "F"]},
                         index=factor_names)

    fig = go.Figure()
    fig.add_vrect(x0=-1, x1=1, fillcolor="#e8eef5", line_width=0)
    for ysep in (0.5, 1.5, 2.5):  # separate each factor into its own lane
        fig.add_hline(y=ysep, line=dict(color="#cccccc", dash="dash", width=0.7))
    for c in coded.columns:
        fig.add_scatter(x=coded[c], y=factor_names, mode="markers", name=c)
    fig.update_layout(xaxis_title="coded setting to match the goal (0 = nominal centre)")
    fig.show()

Inversion is non-unique, and this reports one member of the operating window, the smallest move from
the nominal centre. A subject-matter expert might spend the free direction differently, for instance
holding one factor fixed and solving for the rest, as the :ref:`product-development worked example
<LVM_model_inversion_example>` does with a fixed hardness, or as we do :ref:`later, when we introduce
constraints <profile-constrained-inversion>`. That freedom is a property of the score match under any
coding; the reachable set, in contrast, moves with the coding.

Repeating the score match under treatment and cell-means coding gives a different recipe each time,
and the reachable set moves with it. Under sum coding only B is inside the ranges; under treatment
coding B and C are, and under cell-means coding only F is. No candidate is reachable under every
coding, D and E are reachable under none, and B, C and F move in and out. The three codings answer the
same question about the same data and return three different recipes.

.. figure:: ../figures/doe/colour-coding-inversion.png
    :align: center
    :width: 720px
    :alt: A table with one row per chromogen, B to F, and one column per way of posing the inversion: a score match with sum coding, with treatment coding and with cell-means coding, and a curve match. Each cell either says within range or lists the factors that leave the studied range and by how much. Four of the twenty cells say within range, and none of those is in the curve-match column.

    For each candidate and each way of posing the inversion, whether the recipe stays within the
    studied ranges or, where it does not, which factors leave the window and by how much (in real
    units, with the crossed bound in brackets). The first three columns match the three-component
    score, one per coding, and give three different recipes; the fourth matches the predicted
    ten-point curve at full rank, the same under any coding, and places every candidate outside the
    ranges, B by the smallest step. A modest step outside the coded box is an extrapolation, so a
    crossed bound is a flag that calls for a confirmation run.

A reading that does not depend on the coding matches the model's **predicted** ten-point curve rather
than the score, built from the measured runs, so no ground truth is needed here (the ground truth
enters only in the validation below). Matching all ten points is over-determined against the four
factors, which is exactly why the inversion above worked in the reduced three-component score; the
trade is that the predicted curve, unlike the score, does not depend on the coding, so its
least-squares closest match gives a coding-invariant reading. This step does not use the
three-component PLS model: the code fits the same model matrix to the ten time points by ordinary
least squares, one regression per time point, which at full rank is also what PLS with all of its
components returns:

.. code-block:: python

    info_full = dmatrix(rhs, adf, return_type="dataframe")  # keep the intercept: full rank
    beta = np.linalg.lstsq(info_full.to_numpy(), curves.to_numpy(), rcond=None)[0]

    def curve_of(compound, coded):
        row = pd.DataFrame({"compound": [compound], "concentration": [coded[0]],
                            "co_solvent": [coded[1]], "pH": [coded[2]],
                            "temperature": [coded[3]]})
        x = build_design_matrices([info_full.design_info], row, return_type="dataframe")[0]
        return x.to_numpy().ravel() @ beta

    y_goal = curve_of("A", [0, 0, 0, 0])

    def curve_match(compound):
        y0 = curve_of(compound, [0, 0, 0, 0])
        step = np.column_stack([
            curve_of(compound, [float(k == j) for k in range(4)]) - y0 for j in range(4)])
        coded, *_ = np.linalg.lstsq(step, y_goal - y0, rcond=None)
        return coded  # coded [concentration, co_solvent, pH, temperature]

    for c in ["B", "C", "D", "E", "F"]:
        print(c, np.round(curve_match(c), 2))
        # B [-0.27 -1.22  0.51  1.06]
        # C [ 2.45  2.4   0.64 -2.18]
        # D [ 3.69  1.61  2.37 -1.74]
        # E [-0.66  3.04 -2.23  3.41]
        # F [ 1.11 -1.18  1.45  2.41]

The curve match places every candidate outside the studied box; the grid above gives each factor and
the bound it crosses. A modest step outside is an extrapolation: the prediction variance is larger
there and the model form is untested, so such a setting needs a confirmation run. B steps out the
least, to a co-solvent of 2.8% v/v and a temperature of 35.6 °C (coded :math:`-1.22` and 1.06). F
needs all four factors outside, the temperature farthest, at 49 °C (coded 2.41). Other settings land
farther out, D at a concentration of 16.1 µmol/L (coded 3.69) and E at a temperature of 59 °C (coded
3.41). Whether a setting is worth using is separate from whether it sits in the box, and is checked
below against the ground truth. The score match and curve match ask different things: the
three-component score is a low-rank summary several candidates reach with small moves, while the
full curve asks for the whole profile, which the factors mostly cannot give, since they move
amplitude while the compounds differ in late-time shape. Shape, not amplitude, is the binding
constraint, and the :ref:`ground-truth check <profile-ground-truth-check>` below ranks the
candidates by it: B is closest to the reference, then F.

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

The efficient route is to augment the existing design rather than start again. The number of new
runs follows from how many terms G brings. The model gives each compound its own mean and its own
slopes on co-solvent, pH and temperature, while the concentration slope is shared across compounds.
So in the interaction model G carries four terms of its own: a mean and three interaction slopes.
That count rests on the shared concentration slope, an assumption of the model that this study does
not test. Four terms need at least four runs of G, placed so co-solvent, pH and temperature are not
confounded (a four-run resolution-III fraction in the three factors, with concentration held at the
centre since its slope is borrowed). Four runs estimate the four terms and leave nothing over to
check them; six to eight give two to four residual degrees of freedom to test the fit. Showing
curvature would also need centre runs.

Those runs have to use G. None of the sixty existing runs did, so G's own mean and slopes cannot be
read from them. What the sixty runs still provide is the shared concentration slope and a pooled
estimate of the measurement error, and G borrows both: the shared slope carries over, and the pooled
error tightens the tests on G's four terms from only a handful of runs. Holding the sixty runs fixed
and adding a small G block is the ``fixed_runs`` (prior) path of the optimal-design construction: the
new runs are placed to estimate G's terms with the least added variance, given what the sixty already
cover. Under cell-means or treatment coding the sixty runs enter the refit unchanged; under sum coding
the matrix is re-referenced first.

To see what the extra runs buy, hold the sixty runs fixed and add a G block of two sizes, the four-run
minimum and the eight-run full factorial, then score each augmented design against the seven-level
interaction model:

.. code-block:: python

    import itertools

    base = design.design[["compound"] + list(cont)].astype({"compound": str})
    # four-run resolution-III fraction
    res3 = [(-1, -1, 1), (1, -1, -1), (-1, 1, -1), (1, 1, 1)]
    full = list(itertools.product([-1, 1], repeat=3))  # eight-run full factorial (2**3)

    def g_block(rows):  # compound G at the centre concentration
        return pd.DataFrame([{"compound": "G", "concentration": 0.0,
                              "co_solvent": a, "pH": b, "temperature": c}
                             for a, b, c in rows])

    # the compound as a plain factor, so that categorical_coding sets its coding
    rhs_plain = rhs.replace("C(compound, Sum)", "compound")
    # base has no G: patsy fits the six-level model
    for label, block in [("base", base.iloc[:0]),
                         ("+4", g_block(res3)), ("+8", g_block(full))]:
        aug = pd.concat([base, block], ignore_index=True)
        m = evaluate_design(aug, model=rhs_plain,
                            metric=["d_efficiency", "average_prediction_variance",
                                    "g_efficiency", "fds"],
                            categorical_coding="orthogonal")
        q = m["fds"]["quantiles"]
        print(label, len(aug), round(m["d_efficiency"], 1),
              f"{m['average_prediction_variance']:.3g}",
              round(m["g_efficiency"], 1), round(q["0.5"], 2), round(q["1"], 2))
    # base 60 75.1 0.258 56.3 0.25 0.74
    # +4   64 74.9 0.294 44.3 0.27 1.02
    # +8   68 77.6 0.258 57.6 0.25 0.74

.. list-table:: Design quality before and after adding compound G (interaction model)
    :widths: 30 16 16 16
    :header-rows: 1

    *   - Criterion
        - Base (60, A-F)
        - 60 + 4 G (64)
        - 60 + 8 G (68)
    *   - :math:`\uparrow` D-efficiency
        - 75.1
        - 74.9
        - 77.6
    *   - :math:`\downarrow` Average prediction variance
        - 0.258
        - 0.294
        - 0.258
    *   - :math:`\uparrow` G-efficiency
        - 56.3
        - 44.3
        - 57.6
    *   - :math:`\downarrow` FDS median
        - 0.25
        - 0.27
        - 0.25
    *   - :math:`\downarrow` FDS max
        - 0.74
        - 1.02
        - 0.74

The base column scores the six-level interaction model (24 terms); with no G runs it cannot estimate
the seven-level model at all, so G runs must be added; the sixty runs are kept because they already
estimate the other terms and the error variance. The +4 and +8
columns score that seven-level model (28 terms), so the base and augmented columns carry a different
number of parameters and are not directly comparable.

The D-efficiency row has the compound in :ref:`orthogonal coding <DOE-orthogonal-coding>`, as in the
design scoring at the start, and its :math:`1/p` root allows for the number of terms: the four-run
block leaves it nearly unchanged and the eight-run block raises it. It is worth recalling what the
two criteria measure. D-optimality maximizes the information determinant
:math:`|\mathbf{X}^T\mathbf{X}|`, which sharpens the coefficient estimates; I-optimality minimizes
the prediction variance averaged over the factor region. The aim here is to predict the
colour-development curve across that region, not to pin down coefficients as precisely as possible,
so the average prediction variance is the row to watch.

The eight-run block gives a lower average prediction variance than the four-run block (0.258 against
0.294); it also lowers the worst-case prediction variance (FDS max 0.74 against 1.02) and buys
residual degrees of freedom to check G's fit. These numbers use the interaction model throughout, so
they are not comparable to the quadratic-model scores of the six-level design; the four-run count
itself is a property of the smaller interaction model.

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
against it directly: take each candidate's settings, in real units and including those outside the
box, put them back through the ground-truth curve, and measure how far the result sits from the
reference profile on the developed part (``t1`` onward, since ``t0`` is near-zero noise).

.. code-block:: python

    def true_curve(compound, coded):  # the ground truth defined earlier
        drift, s_co, s_ph, s_tp = truth[compound]
        amp = max(1.0 + 0.35 * coded[0] + s_co * coded[1] + s_ph * coded[2]
                  + s_tp * coded[3], 0.05)
        return amp * np.clip(ref + drift * tail, 0, None)

    goal_curve = true_curve("A", [0, 0, 0, 0])  # the reference profile to reproduce
    noise = 0.03  # measurement-noise standard deviation

    for c in ["B", "C", "D", "E", "F"]:
        got = true_curve(c, curve_match(c))  # curve_match(c) from the block above
        # developed curve, t1 onward
        rmse = float(np.sqrt(np.mean((got[1:] - goal_curve[1:]) ** 2)))
        print(c, round(rmse, 3), round(rmse / noise, 1))
        # B 0.017 0.6
        # C 0.061 2.0
        # D 0.101 3.4
        # E 0.103 3.4
        # F 0.046 1.5

The continuous factors move only the amplitude, so the closest any setting can bring a candidate to
the reference is set by that candidate's fixed shape, its late-time drift. The best attainable
match, the smallest root-mean-square deviation from the reference reachable at any amplitude, orders
the candidates by drift:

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

Running the curve-match settings through the ground truth reaches close to that best attainable match
for the near candidates: B lands at 0.017, F at 0.046, and C at 0.061, within roughly half, one and a
half, and two times the measurement noise. D and E stay at 2.8 times the noise or worse whatever the
factors are set to, inside the box or outside it, because their shape gap is too large for amplitude to
close.

.. figure:: ../figures/doe/colour-inversion-validation.png
    :align: center
    :width: 780px
    :alt: Two panels. Left: absorbance against time point for the reference curve of chromogen A and the closest curve of each candidate; the curves cross near time point 6 and fan out after it. Right: the emulation error of each candidate, as an RMSE, with vertical lines at one and at two times the noise; B has the lowest error and is the only candidate below one times the noise, followed by F, C, D and E.

    Left: the reference curve (chromogen A at the centre point) with the closest emulation each
    candidate can reach, the best amplitude for its fixed shape. The candidates track the reference
    early and separate at the tail, by their late-time drift. Right: the emulation error against the
    measurement-noise scale, each candidate's best attainable match (open marker) and what the
    coding-invariant curve-match inversion reaches when its real-unit settings are put through the
    ground truth (filled marker), ordered by drift. B lands within about half a noise standard
    deviation of the reference and F about one and a half, C about two; D and E no closer than
    2.8 times the noise.

The developed part of the curve makes the accuracy plainer. Dropping the first time point, where
every curve is near zero, and tightening the vertical axis to the plotted range (so it does not start
at zero) shows the closest curve each candidate could give at any amplitude, computed from the
generating model, against the reference at the scale of the differences that remain:

.. code-block:: python

    def best_emulation(compound):  # best amplitude for the compound's shape
        # truth[c][0] is the drift
        shape = np.clip(ref + truth[compound][0] * tail, 0, None)
        # fit on t1 onward
        return float(shape[1:] @ goal_curve[1:] / (shape[1:] @ shape[1:])) * shape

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

The curve match comes within 0.02 absorbance units of each candidate's best attainable match and
recovers the drift ordering B, F, C, D, E. The score match, whose validated errors order the
candidates B, C, D, F, E, does not.

.. _profile-constrained-inversion:

One variant of the inversion is worth trying. The score match above fixes the three scores and
leaves the SPE free; the curve match constrains neither :math:`T^2` nor the SPE. `Muteki and
MacGregor (2007)
<https://literature.learnche.org/item/170/sequential-design-of-mixture-experiments-for-the-development-of-new-products>`__
pose the inversion as a constrained optimization: minimize the distance to the target subject to a
bound on Hotelling's :math:`T^2`, with the SPE held close to zero so that the solution stays on the
model plane. Their objective drives the latent score to the target. The variant here drives the
predicted curve, and lets both :math:`T^2` and the SPE rise to their 95% limits, so the solution may
leave the model plane. It does not bring any candidate below its best attainable match, which no
setting can do, since that match is the smallest deviation over every amplitude of the candidate's
shape:

.. code-block:: python

    from scipy.optimize import minimize

    # an inverted point is a new row, so it is held below the limit for new rows
    t2_lim, spe_lim = pls_full.hotellings_t2_limit(judged_rows="new"), pls_full.spe_limit()

    def t2_spe(compound, coded):  # 3-component diagnostics of an inverted point
        d = pls_full.diagnose(encode(compound, *coded))
        return float(d.cumulative_hotellings_t2.iloc[0, -1]), float(d.spe.iloc[0])

    # constrained inversion after Muteki and MacGregor (2007), with the SPE bound relaxed
    def relaxed_inversion(compound):
        objective = lambda c: float(np.sum((y_goal - curve_of(compound, c)) ** 2))
        limits = [{"type": "ineq", "fun": lambda c: t2_lim - t2_spe(compound, c)[0]},
                  {"type": "ineq", "fun": lambda c: spe_lim - t2_spe(compound, c)[1]}]
        return minimize(objective, np.zeros(4), method="SLSQP", constraints=limits).x

    for c in ["B", "C", "D", "E", "F"]:
        settings = relaxed_inversion(c)
        # t1 onward
        rmse = np.sqrt(np.mean((true_curve(c, settings)[1:] - goal_curve[1:]) ** 2))
        print(c, round(float(rmse), 3))
        # B 0.015
        # C 0.06
        # D 0.088
        # E 0.098
        # F 0.041

Each relaxed solution lands at or above its candidate's best attainable match (B at 0.015 and D at
0.088, against best matches of 0.015 and 0.083). For compounds C, D, E and F the SPE rises to the 6.2
limit and the settings leave the studied ranges; compound B's solution stays inside both limits and
inside the studied ranges. Pinning the two hard-to-change factors, temperature and co-solvent, at the
centre and re-optimizing over concentration and pH alone also leaves every candidate at or above its
best attainable match.
The off-plane freedom the continuous factors reach is amplitude, not shape, so it cannot close a
compound's late-time drift: the closest attainable curve stays the projection of the target onto the
model plane, which is what Muteki and MacGregor state for a target that cannot be reached.

Read together, the answer to which compound matches the reference is not one candidate but a graded
ranking that depends on how the question is posed. The score match returns a binary reachable set that
changes with the coding and with where the studied box is drawn, a statement about a low-rank
projection. The curve match, checked against the ground truth, gives the reading that holds: the
candidates line up by their fixed curve shape, B closest and F next, then C, with D and E not
reproducible however the factors are set. F is not singled out; it sits second behind B, the
order of the known late-time drift.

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
temperature and co-solvent are closer to each other, and their two F-tests tie at 15. The recovered
coefficients are departures from the average compound rather than the raw slopes, so they do not
equal the table entries term for term, but their signs and relative sizes track it. They are also
coefficients of the peak, which is the amplitude multiplied by the largest value of the compound's
shape (1 plus the drift for a compound that drifts upward): that factor scales every slope, and it
gives the compounds different mean peaks although the generating amplitude has no compound main
effect.

A single design, several questions
----------------------------------

One run of ``generate_design`` produced a sixty-run split-plot design over a six-level categorical
factor and four continuous factors, scored for prediction variance with ``evaluate_design``, and the
ten-point response was modelled with ``PLS`` and reduced to interaction tests with
``analyze_experiment``, all through the library's documented public interface. The chapter's own code
built the indicator columns for the compound, the model matrices, the model inversions and the
augmentation block, with pandas, patsy, NumPy and SciPy.

The study answered several questions from a single design:

- the chemical compound interacts significantly with the co-solvent, the pH and the temperature
  (objectives 1 to 3);
- the process for inverting the model to achieve a desired colour curve was shown; since we also had
  the known ground truth, we could verify the result, with compound B matching to within about half
  the measurement noise and compound F to about one and a half times it (objectives 4 and 5);
- the choice of categorical coding changed which candidates the low-rank score match declared
  reachable, so we compared the sum, reference, and cell-means codings and how each was interpreted;
- a new compound was introduced as an extra level of the categorical factor, augmenting the original
  sixty runs rather than repeating them.

The same design also supported several other analyses, including a comparison between the
least-squares analysis of variance and PLS. Choose the design for the most flexible model, and you can
then answer questions you have not yet thought to ask.
