.. _monitoring_CUSUM_charts:

CUSUM charts
==============

.. index::
	see: cumulative sum; CUSUM

We :ref:`showed earlier <monitoring_sluggish_shewhart_chart>` that the Shewhart chart is not too sensitive to detecting shifts in the mean. Depending on the subgroup size, :math:`n`, we showed that it can take several consecutive samples before a warning or action limit is triggered. The cumulative sum chart, or :index:`CUSUM chart <pair: CUSUM; process monitoring>` (E. S. Page, "`Continuous inspection schemes <https://doi.org/10.1093/biomet/41.1-2.100>`_", *Biometrika*, **41**, 100-115, 1954), allows more rapid detection of these shifts away from a target value, :math:`T`.

The following equation shows how this chart works.

.. _monitoring_eqn_CUSUM-derivation:

.. math::
	:label: CUSUM-derivation

	S_0 &= (x_0 - T) \\
	S_1 &= (x_0 - T) + (x_1 - T) = S_0 + (x_1 - T) \\
	S_2 &= (x_0 - T) + (x_1 - T) + (x_2 - T) = S_1 + (x_2 - T) \\
	\\
	\text{In general}\qquad S_t &= S_{t-1} + (x_t - T)

.. code-block:: python

	import numpy as np
	import plotly.graph_objects as go
	from plotly.subplots import make_subplots

	# A seeded example: an in-control series (mu = 20, sigma = 3),
	# and a copy with a 0.4 sigma shift from t = 150 onward.
	rng = np.random.default_rng(17)
	mu, sigma, n_samples, shift_at = 20, 3, 201, 150
	base = rng.normal(mu, sigma, n_samples)
	shifted = base.copy()
	shifted[shift_at:] += 0.4 * sigma

	S_base = np.cumsum(base - mu)       # CUSUM, no shift
	S_shift = np.cumsum(shifted - mu)   # CUSUM, with the shift

	# V-mask, anchored on the newest point: arm slope K is half the
	# 1.2-unit shift to detect; half-width H at that point is 5 sigma.
	K, H = 0.5 * 0.4 * sigma, 5 * sigma
	anchor = n_samples - 1
	apex_x, tail_x = anchor + H / K, anchor - 60

	def add_v_mask(fig, S, row):
	    for sign in (-1, 1):
	        arm_y = S[anchor] + sign * K * (apex_x - tail_x)
	        fig.add_trace(go.Scatter(x=[apex_x, tail_x],
	                                 y=[S[anchor], arm_y],
	                                 mode="lines", line_color="red"),
	                      row=row, col=1)
	    # The short vertical line: the mask's half-width H at the newest point.
	    fig.add_trace(go.Scatter(x=[anchor, anchor],
	                             y=[S[anchor] - H, S[anchor] + H],
	                             mode="lines", line_color="red"),
	                  row=row, col=1)

	titles = ("Case 1, raw data: no shift",
	          "Case 1: S(t), with the V-mask on the newest point",
	          "Case 2, raw data: 0.4 sigma shift at t=150",
	          "Case 2: S(t): points cross the lower arm of the mask")
	fig = make_subplots(rows=4, cols=1, subplot_titles=titles)
	fig.add_trace(go.Scatter(y=base, mode="markers"), row=1, col=1)
	fig.add_trace(go.Scatter(y=S_base, mode="lines+markers",
	                         marker_size=3), row=2, col=1)
	add_v_mask(fig, S_base, row=2)
	fig.add_trace(go.Scatter(y=shifted, mode="markers"), row=3, col=1)
	fig.add_trace(go.Scatter(y=S_shift, mode="lines+markers",
	                         marker_size=3), row=4, col=1)
	add_v_mask(fig, S_shift, row=4)
	fig.update_layout(height=1000, showlegend=False)
	fig.show()

.. figure:: ../figures/monitoring/explain-CUSUM.png
	:source: monitoring/monitoring_chapter_figures.py
	:alt: Four stacked panels: raw data and CUSUM with a V-mask for a process with no shift, then raw data and CUSUM with a V-mask for a process whose mean shifts at sample 150
	:width: 750px
	:align: center
	:scale: 90

Values of :math:`S_t` are the values plotted on the y-axis of a CUSUM chart. During a period of stable, in-control operation around the target :math:`T`, the deviations :math:`x_t - T` are random errors with a mean of zero. Their running sum, :math:`S_t`, also has an expected value of zero, but it does not stay near zero: for independent deviations the variance of a sum grows with the number of terms, so the typical distance of :math:`S_t` from zero grows in proportion to :math:`\sigma\sqrt{t}`.

So imagine a CUSUM chart where at some time point the process mean shifts up by :math:`\Delta` units, causing future values of :math:`x_t` to be :math:`x_t + \Delta` instead. Now the summation in the last equation of :eq:`CUSUM-derivation` has an extra :math:`\Delta` term added at each step to :math:`S_t`. Every point will build up an accumulation of :math:`\Delta`, which shows up as a positive or negative slope in the CUSUM chart.

The CUSUM chart is extremely sensitive to small changes. The example chart is shown here for a process where the mean is :math:`\mu=20`, and :math:`\sigma=3`. A small shift of :math:`0.4 \times 3 = 1.2` units (i.e from 20 to 21.2) occurs at :math:`t=150`. This shift is almost imperceptible in the raw data (see the 3rd row in the figure). However, the CUSUM chart rapidly picks up the shift by showing a consistent rising slope.

This figure also shows how the CUSUM chart is used with a V-shaped mask, one on each of the two CUSUM plots; the mask is described below. Notice that there are no lower and upper bounds for :math:`S_t`. A process that is on target will show a "wandering" value of :math:`S`, moving up and down. The second row in the figure shows how much of this movement occurs even when the process is in control; it is the growth of the running sum described above, and not a sign of a shift.

What is of interest however is a persistent change in slope in the CUSUM chart. The angle of the superimposed :index:`V-mask` is the control limit: the narrower the mouth of the mask, the more sensitive the CUSUM chart is to deviations from the target. Both the type I and II error are set by the angle of the V and the leading distance (the distance from the short vertical line to the apex of the V).

The mask drawn in the figure is anchored on the newest point and is slid along as each new sample arrives. Its arms have a slope of 0.6 units per sample, half of the 1.2-unit shift to be detected, and the mask half-width at the newest point (the short vertical line) is 15 units, or :math:`5\sigma`; the apex therefore lies a lead distance of :math:`15/0.6 = 25` samples ahead. These two values reappear as the reference value :math:`K` and the decision interval :math:`H` of the tabular form below.

The process is considered in control as long as all points are within the arms of the V shape.  At the position drawn, the mask in the second row of the plot shows "in control" behaviour, while the mask in the fourth row detects the process mean has shifted, and an alarm should be raised.

Once the process has been investigated the CUSUM value, :math:`S_t` is often reset to zero; though other resetting strategies exist. A tabular version of the CUSUM chart also exists, and it is the form used in most software systems. Rather than a single sum, it keeps two one-sided sums that accumulate only the deviations beyond a small reference value :math:`K`, and it signals when either sum exceeds a decision interval :math:`H`:

.. math::
	:label: CUSUM-tabular

	C_t^{+} &= \max\left(0,\ C_{t-1}^{+} + (x_t - T) - K\right) \\
	C_t^{-} &= \max\left(0,\ C_{t-1}^{-} - (x_t - T) - K\right)

The :index:`reference value <single: reference value (CUSUM)>` :math:`K` is usually set to half the shift you want to detect: :math:`K = \frac{1}{2}\,\delta\,\sigma` for a shift of :math:`\delta` standard deviations. The :index:`decision interval <single: decision interval (CUSUM)>` :math:`H` is chosen to give an acceptable in-control :ref:`average run length <monitoring_arl>`; with :math:`K = 0.5\sigma`, the setting for a :math:`1\sigma` shift, :math:`H` is commonly :math:`4\sigma` or :math:`5\sigma`. An alarm is raised the first time :math:`C_t^{+} > H` or :math:`C_t^{-} > H`, after which the offending sum is reset to zero. These two parameters, :math:`K` and :math:`H`, play the same role as the angle and lead distance of the V-mask, and are what you will set in software such as Minitab.
In the ``process_improve`` package that accompanies this book they are the ``k`` and ``h`` arguments
of ``ControlChart(variant="cusum").calculate_limits(...)``, both in units of :math:`\sigma`.

:math:`K` and :math:`H` have to be chosen together. A smaller :math:`K` subtracts less from each deviation, so the sums wander further while the process is on target and reach a given :math:`H` sooner. The average run length measures the effect: it is the average number of samples until the chart signals, written :math:`\text{ARL}_0` while the process is on target (the interval between false alarms) and :math:`\text{ARL}_1` after a shift (the delay to detect it). The simulation below estimates both for three settings, with deviations in units of :math:`\sigma` and the :math:`0.4\sigma` shift of the V-mask example.

.. code-block:: python

	# Average run length of the tabular CUSUM, by simulation. Deviations x_t - T
	# are in units of sigma, so K and H are too. Each sequence runs until its
	# first alarm; the ARL is the average sample number of that alarm.
	def cusum_arl(K, H, shift=0.0, n_sequences=2000, seed=11):
	    rng = np.random.default_rng(seed)
	    upper, lower = np.zeros(n_sequences), np.zeros(n_sequences)
	    first_alarm = np.zeros(n_sequences)
	    t = 0
	    while (first_alarm == 0).any():
	        t += 1
	        deviation = rng.normal(shift, 1.0, n_sequences)
	        upper = np.maximum(0, upper + deviation - K)
	        lower = np.maximum(0, lower - deviation - K)
	        first_alarm[(first_alarm == 0) & ((upper > H) | (lower > H))] = t
	    return first_alarm.mean()

	for K, H in [(0.5, 5), (0.2, 5), (0.2, 10)]:
	    print(f"K = {K} sigma, H = {H} sigma: "
	          f"ARL0 = {cusum_arl(K, H):.0f}, ARL1 = {cusum_arl(K, H, shift=0.4):.0f}")
	# K = 0.5 sigma, H = 5 sigma: ARL0 = 468, ARL1 = 61
	# K = 0.2 sigma, H = 5 sigma: ARL0 = 52, ARL1 = 19
	# K = 0.2 sigma, H = 10 sigma: ARL0 = 494, ARL1 = 43

The V-mask example pairs :math:`K = 0.2\sigma` with :math:`H = 5\sigma`. That setting detects the :math:`0.4\sigma` shift soonest of the three, but on a process that is on target it raises a false alarm about every 50 samples, and each one is an investigation for the people running the process. Raising :math:`H` to :math:`10\sigma` makes false alarms about as rare as with :math:`K = 0.5\sigma`, and still detects the :math:`0.4\sigma` shift sooner than that chart does. A CUSUM tuned to a small shift therefore keeps its false alarms rare only with a wider decision interval than the :math:`4\sigma` to :math:`5\sigma` quoted for a :math:`1\sigma` shift.

The purpose of this section is not to provide a full design procedure for the V-mask, only to explain the CUSUM concept to put the next section on EWMA control charts in perspective.
