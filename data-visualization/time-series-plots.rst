.. _visualization_time_series:

Time-series plots
=================

.. youtube:: https://www.youtube.com/watch?v=aU6eZuiG8ck&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=1

We start off by considering a plot most often seen in engineering applications: the :index:`time-series plot <pair: time-series plots; visualization>`. The time-series plot is a univariate plot: it shows only one variable. It is a 2-dimensional plot in which one axis, the time-axis, shows graduations at an appropriate scale (seconds, minutes, weeks, quarters, years), while the other axis shows the numeric values. Usually, the time-axis is displayed horizontally, but this is not a requirement: some interesting analysis can be done with time running vertically.

Many statistical packages call this a :index:`line plot <pair: line plot; visualization>`, as it can be used generally to display any sort of sequence, whether it is along time or some other ordering. The time-series plot is an excellent way to visualize long sequences of data. It tells a visual story along the sequence axis, and the human brain is remarkably good at absorbing this high density of data and locating patterns in the data such as sinusoids, spikes, and outliers. Telling which of those patterns are larger than the usual variation takes more than the plot: a longer record, or the limits that a :ref:`monitoring chart <monitoring_shewhart_chart>` draws around that variation.

Here are some tips for effective time-series plots:

-	The software should have horizontal and vertical zooming ability. Once zoomed in, there must be tools to scroll up, down, left and right.

-	Always label the *x*-axis appropriately with (time) units that make sense.

	.. _visualization-bad-labels:

	.. image:: ../figures/visualization/CPU-temperature_-_from_www_aw_org_on_26_Dec_2009.png
		:alt: A screenshot of a plot titled "aq.org CPU temperature over time": the temperature, in degrees Celsius, on an axis from 35 to 60. Red plus markers show the actual values, which are whole degrees, and a thin green line shows the smoothed data. The temperature lies between about 50 and 56 degrees over the first five intervals of the time axis and then falls to between 44 and 50 degrees. All ten tick labels on the time axis read "Sat 00:00".
		:align: center
		:width: 750px
		:scale: 76 %

	This plot, found on the Internet, shows a computer's CPU temperature with time. There are several problems with the plot, but the key issue here is the *x*-axis. This plot is probably the result of poor default settings in the software, but as you will start to realize, bad defaults are very common in most software packages. They waste your time when you have to repeatedly modify the charts, especially if you are just starting out with exploring the data. Good software will sensibly label the time-based axis for you.

	The Python code below shows how to do this correctly: a real ``pd.DatetimeIndex``, a Plotly time axis formatted with month/year tick labels, and a rolling-mean overlay that helps separate signal from noise.

	.. literalinclude:: /data-visualization/gists/time-series-plot.py
		:language: python

-	When plotting more than one trajectory (a vector of values) against time, it is helpful if the
	lines do not cross or jumble too much. This allows you to clearly see the relationship with
	other variables.

	.. _visualization-second-axis:

	A second *y*-axis on the right-hand side is sometimes used when plotting two trajectories that
	have different units or ranges. Interpret such plots with care: the two vertical scales are
	chosen independently of each other, so the point where the lines cross, and how strongly the
	lines appear to move together, depends on the scaling and is not a property of the data. Two
	alternatives need no second axis: give each trajectory its own panel, stacked on a shared time
	axis, or divide each trajectory by its own first value, so that both start at 1 and share one
	axis.

	When plotting three or more trajectories that are in the same numeric range, there are two
	layouts, and what the reader must compare decides between them. On one pair of axes the
	trajectories share the vertical scale, so the reader compares their levels: which one is higher,
	and where they cross. With several :index:`parallel axes <pair: parallel axes; visualization>`
	(one panel for each trajectory, stacked on a shared time axis) no trajectory hides another, so
	the reader sees the shape of each one. The panels keep one time scale, so the reader compares
	when the trajectories change by :ref:`position on a common scale
	<visualization_ranking_of_judgements>`. On one pair of axes, three or more trajectories can cross
	so often that neither comparison is easy.

	.. _visualization-cluttered-trajectories:

	.. image:: ../figures/visualization/three_correlated_variables_-_badly_displayed_in_Numbers.png
		:alt: Three trajectories of 43 samples on one pair of axes, drawn as thick blue, green and orange lines with large ring markers that cross each other many times. The legend sits below the plot, the vertical axis runs from 0 to 3, and each label on the time axis carries the year and a time of 0:00.

	The previous figure shows this jumbled result, drawn with the default settings of a spreadsheet
	package (Apple iWork's *Numbers*, 2009). Differently coloured lines and/or markers may work in
	selected instances, but with three trajectories the lines already clutter each other.

	Using different markers, improving the axis labelling, tightening up the axis ranges, and
	thinning out the ink improves the chart slightly, as shown next.

	.. code-block:: python

		# Three variables, sampled every 12 hours: the values of the figure above, to two decimals.
		type_a = [0.20, 0.25, 0.85, 0.57, 0.43, 0.41, 0.93, 0.10, 0.43, 0.96, 0.34, 0.79, 0.07, 0.68,
		          0.06, 0.82, 0.38, 0.55, 0.68, 0.44, 0.23, 0.42, 0.15, 0.89, 0.43, 0.35, 0.61, 0.76,
		          0.08, 0.31, 0.80, 0.29, 0.41, 0.57, 0.04, 1.00, 0.31, 0.54, 0.84, 0.62, 0.07, 0.59,
		          0.81]
		type_b = [0.59, 0.62, 1.85, 1.24, 0.96, 0.90, 2.06, 0.38, 0.99, 2.11, 0.81, 1.71, 0.14, 1.38,
		          0.28, 1.80, 0.77, 1.19, 1.43, 0.97, 0.67, 0.97, 0.31, 1.93, 1.05, 0.87, 1.29, 1.64,
		          0.21, 0.74, 1.77, 0.70, 0.96, 1.21, 0.23, 2.15, 0.76, 1.27, 1.81, 1.42, 0.28, 1.29,
		          1.74]
		type_c = [1.78, 1.79, 1.27, 1.54, 1.63, 1.67, 1.18, 1.89, 1.62, 1.18, 1.70, 1.33, 1.96, 1.48,
		          1.90, 1.30, 1.70, 1.55, 1.45, 1.64, 1.74, 1.64, 1.91, 1.23, 1.58, 1.67, 1.51, 1.35,
		          1.94, 1.71, 1.30, 1.73, 1.63, 1.53, 1.93, 1.15, 1.70, 1.51, 1.29, 1.47, 1.90, 1.52,
		          1.32]
		three = pd.DataFrame({"Type A": type_a, "Type B": type_b, "Type C": type_c},
		                     index=pd.date_range("2009-01-23", "2009-02-13", periods=43))

		# One pair of axes. Each variable has its own marker shape, and its name stands at the
		# end of its line in place of a legend.
		fig = go.Figure()
		for name, shape in zip(three.columns, ["circle", "square", "diamond"]):
		    fig.add_scatter(x=three.index, y=three[name], mode="lines+markers", marker_symbol=shape)
		    fig.add_annotation(x=three.index[-1], y=three[name].iloc[-1], text=name,
		                       xanchor="left", xshift=8, showarrow=False)
		# Three colours that a reader with a colour-vision deficiency can tell apart.
		fig.update_layout(showlegend=False, colorway=["#0072B2", "#009E73", "#D55E00"])
		fig.update_xaxes(tickformat="%d %b")
		fig.show()

	.. _visualization-three-trajectories-one-axis:

	.. figure:: ../figures/visualization/three-trajectories-one-axis.png
		:source: visualization/three-trajectories.py
		:alt: The same three trajectories on one pair of axes, as thin lines in blue, green and orange with a circle, a square and a diamond as markers. The name of each variable stands at the right end of its line, the vertical axis runs from 0 to about 2.2, and the time axis is labelled with the day and the month. The lines still cross each other.
		:width: 900px
		:align: center

	The version below, with parallel axes, is greatly improved. The results are clearer to
	interpret: variables "Type A" and "Type B" move up and down together, while variable "Type C"
	moves in the opposite direction. Note how the
	*y*-axis for "Type C" is rescaled to start from its minimum value, rather than a value of zero.

	Use tight limits on the *y*-axis, so that the vertical space is used to show the data. Tight
	limits fill each panel with whatever variation its trajectory has, small or large, so the tick
	labels are what show the size of the variation. Each trajectory has its own axis here because
	the reader compares the shape and timing of the trajectories; when the reader must compare
	magnitudes between panels, give the panels the same limits, as in the :ref:`tips on axes and
	frames <visualization_axes_and_frames>`.

	.. code-block:: python

		from plotly.subplots import make_subplots

		# One panel for each variable on a shared time axis. Each panel has its own vertical
		# scale, which covers only the values of its variable.
		fig = make_subplots(rows=3, cols=1, shared_xaxes=True, vertical_spacing=0.05)
		for row, name in enumerate(three.columns, start=1):
		    fig.add_scatter(x=three.index, y=three[name], mode="lines+markers",
		                    line_color="black", row=row, col=1)
		    fig.update_yaxes(title_text=name, row=row, col=1)
		fig.update_layout(showlegend=False, height=500)
		fig.update_xaxes(tickformat="%d %b")
		fig.show()

	.. image:: ../figures/visualization/three-trajectories-panels.png
		:source: visualization/three-trajectories.py
		:alt: The three trajectories in three panels stacked on one time axis, each as a black line with small dots and with its own vertical scale. The peaks of Type A and Type B fall at the same samples, and Type C has a valley at each of those samples. The axis of Type C runs from about 1.1 to 2.0.
		:width: 900px
		:align: center

-	Using the same data as in the previous tip, sparklines show the shape and the timing of each
	sequence in a small space. A sparkline has no axis, so a value can be read only where it is
	printed beside the line, and each sparkline has its own vertical range, so heights cannot be
	compared between sparklines.

	.. code-block:: python

		# Sparklines: no axes. The first and the last value are printed at the ends of each line,
		# and the lowest and the highest value are marked and printed.
		fig = make_subplots(rows=3, cols=1, vertical_spacing=0.25)
		for row, name in enumerate(three.columns, start=1):
		    series = three[name]
		    ends = series.iloc[[0, -1]]
		    extremes = series[[series.idxmin(), series.idxmax()]]
		    place = dict(cliponaxis=False, row=row, col=1)
		    fig.add_scatter(x=series.index, y=series, mode="lines", line_color="black", **place)
		    fig.add_scatter(x=ends.index, y=ends, mode="markers+text", marker_color="black",
		                    text=[f"{name}   {ends.iloc[0]:.2f} ", f" {ends.iloc[1]:.2f}"],
		                    textposition=["middle left", "middle right"], **place)
		    fig.add_scatter(x=extremes.index, y=extremes, mode="markers+text",
		                    marker_color="#D55E00", text=[f"{value:.2f}" for value in extremes],
		                    textposition=["bottom center", "top center"], **place)
		fig.update_xaxes(visible=False)
		fig.update_yaxes(visible=False)
		fig.update_layout(showlegend=False, height=300, width=500, plot_bgcolor="white",
		                  margin=dict(l=130, r=60, t=25, b=25))
		fig.show()

	.. _visualization-sparkline-trajectories:

	.. image:: ../figures/visualization/three-trajectories-sparklines.png
		:source: visualization/three-trajectories.py
		:alt: Three small line plots without axes, one below the other, for Type A, Type B and Type C. Each line has a black dot at its first and at its last sample with the value printed beside it, and an orange dot at its lowest and at its highest sample with the value printed below or above it.
		:width: 460px
		:align: center

	Sparklines are small graphics that carry a high :index:`density of information
	<pair: data density; visualization>`. Tufte, who introduced them, quotes a cartographer's figure
	that the eye can distinguish marks 0.1 mm apart, which is 100 per linear centimeter and 10000
	per square centimeter. These :index:`sparklines <pair: sparklines; visualization>` show the same
	data as the previous plots in a fraction of the space, and are easy to consume on hand-held
	devices such as cellphones and tablet computing devices that are common in chemical plants and
	other engineering facilities. Read more about them in `Tufte's essay on sparklines
	<https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/>`_.


-	When plotting money values over time (e.g. sales of your product over the past 10 years), adjust for :index:`inflation effects <single: inflation; adjusting for>` by dividing by the consumer price index or an appropriate factor. Distortions due to inflation can be very misleading, as this `example of retail sales shows <https://people.duke.edu/~rnau/411infla.htm>`_. For Canadians, here is a `Canadian inflation calculator <https://www.bankofcanada.ca/rates/related/inflation-calculator>`_ from the Bank of Canada that can help you. For most countries you can almost certainly find something similar from the country's national bank or a government office.

-	If you ever ask yourself, "Why are we being shown so little?" then you must request more data before and after the time period or current sequence shown. A typical example is stock-price data (see :ref:`example figure of Apple's stock <visualization-apple-stock>`). There are numerous graphical "lies" in magazines and reports where the plot shows a drastic change in trend, but in the context of prior data, that trend is a small aberration. Again, the brain discerns signal from noise only when it has context. Ask for the extra context, or look for it, if not provided.

	.. _visualization-apple-stock:

	.. image:: ../figures/visualization/AAPL-stock-prices.png
		:scale: 70%
		:width: 900px
		:align: center
		:alt: Four time-series plots of one stock price, in dollars, each with a title. Panel 1, Got to buy some of this stock!, shows a rise from 11 to 17 dollars between January and March. Panel 2, But, here is some more context, shows about two years: the rise is followed by a fall. Panel 3, And, even further context, shows 1989 to 1993, with the price between 6 and 18 dollars. Panel 4, To finish: all available data, shows about twenty years, at the end of which the price passes 200 dollars. Two vertical lines in panels 2, 3 and 4 mark the period of panel 1.

-	Give each tag its own panel, and show the batch against the other batches. This is one answer
	to the batch question at the :ref:`start of this chapter <visualization_usage_examples>`, drawn
	here in three steps for an industrial polymerization reactor: 55 batches, ten tags and 100
	samples per batch, with the values supplied scaled. The same data are analysed in a
	:ref:`batch case study <APPS_batch_case_dupont>`.

	.. code-block:: python

		# One row per sample: the batch number, the sample number, then the ten tags.
		polymer = pd.read_csv("https://openmv.net/file/polymerization.csv")
		tags = list(polymer.columns[2:])
		print(polymer["batch_id"].nunique(), "batches,", len(tags), "tags,",
		      polymer["time"].nunique(), "samples per batch:", polymer[tags].size, "values")
		# 55 batches, 10 tags, 100 samples per batch: 55000 values

		# What a first plot of one batch gives: every tag on one pair of axes.
		one = polymer[polymer["batch_id"] == 54]
		fig = go.Figure([go.Scatter(x=one["time"], y=one[tag], name=tag) for tag in tags])
		fig.update_layout(xaxis_title_text="Sample",
		                  yaxis_title_text="Scaled value")
		fig.show()

	.. _visualization-batch-one-axis:

	.. figure:: ../figures/visualization/batch-trajectories-one-axis.png
		:source: visualization/batch-trajectories.py
		:alt: Ten trajectories of batch 54 drawn as ten coloured lines on one pair of axes, with a legend of the ten tag names; the lines cross each other many times.
		:width: 700px
		:align: center

		The ten tags of batch 54 on one pair of axes. The lines cross, and each one needs the
		legend to identify it. The tags fit on one axis only because the values were supplied
		scaled: temperatures, pressures and flows in their own units would not.

	.. code-block:: python

		def panels(batches, highlight):
		    """One panel per tag on a shared time axis: batch `highlight` in colour,
		    drawn on top of the other batches in `batches`, which are grey."""
		    fig = make_subplots(rows=2, cols=5, subplot_titles=tags, shared_xaxes=True)
		    one = batches[batches["batch_id"] == highlight]
		    others = batches[batches["batch_id"] != highlight]
		    for number, tag in enumerate(tags):
		        place = dict(row=number // 5 + 1, col=number % 5 + 1)
		        for _, batch in others.groupby("batch_id"):
		            fig.add_scatter(x=batch["time"], y=batch[tag], mode="lines", opacity=0.2,
		                            line=dict(color="grey", width=1), **place)
		        fig.add_scatter(x=one["time"], y=one[tag], mode="lines",
		                        line=dict(color="#D55E00", width=3), **place)
		    return fig.update_layout(showlegend=False, height=500)

		panels(one, highlight=54).show()

	.. _visualization-batch-panels:

	.. figure:: ../figures/visualization/batch-trajectories-panels.png
		:source: visualization/batch-trajectories.py
		:alt: The ten trajectories of batch 54 in ten small panels, two rows of five, each panel with its own vertical scale and all on the same time axis.
		:width: 900px
		:align: center

		The same batch with one panel per tag. The panels share the time axis and each has its
		own vertical scale, so every trajectory can be read. Nothing here shows whether batch 54
		ran as the other batches did.

	.. code-block:: python

		panels(polymer, highlight=54).show()

		# The batches that are not yet at pressure in the first sample.
		at_pressure = polymer[polymer["Press-1"] > 0.5].groupby("batch_id")["time"].min()
		print("at pressure after sample 1:", at_pressure[at_pressure > 1].index.tolist())
		# at pressure after sample 1: [50, 51, 52, 53, 54, 55]

	.. _visualization-batch-panels-in-context:

	.. figure:: ../figures/visualization/batch-trajectories-panels-in-context.png
		:source: visualization/batch-trajectories.py
		:alt: The same ten panels with the other 54 batches as thin grey lines behind batch 54; in the Press-1 panel batch 54 steps up near sample 20 while most batches are high from the first sample, and in the TempC-1 panel batch 54 ends above most of the other batches.
		:width: 900px
		:align: center

		The same panels with the other 54 batches in grey behind batch 54. The grey lines are
		thin and transparent, so they darken where many batches run together. Batch 54 reaches
		pressure in ``Press-1`` about 20 samples after most batches, and its cooling-medium
		temperature ``TempC-1`` ends above theirs. The grey lines that follow it in both panels
		are five more batches. The laboratory found five of these six batches, 50 to 55, well
		outside the quality limit.
