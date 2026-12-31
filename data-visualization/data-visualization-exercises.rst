Exercises
=========

.. index::
	pair: exercises; visualizing data
	pair: histogram; visualization
	pair: scatterplot matrix; visualization
	see: bar chart; bar plot
	single: Few, Stephen
	single: Rosling, Hans

.. admonition:: Question

	The data shown here are the number of visits to a university website for a particular statistics course. There are 90 students in the class.

	.. image:: ../figures/visualization/course-website-visits.png
		:alt: Two plots of the number of visits to a course website on each day. In the left plot the visits, on an axis from 0 to 180, are drawn against the date from 4 January to early February, as dots joined by a line: they vary between about 35 and 150, with peaks near 11, 18 and 25 January and higher values in February. The right plot is small and has no axes: it is a line that ends in a marked point labelled 108.
		:align: center
		:scale: 20

	#.	What are the names (type) of the 2 plots shown?
	#.	List any 2 interesting features in these data.

.. admonition:: Solution

	#.	The plots are a time-series plot and a sparkline. The sparkline shows exactly the same data, just a more compact form (without the labelling on the axes).

	#.	Features shown in the data are:

		-	A noticeable weekly cycle; probably assignments are due the next day!
		-	A sustained, high level of traffic in the first week of February - maybe a midterm test.
		-	Some days have more than 90 visits, indicating that students visit the site more than once per day, or due to external visitors to the site.


.. admonition:: Question

	What are the names of the axes on a bar plot?

.. admonition:: Solution

	The category axis and value axis.


.. admonition:: Question

	Which types of features can the human eye easily pick out of a time-series plot?

.. admonition:: Solution

	Features such as sinusoids, spikes, gaps (missing values), upward and downward trends are quickly picked out by the human eye, even in a poorly drawn plot.


.. admonition:: Question

	.. Final exam, 2013

	Why is the principle of maximizing the data-ink ratio (removing ink that carries no data) so important in an effective visualization? Give a scientific or engineering example of why this is important.

.. admonition:: Solution

	It reduces the time or work to interpret that plot, by eliminating elements that are non-essential to the plot's interpretation. Situations which are time or safety critical are examples, for example in an operator control room, or medical facility (operating room).


.. admonition:: Question

	Describe what the main difference(s) between a :index:`bar chart` and a :index:`histogram <pair: histogram; visualization>` are. The histogram is introduced in the :doc:`next chapter <../univariate-review/histograms-and-probability-distributions>`.

.. admonition:: Solution

	*	A histogram shows the distribution of one quantitative variable; a bar chart compares a value across categories.
	*	The horizontal axis of a histogram is a numeric scale divided into bins, so the order of its bars is fixed. The category axis of a bar chart has no numeric scale, and its bars may be reordered.
	*	The bars of a histogram touch, because the bins cover the scale without gaps; an empty bin shows as a bar of zero height. The bars of a bar chart are separated by spaces.
	*	The bins of a histogram need not have the same width, in which case the area of a bar, not its height, represents the count or the percentage. The bars of a bar chart have the same width, and the length of a bar represents the value.

	Further reading: Naomi Robbins, `A histogram is not a bar chart <https://www.forbes.com/sites/naomirobbins/2012/01/04/a-histogram-is-not-a-bar-chart/>`_, *Forbes*, 4 January 2012.


.. admonition:: Question

	Write out a list of any features that can turn a plot into a poor visualization. Think carefully about plots you encountered in textbooks and scientific publications, or the lab reports you might have recently created for a university or college course.



.. admonition:: Question

	.. _economist-question:

	The following graphics were shown in the print issue of *The Economist* in the 28 November 2009 issue, page 85. The article attempts to argue that there are enough similarities between Japan's stagnant economic experience in the 1990s (known as "Japan's Lost Decade"), and the current experience in the "rich world" western countries to give their policymakers pause for concern. You can `read the full article here <https://www.economist.com/node/14973163?story_id=14973163>`_. What problems do you notice with the graphics?

	.. image:: ../figures/visualization/economist-figure-story-id-14973163.png
		:alt: A graphic from The Economist titled "The save trade": financial balances as a percentage of GDP, in three panels of stacked bars with one bar for each year, on an axis from -15 to 15. Each bar stacks the general government balance, the net capital inflow and the private financial balance. The panel for Japan covers 1990 to 2009: from about 1994 the private financial balance is positive, between 5 and 12, and the general government balance is negative. The panels for Britain and for the United States cover 2000 to 2009: the bars stay within about 6 of zero until 2008, and in the forecast for 2009 the private financial balance reaches about 12 above zero and the general government balance about 12 below. The source named is the IMF.
		:align: center
		:scale: 40

.. admonition:: Solution

	There are several problems with this graphical comparison, but the main concerns are with showing time trends as bar plots, and the alignment of the time trends.

	- The purpose of the plot is to show the similarities between Japan in the 1990s to the current trends (2000s) in Britain and USA. The data from 2000 onwards for Japan is therefore irrelevant in this case.
	- The data are time-based: a bar-plot is a poor choice to show time-based trends.
	- Notice the symmetry above and below the zero line: the three balances add up to zero in every year (private financial balance + general government balance + net capital inflow = 0). Given this constraint, only 2 of the 3 variables are required. As I'm not an economics expert, I have no idea which 2 of the 3 would be most relevant.
	- The data for Japan from the 1990s should be shown on the same plot for USA and Britain for the 2000s, since that was the purpose - to show a comparison between Japan's experience and the USA/Britain experience. One way to do this: plot three lines on a time-series chart: one for each of Japan, Britain and USA for "General government balance". Then have a second plot, similar to the first, showing the "Private financial balance".

	Minor problems are:

	- The colour scheme is poor: four different shades of blue are used (two background shades, and two of the time-based parameters)
	- The bars are stacked: the reader cannot tell whether the bars show cumulative or incremental amounts, unless they know the subject matter or read the accompanying text, and judges every segment that does not start at the zero line :ref:`by its length <visualization_ranking_of_judgements>`.


.. admonition:: Question

	This figure is a screenshot from a Toronto Star article about mortgage payments as a function of the interest rate. Redraw the same information in a more suitable form.

	.. image:: ../figures/visualization/Toronto-Star-Mortgage-Rates.png
		:alt: A screenshot of part of an article in the Toronto Star, with a graphic titled "If credit costs increase". The graphic combines a photograph of a house, a sign that reads $400,000 home, a drawing of a bank note marked down payment $20,000, and the mortgage amount of $391,970, which includes insurance. Beside these, a red arrow lists four mortgage rates, amortized over 35 years, and a black horizontal bar gives the monthly payment at each rate: $2,027 at 5.25%, $1,786 at 4.25%, $1,559 at 3.25% and $1,347 at 2.25%. The text of the article surrounds the graphic.
		:align: center
		:scale: 80

.. admonition:: Solution

	The data from this article are needlessly embellished with a picture of a house, a $20,000 bill and a stake in the ground.

	A simple annotated table will show the data well enough. A bar chart, horizontally or vertically aligned is not suitable.

	.. image:: ../figures/visualization/mortgage-repayment-table.png
		:alt: A table with two columns, the interest rate in percent and the monthly payment: $1,347 at 2.25, $1,559 at 3.25, $1,786 at 4.25 and $2,027 at 5.25. Two assumptions are listed under the table: a mortgage amount of $391,970 and an amortization of 35 years.
		:align: center
		:scale: 60

	A scatter plot of the monthly payment against the interest rate also works. Over this range the points lie close to a straight line, although the payment formula is curved: each extra percentage point costs a little more than the one before. The advantage of that plot is that you can visually *interpolate* the monthly payment for any interest rate between 2.25 and 5.25%.

	A key point though: the mortgage amount and the amortization period must be shown with the plot or table. The cost of the house and the downpayment are actually irrelevant. You are paying interest on the mortgage amount, where :math:`\text{mortgage amount} = \text{cost of the house} + \text{mortgage insurance} - \text{downpayment}`. The table or the plot will change if either of those two variables change. Your monthly payment is higher for shorter amortization periods, and for larger mortgage amounts.


.. admonition:: Question

	This question is an extension to visualizing more than 3 variables. Investigate on your own the
	term ":index:`scatterplot matrix <pair: scatterplot matrix; visualization>`", and draw one for the
	`Food texture data set <https://openmv.net/info/food-texture>`_. In Python, the ``scatter_matrix``
	function of ``plotly.express`` draws a scatterplot matrix. List some bullet-points that interpret
	the plot.

.. admonition:: Solution

	.. image:: ../figures/visualization/scatterplotmatrix-food-data.png
		:align: center
		:scale: 100
		:width: 900px
		:alt: A scatterplot matrix of the five variables of the food texture data: Oil, Density, Crispy, Fracture and Hardness. Each panel off the diagonal is a scatter plot of two variables with a fitted line, and each panel on the diagonal shows the distribution of one variable. Density falls as Oil rises, Fracture falls as Crispy rises, and Hardness shows little relationship with the other four variables.

	.. code-block:: python

		import pandas as pd
		import plotly.express as px

		data_file = 'https://openmv.net/file/food-texture.csv'
		food = pd.read_csv(data_file)

		fig = px.scatter_matrix(food, dimensions=food.columns[1:6])
		fig.show()

		# The correlation of Hardness with each of the other 4 variables
		r = food.iloc[:, 1:6].corr()["Hardness"].drop("Hardness")
		print(", ".join(f"{name}: {value:.2f}"
		                for name, value in r.items()))
		# Oil: -0.10, Density: 0.11, Crispy: 0.41, Fracture: -0.37

	Plotly plots each variable against itself on the diagonal, giving a straight
	line. The figure above instead puts the distribution of each variable
	there, and adds a regression line to each scatter plot.

	From this plot we see the 5 univariate distributions on the diagonal, each drawn as a smooth density curve over a rug: a short vertical tick for every value recorded. Each off-diagonal plot is a bivariate scatter plot for one combination of two variables. The trend line (solid orange) shows the linear regression between the two variables. Each panel below the diagonal shows the same pair of variables as its partner above the diagonal, with the two axes swapped (a mirror image about the diagonal). Some software packages will just draw either the upper or lower part.

	From these plots we quickly gain an insight into the data:

		*	Most of the 5 variables have a normal-like distribution, except for ``Crispy``, but notice the ticks in the rug below the middle curve: they are equally spaced, indicating the variable is not continuous; it is `quantized <https://en.wikipedia.org/wiki/Quantization_(signal_processing)>`_. The ``Fracture`` variable also displays this quantization. The density curve on its own would smooth this over, which is why the rug is drawn as well.
		*	There is a strong negative correlation with oiliness and density: oilier pastries are less dense (to be expected).
		*	There is a positive correlation with oiliness and crispiness: oilier pastries are more crisp (to be expected).
		*	There is no relationship between the oiliness and hardness of the pastry.
		*	There is a negative correlation between density and crispiness (consistent with the prior relationships with ``Oil``): less dense pastries (e.g. more air in them) are crispier.
		*	There is a positive correlation between ``Density`` and ``Fracture``. As described in the dataset file, ``Fracture`` is the angle by which the pastry can be bent, before it breaks; more dense pastries have a higher fracture angle.
		*	Similarly, a very strong negative correlation between ``Crispy`` and ``Fracture``, indicating the expected effect that very crispy pastries have a low fracture angle.
		*	The pastry's hardness is uncorrelated with ``Oil`` and ``Density``. Harder pastries tend to be crispier (:math:`r = 0.41`) and to have a lower fracture angle (:math:`r = -0.37`); these two relationships are weaker than those among the other 4 variables, as the correlations printed by the code show.


.. admonition:: Question

	Using the `Website traffic data set <https://openmv.net/info/website-traffic>`_

	#.	Create a chart that shows the *variability* in website traffic for each day of the week.
	#.	Use the same data set to describe any time-based trends that are apparent.

.. admonition:: Solution


	#.	A suitable chart for displaying variability on a per-day basis is the boxplot, one box for
		each day of the week. This allows you to see *between-day* variation when comparing the
		boxes side by side, and to get an impression of the variability *within* each day, by
		examining how each box's horizontal lines are spread out (the 25th, 50th and 75th
		percentiles).

		.. code-block:: python

		    import pandas as pd
		    pd.options.plotting.backend = "plotly"

		    web = pd.read_csv('https://openmv.net/file/website-traffic.csv')

		    # Re-order the days
		    day_names = ["Saturday", "Sunday", "Monday", "Tuesday",
		                 "Wednesday", "Thursday", "Friday"]
		    web["DayOfWeek"] = pd.Categorical(web["DayOfWeek"],
		                                     categories=day_names,
		                                     ordered=True)
		    web = web.sort_values("DayOfWeek")

		    fig = web.plot.box(x="DayOfWeek", y="Visits")
		    fig.show()


		.. image:: ../figures/visualization/website-traffic-boxplot.png
			:alt: Seven box plots of the number of visits to the website in a day, one for each day of the week from Saturday to Friday. The median is about 15 visits on Saturday and on Sunday, rises to about 27 on Wednesday and falls to 20 on Friday. Saturday and Sunday have the lowest boxes.
			:scale: 28

		The box plot shows:

			- Much less website traffic on Saturdays and Sundays, especially Sunday which has less spread than Saturday.
			- Visits increase during the weekday, peaking on Wednesday and then dropping down by Friday.
			- All week days have about the same level of spread.
			- This is a website of academic interest, so these trends are expected.

	#.	A time-series plot of the data shows increased visits in September and October, and declining visits in November and December. This coincides with the phases of the academic term. A plot of the total number of visits within each month will show this effect clearly. The lowest number of visits were recorded in late June and July.

		.. image:: ../figures/visualization/website-traffic-timeseries.png
			:alt: A time-series plot of the number of visits to the website on each day from June to December. The visits vary between about 3 and 48 in a day. They are highest in September and October and decline in November and December.
			:align: center
			:scale: 26

		A better plot uses time-based labelling on the x-axis, as in the
		:ref:`time-series section <visualization_time_series>`: convert the column to a real date
		with ``pd.to_datetime`` and plot against that. The code below draws the plot both ways,
		against the sequence order and against a date axis:

		.. code-block:: python

			import pandas as pd
			pd.options.plotting.backend = "plotly"

			web = pd.read_csv('https://openmv.net/file/website-traffic.csv')

			# Sequence plot of the raw integer index
			fig = web["Visits"].plot.line(markers=True)
			fig.update_layout(xaxis_title_text="Sequence order",
			                  yaxis_title_text="Visits")
			fig.show()

			# A better plot using a real date axis
			web["Date"] = pd.to_datetime(web["MonthDay"].str.strip(),
			                             format="%B %d")
			web = web.sort_values("Date").set_index("Date")
			fig = web["Visits"].plot.line()
			fig.update_xaxes(tickformat="%b")
			fig.update_layout(yaxis_title_text="Visits")
			fig.show()


.. admonition:: Question

	.. figure:: ../figures/visualization/kidnappings-two-axes.png
		:alt: A plot titled "Talked down", for Colombia, redrawn from The Economist of 17 December 2009. Two lines are drawn against the year, from 1996 to 2008, and each line has its own vertical axis from 0 to 10. The kidnappings per 100,000 residents, on the left axis and in blue, rise from 4 in 1996 to almost 9 in 2000 and fall to about 1 in 2008. The mobile-phone antennae, in thousands, on the right axis and in orange, stay below 1 until 2002 and rise to about 7 in 2007. Each axis is named in the colour of its line, and there is no legend. The sources named are CEDE, the Ministry of Communications, the National Police and Dane.
		:width: 450px
		:align: center

		Redrawn from *The Economist*, 17 December 2009.

	#.	Read the plot with the :ref:`six steps for reading a plot <visualization_reading_a_plot>`. What does
		each step find?
	#.	What type of plot is shown here?
	#.	Describe the two phenomena displayed.
	#.	Which plot type asks you to draw a cause and effect relationship between two variables?
	#.	Use rough values from the given plot to construct an approximate example of the plot you proposed in part 4.
	#.	What advantage is there to the plot given here, over the type in your answer to part 4?

.. admonition:: Solution

	#.	The six steps find the following.

		*	*Title and caption*: the plot is for Colombia, and its sources are named below it. The title,
			"Talked down", gives the conclusion that the plot's author wants the reader to draw.
		*	*Axes*: the years 1996 to 2008 on the horizontal axis, and two vertical axes with different
			units: kidnappings per 100,000 residents on the left, and mobile-phone antennae in thousands on
			the right. Both vertical axes run from 0 to 10.
		*	*Legend and notes*: the plot has no legend. Each line has the colour of the label of its axis.
		*	*Pattern*: one line falls while the other rises. Part 3 describes both.
		*	*Second look*: the kidnappings peak in 2000, two years before the antennae begin to rise in
			2002, and the line of the antennae ends one year before the line of the kidnappings.
		*	*Data or drawing*: the two lines cross in 2004. The crossing comes from the two
			scales and not from the data, as the comment below explains.

	#.	A time-series plot.

	#.	The rate of cellphone usage (expected to be proportional to number of mobile phone antennae) has increased in Colombia, especially since 2002. Likely this is the usual case where the price comes down, leading to greater use. Though some other political or economic change may have taken place in 2002 leading to increased phone use.

		The rate of kidnappings peaked in 2000, at a rate of close to 9 per 100,000 residents, and has steadily decreased since that peak.

	#.	A scatter plot.

	#.	A scatter plot, from approximate values on the plot, is generated by the following code (you may use any software to construct your plot)

		.. literalinclude:: ../figures/visualization/kidnappings.py
		       :language: python

		.. image:: ../figures/visualization/kidnap-mobile.png
			:alt: A scatter plot of kidnappings per 100,000 residents against the number of mobile phone antennae, in thousands, with one point for each year from 1996 to 2007; the first and the last year are labelled. The kidnappings rise from 4 to almost 9 while the antennae stay below 1 thousand, and then fall to just above 1 as the antennae increase to more than 7 thousand.
			:scale: 38
			:align: center

	#.	The advantage of the time-series plot is that you are able to clearly see any time-based trends - those are lost in the scatter plot (though you can recover some time-based information when you connect the dots in time order).

	**Comment**:

	The general negative correlation in the scatter plot, and the trends observed in the time-series plots ask you to infer a relationship between the two trajectories. In this case the plot's author would like you to infer that increased cellphone penetration in the population has been (partly) responsible for the reduction in kidnappings. The two trajectories are drawn on two vertical axes with different units, so the year in which the lines cross, and how closely one line mirrors the other, depend on the two scales and are not a property of the data (see the :ref:`tip on a second axis <visualization-second-axis>`).

	This relationship may, or may not be, causal in nature. The most reliable way to ascertain causality would be to do an experiment: in this case, you would remove cellphone antennae and see if kidnappings increased again. This example outlines the problem with trends and data observed from society - without an experiment we cannot be confident the phenomena are causal:

		*	firstly we couldn't possibly perform that experiment of removing cell towers, and
		*	even if we could, the time scales are too long to control the experimental conditions: something else would change while we were doing the experiment.

	To compensate for that, social science studies compare similar countries - for example the original article from `The Economist's website <https://www.economist.com/node/15127287>`_ shows how the same data from Mexico and Venezuela were compared to Colombia's data. The article also shows how much of the trend was due to political changes in the country that were happening at the same time: in particular a 3rd factor not shown in the plots was largely responsible for the decrease in kidnappings. Kidnappings would probably have remained at the same level if it were not also for the increase in the number of police officers, who are able to respond to citizens' cellphone calls.

	Fortunately in engineering situations we deal with much shorter time scales, and are able to better control our experiments. However the case of an uncertain 3rd factor is prevalent and must be guarded against - we'll learn about this in the section on design of experiments.


.. admonition:: Question

	Load the `room temperature <https://openmv.net/info/room-temperature>`_ dataset into Python,
	MATLAB, or whichever software tool you prefer to plot with.

	#.	Plot the 4 trajectories, ``FrontLeft``, ``FrontRight``, ``BackLeft`` and ``BackRight`` on the same plot.
	#.	Comment on any features you observe in your plot.
	#.	Be specific and describe how sparklines of these same data would improve the message the data is showing.

.. admonition:: Solution

	#.	You could use the following code to plot the data:

		.. code-block:: python

			import pandas as pd
			pd.options.plotting.backend = "plotly"

			data_file = 'https://openmv.net/file/room-temperature.csv'
			roomtemp = pd.read_csv(data_file)
			print(roomtemp.describe())

			fig = roomtemp[["FrontLeft", "FrontRight",
			                "BackLeft", "BackRight"]].plot.line(
			    color_discrete_sequence=["blue", "royalblue",
			                             "black", "dimgray"],
			)
			fig.update_layout(
			    yaxis_range=[290, 300],
			    xaxis_title_text="Sequence order",
			    yaxis_title_text="Room temperature [K]",
			)
			fig.show()


		.. image:: ../figures/examples/room-temperature/room-temperatures.png
			:alt: A plot of four room temperatures, in kelvin, against the sequence order of about 144 samples: front left, front right, back left and back right, each with its own line style. The four temperatures move together between about 291 K and 299 K, in a cycle of roughly 48 samples. Near samples 50 to 60 the two front temperatures drop below the two back temperatures, and the back left temperature has a spike near sample 130.
			:scale: 60
			:align: center
			:width: 900px

		.. The above is a fake width for the plot

		A sequence plot of the data is good enough, though a time-based plot is better.

	#.	*	Oscillations, with a period of roughly 48 to 50 samples (corresponding to 24 hours), show a daily cycle in the temperature.
		*	All 4 temperatures are correlated (move together).
		*	There is a break in the correlation around samples 50 to 60 on the front temperatures (maybe a door or window was left open?). Notice that the oscillatory trend still continues within the offset region - just shifted lower.
		*	A spike up in the room's back left temperature, around sample 130.

	#.	The above plot was requested to be on one axis, which leads to some clutter in the presentation. Sparklines show each trajectory on their own axis, so it is less cluttered, but the same features would still be observed when the 4 tiny plots are stacked one on top of each other.

		.. image:: ../figures/examples/room-temperature/room-temperature-sparklines.png
			:alt: Four sparklines stacked one above the other, one for each room temperature: front left, front right, back left and back right. Every strip covers the same range, 290 to 300 K, and has no axes. The four lines rise and fall together, the two front lines dip a little more than a third of the way along, and the back left line has a spike near its end.
			:scale: 27
			:align: center

		This code draws the sparklines: one small line plot for each trajectory, with the axes hidden
		and the same range, 290 to 300 K, on every strip.

		.. code-block:: python

			fig = roomtemp[["FrontLeft", "FrontRight",
			                "BackLeft", "BackRight"]].plot.line(
			    facet_row="variable",
			)
			# Label each strip with the name of its trajectory
			fig.for_each_annotation(
			    lambda label: label.update(text=label.text.split("=")[1],
			                               textangle=0)
			)
			fig.update_xaxes(visible=False)
			fig.update_yaxes(visible=False, range=[290, 300])
			fig.update_layout(showlegend=False, height=300)
			fig.show()

.. _visualization_one_plot_two_titles:

.. admonition:: Question

	Both panels of this figure show the same line on the same axes: the ``FrontLeft`` temperature
	of the `room temperature <https://openmv.net/info/room-temperature>`_ dataset. Only the title
	differs.

	.. figure:: ../figures/visualization/one-plot-two-titles.png
		:source: visualization/one-plot-two-titles.py
		:alt: Two panels with the same line: the temperature at the front left of a room, in kelvin, from 11 to 14 April 2010, which rises and falls between about 290 K and 298 K. The title of the left panel is The temperature of the room varied by almost 8 K in three days. The title of the right panel is The temperature of the room stayed within 2% of 295 K.
		:width: 900px
		:align: center

	#.	Read only the title of the left panel. Is the temperature of this room well controlled?
		Answer again after you read only the title of the right panel.
	#.	Check each title against the plot. Is either title false?
	#.	Name a purpose for which each title suits the reader. Then write one title that the reader
		can check against the plot.

.. admonition:: Solution

	#.	The left title leads to the answer "no" and the right title to the answer "yes". The line is
		the same in both panels.

	#.	Both titles are true. The code prints the numbers behind them, then draws the plot twice.

		.. code-block:: python

			front_left = roomtemp["FrontLeft"]
			low, high = front_left.min(), front_left.max()
			furthest = max(high - 295, 295 - low)
			print(f"{low:.1f} K to {high:.1f} K: a range of {high - low:.1f} K; "
			      f"at most {furthest / 295:.1%} from 295 K")
			# 290.2 K to 298.1 K: a range of 7.9 K; at most 1.6% from 295 K

			# One plot, drawn twice: only the title differs.
			when = pd.to_datetime(roomtemp["Date"], format="%m/%d/%Y %H:%M")
			for title in ("The temperature of the room varied by almost 8 K in three days",
			              "The temperature of the room stayed within 2% of 295 K"):
			    fig = px.line(x=when, y=front_left, title=title)
			    fig.update_layout(xaxis_title_text="Date in 2010",
			                      yaxis_title_text="Temperature at the front left [K]")
			    fig.update_xaxes(tickformat="%d %b")
			    fig.show()

	#.	For the comfort of the people in the room, a change of 8 K is large, and the left title
		suits. In a calculation that uses the absolute temperature, such as the volume of a gas at
		constant pressure, a change of 2% is small, and the right title suits. A title that gives
		the numbers leaves that judgement to the reader: "The temperature at the front left of the
		room ranged from 290 K to 298 K over three days".

.. admonition:: Question

	Load the `six point board thickness <https://openmv.net/info/six-point-board-thickness>`_ dataset.

	#.	Plot a boxplot of the first 100 rows of data to match the figure :ref:`in the box plots section <visualization_boxplot_example>`
	#.	Explain why the thick center line in the box plot is not symmetrical with the outer edges of the box.

.. admonition:: Solution

	#.	The following code will load the data, and plot a boxplot for the first 100 rows:

		.. code-block:: python

			import pandas as pd
			pd.options.plotting.backend = "plotly"

			data_file = 'https://openmv.net/file/six-point-board-thickness.csv'
			boards = pd.read_csv(data_file)
			print(boards.describe())

			# Ignore the first date/time column; use only Pos1...Pos6
			first100 = boards.iloc[:100, 1:7]
			fig = first100.plot.box()
			fig.update_layout(yaxis_title_text="Thickness [mils]")
			fig.show()


		.. image:: ../figures/visualization/boxplot-for-two-by-six-100-boards.png
			:alt: Six box plots side by side of the thickness, in mils, of the first 100 boards, one box plot for each of the six positions on a board. All six medians lie near 1675 mils and each box is about 30 to 40 mils tall. Every position has outliers, and the lowest is near 1450 mils at position 4.
			:align: center
			:scale: 45
			:width: 900px

	#.	The thick center line on each boxplot is the median (50th percentile) of that variable. The bottom and top edges of the box are at the 25th and 75th percentiles, respectively. If the data are from a symmetric distribution, such as the :math:`t` or normal distribution, then the median should be approximately centered between those 2 percentiles. The fact that it is not, especially for position 1, indicates the data are *skewed*: either to the left (median closer to the upper edge) or to the right (median closer to the lower edge).


.. admonition:: Question

	Consider this plot from the Economist article regarding `"Working hours" <https://www.economist.com/blogs/freeexchange/2013/09/working-hours>`_

	.. image:: ../figures/visualization/scatterplot-GDP-working-hours.png
		:alt: A scatter plot titled "Relationship between hours worked and productivity", for OECD countries from 1990 to 2012: the GDP per hour worked, in US dollars at 2005 purchasing power parity, on an axis from 0 to 80, against the hours worked per person engaged, on an axis from 1200 to 2800. Several hundred diamond markers form a band that falls from between 35 and 65 dollars near 1400 hours to about 10 dollars near 2650 hours, and a thin curved line through the band falls in the same way. Most of the markers lie between 1400 and 2100 hours.

	#.	What is the plot's author trying to convey with this scatter plot?
	#.	Do you believe this is an effective and complete message (i.e. could you improve it somehow?)
	#.	Is there a causal mechanism at play between the two variables?
	#.	How would you confirm or disprove the message the plot's author is making?

.. admonition:: Solution

	#.	The message is that longer working hours go with lower productivity: the output per hour worked (the GDP per hour, on the y-axis) is *lower* where the annual hours worked are higher (we say: "there's a negative correlation between working hours and productivity"). The y-axis has been scaled to account for purchasing power.

	#.	As the original article alludes, there are differences between countries; and given the large number of points on the plot (well over 200) it is safe to assume that there are several points per country, showing the shifts over time. As a result, colour coding, or using different markers to show each country's shift and change over time will provide some additional insight. For example, the line of points stretching from 2200 to 2600 on the x-axis: is that due to one country and in which direction is it moving over time (left or right)?

		Policy shifts occurred during this period; some countries joined the EU, and that may have led to a change in the plots. So the picture is by no means complete. However, the picture is almost never complete for any data set.

	#.	This is a tough one to answer. A tight relationship is not evidence of causality: recall the :ref:`white hairs example <visualization_scatter_plots>`. Note also that hours appear on both axes (GDP per hour is GDP per worker divided by hours), so the plot would slope downward even if the output per worker did not depend on the hours worked. As before, colour or shape codes for each country will give a better idea of cause and effect. I suspect this plot shows a strong correlation simply because there are small clusters for each country that are close together, but the negative trend simply comes from a country-to-country difference.

		As emphasized before in this book, the most reliable way to tell causality is by doing an experiment. Here there are no major ethical objections, however it is unlikely that you would be able to convince companies to enforce short vs long working hours so you can observe productivity. The time before the change takes effect is also likely to be very long.

		So the answer is yes, maybe there is a causal mechanism here that is plausible (we've often heard that people whose work-life balance is better are more productive), but we cannot test it explicitly.

	#.	Also see the prior answer: it would require experiments over a broad range of employment types and regions, using shorter and longer working hours, and measuring the corresponding output per hour.

.. admonition:: Question

	Read the short, clearly written article by Stephen Few on the pitfalls of :index:`pie charts <pair: pie chart; visualization>`: `Save the pies for dessert, https://www.perceptualedge.com/articles/08-21-07.pdf <https://www.perceptualedge.com/articles/08-21-07.pdf>`_. The article presents an easy-to-read argument against pie charts that will hopefully convince you.

	Here's a `great example that proves his point <https://www.canada.ca/en/revenue-agency/corporate/about-canada-revenue-agency-cra/individual-income-tax-return-statistics.html>`_ from the Canada Revenue Agency.


.. _visualization_perception_self_test:

.. admonition:: Question

	How accurately do you read a value from a bar, a segment, a slice or a circle? Cleveland and
	McGill (1984), listed in the :ref:`references <visualization_references>`, tested the first
	three on groups of readers. This question tests all four on you.

	Each of the twelve charts below shows five values, and two of them are lettered A and B. For
	each chart, write down which of A and B is the smaller, and what percentage you judge it to be
	of the larger. Judge by eye, without measuring.

	.. code-block:: python

		import numpy as np
		import plotly.graph_objects as go
		from plotly.subplots import make_subplots

		rng = np.random.default_rng(1984)
		charts = ["Bar plot", "Stacked bar plot", "Pie chart", "Bubble plot"]
		# Each chart type gets a low, a middle and a high percentage, in a shuffled order.
		bands = [(15, 35), (35, 60), (60, 85)]

		def trial(low, high):
		    """Five values, two of them lettered: the smaller is `low` to `high` percent
		    of the larger."""
		    values = rng.uniform(20, 60, size=5)
		    left, right = sorted(rng.choice(5, size=2, replace=False))
		    larger, smaller = rng.permutation([left, right])
		    values[larger] = rng.uniform(45, 60)
		    values[smaller] = values[larger] * rng.uniform(low, high) / 100
		    letters = [""] * 5
		    letters[left], letters[right] = "A", "B"
		    return values, letters

		trials = [[trial(*band) for band in rng.permutation(bands)] for _ in charts]

		def shade(letters):
		    return ["#0072B2" if letter else "lightgrey" for letter in letters]

		gap = dict(color="white", width=2)  # between segments and slices that touch
		fig = make_subplots(rows=4, cols=3, row_titles=charts,
		                    row_heights=[0.3, 0.12, 0.38, 0.2],
		                    specs=[[{}] * 3, [{}] * 3, [{"type": "pie"}] * 3, [{}] * 3])
		for col in (1, 2, 3):
		    # Bar plot: the reader judges positions on a common scale.
		    values, letters = trials[0][col - 1]
		    fig.add_bar(y=values, marker_color=shade(letters), row=1, col=col)
		    fig.update_xaxes(tickvals=[0, 1, 2, 3, 4], ticktext=letters, row=1, col=col)

		    # Stacked bar plot: the reader judges lengths, as the segments start at
		    # different places.
		    values, letters = trials[1][col - 1]
		    start = np.cumsum(values) - values
		    fig.add_bar(x=values, base=start, y=[0] * 5, orientation="h",
		                marker=dict(color=shade(letters), line=gap), row=2, col=col)
		    fig.update_xaxes(tickvals=start + values / 2, ticktext=letters, row=2, col=col)

		    # Pie chart: the reader judges angles.
		    values, letters = trials[2][col - 1]
		    fig.add_pie(values=values, text=letters, textinfo="text", textposition="outside",
		                sort=False, direction="clockwise",
		                marker=dict(colors=shade(letters), line=gap), row=3, col=col)

		    # Bubble plot: the reader judges areas. Without sizemode="area" Plotly sets the
		    # diameter from the value, and draws twice the value with four times the area.
		    values, letters = trials[3][col - 1]
		    fig.add_scatter(x=[0, 1, 2, 3, 4], y=[0] * 5, mode="markers",
		                    marker=dict(size=values, sizemode="area", sizeref=0.08, opacity=1,
		                                color=shade(letters)), row=4, col=col)
		    fig.update_xaxes(tickvals=[0, 1, 2, 3, 4], ticktext=letters, row=4, col=col)

		fig.update_xaxes(showgrid=False, zeroline=False, tickfont_size=16)
		fig.update_yaxes(visible=False)
		fig.update_layout(showlegend=False, plot_bgcolor="white", height=800)
		fig.show()

	.. image:: ../figures/visualization/perception-self-test.png
		:source: visualization/perception-self-test.py
		:alt: Twelve small charts in four rows of three: bar plots, stacked bar plots, pie charts and bubble plots. Each chart shows five values in grey and blue, and the two blue values carry the letters A and B. No axis carries a number.
		:width: 800px
		:align: center

	Each row asks for a different visual judgement, which is named under the chart type.

.. admonition:: Solution

	The values come from a seeded random number generator, so the code can print the answers. The
	rows and columns below are those of the figure.

	.. code-block:: python

		for chart, row in zip(charts, trials):
		    answers = []
		    for values, letters in row:
		        a, b = values[letters.index("A")], values[letters.index("B")]
		        answers.append(f"{'A' if a < b else 'B'} {100 * min(a, b) / max(a, b):.0f}%")
		    print(f"{chart:17}", "  ".join(answers))
		# Bar plot          B 51%  A 82%  B 31%
		# Stacked bar plot  A 76%  B 40%  B 28%
		# Pie chart         A 72%  B 46%  B 24%
		# Bubble plot       A 42%  A 34%  A 78%

	For each chart, take the difference between your percentage and the true one, and ignore its
	sign. Then average the three differences in each row. Cleveland and McGill
	:ref:`ordered these judgements <visualization_ranking_of_judgements>` from most to least
	accurate: position on a common scale, then length and angle, then area. Compare the order of
	your four averages with theirs. With only three charts in a row, your order can differ from
	theirs.


.. _visualization_third_variable_exercise:

.. admonition:: Question

	The `bioreactor yields <https://openmv.net/info/bioreactor-yields>`_ data set has 14 runs of a
	bioreactor. Each run records the temperature [°C], the duration [minutes], the speed of the
	impeller [RPM], whether the reactor had baffles, and the yield [%] at the end of the batch.

	#.	Draw the yield against the temperature. What does the plot say about the temperature?
	#.	Show the baffles in the same plot, by the colour and the shape of the marker. What changes in
		your answer?

.. admonition:: Solution

	.. code-block:: python

		bio = pd.read_csv("https://openmv.net/file/bioreactor-yields.csv")
		px.scatter(bio, x="temperature", y="yield").show()
		px.scatter(bio, x="temperature", y="yield", color="baffles", symbol="baffles").show()

		# The temperatures at which runs were made both with and without baffles.
		both = bio[bio["temperature"].between(78, 92)]
		for baffles, runs in both.groupby("baffles"):
		    print(f"baffles {baffles}: {len(runs)} runs, mean yield {runs['yield'].mean():.1f}")
		# baffles No: 3 runs, mean yield 53.0
		# baffles Yes: 6 runs, mean yield 38.2

	.. figure:: ../figures/visualization/scatter-third-variable.png
		:source: visualization/scatter-third-variable.py
		:alt: Two scatter plots of the yield, in percent, against the temperature, from 60 to 101 degrees Celsius, for the same 14 runs. In the left plot every run has the same marker, and the yield falls from about 60 percent at 60 degrees to between 28 and 40 percent near 90 degrees. In the right plot the runs without baffles are blue circles and the runs with baffles are orange squares: the squares lie between 78 and 92 degrees, a range that is shaded, and most of them lie below the circles in that range.
		:width: 800px
		:align: center

		The same 14 runs with one marker (left), and with the marker showing the baffles (right). The
		runs with baffles were made at the higher temperatures and have the lower yields.

	#.	The yield falls as the temperature rises, so the plot suggests running at a lower temperature.
	#.	The runs with baffles were all made between 78 and 92 °C. In that range their mean yield is
		38.2%, against 53.0% for the runs without baffles. The fall in the first plot therefore comes
		from two things that changed together, the temperature and the baffles, and a scatter plot
		cannot separate them: the baffles act here as the :ref:`lurking variable
		<visualization_scatter_plots>` of the first plot. The speed of the impeller also changes from
		run to run and is on neither plot. A :ref:`model with an indicator variable
		<LS-dummy-variables>` estimates the two effects from these runs.


.. _visualization_spectral_exercise:

.. admonition:: Question

	The `tablet spectra <https://openmv.net/info/tablet-spectra>`_ data set holds the spectra of 460
	pharmaceutical tablets. Each spectrum is the absorbance at 650 wavelengths, from 600 to 1898 nm.

	#.	Show all :math:`460 \times 650` values in one display. What does the display show?
	#.	The differences between the tablets use a small part of that display. Change the display so
		that they fill the vertical axis. What does it show that the first display does not?

.. admonition:: Solution

	.. code-block:: python

		spectra = pd.read_csv("https://openmv.net/file/tablet-spectra.csv", header=None, index_col=0)
		spectra.columns = range(600, 1900, 2)  # the wavelengths [nm]
		print(spectra.shape)
		# (460, 650)


		def overlay(rows, y_title):
		    """Every row of `rows` as a line against the wavelength, in one trace. A missing value
		    after each row ends its line, so that no line joins one tablet to the next."""
		    x = np.tile(np.append(rows.columns, np.nan), len(rows))
		    y = np.column_stack([rows, np.full(len(rows), np.nan)]).ravel()
		    # A transparent line: the display is darker where many spectra lie.
		    faint = {"color": "rgba(0, 0, 0, 0.1)", "width": 1}
		    fig = go.Figure(go.Scatter(x=x, y=y, mode="lines", line=faint))
		    return fig.update_layout(xaxis_title="Wavelength [nm]", yaxis_title=y_title)


		overlay(spectra, "Absorbance").show()

		# The width that holds the middle 90% of the tablets at a typical wavelength, as a
		# fraction of the range of the mean spectrum.
		mean = spectra.mean()
		between = (spectra.quantile(0.95) - spectra.quantile(0.05)).median()
		print(f"{between / (mean.max() - mean.min()):.2f}")
		# 0.20

		centred = spectra - mean
		fig = overlay(centred, "Absorbance minus the mean")
		fig.add_vrect(x0=1450, x1=1650, fillcolor="#D55E00", opacity=0.2, line_width=0)
		fig.show()

		# The tablets that lie more than 0.3 above the mean, on average over the shaded wavelengths.
		above = centred.loc[:, 1450:1650].mean(axis=1) > 0.3
		print(f"{above.sum()} of {len(spectra)} tablets")
		# 46 of 460 tablets

	.. figure:: ../figures/visualization/spectra-overlay.png
		:source: visualization/spectra-overlay.py
		:alt: Two panels on one wavelength axis, from 600 to 1900 nanometres, each with one thin line for each of the 460 tablets. Top panel: the absorbance, between about 2.4 and 6.6. All the lines follow one shape, with peaks near 1200, 1400, 1580 and 1680 nanometres, and they turn jagged above 1800 nanometres. Bottom panel: the same spectra minus the mean spectrum. Most lines lie within 0.5 of zero. A group of lines lies between about 0.3 and 1.0 above zero from 1100 to 1700 nanometres, and a label reads 46 tablets lie above the others. The wavelengths from 1450 to 1650 nanometres are shaded.
		:width: 800px
		:align: center

		Every spectrum as a line (top), and the same spectra minus the mean spectrum (bottom). The top
		panel shows the shape that the tablets share. The bottom panel shows how the tablets differ, and
		a second group of tablets stands apart from the others.

	#.	One line for each tablet, drawn against the wavelength, shows every value. The lines are
		transparent, so the display is darker where many spectra lie. It shows what the tablets share:
		the same peaks at the same wavelengths, and noise above about 1800 nm, where the lines are
		jagged. That shared shape uses most of the vertical axis: at a typical wavelength the middle
		90% of the tablets span 0.20 of the range of the mean spectrum.
	#.	Subtract the mean spectrum from every spectrum, so that the vertical axis shows only how each
		tablet differs from the mean. A second group then stands apart: 46 tablets lie above the
		others from about 1100 to 1700 nm. The first display draws them as a faint band above the
		main one. A group like this is worth explaining before a model is fitted to the spectra. The
		:ref:`PCA example on these spectra <lvm_spectral_data_example>` starts with the same
		subtraction, when it centres the data.


.. _visualization_batch_exercise:

.. admonition:: Question

	The :ref:`batch example <visualization-batch-panels-in-context>` drew batch 54 of the
	polymerization data in front of the other 54 batches. Batch 49 of the same data ran as the other
	batches did, except for about ten samples.

	#.	Use the ``panels`` function of that example to draw batch 49 in front of the other batches.
		At which samples does batch 49 leave the other batches, and in which tags?
	#.	Which parts of your answer could you not give from a plot of batch 49 on its own?

.. admonition:: Solution

	.. code-block:: python

		# The samples at which batch 49 lies outside the range of the other 54 batches, per tag.
		batch_49 = polymer[polymer["batch_id"] == 49].set_index("time")[tags]
		others = polymer[polymer["batch_id"] != 49].groupby("time")[tags]
		outside = (batch_49 > others.max()) | (batch_49 < others.min())
		in_band = outside.loc[57:66].sum()
		print(f"{outside.sum().sum()} values outside, {in_band.sum()} of them in samples 57 to 66")
		# 56 values outside, 47 of them in samples 57 to 66
		print(in_band[in_band >= 5].to_dict())
		# {'TempH-1': 10, 'TempC-1': 7, 'Press-2': 8, 'Press-3': 7, 'Flow-2': 9}

		fig = panels(polymer, highlight=49)
		fig.add_vrect(x0=57, x1=66, fillcolor="#D55E00", opacity=0.2, line_width=0)
		fig.show()

	.. figure:: ../figures/visualization/batch-trajectories-panels-batch-49.png
		:source: visualization/batch-trajectories.py
		:alt: Ten panels, one per tag, with batch 49 as a thick orange line in front of the other 54 batches in grey, and samples 57 to 66 shaded in every panel. In the shaded samples the orange line starts to fall before the grey lines in the panels TempH-1, TempC-1, Press-2, Press-3 and Flow-2. Outside the shaded samples it runs inside the grey lines.
		:width: 900px
		:align: center

		Batch 49 in front of the other 54 batches, with samples 57 to 66 shaded. In those samples
		batch 49 starts to fall before the other batches in five of the tags.

	#.	Batch 49 leaves the other batches between samples 57 and 66, in five tags at the same time:
		``TempH-1``, ``TempC-1``, ``Press-2``, ``Press-3`` and ``Flow-2``. In each of them it starts
		to fall at sample 57, about five samples before the other batches, and falls more slowly.
	#.	A plot of batch 49 on its own shows a fall in each of these tags, and no more. That the fall
		came early needs the other batches behind it, and that five tags moved at the same samples
		needs the panels on one time axis. The
		:ref:`batch case study <APPS_batch_case_dupont_overlay>` returns to this batch. It numbers the
		samples from 0, so samples 57 to 66 here are samples 56 to 65 there.


.. admonition:: Question

	*Enrichment*:

	*	Watch `this 20 minute video <https://www.ted.com/talks/hans_rosling_the_best_stats_you_ve_ever_seen>`_ that shows how a 2-dimensional plot comes alive to show 5 dimensions of data. What are the 5 dimensions?
	*	A condensed version from this, `4 minute YouTube video <https://www.youtube.com/watch?v=jbkSRLYSojo>`_ shows Hans Rosling giving a new perspective on the same data. This `Economist article <https://www.economist.com/technology-quarterly/2010/12/11/making-data-dance>`_ has some interesting background on Dr. Rosling, as does this page, `giving a selection of his work <https://www.economist.com/babbage/2010/12/09/hans-roslings-greatest-hits>`_.

		.. youtube:: https://www.youtube.com/watch?v=jbkSRLYSojo
