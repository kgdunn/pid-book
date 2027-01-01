.. _monitoring_EWMA:

EWMA charts
==============

.. index::
	see: exponentially weighted moving average; EWMA
	pair: EWMA; process monitoring

The two previous charts highlight 2 extremes of monitoring charts. On the one hand, each point on a Shewhart chart is calculated from the current subgroup alone: the chart has no "memory" of earlier points. On the other hand, a CUSUM chart has an infinite memory, all the way back to the time the chart was started or reset at :math:`t=0` (see the :ref:`equation in the prior section <monitoring_eqn_CUSUM-derivation>`). The limits of all three charts in this chapter are derived for independent observations.

We will see that the EWMA (exponentially weighted moving average) chart (S. W. Roberts, "`Control chart tests based on geometric moving averages <https://doi.org/10.1080/00401706.1959.10489860>`_", *Technometrics*, **1** (3), 239-250, 1959) spans these two extremes through a single adjustable weight, :math:`\lambda`, chosen between 0 and 1. As :math:`\lambda \rightarrow 1`, the EWMA chart behaves more as a Shewhart chart, giving only weight to the most recent observation. As :math:`\lambda \rightarrow 0`, the EWMA gives nearly equal weight to all past observations, as a CUSUM chart does. Depending on the weight :math:`\lambda`, the user can pick where between these two extremes to operate. The rest of this section derives the chart, shows how :math:`\lambda` sets the weight given to past data, and gives the control limits.

From the moving average to the EWMA
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

As a stepping stone to the EWMA chart, consider first the simple :index:`moving average` (MA) chart. This chart is used just like a Shewhart chart, except the samples that make up each subgroup are calculated using a moving window of width :math:`n`. The case of :math:`n=5` is shown below.

.. image:: ../figures/monitoring/explain-moving-average-data-source.png
	:width: 800px
	:align: left
	:scale: 50
	:alt: A sequence of raw values with overlapping windows of five; each window gives one moving average and is one sample later than the window before it

The MA chart plots values of :math:`\overline{x}_t`, calculated from groups of size :math:`n`, using equal weight for each of the :math:`n` most recent raw data.

.. math::

	\overline{x}_t = \frac{1}{n}x_{t} + \frac{1}{n}x_{t-1} + \ldots + \frac{1}{n}x_{t-n+1}

The EWMA chart is similar to the MA chart, but uses different weights; heavier weights for more recent observations, tailing off exponentially to very small weights further back in history. Let's take a look at a derivation.

Define the process target as :math:`T` and define :math:`x_t` as a new data measurement arriving now. We then try to *create an estimate of that incoming value, giving some weight*, :math:`\lambda`, *to the actual measured value, and the rest of the weight*, :math:`1-\lambda`, *to the prior estimate*.

Let us write this estimate as :math:`\hat{x}_t`, with the :math:`\wedge` mark above the :math:`x_t` to indicate that it is the EWMA estimate of the level at time :math:`t`: a smoothed value that blends the latest measurement with the running history. The prior estimate is therefore written as :math:`\hat{x}_{t-1}`. As shown below, this same smoothed value also serves as the one-step-ahead forecast of the next measurement.

So putting into equation form that "an estimate of that incoming value, is given by some weight, :math:`\lambda` and the rest of the weight, :math:`1-\lambda`, to the prior estimate":

.. math::
	:label: ewma-derivation-2

		\begin{array}{rcl}
			\hat{x}_{t} &=& \lambda x_t + \left(1-\lambda \right)\hat{x}_{t-1} \\
			\hat{x}_{t} &=& \hat{x}_{t-1} +\lambda \left( x_t -\hat{x}_{t-1} \right)   \\
			\hat{x}_{t+1} &=& \hat{x}_{t} +\lambda \left( x_{t+1} -\hat{x}_{t} \right)  \\
			\hat{x}_{t+1} &=& \lambda  x_{t+1} +\left(1-\lambda \right)  \hat{x}_{t}
		\end{array}

To start the EWMA sequence we define the value for :math:`\hat{x}_0 = T` and :math:`\hat{x}_1 = \lambda x_1 + T \left(1-\lambda \right)`. A worked example is given further on in this section.

The first line in the equation group above shows that the estimate at time :math:`t` is a weighted sum of two components: the current measured value, :math:`x_t`, and secondly the prior estimate, :math:`\hat{x}_{t-1}`, with the weights summing up to 1. Because :math:`\hat{x}_t` also serves as the forecast of the next measurement, this gives a way to experimentally find a suitable :math:`\lambda` value from historical data: adjust it up and down until the differences between :math:`\hat{x}_{t}` and the actual measured values of :math:`x_{t+1}` are small.

To see why :math:`\hat{x}_{t}` represents historical data, you can recursively substitute and show that:

.. math::

	\hat{x}_{t} &= \sum_{i=1}^{i=t}{w_i x_i} + (1-\lambda)^t\, T = w_1x_1 + w_2x_2 + \ldots + w_tx_t + (1-\lambda)^t\, T \\
	\text{where the weights are:} \qquad w_i &= \lambda (1-\lambda)^{t-i}

which emphasizes that the estimate is a weighted sum of the raw measurements and the starting value :math:`\hat{x}_0 = T`, with weights declining in time.

As a small example, take :math:`\lambda=0.5` and :math:`t=7`. The weight on each of the seven measurements :math:`x_1` to :math:`x_7` is :math:`w_i = \lambda(1-\lambda)^{t-i} = 0.5 \times 0.5^{\,7-i}`, so each weight is half the next more recent one:

====  ======  ======  ======  ======  ======  ======  ======
i     1       2       3       4       5       6       7
====  ======  ======  ======  ======  ======  ======  ======
w_i   0.0078  0.0156  0.0313  0.0625  0.1250  0.2500  0.5000
====  ======  ======  ======  ======  ======  ======  ======

These seven weights sum to 0.9922; the remaining 0.0078 is the weight :math:`(1-\lambda)^{t} = 0.5^{7}` carried by the starting value :math:`\hat{x}_0 = T`, so the weights total 1.

The code here shows one way of calculating the EWMA values for a vector of data. Once you have defined the function, use it as ``ewma(x, lam=..., target=...)``. It is reused below, both to generate the comparison figures and in the worked example at the end of this section.

.. code-block:: python

	import numpy as np

	def ewma(x, lam, target=None):
	    if target is None:
	        target = x[0]
	    y = np.zeros(len(x))
	    previous = target
	    for k in range(len(x)):
	        y[k] = lam * x[k] + (1 - lam) * previous
	        previous = y[k]
	    return y

	# Try using this function now. It reproduces the
	# worked-example table at the end of this section:
	x = np.array([200, 210, 190, 190, 190, 190])
	print(ewma(x, lam=0.3, target=200).round(1))
	# [200.  203.  199.1 196.4 194.5 193.1]

	# The small example above (lambda = 0.5, t = 7): the sum of the
	# seven weights, and the weight left on the starting value.
	w = 0.5 * 0.5 ** (7 - np.arange(1, 8))
	print(f"{w.sum():.4f}, {0.5 ** 7:.4f}")
	# 0.9922, 0.0078

The EWMA weights
~~~~~~~~~~~~~~~~~

The next figure compares the weights each chart gives to past observations, for the four charts studied so far. There are 12 data points used in the example, so the CUSUM 'weight' is drawn as one twelfth, or :math:`\approx 0.0833`, spread equally over all points. The CUSUM itself is a sum in which every deviation has a weight of 1; the weights are scaled here to add up to 1, so the four charts can be compared. The EWMA weights (here with :math:`\lambda=0.4`) decay geometrically, while the Shewhart chart places all its weight on the single most recent point. The figure makes concrete the trade-off previewed at the start of this section: :math:`\lambda` slides the EWMA between the Shewhart and CUSUM extremes.

.. code-block:: python

	import numpy as np
	import plotly.graph_objects as go
	from plotly.subplots import make_subplots

	# Weight given to each past observation, newest at lag 0,
	# for the four charts, using 12 data points and lambda = 0.4.
	n_points, lam = 12, 0.4
	lags = np.arange(n_points)
	weights = {
	    "Shewhart": np.where(lags == 0, 1.0, 0.0),
	    "Moving average (n=5)": np.where(lags < 5, 1 / 5, 0.0),
	    f"EWMA (lambda={lam})": lam * (1 - lam) ** lags,
	    "CUSUM": np.full(n_points, 1 / n_points),  # 1/12 = 0.0833
	}

	fig = make_subplots(rows=2, cols=2, subplot_titles=list(weights))
	for i, (name, w) in enumerate(weights.items()):
	    row, col = divmod(i, 2)
	    fig.add_trace(go.Bar(x=lags, y=w), row=row + 1, col=col + 1)
	fig.update_layout(showlegend=False,
	                  title="Weight given to each past observation "
	                        "(lag 0 = most recent)")
	fig.show()

.. image:: ../figures/monitoring/explain-weights-for-process-monitoring.png
	:alt: Four panels that show the weight each monitoring chart gives to the most recent observation, at lag 0, and to the eleven observations before it. Shewhart: a weight of 1 at lag 0 and of zero at every other lag. Moving average with n = 5: a weight of 0.2 at lags 0 to 4. EWMA with lambda = 0.4: a weight of 0.4 at lag 0 that decays to almost zero by lag 8. CUSUM: the same weight, 0.0833, at all twelve lags.
	:width: 585px
	:align: center

Control limits for the EWMA chart
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The upper and lower control limits for the EWMA plot are plotted in the same way as the Shewhart limits, but calculated differently:

.. math::
	:label: ewma-limits

	\begin{array}{rcl}
		 \text{LCL} &=& T - L \cdot \sigma_{\overline{X}}\sqrt{\dfrac{\lambda}{2-\lambda}} \\ \\
		 \text{UCL} &=& T + L \cdot \sigma_{\overline{X}} \sqrt{\dfrac{\lambda}{2-\lambda}}
	\end{array}

where :math:`T` is the target at which the recursion was started (the phase 1 grand mean, |xdb|, when no other target is set) and :math:`\sigma_{\overline{X}}` is the standard deviation of the value plotted on the Shewhart chart: :math:`\sigma/\sqrt{n}` for subgroups of size :math:`n`, and for individual observations (subgroup size 1, as in the example below) simply the process standard deviation :math:`\sigma`. The multiplier :math:`L` is usually a value of 3, similar to the 3 standard deviations used in a Shewhart chart, but can of course be set to any level that balances the type I (false alarms) and type II errors (not detecting a deviation which is present already). We write :math:`L` rather than :math:`K` to avoid a clash with the CUSUM reference value :math:`K` of the :ref:`previous section <monitoring_CUSUM_charts>`.

The limits in equation :eq:`ewma-limits` are the steady-state limits. For the first few points the exact standard deviation of :math:`\hat{x}_t` is smaller, by the factor :math:`\sqrt{1-(1-\lambda)^{2t}}`, so many software packages draw limits that start narrower and widen to the steady-state value: within a few samples for a large :math:`\lambda`, and over about 20 samples for :math:`\lambda = 0.1`.

The next plot shows visually what happens as the weight of :math:`\lambda` is changed. In this example a shift of :math:`\Delta = 1\sigma = 3` units occurs abruptly at :math:`t=150`. This is of course not known in practice, but the purpose here is to illustrate the effects of choosing :math:`\lambda`. Prior to that change the process mean is :math:`\mu=20` and the raw data has :math:`\sigma = 3`.

The first chart is the raw data and also a Shewhart chart with subgroup size of 1; the control limits are at :math:`\pm 3` times the standard deviation, so at 11.0 and 29.0 units. This control chart barely picks up the shift, as was explained in a :ref:`prior section <monitoring_shewart_chart_slugishness>`.

The second, third and fourth charts are EWMA charts with different values of :math:`\lambda`; the line is the value on the left-hand side of equation :eq:`ewma-derivation-2`, in other words it is :math:`\hat{x}_{t}`, the EWMA value at time :math:`t`. We see that as :math:`\lambda` decreases, the charts are smoother, since the averaging effect is greater: more and more weight is given to the history, :math:`\hat{x}_{t}`, and less weight to the current data point, :math:`x_t`. The control limits also become narrower as :math:`\lambda` decreases: the half-width in equation :eq:`ewma-limits` above is proportional to :math:`\sqrt{\lambda/(2-\lambda)}`, which shrinks as :math:`\lambda \rightarrow 0`.

The final chart of the sequence of 5 charts is a CUSUM chart, which is :ref:`well suited <monitoring_CUSUM_charts>` to picking up a small, sustained shift in the level such as this one.

.. code-block:: python

	# Reuse the seeded series (base, mu, sigma, shift_at) from the
	# CUSUM section, now with a larger shift of 1 sigma = 3 units.
	data_shift = base.copy()
	data_shift[shift_at:] += 1.0 * sigma

	titles = ("Raw data (also a Shewhart chart, subgroup size 1)",
	          "EWMA with lambda = 0.8", "EWMA with lambda = 0.4",
	          "EWMA with lambda = 0.1", "CUSUM")
	fig = make_subplots(rows=5, cols=1, subplot_titles=titles)
	fig.add_trace(go.Scatter(y=data_shift, mode="lines"), row=1, col=1)
	fig.add_hline(y=mu - 3 * sigma, line_color="red", row=1, col=1)
	fig.add_hline(y=mu + 3 * sigma, line_color="red", row=1, col=1)
	for row, lam in ((2, 0.8), (3, 0.4), (4, 0.1)):
	    half_width = 3 * sigma * np.sqrt(lam / (2 - lam))
	    fig.add_trace(go.Scatter(y=ewma(data_shift, lam, target=mu),
	                             mode="lines"), row=row, col=1)
	    fig.add_hline(y=mu - half_width, line_color="red", row=row, col=1)
	    fig.add_hline(y=mu + half_width, line_color="red", row=row, col=1)
	fig.add_trace(go.Scatter(y=np.cumsum(data_shift - mu), mode="lines"),
	              row=5, col=1)
	for row in range(1, 6):
	    fig.add_vline(x=shift_at, line_dash="dash", row=row, col=1)
	fig.update_layout(height=1200, showlegend=False)
	fig.show()

.. interactive:: three-charts
	:ask: Which chart signals the shift first? Try a small shift, and then a large one.
	:keep:

	.. figure:: ../figures/monitoring/explain-EWMA.png
		:alt: Five time-series plots of the same 200 time steps, one below the other, each with a dashed vertical line at step 150. The first, titled Raw data (and also a Shewhart monitoring chart; limits at 3 sigma), varies around 20 between limits at about 11 and 29; after step 150 the values lie higher, and one point crosses the upper limit near step 190. The next three are EWMA charts with lambda = 0.8, 0.4 and 0.1: the smaller lambda is, the smoother the line and the closer together the limits. With lambda = 0.8 one point crosses the upper limit, near step 190. With lambda = 0.4 the line crosses the upper limit several times after step 150. With lambda = 0.1 the line crosses the upper limit shortly after step 150 and lies above it for most of the remaining steps. The last plot, titled CUSUM, has no limits: the line drifts down to about -50, then rises steadily from about step 140 to about 130 at step 200.
		:width: 750px
		:align: center
		:scale: 80

An interesting implementation can be to show both the Shewhart and EWMA plot on the same chart, with both sets of limits. The EWMA value plotted, :math:`\hat{x}_t`, also serves as the one-step ahead prediction of the next :math:`x`-value, which can be informative for slow-moving processes.

.. EWMA can detect both changes in level and changes in variance

.. _monitoring_autocorrelated_data:

Autocorrelated data
~~~~~~~~~~~~~~~~~~~~

.. index::
	pair: autocorrelation; process monitoring

When each value is strongly related to the value before it, the usual limits are too narrow: the
chart alarms often on a process that has not changed. A slow process that is sampled at a high rate
gives such data.

The code below simulates this, because in a simulation the process is known to be unchanged, so that
every alarm is a false one. Each deviation from the mean is a fraction, :math:`\phi`, of the
deviation before it, plus a random shock, :math:`a_t`:

.. math::

	x_t - \mu = \phi \left(x_{t-1} - \mu\right) + a_t

With :math:`\phi = 0` the values are independent. Every series has the same mean, :math:`\mu = 20`,
and the same standard deviation, :math:`\sigma = 3`, as the example in the previous section.

.. code-block:: python

	from scipy.special import gamma

	def autocorrelated(phi, n, seed):
	    """n values: each deviation from mu is phi times the one before it, plus a shock."""
	    # Shocks of this size give every series the same standard deviation, sigma.
	    shocks = np.random.default_rng(seed).normal(0, sigma * np.sqrt(1 - phi**2), n)
	    y = np.full(n, float(mu))
	    for t in range(1, n):
	        y[t] = mu + phi * (y[t - 1] - mu) + shocks[t]
	    return y

	def subgroup_chart(y, n):
	    """The means of subgroups of n values, and the half-width of their usual limits."""
	    groups = y.reshape(-1, n)
	    a_n = np.sqrt(2) * gamma(n / 2) / (np.sqrt(n - 1) * gamma((n - 1) / 2))
	    S_bar = groups.std(axis=1, ddof=1).mean()
	    return groups.mean(axis=1), 3 * S_bar / (a_n * np.sqrt(n))

	lam = 0.1
	ewma_half = 3 * sigma * np.sqrt(lam / (2 - lam))
	print("Points outside the usual limits")
	for phi in (0, 0.5, 0.9):
	    y = autocorrelated(phi, 20_000, seed=1)
	    alarms = {}
	    for n in (5, 20):
	        means, half = subgroup_chart(y, n)
	        alarms[f"subgroups of {n}"] = np.mean(np.abs(means - mu) > half)
	    alarms["EWMA"] = np.mean(np.abs(ewma(y, lam, target=mu) - mu) > ewma_half)
	    print(f"phi = {phi}:", ", ".join(f"{k} {v:.1%}" for k, v in alarms.items()))
	# Points outside the usual limits
	# phi = 0: subgroups of 5 0.2%, subgroups of 20 0.1%, EWMA 0.3%
	# phi = 0.5: subgroups of 5 9.1%, subgroups of 20 8.6%, EWMA 5.8%
	# phi = 0.9: subgroups of 5 53.6%, subgroups of 20 53.0%, EWMA 31.9%

With independent data the charts alarm rarely, at close to the expected 3 points in 1000. With
:math:`\phi = 0.9` more than half of the subgroup means lie outside their limits, and a larger
subgroup does not help. The values inside a subgroup resemble each other, so their standard deviation
understates :math:`\sigma`, and averaging them does not remove the slow movement that they share.

The EWMA chart, with its usual limits, does not solve the problem either, even though the limits here
use the correct :math:`\sigma`. Equation :eq:`ewma-limits` assumes that averaging cancels the
variation from sample to sample, and a slow movement does not cancel. For these data the standard
deviation of :math:`\hat{x}_t` is larger than the equation assumes, by a factor of

.. math::

	\sqrt{\dfrac{1 + \phi(1-\lambda)}{1 - \phi(1-\lambda)}}

which is 3.1 when :math:`\phi = 0.9` and :math:`\lambda = 0.1`: limits drawn at three standard
deviations are then at about one.

Three remedies follow, and each has a cost:

*	**Wider limits.** Calculate the limits from the spread of the plotted values themselves, over a
	period of stable operation, and not from the spread inside the subgroups. The :ref:`flotation cell
	example <APPS_multivariate_monitoring_univariate>` does this. The false alarms return to the
	expected rate, but the wider limits take longer to detect a change.

*	**Fewer samples.** Use only every :math:`k^\text{th}` value, with :math:`k` large enough that the
	values are nearly unrelated. The correlation between values that are :math:`k` samples apart is
	:math:`\phi^k`, so for :math:`\phi = 0.9` it falls below 0.1 only at :math:`k = 22`. A change can
	then go unseen for that many samples.

*	**Monitor the prediction errors.** The EWMA value :math:`\hat{x}_{t-1}` is a forecast of
	:math:`x_t`, so plot the error, :math:`x_t - \hat{x}_{t-1}`, with limits at three times the
	standard deviation of the errors. Use the :math:`\lambda` that gives the smallest errors. The errors
	are nearly unrelated to each other, even though the data are not. The cost is that the forecast
	catches up with a change: after a step of size :math:`\Delta` the errors shift by :math:`\Delta`,
	then by :math:`\Delta(1-\lambda)`, then by :math:`\Delta(1-\lambda)^2`. The signal lasts for only a
	few samples, so investigate even a single point outside the limits. `Montgomery and Mastrangelo
	(1991) <https://doi.org/10.1080/00224065.1991.11979321>`_ describe this chart.

.. code-block:: python

	# The last series of the previous block, phi = 0.9: find the lambda with the smallest errors.
	errors = {k: y[1:] - ewma(y, k, target=mu)[:-1] for k in np.linspace(0.1, 1, 10)}
	best = min(errors, key=lambda k: np.mean(errors[k] ** 2))
	error = errors[best]
	error_half = 3 * error.std()
	print(f"lambda = {best:.1f}, outside the limits: {np.mean(np.abs(error) > error_half):.1%}")
	# lambda = 0.9, outside the limits: 0.3%

	# The correlation between each value and the next, in the data and in the errors.
	for name, series in (("data", y), ("errors", error)):
	    print(f"{name}: {np.corrcoef(series[:-1], series[1:])[0, 1]:.2f}")
	# data: 0.90
	# errors: 0.03

	# The factor by which the EWMA varies more than its limits assume.
	r = 0.9 * (1 - lam)
	print(f"{np.sqrt((1 + r) / (1 - r)):.1f}")
	# 3.1

	# Three charts of the first 300 samples: when each point is drawn, the points, the centre
	# and the half-width of the limits.
	means, half = subgroup_chart(y, 5)
	when = np.arange(1, len(y) + 1)
	charts = {
	    "Means of subgroups of 5, usual limits": (when[4::5], means, mu, half),
	    "EWMA with lambda = 0.1, usual limits": (when, ewma(y, lam, target=mu), mu, ewma_half),
	    "Prediction errors of the EWMA": (when[1:], error, 0, error_half),
	}
	fig = make_subplots(rows=3, cols=1, shared_xaxes=True, vertical_spacing=0.08,
	                    subplot_titles=list(charts))
	for row, (sample, value, centre, width) in enumerate(charts.values(), start=1):
	    shown = sample <= 300
	    outside = np.abs(value[shown] - centre) > width
	    fig.add_scatter(x=sample[shown], y=value[shown], mode="lines+markers", line_color="black",
	                    marker_color=np.where(outside, "#D55E00", "black"), row=row, col=1)
	    fig.add_hline(y=centre - width, line_dash="dash", row=row, col=1)
	    fig.add_hline(y=centre + width, line_dash="dash", row=row, col=1)
	fig.update_xaxes(title_text="Sample", row=3, col=1)
	fig.update_layout(showlegend=False, height=750)
	fig.show()

.. interactive:: autocorrelation
	:ask: Nothing changes in this process. Why does the chart signal more often as φ increases?
	:keep:

	.. figure:: ../figures/monitoring/autocorrelated-data.png
		:source: monitoring/autocorrelated-data.py
		:alt: Three monitoring charts of the same 300 samples, one below the other, each with a shaded band between its two limits and with the points outside the limits in orange. Top, the means of subgroups of 5: about half of the 60 points lie outside the limits, almost all of them below. Middle, the EWMA with lambda = 0.1: a smooth line that wanders between 16 and 21, and lies below the lower limit from about sample 140 to 165 and from about sample 225 to 295. Bottom, the prediction errors of the EWMA with lambda = 0.9: the points scatter around zero without a pattern, between limits at -4 and 4, and one point lies outside.
		:width: 750px
		:align: center

		One process that does not change, with :math:`\phi = 0.9`, on three charts. The first two show what
		looks like a shift to a lower level after sample 220. The prediction errors do not.

The :ref:`gas furnace question <monitoring_gas_furnace_question>` in the exercises has the same
problem in measured data.

Worked example
~~~~~~~~~~~~~~~

Here is a worked example, starting with the assumption the process is at the target value of :math:`T = 200` units, and :math:`\lambda=0.3`. We intentionally show what happens if the new value stays fixed at 190: you see the value plotted gets only a weight of 0.3, while the 0.7 weight is for the prior historical value. Slowly the value plotted catches up, but there is always a lag. The value plotted on the chart is from the first equation in the set of :eq:`ewma-derivation-2`, namely :math:`\hat{x}_t = \lambda x_t + (1-\lambda)\hat{x}_{t-1}`.

============= ==================== ====================================================
Sample number Raw data :math:`x_t` Value plotted on chart: :math:`\hat{x}_t`
============= ==================== ====================================================
0             NA                   200
1             200                  :math:`0.3 \times 200 + 0.7 \times 200 = 200`
2             210                  :math:`0.3 \times 210 + 0.7 \times 200 = 203`
3             190                  :math:`0.3 \times 190 + 0.7 \times 203 = 199.1`
4             190                  :math:`0.3 \times 190 + 0.7 \times 199.1 = 196.37`
5             190                  :math:`0.3 \times 190 + 0.7 \times 196.37 = 194.46`
6             190                  :math:`0.3 \times 190 + 0.7 \times 194.46 = 193.12`
============= ==================== ====================================================
