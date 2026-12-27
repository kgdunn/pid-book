.. _visualization_time_series:

Time-series plots
=================

.. youtube:: https://www.youtube.com/watch?v=aU6eZuiG8ck&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=1

We start off by considering a plot most often seen in engineering applications: the :index:`time-series plot <pair: time-series plots; visualization>`. The time-series plot is a univariate plot: it shows only one variable. It is a 2-dimensional plot in which one axis, the time-axis, shows graduations at an appropriate scale (seconds, minutes, weeks, quarters, years), while the other axis shows the numeric values. Usually, the time-axis is displayed horizontally, but this is not a requirement: some interesting analysis can be done with time running vertically.

Many statistical packages call this a :index:`line plot <pair: line plot; visualization>`, as it can be used generally to display any sort of sequence, whether it is along time or some other ordering. The time-series plot is an excellent way to visualize long sequences of data. It tells a visual story along the sequence axis, and the human brain is remarkably good at absorbing this high density of data, locating patterns in the data such as sinusoids, spikes, and outliers, and separating any noise from signal.

Here are some tips for effective time-series plots:

-	The software should have horizontal and vertical zooming ability. Once zoomed in, there must be tools to scroll up, down, left and right.

-	Always label the *x*-axis appropriately with (time) units that make sense.

	.. _visualization-bad-labels:

	.. image:: ../figures/visualization/CPU-temperature_-_from_www_aw_org_on_26_Dec_2009.png
		:align: center
		:width: 750px
		:scale: 76 %

	This plot, found on the Internet, shows a computer's CPU temperature with time. There are several problems with the plot, but the key issue here is the *x*-axis. This plot is probably the result of poor default settings in the software, but as you will start to realize, bad defaults are very common in most software packages. They waste your time when you have to repeatedly modify the charts, especially if you are just starting out with exploring the data. Good software will sensibly label the time-based axis for you.

	The Python code below shows how to do this correctly: a real ``pd.DatetimeIndex``, a Plotly time axis formatted with month/year tick labels, and a rolling-mean overlay that helps separate signal from noise.

	.. literalinclude:: /data-visualization/gists/time-series-plot.py
		:language: python

-	When plotting more than one trajectory (a vector of values) against time, it is helpful if the
	lines do not cross or jumble too much. This allows you to clearly see the relationship with
	other variables. A second *y*-axis on the right-hand side is sometimes used when plotting two
	trajectories that have different units or ranges. Interpret such plots with care: the two
	vertical scales are chosen independently of each other, so the point where the lines cross, and
	how strongly the lines appear to move together, depends on the scaling and is not a property of
	the data. When plotting three or more trajectories that are in the same numeric range, it is
	better to use several :index:`parallel axes <pair: parallel axes; visualization>`: one panel for
	each trajectory, stacked on a shared time axis.

	.. _visualization-cluttered-trajectories:

	.. image:: ../figures/visualization/three_correlated_variables_-_badly_displayed_in_Numbers.png

	The previous figure shows this jumbled result, drawn with the default settings of a spreadsheet
	package (Apple iWork's *Numbers*, 2009). Differently coloured lines and/or markers may work in
	selected instances, but with three trajectories the lines already clutter each other.

	Using different markers, improving the axis labelling, tightening up the axis ranges, and
	thinning out the ink improves the chart slightly, as shown next. This took about 3 minutes extra
	in the software, because I had not used the software before and had to find the settings.

	.. figure:: ../figures/visualization/three_correlated_variables_-_slightly_better.png

	The version below, with parallel axes, is greatly improved. It took about 10 minutes to
	assemble, and would likely take a similar amount of time to format in MATLAB, Excel, Python or
	other packages. The results are clearer to interpret: variables "Type A" and "Type B" move up
	and down together, while variable "Type C" moves in the opposite direction. Note how the
	*y*-axis for "Type C" is rescaled to start from its minimum value, rather than a value of zero.
	Use tight limits on the *y*-axis, so that the vertical space is used to show the data. Each
	trajectory has its own axis here because the reader compares the shape and timing of the
	trajectories; when the reader must compare magnitudes between panels, give the panels the same
	limits.

	.. image:: ../figures/visualization/three_correlated_variables_-_better.png

-	Using the same data as in the previous tip, a much improved visualization technique is to use sparklines to represent the sequence of data.

		.. _visualization-sparkline-trajectories:

	  .. image:: ../figures/visualization/three_correlated_variables_as_sparklines.png
			:width: 400px
			:scale: 50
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

-	If you ever ask yourself, "Why are we being shown so little?" then you must request more data before and after the time period or current sequence shown. A typical example is stock-price data (see :ref:`example figure of Apple's stock <visualization-apple-stock>`). There are numerous graphical "lies" in magazines and reports where the plot shows a drastic change in trend, but in the context of prior data, that trend is a small aberration. Again, this brings into play the brain's remarkable power to discern signal from noise, but to do this, our brains require context. Ask for the extra context, or look for it, if not provided.

	.. _visualization-apple-stock:

	.. image:: ../figures/visualization/AAPL-stock-prices.png
		:scale: 70%
		:width: 900px
		:align: center
		:alt: fake width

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
		fig.update_layout(xaxis_title_text="Sample [aligned time]",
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

		from plotly.subplots import make_subplots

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
