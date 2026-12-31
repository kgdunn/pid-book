Bar plots
=========

.. youtube:: https://www.youtube.com/watch?v=tb20hIQlEBU&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=2

The :index:`bar plot <pair: bar plot; visualization>` is another univariate plot on a two-dimensional axis. The two axes are not called *x*- or *y*-axes. Instead, one axis is called the :index:`category axis <pair: category axis; bar plot>` showing the category name, while the other, the :index:`value axis <pair: value axis; bar plot>`, shows the numeric value of that category, given by the length of the bar.

.. image:: ../figures/visualization/barplot-example-expenses.png
   :alt: A horizontal bar plot of eleven categories of expenses in 2009, in dollars, sorted from the largest, house expenses at more than 10000 dollars, to the smallest, insurance. One arrow marks the axis that names the categories as the category axis, and another marks the axis of amounts as the value axis.
   :scale: 27

Here is some advice for bar plots:

-	Use a bar plot when there are many categories and interpretation of the plot does not differ if the category axis is reshuffled. (It might be easier to interpret the plot with a particular ordering; however, the interpretation won't be different with a different ordering of the categories.)

-	Order the bars by their values, unless the categories have an order of their own, such as age
	groups: the reader then also sees how the categories rank. The same advice holds for the
	:ref:`rows of a table <visualization_table_row_order>`.

-	A time-series plot is more appropriate than a bar plot when there is a time-based ordering to the categories, because usually you want to imply some sort of trend with time-ordered data. Therefore do not use a bar plot for time trends, rather use a time-series plot.

	.. figure:: ../figures/visualization/quarterly-profit-barplot-vs-lineplot.png
		:alt: Two panels of the same eight quarterly profits, in thousands of dollars: 85, 72, 107, 63, 82, 96, 104 and 132 from the first quarter of 2008 to the last quarter of 2009. The left panel shows them as bars that start at zero. The right panel joins them with a line on an axis from 60 to 130, which shows the change from each quarter to the next.
		:align: center

		The same eight quarterly profits as bars and as a line. The bars start at zero, so their
		heights are in proportion to the profits: the bar of the lowest profit, 63, is about half
		as tall as the bar of the highest, 132. The axis of the line starts at 60, so the changes
		from quarter to quarter fill the panel, and the lowest profit lies near the bottom of it.

	Use this Python code to draw the figures. Plotly starts the axis of the bars at zero and fits
	the axis of the line to the values, as in the figure:

	.. literalinclude:: /data-visualization/gists/quarterly-profit-barplots.py
		:language: python

-	Bar plots can be wasteful as each data point is repeated several times. For a vertical bar with its number printed above it:

	#. Left edge (line) of each bar
	#. Right edge (line) of each bar
	#. The height of the colour in the bar
	#. The number's position along the value axis
	#. The top edge of each bar, just below the number
	#. The number itself

	To this end, :index:`Tufte <single: Tufte, Edward>` `(2001) <https://literature.learnche.org/item/53/the-visual-display-of-quantitative-information>`_ defines the :index:`data-ink ratio <pair: data-ink ratio; visualization>` as:

	.. math::

		\text{Data-ink ratio} &= \frac{\text{total ink for data}}{\text{total ink for graphics}}     \\
		&= 1 - \text{proportion of ink that can be erased without loss of data information}

	The heuristic is to maximize this ratio as far as possible by using the ink (pixels) for only the data.

-	Rather use a table than a bar plot for a handful of data points.

    .. image:: ../figures/visualization/profit-by-region.png
		:alt: A table beside a bar plot of the same six values, the profit of six regions in thousands of dollars: Ontario 562, Manitoba 423, Quebec 231, Nova Scotia 181, Alberta 90 and British Columbia 82. The table takes less space than the bar plot and gives each value exactly.
		:align: center
		:scale: 23

-	For more values than a table shows well, a :index:`dot plot <pair: dot plot; visualization>`
	uses less ink than a bar plot: one mark for each value, placed by its position on the value
	axis. The reader judges position and not length, so the value axis of a dot plot does not have
	to start at zero.

	.. code-block:: python

		import plotly.express as px

		# One measurement, from a DSC device, on each of 24 lots of plastic pellets.
		lots = pd.read_csv("https://openmv.net/file/raw-material-characterization.csv")
		lots = lots.sort_values("DSC")
		print(lots["DSC"].min(), "to", lots["DSC"].max())
		# 17.5 to 19.6

		# Bars: the reader judges length, so the value axis starts at zero.
		fig = px.bar(lots, x="DSC", y="Lot number", orientation="h", height=600)
		fig.show()

		# Dots: the reader judges position, so the value axis can cover only the data.
		fig = px.scatter(lots, x="DSC", y="Lot number", height=600)
		fig.update_traces(marker_size=10)
		fig.update_yaxes(dtick=1)  # a label for every lot
		fig.show()

	.. _visualization_dot_plot:

	.. figure:: ../figures/visualization/dot-plot-vs-bar-plot.png
		:source: visualization/dot-plot.py
		:alt: Two panels that show the same measurement for 24 lots of plastic pellets, sorted from the largest value at the top to the smallest at the bottom. On the left, 24 horizontal bars start at zero and end between 17.5 and 19.6, so they differ little in length. On the right, 24 dots lie on an axis from 17.4 to 19.8 and spread across the whole panel, each joined to its lot name by a light line.
		:width: 900px
		:scale: 80
		:align: center

		The same 24 values as bars and as dots. The values lie between 17.5 and 19.6, so bars
		that start at zero differ little in length. The dots use the whole width of the panel
		for that range and show which lots share a value. The axis of the dot plot starts at
		17.4, so the reader compares the positions of the dots and not their distances from the
		left edge.

-	Don't use cross-hatching, textures or unusual shading in the plots. This creates distracting visual vibrations. Tufte (2001) calls ink of this kind, which decorates the plot and tells the viewer nothing new about the data, :index:`chartjunk`.

	.. image:: ../figures/visualization/hatched-barplot.png
		:source: visualization/barplot_chapter_figures.py
		:alt: A bar plot of death rates in Virginia in 1940, per 1000 population per year. Four groups of five bars stand side by side: rural males, rural females, urban males and urban females, with one bar per age group from 50-54 to 70-74. Each age group has its own black-and-white hatch pattern: diagonal lines in two directions, a diagonal grid, horizontal lines and a square grid. It is the chapter's example of hatching that distracts from the data.
		:align: center
		:width: 495px

-	A :index:`stacked bar plot <pair: stacked bar plot; visualization>` shows how each total divides
	into parts. Only the lowest segment starts at the axis, so the reader judges every other segment
	by its length, which is :ref:`less accurate than a position on a common scale
	<visualization_ranking_of_judgements>`. Say on the plot, or in its caption, whether a segment
	shows its own amount or the running total.

-	When each category has two values, such as before and after a change, the bars can be drawn
	side by side, as a :index:`grouped bar plot <pair: grouped bar plot; visualization>`. A
	:ref:`slopegraph <visualization_slopegraph>` is an alternative: it joins the two values of each
	category with a line, and the slope of the line shows the change.

-	Use :index:`horizontal bars <pair: horizontal bar chart; visualization>` if

	- there is some ordering to the categories (it is often easier to read the category labels from top-to-bottom), or
	- if the labels do not fit side-by-side: don't make the reader have to rotate the page to interpret the plot; rotate the plot for the reader.

-	You can place the labels inside the bars.

-	Start the value axis at zero: the reader judges each category by the length of its bar, so bars
	that start at a nonzero value distort the comparison. For values that lie far from zero, a
	:ref:`dot plot <visualization_dot_plot>` shows the differences on an axis that does not start at
	zero: the reader of a dot plot judges positions on a common scale, the
	:ref:`most accurate of the judgements <visualization_ranking_of_judgements>`.

..
  Exception to starting at zero: todo Few, p 189 (ranges)
