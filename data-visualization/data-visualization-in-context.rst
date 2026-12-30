.. todo:: another scatter plot question
.. todo:: spectral data question
.. todo:: batch data question

.. index:: data visualization, quantitative plots

Data visualization in context
=============================

This is the first chapter in the book. Why? Many of you have heard the phrase "plot your data," but seldom are we shown what appropriate plots look like.

In this chapter we consider quantitative plots -- plots that show numbers. We cover various plots that will help you gain more insight from your data. We end with a list of tips for effective data visualization.

.. _visualization_usage_examples:

.. rubric:: Usage examples

You can use the material in this chapter when you must learn more about your system from the data. For example, you may get these questions:

	* *Co-worker*: Here are the yields (final output value) from a given system for the last 3 years (1256 data points). Can you help me:

		* effectively communicate what the time trends are in the data?
		* summarize the yield values?

	* *Manager*:  How can we effectively summarize the (a) number and (b) types of defects on our 17 products for the last 12 months?

	* *Yourself*: We produce products in a batchwise manner. For each batch we have 25 different sensors that we record a value for at a rate of 5 readings per minute, over a total interval of 300 minutes. How can we visualize these :math:`25 \times 5 \times 300 = 37500` data points?

.. rubric:: What we will cover

We start with plots that show a single variable: time-series plots, bar plots and box plots. We
then move to the scatter plot, which relates two (or more) variables, and to tables, which remain
an effective display for small amounts of comparative data. The chapter ends with general advice
on style, colour, and revealing complex data graphically.

.. figure:: /figures/visualization/visualization-subject-mapping.png
	:alt:	Mind map of the chapter's topics; time-series plots, bar plots, box plots, scatter plots, tables, and the use of colour.
	:align: center
	:scale: 60

.. _visualization_ranking_of_judgements:

Which judgements a reader makes accurately
===========================================

.. index::
	single: Cleveland, William
	pair: graphical perception; visualization

A reader judges a value more accurately from its position on a scale than from a length, an angle
or an area. A plot that puts the values to compare on one scale is therefore read with smaller
errors than a plot that shows them as lengths, angles or areas. Several tips in this chapter are
cases of this one result.

Cleveland and McGill (1984), listed in the :ref:`references <visualization_references>`, ordered
the judgements that a reader makes, from the most accurate to the least accurate:

#.	Position along a common scale: the points of a time-series plot or a scatter plot, and the ends
	of bars that start from the same line.
#.	Position along identical scales that are not aligned: the same variable drawn in separate panels.
#.	Length, direction and angle: a segment of a stacked bar that does not start at the axis, and a
	slice of a pie chart.
#.	Area: a marker whose size shows a value.
#.	Volume and curvature.
#.	Shading and colour saturation.

Their experiments compared the first rank with the third. The errors were between 1.4 and 2.5
times as large when readers judged a length, and 1.96 times as large when they judged an angle, as
when they judged a position on a common scale. Heer and Bostock (2010), also in the references,
repeated the first experiment and added the slices of a pie chart and circles: readers judged the
area of a circle less accurately than an angle, and both less accurately than a position. The
:ref:`self-test in the exercises <visualization_perception_self_test>` lets you make four of these
judgements yourself.

.. _visualization_reading_a_plot:

Reading a plot that someone else drew
======================================

.. index::
	pair: reading a plot; visualization

Read the words of a plot before its pattern. The person who drew the plot knew the data, the units
and the meaning of each marker before looking at it, and the reader does not. These steps take a
plot in that order:

#.	Read the title and the caption: what was measured, where and when.
#.	Read each axis: its quantity, its unit, its range and the direction in which it increases. Check
	whether the axis starts at zero, whether it is logarithmic, and whether the plot has a
	:ref:`second vertical axis <visualization-second-axis>`.
#.	Read the legend and the notes: what a marker, a line, a colour and a marker size each stand for.
#.	Look at the pattern as a whole: its direction, its shape, and how far the points lie from it.
#.	Look again for what a first look can miss: a group, a gap, a point that lies far from the others.
#.	Ask whether the pattern comes from the data or from how the plot was drawn. A :ref:`tight axis
	<visualization_axes_and_frames>` makes a small variation fill the plot, and a :ref:`short time
	window <visualization-apple-stock>` can show a trend that the longer record does not have.

.. _visualization_references:

References and readings
========================

.. index::
	pair: references and readings; visualization
	single: Tufte, Edward
	single: Few, Stephen

#. Edward Tufte, *Envisioning Information*, Graphics Press, 1990. (10th printing in 2005)
#. Edward Tufte, `The Visual Display of Quantitative Information <https://literature.learnche.org/item/53/the-visual-display-of-quantitative-information>`_, 2nd edition, Graphics Press, 2001.
#. Edward Tufte, *Visual Explanations: Images and Quantities, Evidence and Narrative*, Graphics Press, 1997.
#. Edward Tufte, *Beautiful Evidence*, Graphics Press, 2006.
#. Stephen Few, *Show Me the Numbers: Designing Tables and Graphs to Enlighten*, 2nd edition, Analytics Press, 2012.
#. Stephen Few, *Now You See It: Simple Visualization Techniques for Quantitative Analysis*, Analytics Press, 2009.
#. William Cleveland, *Visualizing Data*, 1st edition, Hobart Press, 1993.
#. William Cleveland, *The Elements of Graphing Data*, 2nd edition, Hobart Press, 1994.
#. William Cleveland and Robert McGill, `Graphical Perception: Theory, Experimentation, and Application to the Development of Graphical Methods <https://doi.org/10.1080/01621459.1984.10478080>`_, *Journal of the American Statistical Association*, **79** (387), 531-554, 1984.
#. Jeffrey Heer and Michael Bostock, `Crowdsourcing Graphical Perception: Using Mechanical Turk to Assess Visualization Design <https://doi.org/10.1145/1753326.1753357>`_, *Proceedings of the SIGCHI Conference on Human Factors in Computing Systems*, 203-212, 2010.
#. Mark Harrower and Cynthia Brewer, `ColorBrewer.org: An Online Tool for Selecting Colour Schemes for Maps <https://doi.org/10.1179/000870403235002042>`_, *The Cartographic Journal*, **40** (1), 27-37, 2003.
#. Fabio Crameri, Grace Shephard and Philip Heron, `The misuse of colour in science communication <https://doi.org/10.1038/s41467-020-19160-7>`_, *Nature Communications*, **11**, 5444, 2020.
#. G. M. Machado, M. M. Oliveira and L. Fernandes, `A Physiologically-based Model for Simulation of Color Vision Deficiency <https://doi.org/10.1109/TVCG.2009.113>`_, *IEEE Transactions on Visualization and Computer Graphics*, **15** (6), 1291-1298, 2009.
#. Ha-Kyung Kong, Zhicheng Liu and Karrie Karahalios, `Frames and Slants in Titles of Visualizations on Controversial Topics <https://doi.org/10.1145/3173574.3174012>`_, *Proceedings of the 2018 CHI Conference on Human Factors in Computing Systems*, paper 438, 2018.
#. Yu-Sung Su, `It's Easy to Produce Chartjunk Using Microsoft Excel 2007 but Hard to Make Good Graphs <https://dx.doi.org/10.1016/j.csda.2008.03.007>`_, *Computational Statistics and Data Analysis*, **52** (10), 4594-4601, 2008.
#. Paul Geladi, Marena Manley and Torbjörn Lestander, `Scatter plotting in multivariate data analysis <https://literature.learnche.org/item/86/scatter-plotting-in-multivariate-data-analysis>`_, *Journal of Chemometrics*, **17**, 503-511, 2003.
#. Micah Allen, Davide Poggiali, Kirstie Whitaker, Tom Rhys Marshall and Rogier Kievit, `Raincloud plots: a multi-platform tool for robust data visualization <https://doi.org/10.12688/wellcomeopenres.15191.1>`_, *Wellcome Open Research*, **4**, 63, 2019.
