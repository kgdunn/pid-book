.. _APPS_soft_sensors:

Soft sensors and inferential sensors
=====================================

.. index::
	single: soft sensors
	single: inferential sensors
	pair: soft sensors; applications

A soft sensor (also called an inferential sensor) infers a hard-to-measure quality variable from
cheap, real-time process measurements that are already on the data historian. PLS has been used for
this purpose since at least `Mejdell and Skogestad (1991) <https://doi.org/10.1021/ie00060a007>`_, who
estimated distillation compositions from temperatures. `Kresta, Marlin and MacGregor (1994)
<https://literature.learnche.org/item/17/development-of-inferential-process-models-using-pls>`_
describe how to build such models.
The next subsection outlines what these sensors are and how they are built; the rest of this
section is a worked example: predicting the Kappa number on a continuous Kamyr pulp digester,
where the Kappa number is reported less often, and with more delay, than the process tags
around it.

.. _LVM_inferential_sensors:

What a soft sensor is
~~~~~~~~~~~~~~~~~~~~~

The intention of an inferential sensor is to infer a hard-to-measure property, usually a lab
measurement or an expensive measurement, using a combination of process data and
software-implemented algorithms. These sensors also go by the names of software sensors or just
soft sensors.

Consider a distillation column where various automatic measurements are used to predict the
vapour pressure. The actual vapour pressure is a lab measurement, usually taken 3 or 4 times per
week, and the result is reported several hours after the sample is drawn. The soft sensor can
predict the lab value from the real-time process measurements with sufficient accuracy. This is a
common soft sensor on distillation columns. The lab values are used to build (train) the software
sensor and to update it periodically.

Other interesting examples use camera images to predict hard-to-measure values. In the paper by
`Honglu Yu, John MacGregor, Gabe Haarsma and Wilfred Bourg
<https://literature.learnche.org/item/57/digital-imaging-for-online-monitoring-and-control-of-industrial-snack-food-processes>`_
(*Ind. Eng. Chem. Res.*, **42**, 3036–3044, 2003), the authors describe how machine vision is
used to predict, in real-time, the seasoning of various snack-food products. This sensor uses
the colour information of the snacks to infer the amount of seasoning dispensed onto them. The
dispenser is controlled via a feedback loop to ensure the seasoning is at target.

Once validated, a soft sensor can also reduce costs of a process by allowing for rapid feedback
control of the inferred property, so that less off-specification product is produced. They also
often have the side-effect that reduced lab sampling is required; this saves on manpower costs.

Soft sensors using latent variables will almost always be PLS models. Once the model has been
built, it can be applied in real-time. The |T2| and SPE value for each new observation is checked
for consistency with the model before a prediction is made. Contribution plots are used to
diagnose unusual observations.

It is an indication that the predictive models need to be updated if the SPE and/or |T2| values
are consistently above the limits. An MLR-based model has one such check, the :ref:`leverage
<LS_leverage>` of the new observation. Leverage puts an unusual but consistent observation and a
broken correlation in the same number, where a PLS model shows them separately, as |T2| and SPE.

.. _APPS_soft_sensors_monitoring_recap:

Recap: process monitoring and the lab-measurement gap
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Recall from the earlier chapter on :ref:`process monitoring <SECTION-process-monitoring>` that
control charts are built in two phases: phase 1 fits a chart to a stretch of stable historical
data, and phase 2 uses that chart on new, real-time data to flag unusual variability so that an
operator can intervene. We were careful to point out that
:ref:`monitoring is not feedback control <monitoring_is_not_feedback_control>`: the adjustments
that follow an alarm are infrequent, manual, and made only when a special cause has been
identified.

This procedure has a practical requirement: the variable being charted must be available in
real-time. A temperature, a flow rate or a pressure updates every few seconds and presents no
difficulty. An on-line composition analyser is slower; a chromatograph, for example, reports once
in every analysis cycle of several minutes. The case that fits least is the lab measurement: a final
quality property that is sampled at intervals of an hour or more, and reported one or more hours
after that. Such a chart is always behind the process, and the off-specification material may
have moved downstream before a disturbance shows on it.

A soft sensor solves this problem by inferring the lab value in real-time from the process tags
that are available at that moment. The model is built on historical data where both the process
tags and the lab values were collected; once it has been validated the prediction is used in
place of the lab value on the monitoring chart, on the on-line trend, or in a feedback loop. The
two phases still apply: the model is fitted on a representative stretch of historical data and
tested on data it has not seen (both are part of phase 1) before it is used on-line (phase 2). For a
step-by-step procedure that covers the engineering choices along the way, see `Lin, Recke, Knudsen
and Jørgensen (2007)
<https://literature.learnche.org/item/107/a-systematic-approach-for-soft-sensor-development>`_.

.. _APPS_soft_sensors_case_kamyr:

Case study: predicting Kappa number on a Kamyr digester
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

A continuous Kamyr digester cooks wood chips under pressure in white-liquor to dissolve the lignin
that binds the cellulose fibres. The amount of lignin that remains in the pulp is summarised by a
single quality number, the :index:`Kappa number`. A high Kappa number indicates a brown,
paperboard-grade pulp; a low Kappa number indicates a pulp that is closer to a bleachable grade.
The mill aims to hold the Kappa number on target with as little variability as possible.

The Kappa number is conventionally a wet-chemistry lab measurement defined by the ISO 302
titration method, which is itself about 30 minutes of bench work; once sampling, transport,
sample preparation, lab queueing and reporting are added, the practical turnaround on a busy
mill is typically one to two hours, and the sampling frequency is usually no faster than that.
Many mills also have an on-line Kappa analyser, an optical instrument that samples the pulp
automatically and is calibrated against the laboratory method. Where there is none, the fastest
information about the digester is the existing process historian, which is what a soft sensor
lets us turn into a real-time Kappa estimate. `Dayal,
MacGregor, Taylor, Kildaw and Marcikic (1994)
<https://literature.learnche.org/item/124/application-of-feedforward-neural-networks-and-partial-least-squares-regression-to-modelling-kappa-number-in-a-continuous-kamyr-digester>`_
demonstrated PLS and neural networks side by side on exactly this problem and on the same data
set we use here.

The data set used here is the `Kamyr digester data <https://openmv.net/info/kamyr-digester>`_
from openmv.net, an hourly record from a kraft mill in Alberta. The file is 301 rows by 23
columns: the first column is an ``Observation`` timestamp, ``Y-Kappa`` is the lab measurement
that we want to predict, and the remaining 21 columns are process tags. Two of the process
columns, ``AAWhiteSt-4`` and ``SulphidityL-4``, are missing on about half of the rows and we
drop them, leaving 19 process tags in :math:`\mathbf{X}`.

Several of the tags have already been pre-aligned in time: a column name that ends in a digit
indicates how many hours that tag has been shifted to line up with the Kappa number it eventually
produces. Going by their names, ``ChipLevel4`` is the chip level lagged 4 hours, ``BlackFlow-2`` is the
black-liquor flow lagged 2 hours, ``SteamHeatF-3`` is the steam-heater flow lagged 3 hours. The
data set does not say why the other six tags (``ChipRate``, ``BF-CMratio``, ``BlowFlow``, ``UCZAA``,
``WeakLiquorF``, ``WeakWashF``) have no lag.

We load the file, and drop the timestamp and the two mostly-missing columns. The first 70% of the
rows are for training, and the last 30% for testing. The remaining gaps are filled with the median
of the *training* rows, because a sensor in use does not know the median of the future. The same
``digester`` dataframe is reused throughout this section, so the plotting and modelling blocks
below can be pasted in order to reproduce every figure:

.. code-block:: python

	import numpy as np
	import pandas as pd
	import plotly.graph_objects as go
	from plotly.subplots import make_subplots
	from process_improve.multivariate import PLS, MCUVScaler

	digester = pd.read_csv("https://openmv.net/file/kamyr-digester.csv")
	digester.columns = [c.strip() for c in digester.columns]
	digester = digester.drop(columns=["Observation", "AAWhiteSt-4", "SulphidityL-4"])
	n_train = int(round(0.70 * len(digester)))
	digester = digester.fillna(digester.iloc[:n_train].median())
	print(f"{n_train} rows for training, {len(digester) - n_train} for testing")
	# 211 rows for training, 90 for testing

	sample = np.arange(len(digester))
	fig = make_subplots(rows=3, cols=1, shared_xaxes=True, vertical_spacing=0.05)
	fig.add_trace(go.Scatter(x=sample, y=digester["Y-Kappa"], mode="lines",
		line=dict(color="black"), showlegend=False), row=1, col=1)
	fig.add_trace(go.Scatter(x=sample, y=digester["ChipLevel4"], mode="lines",
		line=dict(color="#1f77b4"), showlegend=False), row=2, col=1)
	fig.add_trace(go.Scatter(x=sample, y=digester["BlackFlow-2"], mode="lines",
		line=dict(color="#d62728"), showlegend=False), row=3, col=1)
	fig.update_yaxes(title_text="Y-Kappa", row=1, col=1)
	fig.update_yaxes(title_text="ChipLevel4", row=2, col=1)
	fig.update_yaxes(title_text="BlackFlow-2", row=3, col=1)
	fig.update_xaxes(title_text="Sample (1 hour spacing)", row=3, col=1)
	fig.update_layout(height=620, margin=dict(l=70, r=20, t=20, b=50))
	fig.show()

.. figure:: ../figures/monitoring/Kappa-soft-sensor-raw-data.png
	:alt: Raw Kappa number and two of the lagged process tags plotted against sample number.
	:width: 750px
	:scale: 90
	:align: center

	The Kappa number in the top panel covers a range of about 15 units (from 12 to 28 Kappa).
	The two pre-shifted process tags below it move on the same time-scale and provide the
	real-time information that the soft sensor will use.

.. _APPS_soft_sensors_building_model:

Building the soft sensor
~~~~~~~~~~~~~~~~~~~~~~~~

We build the model with PLS, using the Kappa number as the :math:`y`-variable and the nineteen
process tags as the :math:`\mathbf{X}` block. The ``process-improve`` package provides a ``PLS``
class and an ``MCUVScaler`` for centring and scaling. The data are centred to zero mean and
scaled to unit standard deviation before fitting: PLS scores and loadings are only interpretable
in that form. The ``PLS`` class scales both blocks itself by default (``scale=True``); since the
blocks are already standardised by ``MCUVScaler``, the model is fitted with ``scale=False`` so the
data are not scaled a second time.

.. code-block:: python

	X = digester.drop(columns=["Y-Kappa"])
	y = digester[["Y-Kappa"]]

	scaler_x = MCUVScaler().fit(X)
	scaler_y = MCUVScaler().fit(y)

	model = PLS(n_components=2, scale=False).fit(scaler_x.transform(X),
	                                             scaler_y.transform(y))

The cumulative :math:`R^2_Y` measures how much of the Kappa variability the model accounts for as
each latent variable is added:

.. code-block:: python

	print(model.r2_cumulative_.round(3).to_list())
	# [0.351, 0.505]

The first component picks up 35% of the Kappa variability, and the second adds another 15%, for a
cumulative of about 50%. We use two components to keep the example simple; choose their number for a real
sensor by :ref:`cross-validation <LVM_number_of_components>` on the training rows.

The regression coefficients show which tags drive the model:

.. code-block:: python

	coefs = model.beta_coefficients_.iloc[:, 0]
	colors = ["#1f77b4" if c >= 0 else "#d62728" for c in coefs.values]
	fig = go.Figure(go.Bar(x=coefs.index, y=coefs.values, marker_color=colors))
	fig.add_hline(y=0, line_color="black", line_width=0.6)
	fig.update_layout(yaxis_title="Coefficient on scaled X", xaxis_tickangle=-40,
		height=420, margin=dict(l=70, r=20, t=20, b=120))
	fig.show()

.. figure:: ../figures/monitoring/Kappa-soft-sensor-coefficients.png
	:alt: Bar chart of PLS regression coefficients onto Y-Kappa for the nineteen process tags.
	:width: 750px
	:scale: 80
	:align: center

	PLS regression coefficients on the centred and scaled :math:`\mathbf{X}`. The bar heights are
	directly comparable. ``BF-CMratio``, ``ChipLevel4``, ``SteamHeatF-3``, ``ChipRate``,
	``SteamFlow-4`` and ``WhiteFlow-4`` carry most of the relationship to ``Y-Kappa``.

Some of the signs match what is known about the chemistry of the cook. A higher ``SteamHeatF-3``,
``SteamFlow-4`` or ``WhiteFlow-4`` puts more heat or active alkali into the digester, increases
the rate of delignification, and pulls the Kappa number down: their coefficients are negative.
A higher ``ChipRate`` moves more wood through the digester for the same heat and alkali, leaves
more residual lignin, and pushes the Kappa number up. Other coefficients, such as those of
``BF-CMratio``, the largest, and ``ChipLevel4``, have no such simple explanation. They may reflect
how the mill is operated: the coefficients are a correlation, not a causation.

The cumulative :math:`R^2_Y` reports the fit on the data we trained on. To know whether the model
will be useful as a live soft sensor we have to evaluate it on data it has never seen. We split
the 301 rows in time order, as above: the first 211 rows for training and the last 90 as a held-out
test set. We report the root-mean-square error of prediction (RMSEP) on the test set:

.. code-block:: python

	def evaluate_split(df, x_cols, y_col, n_components=2):
		train, test = df.iloc[:n_train].dropna(), df.iloc[n_train:]
		sx = MCUVScaler().fit(train[x_cols])
		sy = MCUVScaler().fit(train[[y_col]])
		m = PLS(n_components=n_components, scale=False).fit(sx.transform(train[x_cols]),
			sy.transform(train[[y_col]]))
		y_hat_scaled = pd.DataFrame(
			np.asarray(m.predict(sx.transform(test[x_cols]))),
			index=test.index, columns=[y_col])
		y_hat = sy.inverse_transform(y_hat_scaled).values.ravel()
		y_obs = test[y_col].values
		rmsep = float(np.sqrt(np.mean((y_obs - y_hat) ** 2)))
		return rmsep, y_obs, y_hat

	x_cols = list(X.columns)
	rmsep_base, y_obs_base, y_hat_base = evaluate_split(digester, x_cols, "Y-Kappa")
	print(f"RMSEP (process tags only): {rmsep_base:.2f} Kappa units")
	# RMSEP (process tags only): 1.96 Kappa units

The same predicted-vs-observed scatter is reused below for the lag-augmented model, so we
define it once as a helper:

.. code-block:: python

	def plot_obs_pred(y_obs, y_hat, title):
		lo = float(min(y_obs.min(), y_hat.min()))
		hi = float(max(y_obs.max(), y_hat.max()))
		pad = 0.05 * (hi - lo)
		fig = go.Figure()
		fig.add_trace(go.Scatter(x=[lo - pad, hi + pad], y=[lo - pad, hi + pad],
			mode="lines", line=dict(color="black", dash="dash", width=1), name="ideal"))
		fig.add_trace(go.Scatter(x=y_obs, y=y_hat, mode="markers",
			marker=dict(size=8, opacity=0.8), name="predictions"))
		fig.update_layout(title=title, xaxis_title="Observed Kappa",
			yaxis_title="Predicted Kappa", height=520, width=580)
		fig.update_yaxes(scaleanchor="x", scaleratio=1)
		fig.show()

	plot_obs_pred(y_obs_base, y_hat_base, "Soft sensor predictions: process tags only")

.. figure:: ../figures/monitoring/Kappa-soft-sensor-obs-pred-base.png
	:alt: Predicted vs observed Kappa number on the held-out test set with the process-tag model.
	:width: 600px
	:scale: 80
	:align: center

	Predicted *vs* observed Kappa number on the held-out test set, using only the 19 process tags.
	The RMSEP is 1.96 Kappa units.

Is an RMSEP of 1.96 good? The number means little until it stands beside what you would use without
the model. One alternative is the average of the training rows. Another is the most recent lab
value, and how good that is depends on how old it is. We compare the alternatives for a lab value
that is one hour old, and for one that is two hours old:

.. code-block:: python

	def rmse(y_hat):
		return float(np.sqrt(np.mean((digester["Y-Kappa"].iloc[n_train:] - y_hat) ** 2)))

	average = digester["Y-Kappa"].iloc[:n_train].mean()
	print(f"average of the training rows: {rmse(average):.2f}")
	# average of the training rows: 2.30

	for hours in (1, 2):
		lagged = digester.copy()
		lagged["last_lab"] = lagged["Y-Kappa"].shift(hours)
		tags_and_lab, _, y_hat = evaluate_split(lagged, x_cols + ["last_lab"], "Y-Kappa")
		if hours == 1:
			y_hat_lag, with_lab = y_hat, lagged
		rows = lagged.iloc[:n_train].dropna()
		slope, intercept = np.polyfit(rows["last_lab"], rows["Y-Kappa"], 1)
		last_lab = lagged["last_lab"].iloc[n_train:]
		print(f"lab value of {hours} h ago: repeated {rmse(last_lab):.2f}, regression on it "
		      f"{rmse(intercept + slope * last_lab):.2f}, with the tags {tags_and_lab:.2f}")
	# lab value of 1 h ago: repeated 1.87, regression on it 1.72, with the tags 1.72
	# lab value of 2 h ago: repeated 2.26, regression on it 1.98, with the tags 1.95

.. list-table:: RMSEP of the Kappa number on the 90 test rows, by what is available at the time of prediction. The PLS models have two components.
	:header-rows: 1
	:widths: 46 27 27

	* - Predicted from
	  - Lab value is 1 hour old
	  - Lab value is 2 hours old
	* - The average of the training rows
	  - 2.30
	  - 2.30
	* - The last lab value, repeated
	  - 1.87
	  - 2.26
	* - A regression on the last lab value
	  - 1.72
	  - 1.98
	* - The process tags (the soft sensor)
	  - 1.96
	  - 1.96
	* - The process tags and the last lab value
	  - 1.72
	  - 1.95

The delay of the lab decides what the soft sensor is worth here. The Kappa number is strongly
related to its value one hour earlier. If the lab reports within the hour, a straight line through the
last value predicts better than this two-component soft sensor. With the one to two hours that a lab
usually needs, that advantage is gone: the process tags do as well as the last lab value, and they
are available immediately, also when no sample was taken.

In the table, the tags seem to add nothing to the last lab value. That is an effect of the two
components. With more of them, the tags do contribute:

.. code-block:: python

	for a in range(2, 7):
		tags_only = evaluate_split(digester, x_cols, "Y-Kappa", a)[0]
		tags_and_lab = evaluate_split(with_lab, x_cols + ["last_lab"], "Y-Kappa", a)[0]
		print(f"{a} components: tags {tags_only:.2f}, tags and lab value {tags_and_lab:.2f}")
	# 2 components: tags 1.96, tags and lab value 1.72
	# 3 components: tags 1.89, tags and lab value 1.60
	# 4 components: tags 1.69, tags and lab value 1.48
	# 5 components: tags 1.80, tags and lab value 1.46
	# 6 components: tags 2.00, tags and lab value 1.51

From three components on, the tags together with a lab value of one hour ago predict better than
that lab value alone, which has an RMSEP of 1.72. These are the errors on the test rows. They show
that two components are too few, but the number itself is chosen on the training rows, by
cross-validation.

The table gives the error on average, and hides *where* the soft sensor disagrees with the lab.
Plotting the predictions against time shows that as well:

.. code-block:: python

	sample = np.arange(len(y_obs_base))
	fig = go.Figure()
	fig.add_trace(go.Scatter(x=sample, y=y_obs_base, mode="lines",
		line=dict(color="black", width=2.4), name="Lab (actual)"))
	fig.add_trace(go.Scatter(x=sample, y=y_hat_base, mode="lines+markers",
		line=dict(color="#1f77b4", dash="dash"), marker=dict(symbol="circle", size=6),
		name="Soft sensor: process tags only"))
	fig.add_trace(go.Scatter(x=sample, y=y_hat_lag, mode="lines+markers",
		line=dict(color="#d62728", dash="dot"), marker=dict(symbol="square", size=6),
		name="Process tags + lab value of 1 hour ago"))
	fig.update_layout(xaxis_title="Test sample index (1 hour spacing)",
		yaxis_title="Kappa number", height=440)
	fig.show()

.. figure:: ../figures/monitoring/Kappa-soft-sensor-time-series.png
	:alt: Time-series overlay of held-out Kappa predictions and the actual lab values.
	:width: 900px
	:scale: 80
	:align: center

	Held-out test predictions over time. The actual lab Kappa is the solid black line; the
	process-tags-only prediction is the blue dashed line with round markers; the lag-augmented
	prediction, which uses the lab value of one hour ago, is the red dotted line with square
	markers. Both follow the large changes of the first 30 hours, and after hour 70 both predict
	too high for several hours at a time. The lag-augmented prediction stays closer to the lab
	value, through the lab value itself.

.. note::

	The PLS coefficients are a measure of correlation, not causation. They are useful as a
	starting point for a discussion with the operators about what is driving the variability in
	the process, but they should not be interpreted as a cause-and-effect statement on their own.

This soft sensor can now be deployed in the same way as any other monitoring artefact: the model
is fit on a representative stretch of historical operation, tested on a held-out tail, and once
the RMSEP is small enough compared to the Kappa specification limits, the prediction is wired
into the same chart that would have been used for the lab value. The chart now shows an estimate as
soon as the process tags are read, before the lab value of the same pulp is reported. `Tzovla and
Mehta (2002)
<https://literature.learnche.org/item/103/creating-intelligence-automating-the-approach-to-development-and-online-operation-of-soft-sensors>`_
describe how this build-test-deploy loop can be automated for soft sensors inside commercial
control systems.

The relationship between :math:`\mathbf{X}` and the Kappa number changes over time, with chip
species, mill upsets and seasonal raw-material variation. A soft sensor that is never updated will
gradually lose accuracy. A simple and widely used remedy is a *bias update*: each new lab value
corrects an offset that is added to the prediction. When the relationship itself changes, the model
is re-fitted on a moving window or updated recursively; `Kadlec, Grbić and Gabrys (2011)
<https://literature.learnche.org/item/106/review-of-adaptation-mechanisms-for-data-driven-soft-sensors>`_
review these. The section on :ref:`an adaptive soft sensor <APPS_adaptive_soft_sensor>` compares a bias
update with a recursive model on plant data.

Further reading
~~~~~~~~~~~~~~~~

* Luigi Fortuna, Salvatore Graziani, Alessandro Rizzo and M. Gabriella Xibilia,
  `Soft Sensors for Monitoring and Control of Industrial Processes <https://literature.learnche.org/item/111/soft-sensors-for-monitoring-and-control-of-industrial-processes>`_,
  Springer, 2007. A book-length treatment that covers the modelling, validation and deployment
  topics introduced here in much more depth.

* Petr Kadlec, Bogdan Gabrys and Sibylle Strandt,
  "`Data-driven soft sensors in the process industry <https://literature.learnche.org/item/105/data-driven-soft-sensors-in-the-process-industry>`_",
  *Computers and Chemical Engineering*, **33**, 795-814, 2009. A survey of the field, useful for
  orienting yourself in the wider literature beyond the PLS-based approach used in this section.

* Hector M. Budman, Chris Webb, Tyler R. Holcomb and Manfred Morari,
  "`Robust inferential control for a packed-bed reactor <https://literature.learnche.org/item/22/robust-inferential-control-for-a-packed-bed-reactor>`_",
  *Industrial and Engineering Chemistry Research*, **31**, 1665-1679, 1992. An early experimental
  study of inferential control, with a PLS estimator, on a laboratory reactor.

* Steven D. Roney,
  `Development of inferential sensors for chemical processes using partial least squares <https://literature.learnche.org/item/143/development-of-inferential-sensors-for-chemical-processes-using-partial-least-squares>`_,
  Masters thesis, McMaster University, 1998. A long-form treatment of how to build a PLS
  inferential sensor for chemical processes.
