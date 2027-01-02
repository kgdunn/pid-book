.. _APPS_batch_case_dupont:

Learning from batch trajectories: the DuPont polymerization reactor
=====================================================================

.. index::
	single: batch data; DuPont polymerization case study
	pair: batch PCA; outlier diagnosis
	pair: contribution plots; batch trajectories
	single: observability; batch data

This is the first of three case studies on batch data. A principal component model of the
trajectories finds which batches differ from the rest, names the variables and the times at
which they differ, and shows what such a model cannot detect. The page closes by laying the
same array out three ways and running one batch through all three.

The :ref:`second <APPS_batch_case_sbr>` adds final quality and uses PLS. The
:ref:`third <APPS_batch_case_fmc>` joins several blocks in a multiblock model. All three
plot the raw trajectories, fit a few components, examine the batches singled out, and
confirm each finding in the raw data.

Nylon is made in two stages in an industrial batch reactor: an hour of charging and solvent
removal, then a controlled pressure and temperature ramp to the final polymer.

The critical quality property is measured in the laboratory 12 hours or more after the batch
ends. The laboratory result arrives too late to correct the batch it belongs to, and only
after the next few batches have started.

Ten trajectories are recorded per batch: three reactor temperatures, three pressures, two flow
rates, and two temperatures of the heating medium, which the tag names split into a heating and a
cooling one.

These are the worked example of Nomikos and MacGregor (1995), supplied by DuPont: 55 batches of
100 time intervals, supplied scaled. The process is well automated, so the original authors only
discarded a few observations before the start and after the end of each batch, and warped no time
axis. Every batch has the same length, and a step that came early or late remains visible in the
trajectories.

From the laboratory records, batches 40, 41, 42, 50, 51, 53, 54 and 55 were well outside the
quality limit, and batches 38, 45, 46, 49 and 52 above or close to it. The models never use
that list: each is a PCA of the trajectories alone, poor batches included, and the list is
compared afterwards with what the trajectories reveal.

The data
~~~~~~~~

The `polymerization dataset <https://openmv.net/info/polymerization>`_ is one table of 5500
rows, one per sample, with a batch identifier and a time index. ``load_dupont``, in
the `process_improve <https://github.com/kgdunn/process-improve>`_ package, downloads it and
splits it into one data frame per batch, 100 samples by 10 tags.

Samples are numbered from 0 on this page, as the rows of those data frames are. The time column of
the file and the source papers number the same samples from 1, so sample 56 on this page is time
period 57 there.

.. code-block:: python

	import numpy as np
	import pandas as pd
	import plotly.graph_objects as go
	from process_improve.batch import (BatchPCA, load_dupont, time_varying_loading_plot,
	                                  unfolded_contribution_plot)

	batches = load_dupont()                    # https://openmv.net/file/polymerization.csv
	first = next(iter(batches.values()))
	print(len(batches), "batches;", first.shape[0], "samples per batch;",
	      list(first.columns))
	# 55 batches; 100 samples per batch; ['TempR-1', 'TempR-2', 'TempR-3', 'Press-1',
	# 'Flow-1', 'TempH-1', 'TempC-1', 'Press-2', 'Press-3', 'Flow-2']

Plotting one tag for every batch, a few of them in colour, is the first check. The
trajectories overlay well with no alignment applied, and a few batches are visibly unusual
in the cooling-medium temperature ``TempC-1`` and in ``Press-1``, while the two flow rates
are noisy in every batch.

.. code-block:: python

	# figure colours: one meaning each, throughout
	GREY, ORANGE, AQUA, BLUE = "#c8c8c8", "#c55a11", "#1baf7a", "#1f3d7a"
	PURPLE, MAGENTA = "#6f42c1", "#b03a78"

	def overlay(batches, tag, highlight):
	    """One tag for every batch in grey, with the batches in `highlight` (id -> colour)
	    drawn on top."""
	    fig = go.Figure()
	    for batch_id, batch in batches.items():
	        if batch_id not in highlight:
	            fig.add_trace(go.Scatter(y=batch[tag], mode="lines",
	                                     line=dict(color=GREY, width=1), showlegend=False))
	    for batch_id, colour in highlight.items():
	        fig.add_trace(go.Scatter(y=batches[batch_id][tag], mode="lines",
	                                 name=f"batch {batch_id}",
	                                 line=dict(color=colour, width=3)))
	    fig.update_layout(title=tag, xaxis_title="Sample", height=320)
	    return fig

	for tag in ("TempC-1", "Press-1", "Flow-1", "TempR-1"):
	    overlay(batches, tag, {49: ORANGE, 54: AQUA}).show()

.. _APPS_batch_case_dupont_overlay:

.. figure:: ../figures/batch/batch-case-dupont-raw-trajectories.png
	:source: batch/batch-case-dupont-figures.py
	:alt: Four tags of the 55 batches overlaid in grey with batch 49 in orange and batch 54 in aqua; the cooling-medium temperature of batch 49 turns down before the others and falls more gradually, sitting below them over samples 56 to 65, and the pressure step of batch 54 comes about 20 samples later than in most batches; batches 50 to 55 all have a late step.
	:width: 900px
	:scale: 80
	:align: center

	Four of the ten tags for all 55 batches (grey), with batch 49 (orange) and batch 54
	(aqua) drawn on top. The cooling-medium temperature of batch 49 turns down before the
	other batches and falls more gradually, so it sits below them over samples 56 to 65
	before rejoining. The pressure step of batch 54 in ``Press-1`` comes about 20 samples later
	than in most batches, a late step that batches 50 to 55 share. Its reactor temperature
	``TempR-1`` runs slightly below that of the other batches over the first 20 samples.

.. _APPS_batch_case_dupont_model_a:

A first model on all 55 batches
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

`BatchPCA <https://github.com/kgdunn/process-improve/blob/main/src/process_improve/batch/_batch_pca.py>`_
unfolds batchwise: each batch becomes one row of 10 tags by 100 samples, 1000 columns. Every
column is centred and, where it varies between batches, scaled to unit variance, the usual
:ref:`preprocessing <LVM_preprocessing>` for a PCA of dissimilar variables.

Centring removes each tag's average trajectory; scaling gives every varying cell the same variance.
The components therefore describe how batches deviate from the average batch, not the shape of
the recipe they all follow, which is known before any model is fitted.

Model A, our first of three, uses two components to explore the dataset. It is fitted on all 55
batches, to see which of them stand out.

The alternative, observation-wise unfolding, has one row per sample of every batch (5500 rows here)
and one column per tag, so its components describe the shape of the trajectories rather than the
differences between batches. Comparing batches then needs a second model of its scores (Wold and
co-workers, 2009), and six components where three do here (Westerhuis, Kourti and MacGregor, 1999).
It suits trajectories varied on purpose, as in a designed experiment. A third layout
appends each sample's preceding samples to its row.
:ref:`The comparison of the three layouts <APPS_batch_case_dupont_lagged>`, below, runs batch 49
through all three.

.. code-block:: python

	def scores(model, pc_horiz=1, pc_vert=2, highlight=None):
	    """Score plot with the percent of the variance each component explains on its
	    axis."""
	    fig = model.score_plot(pc_horiz=pc_horiz, pc_vert=pc_vert, judged_rows="fitted",
	                           items_to_highlight=highlight,
	                           settings={"show_labels": True})
	    r2 = model.r2_per_component_
	    fig.update_layout(xaxis_title=f"t{pc_horiz} [{r2.iloc[pc_horiz - 1]:.1%}]",
	                      yaxis_title=f"t{pc_vert} [{r2.iloc[pc_vert - 1]:.1%}]")
	    return fig

	model_a = BatchPCA(n_components=2).fit(batches)
	print("R2 per component:", model_a.r2_per_component_.round(3).tolist())
	# R2 per component: [0.383, 0.176]
	print("R2 cumulative:", model_a.r2_cumulative_.round(3).tolist())
	# R2 cumulative: [0.383, 0.559]
	scores(model_a, highlight={f'{{"color": "{AQUA}"}}': [50, 52, 53, 54, 55],
	                           f'{{"color": "{ORANGE}"}}': [49, 51]}).show()
	# SPE of every batch after the second component, and its Hotelling's T2
	spe = model_a.spe_.iloc[:, -1]
	t2 = model_a.hotellings_t2_.iloc[:, -1]
	print(f"largest SPE: batch {spe.idxmax()} ({spe.max():.1f} against the 95% limit "
	      f"{model_a.spe_limit(conf_level=0.95):.1f})")
	# largest SPE: batch 49 (39.3 against the 95% limit 29.1)
	print("above the SPE limit:",
	      sorted(spe.index[spe > model_a.spe_limit(conf_level=0.95)]))
	# above the SPE limit: [49, 51]
	print("above the T2 limit:",
	      sorted(t2.index[t2 > model_a.hotellings_t2_limit(conf_level=0.95,
	                                                         judged_rows="fitted")]))
	# above the T2 limit: [50, 52, 53, 54, 55]

The two components together explain 55.9% of the variance in the unfolded matrix. Two
plots are enough to find the batches that differ most.

.. figure:: ../figures/batch/batch-case-dupont-model-a-scores.png
	:source: batch/batch-case-dupont-figures.py
	:alt: Score plot of model A with the 95% confidence ellipse; batches 50, 52, 53, 54 and 55 lie outside the ellipse, while batches 49 and 51 sit inside it, batch 49 among the other batches and batch 51 to the right of them.
	:width: 600px
	:scale: 80
	:align: center

	Score plot of model A. Batches 50, 52, 53, 54 and 55 (aqua) lie outside the 95%
	confidence ellipse. Batches 49 and 51 (orange) sit inside it, batch 49 among the other
	batches and batch 51 to the right of them; the figure below shows what separates them.

The :ref:`score plot <LVM_interpreting_scores>` shows the last six batches away from the
rest, five outside the 95% confidence ellipse, which is drawn for the batches the model was fitted
to (:ref:`which observations a limit judges <LVM-Hotellings-T2-judged-rows>`). Batches this far
out pull the components towards themselves, so the model is rebuilt without them once they have been examined.

The score plot says how far a batch sits *along* the directions the model found. The
:ref:`SPE <LVM-interpreting-SPE-residuals>` says how far it sits *off* them. Drawing
:math:`T^2` (:ref:`Hotelling's statistic <LVM-Hotellings-T2>`) against the SPE puts both in
one figure, each 95% limit dividing it into quadrants.

.. code-block:: python

	def influence_plot(model, highlight, labels, conf_level=0.95):
	    """Hotelling's T2 against SPE, one dot per batch, with both limits drawn."""
	    t2, spe = model.hotellings_t2_.iloc[:, -1], model.spe_.iloc[:, -1]
	    others = [batch_id for batch_id in t2.index if batch_id not in highlight]
	    fig = go.Figure()
	    fig.add_trace(go.Scatter(x=t2.loc[others], y=spe.loc[others], mode="markers",
	                             showlegend=False, marker=dict(size=8, color=BLUE),
	                             text=others, hovertemplate="batch %{text}"))
	    for batch_id, colour in highlight.items():
	        fig.add_trace(go.Scatter(x=[t2.loc[batch_id]], y=[spe.loc[batch_id]],
	                                 mode="markers", name=f"batch {batch_id}",
	                                 marker=dict(size=12, color=colour)))
	    fig.add_vline(x=model.hotellings_t2_limit(conf_level=conf_level, judged_rows="fitted"),
	                  line_dash="dash", line_color=GREY)
	    fig.add_hline(y=model.spe_limit(conf_level=conf_level),
	                  line_dash="dash", line_color=GREY)
	    for batch_id in labels:
	        fig.add_annotation(x=t2.loc[batch_id], y=spe.loc[batch_id], text=str(batch_id),
	                           showarrow=False, xshift=13, yshift=9)
	    fig.update_layout(xaxis_title="Hotelling's T\u00b2", yaxis_title="SPE", height=420)
	    return fig

	above_spe, above_t2 = [49, 51], [50, 52, 53, 54, 55]
	influence_plot(model_a,
	               highlight={**{b: AQUA for b in above_t2},
	                          **{b: ORANGE for b in above_spe}},
	               labels=above_spe + above_t2).show()

.. figure:: ../figures/batch/batch-case-dupont-model-a-influence.png
	:source: batch/batch-case-dupont-figures.py
	:alt: Hotelling's T2 against SPE for the 55 batches, with both 95% limits; batches 49 and 51 are in the upper left with large SPE and small T2, and batches 50, 52, 53, 54 and 55 are in the lower right with large T2 and ordinary SPE.
	:width: 620px
	:scale: 80
	:align: center

	Hotelling's :math:`T^2` against the SPE for every batch, with both 95% limits. Batches 49
	and 51 (orange) are above the SPE limit and inside the :math:`T^2` limit; batches 50, 52,
	53, 54 and 55 (aqua) are the other way round. Colour marks which of the two limits the
	batch exceeds.

Batches 49 and 51 sit in the upper left: inside the :math:`T^2` limit, extreme away from the
components.
That is a break in the correlation structure, not a large deviation along it.

The other five of the last six sit in the lower right, extreme along the components with ordinary
residuals. One statistic alone would have missed a group.

Two batches above a 95% limit among 55 is what chance gives. The SPE of batches 49 and 51 is a
reason to look, not a verdict.

Batch 49: which variables, and when
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The raw data are ambiguous about batch 49: ``Flow-1`` looks suspicious in the overlay, but
it is a noisy tag in every batch. The SPE :ref:`contributions <LVM_contribution_plots>`
settle the question.

The contribution vector has one entry per (tag, time) cell, 1000 here, holding that cell's
residual after the two-component reconstruction. The SPE is the length of that vector, so each
squared residual divided by the total is the share of the squared SPE the cell carries. Those
shares can be folded up, or aggregated, in two ways:

* per tag, which ranks the variables;
* per time sample, which locates the event in the batch.

``unfolded_contribution_plot`` draws the full vector of 1000 bars, grouped by tag or summed
per tag.

.. code-block:: python

	# the 55 x 1000 matrix the model was fitted on
	scaled = model_a.unfold_and_scale(batches)
	# squared residual of every cell; a row sums to SPE squared
	# ... as a percentage of that batch's total
	squared = model_a.spe_contributions(scaled) ** 2
	spe_share = squared.div(squared.sum(axis=1), axis=0) * 100
	unfolded_contribution_plot(spe_share, batch_id=49).show()
	unfolded_contribution_plot(spe_share, batch_id=49, by_tag=True).show()
	by_time = spe_share.loc[49].groupby(level="sequence").sum()
	fig = go.Figure(go.Bar(x=by_time.index, y=by_time.values, marker_color=BLUE))
	fig.update_layout(title="Batch 49: share of the squared SPE per time sample",
	                  xaxis_title="Sample",
	                  yaxis_title="Share of the squared SPE [%]", height=320)
	fig.show()
	print("share per tag [%]:",
	      spe_share.loc[49].groupby(level="tag", sort=False).sum().round(0).to_dict())
	# share per tag [%]: {'Flow-1': 3.0, 'Flow-2': 18.0, 'Press-1': 5.0, 'Press-2': 15.0,
	# 'Press-3': 12.0, 'TempC-1': 19.0, 'TempH-1': 14.0, 'TempR-1': 7.0, 'TempR-2': 3.0,
	# 'TempR-3': 4.0}
	print(f"share of samples 56 to 65: {by_time.loc[56:65].sum():.0f}%")
	# share of samples 56 to 65: 80%
	by_time_51 = spe_share.loc[51].groupby(level="sequence").sum()  # batch 51, for contrast
	print(f"batch 51: largest single sample {by_time_51.max():.1f}%, "
	      f"samples 56 to 65 {by_time_51.loc[56:65].sum():.0f}%")
	# batch 51: largest single sample 2.4%, samples 56 to 65 13%

.. figure:: ../figures/batch/batch-case-dupont-batch-49-spe-contributions.png
	:source: batch/batch-case-dupont-figures.py
	:alt: Three panels for batch 49: the share of the squared SPE carried by each of the 1000 unfolded cells, grouped by tag; the shares summed per tag, led by TempC-1, Flow-2 and Press-2; and the shares summed per sample, a single narrow peak between samples 56 and 65.
	:width: 800px
	:scale: 80
	:align: center

	Top: the share of the squared SPE of batch 49 carried by each (tag, time) cell. Middle: the
	same shares summed per tag. Bottom: summed per sample. The residual is concentrated in a
	single window, samples 56 to 65, and in the heating- and cooling-medium temperatures,
	``Press-2``, ``Press-3`` and ``Flow-2``.

``Flow-1`` carries almost none of the residual. It belongs to the two medium temperatures,
``Flow-2``, ``Press-2`` and ``Press-3``, and 80% falls in the ten samples from 56 to 65.

The raw record of those tags shows what happened. The deviation is large between batches but
small against the full range of a trajectory, so the panels are zoomed to samples 40 to 80.
Batch 54 is drawn alongside for contrast: it is far out on the score plot, but its residual is
inside the limit.

.. code-block:: python

	# the four tags carrying the most residual, over the window that holds it
	for tag in ("TempC-1", "TempH-1", "Press-2", "Flow-2"):
	    panel = overlay(batches, tag, {49: ORANGE, 54: AQUA})
	    for sample in (56, 65):
	        panel.add_vline(x=sample, line_dash="dash", line_color=GREY)
	    panel.update_xaxes(range=[40, 80]).show()

	def leaves_plateau(series, lo=40, hi=70):
	    """First sample after the plateau peak at which the tag has fallen 1% of the way down."""
	    y = series.to_numpy()
	    peak = int(np.argmax(y[lo:hi])) + lo
	    fallen = np.flatnonzero(y[peak:] < y[peak] - 0.01 * (y[peak] - y[-1]))
	    return peak + int(fallen[0])

	for tag in ("TempC-1", "TempH-1", "Press-2"):
	    rest = [leaves_plateau(batches[b][tag]) for b in batches if b not in (49, 54)]
	    print(f"{tag}: 49 leaves the plateau at {leaves_plateau(batches[49][tag])},"
	          f" 54 at {leaves_plateau(batches[54][tag])}, the rest at {int(np.median(rest))}")
	# TempC-1: 49 leaves the plateau at 56, 54 at 62, the rest at 61
	# TempH-1: 49 leaves the plateau at 56, 54 at 63, the rest at 61
	# Press-2: 49 leaves the plateau at 56, 54 at 62, the rest at 60
	zero = {b: int(np.argmax(batches[b]["Flow-2"].to_numpy() <= 0)) for b in batches}
	print(f"Flow-2 reaches zero at {zero[49]} in batch 49, at {zero[54]} in batch 54,"
	      f" at {int(np.median([zero[b] for b in zero if b not in (49, 54)]))} in the others")
	# Flow-2 reaches zero at 66 in batch 49, at 62 in batch 54, at 62 in the others

	def straightness(batch):
	    """Largest second difference over samples 56 to 65, as a multiple of the tag's
	    median second difference over samples 5 to 50; the largest over the ten tags. Zero
	    is a straight line."""
	    bend = batch.diff().diff().abs()
	    return float((bend.loc[58:65].max() / bend.loc[5:50].median()).max())

	bends = pd.Series({b: straightness(batch) for b, batch in batches.items()}).sort_values()
	print(f"batch {bends.index[0]}: {bends.iloc[0]:.2f} times its usual second difference;"
	      f" the next lowest batch: {bends.iloc[1]:.0f} times")
	# batch 49: 0.13 times its usual second difference; the next lowest batch: 53 times

.. _APPS_batch_case_dupont_batch49_raw:

.. figure:: ../figures/batch/batch-case-dupont-batch-49-raw.png
	:source: batch/batch-case-dupont-figures.py
	:alt: Four tags over samples 40 to 80 for all 55 batches in grey, batch 49 in orange and batch 54 in aqua: the cooling- and heating-medium temperatures, Press-2 and Flow-2. In each the other batches hold a plateau until about sample 61 and then fall steeply, while the record of batch 49 leaves the plateau at sample 56 and runs in a straight line to sample 65; batch 54 stays with the others. Dashed rules mark samples 56 and 65.
	:width: 900px
	:scale: 80
	:align: center

	The four tags carrying most of batch 49's residual, over samples 40 to 80: all 55 batches
	(grey) with batch 49 (orange) and batch 54 (aqua), and dashed rules at the window holding
	80% of batch 49's squared SPE. The other batches hold their plateau to sample 60 or 61 and
	then turn down sharply; the record of batch 49 leaves at 56 and runs in a straight line to
	sample 65 in each of the four tags. Batch 54
	leaves the plateau with the others and reaches zero flow with them, and departs only after
	sample 65, outside the window.

The ``Flow-2`` share needs a qualifier. Most of it comes from samples 62 to 65, where every other
batch has already reached zero flow and the record of batch 49 alone has not. Batch 49 therefore
sets the spread of those four columns by itself, and its scaled value there is the same whatever the
raw deviation was.

Over samples 56 to 65 the record of batch 49 is a straight line in every one of the ten tags,
``Flow-1`` included, which is what a gap in the record bridged by linear interpolation would look
like. The contributions therefore locate the window in which the logged values of batch 49 do not
follow the other batches; they do not show how the reactor moved inside it.

Nomikos (1996) attributes the disturbance over these samples to a failure in the heating system, and
Wold and co-workers (2009) reach the same event from a different model.

The final quality of batch 49 was barely acceptable. Its cooling-medium temperature does drop
below the others from sample 56 and rejoin them by sample 65, a change easy to miss until the
contributions point at it. Batch 51's residual, by contrast, is spread over the whole batch: no
sample carries more than 2.4% of it, and samples 56 to 65 carry 13% against batch 49's 80%.

The score outliers: batches 50, 52, 53, 54 and 55
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Batches 50, 52, 53, 54 and 55 are far out along the components, so the tool for them is the score
contribution: how much every (tag, time) cell contributes to :math:`t_1` or :math:`t_2`.

A score sums the scaled value times the loading over all 1000 cells,
:math:`t_{i,1} = \sum_{j=1}^{J}\sum_{k=1}^{K} x_{i,jk}\, p_{jk,1}`, for batch :math:`i`
over the :math:`J = 10` tags and :math:`K = 100` samples. A cell contributes strongly when
it is far from average in the direction of the loading. ``time_varying_loading_plot`` draws
the 1000-entry :ref:`loading <LVM_interpreting_loadings>` :math:`\mathbf{p}_1` as ten
curves.

.. code-block:: python

	time_varying_loading_plot(model_a, component=1).show()
	# one contribution per cell; a row sums to t1
	t1 = model_a.score_contributions(scaled, component=1)
	unfolded_contribution_plot(t1, batch_id=54).show()
	unfolded_contribution_plot(t1, batch_id=54, by_tag=True).show()
	print("batch 54, t1 contributions per tag:",
	      t1.loc[54].groupby(level="tag", sort=False).sum().round(1).to_dict())
	# batch 54, t1 contributions per tag: {'Flow-1': 5.8, 'Flow-2': 4.6, 'Press-1': 5.9,
	# 'Press-2': 7.4, 'Press-3': 8.1, 'TempC-1': 7.4, 'TempH-1': 5.2, 'TempR-1': 7.5,
	# 'TempR-2': 8.7, 'TempR-3': 6.9}
	# the same for the second component
	t2c = model_a.score_contributions(scaled, component=2)
	for batch_id in (53, 55):                                  # the two highest in t2
	    print(f"batch {batch_id}, t2 contributions per tag:",
	          t2c.loc[batch_id].groupby(level="tag", sort=False).sum().round(1).to_dict())
	    # batch 53, t2 contributions per tag: {'Flow-1': 1.5, 'Flow-2': 2.5,
	    # 'Press-1': 3.3, 'Press-2': 7.9, 'Press-3': 9.5, 'TempC-1': 7.3,
	    # 'TempH-1': 3.2, 'TempR-1': 0.9, 'TempR-2': 2.1, 'TempR-3': -0.1}
	    # batch 55, t2 contributions per tag: {'Flow-1': 1.4, 'Flow-2': 1.7,
	    # 'Press-1': 3.2, 'Press-2': 6.8, 'Press-3': 8.5, 'TempC-1': 6.3,
	    # 'TempH-1': 3.8, 'TempR-1': 0.8, 'TempR-2': 2.6, 'TempR-3': 0.6}

.. figure:: ../figures/batch/batch-case-dupont-loadings-p1.png
	:source: batch/batch-case-dupont-figures.py
	:alt: The first loading of model A drawn over the batch, one panel per tag; most tags have loadings of both signs within the batch.
	:width: 1000px
	:scale: 80
	:align: center

	Loading :math:`\mathbf{p}_1` of model A over the batch, one panel per tag. Most tags
	have loadings of both signs within the batch, so the component describes a change in
	the shape of the trajectories rather than a uniform offset.

.. figure:: ../figures/batch/batch-case-dupont-batch-54-t1-contributions.png
	:source: batch/batch-case-dupont-figures.py
	:alt: Three panels for batch 54: contributions to t1 of each unfolded cell, positive almost everywhere with a few small negative ones; the sum per tag, between 4.6 and 8.7 for every tag; and the sum per sample, positive over the whole batch.
	:width: 800px
	:scale: 80
	:align: center

	Score contributions to :math:`t_1` of batch 54: every tag contributes in the same
	direction, and the contribution per sample stays positive over the whole batch.

Batch 54 has a high :math:`t_1` because every tag contributes in the same direction over the
whole batch. It deviates from the average batch at every sample, in the direction the loading
describes, as the :ref:`raw trajectory overlay <APPS_batch_case_dupont_overlay>` confirms.
Batches 50 and 52 are read the same way, and batches 53 and 55, the two highest in
:math:`t_2`, stand out through ``Press-3``, ``Press-2`` and ``TempC-1``.

Exclude and rebuild: a second group of batches
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

A reference model must describe normal operation, so batches 49 to 55 are removed and model
B is fitted to the remaining 48 with three components, the count Nomikos and MacGregor (1995)
used for these batches, and the number that gives the plane in which the second group
separates. Removing batches changes the model, so the plots are examined again.

.. code-block:: python

	kept_b = {batch_id: batch for batch_id, batch in batches.items() if batch_id < 49}
	model_b = BatchPCA(n_components=3).fit(kept_b)
	print("R2 per component:", model_b.r2_per_component_.round(3).tolist())
	# R2 per component: [0.333, 0.133, 0.085]
	second_group = [37, 39, 43, 44, 45, 46, 47, 48]
	print("group members above model B's SPE limit:",
	      int((model_b.spe_.loc[second_group].iloc[:, -1]
	           > model_b.spe_limit(conf_level=0.95)).sum()))
	# group members above model B's SPE limit: 0
	# the group's average point
	group_t2, group_t3 = model_b.scores_.loc[second_group].iloc[:, 1:3].mean()
	# One colour and one marker for the group wherever it appears: orange already
	# means batch 49.
	fig = scores(model_b, 2, 3, highlight={
	    f'{{"color": "{PURPLE}", "symbol": "triangle-up"}}': second_group})
	# a square at the average point
	fig.add_trace(go.Scatter(x=[group_t2], y=[group_t3], mode="markers", showlegend=False,
	                         marker=dict(symbol="square", size=9, color="#4d4d4d")))
	# the arrow from the centre out
	fig.add_annotation(x=group_t2, y=group_t3, ax=0, ay=0, axref="x", ayref="y", text="",
	                   showarrow=True, arrowhead=2, arrowwidth=3, arrowcolor="#4d4d4d")
	fig.add_annotation(x=group_t2 / 2, y=group_t3 / 2, text="contribution direction",
	                   showarrow=False, yshift=12,
	                   textangle=-np.degrees(np.arctan2(group_t3, group_t2)),
	                   font=dict(size=10))
	fig.show()

.. figure:: ../figures/batch/batch-case-dupont-model-b-scores.png
	:source: batch/batch-case-dupont-figures.py
	:alt: Scores of model B on components 2 and 3; batches 37, 39 and 43 to 48 form a group at the top right, away from the main cloud, and a thick arrow labelled contribution direction runs from the model centre out to the group's average point.
	:width: 600px
	:scale: 80
	:align: center

	Scores of model B on components 2 and 3. Batches 37, 39 and 43 to 48 (purple triangles) form a
	group at the top right of the plot, away from the main cloud of batches. The arrow runs from
	the model centre, the average of the 48 batches, out to the group's average point (square);
	that is the direction along which the group's contributions below are computed.

With the extreme batches gone, a second group separates in the plane of :math:`t_2` and
:math:`t_3`: batches 37, 39 and 43 to 48, the same group Nomikos and MacGregor (1995) single
out in the same plane of a three-component model of these 48 batches. Every member is inside
model B's SPE limit, though most lie outside its 95% ellipse; the group is removed below as a
distinct mode of operation, not as a set of outliers.

A contribution is the weighted difference between two points, each either an actual batch or
a synthetic one such as the model centre or a group average. Here the eight are compared
against the model centre, the average of the 48 batches, drawn as the arrow's origin in the
score plot. Their mean row is
the displacement from it, and its contributions add up to their mean score.

.. code-block:: python

	scaled_b = model_b.unfold_and_scale(kept_b)
	per_component = {a: model_b.score_contributions(scaled_b, component=a) for a in (2, 3)}
	# the group against the centre
	group = {a: c.loc[second_group].mean(axis=0) for a, c in per_component.items()}
	for a in (2, 3):
	    early = (group[a][group[a].index.get_level_values("sequence") <= 25].sum()
	             / group[a].sum())
	    print(f"group mean t{a} = "
	          f"{model_b.scores_.loc[second_group].iloc[:, a - 1].mean():5.1f}",
	          f"(the contribution vector sums to {group[a].sum():5.1f});",
	          f"the other 40 batches: "
	          f"{model_b.scores_.drop(index=second_group).iloc[:, a - 1].mean():5.1f};",
	          f"samples 0 to 25 carry {early:.0%} of it")
	# group mean t2 =  15.0 (the contribution vector sums to  15.0); the other 40 batches:
	# -3.0; samples 0 to 25 carry 66% of it
	# group mean t3 =  14.8 (the contribution vector sums to  14.8); the other 40 batches:
	# -3.0; samples 0 to 25 carry 90% of it
	per_tag = pd.DataFrame({f"t{a}": group[a].groupby(level="tag", sort=False).sum()
	                        for a in (2, 3)})
	fig = go.Figure([go.Bar(x=per_tag.index, y=per_tag[component], name=component)
	                 for component in per_tag])
	# each member as a dot on its group's bar
	for a in (2, 3):
	    member = (per_component[a].loc[second_group].T
	              .groupby(level="tag", sort=False).sum().T)
	    for batch_id in second_group:
	        fig.add_trace(go.Scatter(x=member.columns, y=member.loc[batch_id],
	                                 mode="markers", showlegend=False,
	                                 marker=dict(size=6, color="white",
	                                             line=dict(color=BLUE, width=1))))
	fig.show()
	# the three largest contributions, and Flow-2
	for tag in ("TempC-1", "Press-3", "Press-2", "Flow-2"):
	    panel = overlay(kept_b, tag, {batch_id: PURPLE for batch_id in second_group})
	    panel.update_xaxes(range=[0, 30]).show()

.. figure:: ../figures/batch/batch-case-dupont-group-contribution.png
	:source: batch/batch-case-dupont-figures.py
	:alt: Left, the group's contribution to t2 and t3 summed per tag with each of the eight members as a dot; right, four panels of raw trajectories over samples 0 to 30 for TempC-1, Press-3, Press-2 and Flow-2, the eight group batches in purple and the other 40 in light grey.
	:width: 1000px
	:scale: 80
	:align: center

	The contribution of the eight-batch group to :math:`t_2` and :math:`t_3`, summed per tag
	with each member as a dot (left). Dots help show how consistent each batch in the cluster
	is with the group. Right: the raw trajectories over the first 30 samples of the three tags
	with the largest contributions, and of ``Flow-2``: the eight batches of the group (purple)
	and the other 40 batches of model B (light grey).

``TempC-1``, ``Press-2`` and ``Press-3`` carry most of the displacement, every member in the
same direction on ``TempC-1`` and ``Press-3``, most of it from samples 0 to 25. Not every
member agrees. ``TempH-1`` takes both signs across the eight, so its group mean rests on a few.
A group contribution is a starting point, checked member by member.

The raw trajectories agree: the eight run above the average of the other 40 in ``TempC-1``
and ``Press-3`` over samples 0 to 25, and only slightly above in ``Press-2`` and ``Flow-2``.

Only batches 45 and 46 are on the poor or borderline list. The other six produced acceptable
product. The record shows them run higher in ``TempC-1`` and ``Press-3`` over samples 0 to 25;
whether that was a choice or a disturbance the ten tags cannot say. A model of normal operation
can include enough of them to describe that mode or leave them out. The third model leaves them
out.

The final model, used to verify the unusual batches detected above
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Model C is fitted on the 40 batches left once batch 49, batches 50 to 55 and the second group are
removed. The 15 removed batches are then projected onto it: unfolded and pre-processed with model
C's centring and scaling vectors, scores computed, :math:`T^2` and SPE compared with the 95%
limits computed from the 40 model building batches. The 15 are new batches to model C, so their
:math:`T^2` and SPE are judged by the wider limits for new rows, while model C's own 40 are judged
by the limits for the rows it was fitted to (:ref:`which observations a limit judges
<LVM-Hotellings-T2-judged-rows>`).

The two limits assume different things. The :math:`T^2` limit takes the scores of the 40 as normally
distributed. The SPE limit is a scaled chi-square matched to the mean and variance of their 40
residuals, so it is itself estimated from 40 numbers.

.. code-block:: python

	kept_c = {batch_id: batch for batch_id, batch in kept_b.items()
	          if batch_id not in second_group}
	model_c = BatchPCA(n_components=3).fit(kept_c)
	print("R2 per component:", model_c.r2_per_component_.round(3).tolist())
	# R2 per component: [0.375, 0.114, 0.064]
	# in the training set: three with poor final quality, and 38 close to the limit
	poor_quality = [38, 40, 41, 42]
	# The four are marked in their own colour and shape: orange means batch 49 in the
	# panel beside this one.
	scores(model_c, highlight={
	    f'{{"color": "{MAGENTA}", "symbol": "diamond"}}': poor_quality}).show()
	left_out = {"batch 49": [49], "batches 50 to 55": list(range(50, 56)),
	            "the second group": second_group}
	styles = {"batch 49": (ORANGE, "circle"), "batches 50 to 55": (AQUA, "circle"),
	          # the group's colour and shape, as in model B
	          "the second group": (PURPLE, "triangle-up")}
	# Batch 51 is aqua here, with the group it was removed in; in model A it was
	# orange, one of the two batches above that model's SPE limit.
	# a complete batch: its scores, T2 and SPE against model C
	projected = {b: model_c.predict_online(batches[b], upto_k=model_c.n_timesteps_)
	             for ids in left_out.values() for b in ids}
	outside = pd.DataFrame({b: (float(r.hotellings_t2), float(r.spe))
	                        for b, r in projected.items()}, index=["T2", "SPE"]).T
	# model C's own batches against the limits for fitted rows, the 15 against the ones
	# for new rows
	t2_limit_fitted, t2_limit_new, spe_limit_fitted, spe_limit_new = (
	    model_c.hotellings_t2_limit(conf_level=0.95, judged_rows="fitted"),
	    model_c.hotellings_t2_limit(conf_level=0.95, judged_rows="new"),
	    model_c.spe_limit(conf_level=0.95, judged_rows="fitted"),
	    model_c.spe_limit(conf_level=0.95, judged_rows="new"))
	fig = influence_plot(model_c, highlight={}, labels=[])
	fig.add_vline(x=t2_limit_new, line_dash="dot", line_color=GREY,
	              annotation_text="new batches")
	fig.add_hline(y=spe_limit_new, line_dash="dot", line_color=GREY,
	              annotation_text="new batches")
	for label, ids in left_out.items():
	    colour, symbol = styles[label]
	    fig.add_trace(go.Scatter(x=outside.loc[ids, "T2"], y=outside.loc[ids, "SPE"],
	                             mode="markers", name=label,
	                             marker=dict(size=10, color=colour, symbol=symbol),
	                             text=ids, hovertemplate="batch %{text}"))
	# the projected batches lie far outside the limits
	fig.update_xaxes(type="log").update_yaxes(type="log")
	fig.show()
	print("left-out batches above the SPE limit:",
	      sorted(outside.index[outside["SPE"] > spe_limit_new]))
	# left-out batches above the SPE limit: [37, 39, 43, 44, 45, 46, 47, 48, 49, 50,
	# 51, 52, 53, 54, 55]
	print("left-out batches above the T2 limit:",
	      sorted(outside.index[outside["T2"] > t2_limit_new]))
	# left-out batches above the T2 limit: [37, 50, 51, 52, 53, 54, 55]
	print("batches 38, 40, 41 and 42 inside both limits:",
	      bool((model_c.hotellings_t2_.loc[poor_quality].iloc[:, -1] < t2_limit_fitted).all()
	           and (model_c.spe_.loc[poor_quality].iloc[:, -1] < spe_limit_fitted).all()))
	# batches 38, 40, 41 and 42 inside both limits: True
	# A training batch sits closer to the plane than a batch the model has not seen, so the
	# limit for fitted rows is tight for a new one. Refitting without each of the 40 in turn
	# and projecting the batch left out puts both sides of the comparison on the same footing.
	held_out, held_out_t2 = {}, {}
	for batch_id in kept_c:
	    rest = {b: x for b, x in kept_c.items() if b != batch_id}
	    model_wo = BatchPCA(n_components=3).fit(rest)
	    result = model_wo.predict_online(batches[batch_id], upto_k=model_wo.n_timesteps_)
	    held_out[batch_id] = (float(result.spe)
	                          / model_wo.spe_limit(conf_level=0.95, judged_rows="new"))
	    held_out_t2[batch_id] = (float(result.hotellings_t2)
	                             / model_wo.hotellings_t2_limit(conf_level=0.95,
	                                                            judged_rows="new"))
	held_out, held_out_t2 = pd.Series(held_out), pd.Series(held_out_t2)
	print(f"held out: median {held_out.median():.2f}, "
	      f"up to {held_out.max():.2f} times the limit,",
	      f"{(held_out > 1).mean():.0%} above it")
	# held out: median 0.84, up to 1.25 times the limit, 10% above it
	print("the four poor-quality batches held out:",
	      held_out.loc[poor_quality].round(2).tolist())
	# the four poor-quality batches held out: [0.83, 0.78, 0.7, 0.92]
	print("their T2 over the limit for new batches:",
	      held_out_t2.loc[poor_quality].round(2).tolist())
	# their T2 over the limit for new batches: [0.35, 0.06, 0.02, 0.01]
	print("left out, SPE over the limit: second group",
	      (outside.loc[second_group, "SPE"] / spe_limit_new).round(1)
	      .agg(["min", "max"]).tolist(),
	      "batch 49", round(float(outside.loc[49, "SPE"] / spe_limit_new), 1),
	      "batches 50 to 55 over", int((outside.loc[50:55, "SPE"] / spe_limit_new).min()))
	# left out, SPE over the limit: second group [2.5, 4.0] batch 49 4.5
	# batches 50 to 55 over 115

.. figure:: ../figures/batch/batch-case-dupont-model-c.png
	:source: batch/batch-case-dupont-figures.py
	:alt: Left, the scores of model C's 40 batches with 38, 40, 41 and 42 marked inside the ellipse; right, Hotelling's T2 against SPE on logarithmic axes, all but one of the 40 training batches inside their T2 limit and all but two inside their SPE limit, with the same four marked again low in that cloud, and the 15 left-out batches above the SPE limit, seven of them above the T2 limit as well.
	:width: 1000px
	:scale: 80
	:align: center

	Left: scores of model C, with batches 38, 40, 41 and 42 (magenta diamonds) marked. Right:
	Hotelling's :math:`T^2` against the SPE, on logarithmic axes, of the 40 training batches
	(blue) and of the 15 left-out batches projected onto model C: batch 49 (orange), batches
	50 to 55 (aqua circles) and the second group (purple triangles). The same four diamonds
	are marked in the right panel, where they sit inside the training cloud on both statistics,
	which is the comparison the next paragraphs make. The dashed limits judge model C's own
	40 batches, the dotted ones, wider, the 15 left out.

The fair comparison is with the 40 model building batches, each projected onto a model fitted
without it. All 15 left-out batches sit beyond the range those 40 cover, batches 50 to 55 by
more than a hundred times the SPE limit, and those six and batch 37 are above the
:math:`T^2` limit for new batches as well.

Batches 40, 41 and 42 produced poor product, batch 38 was close to the quality limit, and all four
stayed in the training set. Projected the same way, each onto a model fitted without it, they sit
where the normal batches sit: at 0.70 to 0.92 times the SPE limit, where the median of all 40 is
0.84, and at no more than 0.35 times the :math:`T^2` limit. Nomikos and MacGregor (1995) also
left these four out of their reference set, holding that a reference set should carry only
batches with acceptable operation *and* acceptable product. They are
kept here so that this check can be made.

This model of the ten trajectories does not separate those four from the batches that produced
good product. That is the lesson of the case study. A model detects only what the measurements
contain, so if the cause leaves no trace in them, because the trajectory that matters is not
recorded or because the cause lies in the raw materials, no modelling of these ten tags will
reveal it.

In control engineering the condition of the batch must be *observable* through the
measurements. The remedy is to measure something else, such as the raw material properties,
and the :ref:`third case study <APPS_batch_case_fmc>` shows how such blocks are added.

.. _APPS_batch_case_dupont_lagged:

Three layouts of the same array, compared on batch 49: each keeps an event for as long as its row holds it
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	pair: batch processes; lagged unfolding
	single: batch dynamic PCA

The checks above were made on complete batches. A running batch has only part of its row, and
which part depends on how the array of batches by tags by samples is laid out as a matrix. A
model's SPE stays above its limit for as long as its row still holds the event, and the three
layouts hold it for different lengths of time: one sample in the observation-wise row, that
sample and its lags in the lagged row, every sample so far in the batchwise row. The layout also
fixes what the model can be asked of a running batch, and the table below sets the three side by
side.

A model of batchwise rows, :ref:`model A <APPS_batch_case_dupont_model_a>` or model C, has one
loading per (tag, sample) cell and describes how batches deviate from the average batch at each
sample. A model of observation-wise rows has one loading per tag and assumes the same correlation
among the tags at every sample, pooled over the batch. A model of lagged rows also assumes that
the tags move from one sample to the next in the same way at every sample; Chen and Liu (2002)
build batch monitoring on the lagged rows as *batch dynamic* PCA.

=================  ====================================  ==================  ==============================================
Layout             One row is                            Rows by columns,    A running batch at sample :math:`k`: its row,
                                                         model C's 40        and what the model can be asked
                                                         reference batches
=================  ====================================  ==================  ==============================================
Batchwise          One batch: every tag at every sample  40 by 1000          The columns after :math:`k` are missing and
                                                                             the scores are estimated from those observed.
                                                                             Is the batch so far unusual, and where is the
                                                                             rest of it heading?
Observation-wise   One sample: its ten tags              4000 by 10          Complete at every sample; nothing is
                                                                             estimated. Is this sample unusual?
Lagged, two lags   One sample: its ten tags, then the    3920 by 30          Complete from sample 2, the third; nothing is
                   same tags at the two samples before                       estimated. Is this sample unusual, given the
                                                                             two before it?
=================  ====================================  ==================  ==============================================

Every (tag, sample) cell is centred and scaled as model C scales it before the rows are formed,
so that all three layouts describe departures from the average reference batch. The
observation-wise layout of Wold and co-workers (2009) is the same arrangement with each tag
centred over all of its rows instead, so the average trajectory stays in and its components
describe the shape of the trajectories, as :ref:`the model A section
<APPS_batch_case_dupont_model_a>` says. The six components cited there for that layout were
with the average trajectory kept in. With it removed here, each sample-wise model is given model
C's three components, so the three layouts are compared with the same number of components. A
shared count is not the only fair choice, because a 30-column lagged row can carry more
components than a 10-column observation-wise one, so the code below also sweeps it.

To see the three side by side, the code fits a three-component PCA to the observation-wise rows
and to the lagged rows of the 40 reference batches of model C, and runs batch 49, which is in none
of the three reference sets, through both and through model C. The two sample-wise models have
one 95% limit each, from their 4000 or 3920 reference rows. The batchwise SPE is the residual over
the cells observed so far, so ``BatchMonitor`` gives model C a limit at every sample, from the
reference batches re-projected at that sample. The figure below shows the result over the same
window as :ref:`the raw panels of batch 49 <APPS_batch_case_dupont_batch49_raw>`.

.. code-block:: python

	from plotly.subplots import make_subplots
	from process_improve.batch import BatchMonitor
	from process_improve.multivariate import PCA

	def cells(model, group):
	    """Each batch as a (sample, tag) table in the model's scaled units: one row per sample."""
	    wide = model.unfold_and_scale(group)
	    return {b: wide.loc[b].unstack(level="tag").to_numpy() for b in wide.index}

	def lagged_rows(table, lags):
	    """One row per sample: its tags, then the same tags at each of the `lags` samples before."""
	    n = len(table)
	    return np.concatenate([table[lags - lag:n - lag] for lag in range(lags + 1)], axis=1)

	lags_of = {"observation-wise": 0, "lagged, 2 lags": 2}
	reference = cells(model_c, kept_c)
	layouts = {"batchwise": np.stack([t.ravel() for t in reference.values()]),   # model C's own rows
	           **{name: np.concatenate([lagged_rows(t, lags) for t in reference.values()])
	              for name, lags in lags_of.items()}}
	for name, rows in layouts.items():
	    print(f"{name}: {rows.shape[0]} rows by {rows.shape[1]} columns")
	# batchwise: 40 rows by 1000 columns
	# observation-wise: 4000 rows by 10 columns
	# lagged, 2 lags: 3920 rows by 30 columns

	# Three components on each sample-wise layout, as in model C, and model C itself with a limit
	# at every sample; batch 49 is in none of the three reference sets
	sample_models = {name: PCA(n_components=3).fit(pd.DataFrame(layouts[name])) for name in lags_of}
	monitor_c = BatchMonitor(model_c, conf_level=0.95).fit(kept_c)

	table_49 = cells(model_c, {49: batches[49]})[49]
	ratio = {}                                   # SPE as a multiple of its 95% limit, per sample
	for name, lags in lags_of.items():
	    model = sample_models[name]
	    spe = model.diagnose(pd.DataFrame(lagged_rows(table_49, lags))).spe
	    ratio[name] = pd.Series(np.asarray(spe) / model.spe_limit(conf_level=0.95),
	                            index=np.arange(lags, 100))
	trace = monitor_c.monitor(batches[49])
	ratio["batchwise, so far"] = pd.Series(trace.spe / trace.spe_limit,
	                                       index=trace.time - 1)   # the monitor counts from 1, this page from 0
	for name, r in ratio.items():
	    above = r.loc[40:].index[r.loc[40:] > 1]
	    unbroken = above.max() - above.min() + 1 == len(above)
	    print(f"{name}: above the limit from sample {above.min()} to {above.max()}"
	          f"{'' if unbroken else ', with gaps'}")
	# observation-wise: above the limit from sample 56 to 63
	# lagged, 2 lags: above the limit from sample 56 to 65
	# batchwise, so far: above the limit from sample 56 to 99
	observation = sample_models["observation-wise"]
	t2_49 = np.asarray(observation.diagnose(pd.DataFrame(table_49)).cumulative_hotellings_t2)[:, -1]
	print(f"observation-wise T2 at sample 64: "
	      f"{t2_49[64] / observation.hotellings_t2_limit(conf_level=0.95, judged_rows='new'):.1f}"
	      f" times its limit")           # batch 49 is a new batch, not a fitted row
	# observation-wise T2 at sample 64: 1.7 times its limit
	for name, lags in lags_of.items():         # the same comparison, at other component counts
	    last = []
	    for A in (1, 2, 3, 4, 6, 8):
	        model = PCA(n_components=A).fit(pd.DataFrame(layouts[name]))
	        spe = np.asarray(model.diagnose(pd.DataFrame(lagged_rows(table_49, lags))).spe)
	        flagged = np.flatnonzero(spe / model.spe_limit(conf_level=0.95) > 1) + lags
	        window = flagged[(flagged >= 40) & (flagged <= 80)]
	        last.append(int(window.max()))
	    print(f"{name}, last sample flagged at 1, 2, 3, 4, 6 and 8 components: {last}")
	# observation-wise, last sample flagged at 1, 2, 3, 4, 6 and 8 components: [64, 63, 63, 63, 63, 62]
	# lagged, 2 lags, last sample flagged at 1, 2, 3, 4, 6 and 8 components: [65, 65, 65, 65, 65, 65]

	fig = make_subplots(rows=2, cols=1, shared_xaxes=True, vertical_spacing=0.08,
	                    subplot_titles=("TempC-1", "SPE as a multiple of its 95% limit"))
	for b, batch in kept_c.items():
	    fig.add_trace(go.Scatter(y=batch["TempC-1"], mode="lines", line=dict(color=GREY, width=1),
	                             showlegend=False), row=1, col=1)
	fig.add_trace(go.Scatter(y=batches[49]["TempC-1"], mode="lines", line_color=ORANGE, name="batch 49"),
	              row=1, col=1)
	for name, colour in zip(ratio, ("#d4a017", "#666666", BLUE)):
	    fig.add_trace(go.Scatter(x=ratio[name].index, y=ratio[name], mode="lines+markers",
	                             line_color=colour, name=name), row=2, col=1)
	fig.add_hline(y=1.0, line_dash="dash", line_color=GREY, row=2, col=1)
	fig.update_xaxes(range=[40, 80])
	fig.update_layout(xaxis2_title="Sample [aligned time]", yaxis2_title="SPE / limit", height=600)
	fig.show()

.. figure:: ../figures/batch/batch-case-dupont-lagged-layout.png
	:source: batch/batch-case-dupont-figures.py
	:alt: Upper panel, the cooling-medium temperature of batch 49 in orange over the 40 reference batches in grey, samples 40 to 80, with the three samples that form the lagged row at sample 65 bracketed; lower panel, batch 49's SPE at every sample as a multiple of its 95% limit under the observation-wise rows, the lagged rows and the batchwise row of the batch so far, all three rising above the limit at sample 56, the observation-wise SPE returning below it at sample 64, the lagged SPE at sample 66, and the batchwise SPE staying above it to the end.
	:width: 900px
	:scale: 80
	:align: center

	Batch 49 under the three layouts, over samples 40 to 80. Upper panel: its cooling-medium
	temperature (orange), the tag carrying the largest share of its residual, over the 40 reference
	batches (grey), with the three samples that make up the lagged row at sample 65 bracketed. Lower
	panel: its SPE at every sample as a multiple of each layout's 95% limit. What differs between
	the layouts is how long each keeps the event in its row.

Within the window shown, all three flag batch 49 at sample 56, the sample at which its record
leaves the plateau, and they differ in what they carry forward. Over samples 56 to 65 that record
is a straight line in every tag, as :ref:`the raw panels of batch 49
<APPS_batch_case_dupont_batch49_raw>` show, and is probably interpolated. What the three layouts
keep or forget here is therefore a displaced stretch of record with no variation from one sample
to the next, not a measured movement of the ten tags. Before the event the batchwise curve runs
nearer its limit than the other two: an SPE summed over the hundreds of cells observed so far
varies less from batch to batch, relative to its limit, than one summed over ten cells.

The observation-wise row holds only the current sample, so its SPE is back inside the limit at
sample 64, while the recorded cooling-medium temperature of batch 49 is still below the others. The
displacement that remains at that sample lies along the three components, where Hotelling's
:math:`T^2` still reads 1.7 times its limit, not off them.

The lagged row holds the two preceding samples as well, so its SPE stays out through sample 65:
the row at sample 65 still contains sample 63, the last sample the observation-wise row flags, as
the bracket in the upper panel shows. That ordering is a property of the rows rather than of the
fitting: over component counts from one to eight the lagged row is the last to clear its limit
every time.

The batchwise row of the batch so far holds every cell observed, so its SPE stays out to the last
sample of the batch.

For someone running the process, the layouts differ in what the monitor needs and what it keeps.
The observation-wise and lagged rows estimate nothing (from sample 2 on, for the lagged row) and
keep an event for as many samples after it as they have lags, none and two here. Whether that is
wanted depends on the question being asked. Neither forecasts how the batch will end. The
batchwise row has columns for the samples still to come, and the model was fitted on them:
:ref:`the SBR case study <APPS_batch_case_sbr_online>` runs that check sample by sample on a
running batch and :ref:`forecasts the rest of it <APPS_batch_case_sbr_online_prediction>` from
the cells observed so far, treating the remaining columns as missing data, and :ref:`the
mid-course correction page <APPS_batch_mcc>` chooses the future setpoint columns among them.

References and readings
~~~~~~~~~~~~~~~~~~~~~~~

The full list of readings on batch data is on the :ref:`batch process monitoring page
<APPS_batch_readings>`; this page lists what it draws on.

* Paul Nomikos and John F. MacGregor, "`Multivariate SPC charts for monitoring batch
  processes <https://literature.learnche.org/item/34/multivariate-spc-charts-for-monitoring-batch-processes>`_",
  *Technometrics*, **37**, 41-59, 1995. The source of the data and of the list of batches
  with poor final quality.

* Paul Nomikos and John F. MacGregor, "`Monitoring batch processes using multiway principal
  component analysis <https://literature.learnche.org/item/30/monitoring-batch-processes-using-multiway-principal-component-analysis>`_",
  *AIChE Journal*, **40**, 1361-1375, 1994. The batchwise unfolding used on this page.

* Paul Nomikos, "`Detection and diagnosis of abnormal batch operations based on multi-way
  principal component analysis <https://literature.learnche.org/item/64/detection-and-diagnosis-of-abnormal-batch-operations-based-on-multi-way-principal-component-analysis>`_",
  *ISA Transactions*, **35**, 259-266, 1996. The contribution plots of batch 49 and the
  cause found for its event.

* Paul Nomikos, `Statistical process control of batch processes <https://literature.learnche.org/item/154/statistical-process-control-of-batch-processes>`_,
  Ph.D thesis, McMaster University, 1995.

* Svante Wold, Nouna Kettaneh-Wold, John F. MacGregor and Kevin G. Dunn, "`Batch process
  modeling and MSPC <https://literature.learnche.org/item/155/batch-process-modeling-and-mspc>`_",
  *Comprehensive Chemometrics*, **2**, chapter 2.10, 163-197, 2009. Sets out the two unfolding
  layouts,
  and analyses batch 49 of this dataset on-line.

* Junghui Chen and Kun-Chih Liu, "`On-line batch process monitoring using dynamic PCA and
  dynamic PLS models <https://doi.org/10.1016/S0009-2509(01)00366-9>`_", *Chemical Engineering
  Science*, **57**, 63-75, 2002. The lagged layout, as batch dynamic PCA and PLS, with on-line
  monitoring built on it.

* Johan A. Westerhuis, Theodora Kourti and John F. MacGregor, "`Comparing alternative
  approaches for multivariate statistical analysis of batch process data <https://literature.learnche.org/item/162/comparing-alternative-approaches-for-multivariate-statistical-analysis-of-batch-process-data>`_",
  *Journal of Chemometrics*, **13**, 397-413, 1999. Sets out the six ways of unfolding a
  three-way batch array, and compares them on these data and on the SBR data.
