
.. _visualization_scatter_plots:

Relational graphs: scatter plots
================================

.. youtube:: https://www.youtube.com/watch?v=JB8UP1JWNXQ&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=4

This is a plot many people are comfortable using. It helps you understand the relationship between two variables - a :index:`bivariate plot <pair: bivariate plot; visualization>` - as opposed to the previous charts that are univariate. A :index:`scatter plot <pair: scatter plot; visualization>` is a collection of points shown inside a box formed by two axes at 90 degrees to each other. The marker's position is located at the intersection of the values shown on the horizontal (*x*) axis and vertical (*y*) axis.

The unspoken intention of a scatter plot is usually to ask the reader to draw a causal relationship
between the two variables. However, not all scatter plots actually show causal phenomena, as the
figure below tries to convince you:

.. image:: ../figures/visualization/scatterplot-figures.png
	:alt: Two scatter plots side by side. The left plot shows the vapour pressure, in kPa, against a temperature, in degrees Fahrenheit: about 250 points lie in a narrow band that falls from about 50 kPa at 425 degrees to 25 kPa at 497 degrees, and four points lie above 60 kPa between 400 and 413 degrees. The right plot shows the bone mineral density, in grams per square centimetre, against the number of white hairs per square inch of scalp: 50 points fall from about 1.05 near 250 hairs to about 0.75 near 800 hairs, with more scatter than in the left plot.

The left-hand plot shows measurements from a distillation column: the vapour pressure of the product
falls as a temperature in the column rises, because of a real physical mechanism. (The data set does
not state the unit of the vapour pressure; we take it to be kPa.) The right-hand
plot shows (simulated) data of the number of white hairs on a person's scalp against their bone
mineral density. The negative correlation is just as clear, yet neither variable causes the other:
both change with a third variable that is not on the plot, the person's age. Such a hidden third
variable is called a :index:`lurking variable <pair: lurking variable; scatter plot>`. A scatter
plot shows the association between two variables; it cannot, on its own, tell you whether that
association is causal. The most reliable way to establish causality is to deliberately change one
variable, in randomized order, and observe the response, which is the subject of the chapter on
:ref:`designed experiments <SECTION-design-analysis-experiments>`.

This source code generates similar, but not identical, figures to those shown here in the text.

.. literalinclude:: /data-visualization/gists/scatter-plot-example.py
	:language: python

When you read a scatter plot, look for:

-	the direction of the association: whether the points rise or fall together;
-	its shape and strength: a line or a curve, and how closely the points follow it;
-	the spread of the points: whether it stays the same along the horizontal axis;
-	groups: clusters of points with space between them;
-	points that lie far from a group or from the trend;
-	a third variable, when the colour or the size of a marker shows one: whether it changes along
	the trend or from one group to the next.

Later chapters rely on these. A :ref:`score plot <LVM_interpreting_scores>` is read for groups and
for points far from them, and a :ref:`residual plot <LS-investigating-an-existing-linear-model>`
for a curve and for a spread that changes.

Strive for graphical excellence by doing the following:

- Make each axis as tight as possible. A tight axis fills the plot with whatever variation the data
  have, small or large, so the tick labels are what show the size of the variation (see the
  :ref:`tips on axes and frames <visualization_axes_and_frames>`).
- Avoid heavy grid lines.
- Use the least amount of ink.
- Do not distort the axes.

There is an unfounded fear that others won't understand your 2D scatter plot. :index:`Tufte <single: Tufte, Edward>` `(2001) <https://literature.learnche.org/item/53/the-visual-display-of-quantitative-information>`_ (*Visual Display of Quantitative Information*, p 83) shows that relational graphics such as scatter plots made up 0.5% or less of the statistical graphics in a sample (1974 to 1980) of U.S., German and British daily newspapers, and none in four of the five, despite evidence that 12-year-olds understand the design: in the three Japanese dailies sampled the share was 1.7% to 9.3%.

You will see this in industrial settings as well. The next time you go into an industrial control room (or look carefully at some screens in online videos), try finding any scatter plots. The audience is not to blame: it is the producers of these charts who assume the audience is incapable of interpreting them.

.. note::

	Assume that if you can understand the plot, so will your audience, provided the plot tells them
	what you already know: the quantity and the unit on each axis, and what each marker stands for
	(see the :ref:`steps for reading a plot <visualization_reading_a_plot>`).


Further improvements can be made to your scatter plots. For example, extend the frames only as far as your data, and add a :index:`regression line <pair: regression line; scatter plot>` where appropriate:

	.. image:: ../figures/visualization/scatterplot-figures-with-regression-lines.png
		:alt: The same two scatter plots, of vapour pressure against temperature and of bone mineral density against the number of white hairs, each with three additions: a straight regression line through the points, axis lines that extend only over the range of the data, and a box plot of each variable in the margin, above the plot for the horizontal variable and to the right of the plot for the vertical variable. The box plots of the left plot mark the points at the lowest temperatures and at the highest pressures as outliers.
		:scale: 30

You can add box plots and histograms to the side of the axes to aid interpretation:

	.. image:: ../figures/visualization/scatterplot-with-histograms-updated.png
		:scale: 80
		:align: center
		:width: 900px
		:alt: A scatter plot of the thickness at position 2 against the thickness at position 1, both in mils on axes from 1450 to 1850, with one point for each board. The points form a dense cloud near 1680 mils on both axes, and the cloud slopes upwards. A histogram and a box plot of each variable are drawn along the top and along the right side of the scatter plot.

Add a third variable to the plot by adjusting the :index:`marker size <single: marker size; scatter plot>`, and add a fourth variable with the use of colour.
A reader judges the area of a marker :ref:`less accurately than its position
<visualization_ranking_of_judgements>`, so the two axes carry the variables that are read most
accurately:

    .. _reference_to_use_of_colour:

	.. image:: ../figures/visualization/scatterplot-with-2-extra-dimensions.png
		:width: 900px
		:align: center
		:scale: 60
		:alt: A screenshot of the GapMinder World chart for 2007. Each country is a circle, placed by its children per woman, from 1 to 7, against its income per person, from 200 to 40000 dollars, both on logarithmic axes. The size of a circle shows the population of the country, and its colour shows the life expectancy at birth on a rainbow scale from 20 to 80 years. Countries with a higher income have fewer children per woman and a higher life expectancy.


    This example, from :index:`GapMinder <single: GapMinder>` (`https://gapminder.org <https://yint.org/gapminder-example>`_), shows data until 2007 for:

		1. income per person (*x*-axis, logarithmic);
		2. against fertility, in children per woman (*y*-axis, logarithmic);
		3. the size of each data point is proportional to the country's population;
		4. the marker colour shows life expectancy at birth (years);
		5. and the GapMinder website allows you to "play" the graph over time, effectively adding a fifth dimension to the 2D plot.

		On a logarithmic axis equal distances stand for equal ratios: the step from 400 to 4000 dollars is as long as the step from 4000 to 40000 dollars. Before you read positions from an axis, check how the numbers along it progress.

		So 5 dimensions are shown on a 2D surface. A 6th dimension could be added with a technology such as a virtual-reality display, using the third spatial dimension to show another variable from the data set.

		Use the hyperlink above to see how countries move towards higher income and lower fertility over time.
