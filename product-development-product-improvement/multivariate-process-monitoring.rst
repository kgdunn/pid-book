.. _APPS_multivariate_monitoring:

Multivariate process monitoring case studies
=============================================

.. index::
	single: multivariate process monitoring (MSPC)
	pair: multivariate process monitoring; applications
	pair: process monitoring; latent variable modelling
	single: multivariate statistical process control (MSPC)
	see: MSPC; multivariate statistical process control (MSPC)

Chapter 3 introduced the toolkit of univariate process monitoring -- the
:ref:`Shewhart chart <monitoring_shewhart_chart>`,
:ref:`CUSUM <monitoring_CUSUM_charts>` and :ref:`EWMA <monitoring_EWMA>` -- and
applied them one variable at a time. That works when the process problem
appears as a change in a single tag, but real industrial faults usually
distort several variables at once, in directions that respect the
correlation structure of the process. A chart that watches each tag on its own does not see the joint
shift; it can either miss the fault entirely or, more often, raise the alarm
only after the disturbance has grown large enough to be visible in one
variable. The first part of this section sets out *what* a latent variable
model lets us monitor and *how* the monitoring charts are built; the rest is
a worked example on the same mineral flotation cell mentioned in
:ref:`an earlier chapter <SECTION-process-monitoring>`, where we build a
Shewhart chart on a single variable, then a
multivariate-statistical-process-control (MSPC) chart on all five
variables, and compare what each one detects. The
:ref:`closing section <APPS_multivariate_monitoring_literature>` then places the example among
published case studies on larger processes.

.. _LVM_monitoring:

Monitoring with latent variable methods
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Any variable can be monitored using control charts, as we saw in the earlier section on :ref:`process monitoring <SECTION-process-monitoring>`. The main purpose of these charts is to rapidly distinguish between two types of operation: in-control and out-of-control. We also aim to have a minimum number of false alarms (type I error: we raise an alarm when one isn't necessary) and the lowest number of false negatives possible (type II error, when an alarm should be raised, but we don't pick up the problem with the chart). We used Shewhart charts, CUSUM and EWMA charts to achieve these goals.

Consider the case of two variables, called :math:`x_1` and :math:`x_2`, each with its own control chart in the figure. These could be time-oriented data, or just measurements from various sequential batches of material. The main point is that each variable's :math:`3\sigma` Shewhart control limits flag only one of the 50 observations: sample 30, on the :math:`x_1` chart, which is discussed below. It may not be apparent, but these two variables are negatively correlated with each other: as :math:`x_1` increases, the :math:`x_2` value decreases.

.. figure:: ../figures/monitoring/two-axis-monitoring-plot.png
	:alt: Joint scatter plot of two negatively correlated variables with their T-squared ellipse, beside each variable's own control chart, marking one sample that only the ellipse flags and one that only a control chart flags
	:scale: 70
	:width: 900px
	:align: center

Rearranging the axes at 90 degrees to each other, and plotting the joint scatter plot of the two variables in the upper left corner reveals the negative correlation, if you didn't notice it initially. The ellipse is the 99.9% Hotelling's :math:`T^2` limit for the two variables jointly, a different level from the 99.73% of each pair of :math:`3\sigma` limits. It is clear that sample 11, marked and labelled in all three panels, is very different from the other samples. It is not an outlier from the perspective of :math:`x_1`, nor of :math:`x_2`, but jointly it is an outlier. This particular batch of materials would result in very different process operation and final product quality to the other samples. Yet a producer using separate control charts for :math:`x_1` and :math:`x_2` would not pick up this problem.

Sample 30, marked in the same three panels, shows the disagreement running the other way. Its :math:`x_1` value falls outside that variable's own :math:`3\sigma` limit, so the :math:`x_1` chart raises an alarm, while its :math:`x_2` value is unremarkable. Jointly, though, it sits inside the ellipse. A low :math:`x_1` together with a high :math:`x_2` is the direction in which these two variables move anyway, and the ellipse reaches furthest in that direction, so the pair of measurements is ordinary even though one of them on its own is not. Reacting to that alarm means stopping a process that is behaving normally: a type I error, and a cost paid in lost production rather than in lost quality.

So the two views disagree in both directions. A sample can be inside every univariate limit and still be jointly unusual, as sample 11 is, and a sample can breach a univariate limit and still be jointly ordinary, as sample 30 is. The limits are different shapes: the univariate charts together mark out a rectangle, while the joint limit is an ellipse tilted along the correlation. Neither shape contains the other.

While using univariate control charts is *necessary* to pick up problems, univariate charts are not *sufficient* to pick up all quality problems if the variables are correlated. The key point here is that **quality is a multivariate attribute**. All our measurements on a system must be jointly within the limits of common operation. Using only univariate control charts will raise the type II error: an alarm should be raised, but we don't pick up the problem with the charts.

Let's take a look at how process monitoring can be improved when dealing with *many attributes* (many variables). We note here that the same charts are used: Shewhart, CUSUM and EWMA charts, the only difference is that we replace the variables in the charts with variables from a *latent variable model*. We monitor instead the:

	*	scores from the model, :math:`t_1, t_2, \ldots, t_A`
	*	Hotelling's :math:`T^2 = \displaystyle \sum_{a=1}^{a=A}{\left(\dfrac{t_{a}}{s_a}\right)^2}`
	*	SPE value

The last two values are particularly appealing: they measure the on-the-plane and off-the-plane variation respectively, compressing :math:`K` measurements into 2 very compact summaries of the process.

There are a few other good reasons to use latent variables models:

	*	The scores are uncorrelated with each other in the data used to build the model, and the residuals of those rows are orthogonal to the scores, so |T2| and SPE describe two separate kinds of deviation. Two charts in place of :math:`K` also keep the overall false alarm rate low, because that rate grows with the number of charts that are watched.

	*	There are far fewer scores than original variables on the process, yet the scores capture all the essential variation in the original data, leading to fewer monitoring charts on the operators' screens.

	*	We can calculate the scores, |T2| and SPE values even if there are missing data present; conversely, univariate charts have gaps when sensors go off-line.

	*	Rather than waiting for laboratory final quality checks, we can use the automated measurements from our process. There are many more of these measurements, so they will be correlated -- we have to use latent variable tools. The process data are usually measured with better precision (less noise) than the lab values, and they are measured at a much higher frequency (often once per second). Furthermore, if a problem is detected in the lab values, then we would have to come back to these process data anyway to uncover the reason for the problem.

	*	But by far, one of the most valuable attributes of the process data is the fact that they are measured in real-time. The residence time in complex processes can be in the order of hours to days, going from start to end. Having to wait till much later in time to detect problems, based on lab measurements can lead to monetary losses as off-spec product must be discarded or reworked. Conversely, having the large quantity of data available in real-time means we can detect faults as they occur (making it much easier to decode what went wrong). But we need to use a tool that handles these highly correlated measurements.

A paper that outlines the reasons for multivariate monitoring is by John MacGregor, "`Using on-line process data to improve quality: Challenges for statisticians <https://literature.learnche.org/item/75/using-on-line-process-data-to-improve-quality-challenges-for-statisticians>`_", *International Statistical Review*, **65**, p 309-323, 1997.

We will look at the steps for phase I (building the monitoring charts) and phase II (using the monitoring charts).

Phase I: building the control chart
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

The procedure for building a multivariate monitoring chart, i.e. the phase I steps:

	*	Collect the relevant process data for the system being monitored. The preference is to collect the measurements of all attributes that characterize the system being monitored. Some of these are direct measurements, others might have to be calculated first.

	*	Assemble these measurements into a matrix |X|.

	*	As we did with univariate control charts, remove observations (rows) from |X| that are from out-of control operation, then build a latent variable model (either PCA or PLS). The objective is to build a model using only data that is from in-control operation.

	*	In all real cases the practitioner seldom knows which observations are from in-control operation, so this is an iterative step.

		*	Prune out observations which have high |T2| and SPE (after verifying they are outliers).

		*	Prune out variables in |X| that have low :math:`R^2`. The model does not describe such a variable, so once it is removed it needs its own univariate chart if it is still to be monitored.

	*	The observations that are pruned out are excellent testing data that can be set aside and used later to verify the detection limits for the scores, |T2| and SPE.

	*	The control limits depend on the type of variable:

		*	Each score has variance of :math:`s_a^2`, so this can be used to derive the Shewhart or EWMA control limits. If each row of |X| is one observation (or one subgroup mean) and each new row is plotted as it arrives, the Shewhart limits for score :math:`a` are :math:`\pm 3 s_a`.

		*	Hotelling's |T2| and SPE have limits provided by the software (we do not derive here how these limits are calculated, though it is not difficult).

		However, do not feel that these control limits are fixed. Adjust them up or down, using your testing data to find the desirable levels of type I and type II error.

	*	Keep in reserve some "known good" data to test what the type I error level is; also keep some "known out-of-control" data to assess the type II error level.

Phase II: using the control chart
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

The phase II steps, when we now wish to apply this quality chart on-line, are similar to the phase II steps for :ref:`univariate control charts <monitoring_general_approach>`. Calculate the scores, SPE and Hotelling's :math:`T^2` for the new observation, :math:`\mathbf{x}'_\text{new}`, as described in the :ref:`section on using an existing PCA model <LVM-using-a-PCA-model>`. Then plot these new quantities, rather than the original variables. The only other difference is how to deal with an alarm.

The usual phase II approach when an alarm is raised is to investigate the variable that raised the alarm, and use your engineering knowledge of the process to understand why it was raised. When using scores, SPE and |T2|, we actually have a bit more information, but the approach is generally the same: use your engineering knowledge, in conjunction with the relevant contribution plot.

	*	A score variable, e.g. :math:`t_a` raised the alarm. We :ref:`derived earlier <LVM_interpreting_scores>` that the contribution to each score was :math:`t_{\text{new},a} = x_{\text{new},1} \,\, p_{1,a} + x_{\text{new},2} \,\, p_{2,a} + \ldots + x_{\text{new},k} \,\, p_{k,a} + \ldots + x_{\text{new},K} \,\, p_{K,a}`. It indicates which of the original :math:`K` variables contributed most to the very high or very low score value.

	*	SPE alarm. The contribution to SPE for a new observation was derived in an :ref:`earlier section <LVM-interpreting-SPE-residuals>` as well; it is conveniently shown using a barplot of the :math:`K` elements in the vector below. These are the variables most associated with the broken correlation structure.

		.. math::
			\mathbf{e}'_{\text{new}} &= \mathbf{x}'_\text{new} - \hat{\mathbf{x}}'_\text{new} = \mathbf{x}'_\text{new} - \mathbf{t}'_\text{new} \mathbf{P}'\\
			  				&= \begin{bmatrix}(x_{\text{new},1} - \hat{x}_{\text{new},1}) & (x_{\text{new},2} - \hat{x}_{\text{new},2}) & \ldots & (x_{\text{new},k} - \hat{x}_{\text{new},k}) &  \ldots & (x_{\text{new},K} - \hat{x}_{\text{new},K})\end{bmatrix}

	*	|T2| alarm: an alarm in |T2| implies one or more scores are large. In many cases it is sufficient to go investigate the score(s) that caused the value of :math:`T^2_\text{new}` to be large. Though as long as the SPE value is below its alarm level, many practitioners will argue that a high |T2| value really isn't an alarm at all; it indicates that the observation is multivariately in-control (on the plane), but beyond the boundaries of what has been observed when the model was built. Our advice is to consider this point tentative: investigate it further (it might well be an interesting operating point that still produces good product).

.. _APPS_multivariate_monitoring_flotation:

The flotation cell
~~~~~~~~~~~~~~~~~~

`Flotation <https://openmv.net/info/flotation-cell>`_ is the workhorse
separation step in mineral processing. Finely ground ore is mixed with water and a
collector reagent into a slurry, fed into an agitated tank, and aerated from
below. Hydrophobic particles (the valuable mineral) attach to the rising
bubbles and concentrate in the froth at the surface; hydrophilic particles
(the gangue) stay in the pulp and leave through the tailings stream. The product is the
froth that overflows. The data come from a zinc-lead flotation cell, where five process
tags are recorded about every 30 seconds. The data set gives their names but not their units:

* ``Feed rate``: the slurry feed into the cell,
* ``Upstream pH``: the pH at a point before the cell,
* ``CuSO4 added``: the copper sulphate dose, an activator used to make the zinc
  mineral more responsive to the collector,
* ``Pulp level``: the level of the pulp, where the froth begins,
* ``Air flow rate``: the aeration of the cell.

The data set has 2922 rows, sampled about every 30 seconds for roughly 25 hours
(the evening of 15 December 2004 and most of 16 December), with one gap of 28
minutes that falls inside one phase-1 subgroup (the charts below flag the same phase-2 points
without that subgroup). The first 479 observations (all of 15 December 2004 and the first sample
of 16 December) were visibly unsettled and make a poor in-control reference,
so we discard them entirely. Phase 1 is the next 1000 observations (125
4-minute subgroups of 8 samples, plenty for fitting a 2-component PCA model
on five variables) and phase 2 is everything after
that (1443 observations). Both the univariate chart limits
and the multivariate model are built on phase 1, and both charts are then
evaluated on phase 2.

Loading the data and setting up the phase split:

.. code-block:: python

	import numpy as np
	import pandas as pd
	import plotly.graph_objects as go
	from plotly.subplots import make_subplots
	from process_improve.multivariate import PCA, MCUVScaler

	flot = pd.read_csv("https://openmv.net/file/flotation-cell.csv")
	num = flot.drop(columns=["Date and time"])

	N_DROP = 479           # discard the unsettled startup stretch
	N_PHASE1_RAW = 1000    # next 1000 raw obs (125 subgroups of 8)
	phase1 = num.iloc[N_DROP : N_DROP + N_PHASE1_RAW].reset_index(drop=True)
	phase2 = num.iloc[N_DROP + N_PHASE1_RAW :].reset_index(drop=True)
	print(f"phase1 shape: {phase1.shape}  phase2 shape: {phase2.shape}")

	when = pd.to_datetime(flot["Date and time"], dayfirst=True)
	gap = when.diff().dt.total_seconds()
	hours = (when.iloc[-1] - when.iloc[0]).total_seconds() / 3600
	print(f"{len(flot)} rows over {hours:.1f} hours; median interval {gap.median():.0f} s")
	# 2922 rows over 25.3 hours; median interval 31 s
	print(f"longest gap: {gap.max() / 60:.0f} minutes, before row {gap.idxmax()}")
	# longest gap: 28 minutes, before row 1427

This gives 1000 raw phase-1 observations and 1443 raw phase-2 observations.

.. _APPS_multivariate_monitoring_univariate:

Univariate Shewhart chart on the pulp level
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

For the univariate side of the comparison we pick the ``Pulp level`` tag. An operator
adjusts this level to control the residence time and the recovery.
Before fixing a subgroup size we look at how autocorrelated the raw
30-second observations are; Shewhart limits assume the underlying noise is
independent between samples, and an inflated false-alarm rate from
ignoring autocorrelation would not be informative. Here is the
autocorrelation function of ``Pulp level`` on phase 1, with the
:math:`\pm 1.96/\sqrt{N}` band drawn in for the standard 95% noise
envelope:

.. code-block:: python

	def acf(x, nlags):
	    xc = np.asarray(x, dtype=float) - float(np.mean(x))
	    var = float((xc ** 2).sum())
	    return np.array([(xc[: len(xc) - k] * xc[k:]).sum() / var
	                     for k in range(nlags + 1)])

	nlags = 40
	rho = acf(phase1["Pulp level"].values, nlags)
	ci = 1.96 / np.sqrt(len(phase1))

	fig = go.Figure(go.Bar(x=list(range(len(rho))), y=rho, marker_color="#4c72b0"))
	fig.add_hline(y=0, line_color="black", line_width=0.6)
	fig.add_hline(y=ci, line_color="red", line_dash="dash",
		annotation_text=f"95% noise band (±{ci:.3f})")
	fig.add_hline(y=-ci, line_color="red", line_dash="dash")
	fig.update_layout(xaxis_title="Lag (30-second samples)", yaxis_title="ACF",
		title="Autocorrelation of Pulp level on phase 1",
		height=380, margin=dict(l=70, r=20, t=50, b=50))
	fig.show()

.. figure:: ../figures/monitoring/Flotation-MSPC-acf.png
	:alt: Autocorrelation of Pulp level on phase 1, with the 95% noise band.
	:width: 850px
	:scale: 80
	:align: center

	Sample autocorrelation function of ``Pulp level`` on the 1000 raw
	phase-1 observations. The lag-to-lag autocorrelation first falls
	within the :math:`\pm 1.96/\sqrt{N}` noise band around lag 9, then
	there is a slow negative-then-positive oscillation that reflects
	real periodic structure in the flotation cell, not noise.

The short-range autocorrelation is large (:math:`\rho_1` is 0.89,
and :math:`\rho_k` does not drop within the noise band until
:math:`k \approx 9`) so monitoring the raw 30-second samples with
Shewhart limits would over-flag. Averaging each block of :math:`n = 8`
consecutive samples into a 4-minute subgroup mean takes us through the
most autocorrelated lags; the residual
oscillation at longer lags is process behaviour that we want the chart to
*see*, not noise we want to smooth out. We therefore use :math:`n_\text{sub} = 8`
throughout the case study, for both the univariate chart below and the
multivariate model in the next section.

With the subgroup size fixed, we follow the same recipe as in :ref:`the
Shewhart chapter <monitoring_shewhart_chart>`: compute the phase-1
subgroup means and standard deviations, turn them into target / lower /
upper limits, and apply those limits to the phase-2 subgroups:

.. code-block:: python

	from math import gamma, sqrt

	def subgroup(x, n_sub):
	    """Reshape a 1-D time series into (n_groups, n_sub) without the
	    trailing partial subgroup."""
	    n_groups = len(x) // n_sub
	    return np.asarray(x[: n_groups * n_sub]).reshape((n_groups, n_sub))

	n_sub = 8
	sub_p1 = subgroup(phase1["Pulp level"].values, n_sub)
	sub_p2 = subgroup(phase2["Pulp level"].values, n_sub)

	xbar_p1 = sub_p1.mean(axis=1)
	s_p1 = sub_p1.std(axis=1, ddof=1)
	xbar_p2 = sub_p2.mean(axis=1)

	target = xbar_p1.mean()
	sbar = s_p1.mean()
	a_n = sqrt(2) * gamma(n_sub / 2) / (sqrt(n_sub - 1) * gamma((n_sub - 1) / 2))
	sigma_hat = sbar / a_n
	lcl = target - 3 * sigma_hat / sqrt(n_sub)
	ucl = target + 3 * sigma_hat / sqrt(n_sub)
	print(f"Pulp level Shewhart: target={target:.2f}  LCL={lcl:.2f}  UCL={ucl:.2f}")

	first_alarm_p2 = int(np.where((xbar_p2 < lcl) | (xbar_p2 > ucl))[0][0])
	print(f"first phase-2 alarm at subgroup index {first_alarm_p2}")

The 99.7% Shewhart limits on Pulp level come out at :math:`30.12 \pm 2.72`
(LCL = 27.40, UCL = 32.83), and the **first phase-2 alarm appears at
subgroup 2**. Subgroups are numbered from 0, so this is the third subgroup,
which is complete about 12 minutes into the monitoring period. The limits
are tight, though: 54 of the 125 phase-1 subgroup means, the data the limits
were estimated from, fall outside them. That is the autocorrelation at work.
The half-width assumes that the subgroup means have a standard deviation of
:math:`\hat{\sigma}/\sqrt{8} = 0.91`, where :math:`\hat{\sigma} = 2.56` comes
from the *within*-subgroup spread. Consecutive 30-second samples inside a
subgroup stay close to each other, so that spread understates how much the
subgroup means move from one subgroup to the next: their standard deviation
is 3.55, about four times larger. A chart with these limits alarms on 43% of
its own reference period, so its phase-2 alarm at subgroup 2 carries little
weight on its own.

.. code-block:: python

	outside_p1 = int(((xbar_p1 < lcl) | (xbar_p1 > ucl)).sum())
	print(f"phase-1 subgroups outside the limits: {outside_p1} of {len(xbar_p1)}")
	# phase-1 subgroups outside the limits: 54 of 125
	outside_p2 = int(((xbar_p2 < lcl) | (xbar_p2 > ucl)).sum())
	print(f"phase-2 subgroups outside the limits: {outside_p2} of {len(xbar_p2)}")
	# phase-2 subgroups outside the limits: 36 of 180
	print(f"sigma_hat={sigma_hat:.2f}  sigma_hat/sqrt(n)={sigma_hat / sqrt(n_sub):.2f}  "
	      f"sd of subgroup means={xbar_p1.std(ddof=1):.2f}")
	# sigma_hat=2.56  sigma_hat/sqrt(n)=0.91  sd of subgroup means=3.55

	# Estimate the spread from the subgroup means themselves; this carries
	# the between-subgroup movement the within-subgroup deviation misses.
	sigma_between = xbar_p1.std(ddof=1)
	lcl_b, ucl_b = target - 3 * sigma_between, target + 3 * sigma_between
	outside_p1_b = int(((xbar_p1 < lcl_b) | (xbar_p1 > ucl_b)).sum())
	outside_p2_b = int(((xbar_p2 < lcl_b) | (xbar_p2 > ucl_b)).sum())
	print(f"between-subgroup limits: LCL={lcl_b:.2f}  UCL={ucl_b:.2f}")
	# between-subgroup limits: LCL=19.45  UCL=40.78
	print(f"outside in phase 1: {outside_p1_b}; outside in phase 2: {outside_p2_b}")
	# outside in phase 1: 1; outside in phase 2: 0

One remedy is to estimate the spread from the subgroup means rather than
from within the subgroups. The limits then widen to :math:`30.12 \pm 10.66`
(LCL = 19.45, UCL = 40.78): one phase-1 subgroup falls outside them, and no
phase-2 subgroup does. Which construction to prefer depends on the purpose
of the chart. Limits from the within-subgroup spread react quickly and alarm
often; limits from the between-subgroup spread are quiet in phase 1 and do
not flag the phase-2 upset on this tag at all. The figure below keeps the
within-subgroup limits, the textbook construction, and shows the phase-1
subgroups (in black) and the phase-2 subgroups (in blue) with those limits
carried across; the comparison with the multivariate chart returns to the
difference.

.. code-block:: python

	x_all = np.concatenate([xbar_p1, xbar_p2])
	idx_p1 = np.arange(len(xbar_p1))
	idx_p2 = np.arange(len(xbar_p1), len(x_all))

	fig = go.Figure()
	fig.add_trace(go.Scatter(x=idx_p1, y=xbar_p1, mode="lines+markers",
		line=dict(color="black"), marker=dict(size=4, color="black"),
		name="Phase 1 (training, 125 subgroups)"))
	fig.add_trace(go.Scatter(x=idx_p2, y=xbar_p2, mode="lines+markers",
		line=dict(color="#1f77b4"), marker=dict(size=4, color="#1f77b4"),
		name="Phase 2 (monitoring, 180 subgroups)"))
	fig.add_hline(y=target, line_color="grey", line_dash="dot",
		annotation_text="target")
	fig.add_hline(y=ucl, line_color="red", line_dash="dash",
		annotation_text="UCL (3 sigma)")
	fig.add_hline(y=lcl, line_color="red", line_dash="dash",
		annotation_text="LCL (3 sigma)")
	fig.add_vline(x=len(xbar_p1) - 0.5, line_color="grey", line_dash="dot",
		annotation_text="phase 1 / 2")
	fig.update_layout(xaxis_title="Subgroup index (4 min each)",
		yaxis_title="Pulp level (subgroup mean)", height=380,
		margin=dict(l=70, r=20, t=40, b=50))
	fig.show()

.. figure:: ../figures/monitoring/Flotation-MSPC-shewhart.png
	:alt: Shewhart chart of Pulp level subgroup means across phase 1 and phase 2 with 3-sigma limits.
	:width: 900px
	:scale: 80
	:align: center

	Shewhart chart on ``Pulp level`` (subgroup size 8, 4-minute aggregation):
	phase-1 subgroups in black, phase-2 subgroups in blue, 3-sigma limits
	(``LCL = 27.40`` and ``UCL = 32.83``) carried across from phase 1. The
	first phase-2 alarm sits at subgroup 2; 54 of the 125 phase-1 subgroups
	are also outside the limits, because the within-subgroup spread that set
	them understates the movement between subgroups.

With limits set the textbook way the ``Pulp level`` chart alarms at phase-2
subgroup 2, but it alarms on 43% of the reference subgroups and on only 20%
of the phase-2 subgroups (36 of 180), so that alarm is not evidence that the
chart detected the change. The question for the multivariate model is therefore not
"can we detect faster than this?" but "what does watching all five tags
jointly tell us that watching one of them cannot?".

.. _APPS_multivariate_monitoring_pca:

Multivariate model on phase 1
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

For a like-for-like comparison with the Shewhart chart above, the
multivariate analysis uses the same :math:`n_\text{sub} = 8` aggregation:
each block of eight consecutive 30-second observations becomes one
4-minute subgroup mean, and we fit and monitor on those. Otherwise the
multivariate machinery would be picking up within-subgroup noise that
the Shewhart chart has averaged away, and the comparison later
in the section would be unfair.

.. code-block:: python

	def subgroup_means(df, n_sub):
	    """Average each block of n_sub consecutive rows into a single row."""
	    n_groups = len(df) // n_sub
	    arr = df.values[: n_groups * n_sub].reshape((n_groups, n_sub, df.shape[1]))
	    return pd.DataFrame(arr.mean(axis=1), columns=df.columns)

	p1_sub = subgroup_means(phase1, n_sub)
	p2_sub = subgroup_means(phase2, n_sub)
	print(f"phase 1 subgroups: {p1_sub.shape}   phase 2 subgroups: {p2_sub.shape}")

This gives 125 phase-1 subgroups and 180 phase-2 subgroups. We centre
and scale the 5 tags using their phase-1 subgroup means and standard
deviations, then fit a PCA model with :math:`A = 2` components on phase 1 only. The
cumulative :math:`R^2_X` tells us how much joint variability each latent
variable picks up:

.. code-block:: python

	scaler = MCUVScaler().fit(p1_sub)
	model = PCA(n_components=2).fit(scaler.transform(p1_sub))
	print("R^2 cumulative (2 components):", model.r2_cumulative_.values)

	model3 = PCA(n_components=3).fit(scaler.transform(p1_sub))
	print("R^2 cumulative (3 components):", model3.r2_cumulative_.values)

A 2-component model captures :math:`R^2_X \approx [0.36, 0.66]` (36% and an
extra 30%, for a cumulative 66%), and a third component adds another 15%.
Two components are enough to demonstrate the monitoring idea, so we proceed
with the 2-component model.

``Air flow rate`` barely moves in phase 1, so scaling it to unit variance gives
that small movement the same weight as the movement of the other four tags, and
a later change in air flow would show as a large scaled deviation:

.. code-block:: python

	air = phase1["Air flow rate"]
	print(f"{air.nunique()} distinct values; standard deviation "
	      f"{100 * air.std() / air.mean():.2f}% of the mean")
	# 12 distinct values; standard deviation 0.19% of the mean

The score plot of phase 1 with the 95% Hotelling's :math:`T^2` ellipse shows
where the in-control operating region lies in score space. The ellipse is
drawn for the subgroups the model was fitted to, ``judged_rows="fitted"``
(:ref:`which observations a limit judges <LVM-Hotellings-T2-judged-rows>`):

.. code-block:: python

	model.score_plot(pc_horiz=1, pc_vert=2, judged_rows="fitted").show()

.. figure:: ../figures/monitoring/Flotation-MSPC-score-phase1.png
	:alt: Phase-1 score plot of the flotation cell with the 95% T^2 ellipse.
	:width: 600px
	:scale: 80
	:align: center

	Phase-1 score plot (125 subgroup means from the training stretch) with
	the 95% :math:`T^2` ellipse drawn in. Nearly all the subgroups sit
	inside the ellipse, with no separate cluster.

The phase-1 scores show no separate clusters and no points far outside the
ellipse; their centre is at the origin by construction, because the model is
fitted to centred data. The loadings tell us which raw
tags align with each latent direction:

.. code-block:: python

	print(model.loadings_.round(2).T.to_string())
	#    Feed rate  Upstream pH  CuSO4 added  Pulp level  Air flow rate
	# 1       0.52         0.40         0.49        0.34           0.47
	# 2       0.46        -0.39         0.51       -0.49          -0.36

	for a in (1, 2):
	    p = model.loadings_.iloc[:, a - 1]
	    fig = go.Figure(go.Bar(x=p.index, y=p.values, marker_color="#4c72b0"))
	    fig.add_hline(y=0, line_color="black", line_width=0.6)
	    fig.update_layout(yaxis_title=f"p{a} loading", height=320,
	        margin=dict(l=70, r=20, t=20, b=80))
	    fig.show()

.. figure:: ../figures/monitoring/Flotation-MSPC-loadings.png
	:alt: Loading bar plots for the first two principal components of the flotation model.
	:width: 900px
	:scale: 80
	:align: center

	First and second loading vectors as bar plots. All five loadings on
	:math:`p_1` are positive and of similar size (0.34 to 0.52): it is the
	direction along which every tag rises and falls together. :math:`p_2` contrasts ``Feed rate`` and
	``CuSO4 added`` (positive, 0.46 and 0.51) with ``Pulp level``,
	``Upstream pH`` and ``Air flow rate`` (negative, -0.49 to -0.36).

.. _APPS_multivariate_monitoring_phase2:

Monitoring phase 2 with :math:`T^2` and SPE
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

To monitor phase 2, we project each new subgroup mean onto the model and
read out two diagnostics:

* the Hotelling's :math:`T^2` score on the model plane (how unusual the
  subgroup is *within* the in-control subspace), and
* the squared prediction error SPE (how far off the model plane the
  subgroup sits -- i.e. how much of the joint structure is *not* explained
  by the model). ``process_improve`` reports SPE on the square-root scale,
  as a distance from the plane, and its ``spe_limit`` is on the same scale.

``PCA.diagnose`` returns both, alongside the per-subgroup scores. The
phase-2 subgroups are new rows to the model, so their :math:`T^2` and SPE
limits are the wider ones for new observations, ``judged_rows="new"``:

.. code-block:: python

	result = model.diagnose(scaler.transform(p2_sub))
	t2 = result.cumulative_hotellings_t2.iloc[:, -1]
	spe = result.spe
	t2_lim = float(model.hotellings_t2_limit(conf_level=0.95, judged_rows="new"))
	spe_lim = float(model.spe_limit(conf_level=0.95, judged_rows="new"))
	print(f"95% T^2 limit: {t2_lim:.2f}")
	print(f"95% SPE limit: {spe_lim:.2f}")
	# 95% SPE limit: 2.33

	flagged_t2 = t2[t2 > t2_lim]
	flagged_spe = spe[spe > spe_lim]
	first_t2 = int(flagged_t2.index[0]) if len(flagged_t2) else None
	first_spe = int(flagged_spe.index[0]) if len(flagged_spe) else None
	print(f"first T^2 alarm at phase-2 subgroup {first_t2}")
	print(f"first SPE alarm at phase-2 subgroup {first_spe}")
	print(f"phase-2 subgroups above the limit: T^2 {len(flagged_t2)}, SPE {len(flagged_spe)}, "
	      f"of {len(t2)}")
	# phase-2 subgroups above the limit: T^2 176, SPE 168, of 180

	# The phase-1 subgroups are the rows the model was fitted to, so their T^2 and
	# SPE are judged by the limits for fitted rows
	t2_lim_fitted = float(model.hotellings_t2_limit(conf_level=0.95, judged_rows="fitted"))
	spe_lim_fitted = float(model.spe_limit(conf_level=0.95, judged_rows="fitted"))
	fitted = model.diagnose(scaler.transform(p1_sub))
	t2_p1 = fitted.cumulative_hotellings_t2.iloc[:, -1]
	print(f"95% T^2 limit for fitted rows: {t2_lim_fitted:.2f}")
	# 95% T^2 limit for fitted rows: 5.90
	print(f"phase-1 subgroups above the limit: T^2 {int((t2_p1 > t2_lim_fitted).sum())}, "
	      f"SPE {int((fitted.spe > spe_lim_fitted).sum())}, of {len(t2_p1)}")
	# phase-1 subgroups above the limit: T^2 4, SPE 6, of 125

The 95% T² limit is 6.24 and the 95% SPE limit is 2.33. **The first
phase-2 SPE alarm comes at subgroup 0 and the first T² alarm at subgroup
3** (subgroups are numbered from 0, so these alarms come 4 and 16 minutes into
the monitoring period). Drawing the two multivariate traces side by
side with their 95% limits:

.. code-block:: python

	fig = make_subplots(rows=2, cols=1, shared_xaxes=True, vertical_spacing=0.07,
		subplot_titles=("Hotelling's T^2 on phase 2", "SPE on phase 2"))
	fig.add_trace(go.Scatter(x=t2.index, y=t2.values, mode="lines",
		line=dict(color="#1f77b4"), name="T^2", showlegend=False),
		row=1, col=1)
	fig.add_hline(y=t2_lim, line_color="red", line_dash="dash",
		annotation_text="95%", row=1, col=1)
	fig.add_trace(go.Scatter(x=spe.index, y=spe.values, mode="lines",
		line=dict(color="#d62728"), name="SPE", showlegend=False),
		row=2, col=1)
	fig.add_hline(y=spe_lim, line_color="red", line_dash="dash",
		annotation_text="95%", row=2, col=1)
	fig.update_xaxes(title_text="Phase-2 subgroup index (4 min each)", row=2, col=1)
	fig.update_yaxes(title_text="T^2", row=1, col=1)
	fig.update_yaxes(title_text="SPE", row=2, col=1)
	fig.update_layout(height=560, margin=dict(l=70, r=20, t=60, b=50))
	fig.show()

.. figure:: ../figures/monitoring/Flotation-MSPC-t2-spe.png
	:alt: Hotelling's T^2 and SPE traces on the phase-2 flotation subgroups with 95% limits.
	:width: 900px
	:scale: 80
	:align: center

	Hotelling's :math:`T^2` (top, 95% limit at 6.24) and SPE (bottom, 95%
	limit at 2.33) on the 180 phase-2 subgroups. The SPE first crosses
	its limit at subgroup 0, the :math:`T^2` at subgroup 3; both stay
	elevated through the rest of the monitoring period.

Both diagnostics rise within the first few subgroups and stay elevated
for the rest of phase 2: :math:`T^2` is above its limit on 176 of the 180
subgroups and SPE on 168. A model that flags nearly all of a 12-hour period
is reporting a lasting change in how the cell is run, not a brief upset. The
data cannot say whether that later operation is a fault or a second normal
operating point. If it is normal operation, the nine overnight hours of
phase 1 are too narrow a reference, and the model would be built on a longer
period that covers both.

.. _APPS_multivariate_monitoring_contribution:

Diagnosing the alarm: contribution plot
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The :math:`T^2` and SPE statistics tell us *that* the operation has moved
away from the phase-1 reference; the contribution plot tells us *which* tags carry the alarm.
``PCA.t2_contributions(X)`` splits each subgroup's :math:`T^2` into one
signed term per variable: the subgroup's scaled value for that variable,
multiplied by the sum over the components of the score divided by its
variance and the variable's loading. The terms of a row add up to that
row's :math:`T^2`, so a bar chart of the row at the alarm shows where the
statistic comes from. The method takes the preprocessed data rather than
the score vector, because the decomposition needs the subgroup's own
values:

.. code-block:: python

	first_alarm = int(flagged_t2.index[0])
	contribs = model.t2_contributions(scaler.transform(p2_sub)).loc[first_alarm]
	print(contribs.round(2).to_dict())
	# {'Feed rate': 0.48, 'Upstream pH': 6.44, 'CuSO4 added': 2.22,
	# 'Pulp level': 0.68, 'Air flow rate': -0.49}
	print(round(float(contribs.sum()), 2), round(float(t2.loc[first_alarm]), 2))
	# 9.32 9.32
	print(scaler.transform(p2_sub).loc[first_alarm].round(1).to_dict())
	# {'Feed rate': 0.5, 'Upstream pH': 5.9, 'CuSO4 added': 2.8,
	# 'Pulp level': 0.7, 'Air flow rate': -0.4}

	fig = go.Figure(go.Bar(x=contribs.index, y=contribs.values,
		marker_color="#4c72b0"))
	fig.add_hline(y=0, line_color="black", line_width=0.6)
	fig.update_layout(
		title=f"T^2 contributions at phase-2 subgroup {first_alarm} (first T^2 alarm)",
		yaxis_title="Contribution to T^2", height=380,
		margin=dict(l=70, r=20, t=60, b=80))
	fig.show()

.. figure:: ../figures/monitoring/Flotation-MSPC-contributions.png
	:alt: Per-variable T^2 contributions at the first phase-2 T^2 alarm.
	:width: 700px
	:scale: 80
	:align: center

	Per-variable contributions to :math:`T^2` at phase-2 subgroup 3 (first
	:math:`T^2` alarm; :math:`T^2 = 9.3` against a 95% limit of 6.24).
	``Upstream pH`` carries 6.4 of the 9.3 and ``CuSO4 added`` 2.2; the
	other three tags contribute less than 0.7 each. ``Air flow rate`` is
	slightly negative: it sits on the opposite side of the model centre
	from where the other tags pull.

At the first :math:`T^2` alarm the shift is **not spread evenly over the
five tags**. ``Upstream pH`` is 5.9 scaled standard deviations above its
phase-1 mean and ``CuSO4 added`` is 2.8 above; ``Pulp level``, the tag the
univariate chart watches, is only 0.7 above. The contribution plot points
the operator at the upstream pH and the copper sulphate (activator) dosing first, from a
chart that was not built around either tag. That is the step a univariate
chart cannot take: a limit on one tag can report that the tag is off, but
not which of the other four moved with it, or by how much relative to their
normal spread.

.. _APPS_multivariate_monitoring_compare:

One model in place of five univariate charts
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

To make the comparison concrete we plot the ``Pulp level`` subgroup mean
(left axis, blue) and the multivariate Hotelling's :math:`T^2` (right
axis, red) on the same time axis -- 180 phase-2 subgroups, each four
minutes apart:

.. code-block:: python

	fig = make_subplots(specs=[[{"secondary_y": True}]])
	x = np.arange(len(t2))
	univ_p2 = subgroup_means(phase2[["Pulp level"]], n_sub)["Pulp level"].values
	fig.add_trace(go.Scatter(x=x, y=univ_p2, mode="lines+markers",
		line=dict(color="#1f77b4"), marker=dict(size=3),
		name="Pulp level (subgroup mean, left)"), secondary_y=False)
	fig.add_hline(y=target, line_color="#1f77b4", line_dash="dot", opacity=0.6)
	fig.add_hline(y=ucl, line_color="#1f77b4", line_dash="dash", opacity=0.6)
	fig.add_hline(y=lcl, line_color="#1f77b4", line_dash="dash", opacity=0.6)

	fig.add_trace(go.Scatter(x=x, y=t2.values, mode="lines+markers",
		line=dict(color="#d62728"), marker=dict(size=3),
		name="Hotelling's T^2 (right)"), secondary_y=True)
	fig.add_hline(y=t2_lim, line_color="#d62728", line_dash="dash", opacity=0.6)
	fig.add_vline(x=first_alarm_p2, line_color="#1f77b4", line_dash="dot")
	fig.add_vline(x=first_t2, line_color="#d62728", line_dash="dot")

	fig.update_yaxes(title_text="Pulp level", color="#1f77b4", secondary_y=False)
	fig.update_yaxes(title_text="Hotelling's T^2", color="#d62728", secondary_y=True)
	fig.update_xaxes(title_text="Phase-2 subgroup index (4 min each)")
	fig.update_layout(height=440, margin=dict(l=70, r=70, t=40, b=60))
	fig.show()

.. figure:: ../figures/monitoring/Flotation-MSPC-comparison.png
	:alt: Dual-axis overlay of Pulp-level subgroups and Hotelling's T^2 on phase 2.
	:width: 950px
	:scale: 80
	:align: center

	Phase-2 ``Pulp level`` subgroup mean (left axis, blue) and Hotelling's
	:math:`T^2` of the 5-variable subgroup mean (right axis, red), on a
	shared subgroup-index x-axis. Dashed lines are the limits of each chart
	(3-sigma for ``Pulp level``, 95% for :math:`T^2`); vertical dotted lines
	mark the first alarm on each chart. ``Pulp level`` crosses its limits now
	and then throughout phase 2, as it does in phase 1, while :math:`T^2`
	leaves its limit at subgroup 3 and stays above it.

``Pulp level`` is one tag of five. A chart on each tag, with limits at three
standard deviations of its phase-1 subgroup means (the between-subgroup
construction of the :ref:`univariate section <APPS_multivariate_monitoring_univariate>`),
shows which of them moved:

.. code-block:: python

	centre, spread = p1_sub.mean(), p1_sub.std(ddof=1)
	out_p1 = (p1_sub - centre).abs() > 3 * spread
	out_p2 = (p2_sub - centre).abs() > 3 * spread
	for tag in p1_sub.columns:
	    first = int(np.argmax(out_p2[tag].values)) if out_p2[tag].any() else None
	    print(f"{tag:14s} phase 1: {int(out_p1[tag].sum())}   "
	          f"phase 2: {int(out_p2[tag].sum()):3d}   first: {first}")
	# Feed rate      phase 1: 0   phase 2:  25   first: 52
	# Upstream pH    phase 1: 0   phase 2:  65   first: 1
	# CuSO4 added    phase 1: 0   phase 2: 157   first: 22
	# Pulp level     phase 1: 1   phase 2:   0   first: None
	# Air flow rate  phase 1: 0   phase 2:   0   first: None

	# The multivariate limits at the 99.73% level of a 3-sigma chart
	t2_lim_3s = float(model.hotellings_t2_limit(conf_level=0.9973, judged_rows="new"))
	spe_lim_3s = float(model.spe_limit(conf_level=0.9973, judged_rows="new"))
	print(f"first alarm at 99.73%: T^2 at subgroup {int(np.argmax(t2.values > t2_lim_3s))}, "
	      f"SPE at subgroup {int(np.argmax(spe.values.ravel() > spe_lim_3s))}")
	# first alarm at 99.73%: T^2 at subgroup 4, SPE at subgroup 1

Putting the charts side by side:

* The **univariate Shewhart chart on Pulp level**, with limits from the
  within-subgroup spread, alarms on 54 of the 125 phase-1 subgroups and on
  36 of the 180 phase-2 subgroups. With limits from the between-subgroup
  spread it alarms once in phase 1 and not at all in phase 2.
* The **univariate chart on Upstream pH**, with limits from the
  between-subgroup spread, has no phase-1 alarm and first alarms at
  phase-2 subgroup 1.
* The **multivariate** :math:`T^2` -- on the *same* 4-minute subgroups
  -- alarms at subgroup 3, after 16 minutes, and on 4 of the 125 phase-1
  subgroups against the limit for fitted rows, 5.90 (about 6 would be
  expected at 95%).
* The **multivariate SPE** -- the off-plane residual -- alarms on the
  very first phase-2 subgroup, after 4 minutes, and on 6 of the 125
  phase-1 subgroups against the limit for fitted rows.

Two observations:

1. Five univariate charts detect this change about as fast as the model
   does. SPE at its 95% limit alarms one subgroup before the
   ``Upstream pH`` chart at its 3-sigma limits; with every limit at
   99.73%, both alarm at subgroup 1 and :math:`T^2` at subgroup 4. The
   data do not show a joint change that every univariate chart misses,
   which is the situation of sample 11 in the :ref:`opening figure
   <LVM_monitoring>`.
2. What the multivariate model adds is **one place to look**. Two
   statistics watch all five tags, and the contribution decomposition at
   the first :math:`T^2` alarm attributes most of the statistic to
   ``Upstream pH``, with ``CuSO4 added`` second and ``Pulp level`` a
   minor term. Five separate charts show the same tags; the model ranks
   them by how far each moved relative to its normal spread.

Both kinds of chart aggregate the same data into the same 4-minute
subgroups, so the one-subgroup lead of SPE does not come from faster
sampling. It comes from the lower confidence level of its limit, and it
disappears at matched limits.

Catching the change early gives the operator time to act before the
disturbance moves downstream. That action is manual and made for a special
cause, which is what separates :ref:`monitoring from feedback control
<monitoring_is_not_feedback_control>`. The price of admission is a model -- not three chart
limits, but a 2-component PCA on a phase-1 stretch -- and the running cost
is a single ``model.diagnose(scaler.transform(new_row))`` per new
observation.

.. note::

	A few practical considerations not pursued here but worth flagging:

	* **Re-fitting**. The phase-1 / phase-2 split is a static demonstration;
	  in production the model has to be kept current. Several strategies
	  are in routine use: re-fit periodically on the most recent stretch of
	  fresh data; re-fit *reactively* when the alarm rate climbs above
	  some threshold (simple, but it can produce frustrating false alarms
	  if "alarm rate" is just measuring a real but slow drift the operator
	  is already aware of); or use a *recursive* model that updates
	  from each new in-control observation and stores no window of data.
	  `Kadlec, Grbić and Gabrys (2011)
	  <https://literature.learnche.org/item/106/review-of-adaptation-mechanisms-for-data-driven-soft-sensors>`_
	  review adaptation mechanisms under three headings: moving-window
	  techniques, recursive adaptation and ensembles of models. The same
	  considerations apply to the :ref:`Kappa soft sensor
	  <APPS_soft_sensors_case_kamyr>` discussed in a later section.
	* **Autocorrelation**. The 30-second sampling makes consecutive
	  observations highly correlated. A practical deployment usually
	  monitors the 4-minute subgroup mean rather than every 30-second
	  sample, as this section does. Subgrouping removes the short-range
	  correlation but not the slower oscillation in ``Pulp level``, so the
	  limits also have to be set from the spread of the subgroup means, as
	  the :ref:`univariate section <APPS_multivariate_monitoring_univariate>`
	  shows.
	* **Contribution plots are correlational**. A high :math:`T^2`
	  contribution from ``Upstream pH`` says that tag is far from its
	  phase-1 level along the directions of the model, not that it is the
	  *cause* of the change. Diagnosis is for
	  the process engineer with knowledge of the unit operation.

.. _APPS_multivariate_monitoring_literature:

Published case studies, from detecting a fault to a system that stays in use
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

A PCA or PLS model of a process in its normal operation turns many correlated tags into two
monitoring statistics, :math:`T^2` along the model and SPE off it, plus a contribution plot that
names the tags behind an alarm. For the people running the process, that is two charts to watch
in place of one per tag, and a bar plot to read when either chart alarms. The flotation cell has
five tags. The published case studies below apply the same three steps (a :ref:`model of a
reference period <LVM_monitoring>`, :ref:`both statistics on new data
<APPS_multivariate_monitoring_phase2>`, :ref:`contributions at an alarm
<APPS_multivariate_monitoring_contribution>`) to reactors, refineries and dryers with many more
tags.

`Kresta, MacGregor and Marlin (1991)
<https://literature.learnche.org/item/9/multivariate-statistical-monitoring-of-process-operating-performance>`_
set out the scheme as a multivariate counterpart of the Shewhart chart, on simulations of a
fluidized bed reactor and an extractive distillation column. `MacGregor and Kourti (1995)
<https://literature.learnche.org/item/16/statistical-process-control-of-multivariate-processes>`_
and `Kourti and MacGregor (1995)
<https://literature.learnche.org/item/31/process-analysis-monitoring-and-diagnosis-using-multivariate-projection-methods>`_
review the methods for process data :math:`\mathbf{X}` together with quality data
:math:`\mathbf{Y}`, for continuous and batch processes. Both include the monitoring of a continuous
polymerization process and of an industrial batch process; the first adds a mineral processing
plant, the second the catalytic cracking section of a refinery. `Kourti and MacGregor (1996)
<https://literature.learnche.org/item/81/multivariate-spc-methods-for-process-and-product-monitoring>`_
set the projection charts beside Hotelling's :math:`T^2` on the original variables, which suits a
small set of variables that are not close to collinear, and illustrate the methods on a simulated
high-pressure low-density polyethylene (LDPE) reactor.

On a plant with several units, the tags can be grouped into one block per unit, so that a chart
points to the unit as well as to the tags. `MacGregor and co-workers (1994)
<https://literature.learnche.org/item/29/process-monitoring-and-diagnosis-by-multiblock-pls-method>`_
build multiblock PLS charts for each section of a simulated tubular LDPE reactor and for the
reactor as a whole. The website of the :ref:`LDPE data set <LVM-LDPE-case-study>` used in the PLS
exercises points to this paper; the last 4 of its 54 rows show an impurity in the ethylene feed
developing. `Westerhuis, Kourti and MacGregor (1998)
<https://literature.learnche.org/item/95/analysis-of-multiblock-and-hierarchical-pca-and-pls-models>`_
show that consensus PCA and multiblock PLS can be calculated from an ordinary PCA or PLS when the
variables are scaled the same way. `Qin, Valle and Piovoso (2001)
<https://literature.learnche.org/item/165/on-unifying-multiblock-analysis-with-application-to-decentralized-process-monitoring>`_
use that equivalence to compute block and variable contributions to SPE and :math:`T^2` from an
ordinary model, on an industrial polyester film process.

An alarm on :math:`T^2` or SPE is one number computed from every tag, so it says that the
process has moved but not which tags moved. `Miller, Swanson and Heckler (1998)
<https://literature.learnche.org/item/78/contribution-plots-a-missing-link-in-multivariate-quality-control>`_
call this a missing link in multivariate quality control, and propose contribution plots for an
individual score and for the residual. The :math:`T^2` contributions used at the :ref:`flotation
alarm <APPS_multivariate_monitoring_contribution>` add the score contributions over the
components, each weighted by its score divided by the score's variance. `Alvarez,
Brandolin and Sánchez (2007)
<https://literature.learnche.org/item/21/on-the-variable-contributions-to-the-d-statistic>`_
split the D-statistic, computed in the original variables rather than in the scores, into one
contribution per variable, which avoids choosing a number of components, and explain what a
negative contribution means. Hotelling's :math:`T^2` is a squared Mahalanobis distance, and `De
Maesschalck, Jouan-Rimbaud and Massart (2000)
<https://literature.learnche.org/item/67/the-mahalanobis-distance>`_ set out that distance in the
original variables and in the space of the principal components.

A contribution plot names the tags that moved with a fault, not which fault it was.
`Yoon and MacGregor (2001)
<https://literature.learnche.org/item/90/fault-diagnosis-with-multivariate-statistical-models-part-i-using-steady-state-fault-signatures>`_
add data from past faults: each known fault is stored as a direction in the model space and in
the residual space, and a new fault is isolated by the angles between its direction and those in
the library. `Yoon and MacGregor (2000)
<https://literature.learnche.org/item/89/statistical-and-causal-model-based-approaches-to-fault-detection-and-isolation>`_
compare these models from historical data with causal models from first principles or plant
tests, and find that the two approaches differ mainly in the model and data they are built from,
with complementary strengths. Both papers use a simulated continuous stirred-tank reactor.

The same models serve troubleshooting from historical data, where nothing is monitored on-line.
`Skagerberg, MacGregor and Kiparissides (1992)
<https://literature.learnche.org/item/27/multivariate-data-analysis-applied-to-low-density-polyethylene-reactors>`_
use PLS on a simulated LDPE process to relate the process variables to each other, to build
multivariate control charts, and to build :ref:`inferential models <APPS_soft_sensors>`.
`García-Muñoz and co-workers (2003)
<https://literature.learnche.org/item/24/troubleshooting-of-an-industrial-batch-process-using-multivariate-methods>`_
use plant data from an industrial batch dryer to find why its product often missed the quality
specification; the :ref:`batch dryer case study <APPS_batch_case_fmc>` is built on those data.

Running such a system on a plant raises questions that a simulation does not. `Kourti (2002)
<https://literature.learnche.org/item/87/process-analysis-and-abnormal-situation-detection-from-theory-to-practice>`_
reviews on-line systems on large industrial processes, with the pitfalls at each stage from data
acquisition through modelling to on-line use. `Kourti (2003)
<https://literature.learnche.org/item/120/abnormal-situation-detection-three-way-data-and-projection-methods-robust-data-archiving-and-modeling-for-industrial-applications>`_
covers batch operations and the startups and grade changes of continuous plants, where the tags
are related over time as well as to each other, and how such data should be stored. `Kourti
(2005)
<https://literature.learnche.org/item/88/application-of-latent-variable-methods-to-process-control-and-multivariate-statistical-process-control-in-industry>`_
shows that compressing and reconstructing each tag on its own can create correlations that the
process does not have. `Miletic and co-workers (2004)
<https://literature.learnche.org/item/18/an-industrial-perspective-on-implementing-on-line-applications-of-multivariate-statistics>`_
draw on their own on-line installations to set out the technical and non-technical factors in
building an application that stays in use.

Further reading
~~~~~~~~~~~~~~~

Foundational MSPC papers
^^^^^^^^^^^^^^^^^^^^^^^^

* James V. Kresta, John F. MacGregor and Thomas E. Marlin, "`Multivariate statistical monitoring of process operating performance <https://literature.learnche.org/item/9/multivariate-statistical-monitoring-of-process-operating-performance>`_", *Canadian Journal of Chemical Engineering*, **69**, 35-47, 1991.

* John F. MacGregor and Theodora Kourti, "`Statistical process control of multivariate processes <https://literature.learnche.org/item/16/statistical-process-control-of-multivariate-processes>`_", *Control Engineering Practice*, **3**, 403-414, 1995.

* Theodora Kourti and John F. MacGregor, "`Process analysis, monitoring and diagnosis using multivariate projection methods <https://literature.learnche.org/item/31/process-analysis-monitoring-and-diagnosis-using-multivariate-projection-methods>`_", *Chemometrics and Intelligent Laboratory Systems*, **28**, 3-21, 1995.

* Theodora Kourti and John F. MacGregor, "`Multivariate SPC methods for process and product monitoring <https://literature.learnche.org/item/81/multivariate-spc-methods-for-process-and-product-monitoring>`_", *Journal of Quality Technology*, **28**, 409-428, 1996.

* Johan A. Westerhuis, Theodora Kourti and John F. MacGregor, "`Analysis of multiblock and hierarchical PCA and PLS models <https://literature.learnche.org/item/95/analysis-of-multiblock-and-hierarchical-pca-and-pls-models>`_", *Journal of Chemometrics*, **12**, 301-321, 1998.

* Theodora Kourti, "`Process analysis and abnormal situation detection: From theory to practice <https://literature.learnche.org/item/87/process-analysis-and-abnormal-situation-detection-from-theory-to-practice>`_", *IEEE Control Systems*, **22**, 10-25, 2002.

* Theodora Kourti, "`Abnormal situation detection, three-way data and projection methods; robust data archiving and modeling for industrial applications <https://literature.learnche.org/item/120/abnormal-situation-detection-three-way-data-and-projection-methods-robust-data-archiving-and-modeling-for-industrial-applications>`_", *Annual Reviews in Control*, **27**, 131-139, 2003.

* Theodora Kourti, "`Application of latent variable methods to process control and multivariate statistical process control in industry <https://literature.learnche.org/item/88/application-of-latent-variable-methods-to-process-control-and-multivariate-statistical-process-control-in-industry>`_", *International Journal of Adaptive Control and Signal Processing*, **19**, 213-246, 2005.

Fault detection and diagnosis
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

* Seongkyu Yoon and John F. MacGregor, "`Statistical and causal model-based approaches to fault detection and isolation <https://literature.learnche.org/item/89/statistical-and-causal-model-based-approaches-to-fault-detection-and-isolation>`_", *AIChE Journal*, **46**, 1813-1824, 2000.

* Seongkyu Yoon and John F. MacGregor, "`Fault diagnosis with multivariate statistical models part I: Using steady state fault signatures <https://literature.learnche.org/item/90/fault-diagnosis-with-multivariate-statistical-models-part-i-using-steady-state-fault-signatures>`_", *Journal of Process Control*, **11**, 387-400, 2001.

* Paige Miller, Ronald E. Swanson and Charles E. Heckler, "`Contribution plots: A missing link in multivariate quality control <https://literature.learnche.org/item/78/contribution-plots-a-missing-link-in-multivariate-quality-control>`_", *Applied Mathematics and Computer Science*, **8**, 775-792, 1998.

* Carlos R. Alvarez, Adriana Brandolin and Mabel C. Sánchez, "`On the variable contributions to the D-statistic <https://literature.learnche.org/item/21/on-the-variable-contributions-to-the-d-statistic>`_", *Chemometrics and Intelligent Laboratory Systems*, **88**, 189-196, 2007.

* Roy De Maesschalck, Delphine Jouan-Rimbaud and D. Luc Massart, "`The Mahalanobis distance <https://literature.learnche.org/item/67/the-mahalanobis-distance>`_", *Chemometrics and Intelligent Laboratory Systems*, **50**, 1-18, 2000.

* Joe Qin, Sergio Valle and Michael J. Piovoso, "`On unifying multiblock analysis with application to decentralized process monitoring <https://literature.learnche.org/item/165/on-unifying-multiblock-analysis-with-application-to-decentralized-process-monitoring>`_", *Journal of Chemometrics*, **15**, 715-742, 2001.

Industrial troubleshooting case studies
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

* Bert Skagerberg, John F. MacGregor and Costas Kiparissides, "`Multivariate data analysis applied to low-density polyethylene reactors <https://literature.learnche.org/item/27/multivariate-data-analysis-applied-to-low-density-polyethylene-reactors>`_", *Chemometrics and Intelligent Laboratory Systems*, **14**, 341-356, 1992.

* John F. MacGregor, Christiane M. Jaeckle, Costas Kiparissides and M. Koutoudi, "`Process monitoring and diagnosis by multiblock PLS methods <https://literature.learnche.org/item/29/process-monitoring-and-diagnosis-by-multiblock-pls-method>`_", *AIChE Journal*, **40**, 826-838, 1994.

* Salvador García-Muñoz, Theodora Kourti, John F. MacGregor, Arthur G. Mateos and Gerald Murphy, "`Troubleshooting of an industrial batch process using multivariate methods <https://literature.learnche.org/item/24/troubleshooting-of-an-industrial-batch-process-using-multivariate-methods>`_", *Industrial and Engineering Chemistry Research*, **42**, 3592-3601, 2003.

* Ivan Miletic, Shannon Quinn, Michael Dudzic, Vit Vaculik and Marc Champagne, "`An industrial perspective on implementing on-line applications of multivariate statistics <https://literature.learnche.org/item/18/an-industrial-perspective-on-implementing-on-line-applications-of-multivariate-statistics>`_", *Journal of Process Control*, **14**, 821-836, 2004.

Theses (McMaster University)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^

* Carol F. Slama, `Multivariate statistical analysis of data from an industrial fluidized catalytic cracking process using PCA and PLS <https://literature.learnche.org/item/59/multivariate-statistical-analysis-of-data-from-an-industrial-fluidized-catalytic-cracking-process-using-pca-and-pls>`_, Masters thesis, 1991.

* Carl Duchesne, `Improvement of processes and product quality through multivariate data analysis <https://literature.learnche.org/item/46/improvement-of-processes-and-product-quality-through-multivariate-data-analysis>`_, Ph.D thesis, 2000.

* François Yacoub, `Learning from data using latent variable methods <https://literature.learnche.org/item/112/learning-from-data-using-latent-variable-methods>`_, Ph.D thesis, 2006.

* Emily Nichols, `Latent variable methods: Case studies in the food industry <https://literature.learnche.org/item/113/latent-variable-methods-case-studies-in-the-food-industry>`_, Masters thesis, 2011.
