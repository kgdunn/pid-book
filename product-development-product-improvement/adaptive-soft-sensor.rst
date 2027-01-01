.. _APPS_adaptive_soft_sensor:

Keeping a model current: an adaptive soft sensor
==================================================

Catalysts age, heat exchangers foul, and feedstock and ambient conditions
shift. The operating point of a process drifts even while it stays in
common-cause operation, and a model that is never updated gradually falls out
of step with it. A prediction or monitoring statistic from such a model then
develops a systematic offset: its limits, set on earlier data, no longer match
where the process now sits, and normal operation starts to look abnormal.

The :ref:`flotation example <APPS_multivariate_monitoring_flotation>` built one
model on a phase-1 stretch and left it fixed, which is fine for a short
demonstration. A process moves over months and years,
though, so here we keep the model current instead.

This section works through that problem on a longer dataset. It uses a
:ref:`soft sensor <APPS_soft_sensors>`: a model that predicts a hard-to-measure
quality variable from routine process tags, filling in the gaps between
infrequent laboratory analyses. The worked example builds a static soft sensor
and watches it drift. It then corrects the sensor in two ways: with a *bias
update*, which leaves the model as it is and corrects its predictions, and with a
*recursive* model, one kind of adaptive model, which updates itself from each new
observation instead of being rebuilt from a stored history.

The `vapour-pressure dataset <https://openmv.net/info/vapor-pressure>`_ is an
hourly series from a distillation column that stabilises a hydrocarbon product
stream in a refinery, spanning about 26 months. There are 27 process tags, and
the quantity to predict is the **vapour pressure** of the product, measured in
the laboratory about twice a week. The laboratory value therefore
appears on only 232 of the 18 743 rows; on the rest it is blank. Twenty of the
tags are raw measurements (temperatures, flows, a pressure, an analyser and two
controller outputs); the other seven are engineered from first principles (a
temperature difference, a temperature average, three inverse absolute
temperatures, an inverse pressure, and an estimate of the vapour pressure from
the Antoine equation). The file also has a column ``current_estimator``, whose
origin is not documented; we leave it out of the tags.

The drift studied below is a genuine feature of this example, not something added
for the illustration. Over the 26 months the column did not settle at one new
steady state: it moved through several operating points, so the offset is not a
single fixed bias but shifts as the process does. Every prediction, monitoring
statistic and bias figure in this section is computed directly from the measured
tags and laboratory values.

We build the model on the first half of the laboratory samples, and test it on the
last 40%:

.. code-block:: python

	import functools

	import numpy as np
	import pandas as pd
	import plotly.graph_objects as go
	from plotly.subplots import make_subplots
	from process_improve.multivariate import PLS, AdaptivePLS

	# number of PLS components, used throughout
	A = 3
	# figure colours, reused below
	DARK_BLUE, ORANGE, GREEN, GREY = "#1f3d7a", "#c55a11", "#2e6f3e", "#777777"

	vp = pd.read_csv("https://openmv.net/file/vapor-pressure.csv")
	vp["month"] = vp["hours_elapsed"] / 730.5          # about 730.5 hours per month
	tags = [c for c in vp.columns
	        if c not in ("hours_elapsed", "month", "vapour_pressure_kpa",
	                     "current_estimator")]

	# rows with a lab value
	lab_rows = np.where(vp["vapour_pressure_kpa"].notna().to_numpy())[0]
	lab = vp.iloc[lab_rows].reset_index(drop=True)
	y_lab = lab["vapour_pressure_kpa"].to_numpy()

	n_train = len(lab) // 2
	training = np.arange(len(lab)) < n_train
	test_start = float(np.quantile(lab["month"], 0.60))
	testing = lab["month"].to_numpy() >= test_start
	# Between the two: samples the model has not seen. One is left out, see below.
	before = ~training & ~testing & (y_lab < 95)
	print(f"{len(vp)} rows, {len(lab)} laboratory samples")
	# 18743 rows, 232 laboratory samples
	print(f"training: {training.sum()} samples, to month {lab['month'][n_train - 1]:.1f}")
	# training: 116 samples, to month 10.0
	print(f"before the testing data: {before.sum()} samples")
	# before the testing data: 22 samples
	print(f"testing: {testing.sum()} samples, from month {test_start:.1f}")
	# testing: 93 samples, from month 13.2

The samples between the training and the testing data show how well the model
predicts new samples while the process is still where it was. One of them is left
out: a laboratory value of 100 kPa at month 13.2, between neighbours of 56 and 48
kPa. That single value would decide the error of the whole stretch.

The static soft sensor and its drift
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

A PLS model with :math:`A = 3` components, fitted once on the training rows, is the
static baseline. Three components is a choice: on the training samples the
cross-validated prediction error varies by less than 1 kPa across two to five
components, so it does not point to one number. The error on the testing data does
depend on that number, as :ref:`the last part of this section
<APPS_adaptive_features>` shows.

We will run the static model, and later an adaptive one, through the whole dataset
with the same helper. It is convenient to use ``AdaptivePLS`` for both: with every
adaptation rate set to zero it never changes, so it *is* the regular static PLS
model, and its ``update`` method returns the prediction, Hotelling's :math:`T^2`
and the SPE for each hourly row from one interface:

.. code-block:: python

	def stream(model, learn=None, y_update=None):
	    """Pass every hourly row through the model, returning per-row diagnostics.

	    learn     : boolean mask of rows the model may update from
	                (others are predicted only)
	    y_update  : array of lab values (NaN where none) used to update the Y-side
	    """
	    Xrow = vp[tags].to_numpy()
	    pred = np.zeros(len(vp)); t2 = np.zeros(len(vp))
	    spe = np.zeros(len(vp)); dist = np.zeros(len(vp))
	    for i in range(len(vp)):
	        may_learn = True if learn is None else bool(learn[i])
	        if may_learn:
	            yv = None if (y_update is None
	                          or np.isnan(y_update[i])) else np.array([y_update[i]])
	            # month-indexed history
	            out = model.update(Xrow[i], y_row=yv, label=vp["month"].iloc[i])
	            pred[i], t2[i], spe[i], dist[i] = (out.prediction[0], out.hotellings_t2,
	                                              out.spe, out.distance)
	        else:
	            pred[i] = model.predict(vp[tags].iloc[[i]]).to_numpy().ravel()[0]
	            dist[i] = dist[i - 1] if i else model.n_components
	    return pred, t2, spe, dist

	# Every rate below is zero, so this model never changes: it is the static
	# baseline. The adaptive model later turns these same zeros into small
	# non-zero values.
	static = AdaptivePLS(
	    n_components=A,
	    forgetting_factor=0,        # mu = 0: the X-space kernel never updates
	    # no injection term (nothing to keep excited when frozen)
	    gamma=0,
	    lambda_center=0,            # centering vector frozen at the training mean
	    alpha_scale=0,              # scaling vector frozen at the training spread
	    lambda_center_y=0,          # Y-centering frozen
	    alpha_scale_y=0,            # Y-scaling frozen
	    adaptive_spe_limit=False,   # keep the fixed SPE limit from the training data
	    conf_level=0.99,            # 99% monitoring limits
	)
	static.fit(lab.loc[training, tags], lab.loc[training, ["vapour_pressure_kpa"]])
	static_pred, static_t2, static_spe, _ = stream(static)

	def score(errors, samples):
	    """The root-mean-square error, the bias and the variance of some errors."""
	    e = errors[samples]
	    return [round(float(np.sqrt(np.mean(e ** 2))), 1), round(float(e.mean()), 1),
	            round(float(e.var()))]

	err_static = static_pred[lab_rows] - y_lab
	print("static, training:", score(err_static, training))
	# static, training: [5.7, -0.0, 32]
	print("static, before the testing data:", score(err_static, before))
	# static, before the testing data: [3.4, -0.3, 12]
	print("static, testing:", score(err_static, testing))
	# static, testing: [12.6, 11.1, 35]

We report every result in the same form: the root-mean-square error, the bias (the
average error, predicted minus laboratory value), and the variance of the error
around that average. They combine as
:math:`\text{RMSEP}^2 = \text{bias}^2 + \text{variance}`.

.. list-table:: Static PLS soft sensor: error on the samples it was fitted to, and on two sets of new samples.
	:header-rows: 1
	:widths: 40 20 20 20

	* - Data
	  - RMSEE or RMSEP [kPa]
	  - Bias [kPa]
	  - Variance [kPa²]
	* - Training (months 0 to 10)
	  - 5.7
	  - :math:`0.0`
	  - 32
	* - New samples, before the testing data
	  - 3.4
	  - :math:`-0.3`
	  - 12
	* - Testing (months 13 to 26)
	  - 12.6
	  - :math:`+11.1`
	  - 35

On new samples from before the testing data the model is nearly unbiased. On the
testing data its predictions sit systematically **above** the laboratory values, by
:math:`11.1` kPa on average. The offset appears from about month 15, and it
accounts for about three quarters of the mean squared error.

.. code-block:: python

	fig = go.Figure()
	fig.add_trace(go.Scatter(x=lab["month"], y=y_lab, mode="markers",
	    marker=dict(size=4, color=GREY), name="Lab reference"))
	fig.add_trace(go.Scatter(x=vp["month"], y=static_pred, mode="lines",
	    line=dict(color=DARK_BLUE, width=1), name="Static PLS prediction"))
	# start of the testing data
	fig.add_vline(x=test_start, line_color=ORANGE, line_dash="dash")
	fig.add_annotation(x=test_start, y=94, text="Testing data →", showarrow=False,
	    xanchor="left", xshift=6, font=dict(color=ORANGE, size=12))
	fig.update_layout(xaxis_title="Time since start [months]",
	    yaxis_title="Vapour pressure [kPa]", height=380,
	    yaxis_range=[15, 100],  # the predictions during shutdowns go off this scale
	    margin=dict(l=70, r=20, t=30, b=50))
	fig.show()

.. figure:: ../figures/monitoring/adaptive-softsensor-motivation.png
	:source: monitoring/adaptive-softsensor-figures.py
	:alt: Static PLS soft-sensor prediction and laboratory values over the whole dataset; the prediction lies above the lab values from about month 15.
	:width: 900px
	:scale: 80
	:align: center

	The static soft sensor (blue) tracks the laboratory vapour pressure (grey)
	well for the first year, then predicts too high once the process has moved to
	other operating points.

Monitoring shows the model ageing
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The prediction error is only visible when a laboratory sample arrives. The
:math:`T^2` and SPE monitoring statistics are available every hour. They show when
the process tags leave the region, or the correlation pattern, that the model was
built on. Projecting each hourly row onto the static model gives both statistics
for every hour:

.. code-block:: python

	# The limits are fixed by the training data, as every adaptation rate is zero. Each
	# update returns them, so one more update is enough to read them.
	probe = static.update(vp[tags].to_numpy()[0])
	t2_lim, spe_lim = float(probe.hotellings_t2_limit), float(probe.spe_limit)
	print(f"99% limits: T2 {t2_lim:.2f}, SPE {spe_lim:.2f}")
	# 99% limits: T2 12.19, SPE 7.89

	hours = {"all": np.full(len(vp), True),
	         "training": vp["month"] <= lab["month"][n_train - 1],
	         "testing": vp["month"] >= test_start}
	for name, rows in hours.items():
	    print(f"{name} hours above the limit: T2 {np.mean(static_t2[rows] > t2_lim):.1%}, "
	          f"SPE {np.mean(static_spe[rows] > spe_lim):.1%}")
	# all hours above the limit: T2 6.8%, SPE 5.6%
	# training hours above the limit: T2 3.0%, SPE 2.7%
	# testing hours above the limit: T2 11.6%, SPE 9.2%

	fig = make_subplots(rows=2, cols=1, shared_xaxes=True,
	    subplot_titles=("Hotelling's T² (99% limit)", "SPE (99% limit)"))
	fig.add_trace(go.Scatter(x=vp["month"], y=static_t2, showlegend=False,
	                         line=dict(color=DARK_BLUE, width=0.5)), row=1, col=1)
	fig.add_hline(y=t2_lim, line_color="black", row=1, col=1)
	fig.add_trace(go.Scatter(x=vp["month"], y=static_spe, showlegend=False,
	                         line=dict(color=DARK_BLUE, width=0.5)), row=2, col=1)
	fig.add_hline(y=spe_lim, line_color="black", row=2, col=1)
	# mark the times a laboratory sample was taken, as a row of asterisks in each panel
	fig.add_trace(go.Scatter(x=lab["month"], y=np.full(len(lab), 30), mode="markers",
	    marker=dict(symbol="star", size=5, color=ORANGE), name="Lab sample"), row=1, col=1)
	fig.add_trace(go.Scatter(x=lab["month"], y=np.full(len(lab), 20), mode="markers",
	    marker=dict(symbol="star", size=5, color=ORANGE), showlegend=False), row=2, col=1)
	for r in (1, 2):
	    fig.add_vline(x=test_start, line_color="black", line_dash="dash", row=r, col=1)
	fig.update_yaxes(range=[0, 3 * t2_lim], row=1, col=1)
	fig.update_yaxes(range=[0, 3 * spe_lim], row=2, col=1)
	fig.update_layout(height=470, margin=dict(l=70, r=20, t=40, b=40),
	    xaxis2_title="Time since start [months]")
	fig.show()

.. figure:: ../figures/monitoring/adaptive-softsensor-monitoring.png
	:alt: Hotelling's T^2 and SPE traces from the static model over the whole dataset, with 99% limits and asterisks marking the laboratory-sample times; both statistics cross more often after the drift.
	:width: 900px
	:scale: 80
	:align: center

	Hotelling's :math:`T^2` (top) and SPE (bottom) from the static model over
	the whole dataset, against their 99% limits. The orange asterisks along the top
	of each panel mark the times a laboratory sample was taken (at an arbitrary
	height, 30 and 20, purely to sit above the traces); they show how sparse the
	reference is next to the hourly monitoring statistics. Both statistics cross
	their limits more often in the testing data, in the periods where the process
	has moved away from the model.

About 3% of the hours in the training period lie above a 99% limit, because the
limits come from the 116 rows with a laboratory value only. In the testing data the
SPE is above its limit three times as often, and :math:`T^2` four times as often.
That is a signal to check the soft sensor without waiting for more laboratory
results. The reverse does not hold: :math:`T^2` and SPE are calculated from the
process tags alone. If the relation between the tags and the vapour pressure
changes while the tags look normal, only the laboratory values can show it.

Correcting the offset: a bias update
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The simplest correction leaves the model unchanged. Each laboratory value shows the
current prediction error, and a smoothed value of these errors is subtracted from
the next predictions. The smoothing is the :ref:`EWMA <monitoring_EWMA>` from the
chapter on process monitoring, with a weight :math:`\lambda` on the newest error:

.. code-block:: python

	def bias_update(errors, weight):
	    """Correct each prediction with the smoothed error of the samples before it."""
	    corrected, bias = errors.copy(), 0.0
	    for k in range(n_train, len(errors)):
	        corrected[k] = errors[k] - bias
	        bias = (1 - weight) * bias + weight * errors[k]
	    return corrected

	for weight in (0.1, 0.2, 0.3, 0.5):
	    corrected = bias_update(err_static, weight)
	    print(f"weight {weight}: before {score(corrected, before)}, "
	          f"testing {score(corrected, testing)}")
	# weight 0.1: before [3.5, -0.5, 12], testing [6.4, 2.0, 37]
	# weight 0.2: before [3.6, -0.5, 13], testing [6.1, 1.4, 36]
	# weight 0.3: before [3.7, -0.5, 13], testing [6.1, 1.1, 36]
	# weight 0.5: before [3.8, -0.5, 14], testing [6.3, 0.9, 38]
	err_bias_update = bias_update(err_static, weight=0.2)

The bias falls from 11.1 to 1.4 kPa and the RMSEP from 12.6 to 6.1 kPa, and the
weight hardly matters. The variance stays at the level of the static model, because
the model itself has not changed. This is also the limit of the method: it moves
all predictions up or down by the same amount, so it cannot follow a change in how
the vapour pressure depends on the tags.

How the recursive update works
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The model itself can also be kept current. Two ways of doing so are widely used.
The first, **moving-window re-fit**, holds a sliding window of recent data and refits
the model from it, perhaps weighting earlier observations down exponentially so
the fit tracks the process; this keeps a data store and rebuilds the model at each
refit. The second, **recursive updating**, updates the existing model in place:
each accepted observation moves the centring and scaling vectors and the
association matrices a little, and no window of past data is retained. `Kadlec,
Grbić and Gabrys (2011)
<https://literature.learnche.org/item/106/review-of-adaptation-mechanisms-for-data-driven-soft-sensors>`_
review both, and a third family that combines several models.
``AdaptivePLS`` takes the recursive route: it needs only bounded memory and
produces a model that moves continuously with the process. The rest of this
subsection describes the update; the settings it introduces map directly onto the
constructor arguments used in the next subsection.

The state carried between observations is small. It is a pair of **association
matrices** (also called kernels): :math:`\mathbf{X}'\mathbf{X}`, the sum of
cross-products of the process tags, and :math:`\mathbf{X}'\mathbf{Y}`, the
cross-products of tags with the response. A PLS model's weights and regression
coefficients can be recomputed from these two matrices alone, without the
original rows, using a kernel algorithm. The size of these kernels is fixed by
the number of *variables*, not the number of *observations*:
:math:`\mathbf{X}'\mathbf{X}` is :math:`K \times K` and
:math:`\mathbf{X}'\mathbf{Y}` is :math:`K \times M`. However long the process
runs, none of the :math:`N` rows are ever kept, so the memory footprint stays
small and constant, which makes the approach extremely memory-efficient for a
sensor that must run continuously for months or years. Alongside the kernels the
model keeps the **centring** and **scaling** vectors, :math:`\mathbf{m}` and
:math:`\mathbf{s}`, that standardise each incoming row.

When observation :math:`i` arrives as a raw row :math:`\mathbf{x}_i^0`, the
centring and scaling vectors first move a little towards it, by an
exponentially-weighted moving average (EWMA) with per-variable rates
:math:`\lambda` (centre) and :math:`\alpha` (spread):

.. math::

   \mathbf{s}_{i+1}^2 = (1-\alpha)\,\mathbf{s}_i^2 + \alpha\,(\mathbf{x}_i^0 - \mathbf{m}_i)^2,
   \qquad
   \mathbf{m}_{i+1} = (1-\lambda)\,\mathbf{m}_i + \lambda\,\mathbf{x}_i^0 .

Using values of zero for these two rate parameters is like regular centring and scaling with frozen, unchanging vectors.
The same observation is then standardised with the *updated* vectors,
:math:`\mathbf{x}_i = (\mathbf{x}_i^0 - \mathbf{m}_{i+1}) \oslash \mathbf{s}_{i+1}`,
where :math:`\oslash` is element-by-element division, and this scaled row enters
the kernel update. (The monitoring statistics reported for row :math:`i` use the
*pre-update* vectors, so they judge the row against the model as it stood when
the row arrived.)

The X-space kernel is then blended: a fraction :math:`\mu` of the old kernel is
forgotten and the new row is mixed in. This adaptation rate :math:`\mu` is the
``forgetting_factor`` of ``AdaptivePLS``. The kernel is a sum over the :math:`N`
training rows, so the new row enters with a weight of :math:`N-1`, as if it were a
whole training set of its own. A third term, the **injection term**, re-adds a
small amount of the *original* training kernel :math:`(\mathbf{X}'\mathbf{X})_0`:

.. math::

   (\mathbf{X}'\mathbf{X})_{i+1} = (1-\mu)\,(\mathbf{X}'\mathbf{X})_i
      + \mu\,(N-1)\,\mathbf{x}_i \mathbf{x}_i'
      + f\,(\mathbf{X}'\mathbf{X})_0,
   \qquad
   f = \gamma\,\frac{\lVert \mu\,(N-1)\,\mathbf{x}_i \mathbf{x}_i' \rVert}{\lVert (\mathbf{X}'\mathbf{X})_0 \rVert}.

The memory of the kernel is about :math:`1/\mu` rows: with :math:`\mu = 0.01` it
describes roughly the last 100 hours. A larger :math:`\mu` adapts faster, and follows
more of the short-term fluctuations as well. In much of the literature the name
*forgetting factor* is used for :math:`1-\mu`, the weight that is kept on the old data;
there a *smaller* value adapts faster.

The injection weight :math:`f` is proportional to the size of the update, measured by
the trace of each matrix (the sum of its diagonal). The tuning constant
:math:`\gamma` sets its strength. The injection keeps the kernel from becoming
ill-conditioned during long quiet stretches, and holds the adapting model near the
region it was built on. With :math:`\gamma = 0` the update is the recursive update of a
covariance matrix of `Li, Yue, Valle-Cervantes and Qin (2000)
<https://doi.org/10.1016/S0959-1524(00)00022-6>`_, apart from one step: after the blend,
the kernel is rescaled so that its trace equals that of the training kernel. This keeps
the scale of the scores fixed, on which Hotelling's :math:`T^2` depends. The
:math:`\mathbf{X}'\mathbf{Y}` kernel is updated with the same weights, when a response is
present.

The laboratory value arrives only about twice a week. The X-space kernel and the
centring and scaling of the tags update every hour, while the regression coefficients,
and the centring and scaling of the response, wait for the next laboratory value:
passing ``y_row=None`` updates the process model without the response.

A single number summarises how far the model has moved. The **subspace overlap**, which
``AdaptivePLS`` reports as its ``distance_``,
compares the current weight directions :math:`\mathbf{W}_i` with the training
directions :math:`\mathbf{W}_0`:

.. math::

   d_i = \operatorname{trace}\!\left( \mathbf{W}_0'\,\mathbf{W}_i\,\mathbf{W}_i'\,\mathbf{W}_0 \right).

It is the sum of squared cosines of the angles between the two sets of
directions, so it equals :math:`A` (the number of components) when the model is
unchanged and falls towards :math:`0` as the directions rotate away; it is
unaffected by sign flips of the weights. A value of :math:`0` would mean the
current weight directions are entirely orthogonal to the training ones: the
process would be operating in directions unrelated to those the model was built
on, a signal to rebuild the model rather than keep adapting it. What matters in
practice is its rate of
change: small steps reflect gradual adaptation, while large swings up and down
indicate that the model follows short-term upsets, and that :math:`\mu` is large.

The settings map onto the constructor arguments as follows:

- :math:`\mu` is ``forgetting_factor``; :math:`\gamma` is ``gamma``;
- :math:`\lambda`, :math:`\alpha` are ``lambda_center``, ``alpha_scale`` for the
  X-block, and ``lambda_center_y``, ``alpha_scale_y`` for the Y-block;
- :math:`d_i` is available afterwards as the ``distance_`` attribute.

The injection term and the rescaling come from the author's earlier, unpublished
work on an industrial adaptive-monitoring system. The kernel PLS recomputation
follows `Dayal and MacGregor (1997)
<https://literature.learnche.org/item/114/recursive-exponentially-weighted-pls-and-its-applications-to-adaptive-control-and-prediction>`_
and the subspace overlap follows `Krzanowski (1979)
<https://literature.learnche.org/item/122/between-groups-comparison-of-principal-components>`_.

An adaptive model that tracks the drift
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Two practical points shape how the adaptive model is used. First, it should *learn*
only from valid, steady operation. Shutdowns and transitions push the SPE far past its
limit; those rows are still predicted, but they do not update the model. For this
example the SPE of the static model selects them, which is a convenience: a deployed
model would use its own SPE. Second, the laboratory value is itself noisy, so a
smoothed value is used to update the response side, rather than each raw value. The
settings are chosen in :ref:`a later part of this section
<APPS_adaptive_choosing_settings>`.

.. code-block:: python

	learn = static_spe < 2.5 * spe_lim
	print(f"rows the model does not learn from: {np.mean(~learn):.1%}")
	# rows the model does not learn from: 4.8%

	def ewma_smooth(values, lam=0.35):            # smooth the sparse lab reference
	    out = values.astype(float).copy()
	    idx = np.where(~np.isnan(out))[0]
	    for k in range(1, len(idx)):
	        out[idx[k]] = lam * out[idx[k]] + (1 - lam) * out[idx[k - 1]]
	    return out

	y_update = ewma_smooth(vp["vapour_pressure_kpa"].to_numpy())

	settings = {
	    "forgetting_factor": 0.01,    # mu: how strongly each row is mixed into the kernel
	    "gamma": 0.05,                # the strength of the injection term
	    "lambda_center": 0.001,       # the centre of the tags: a memory of 1000 hours
	    "alpha_scale": 0.012,         # the scale of the tags
	    "lambda_center_y": 0.25,      # the centre of the laboratory value
	    "alpha_scale_y": 0.05,        # the scale of the laboratory value
	}

	@functools.cache                              # do not repeat a run
	def run_adaptive(**changes):
	    """Fit on the training samples, stream all rows, and return what it predicted."""
	    model = AdaptivePLS(
	        n_components=A, conf_level=0.99,
	        update_when_out_of_control=True,      # `learn` selects the rows, not the limits
	        **{**settings, **changes},
	    )
	    model.fit(lab.loc[training, tags], lab.loc[training, ["vapour_pressure_kpa"]])
	    pred, _, _, overlap = stream(model, learn=learn, y_update=y_update)
	    return model, pred[lab_rows] - y_lab, overlap

	adaptive, err_adaptive, overlap = run_adaptive()

	# Two predictions that use no model, for comparison.
	constant = y_lab[training].mean() - y_lab
	previous = np.r_[np.nan, y_lab[:-1]] - y_lab
	for name, errors in {"training average": constant, "previous value": previous,
	                     "static": err_static, "bias update": err_bias_update,
	                     "adaptive": err_adaptive}.items():
	    print(f"{name}: {score(errors, testing)}")
	# training average: [10.4, 2.2, 103]
	# previous value: [9.5, 0.7, 90]
	# static: [12.6, 11.1, 35]
	# bias update: [6.1, 1.4, 36]
	# adaptive: [7.5, 0.9, 56]

.. list-table:: Five ways to predict the vapour pressure of the testing data, without using the value that is predicted.
	:header-rows: 1
	:widths: 40 20 20 20

	* - Prediction
	  - RMSEP [kPa]
	  - Bias [kPa]
	  - Variance [kPa²]
	* - Average of the training samples
	  - 10.4
	  - :math:`+2.2`
	  - 103
	* - Previous laboratory value
	  - 9.5
	  - :math:`+0.7`
	  - 90
	* - Static PLS
	  - 12.6
	  - :math:`+11.1`
	  - 35
	* - Static PLS with a bias update
	  - 6.1
	  - :math:`+1.4`
	  - 36
	* - Adaptive PLS
	  - 7.5
	  - :math:`+0.9`
	  - 56

By the end of the record the static model is worse than no model: predicting the
average of the training samples every time gives a smaller error. Both corrections
remove most of the bias. They differ in the scatter. The bias update keeps the variance
of the static model, and has the smallest error. The recursive model has a larger
variance, because every quantity that adapts also follows part of the noise.

The recursive model can do what a bias update cannot: follow a change in the relation
between the tags and the vapour pressure. On this record that does not pay for the
added scatter. Compare the two on your own data before you choose the more complex one.

.. code-block:: python

	fig = go.Figure()
	fig.add_trace(go.Scatter(x=lab["month"], y=err_static, mode="markers",
	    marker=dict(size=6, color=GREEN, symbol="square"), name="Static PLS"))
	fig.add_trace(go.Scatter(x=lab["month"], y=err_bias_update, mode="markers",
	    marker=dict(size=6, color=ORANGE, symbol="diamond"), name="Static PLS, bias update"))
	fig.add_trace(go.Scatter(x=lab["month"], y=err_adaptive, mode="markers",
	    marker=dict(size=6, color=DARK_BLUE, symbol="circle"), name="Adaptive PLS"))
	fig.add_hline(y=0, line_color="black", line_width=0.8)
	# start of the testing data
	fig.add_vline(x=test_start, line_color=ORANGE, line_dash="dash")
	fig.add_annotation(x=test_start, y=-22, text="Testing data →", showarrow=False,
	    xanchor="left", xshift=6, font=dict(color=ORANGE, size=12))
	fig.update_layout(xaxis_title="Time since start [months]",
	    yaxis_title="Prediction error [kPa]", yaxis_range=[-24, 24], height=380,
	    margin=dict(l=70, r=20, t=30, b=50))
	fig.show()

.. figure:: ../figures/monitoring/adaptive-softsensor-payoff.png
	:source: monitoring/adaptive-softsensor-figures.py
	:alt: Prediction error against time for three models. After the start of the testing data the errors of the static model lie mostly between 5 and 17 kPa. Those of the static model with a bias update and of the adaptive model are spread around zero, and the adaptive model has the wider spread, from about -18 to 12 kPa.
	:width: 900px
	:scale: 80
	:align: center

	Prediction error (predicted minus laboratory) of the static model (green squares),
	the same model with a bias update (orange diamonds), and the adaptive model (blue
	circles). Both corrections bring the errors back around zero; the adaptive model
	has more scatter. The few errors larger than 24 kPa are off the scale.

What drives the adaptation: preprocessing or kernel
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The adaptive model changes two things as it runs: the **preprocessing** (the
centring and scaling vectors, which follow the operating point) and the
**kernel** (the weight directions and regression coefficients, recomputed from
the association matrices). How much does each contribute, and in what proportion?
``AdaptivePLS`` can separate them. For each observation it splits the adaptive
prediction's departure from the frozen training model into two parts: a
*preprocessing part*, the effect of the moved centring and scaling with the
regression held at its training value; and a *kernel part*, the further effect of
the moved directions and coefficients. The two parts add up to the total
departure. The ``prediction_channels_`` attribute records the split, and
``center_shift_`` and ``distance_`` report how far each kind of state has moved:

.. code-block:: python

	# month-indexed: static / preprocessing / kernel
	ch = adaptive.prediction_channels_
	# components of subspace rotation from the training model
	rotation = A - adaptive.distance_
	median = ch[["preprocessing", "kernel"]].abs().median()
	print(f"median size: preprocessing {median['preprocessing']:.1f} kPa, "
	      f"kernel {median['kernel']:.1f} kPa")
	# median size: preprocessing 4.8 kPa, kernel 1.3 kPa
	shift = adaptive.center_shift_.iloc[-1]
	print(f"centre: {shift:.1f} in all, {shift / np.sqrt(len(tags)):.1f} per tag")
	# centre: 8.3 in all, 1.6 per tag

	fig = make_subplots(rows=2, cols=1, shared_xaxes=True, vertical_spacing=0.09,
	    specs=[[{}], [{"secondary_y": True}]],
	    subplot_titles=("Correction to the prediction, split into two parts",
	                    "State drift from the training model"))
	fig.add_trace(go.Scatter(x=ch.index, y=ch["preprocessing"],
	    line=dict(color=DARK_BLUE, width=1),
	    name="Preprocessing part"), row=1, col=1)
	fig.add_trace(go.Scatter(x=ch.index, y=ch["kernel"], line=dict(color=ORANGE, width=1),
	    name="Kernel part"), row=1, col=1)
	fig.add_trace(go.Scatter(x=adaptive.center_shift_.index, y=adaptive.center_shift_,
	    line=dict(color=DARK_BLUE, width=1.2), name="Centre migration"),
	    row=2, col=1, secondary_y=False)
	fig.add_trace(go.Scatter(x=rotation.index, y=rotation,
	    line=dict(color=ORANGE, width=1.2),
	    name="Subspace rotation"), row=2, col=1, secondary_y=True)
	# testing-data divider on the bottom panel only (the top panel is already busy)
	fig.add_vline(x=test_start, line_color=ORANGE, line_dash="dash", row=2, col=1)
	fig.add_annotation(x=test_start, y=11.5, text="Testing data →", showarrow=False,
	    xanchor="left", xshift=6, font=dict(color=ORANGE, size=12),
	    row=2, col=1, secondary_y=False)
	fig.update_yaxes(title_text="Correction vs static [kPa]", range=[-25, 25], row=1, col=1)
	fig.update_yaxes(title_text="Centre migration [training SD]", range=[0, 12],
	    row=2, col=1, secondary_y=False)
	fig.update_yaxes(title_text="Subspace rotation [components]", range=[0, A],
	    tickmode="linear", dtick=1, showgrid=False, row=2, col=1, secondary_y=True)
	fig.update_layout(height=520, margin=dict(l=70, r=70, t=40, b=40),
	    xaxis2_title="Time since start [months]")
	fig.show()

.. figure:: ../figures/monitoring/adaptive-softsensor-decomposition.png
	:alt: Two panels against time. Top: the correction to the prediction, split into two parts; the preprocessing part moves between about -25 and 15 kPa, and the kernel part stays mostly within 5 kPa of zero. Bottom: the centre of the tags moves away from the training data, to about 8 training standard deviations at the end; the weight directions rotate by up to 1.9 of the three components, and by 1.1 at the end.
	:width: 900px
	:scale: 80
	:align: center

	Top: the adaptive model's departure from the static prediction, split into the
	preprocessing part (blue) and the kernel part (orange). Bottom: how far the centring
	vector has moved (blue, left axis), as the length of its shift with each tag in units
	of its training standard deviation, and how far the weight directions have rotated, out
	of three components (orange, right axis).

The preprocessing part is the larger of the two. The centre of the tags has moved by
about 1.6 training standard deviations per tag at the end of the record. The kernel
part is smaller, and it makes little difference to the accuracy: with a ten times larger
:math:`\mu` the RMSEP on the testing data changes from 7.5 to 7.0 kPa only. On this record
the useful part of the adaptation is the moving centre, which is also why a bias update
works. This is specific to these data; where the relation between the tags and the
response changes, the kernel part carries more.

.. code-block:: python

	_, err_fast, overlap_fast = run_adaptive(forgetting_factor=0.10)
	print("mu = 0.01:", score(err_adaptive, testing), f"overlap {overlap[-1]:.1f}")
	# mu = 0.01: [7.5, 0.9, 56] overlap 1.9
	print("mu = 0.10:", score(err_fast, testing), f"overlap {overlap_fast[-1]:.1f}")
	# mu = 0.10: [7.0, 0.7, 49] overlap 1.4

Watching the model age
~~~~~~~~~~~~~~~~~~~~~~~

The subspace overlap shows how far the model has moved from the training model. It starts
at 3, the number of components, and it changes when a laboratory value arrives. Its trace
also shows whether :math:`\mu` is too large: if the overlap jumps up and down from one
laboratory value to the next, the model follows the single samples, and not only the slow
drift.

.. code-block:: python

	fig = go.Figure()
	fig.add_trace(go.Scatter(x=vp["month"], y=overlap_fast,
	    line=dict(color=ORANGE, width=0.7), name="mu = 0.10"))
	fig.add_trace(go.Scatter(x=vp["month"], y=overlap,
	    line=dict(color=DARK_BLUE, width=0.9), name="mu = 0.01"))
	fig.add_hline(y=A, line_color="grey", line_dash="dot",
	    annotation_text="unchanged (= number of components)")
	# start of the testing data
	fig.add_vline(x=test_start, line_color=ORANGE, line_dash="dash")
	fig.update_layout(xaxis_title="Time since start [months]",
	    yaxis_title="Subspace overlap [components]", height=340,
	    margin=dict(l=70, r=20, t=30, b=50))
	fig.show()

.. figure:: ../figures/monitoring/adaptive-softsensor-distance-roughness.png
	:source: monitoring/adaptive-softsensor-figures.py
	:alt: The subspace overlap against time for two adaptation rates. With mu = 0.01 it falls in steps from 3 to about 2 in the first 13 months, drops to 1.1 between months 17 and 20, and returns to 1.9. With mu = 0.10 it falls to about 2 within the first months and then jumps up and down between 1 and 2.5.
	:width: 850px
	:scale: 80
	:align: center

	The subspace overlap of the adaptive model with :math:`\mu = 0.01` (blue) and with a ten
	times larger value (orange). The flat stretch between months 17 and 20 has no
	laboratory values.

.. _APPS_adaptive_choosing_settings:

Choosing the adaptation settings
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

A natural way to score an on-line model is its **one-step-ahead prediction error**: at
each laboratory sample, predict with the model as it stands from past data only, then
reveal the value and let the model learn from it. This is also called the *prequential*
error, from "predictive sequential". It is large when the model adapts too slowly, as a
bias returns, and when it adapts too quickly, as the predictions become noisy.

Choose the settings on other samples than those that judge the final model. Here they are
chosen on the samples between the training and the testing data. Each panel changes one
adaptation rate, and keeps the others at their chosen values:

.. code-block:: python

	sweeps = {"lambda_center": [0.0003, 0.001, 0.003, 0.01],
	          "lambda_center_y": [0.06, 0.12, 0.25, 0.5],
	          "forgetting_factor": [0.001, 0.01, 0.1]}
	fig = make_subplots(rows=1, cols=3, shared_yaxes=True, subplot_titles=list(sweeps))
	for col, (name, values) in enumerate(sweeps.items(), start=1):
	    rmsep = [score(run_adaptive(**{name: v})[1], before)[0] for v in values]
	    fig.add_trace(go.Scatter(x=values, y=rmsep, mode="lines+markers",
	        line=dict(color=DARK_BLUE)), row=1, col=col)
	    fig.add_vline(x=settings[name], line_color=ORANGE, line_dash="dot", row=1, col=col)
	    print(name, dict(zip(values, rmsep)))
	# lambda_center {0.0003: 6.0, 0.001: 5.6, 0.003: 5.6, 0.01: 6.0}
	# lambda_center_y {0.06: 7.5, 0.12: 6.0, 0.25: 5.6, 0.5: 5.7}
	# forgetting_factor {0.001: 5.5, 0.01: 5.6, 0.1: 5.5}
	fig.update_xaxes(type="log")
	fig.update_yaxes(title_text="RMSEP [kPa]", col=1)
	fig.update_layout(height=320, showlegend=False)
	fig.show()

.. figure:: ../figures/monitoring/adaptive-softsensor-sensitivity.png
	:source: monitoring/adaptive-softsensor-figures.py
	:alt: Three panels of the RMSEP before the testing data against one adaptation rate each. The rate of the tag centre has a flat minimum of 5.6 kPa between 0.001 and 0.003. The rate of the centre of the laboratory value falls from 7.5 kPa at 0.06 to 5.6 kPa at 0.25, and stays there. The forgetting factor makes no difference between 0.001 and 0.1.
	:width: 900px
	:scale: 80
	:align: center

	One-step-ahead RMSEP on the samples before the testing data, as each adaptation rate is
	changed around its chosen value (orange dotted line).

The centring rate of the laboratory value matters most. There is only one value every few
days, so a slow rate takes weeks to follow a change. The centring rate of the tags has a flat
minimum. A slower centre falls behind the process; a faster one follows the normal variation
of the tags, which is the information that the model predicts from. The rate :math:`\mu` of
the kernel makes no difference here. All these errors are larger than the 3.4 kPa of the static
model on the same samples: while the process does not move, adaptation only adds scatter.

.. _APPS_adaptive_features:

Features or adaptation: a first-principles view
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Can better *features* make the static model hold for longer? The vapour pressure of a
hydrocarbon stream is set by its composition. Composition is not measured, but it shows
in the temperatures and the pressure of the column together, through a
Clausius-Clapeyron relation, in which the logarithm of the pressure varies with the
inverse absolute temperature. We try three groups of features:

*	the difference between each column temperature and the average of all of them;
*	ratios of the flows, such as the reflux ratio;
*	the product of the logarithm of the pressure and the inverse bottom temperature.

The ratios need care: each divides by a flow held above a small minimum, because a raw
ratio diverges when a flow is near zero, and one such value would distort the fit.

.. code-block:: python

	temp = [c for c in tags if c.startswith("temp_")]
	flow = [c for c in tags if c.startswith("flow_")]

	differences = vp[temp].sub(vp[temp].mean(axis=1), axis=0).add_suffix("_diff")

	ratios = pd.DataFrame(index=vp.index)
	for i in range(len(flow)):
	    for j in range(i + 1, len(flow)):
	        size = vp[flow[j]].abs()
	        ratio = vp[flow[i]] / size.clip(lower=max(0.01, size.quantile(0.10)))
	        ratios[f"ratio_{i}{j}"] = ratio.clip(*ratio.quantile([0.01, 0.99]))

	log_pressure = np.log10((vp["pres_01"] + 101.325) / 101.325)
	product = (log_pressure * vp["inv_bot_temp"]).rename("product").to_frame()

	def static_with(features, components=A):
	    """Errors of a static PLS model on the tags and some extra columns."""
	    X = pd.concat([vp[tags], *features], axis=1).iloc[lab_rows].reset_index(drop=True)
	    model = PLS(n_components=components, scale=True)
	    model.fit(X[training], lab.loc[training, ["vapour_pressure_kpa"]])
	    return model.predict(X).to_numpy().ravel() - y_lab

	groups = {"tags only": [], "+ differences": [differences], "+ ratios": [ratios],
	          "+ product": [product], "+ all three": [differences, ratios, product]}
	for name, features in groups.items():
	    print(f"{name}: {score(static_with(features), testing)}")
	# tags only: [12.6, 11.1, 35]
	# + differences: [11.1, 9.6, 30]
	# + ratios: [12.4, 10.9, 35]
	# + product: [12.9, 11.4, 36]
	# + all three: [11.2, 9.8, 31]

With all three groups the RMSEP on the testing data falls from 12.6 to 11.2 kPa. That
gain is small beside the one from a bias update, and it does not come from new
information. It comes from the temperature differences. Each of them is a linear
combination of temperatures that the model already has, so they cannot tell the model
anything new: they only give the temperatures more weight, as 13 more columns of an
autoscaled :math:`\mathbf{X}`. The ratios and the product are the features that a linear
model cannot form from the tags, and they change little.

The gain also depends on the number of components:

.. code-block:: python

	for name in ("tags only", "+ all three"):
	    print(name, [score(static_with(groups[name], components), testing)[0]
	                 for components in range(1, 6)])
	# tags only [13.8, 11.6, 12.6, 14.2, 11.5]
	# + all three [12.6, 12.1, 11.2, 12.8, 9.1]

With two components the model with the extra features is the worse of the two. When an
improvement comes and goes with a setting like this, do not build on it. A useful check is
to add columns of random numbers instead, several times, and see how much the error
changes without any information at all:

.. code-block:: python

	def random_columns(seed, count=17):
	    values = np.random.default_rng(seed).standard_normal((len(vp), count))
	    return pd.DataFrame(values, index=vp.index).add_prefix("random_")

	noise = [score(static_with([random_columns(seed)]), testing)[0] for seed in range(20)]
	print(f"17 random columns, 20 times: RMSEP from {min(noise)} to {max(noise)}")
	# 17 random columns, 20 times: RMSEP from 12.1 to 13.8

The random columns have a second use. They carry no information, so they give a reference
level for the Variable Importance in Projection (VIP), which summarises how much each tag
contributes to the prediction (Wold, Johansson and Cocchi, *3D QSAR in Drug Design*, ESCOM,
1993). A tag whose VIP is below that of the best random column is a candidate to drop. One
draw is not enough, because the best random column differs from draw to draw:

.. code-block:: python

	def weak_tags(seed):
	    X = pd.concat([vp[tags], random_columns(seed)], axis=1).iloc[lab_rows[training]]
	    y = vp["vapour_pressure_kpa"].iloc[lab_rows[training]].to_frame()
	    vip = PLS(n_components=A, scale=True).fit(X, y).vip()
	    return set(vip[tags].index[vip[tags] < vip.drop(tags).max()])

	draws = [weak_tags(seed) for seed in range(20)]
	sizes = [len(weak) for weak in draws]
	print(f"tags below the best random column: {min(sizes)} to {max(sizes)}")
	# tags below the best random column: 4 to 8
	print("in all 20 draws:", sorted(set.intersection(*draws)))
	# in all 20 draws: ['inv_cond_pres', 'pres_01', 'temp_01', 'temp_06']

Check such a list against what you know of the process before you drop anything. Two of
these four are measurements of the pressure, which a model of the vapour pressure may
need once the column operates at another pressure than during training.

On this record the bias update is the simplest correction, and it has the smallest error.
Two cautions apply to any sensor that corrects itself. First, hold back the updates
during shutdowns and transitions, so that the sensor does not learn from operation that
it is not meant to describe. Second, an updated sensor follows the process, so a fault
that develops slowly can look like drift, and be corrected away. Keep the monitoring
charts of the fixed training model beside it: they still show that the process has moved.
