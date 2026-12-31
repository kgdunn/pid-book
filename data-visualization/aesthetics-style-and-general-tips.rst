Topics of aesthetics and style
==============================

We cover these topics only briefly; :ref:`Tufte's books <visualization_references>` (see :index:`Tufte <single: Tufte, Edward>`) contain remarkable examples that discuss effective use of colour for good contrast, varying line widths, and graph layout (e.g. let the data suggest the shape of the graphic, and otherwise make it wider than tall - an :index:`aspect ratio <pair: aspect ratio; visualization>` of about 1.5; and flow the graphics into the location in the text where discussed).

.. _visualization_axes_and_frames:

Axes and frames
---------------------

.. index::
	pair: axes; visualization
	single: frame, of a plot

Frames are the basic containers that surround the data and give context to our numbers. Here are some tips:

#.	Use round numbers for the axis limits and tick marks.
#.	Generally, tighten the axes as much as possible, so that the space of the plot is used to show
	the data. A tight axis fills that space with whatever variation the data have, small or large,
	so the tick labels are what show the size of the variation. Two exceptions: bar plots, where
	the value axis must include zero, and comparison plots, described next.
#.	When showing comparison plots in which the reader compares magnitudes between panels, all axes
	must have the same minima and maxima: the reader then :ref:`compares positions on identical
	scales <visualization_ranking_of_judgements>`. The :ref:`figure below
	<visualization-axis-limits-own-and-shared>` shows two panels with their own limits and with the
	same limits.
#.	Label every axis with its quantity and its unit, for example "Room temperature [K]".

The code below draws two pressures of batch 54 of the :ref:`polymerization reactor
<visualization-batch-panels>` twice: first each panel has its own limits, then both panels have
the same limits.

.. code-block:: python

	# Two pressures of batch 54, drawn twice: each panel with its own limits, then both
	# panels with the same limits.
	pressures = ["Press-1", "Press-2"]
	batch_54 = polymer[polymer["batch_id"] == 54]
	for same_limits in (False, True):
	    fig = make_subplots(rows=1, cols=2, shared_yaxes=same_limits)
	    for col, tag in enumerate(pressures, start=1):
	        fig.add_scatter(x=batch_54["time"], y=batch_54[tag], mode="lines",
	                        line_color="#D55E00", row=1, col=col)
	        fig.update_xaxes(title_text="Sample", row=1, col=col)
	        fig.update_yaxes(title_text=f"{tag} [scaled]", row=1, col=col)
	    fig.update_layout(showlegend=False, height=350)
	    fig.show()

	# How far each pressure moves during the batch.
	for tag in pressures:
	    print(f"{tag}: from {batch_54[tag].min():.2f} to {batch_54[tag].max():.2f}")
	# Press-1: from 0.05 to 0.98
	# Press-2: from 0.83 to 1.00

.. _visualization-axis-limits-own-and-shared:

.. figure:: ../figures/visualization/axis-limits-own-and-shared.png
	:source: visualization/axis-limits-own-and-shared.py
	:alt: Four panels in two rows, each a line against the sample number, from 1 to 100, for batch 54. In the top row the panel of Press-1 has an axis from about 0 to 1 and the panel of Press-2 an axis from about 0.83 to 1.00: both lines fill the height of their panels. In the bottom row both panels have an axis from about 0 to 1: the line of Press-1 is unchanged, and the line of Press-2 is nearly flat near the top of its panel.
	:width: 900px
	:align: center

	Two pressures of batch 54. In the top row each panel has its own limits: both trajectories
	fill the height of their panels, and only the tick labels show that ``Press-2`` moves over
	a much smaller range than ``Press-1``. In the bottom row both panels have the same limits,
	so the heights of the two trajectories can be compared. The top row shows the shape and the
	timing of each trajectory; the bottom row shows how far each one moves.

.. _visualization_colour:

Colour
---------------------

:index:`Colour <pair: colour; visualization>` is very effective in all graphical charts. However, you must bear in mind that your readers might be :index:`colour-blind <single: colour-blindness>`, or the document might be read from a :index:`grayscale <single: grayscale>` printout, or viewed on an electronic device where colours are shown differently than you might intend.

Note also that a single standard colour progression does *not* exist. We often see dark blues and
purples representing low numbers and reds the higher numbers, with greens, yellows and orange
in-between. There are several such `colour schemes
<https://matplotlib.org/stable/users/explain/colors/colormaps.html>`_ - there isn't a universal
standard. Widely used plotting packages, matplotlib and Plotly among them, now default to a colour
scale designed to be *perceptually uniform*: equal steps in the
data appear as equal steps in colour, the scale converts sensibly to grayscale, and it remains
readable for colour-blind readers. Examples are the viridis and cividis colour maps that ship with
matplotlib and Plotly, and the sequential ColorBrewer schemes of Harrower and Brewer (2003), listed
in the :ref:`references <visualization_references>`; the ColorBrewer website marks which of its
schemes are safe for colour-blind readers and for photocopying. Avoid the older rainbow (or "jet") colour
scale: its perceived brightness rises and falls along the scale, which creates bands and false
boundaries that are not in the data. A grayscale axis, ranging from black to white, remains a safe
progression for printed output.

Three rules cover most process plots:

#.	Match the colour scale to the data. An ordered quantity, such as a temperature, takes a
	:index:`sequential scale <pair: sequential colour scale; visualization>`: one that runs from
	dark to light. A quantity with a meaningful reference, such as the deviation from a target,
	takes a :index:`diverging scale <pair: diverging colour scale; visualization>`: two hues that
	leave a neutral middle, which is placed at the reference. Categories that have no order take
	distinct hues.
#.	Draw the context in grey and the item under discussion in one colour.
#.	Look at the plot as a reader with a :index:`colour-vision deficiency
	<single: colour-vision deficiency>` sees it, and in grayscale.

The code draws one tag of the :ref:`polymerization batches <visualization-batch-panels-in-context>`,
the cooling-medium temperature, with a sequential scale and then with a diverging scale. Both scales
are among the scientific colour maps described by Crameri, Shephard and Heron (2020), listed in the
:ref:`references <visualization_references>`. Neither ships with Plotly, so each is given as 11 of
its colours.

.. code-block:: python

	# Two colour scales, each as 11 colours from its low end to its high end.
	batlow = ["#011959", "#0f3c5f", "#185562", "#30685c", "#577647", "#828231",
	          "#b38e2f", "#e19752", "#fba689", "#fdb9c2", "#faccfa"]
	vik = ["#020a27", "#243c5b", "#426b8a", "#6996b1", "#b0c8d6", "#f7f5f4",
	       "#dabfb1", "#bb876d", "#925d48", "#5d3028", "#270408"]

	# One row per batch and one column per sample.
	cooling = polymer.pivot(index="batch_id", columns="time", values="TempC-1")

	# A measured value: a sequential scale. Replace `batlow` with "Jet" to see a rainbow scale.
	fig = px.imshow(cooling, color_continuous_scale=batlow, aspect="auto",
	                labels=dict(x="Sample", y="Batch", color="TempC-1"))
	fig.show()

	# A deviation from a reference, here the average batch: a diverging scale,
	# with its neutral middle at a deviation of zero.
	deviation = cooling - cooling.mean()
	fig = px.imshow(deviation, color_continuous_scale=vik, color_continuous_midpoint=0,
	                aspect="auto", labels=dict(x="Sample", y="Batch", color="Deviation"))
	fig.show()

.. _visualization-colour-scales:

.. figure:: ../figures/visualization/colour-scales.png
	:source: visualization/colour-scales.py
	:alt: Twelve panels in three rows and four columns. The columns show the cooling-medium temperature of 55 batches as a heat map on a rainbow scale, as a heat map on a scale from dark blue to pale pink, its deviation from the average batch on a scale from blue through white to brown, and as lines with batch 54 in orange over grey. The rows show the panels in full colour, as simulated for a red-green colour-vision deficiency, and in grayscale. In grayscale the rainbow panel is dark at both ends of its scale and light in the middle.
	:width: 900px
	:align: center

	The cooling-medium temperature of the 55 batches, drawn four ways (the columns) and seen by
	three readers (the rows). In grayscale the rainbow scale is dark at both of its ends, so the
	highest and the lowest temperatures look alike; the sequential scale stays in order from dark
	to light in every row. The diverging scale shows the batches that end above the average, 50
	to 55, in one hue and the batches below it in the other; in grayscale it shows the size of a
	deviation and not its sign. The last column is the :ref:`batch figure
	<visualization-batch-panels-in-context>` for this tag: batch 54 is darker than the grey, so
	it stays visible in grayscale. The middle row is simulated with the model of Machado,
	Oliveira and Fernandes (2009).

See the :ref:`section on scatter plots <reference_to_use_of_colour>` for an example in which colour
shows a fourth variable. That figure is a screenshot from the GapMinder website, kept as it was, and
its colour scale is a rainbow scale; by the first rule, a sequential scale suits its variable, life
expectancy.

General summary: revealing complex data graphically
======================================================

There is no generic advice that applies in every instance. These tips are useful, though, in most cases:

-	If the question you want answered is about the relationship between two variables, show that
	relationship (the most effective way is with bivariate scatter plots), keeping in mind that a
	scatter plot shows association: the most reliable way to establish causality is a
	:ref:`designed experiment <SECTION-design-analysis-experiments>`. If trying to answer a
	question with alternatives, show comparisons (with :index:`tiles of plots
	<pair: small multiples; visualization>` or a simple table).

-	Words and graphics belong together. Add labels to plots for outliers, and explain interesting points. Add equations and even small summary tables on top of your plots. Remember that a graph should be like a paragraph of text, not necessarily just a graphical display of numbers that you discuss later on.

-	A title or a caption tells the reader what to see in the plot, so the plot must show what the
	title or the caption claims. A reader often takes the message of a plot from its title. In a
	study of two charts, each shown under one of two titles that emphasized different variables of
	the same chart, the readers wrote down the main message afterwards. Of the 101 messages that
	took a side, 77 took the side of the title that the reader had seen, and at least 80% of the
	readers rated the information as neutral (Kong, Liu and Karahalios, 2018, in the
	:ref:`references <visualization_references>`). Both charts were on political topics, and the
	authors of the study do not extend its result to other topics or to other types of plot. In the
	:ref:`stock-price figure <visualization-apple-stock>`, the title of the first panel states a
	conclusion from two months of data, and the later panels show the longer record against which
	the reader can check it. An :ref:`exercise <visualization_one_plot_two_titles>` shows one plot
	under two titles.

-	Avoid obscure coding on the graph. Don't label points as "A", "B", "C", .... and then put a legend: "A: grade TK133", "B: grade RT231", "C: grade TK134". Just put the labels directly on the plot.

-	A variable that is shown by colour, by the size of a marker or by the style of a line needs a
	legend, which gives the unit when the variable is a quantity. For a few lines or groups, a
	name next to each one replaces the legend, as in the :ref:`plot of three trajectories
	<visualization-three-trajectories-one-axis>`.

-	Do not assume your audience is ignorant and won't understand a complex plot. Conversely, don't try to enliven a plot with decorations and unnecessary graphics (flip through a copy of almost any weekly news magazine for examples of this sort of embellishment). As Tufte mentions more than once in his books, "*If the statistics are boring, then you've got the wrong numbers.*". The graph should stand on its own.

-	When the graphics involve money and time, make sure you adjust the money for inflation.

-	Maximize the :index:`data-ink ratio <pair: data-ink ratio; visualization>` = (ink for data) / (total ink for graphics). Maximizing this ratio, within reason, means you should (a) eliminate nondata ink and (b) erase redundant data-ink.

-	Maximize :index:`data density <pair: data density; visualization>`. Tufte `quotes a cartographer's figure
	<https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/>`_ that
	the eye can resolve marks 0.1 mm apart: around 100 per linear centimeter (250 per linear inch)
	and around 10000 per square centimeter (60000 per square inch).

Most of the plots in the later chapters of this book are one of this chapter's plots with one
addition.

.. _visualization_plots_of_later_chapters:

.. list-table:: The plots of the later chapters: what each one is and the question it answers. The
	name of a plot is a link to where the book teaches it.
	:header-rows: 1
	:widths: 24 42 34

	*	- Plot
		- What it is
		- The question it answers
	*	- :ref:`Histogram <univariate_histograms>`
		- Bars over the intervals of a numeric axis: the height of a bar is the number of values in
		  its interval
		- How are the values of one variable distributed?
	*	- :ref:`Normal probability (q-q) plot <univariate_check_for_normality_qqplot>`
		- A scatter plot of the sorted values against the quantiles of the normal distribution
		- Can the values be taken as normally distributed?
	*	- :ref:`Shewhart chart <monitoring_shewhart_chart>`
		- A time-series plot with a line at the target, an upper limit and a lower limit
		- Does the variable remain on target and within its limits?
	*	- :ref:`CUSUM chart <monitoring_CUSUM_charts>` and :ref:`EWMA chart <monitoring_EWMA>`
		- A time-series plot of a running summary of the samples: a cumulative sum of the deviations
		  from the target, or a weighted moving average
		- Has the average moved away from the target by a small amount?
	*	- :ref:`Residual plots <LS-investigating-an-existing-linear-model>`
		- A scatter plot, a time-series plot or a q-q plot of the residuals: the part of each
		  observation that the model does not predict
		- Is a pattern left in the residuals, so that an assumption of the least squares model does
		  not hold?
	*	- :ref:`Interaction plot <DOE-fig-interaction-plot-with-interaction>`
		- A line plot of the response against one factor, with one line for each level of a second
		  factor
		- Does the effect of one factor depend on the level of the other factor?
	*	- :ref:`Pareto plot <DOE-Pareto-plot>`
		- A bar plot of the absolute values of the model's coefficients, sorted from the largest to
		  the smallest
		- Which factors and interactions have the largest effects?
	*	- :ref:`Contour plot <DOE-RSM-contour-plot>`
		- Two factors on the axes, with lines that join the settings of equal predicted response
		- In which direction does the response improve, and where is its optimum?
	*	- :ref:`Score plot <LVM_interpreting_scores>`
		- A scatter plot of two scores; a score is one number that summarizes all the variables of
		  an observation
		- Which observations are similar, which form clusters and which are unusual?
	*	- :ref:`Loading plot <LVM_interpreting_loadings>`
		- A scatter plot or a bar plot of the loadings; a loading is the weight of one variable in a
		  score
		- Which variables are correlated, and which have the largest weights in a score?
	*	- :ref:`SPE plot <LVM-interpreting-SPE-residuals>`
		- A time-series plot, with a limit, of the squared prediction error (SPE): a measure of how
		  far each observation is from the model
		- Which observations does the model not describe?
	*	- :ref:`Contribution plot <LVM_contribution_plots>`
		- A bar plot with one bar for each variable
		- Which variables make this observation unusual?
	*	- :ref:`Batch trajectories <APPS_batch_case_dupont>`
		- A time-series plot of one tag with one line for each batch, as in the
		  :ref:`batch figure of this chapter <visualization-batch-panels-in-context>`
		- In which tag, and at what time, does a batch differ from the other batches?
