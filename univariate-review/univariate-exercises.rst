Exercises
==========

.. index::
	pair: exercises; univariate data

.. admonition:: Question

	Recall that :math:`\mu = \mathcal{E}(x) = \dfrac{1}{N_\text{pop}}\sum{x}` and :math:`\mathcal{V}\left\{x\right\} = \mathcal{E}\left\{ (x - \mu )^2\right\} = \sigma^2 = \dfrac{1}{N_\text{pop}}\sum{(x-\mu)^2}`.

	#. What is the expected value thrown of a fair 6-sided die? (Note: plural of die is dice)
	#. What is the expected variance of a fair 6-sided die?

.. admonition:: Solution

	Often the mean and standard deviation of a uniform distribution are not actual values from the distribution, however the definitions for them hold:

	#. :math:`\mu = \mathcal{E}(x) = \dfrac{1}{N_\text{pop}}\sum{x} = \dfrac{1}{6}(1+2+3+4+5+6) = \mathbf{3.5}`
	#. :math:`\mathcal{V}\left\{x\right\} = \mathcal{E}\left\{ (x - \mu )^2\right\} =  \dfrac{1}{N_\text{pop}}\left[(1-3.5)^2 + (2-3.5)^2 + (3-3.5)^2 + (4-3.5)^2 + (5-3.5)^2 + (6-3.5)^2\right] = 17.5/6 = \mathbf{2.92}`

	If you're feeling adventurous, you can simulate random dice rolls and verify your answers:

	.. code-block:: python

		import numpy as np
		import pandas as pd

		pd.options.plotting.backend = "plotly"

		# 10000 throws: whole numbers from 1 up to, but excluding, 7
		rng = np.random.default_rng(13)
		rolls = rng.integers(1, 7, size=10000)

		# Make sure you get a uniform distribution
		fig = pd.Series(rolls).value_counts().sort_index().plot.bar()
		fig.show()

		# rolls.var() divides by N, as the definition above does
		print(f"Mean = {rolls.mean():.3f}; variance = {rolls.var():.3f}")
		# Mean = 3.502; variance = 2.906

.. admonition:: Question

	Characterizing a distribution: Compute the mean, median, standard deviation and MAD for the sodium content of the various soy sauces in a report that compared brands, as described in the article from the `Globe and Mail <https://www.theglobeandmail.com/incoming/salt-variation-between-brands-raises-call-for-cuts/article4287171/>`_ on 24 September 2009. Plot a box plot of the data and report the interquartile range (IQR). Comment on the 3 measures of spread you have calculated: standard deviation, MAD, and interquartile range.

	The raw data are given below in units of milligrams of sodium per 15 mL serving::

			[460, 520, 580, 700, 760, 770, 890, 910, 920, 940, 960, 1060, 1100]

.. admonition:: Solution

	.. literalinclude:: ../figures/univariate/soy-salt-content.py
	   :language: python

	.. image:: ../figures/univariate/soy-salt-content.png
		:alt: A box plot of the sodium content, in mg per 15 mL serving. The median is at 890, the box runs from 700 to 940, and the whiskers reach 460 and 1100.
		:scale: 58

	The values are sodium contents (the script calls the variable ``salt``). Note that the units of spread are the same as the variable being quantified. The IQR is 240 mg sodium/15 mL serving. The standard deviation (202 mg sodium/15 mL serving), and MAD (193 mg sodium/15 mL serving), are 2 other ways to quantify the spread of the data.  Note that the IQR, for normally distributed data, will only be consistent if you divide the result by 1.349. The ``scale="normal"`` option of ``scipy.stats.iqr`` does this division. Note from the code how the IQR is a *distance* between two points.

	.. code-block:: python

		# The IQR on the scale of the standard deviation and the MAD
		print(f"{(q3 - q1) / 1.349:.0f}")
		# 178

	In this example the three comparable numbers (178, 193 and 202) are mostly in agreement, because there are no major outliers. The MAD and IQR are two robust methods of quantifying spread, while the standard deviation is extremely sensitive to outliers - due to the squaring of residuals about the mean.  You can verify this by replacing one of the values and recalculating the numbers.

.. admonition:: Question

	Give a reason why Statistics Canada reports the median income when reporting income by geographic area. Where would you expect the mean to lie, relative to the median?  Use Statistics Canada's `Table 11-10-0009-01 <https://doi.org/10.25318/1110000901-eng>`_ to look up the median total income of all families in Hamilton. How does it compare to Toronto?  And all of Canada?

.. admonition:: Solution

	We described how easily the :ref:`mean is influenced by unusual data points <univariate-median>`. Take any group of people anywhere in the world, and there will always be a few who earn lots of money (not everyone can be the CEO, especially of a bank!). Also, since no one earns negative income, the distribution piles up at the left, with fewer people on the right. This implies that the mean will lie above the median, since 50% of the histogram area must lie below the median, by definition. Low income earners are also less likely to file tax returns, so they are underrepresented in the data.

	Even though the median is a more fair way of reporting income, and :index:`robust <single: robustness; example>` to unusual earners (many low income earners, very few super-rich), I would prefer if Statistics Canada released a histogram - that would tell a lot more - even just the MAD, or IQR would be informative. It was surprising that Hamilton showed higher median earnings per family than Toronto. In 2023 the median total income of all families was $115,460 in Hamilton, $102,570 in Toronto and $105,370 in all of Canada, and Hamilton's median was the highest of the three in every year from 2000 to 2023. A higher median says only that the middle family in Hamilton earned more: a larger fraction of the families in Toronto earn below Hamilton's median. Without the histograms it is hard to say more.

	Statistics Canada does not count a single person as a family: a census family is a couple, with or without children, or a lone parent with children. The same table reports everyone else separately, as persons not in census families, and their median total income was also higher in Hamilton than in Toronto ($38,750 against $33,440 in 2023). The median total income *per person* with income, also in the table, puts the three areas in the same order.

.. admonition:: Question

	Use the data set on `raw materials <https://openmv.net/info/raw-material-properties>`_.

		- How many variables in the data set?
		- How many observations?
		- The data are properties of a powder. Plot each variable, one at a time, and locate any outliers.

.. admonition:: Solution

	The data set has 36 observations (rows) of 6 variables: three particle sizes and three particle densities. The seventh column is the label of the sample. One value is missing in each size column and 10 values are missing in each density column.

	See the code below that generates the plots.  Outliers were identified by visual inspection of these plots. Recall an outlier is an unusual/interesting point, and a function of the surrounding data. You can use a box plot to locate *preliminary* outliers, but recognize that you are leaving the computer to determine what is unusual. Automated outlier detection systems work moderately well, but there is no substitute (yet!) for visual inspection of the data.

	The same few samples are unusual in more than one variable. The code lists the samples beyond the 1.5 IQR fences of a box plot: ``X54272`` in ``size1``, ``size3`` and ``density3``, ``X12558`` in ``size3`` and ``density2``, and ``X24055`` in ``size3``.

	.. literalinclude:: ../figures/univariate/raw-materials-univariate-checks.py
	   :language: python

	.. code-block:: python

		# The number of missing values in each column
		print(raw.isna().sum().to_dict())
		# {'Sample': 0, 'size1': 1, 'size2': 1, 'size3': 1, 'density1': 10, 'density2': 10, 'density3': 10}

	.. image:: ../figures/univariate/size1.png
		:scale: 45
		:width: 900
		:align: left
		:alt: A plot of the particle size at level 1 against the index of the sample, from 1 to 36. Most values lie between 0.50 and 0.78. Two points are marked and labelled with their sample names: X15468 at 0.84 and X54272 at 0.96.
	.. image:: ../figures/univariate/size2.png
		:scale: 45
		:width: 900
		:align: right
		:alt: A plot of the particle size at level 2 against the index of the sample, from 1 to 36. Most values lie between 2.05 and 2.66. Four points are marked and labelled with their sample names: X12558 at 2.69, X24055 at 2.81, X15468 at 2.85 and X54272 at 2.96.
	.. image:: ../figures/univariate/size3.png
		:scale: 45
		:width: 900
		:align: left
		:alt: A plot of the particle size at level 3 against the index of the sample, from 1 to 36. Most values lie between 4.2 and 5.6. Five points are marked and labelled with their sample names: X61888 at 5.8, X40503 at 6.0, X24055 and X12558 near 6.4, and X54272 at 7.4.
	.. image:: ../figures/univariate/density1.png
		:scale: 45
		:width: 900
		:align: right
		:alt: A plot of the particle density at level 1 against the index of the sample, from 1 to 36. Most values lie between 34.2 and 38.8. Four points are marked and labelled with their sample names: X72736 at 39.6, X56952 at 40.1, X24905 at 41.3 and X12558 at 41.8.
	.. image:: ../figures/univariate/density2.png
		:scale: 45
		:width: 900
		:align: left
		:alt: A plot of the particle density at level 2 against the index of the sample, from 1 to 36. Most values lie between 10.5 and 14.9. Four points are marked and labelled with their sample names: X72736 at 15.5, X56952 at 15.7, X24905 at 16.7 and X12558 at 17.2.
	.. image:: ../figures/univariate/density3.png
		:scale: 45
		:width: 900
		:align: right
		:alt: A plot of the particle density at level 3 against the index of the sample, from 1 to 36. Most values lie between 3.86 and 4.02. Two points are marked and labelled with their sample names: X53925 at 3.78 and X54272 at 4.20.

.. admonition:: Question

	Write a few notes on the purpose of feedback control, and its effect on variability of process quality.

.. admonition:: Solution

	*	Purpose is to keep the process close to a desired set point (or mean).

	*	Sometimes used to maintain the process variability within a desired tolerance limit (or standard deviation).

	*	Lowers the variability of the process outputs (i.e., narrow the distribution) by actually introducing *greater* variability into the process, to counteract external variation in the process inputs. For example, variation from the raw materials, or ambient conditions, such as seasonal temperature are process inputs.

	*	Because feedback control narrows the distribution of the output, the set point can be moved closer to a constraint or specification limit without a higher chance of exceeding it. (In the next section on process monitoring we will learn how to track and quantify this).

.. admonition:: Question

	Use the section on `Historical data <https://climate.weather.gc.ca/index_e.html>`_ from the website of Environment and Climate Change Canada and use the ``Customized Search`` option to obtain data for the ``HAMILTON A`` station from 2000 to 2008. Use the settings as ``Year=2000``, and ``Data interval=Monthly`` and request the data for 2000, then click ``Next year`` to go to 2001 and so on.

		-	For each year from 2000 to 2008, get the total snowfall and the average of the ``Mean temp`` over the whole year (the sums and averages are reported at the bottom of the table).
		-	Plot these 2 variables against time
		-	Now retrieve the long-term averages for these data `from a different section of their website <https://climate.weather.gc.ca/climate_normals/index_e.html>`_ (use the same location, ``HAMILTON A``, and select the 1971 to 2000 normals). Superimpose the long-term average as a horizontal line on your previous plot.
		-	**Note**: the purpose of this exercise is more for you to become comfortable with web-based data retrieval, which is common in most companies.
		-	**Note**: please use any other city for this question if you prefer.

.. admonition:: Solution

	.. Snow:     170.9, 94.1, 138.0, 166.2, 175.8, 218.4, 56.6, 182.4, 243.2,   avg=161.8
	.. MeanTemp: 7.6,   8.8,  8.8,   7.3,   7.7,   8.2,   9.1 , 8.2,  7.7

	These are the data, and the code to plot the results. In most of these nine years the temperature was higher than the average for the prior 3 decades, 1971 to 2000. The snowfall scatters about its long-term average, with no visible trend.

	.. literalinclude:: ../figures/univariate/hamilton-weather-data.py
		:language: python


	.. image:: ../figures/univariate/snowfall-data.png
		:alt: A time-series plot of the snowfall, in cm, in each year from 2000 to 2008, with a horizontal line at 162 cm, the total annual snowfall averaged over 1971 to 2000. The snowfall varies between 57 cm, in 2006, and 243 cm, in 2008. It is above the line in six of the nine years and below it in three.
		:scale: 30

	.. image:: ../figures/univariate/temperature-data.png
		:alt: A time-series plot of the average annual temperature, in degrees Celsius, in each year from 2000 to 2008, with a horizontal line at 7.6, the average over 1971 to 2000. The temperature is above the line in seven of the nine years, and highest, at 9.1, in 2006. It is on the line in 2000 and below it, at 7.3, in 2003.
		:scale: 30

.. admonition:: Question

	Does the number of visits in the `website traffic <https://openmv.net/info/website-traffic>`_ data set follow a normal distribution?  If so, what are the parameters for the distribution?  What is the probability that a day has between 10 and 30 visits to the website?

.. admonition:: Solution

	.. literalinclude:: ../figures/univariate/website-visits-univariate.py
		:language: python

	The above source code was used to generate these plots to answer the question. The data do appear to follow a normal distribution. This means we can calculate the mean and standard deviation from the data.

		-	Mean number of visits = 22 visits
		-	Standard deviation of the number of visits = 8.3 visits
		-	Probability that there are between 10 and 30 visits to the site on a given day: 75.3%. The number of visits is a whole number, and this calculation treats it as a continuous variable.

	The mean and standard deviation are estimates, which adds uncertainty to this probability. With this many observations (214) the added uncertainty is negligible.


.. admonition:: Question

	The ammonia concentration in your wastewater treatment plant is measured every 6 hours. The data for one year are available from the `dataset website <https://openmv.net/info/ammonia>`_.

	#.	Use a visualization plot to hypothesize from which distribution the data might come. Which distribution do you think is most likely? Once you've decided on a distribution, use a qq-plot to test your decision.
	#.	Estimate location and spread statistics assuming the data are from a normal distribution. You can investigate using the ``scipy.stats.norm.fit`` function.
	#.	What if you were told the measured values are not independent. How does it affect your answer?
	#.	What is the probability of having an ammonia concentration greater than 40 mg/L when:

		- you may use only the data (do not use *any* estimated statistics)
		- you use the estimated statistics for the distribution?

		**Note**: Answer this entire question using computer software to calculate values from the normal distribution. But also make sure you can answer the last part of the question by hand, (when given the mean and variance), and using a table of normal distributions.

.. admonition:: Solution

	.. code-block:: python

		from scipy import stats

		ammonia = pd.read_csv(
		    "https://openmv.net/file/ammonia.csv")["Ammonia"]

		# Investigate the histogram first
		fig = ammonia.plot.hist()
		fig.show()

		# Estimate the parameters of the distribution
		mean = ammonia.mean()
		sd = ammonia.std(ddof=1)
		print(f"mean = {mean:.1f}; sd = {sd:.2f}")
		# mean = 36.1; sd = 8.52

		# Fitting a normal distribution gives very similar values
		loc, scale = stats.norm.fit(ammonia)
		print(f"Fitted: mean = {loc:.1f}; sd = {scale:.2f}")
		# Fitted: mean = 36.1; sd = 8.52

		# The q-q plot. Values from a normal distribution with this
		# mean and standard deviation would lie along the line.
		osm, osr = stats.probplot(ammonia, dist="norm", fit=False)
		fig = pd.DataFrame(
		    {"theoretical quantile": osm, "ammonia": osr}
		).plot.scatter(x="theoretical quantile", y="ammonia")
		fig.add_scatter(x=osm, y=mean + sd * osm, mode="lines",
		                name="Normal distribution")
		fig.show()

		level = 40

		# Using only the data to calculate p(Ammonia > level):
		# the fraction of samples greater than the level
		print(f"From the data: {(ammonia > level).mean():.1%}")
		# From the data: 34.4%

		# Using the normal distribution to estimate p(Ammonia > level):
		# calculate a z-value first, then the area above it
		z = (level - mean) / sd
		print(f"Normal distribution: {1 - stats.norm.cdf(z):.1%}")
		# Normal distribution: 32.3%

		# The t-distribution gives the same answer
		dof = len(ammonia) - 1
		print(f"t-distribution: {1 - stats.t.cdf(z, df=dof):.1%}")
		# t-distribution: 32.3%

	#.	When plotting a histogram, it seems that an appropriate distribution might be the normal distribution. A qq-plot shows it is mostly normal, apart from the right hand side tail (upper tail), where the points fall below the line: the largest values are smaller than would be found on the normal distribution.

	#.	Assuming the data are normal, we can calculate the distribution's parameters as :math:`\overline{x} = \hat{\mu} = 36.1` and :math:`s= \hat{\sigma} = 8.52`.

	#.	The estimates of the distribution's parameters (the mean and standard deviation), and the probability in part 4, do not need independence. One way to see this: if I randomly reorder the data, I will still get the same value for the mean and standard deviation. The uncertainty of those estimates does need independence: a confidence interval for the mean would be too narrow for these autocorrelated data.

	#.	The probability of having an ammonia concentration greater than 40 mg/L:

		-	When counting the fraction of the samples greater than 40 mg/L (i.e. we only use the data themselves): **34.4%** (see code)
		-	When using the estimated values of the mean and standard deviation from the normal distribution, we can calculate a :math:`z`-value, then find the area under the normal distribution corresponding to this :math:`z`: **32.3%** (see code)

			*Note*: The mean and variance used to calculate :math:`z` are estimates, which adds uncertainty to this probability. With 1440 values that added uncertainty is negligible: the code shows that the :math:`t`-distribution with :math:`n-1 = 1439` degrees of freedom gives the same answer.

.. admonition:: Question

	We take a large bale of polymer composite from our production line and using good sampling techniques, we take 9 samples from the bale and measure the viscosity in the lab for each sample. These samples are independent estimates of the population (bale) viscosity. We will believe these samples follow a normal distribution (we could confirm this in practice by running tests and verifying that samples from any bale are normally distributed). Here are 9 sampled values: ``23, 19, 17, 18, 24, 26, 21, 14, 18``. Calculate, or answer:

		- The sample average
		- An estimate of the standard deviation
		- What is the distribution of the sample average, :math:`\overline{x}`? What are the parameters of that distribution?

	              *Additional information*: I use a group of samples and calculate the mean, :math:`\overline{x}`, then I take another group of samples and calculate another :math:`\overline{x}`, and so on. Those values of :math:`\overline{x}` are not going to be the same, but they should be similar. In other words, the :math:`\overline{x}` also has a distribution. So this question asks what that distribution is, and what its parameters are.

		- Construct an interval, symbolically, from a procedure that contains the population mean of the viscosity in 95% of repeated samples.

			*Additional information*: To answer this part, you should move everything to :math:`z`-coordinates first. Then you need to find the points :math:`-c` and :math:`+c` in the following diagram that mark the boundary for a 95% of the total area under the distribution. This region gives the interval for the population mean of the viscosity, :math:`\mu`. Write your answer in form: :math:`\text{LB} < \mu < \text{UB}`.

			.. image:: ../figures/univariate/show-confidence-interval.png
				:alt: The bell-shaped curve of a distribution, p(z) against z, with a peak of 0.40 at its centre. Two vertical lines stand at equal distances on either side of the centre, marked -c and +c on the axis, and the area under the curve between the two lines is shaded.
				:scale: 45
				:width: 900

		- Now assume that for some hypothetical reason we know the standard deviation of the bale's viscosity is :math:`\sigma=3.5` units, calculate the population mean's interval numerically.

			*Additional information*: In this part you are just finding the values of :math:`\text{LB}` and :math:`\text{UB}`

.. admonition:: Solution

	.. code-block:: python

		viscosity = np.array([23, 19, 17, 18, 24, 26, 21, 14, 18])
		n = len(viscosity)

		# Mean and standard deviation
		x_avg = viscosity.mean()
		x_sd = viscosity.std(ddof=1)
		print(f"Average = {x_avg:.0f}; standard deviation = {x_sd:.2f}")
		# Average = 20; standard deviation = 3.81

		c_n = stats.norm.ppf(1 - 0.05 / 2)
		print(f"c_n = {c_n:.6f}")
		# c_n = 1.959964

		# Assume we know sigma:
		sigma = 3.5
		LB = x_avg - c_n * sigma / np.sqrt(n)
		UB = x_avg + c_n * sigma / np.sqrt(n)
		print(f"From {LB:.1f} to {UB:.1f}")
		# From 17.7 to 22.3

	-	Sample average = 20
	-	Sample standard deviation = 3.81
	-	Because the samples are independent and normally distributed, the mean, :math:`\overline{x} \sim \mathcal{N}\left(\mu, \sigma^2/n\right)`. For samples from other distributions this holds approximately, by the central limit theorem.
	-	The z-value for :math:`\overline{x}` can be constructed as :math:`z = \dfrac{\overline{x} - \mu}{\sigma/\sqrt{n}}`. The 95% confidence interval for :math:`\mu` is given below, where :math:`c_n` is found from the normal distribution: ``scipy.stats.norm.ppf(0.975) = 1.959964``, approximately 1.96.

	.. math::
		\begin{array}{rcccl}
			  - c_n                                              &\leq& \displaystyle \frac{\overline{x} - \mu}{\sigma/\sqrt{n}} &\leq &  +c_n\\
			\overline{x}  - c_n \dfrac{\sigma}{\sqrt{n}}              &\leq&  \mu                                                &\leq& \overline{x}  + c_n\dfrac{\sigma}{\sqrt{n}} \\
			  \text{LB}                                          &\leq&  \mu                                                 &\leq& \text{UB}
		\end{array}

	-	The 95% confidence interval for :math:`\mu` is from 17.7 to 22.3.

.. admonition:: Question

	You are responsible for the quality of maple syrup produced at your plant. Historical data show that the standard deviation of the syrup viscosity is 40 cP. How many lab samples of syrup must you measure so that an estimate of the syrup's long-term average viscosity is inside a **range** of 60 cP, 95% of the time? This question is like the previous one: except this time you are given the range of the interval :math:`\text{UB}\,-\,\text{LB}`, and you need to find :math:`n`.

.. admonition:: Solution

	We can write the range symbolically as:

	.. math::

		\text{LB} &= \overline{x} - c_n \dfrac{\sigma}{\sqrt{n}} \\
		\text{UB} &= \overline{x} + c_n \dfrac{\sigma}{\sqrt{n}}

	Subtracting and setting equal to 60 cP:

	.. math::

		\text{UB} - \text{LB} &= 60 = 2 c_n \cdot \dfrac{\sigma}{\sqrt{n}} \\
		n &= \left( \dfrac{(2)(1.96)(40)}{60}\right)^2 \\
		n &\approx 7 \text{~samples}

.. admonition:: Question

	Your manager is asking for the average viscosity of a product that you produce in a batch process. Recorded below are the 12 most recent values, taken from consecutive batches. State any assumptions, and clearly show the calculations which are required to estimate a 95% confidence interval for the mean. Interpret that confidence interval for your manager, who is not sure what a confidence interval is.

	.. math::
		\text{Raw data:} &\qquad [13.7,\, 14.9,\, 15.7,\, 16.1,\, 14.7,\, 15.2,\, 13.9,\, 13.9,\, 15.0,\, 13.0,\, 16.7,\, 13.2] \\
		\text{Mean:} &\qquad 14.67 \\
		\text{Standard deviation:} &\qquad 1.16

	Ensure you can also complete the question by hand, using statistical tables.

.. admonition:: Solution

	The confidence interval for a mean requires the assumption that the individual numbers are taken from a normal distribution, and they are sampled independently (no sample has an effect on the others). Under these assumptions we can calculate a :math:`z`-value for the sampled mean, :math:`\overline{x}`, and construct upper and lower bounds reflecting the probability of sampling that :math:`z`-value.

	.. math::
		\begin{array}{rcccl}
		-c_n &\leq& \dfrac{\overline{x} - \mu}{\sigma/\sqrt{n}} &\leq& c_n \\
		\end{array}

	Since we don't know the value of :math:`\sigma`, we use the sampled value, :math:`s=1.16`. But this means our :math:`z`-value is no longer normally distributed, rather it is :math:`t`-distributed. The limits, :math:`\pm c_t` that contain 95% of the area under the :math:`t`-distribution, with 11 degrees of freedom, are 2.20 (or any close approximation from the tables provided). From this we get the confidence interval:

	.. math::
		\begin{array}{rcccl}
			-c_t &\leq& \dfrac{\overline{x} - \mu}{s / \sqrt{n}} &\leq& c_t \\
			14.67 - \dfrac{2.20 \times 1.16}{\sqrt{12}} &\leq& \mu &\leq& 14.67 + \dfrac{2.20 \times 1.16}{\sqrt{12}} \\
			13.93 &\leq& \mu &\leq& 15.41
		\end{array}

	This confidence interval means that we have 95% confidence that the true average viscosity lies within these bounds. If we took 100 groups of 12 samples, then the limits calculated from 95 of those groups are expected to contain the true mean. It is **incorrect** to say that there is 95% probability the true mean lies within these bounds; the true mean is fixed, there is no probability associated with it.

.. admonition:: Question

	A new wastewater treatment plant is being commissioned and part of the commissioning report requires a statement of the confidence interval of the `biochemical oxygen demand (BOD) <https://en.wikipedia.org/wiki/Biochemical_oxygen_demand>`_. How many samples must you send to the lab to be sure the true BOD is within a range of 2 mg/L, centered about the sample average?  If there isn't enough information given here, specify your own numbers and assumptions and work with them to answer the question.

.. admonition:: Solution

	The objective is to calculate :math:`n`, the number of samples. Let :math:`\overline{x}` be the average of these :math:`n` samples, and this average will be distributed according to the normal distribution with mean and standard deviation as shown below, if the samples are taken independently (which may not be possible in practice!):

	.. math::
		z = \dfrac{\overline{x}_{\text{BOD}} - \mu_{\text{BOD}}}{\sigma_{\text{BOD}}/\sqrt{n}}

	The value of :math:`z` lies between :math:`-c_n` and :math:`+c_n` with 95% probability, which rearranges to the confidence interval for :math:`\mu_{\text{BOD}}`:

	.. math::

			\begin{array}{rcccl}
			  - c_n                                                                  &\leq& \dfrac{\overline{x}_{\text{BOD}} - \mu_{\text{BOD}}}{\sigma_{\text{BOD}}/\sqrt{n}}    &\leq&  +c_n \\
			\overline{x}_{\text{BOD}}  - c_n \dfrac{\sigma_{\text{BOD}}}{\sqrt{n}}   &\leq& \mu_{\text{BOD}}                                                                      &\leq& \overline{x}_{\text{BOD}}  + c_n\dfrac{\sigma_{\text{BOD}}}{\sqrt{n}} \\
			  \text{LB}                                                              &\leq& \mu_{\text{BOD}}                                                                      &\leq& \text{UB}
			\end{array}

	At this point all we know is that UB - LB = 2 mg/L. These are the rest of the assumptions we have to make:

		- assume a standard deviation of :math:`\hat{\sigma}_{\text{BOD}}` = 4 mg/L
		- use 95% confidence intervals
		- assume we know the population standard deviation, so we use the normal distribution to calculate :math:`c_n` as ``scipy.stats.norm.ppf(1-0.05/2)``.

	Solving for :math:`n` at these values gives: :math:`n = \left(\dfrac{2(1.96)(\hat{\sigma}_{\text{BOD}})}{2}\right)^2 = (1.96 \times 4)^2 \sim 62`. This large number of samples makes sense: compare the range (2 mg/L) to the standard deviation of 4 mg/L: you have to take a large number of samples to get your precision up when you have so much noise in your signal.


.. admonition:: Question

	A question like this one was posed at the start of this chapter: `here are the yields from a batch bioreactor system <https://openmv.net/info/batch-yields>`_  for the last 3 years (300 data points; we run a new batch about every 3 to 4 days).

	#.	What sort of distribution do the yield data have?
	#.	A recorded yield value was less than 60%, what are the chances of that occurring?  Express your answer as: *there's a 1 in n chance* of it occurring.
	#.	Which assumptions do you have to make for the second part of this question?

	.. From assignment 2, 2011

.. admonition:: Solution

	#.	Assume the 300 data points represent an entire population. Plot a qq-plot of the data:

		.. image:: ../figures/univariate/batch-yields-qqplot.png
			:alt: A quantile-quantile plot of the batch yields, in percent, against the quantiles of the normal distribution, with a straight reference line and a dashed 95% pointwise envelope. The points follow the line, from a yield of about 62% to about 99%.
			:scale: 48
			:align: center

		The data appear to follow a normal distribution, based on the visual test of this qq-plot.

	#.	We need to find the probability that the yield, :math:`Y`, is less than or equal to 60, stated as :math:`P(Y\le 60)`. If we assume :math:`Y \sim \mathcal{N}(\mu,\sigma^{2})` then we first need to find the :math:`z`-value bound corresponding to 60, and then find the probability of finding values below, or equal to that bound.

		.. math::

			z_\text{bound} = \frac{y-\mu}{\sigma} = \frac{60-80.353}{6.597} = -3.085

		In this data set of 300 numbers there are zero entries below this limit. But using the distribution's fit, we can calculate the probability as ``scipy.stats.norm.cdf(-3.085)``, which is :math:`\approx 0.001`. This is equivalent to saying that there is a *1 in 1000 chance* of achieving a yield less than 60\%.

	#.	We only had to assume the data are normally distributed - we did not need the data to be independent - in order to use the estimated parameters from the distribution to calculate the probability.

		.. code-block:: python

			yields = pd.read_csv(
			    "https://openmv.net/file/batch-yields.csv")["Yield"]

			# The 300 values are taken as the whole population, so the
			# standard deviation divides by N (ddof=0), not by N - 1
			mean = yields.mean()
			sd = yields.std(ddof=0)
			print(f"mean = {mean:.3f}; sd = {sd:.3f}")
			# mean = 80.353; sd = 6.597

			# The q-q plot. Values from a normal distribution with this
			# mean and standard deviation would lie along the line.
			osm, osr = stats.probplot(yields, dist="norm", fit=False)
			fig = pd.DataFrame(
			    {"theoretical quantile": osm, "yield": osr}
			).plot.scatter(x="theoretical quantile", y="yield")
			fig.add_scatter(x=osm, y=mean + sd * osm, mode="lines",
			                name="Normal distribution")
			fig.show()

			print(f"Yields below 60: {(yields < 60).sum()}")
			# Yields below 60: 0

			# Assuming a normal distribution, the probability of a
			# yield below 60
			z = (60 - mean) / sd
			p = stats.norm.cdf(z)
			print(f"z = {z:.3f}; p = {p:.3f}")
			# z = -3.085; p = 0.001

.. admonition:: Question

    One aspect of your job responsibility is to reduce energy consumption on the plant floor. You ask the electrical supplier for the energy requirements (W.h) for running a particular light fixture for 24 hours. They won't give you the raw data, only their histogram when they tested randomly selected bulbs (see the data and code below).

	.. code-block:: python

		centres = np.array([4025, 4075, 4125, 4175,
		                    4225, 4275, 4325, 4375])
		counts = np.array([4, 19, 14, 5, 4, 1, 2, 1])

		fig = pd.Series(counts, index=centres).plot.bar()
		fig.update_layout(
		    xaxis_title_text="Energy required over 24 hours (W.h)",
		    yaxis_title_text="Number of bulbs (N=50)",
		    showlegend=False,
		)
		fig.show()

	.. image:: ../figures/univariate/bulb-energy-barplot.png
		:align: center
		:scale: 50
		:width: 900px
		:alt: A bar plot of the number of bulbs, 50 in total, against the energy required over 24 hours, in W.h, in eight bins. The counts are 4 at 4025, 19 at 4075, 14 at 4125, 5 at 4175, 4 at 4225, 1 at 4275, 2 at 4325 and 1 at 4375 W.h.

	- Calculate an estimate of the mean and standard deviation, even though you don't have the original data.
	- What is the 95% confidence interval for the mean? State and test any assumptions you need to make.

.. admonition:: Solution

	-   The mean and standard deviation can be estimated as shown in the code below. The estimates are: the mean energy usage is **4127 W.hours**, and the standard deviation is **79 W.hours**. This corresponds very closely to the raw data I used to generate this question (mean of actual data = 4125, sd of actual data = 77.2).

	    .. literalinclude:: ../figures/univariate/bulb-energy-barplot.py
	       :language: python

	-   The data are not normally distributed: there is a heavy tail to the right hand side. Why does that matter?  To create the confidence interval we have to use an estimate of the standard deviation, and then use the :math:`t`-distribution to estimate the confidence interval bounds. The :math:`t`-distribution is exact when the raw data come from a normal distribution and approximate otherwise. The approximation improves as :math:`n` grows, because the sample mean becomes more nearly normal, and it is adequate here with :math:`n = 50` and this amount of skew. We also assume the bulbs were tested independently.

	    We use the :math:`t`-distribution with 2.5% of the area in each tail, with 50 - 1 = 49 degrees of freedom. ``scipy.stats.t.ppf(0.025, df=49)`` gives :math:`-c_t = -2.009575`. Using our estimates of :math:`s=79` and :math:`\overline{x} = 4127`

	    .. math::

	        \begin{array}{rcccl}
	    		  - c_t                                              &\leq& \displaystyle \frac{\overline{x} - \mu}{s/\sqrt{n}} &\leq &  +c_t\\
	    		\overline{x}  - c_t \dfrac{s}{\sqrt{n}}                   &\leq&  \mu                                                 &\leq& \overline{x}  + c_t\dfrac{s}{\sqrt{n}} \\
	    		4127 - 2.01 \times \dfrac{79}{\sqrt{50}}              &\leq&  \mu                                                 &\leq& 4127 + 2.01 \times \dfrac{79}{\sqrt{50}}\\
	    		4105                                                 &\leq&  \mu                                                 &\leq& 4149
	    	\end{array}

	    .. code-block:: python

	        c_t = stats.t.ppf(0.975, df=N - 1)
	        half_width = c_t * sd / np.sqrt(N)
	        print(f"From {mean - half_width:.0f} to {mean + half_width:.0f}")
	        # From 4105 to 4149

	    Look at this answer and compare it to the original histogram; does it make sense to you?

.. admonition:: Question

    The confidence interval for the population mean takes one of two forms below, depending on whether we know the variance or not. At the 90% confidence level, for a sample size of 13, compare and comment on the upper and lower bounds for the two cases. Assume that :math:`s = \sigma = 3.72`.

	.. math::

		\begin{array}{rcccl}
			  - c_n &\leq& \displaystyle \frac{\overline{x} - \mu}{\sigma/\sqrt{n}}  &\leq &  c_n\\ \\
			  - c_t &\leq& \displaystyle \frac{\overline{x} - \mu}{s/\sqrt{n}}  &\leq &  c_t
		\end{array}

.. admonition:: Solution

	This question aims for you to prove to yourself that the :math:`t`-distribution is **wider (more broad)** than the normal distribution. The 90% region spanned by the :math:`t`-distribution with 12 degrees of freedom has upper and lower limits at ``scipy.stats.t.ppf((1-0.9)/2, df=12)``, i.e. from **-1.782** to **1.782**. The equivalent 90% region spanned by the normal distribution is ``scipy.stats.norm.ppf((1-0.9)/2)``, spanning from **z=-1.64** to **z=1.64**. Everything else in the center of the 2 inequalities is the same, so we only need to compare :math:`c_t` and :math:`c_n`.


.. admonition:: Question

	.. _univariate-CO2-question:

    A major aim of many engineers is/will be to reduce the carbon footprint of their company's high-profile products. Next week your boss wants you to evaluate a new raw material that requires 2.6 :math:`\dfrac{\text{kg CO}_2}{\text{kg product}}` less than the current material, but the final product's brittleness must be the same as achieved with the current raw material. This is a large reduction in :math:`\text{CO}_2`, given your current production capacity of 51,700 kg of product per year. Manpower and physical constraints prevent you from running a randomized test; you don't have a suitable database of historical data either.

    One idea you come up with is to use to your advantage the fact that your production line has three parallel reactors, TK104, TK105, and TK107. They were installed at the same time, they have the same geometry, the same instrumentation, *etc*; you have pretty much thought about every factor that might vary between them, and are confident the 3 reactors are identical. Typical production schedules split the raw material between the 3 reactors. Data `on the website <https://openmv.net/info/brittleness-index>`_ contain the brittleness values from the three reactors for the past few runs on the current raw material.

	#.	Which two reactors would you pick to run your comparative trial on next week?

	#.	Repeat your calculations assuming pairing.

.. admonition:: Solution

		The purpose of this question is to compare two systems. There are two ways: either compare one group to another group, or to have paired tests. We could consider this a paired test, because the material is run in both reactors at the same conditions. In this answer we compare reactor I to reactor J as groups. Our answer will be to run experiments in the reactors that show the smallest difference.

	.. note:: This question also has missing data, which pandas reads as ``NaN``. Most real data sets that you deal with will have missing data and the questions will expect to deal with them. For example, the degrees of freedom will be reduced because of the missing data. Use this solution to see how to write code that deals with missing values.

	We can start by looking at the data. A box plot is a reasonable way to compare both the location and spread of the brittleness values from each reactor.

	.. image:: ../figures/univariate/brittleness-boxplot.png
	    :alt: Three box plots of the brittleness index, one for each reactor. For TK104 the median is about 425, the box runs from 370 to 480 and the whiskers from 254 to 544, with one outlier near 190 and one near 700. For TK105 the median is 460, the box runs from 370 to 550 and the whiskers from 223 to 709. For TK107 the median is about 480, the box runs from 425 to 550 and the whiskers from 240 to 733.
	    :align: center
	    :scale: 50

	The standard way to test for differences between two groups of samples is given by equation :eq:`zvalue-for-difference` - it is derived as coming from the normal distribution with mean of :math:`\mu_B - \mu_A` and the standard deviation as shown in the denominator.

	.. math::
	    z = \frac{(\overline{x}_B - \overline{x}_A) - (\mu_B - \mu_A)}{\sqrt{\sigma^2 \left(\displaystyle \frac{1}{n_A} + \frac{1}{n_B}\right)}}

	Assuming the two *population* means are identical, the :math:`z`-value is the observed difference between the two sample means, in units of its standard deviation. A :math:`z`-value around zero is consistent with that assumption; a :math:`z`-value far from zero, in either direction, is evidence against it.

	So we can calculate the :math:`z`-value, and the corresponding probability for each pair of reactor differences using the code below.

	But the next problem we face is that we don't know the value of :math:`\sigma`. We can estimate it however, by pooling the variances of the two groups. Strictly speaking we should do a check for comparable variances before pooling them - described :ref:`in a previous section <univariate_pooled_variance>`.

	When we use the pooled variance now, then the assumption that the :math:`z`-value follows the normal distribution is not correct anymore; it follows the :math:`t`-distribution, with the pooled number of degrees of freedom. Once we have the :math:`z`-value we can calculate the probability of a :math:`z`-value at least that far from zero, in either direction: the area in the two tails of the :math:`t`-distribution. This tail area is the chance of seeing a difference at least as large as ours if the two reactors really had the same mean.

	We can also expand the :math:`z` value into a confidence interval at a given confidence level. We do this in the code at the 95% level (see ``LB`` and ``UB`` terms).

	    -   :math:`\mu_{105} - \mu_{104}`: :math:`z` = 1.25; tail area: 22%; CI: :math:`-31.4 \leq \mu_{105} - \mu_{104} \leq 134`
	    -   :math:`\mu_{107} - \mu_{104}`: :math:`z` = 1.41; tail area: 17%; CI: :math:`-21.4 \leq \mu_{107} - \mu_{104} \leq 120`
	    -   :math:`\mu_{107} - \mu_{105}`: :math:`z` = -0.0533; tail area: 96%; CI: :math:`-81.8 \leq \mu_{107} - \mu_{105} \leq 77.6`

	All three confidence intervals span zero, so these data do not show a difference between any two of the reactors at the 95% level. The width of each interval shows how large a difference the data cannot rule out. **Reactors TK105 and TK107 have the smallest difference between their means.** Contrast this to using a hypothesis test. A hypothesis test just tells you  "yes" or "no"; a confidence interval also shows the size of the difference.

	A full solution to this question reports the :math:`z`-values and their tail areas.

	.. code-block:: python

		brittle = pd.read_csv(
		    "https://openmv.net/file/brittleness-index.csv")

		fig = brittle.plot.box()
		fig.update_layout(yaxis_title_text="Brittleness index",
		                  showlegend=False)
		fig.show()


		def group_difference(group_a, group_b):
		    """z-value, tail area and 95% interval for the difference in means.

		    The groups have different numbers of measurements, and
		    missing values, so each one is cleaned separately.
		    """
		    a = group_a.dropna()
		    b = group_b.dropna()
		    dof = len(a) - 1 + len(b) - 1
		    var_pooled = ((len(a) - 1) * a.var(ddof=1)
		                  + (len(b) - 1) * b.var(ddof=1)) / dof
		    spread = np.sqrt(var_pooled * (1 / len(a) + 1 / len(b)))
		    difference = b.mean() - a.mean()
		    z = difference / spread
		    # The area in both tails, beyond -|z| and beyond +|z|
		    p = 2 * stats.t.cdf(-abs(z), df=dof)
		    c_t = stats.t.ppf(0.975, df=dof)
		    LB = difference - c_t * spread
		    UB = difference + c_t * spread
		    return z, p, LB, UB


		pairs = (("TK104", "TK105"), ("TK104", "TK107"),
		         ("TK105", "TK107"))
		for first, second in pairs:
		    z, p, LB, UB = group_difference(brittle[first],
		                                    brittle[second])
		    print(f"{second} - {first}: z = {z:.3g}; "
		          f"tail area = {p:.0%}; {LB:.3g} to {UB:.3g}")
		# TK105 - TK104: z = 1.25; tail area = 22%; -31.4 to 134
		# TK107 - TK104: z = 1.41; tail area = 17%; -21.4 to 120
		# TK107 - TK105: z = -0.0533; tail area = 96%; -81.8 to 77.6

	**Using a paired test**

	Pairing assumes that each reactor was run with the same material, except that the material was split into thirds: one third for each reactor. As described in the :ref:`section on paired tests <univariate_paired_tests>` we rely on calculating the difference in brittleness, then calculating the :math:`z`-value of the average difference. Contrast this to the unpaired tests, where we calculated the difference of the averages.

	The code below shows how the paired differences are evaluated for each of the 3 combinations. As in the unpaired test, the mean difference between TK105 and TK107 is the closest to zero. However the paired test shows much more clearly how different tanks TK104 and TK105 are, and especially TK104 and TK107.

	The two criteria point to different pairs of reactors. TK105 and TK107 have the smallest average offset, but their differences vary the most from run to run (:math:`s_w = 87.4`). TK104 and TK107 differ by a steady amount (:math:`s_w = 21.8`), so a trial on that pair, analysed as a paired comparison with the usual offset subtracted, would detect a smaller change in brittleness. Which pair to pick depends on how next week's trial will be analysed.

	In the case of TK104 and TK105 the difference might seem surprising - take a look back at the box plots and how much they overlap.  However a paired test cannot be judged by a box plot, because it looks at the case-by-case difference, not the overall between group difference. A better plot with which to confirm the really large :math:`z`-value for the TK104 and TK107 difference is the plot of the differences.

	.. code-block:: python

		# A difference is missing when either of its two values is
		# missing, so only the runs made in both reactors are paired
		differences = pd.DataFrame({
		    f"{second} - {first}": brittle[second] - brittle[first]
		    for first, second in pairs
		})
		fig = differences.plot.line(markers=True)
		fig.update_layout(xaxis_title_text="Run",
		                  yaxis_title_text="Paired difference")
		fig.show()

		for name, w in differences.items():
		    w = w.dropna()
		    n = len(w)
		    spread = w.std(ddof=1) / np.sqrt(n)
		    z = w.mean() / spread
		    c_t = stats.t.ppf(0.975, df=n - 1)
		    LB = w.mean() - c_t * spread
		    UB = w.mean() + c_t * spread
		    print(f"{name}: s_w = {w.std(ddof=1):.3g}; z = {z:.3g}; "
		          f"dof = {n - 1}; {LB:.3g} to {UB:.3g}")
		# TK105 - TK104: s_w = 79; z = 2.64; dof = 17; 9.81 to 88.4
		# TK107 - TK104: s_w = 21.8; z = 12; dof = 19; 48.3 to 68.7
		# TK107 - TK105: s_w = 87.4; z = -0.33; dof = 20; -46.1 to 33.5

	The confidence intervals are:

	.. math::

			\begin{array}{rcccl}
			  9.81  &\leq& \mu_{105 - 104}    &\leq&  88.4 \\
			  48.3  &\leq& \mu_{107 - 104}    &\leq&  68.7 \\
			  -46.1  &\leq& \mu_{107 - 105}    &\leq&  33.5 \\
			\end{array}

	Also look at how the reduction in degrees of freedom affects this test, and contrast the results to those from the unpaired test.

.. admonition:: Question

	Use the `website traffic data <https://openmv.net/info/website-traffic>`_ from the dataset website:

	- Write down, symbolically, the z-value for the difference in average visits on a Friday and Saturday.
	- Estimate a suitable value for the variance and justify your choice.
	- What is the probability of obtaining a z-value of this magnitude or smaller?  Would you say the difference is significant?
	- Pick any other 2 days that you would find interesting to compare and repeat your analysis.

	.. image:: ../figures/univariate/Website-traffic-TS.png
	    :alt: A time-series plot of the number of visits to the website on each day from 1 June to the end of December. The visits vary between about 3 and 48 in a day.
	    :align: center
	    :width: 900
	    :scale: 70

.. admonition:: Solution

	-   Let our variable of interest be the difference between the average of the 2 groups: :math:`\overline{x}_{\text{Fri}} - \overline{x}_{\text{Sat}}`. This variable will be distributed normally (see the :ref:`section on testing for differences <univariate-group-to-group-differences-no-reference-set>`) according to :math:`\overline{x}_{\text{Fri}} - \overline{x}_{\text{Sat}} \sim \mathcal{N}\left(\mu_{\text{Fri}}-\mu_{\text{Sat}}, \sigma^2_{\text{diff}}\right)`. So the z-value for this variable is: :math:`z = \dfrac{(\overline{x}_{\text{Fri}} - \overline{x}_{\text{Sat}}) - (\mu_{\text{Fri}}-\mu_{\text{Sat}}) }{\sigma_{\text{diff}}}`

	-   The variance of the difference, :math:`\sigma^2_{\text{diff}} = \sigma^2\left(\dfrac{1}{n_{\text{Fri}}} + \dfrac{1}{n_{\text{Sat}}} \right)`, where :math:`\sigma^2` is the variance of the number of visits to the website on Friday and Saturday. Since we don't know that value, we can estimate it from pooling the 2 variances of each group. We should calculate first that these variances are comparable (they are; but you :ref:`should confirm this yourself <univariate_pooled_variance>`).

	.. math::
	   \sigma^2 \approx s_P^2 &= \frac{(n_{\text{Fri}} -1) s_{\text{Fri}}^2 + (n_{\text{Sat}}-1)s_{\text{Sat}}^2}{n_{\text{Fri}} - 1 + n_{\text{Sat}} - 1} \\
	      &= \frac{29 \times 45.56 + 29 \times 48.62}{58} \\
	      &= 47.09

	-   The z-value calculated from this pooled variance is:

	    .. math::

	        z = \dfrac{20.77 - 15.27}{\sqrt{47.09 \left(\dfrac{1}{30} + \dfrac{1}{30} \right)}} = 3.1

	    But since we used an estimated variance, we cannot say that :math:`z` comes from the normal distribution anymore. It now follows the :math:`t`-distribution with 58 degrees of freedom (which is still comparable to the normal distribution - see :ref:`this question <univariate-t-vs-normal-question>`). The corresponding probability that :math:`z<3.1` is 99.85%, using the :math:`t`-distribution with 58 degrees of freedom. If the two days had the same mean, a :math:`z`-value this large or larger would occur in only 0.15% of cases, so the data are strong evidence of a real difference between Fridays and Saturdays.

	-   The code below also calculates the z-value for every pair of days, with the
	    ``group_difference`` function from the solution to the
	    :ref:`brittleness question <univariate-CO2-question>`. Each printed value is for the day at
	    the top of its column minus the day at the start of its row. The largest difference is
	    between Saturday and Wednesday, and the smallest difference is between Monday and Tuesday.

	.. code-block:: python

		website = pd.read_csv(
		    "https://openmv.net/file/website-traffic.csv")
		by_day = {day: rows["Visits"]
		          for day, rows in website.groupby("DayOfWeek")}
		fri, sat = by_day["Friday"], by_day["Saturday"]

		# Look at a box plot of the data from Friday and Saturday
		fig = pd.DataFrame({"Friday": fri.to_numpy(),
		                    "Saturday": sat.to_numpy()}).plot.box()
		fig.update_layout(yaxis_title_text="Number of visits",
		                  showlegend=False)
		fig.show()

		n_fri, n_sat = len(fri), len(sat)
		print(f"Friday: n = {n_fri}; mean = {fri.mean():.2f}; "
		      f"variance = {fri.var(ddof=1):.2f}")
		# Friday: n = 30; mean = 20.77; variance = 45.56
		print(f"Saturday: n = {n_sat}; mean = {sat.mean():.2f}; "
		      f"variance = {sat.var(ddof=1):.2f}")
		# Saturday: n = 30; mean = 15.27; variance = 48.62

		dof = n_fri - 1 + n_sat - 1
		var_pooled = ((n_fri - 1) * fri.var(ddof=1)
		              + (n_sat - 1) * sat.var(ddof=1)) / dof
		z = (fri.mean() - sat.mean()) / np.sqrt(
		    var_pooled * (1 / n_fri + 1 / n_sat))
		print(f"Pooled variance = {var_pooled:.2f}; z = {z:.1f}; "
		      f"probability = {stats.t.cdf(z, df=dof):.2%}")
		# Pooled variance = 47.09; z = 3.1; probability = 99.85%

		# The z-value for every pair of days: the day at the top of
		# the column minus the day at the start of the row
		days = ["Monday", "Tuesday", "Wednesday", "Thursday",
		        "Friday", "Saturday", "Sunday"]
		print("   ", " ".join(f"{day[:3]:>5}" for day in days[:-1]))
		for i, day in enumerate(days[1:], start=1):
		    z_row = [group_difference(by_day[day], by_day[other])[0]
		             for other in days[:i]]
		    print(day[:3], " ".join(f"{z:5.2f}" for z in z_row))
		#       Mon   Tue   Wed   Thu   Fri   Sat
		# Tue -0.23
		# Wed -0.74 -0.50
		# Thu  0.85  1.07  1.59
		# Fri  2.50  2.68  3.25  1.62
		# Sat  5.43  5.55  6.15  4.58  3.10
		# Sun  3.99  4.14  4.70  3.17  1.69 -1.26

.. admonition:: Question

	You plan to run a series of 22 experiments to measure the economic advantage, if any, of switching to a corn-based raw material, rather than using your current sugar-based material. You can only run one experiment per day, and there is a high cost to change between raw material dispensing systems. Describe two important precautions you would implement when running these experiments, so you can be certain your results will be accurate.

.. admonition:: Solution

	Some important precautions one has to take are:

	#.	Keep all disturbance factors as constant as possible: e.g. use the same staff for all experiments (*Corn* and *Sugar*), keep other variables on the process as constant as possible.

	#.	Randomize the **order** of the experiments, despite the cost, to obtain independent experimental measurements. For example, if you cannot use the same staff for all experiments, then the experiment order must be randomized. Do not, for example, use group A staff to run the *Corn* experiments and group B staff to run the *Sugar* experiments.

		Randomization is expensive and inconvenient, but is the insurance we pay to ensure the results are not confounded by unmeasured disturbances.

	#.	Use representative lots of corn- and sugar-based materials. You don't want to run all your experiments on one batch of corn or sugar. What if the batch of corn-based material was unusual in some way and showed no difference, when really there is a long-term difference? Or the opposite could have occurred as well.

.. admonition:: Question

    There are two analytical techniques for measuring `biochemical oxygen demand (BOD) <https://en.wikipedia.org/wiki/Biochemical_oxygen_demand>`_. You wish to evaluate the two testing procedures, so that you can select the test which has lower cost, and fastest turn-around time, but without a compromise in accuracy. The table contains the results of each test: each of the 11 samples was split in half, and one half was measured by each method.

	#.	Is there a *statistically* significant systematic difference between the results of the two methods?
	#.	Review the raw data and answer whether the difference matters in practice.

	=============== =================
	Dilution method Manometric method
	=============== =================
	11              25
	26              3
	18              27
	16              30
	20              33
	12              16
	8               28
	26              27
	12              12
	17              32
	14              16
	=============== =================

.. admonition:: Solution

	The temptation is to jump into the code and calculate the :math:`t`-values and averages differences (:math:`\overline{x}_D = 16.4`, and :math:`\overline{x}_M = 22.6`). But start with a plot of the data, specifically a plot of the differences between the two methods. The immediate problem you see is that the average difference of 6.3 between the methods is strongly influenced by a single observation (the second one). In 9 of the 11 samples the dilution method gave the smaller result.

	.. literalinclude:: ../figures/univariate/BOD-comparison.py
	    :language: python

	.. image:: ../figures/univariate/BOD-comparison-plot.png
	    :alt: A plot of the difference between the two methods, dilution minus manometric, against the sample number, for 11 samples, with a horizontal line at zero. Ten of the differences lie between -20 and 0. The difference of sample 2 is 23, and its point is drawn in another colour.
	    :align: center
	    :scale: 60

	Now let's look at the analytical answer. Each sample was split in half and measured by both methods, so the two columns are not independent groups, and the :ref:`paired test <univariate_paired_tests>` applies. It works with the 11 differences, :math:`w_i`: the dilution result minus the manometric result of sample :math:`i`, as plotted. The differences are assumed to be independent and normally distributed.

	.. code-block:: python

		w_all = bod["Difference"]
		print(f"Dilution is smaller in {(w_all < 0).sum()} of "
		      f"{len(w_all)} samples")
		# Dilution is smaller in 9 of 11 samples

		# The second sample has index 1
		for label, w in (("All 11 samples", w_all),
		                 ("Without sample 2", w_all.drop(1))):
		    n = len(w)
		    s_w = w.std(ddof=1)
		    spread = s_w / np.sqrt(n)
		    z = w.mean() / spread
		    # The area in both tails, beyond -|z| and beyond +|z|
		    p = 2 * stats.t.cdf(-abs(z), df=n - 1)
		    c_t = stats.t.ppf(0.975, df=n - 1)
		    LB = w.mean() - c_t * spread
		    UB = w.mean() + c_t * spread
		    print(f"{label}: w_avg = {w.mean():.2f}; s_w = {s_w:.2f}; "
		          f"z = {z:.2f}; tail area = {p:.1%}; "
		          f"{LB:.1f} to {UB:.1f}")
		# All 11 samples: w_avg = -6.27; s_w = 11.77; z = -1.77; tail area = 10.7%; -14.2 to 1.6
		# Without sample 2: w_avg = -9.20; s_w = 7.00; z = -4.15; tail area = 0.2%; -14.2 to -4.2

	With all 11 samples, :math:`\overline{w} = -6.27` and :math:`s_w = 11.77`, so :math:`z = -1.77`. If the two methods had the same mean, a :math:`z`-value at least this far from zero would occur in 10.7% of cases, using the :math:`t`-distribution with 10 degrees of freedom. The 95% confidence interval is :math:`-14.2 \leq \mu_w \leq 1.6`, where :math:`\mu_w = \mu_{\text{D}} - \mu_{\text{M}}`.

	The second sample is the only one where the dilution result is much larger than the manometric result (26 against 3), which points to a recording or laboratory error that should be investigated. Omitting the second sample and repeating the analysis gives :math:`\overline{w} = -9.20`, :math:`s_w = 7.00` and :math:`z = -4.15`, with the confidence interval :math:`-14.2 \leq \mu_w \leq -4.2`; this is a result that is much more aligned with the plotted data.

	The answers to the two parts of the question:

	#.	With all 11 samples the interval includes zero, so the data do not show a systematic difference between the two methods at the 95% level. Without the second sample the interval excludes zero: the dilution method reads lower than the manometric method.
	#.	Without the second sample the dilution method reads lower by about 9 units (between 4 and 14 units), which is large beside results that range from 8 to 33. A difference of that size matters in practice.

	.. note:: You may have discovered/used the ``scipy.stats.ttest_rel(...)`` function, which does a paired test. If you know what you are doing with this function, you are welcome to use it; however I'm reluctant to advocate its use at this point, because these exercises are all about understanding what is going on with confidence intervals and calculating them yourself.

.. admonition:: Question

	.. _univariate-t-vs-normal-question:

	Plot the cumulative probability function for the normal distribution and the :math:`t`-distribution on the same plot.

		- Use 6 degrees of freedom for :math:`t`-distribution.
		- Repeat the plot for a larger number of degrees of freedom.
		- At which point is the :math:`t`-distribution indistinguishable from the normal distribution?
		- What is the practical implication of this result?

.. admonition:: Solution

	.. literalinclude:: ../figures/univariate/normal-vs-t-distribution.py
	       :language: python

	.. image:: ../figures/univariate/normal-t-comparison.png
	    :alt: Two panels of the cumulative probability against z, from -5 to 5, each with the normal distribution as dots and a t-distribution as a line. In the left panel, with 6 degrees of freedom, the line lies above the dots in the lower tail and below them in the upper tail. In the right panel, with 35 degrees of freedom, the line passes through the dots.
	    :align: center
	    :scale: 30

	.. code-block:: python

		c_n = stats.norm.ppf(0.975)
		for dof in (20, 40, 60):
		    c_t = stats.t.ppf(0.975, df=dof)
		    print(f"{dof} degrees of freedom: c_t = {c_t:.3f}, "
		          f"{c_t / c_n - 1:.1%} above c_n")
		# 20 degrees of freedom: c_t = 2.086, 6.4% above c_n
		# 40 degrees of freedom: c_t = 2.021, 3.1% above c_n
		# 60 degrees of freedom: c_t = 2.000, 2.1% above c_n

	The above source code and figure output show that the :math:`t`-distribution is hard to tell apart from the normal distribution above about 40 degrees of freedom, where its 95% critical value, :math:`c_t`, is within about 3% of the normal distribution's :math:`c_n = 1.96`. This means that when we deal with large sample sizes (over about 40 samples), then we can use critical values from the normal distribution rather than the :math:`t`-distribution. Furthermore, it indicates that our estimate of the variance is a pretty good estimate of the population variance for largish sample sizes.

.. admonition:: Question

	Explain why tests of differences are insensitive to unit changes. If this were not the case, then one could show a significant difference for a weight-loss supplement when measuring waist size in millimetres, yet show no significant difference when measuring in inches!

.. admonition:: Question

	A food production facility fills bags with potato chips. The advertised bag weight is 35.0 grams.  But, the current bagging system is set to fill bags with a mean weight of 37.4 grams, and this done so that only 1% of bags have a weight of 35.0 grams or less.

		-	Back-calculate the standard deviation of the bag weights, assuming a normal distribution.
		-	Out of 1000 customers, how many are lucky enough to get 40.0 grams or more of potato chips in their bags?

.. admonition:: Solution

	-	Find the :math:`z`-value below which 1% of the area under the normal distribution lies. From the tables this is -2.326.

		Then solve for :math:`\sigma`:

		.. math::
			z &= \dfrac{35 - 37.4}{\sigma} = -2.326 \\
			\sigma &= \dfrac{35-37.4}{-2.326} = \mathrm{1.03} \text{~grams }

	-	The probability of 40.0 grams or more is the area above the corresponding :math:`z`-value:

		.. math::
			z &>	\dfrac{40- 37.4}{1.03} \\
			z &> 2.52

		The exact answer is ``(1 - scipy.stats.norm.cdf(2.52))*1000 = 5.87``, though using tables you could use the value corresponding to :math:`z=2.5`, which is 99.38%, which is the area below that z-value. The area above it is 0.62%, corresponding to 6.2 people. The answer is 5, 6 or 7 people, depending on the rounding.

.. admonition:: Question

	.. Assignment 2, 2014

	A food production facility fills bags with potato chips with an advertised bag weight of 50.0 grams.

	#.	Suppose regulations require that at most 1.5% of customers may receive a bag containing less than the advertised weight. At what setting should you put the target fill weight to meet this requirement exactly? The check-weigher on the bagging system shows the long-term standard deviation for weight is about 2.8 grams.

	#.	Out of 100 customers, how many are lucky enough to get 55.0 grams or more of potato chips in their bags?

.. admonition:: Solution

	#.	Given that it is a long-term standard deviation, we have :math:`\sigma = 2.8\,\text{grams}`. Find the :math:`z`-value below which 1.5% of the area under the normal distribution lies. From the tables this is :math:`z = -2.17` = ``scipy.stats.norm.ppf(0.015)``.

		Then solve for :math:`\mu`:

		.. math::
			z &= \dfrac{50 - \mu}{2.8} = -2.17 \\
			\mu &= \mathrm{56.08} \text{~grams}

		The target fill weight should be set at 56.08 grams.

	#.	From the prior answer, we can see many customers will receive a bag with 55.0 grams or more. The probability of 55.0 grams or more is the area above the corresponding :math:`z`-value:

		.. math::
			z &> \dfrac{55 - 56.08}{2.8} \\
			z &> -0.385

		The exact answer is ``(1 - scipy.stats.norm.cdf(-0.385))*100 = 64.99``, so around 65 customers out of every 100 (you might have a slightly different number if you used tables to answer your question - make sure you can use the statistical tables to answer this problem too.)

.. admonition:: Question

	.. Assignment 2, 2014

	The following confidence interval is reported by our company for the amount of sulphur dioxide measured in parts per billion (ppb) that we send into the atmosphere.

		.. math::
				123.6\, \text{ppb} \leq \mu \leq 240.2\, \text{ppb}

	Only :math:`n=21` raw data points (one data point measured per day) were used to calculate that 90% confidence interval. A :math:`z`-value would have been calculated as an intermediate step to get the final confidence interval, where :math:`z = \displaystyle \frac{\overline{x} - \mu}{s / \sqrt{n}}`.

	#.	What assumptions were made about those 21 raw data points to compute the above confidence interval?

	#.	Which lower and upper critical values would have been used for :math:`z`? That is, which critical values are used before unpacking the final confidence interval as shown above.

	#.	What is the standard deviation, :math:`s`, of the raw data?

	#.	Today's sulphur dioxide reading is 460 ppb and your manager wants to know what's going on; you can quickly calculate the probability of seeing a value of 460 ppb, or greater, to help judge the severity of the pollution. How many days in a 365 calendar-day year are expected to show a sulphur dioxide value of 460 ppb or higher?

	#.	Explain clearly why a wide confidence interval is not desirable, from an environmental perspective.

.. admonition:: Solution

	#.	The 21 data points are independent, and either come from a normal distribution or are numerous enough for their mean to be close to normally distributed. With skewed data and :math:`n = 21` the 90% level is approximate.

	#.	From the :math:`t`-distribution at 20 degrees of freedom, with 5% in each tail: :math:`c_t = 1.72` = ``scipy.stats.t.ppf(0.95, df=20)``. The :math:`t`-distribution is used because the standard deviation is estimated, rather than being a population deviation.

	#.	The standard deviation may be calculated from:

		.. math::

			UB - LB = 240.2 - 123.6 = 2 \times c_t \frac{s}{\sqrt{n}} &= (2)(1.72)\frac{s}{\sqrt{n}} \\
			                                                        s &= \frac{(116.6)(\sqrt{n})}{(2)(1.72)} \\
			                                                        s &= 155\, \text{ppb}

		Note the very large standard deviation relative to the confidence interval range. This is the reason why so many data points were taken (21), to calculate the average, because the raw data comes from a distribution with such a large variation.

		A standard deviation this large, beside the sample mean of 181.9 ppb found in the next part, shows that the readings cannot be normally distributed: a normal distribution with this mean and standard deviation would put about 12% of the readings below zero, which is physically impossible. The readings come from a right-skewed distribution, such as the log-normal.

	#.	The probability calculation requires a mean value. Our best guess for the mean is the midpoint of the confidence interval, which is always symmetric about the estimated process mean, :math:`\overline{x} = \displaystyle \frac{240.2-123.6}{2} + 123.6 = 181.9`. Note that this is not the value for :math:`\mu`, since :math:`\mu` is unknown. A single new reading scatters about :math:`\overline{x}` with a standard deviation of :math:`s\sqrt{1 + 1/n}`, which is slightly more than :math:`s` because :math:`\overline{x}` is itself an estimate.

		.. math::

			z = \frac{460 - 181.9}{155 \sqrt{1 + 1/21}} = 1.75

		If the daily readings were normally distributed, the probability would be ``1 - scipy.stats.t.cdf(1.75, df=20)``, which is 4.7%, or about 17 days in the year (some variation is expected, if you have used a statistical table). Because the readings are right-skewed, this is a rough figure.

		.. code-block:: python

			n = 21
			LB, UB = 123.6, 240.2
			c_t = stats.t.ppf(0.95, df=n - 1)
			s = (UB - LB) * np.sqrt(n) / (2 * c_t)
			x_avg = (LB + UB) / 2
			print(f"c_t = {c_t:.2f}; s = {s:.0f}; x_avg = {x_avg:.1f}")
			# c_t = 1.72; s = 155; x_avg = 181.9

			# If the readings were normal: the fraction below zero
			print(f"{stats.norm.cdf((0 - x_avg) / s):.0%}")
			# 12%

			# One new reading of 460 ppb or more
			z = (460 - x_avg) / (s * np.sqrt(1 + 1 / n))
			p = 1 - stats.t.cdf(z, df=n - 1)
			print(f"z = {z:.2f}; p = {p:.1%}; days = {365 * p:.0f}")
			# z = 1.75; p = 4.7%; days = 17

	#.	A wide confidence interval implies that our sulphur dioxide emissions are extremely variable (the confidence interval bounds are a strong function of the process standard deviation). Some days we are putting more pollution up into the air and balancing it out with lower pollution on other days. Those days with high pollution are more environmentally detrimental.

.. admonition:: Question

	A common unit operation in the pharmaceutical area is to uniformly blend powders for tablets. One such unit is illustrated below (figure `taken from Wikipedia <https://en.wikipedia.org/wiki/Industrial_mixer>`_). In this question we consider blending a lubricant (magnesium stearate, an inactive excipient), a binder, and the active ingredient. The mixing process is tracked using a wireless near infrared (NIR) probe embedded in a V-blender. The mixer is stopped when the NIR spectra become stable. A new supplier of magnesium stearate is being considered that will save $ 294,000 per year.

	..	figure:: ../figures/univariate/V-Blender.png
		:align: center
		:scale: 60
		:width: 900px
		:alt: A drawing of a V-blender: a V-shaped vessel that holds small spheres of three colours, mounted on a horizontal axis between two supports. A curved arrow shows that the vessel rotates about that axis.

	The 15 most recent runs with the current magnesium stearate supplier had an average mixing time of 2715 seconds, and a standard deviation of 390 seconds. So far you have run 6 batches from the new supplier, and the average mixing time of these runs is 3115 seconds with a standard deviation of 452 seconds. Your manager is not happy with these results so far - this extra mixing time will actually cost you more money via lost production.

	The manager wants to revert back to the original supplier, but is leaving the decision up to you; what would be your advice?  Show all calculations and describe any additional assumptions, if required.

.. admonition:: Solution

	This question, similar to most real statistical problems, is open-ended. This problem considers whether a significant difference has occurred. And in many cases, even though there is significant difference, it has to be weighed up whether there is a *practical* difference as well, together with the potential of saving money (increased profit).

	You should always state any assumptions you make, compute a confidence interval for the difference and interpret it.

	The decision is one of whether the new material leads to a significant difference in the mixing time. It is desirable, from a production point of view, that the new mixing time is shorter, or at least the same. Some notation:

	.. math::
		\begin{array}{rclrcl}
			\hat{\mu}_\text{Before} 	= \overline{x}_B &=& 2715 	&\qquad\qquad \hat{\mu}_\text{After} 	= \overline{x}_A &=& 3115\\
			\hat{\sigma}_\text{Before} 	= s_B &=& 390			&\qquad\qquad \hat{\sigma}_\text{After} = s_A &=& 452\\
			n_B 						&=& 15 					&\qquad\qquad n_A 						&=& 6
		\end{array}

	Assumptions required to compare the two groups:

		*	The individual samples within each group were taken independently, so that the central limit theorem applies to the two group means.
		*	Assume the individual samples within each group are from a normal distribution as well.
		*	Assume the two populations have the same variance, so that the two estimates, :math:`s_B^2` and :math:`s_A^2`, can be pooled.
		*	Using the pooled variance implies that the :math:`z`-value follows the :math:`t`-distribution.
		*	The mean of each group (before and after) is independent of the other (very likely true).
		*	No other factors were changed, other than the raw material (we can only hope, though in practice this is often not true, and a paired test would eliminate any differences like this).

	Calculating the pooled variance:

	.. math::
		s_P^2 &= \dfrac{(n_A -1) s_A^2 + (n_B-1)s_B^2}{n_A - 1 + n_B - 1} \\
		      & = \dfrac{(6-1) 452^2 + (15-1)390^2}{6 - 1 + 15 - 1} \\
		      & = 165838

	Computing the z-value for this difference:

	.. math::
		z &= \dfrac{(\overline{x}_B - \overline{x}_A) - (\mu_B - \mu_A)}{\sqrt{s_P^2 \left(\frac{1}{n_A} + \frac{1}{n_B}\right)}}\\
		z &= \dfrac{(2715 - 3115) - (\mu_B - \mu_A)}{\sqrt{165838 \left(\frac{1}{6} + \frac{1}{15}\right)}} \\
		z &= \dfrac{-400 - (\mu_B - \mu_A)}{196.7} = -2.03 \qquad \text{on the hypothesis that}\qquad \mu_B = \mu_A


	The probability of a :math:`z`-value this low, or lower, can be found using the :math:`t`-distribution at 6 + 15 - 2 = 19 degrees of freedom (because the standard deviation is an estimate, not a population value). Using tables, a value between 0.025 and 0.05 is found (the exact value is ``scipy.stats.t.cdf(-2.03, df=19) = 0.0283``, or 2.83%). This is a one-sided reading, for the question "is the new material slower?": if the two materials had the same mean mixing time, a difference at least this large in that direction would occur in 2.8% of cases. Factors such as operators, and other process conditions could have affected the 6 new runs.

	Alternatively, and this is the way I prefer to look at these sort of questions, is to create a confidence interval. At the 95% level, the value of :math:`c_t` in the equation below, using 19 degrees of freedom is ``scipy.stats.t.ppf(0.975, df=19) = 2.09`` (any value close to this from the tables is acceptable):

		.. math::
			\begin{array}{rcccl}
				-c_t &\leq& z	&\leq & +c_t \\
				(\overline{x}_B - \overline{x}_A) - c_t \sqrt{s_P^2 \left(\frac{1}{n_A} + \frac{1}{n_B}\right)}	&\leq& \mu_B - \mu_A	&\leq &  (\overline{x}_B - \overline{x}_A) + c_t \sqrt{s_P^2 \left(\frac{1}{n_A} + \frac{1}{n_B}\right)}\\
				-400 - 2.09 \sqrt{165838 \left(\frac{1}{6} + \frac{1}{15}\right)} 	&\leq& \mu_B - \mu_A	&\leq& -400 + 2.09 \sqrt{165838 \left(\frac{1}{6} + \frac{1}{15}\right)} \\
				-400 - 412	&\leq& \mu_B - \mu_A	&\leq&   -400 + 412 \\
				-812		&\leq& \mu_B - \mu_A	&\leq&   12
			\end{array}

	This interval is two-sided, and it spans zero: at the 95% level the data do not show a difference between the current and new magnesium stearate in either direction. The one-sided 2.8% corresponds to a two-sided tail area of 5.7%, just above the 5% that a 95% interval leaves out, so the two readings describe the same borderline evidence that the new material mixes more slowly.

	Zero lies close to one end of the interval, so a small change in the data would exclude it, and that should give you pause from a practical point of view (this is why I prefer the confidence interval - you get a better interpretation of the result). The 12 seconds by which the interval extends beyond zero is short when compared to average mixing times of around 3000 seconds, with standard deviations of 400 seconds, while the other end of the interval allows the new material to be slower by as much as 812 seconds. The practical recommendation is that the new excipient has longer mixing times, so "*revert to using the previous excipient*".

	One other aspect of this problem that might bother you is the low number of runs (batches) used. Let's take a look at how sensitive the confidence interval is to that. Assume that we perform one extra run with the new excipient (:math:`n_A = 7` now), and assume the pooled variance, :math:`s_p^2 = 165838` remains the same with this new run. The new confidence interval is:

	.. math::
		\begin{array}{rcccl}
			(\overline{x}_B - \overline{x}_A) - c_t \sqrt{s_P^2 \left(\frac{1}{n_A} + \frac{1}{n_B}\right)}	&\leq& \mu_B - \mu_A	&\leq &  (\overline{x}_B - \overline{x}_A) + c_t \sqrt{s_P^2 \left(\frac{1}{n_A} + \frac{1}{n_B}\right)}\\
			(\overline{x}_B - \overline{x}_A)- 2.09 \sqrt{165838 \left(\frac{1}{7} + \frac{1}{15}\right)} 	&\leq& \mu_B - \mu_A	&\leq& (\overline{x}_B - \overline{x}_A)  + 2.09 \sqrt{165838 \left(\frac{1}{7} + \frac{1}{15}\right)} \\
			(\overline{x}_B - \overline{x}_A)  - 390	&\leq& \mu_B - \mu_A	&\leq&   (\overline{x}_B - \overline{x}_A) + 390
		\end{array}

	So comparing this :math:`\pm 390` with 7 runs, to the :math:`\pm 412` with 6 runs, shows that the confidence interval shrinks in quite a bit, much more than the 12 seconds by which the interval extends beyond zero. Of course we don't know what the new :math:`\overline{x}_B - \overline{x}_A` will be with 7 runs, so my recommendation would be to perform at least one more run with the new excipient, but I suspect that the new run would show there to be a significant difference, and statistically confirm that we should "*revert to using the previous excipient*".

.. admonition:: Question

	List an advantage of using a paired test over an unpaired test. Give an example, not from this book, that illustrates your answer.

.. admonition:: Solution

	One primary advantage of pairing is that anything which affects both members of a pair equally is eliminated, even when it differs from one pair to the next. For example, a bias in the measurement of a pair will cancel out when calculating the difference of that pair. Any example is suitable as an answer: e.g. laboratory miscalibration; an offset in an on-line sensor, *etc*.

	Other advantages are that the raw data do not need to be normally distributed, only the paired differences.

	Pairing also replaces the randomization over all the trials of the unpaired case (often a costly extra expense) with a randomization inside each pair: the order, or position, of A and B is chosen at random. The pairs must be independent of each other (that's much easier to assume, and often true). For example testing drug A and B on a person, some time apart and in a random order. The pairs are run on the same person, but each person in the drug trial is independent of the other.

.. admonition:: Question

	An *unpaired* test to distinguish between group A and group B was performed with 18 runs: 9 samples for group A and 9 samples for group B. The pooled variance was 86 units.

	Also, a *paired* test on group A and group B was performed with 9 runs. After calculating the paired differences, the variance of these differences was found to be 79 units.

	Discuss, in the context of this example, an advantage of paired tests over unpaired tests. Assume 95% confidence intervals, and that the true result was one of "no significant difference between method A and method B". Give numeric values from this example to substantiate your answer.

.. admonition:: Solution

	One advantage of the paired test is that it often gives a more sensitive result from the same number of measurements than two distinct, unpaired groups do: the 9 pairs here are 18 measurements, as many as in the unpaired case.

	Construct the confidence interval for both cases, substitute in these values and then compare the confidence intervals. The equations for both confidence intervals are derived directly from the :math:`z`-value.

	**Unpaired case**:

	.. math::

		\begin{array}{rcccl}
			  - c_t                                              &\leq& \dfrac{(\overline{x}_B - \overline{x}_A) - (\mu_B - \mu_A)}{\sqrt{s_P^2 \left(\dfrac{1}{n_A} + \dfrac{1}{n_B}\right)}} &\leq &  +c_t\\
			(\overline{x}_B - \overline{x}_A)  - c_t \sqrt{s_P^2 \left(\dfrac{1}{n_A} + \dfrac{1}{n_B}\right)}  &\leq&  \mu_B - \mu_A &\leq& (\overline{x}_B - \overline{x}_A) + c_t \sqrt{s_P^2 \left(\dfrac{1}{n_A} + \dfrac{1}{n_B}\right)} \\
		   	(\overline{x}_B - \overline{x}_A)  - 2.12 \times \sqrt{86 \left(\dfrac{1}{9} + \dfrac{1}{9}\right)}  &\leq&  \mu_B - \mu_A &\leq& (\overline{x}_B - \overline{x}_A) + 2.12 \times \sqrt{86 \left(\dfrac{1}{9} + \dfrac{1}{9}\right)} \\
			(\overline{x}_B - \overline{x}_A)  - 9.27  &\leq&  \mu_B - \mu_A &\leq& (\overline{x}_B - \overline{x}_A) + 9.27 \\
		\end{array}

	The :math:`c_t` value for the unpaired case is from the :math:`t`-distribution with 16 degrees of freedom, a value of around 2.12.

	**Paired case**:

	In this case the vector of differences is :math:`w`, and by the central limit theorem its mean is distributed as :math:`\overline{w} \sim \mathcal{N}\left( \mu_w , \sigma_w^2/n \right)`, where :math:`\mu_w = \mu_B - \mu_A`, but we use the estimated variance, :math:`s_w^2` instead.

		.. math::

			\begin{array}{rcccl}
				  - c_t               						&\leq& \dfrac{\overline{w} - \mu_w}{s_w / \sqrt{n}} 	&\leq &  +c_t\\
				\\
				\overline{w} - c_t \dfrac{s_w}{\sqrt{n}}			&\leq& \mu_w 									&\leq &  \overline{w} + c_t \dfrac{s_w}{\sqrt{n}} \\
				\overline{w} - 2.3 \dfrac{\sqrt{79}}{\sqrt{9}}	&\leq& \mu_w 									&\leq &  \overline{w} + 2.3 \dfrac{\sqrt{79}}{\sqrt{9}} \\
				\overline{w} - 6.81								&\leq& \mu_w 				&\leq&  \overline{w} + 6.81
			\end{array}

	The :math:`c_t` value for the paired case is from the :math:`t`-distribution with 8 degrees of freedom, a value of around 2.3.

	The key result of this question is that the confidence interval for the paired case is tighter (narrower) than the confidence interval from the unpaired case. Given that the true result was one of no significant difference, it implies that :math:`\mu_A = \mu_B` and that :math:`\mu_w = 0`. The tighter confidence interval comes from the fact that the standard deviation used for the paired case is smaller, :math:`\sqrt{\dfrac{79}{9}}` *vs* the :math:`\sqrt{86 \left(\dfrac{1}{9} + \dfrac{1}{9}\right)}` from the unpaired case.

	The two variances cannot be compared directly: 86 is the variance of one measurement, and 79 is the variance of a difference of two measurements. An unpaired difference of two measurements has a variance of :math:`2 s_P^2 = 172`. The paired differences have a variance of 79, less than half of that, because the variation from one unit to the next is common to both members of a pair and cancels.

	That reduction outweighs the larger :math:`c_t` value for the paired case (2.3 against 2.12, due to the fewer degrees of freedom), so the paired confidence interval is narrower than the unpaired confidence interval. This result holds for most cases of paired and unpaired studies, though not always.

.. admonition:: Question

	Each of 26 runs was made at one set of conditions: a temperature, a pH, a mixing time and a
	mixer type. Two measurement methods were applied to the same runs: a gentle shake
	(``Y1GentleShake``) and a mechanical shake (``Y2MechanicalShake``). The code below loads the
	data.

	#.	Is a paired analysis appropriate for comparing the two methods? Explain why.
	#.	Calculate the 95% confidence interval for the mean difference between the two methods, and
		compare it with the 95% confidence interval from an unpaired analysis. Does pairing narrow
		the interval here?
	#.	Calculate the mean difference separately for each mixer. What does the single mean
		difference from part 2 summarise?

	.. code-block:: python

		import io

		import pandas as pd

		shake = pd.read_csv(io.StringIO("""\
		Order,Run,Temperature,pH,MixTime,Mixer,Y1GentleShake,Y2MechanicalShake
		7,1,20.30,9.04,20.00,Propeller,6.92,2.95
		9,2,20.30,4.96,3.00,Polytron,3.57,2.83
		5,3,20.30,9.04,3.00,Polytron,5.56,2.87
		25,4,20.40,9.04,3.00,Propeller,6.35,2.84
		12,5,20.30,4.96,20.00,Polytron,3.91,2.86
		20,6,29.70,7.02,11.50,Polytron,2.97,2.81
		26,7,20.60,4.96,3.00,Polytron,3.42,2.85
		18,8,29.30,8.02,7.25,Propeller,5.23,2.82
		8,9,38.70,4.96,20.00,Propeller,5.31,2.83
		1,10,40.10,9.04,3.00,Polytron,3,2.92
		2,11,39.90,7.00,3.00,Propeller,3.18,2.83
		21,12,30.10,7.02,11.50,Polytron,2.98,2.82
		14,13,39.80,9.04,11.50,Propeller,3.37,2.91
		10,14,38.70,4.96,11.50,Polytron,3.36,2.87
		22,15,29.70,7.02,11.50,Propeller,4.51,2.88
		24,16,20.40,4.96,20.00,Polytron,3.61,2.89
		3,17,20.20,4.96,11.50,Propeller,9.57,3.07
		11,18,39.80,7.00,20.00,Polytron,2.94,2.86
		13,19,25.10,7.02,11.50,Polytron,2.98,2.84
		16,20,29.70,9.04,11.50,Polytron,3.02,2.92
		4,21,20.70,9.04,20.00,Polytron,3.21,2.82
		6,22,29.70,4.96,3.00,Propeller,5.16,2.94
		15,23,29.70,7.02,20.00,Propeller,5.53,2.88
		17,24,34.70,6.06,11.50,Propeller,5.4,2.78
		23,25,29.70,7.02,11.50,Propeller,4.53,2.89
		19,26,29.70,7.02,3.00,Polytron,3,2.85
		"""))

.. admonition:: Solution

	#.	Yes. Both values in a row come from the same run, so the run-to-run variation that the two
		measurements share cancels in the difference :math:`w_i = y_{1,i} - y_{2,i}` (the
		gentle-shake value minus the mechanical-shake value of run :math:`i`). The paired analysis
		works with these 26 differences. An unpaired analysis treats the two columns as
		independent groups, which two measurements of the same 26 runs are not.

	#.	The gentle shake reads higher than the mechanical shake: the 95% confidence interval for
		the mean difference, :math:`0.83 \leq \mu_w \leq 2.09`, lies entirely above zero, and the
		difference is positive in all 26 runs. The interval is from the
		:ref:`paired test <univariate_paired_tests>`, with :math:`c_t` from the :math:`t`-distribution with :math:`n - 1 = 25` degrees of freedom.

		.. code-block:: python

			import numpy as np
			from scipy import stats

			y1 = shake["Y1GentleShake"]
			y2 = shake["Y2MechanicalShake"]
			w = y1 - y2
			n = len(w)
			w_avg = w.mean()
			s_w = w.std(ddof=1)
			c_t = stats.t.ppf(0.975, df=n - 1)
			half_width = c_t * s_w / np.sqrt(n)
			print(f"w_avg = {w_avg:.2f}; s_w = {s_w:.2f}; "
			      f"c_t = {c_t:.2f}")
			# w_avg = 1.46; s_w = 1.57; c_t = 2.06
			print(f"Paired: {w_avg - half_width:.2f} to "
			      f"{w_avg + half_width:.2f}")
			# Paired: 0.83 to 2.09
			print(f"Positive differences: {(w > 0).sum()} of {n}")
			# Positive differences: 26 of 26

		Pairing does not narrow the interval here. An unpaired analysis, with a pooled variance and
		:math:`2n - 2 = 50` degrees of freedom, gives the same interval to two decimals. Pairing
		cancels only the variation that the two measurements share, and the mechanical shake has
		very little variation to share. Its standard deviation is 0.0585, against 1.60 for the
		gentle shake, so the differences (:math:`s_w = 1.57`) vary almost as much as the
		gentle-shake values do.

		.. code-block:: python

			s_1 = y1.std(ddof=1)
			s_2 = y2.std(ddof=1)
			print(f"Standard deviations: Y1 = {s_1:.2f}; "
			      f"Y2 = {s_2:.4f}; ratio = {s_1 / s_2:.0f}")
			# Standard deviations: Y1 = 1.60; Y2 = 0.0585; ratio = 27
			dof = 2 * n - 2
			var_pooled = ((n - 1) * y1.var(ddof=1)
			              + (n - 1) * y2.var(ddof=1)) / dof
			half_width = (stats.t.ppf(0.975, df=dof)
			              * np.sqrt(var_pooled * (1 / n + 1 / n)))
			diff = y1.mean() - y2.mean()
			print(f"Unpaired: {diff - half_width:.2f} to "
			      f"{diff + half_width:.2f}")
			# Unpaired: 0.83 to 2.09

		The two intervals agree, but the unpaired one rests on an assumption these data do not
		meet. Pooling the variances assumes the two methods have :ref:`comparable spread
		<univariate_pooled_variance>`, and the gentle shake's standard deviation is 27 times that
		of the mechanical shake. The paired interval uses only the differences, so it does not
		need that assumption.

	#.	The difference between the two methods is not constant: it is larger in the propeller runs
		than in the Polytron runs, and the 95% confidence intervals for the two mixers do not
		overlap.

		.. code-block:: python

			for mixer, w_mixer in w.groupby(shake["Mixer"]):
			    k = len(w_mixer)
			    avg = w_mixer.mean()
			    half = (stats.t.ppf(0.975, df=k - 1)
			            * w_mixer.std(ddof=1) / np.sqrt(k))
			    print(f"{mixer}: {k} runs; w_avg = {avg:.2f}; "
			          f"{avg - half:.2f} to {avg + half:.2f}")
			# Polytron: 14 runs; w_avg = 0.54; 0.14 to 0.94
			# Propeller: 12 runs; w_avg = 2.54; 1.49 to 3.58

		The paired interval treats the 26 differences as one sample with a single mean,
		:math:`\mu_w`. Here that mean differs between the two mixers, so the interval
		:math:`0.83 \leq \mu_w \leq 2.09` from part 2 describes the average over the 14 Polytron
		and 12 propeller runs in this data set, and neither mixer on its own. Subtracting one
		constant therefore does not convert a gentle-shake result into a mechanical-shake result:
		the average offset is 0.54 for a Polytron run and 2.54 for a propeller run.

.. admonition:: Question

	You are convinced that a different impeller (mixing blade) shape for your tank will lead to faster, i.e. shorter, mixing times. The choices are either an axial blade or a radial blade, as shown in this figure `from Wikipedia <https://en.wikipedia.org/wiki/Impeller>`_.

	..	figure:: ../figures/univariate/Mixing_-_flusso_assiale_e_radiale.jpg
		:align: center
		:scale: 40
		:width: 800px
		:alt: Two drawings of a stirred tank with baffles, each with its flow pattern in dashed lines. On the left, with an axial impeller, the liquid flows down along the shaft, through the impeller, and back up along the walls. On the right, with a radial impeller, the liquid flows from the impeller out to the walls, where it splits into a loop above the impeller and a loop below it.

	Before obtaining approval to run some experiments, your team wants you to explain how you will interpret the experimental data. Your reply is that you will calculate the average mixing time from each blade type and then calculate a confidence interval for the difference. A team member asks you what the following 95% confidence intervals would mean:

		#.	:math:`-453 \text{~seconds} \leq \mu_{\text{Axial}} - \mu_{\text{Radial}} \leq 390 \text{~seconds}`
		#.	:math:`-21 \text{~seconds} \leq \mu_{\text{Axial}} - \mu_{\text{Radial}} \leq 187 \text{~seconds}`

	For both cases (a) explain what the confidence interval means in the context of this experiment, and (b) whether the recommendation would be to use radial or axial impellers to get the shortest mixing time.

	\3. Now assume the result from your experimental test was :math:`-21 \text{~seconds} \leq \mu_{\text{Axial}} - \mu_{\text{Radial}} \leq 187 \text{~seconds}`; how can you make the confidence interval narrower?

.. admonition:: Solution

	#.	This confidence interval spans zero, with zero near its middle, so the data would not show a difference between the impellers at the 95% level. The interval is also wide: the data cannot rule out a long-term difference in mixing time anywhere from 453 seconds in favour of the axial impeller to 390 seconds in favour of the radial impeller. The trial is therefore inconclusive, and gives no reason to prefer either impeller: use the cheaper one, or run more experiments if a difference of this size matters. Note that the procedure used to calculate a 95% confidence interval gives an interval that misses the true difference in 5% of repeated experiments.

	#.	This confidence interval also spans zero, so the data do not show a **statistical difference** between the two impellers at the 95% level. However, zero lies close to one end of the interval, so a small change in the data would exclude it. That makes me much less comfortable recommending that there is no **practical difference** between the impellers. It often happens in these cases that by removing a single data point that the confidence interval does not span zero anymore. In this case I would recommend either impeller, but if there is no cost difference, I would prefer the radial impeller, as it might have shorter mixing times, especially if the confidence interval quoted here is only due to one observation. A careful review of the raw data would be useful in this case.

	#.	The confidence interval can be made narrower in 2 ways (as long as the sample mean and sample standard deviation remain stable):

		-	Use more data points, :math:`n` in both groups.
		-	Choose a lower degree of confidence, e.g. 90%  instead of 95%, which is really just an artificial reduction of the interval.

		One can also reduce the interval by shrinking the standard deviation, but that's usually not a practical possibility. A paired test, which can also narrow the interval, is possible only if each pair of runs shares something, such as the same lot of material split between the two impellers.

	.. admonition:: Interpreting confidence intervals

		Recall the definition of the confidence interval is subtle: it says 95% of the time, the upper and lower bounds of the confidence interval contain the true value of the parameter; it does *not* say there is a 95% probability the true value of the parameter lies inside the bounds. That last part is incorrect because it implies the true value of the parameter can vary, which it can't: the true parameter value is fixed, only the bounds change.

.. admonition:: Question

	The paper by PJ Rousseeuw, "`Tutorial to Robust Statistics <https://literature.learnche.org/item/173/tutorial-to-robust-statistics>`_", *Journal of Chemometrics*, **5**, 1-20, 1991 discusses the breakdown point of a statistic.

	#.	Describe what the breakdown point is, and give two examples: one with a low breakdown point, and one with a high breakdown point. Use a vector of numbers to help illustrate your answer.

	#.	What is an advantage of using robust methods over their "classical" counterparts?

.. admonition:: Solution

	#.	PJ Rousseeuw defines the breakdown point on page 3 of his paper as "... the smallest fraction of the observations that have to be replaced to make the estimator unbounded. In this definition one can choose which observations are replaced, as well as the magnitude of the outliers, in the least favourable way".

		A statistic with a low breakdown point is the mean, of the :math:`n` values used to calculate the mean, only 1 needs to be replaced to make the estimator unbounded; i.e. its breakdown point is :math:`1/n`. The median though has a breakdown point of 50%, as one would have to replace 50% of the :math:`n` data points in the vector before the estimator becomes unbounded.

		Use this vector of data as an example: :math:`[2, 6, 1, 9151616, -4, 2]`. The mean is 1525270.5, while the median is 2.

	#.
		*	Robust methods are insensitive to outliers, which is useful when we need a measure of location or spread that is calculated in an automated way. It is increasingly prevalent to skip out the "human" step that might have detected the outlier, but our data sets are getting so large that we can't possibly visualize or look for outliers manually anymore.

		*	As described in the above paper by Rousseeuw, robust methods also emphasize outliers: a robust estimate is not drawn toward the outliers, so the outliers show up clearly as large deviations from it, which helps to find them.


.. admonition:: Question

	.. Assignment 2, 2014

	#.	Why are robust statistics, such as the median or MAD, important in the analysis of modern data sets? Explain, using an example, if necessary.

	#.	What is meant by the break-down point of a robust statistic? Give an example to explain your answer.

.. admonition:: Solution

	#.	Data sets you will have to deal with in the workplace are getting larger and larger (lengthwise), and processing them by trimming outliers manually is almost impossible. Robust statistics are a way to summarize such data sets without point-by-point investigation.

		This is especially true for automatic systems that you will build that need to (a) acquire and (b) process the data to then (c) produce meaningful output. These systems have to be capable of dealing with outliers and missing values.

	#.	The breakdown point is the smallest fraction of the data that must be contaminated before a statistic (estimator) can be made arbitrarily large, i.e. useless. For example, the mean requires only 1 contaminating value, a fraction of :math:`1/n`, while the median requires about 50% of the data points to be contaminated before it becomes useless.

		Consider the sequence :math:`[2, 6, 1, 91511, -4, 2]`. The mean is 15253, while the median is 2, which is a far more useful estimate of the central tendency in the data.


.. admonition:: Question

	Recall that :math:`\mu = \mathcal{E}(x) = \frac{1}{N_\text{pop}}\sum{x}` and :math:`\mathcal{V}\left\{x\right\} = \mathcal{E}\left\{ (x - \mu )^2\right\} = \sigma^2 = \frac{1}{N_\text{pop}}\sum{(x-\mu)^2}`.

		#.	What is the expected value thrown of a fair, 12-sided die?
		#.	What is the expected variance of a fair, 12-sided die?
		#.	Simulate 10,000 throws in a software package from this die and see if your answers match those above. Record the average value from the 10,000 throws, call that average :math:`\overline{x}`.
		#.	Repeat the simulation 10 times, calculating the average value of all the dice throws. Calculate the mean and standard deviation of the 10 :math:`\overline{x}` values and *comment* whether the results match the theoretically expected values.

.. admonition:: Solution

	The objective of this question is to recall basic probability rules.

	#. Each value on the die is equally probable, so the expected value thrown will be:

		.. math::
			\mathcal{E}(X) = \sum_{i=1}^{12}x_{i}P(x_{i}) = P(x) \sum_{i=1}^{12} x_{i} = \frac{1}{12} \left( 1 + 2 + \cdots + 12 \right) = \bf{6.5}

		This value is the population mean, :math:`\mu`.

	#. Continuing the notation from the above question we can derive the expected variance as,

		.. math::
			\mathcal{V}(X) = \frac{1}{N_\text{pop}}\sum_i^{12}{(x_i - \mu)^2} = \frac{1}{12} \cdot \left[ (1 - 6.5)^2 + (2 - 6.5)^2 + \ldots + (12 - 6.5)^2 \right] \approx \bf{11.9167}

	#.	Simulating 10,000 throws corresponds to 10,000 independent random events, each with 12 mutually exclusive outcomes, from 1 to 12. The sample mean and variance from my sample was calculated using this code:

		.. math::

			\overline{x} &= 6.5006\\
			s^2 &= 11.8380

		.. code-block:: python

			# Set the seed of the random number generator, so that
			# these pseudorandom throws can be repeated
			rng = np.random.default_rng(13)
			throws = rng.integers(1, 13, size=10000)

			# Verify that the throws are roughly uniformly
			# distributed across the 12 faces
			fig = pd.Series(throws).value_counts().sort_index().plot.bar()
			fig.show()

			print(f"{throws.mean():.4f}")
			# 6.5006
			print(f"{throws.var(ddof=1):.4f}")
			# 11.8380

	#.	Repeating the above simulation 10 times (i.e. 10 independent experiments) produces 10 different estimates of :math:`\mu` and :math:`\sigma^2`. Note, your answer will be slightly different when you use another seed.

		.. code-block:: python

			# Each row is one repeat of the simulation: 10000 throws
			rng = np.random.default_rng(13)
			throws = rng.integers(1, 13, size=(10, 10000))
			x_mean = throws.mean(axis=1)
			x_var = throws.var(axis=1, ddof=1)
			print(x_mean)
			# [6.5006 6.4858 6.4965 6.484  6.5256 6.5635 6.4606 6.5195 6.5287 6.4829]
			print(x_var.round(2))
			# [11.84 11.96 11.86 12.03 11.77 11.89 11.96 11.88 11.96 11.89]

			# You should run the code with several seeds and verify
			# whether the following values are around their expected,
			# theoretical levels. Some runs should be above, and other
			# runs below the theoretical values.

			# Is it around 6.5?
			print(f"{x_mean.mean():.3f}")
			# 6.505

			# Is it around 11.9167?
			print(f"{x_var.mean():.2f}")
			# 11.90

			# Is it around sigma^2 / n = 11.9167/10000 = 0.00119167?
			print(f"{x_mean.var(ddof=1):.5f}")
			# 0.00089

		Note that each :math:`\overline{x} \sim \mathcal{N}\left(\mu, \sigma^2/n \right)`, where :math:`n = 10000`. We know what :math:`\sigma^2` is in this case: it is our theoretical value of **11.92**, calculated earlier, and for :math:`n=10000` samples, our theoretical expectation is that :math:`\overline{x} \sim \mathcal{N}\left(6.5, 0.00119167\right)`.

		Calculating the average of those 10 means, let's call that :math:`\overline{\overline{x}}`, shows a value close to 6.5, the theoretical mean.

		Calculating the variance of those 10 means gives 0.00089 here, against the theoretical 0.00119. A
		variance estimated from only 10 values is rough: other seeds give values on both sides of 0.00119.

.. admonition:: Question

	#.	At the 95% confidence level, for a sample size of 7, compare and comment on the upper and lower bounds of the confidence interval that you would calculate if:

		a)	you know the population standard deviation
		b)	you have to estimate it for the sample.

		Assume that the calculated standard deviation from the sample, :math:`s` matches the population :math:`\sigma = 4.19`.

	#.	As a follow up, overlay the probability distribution curves for the normal and :math:`t`-distribution that you would use for a sample of data of size :math:`n=7`.

	#.	Repeat part of this question, using larger sample sizes. At which point does the difference between the :math:`t`- and normal distributions become *practically* indistinguishable?

	#.	What is the implication of this?

.. admonition:: Solution

	#.	This question aims for you to prove to yourself that the :math:`t`-distribution is **wider (more broad)** than the normal distribution, and as a result, the confidence interval is wider as well. This is because we are less certain of the data's spread when using the estimated variance.

		The confidence intervals are:

		.. math::

			\begin{array}{rcccl}
				  - c_n &\leq& \displaystyle \frac{\overline{x} - \mu}{\sigma/\sqrt{n}}  &\leq &  c_n\\ \\
				  - c_t &\leq& \displaystyle \frac{\overline{x} - \mu}{s/\sqrt{n}}  &\leq &  c_t
			\end{array}

		The 95% region spanned by the :math:`t`-distribution with 6 degrees of freedom has upper and lower limits at :math:`c_t = \pm` ``scipy.stats.t.ppf((1-0.95)/2, df=6)``, i.e. from **-2.45** to **2.45**. The equivalent 95% region spanned by the normal distribution is :math:`c_n = \pm` ``scipy.stats.norm.ppf((1-0.95)/2)``, spanning from **z=-1.96** to **z=1.96**. Everything else in the center of the 2 inequalities is the same, so we only need to compare :math:`c_t` and :math:`c_n`.

	#.	The question asked to overlay the probability distributions (not cumulative probability distributions):

		.. image:: ../figures/univariate/overlaid-distributions-normal-and-t.png
			:alt: The probability density of the normal distribution, as a solid line, and of the t-distribution with 6 degrees of freedom, as a dashed line, against z from -5 to 5. The t-distribution has a lower peak, about 0.38 against 0.40, and heavier tails.
			:scale: 36
			:align: center

		where the above figure was generated with this code:

		.. literalinclude:: ../figures/univariate/overlaid-distributions-normal-and-t.py
			:language: python

	#.	Repeated use of the above code, but changing :math:`n`, shows that the difference between the distributions shrinks as :math:`n` grows. Above about 40 degrees of freedom there is little *practical* difference between them: the 95% critical value of the :math:`t`-distribution is within about 3% of 1.96, as shown in :ref:`an earlier question <univariate-t-vs-normal-question>`.

	#.	This implies that when we do any analysis of large samples of data, say :math:`n>40`, and if those data are independently sampled, then we can just use the normal distribution's critical value (e.g. the :math:`\pm 1.96` value for 95% confidence, which you now know from memory), instead of looking up the :math:`t`-distribution's values.

		Since the wider values from the :math:`t`-distribution reflect our uncertainty in using an *estimate of the variance*, rather than the population variance, this result indicates that our estimated variances are a good estimate of the population variance for largish sample sizes.

.. admonition:: Question

	.. _lack_of_independence_question:

	Engineering data often violate the assumption of independence. In this question you will create (simulate) sequences of autocorrelated data, i.e. data that lack independence, and investigate how lack of independence affects our results.

	The simplest form of autocorrelation is what is called lag-1 autocorrelation, when each value, :math:`x_k`, depends directly on the value 1 step back in time, :math:`x_{k-1}` (its correlation with a value :math:`j` steps back then decays as :math:`\phi^j`):

	.. math::

		x_k = \phi x_{k-1} + a_k

	The :math:`a_k` value is a random error and for this question let :math:`a_k \sim \mathcal{N}\left(\mu=0, \sigma^2 = 25.0 \right)`.

	Create 3 sequences of autocorrelated data with:

		A:	:math:`\qquad \phi = +0.7` (positively correlated)

		B:	:math:`\qquad \phi = 0.0` (uncorrelated data)

		C: 	:math:`\qquad \phi = -0.6` (negatively correlated)

	For case A, B and C perform the following analysis. Repeat the following 1000 times (let :math:`i = 1, 2, \ldots, 1000`):

		*	Create a vector of 100 autocorrelated :math:`x` values using the above formula, using the current level of :math:`\phi`
		*	Calculate the mean of these 100 values, call it :math:`\overline{x}_i` and store the result

	At this point you have 1000 :math:`\overline{x}_i` values for case A, another 1000 :math:`\overline{x}_i` values for case B, and similarly for case C. Now answer these questions:

	#.	Assuming independence, which is obviously not correct for 2 of the 3 cases, nevertheless, from which population should :math:`\overline{x}` be from, and what are the 2 parameters of that population?
	#.	Now, using your 1000 simulated means, estimate those two population parameters.
	#.	Compare your estimates to the theoretical values.

	Comment on the results, and the implication of this regarding tests of significance (i.e. statistical tests to see if a significant change occurred or not).

.. admonition:: Solution

	.. See BHH, 2nd edition. p 60.

	We expect that case B should match the theoretical case the closest, since data from case B are truly independent, since the autocorrelation parameter is zero. We expect case A and C datasets, which violate that assumption of independence, to be biased one way or another. This question aims to see **how** they are biased.

	.. code-block:: python

		rng = np.random.default_rng(37)  # to reproduce these results
		nsim = 1000    # number of simulations
		N = 100        # number of points in an autocorrelated sequence
		spread = 5.0   # standard deviation of the random error

		for case, phi in (("A", 0.7), ("B", 0.0), ("C", -0.6)):
		    # Each row is one sequence; each column is one step, k
		    a = rng.normal(loc=0, scale=spread, size=(nsim, N))
		    x = np.zeros((nsim, N))
		    x[:, 0] = a[:, 0]
		    for k in range(1, N):
		        x[:, k] = phi * x[:, k - 1] + a[:, k]
		    x_mean = x.mean(axis=1)
		    # Assuming independence: (standard deviation of x) / sqrt(N),
		    # where the variance of x is spread^2 / (1 - phi^2)
		    expected = spread / np.sqrt(N * (1 - phi ** 2))
		    print(f"Case {case}: expected = {expected:.2f}; "
		          f"mean = {x_mean.mean():.4f}; "
		          f"standard deviation = {x_mean.std(ddof=1):.2f}")
		# Case A: expected = 0.70; mean = 0.0028; standard deviation = 1.65
		# Case B: expected = 0.50; mean = -0.0418; standard deviation = 0.50
		# Case C: expected = 0.62; mean = -0.0001; standard deviation = 0.32

	You should be able to reproduce the results printed by the code above, because the code seeds its
	random number generator, ``np.random.default_rng(37)``, which draws the same random numbers on my
	computer as on yours (as long as we all use the same version of NumPy).

	The first value printed for each case is the standard deviation expected, when independence is assumed, for the distribution from which the :math:`\overline{x}_i` values come: :math:`\overline{x}_i \sim \mathcal{N}\left(\mu, \sigma^2/N \right)`, where :math:`N=100`, the number of points in the autocorrelated sequence. This result comes from the central limit theorem, which tells us that :math:`\overline{x}_i` should be normally distributed, with the same mean as our individual :math:`x`-values, but have smaller variance. That variance is :math:`\sigma^2/N`, where :math:`\sigma^2` is the variance of the distribution from which we took the raw :math:`x` values.

	For this model the raw :math:`x` values have a variance of :math:`25/(1 - \phi^2)`, which equals the 25 of the random error only when :math:`\phi = 0`. The expected standard deviation of the mean is therefore 0.70 for case A, :math:`\sqrt{25/100} = \bf{0.50}` for case B, and 0.62 for case C.

	But the variance :math:`\sigma^2/N` of the mean relies on one *crucial* assumption: that those raw :math:`x` values are independent. We intentionally violated this assumption for case A and C.

	We use the 1000 simulated values of :math:`\overline{x}_i` and calculate the average of the 1000 :math:`\overline{x}_i` values and the standard deviation of the 1000 :math:`\overline{x}_i` values. Those are the other two values printed for each case.

	We see in all cases that the mean of the 1000 values nearly matches 0.0. If you run the simulations again, with a different seed, you will see it above zero, and sometimes below zero for all 3 cases. So we can conclude that lack of independence *does not* affect the estimated mean.

	The major disagreement is in the variance though. Case B matches the expected value; data that are positively correlated have an inflated standard deviation, 1.65 against the expected 0.70; data that are negatively correlated have a deflated standard deviation, 0.32 against the expected 0.62 when :math:`\phi=-0.6`.

	This is problematic for the following reason. When doing a test of significance, we construct a confidence interval:

	.. math::

			\begin{array}{rcccl}
				- c_t                                   &\leq& \displaystyle \frac{\overline{x} - \mu}{s/\sqrt{n}} &\leq &  +c_t\\
				\overline{x} - c_t \dfrac{s}{\sqrt{n}}  &\leq& \mu                                                 &\leq& \overline{x} + c_t\dfrac{s}{\sqrt{n}} \\
				\text{LB}                               &\leq& \mu                                                 &\leq& \text{UB}
			\end{array}

	We use an estimated standard deviation, :math:`s`, whether that is found from pooling the variances or found separately (it doesn't really matter), but the main problem is that :math:`s/\sqrt{n}` does not describe the spread of the mean when the data are not independent:

	*	For positive correlations (quite common in industrial data): the mean varies more than :math:`s/\sqrt{n}` indicates, so our calculated confidence interval will be too narrow. It excludes zero too often, indicating a statistical difference when there is none.
	*	For negative correlations (less common, but still seen in practice): our calculated confidence interval will be too wide, more likely to span zero, indicating no statistical difference, when in fact there might be one.

	The main purpose of this question is for you to see what happens when a key assumption is violated. There are cases when an assumption is violated, but it doesn't affect the result too much.

	In this particular example there is a known theoretical relationship between :math:`\phi` and the inflated/deflated variance that can be derived (with some difficulty). But in most situations the effect of violating assumptions is too difficult to derive mathematically, so we use computer power to do the work for us: but then we still have to spend time thinking and interpreting the results.

.. admonition:: Question

	.. 2011 midterm
	.. Assignment 3, 2014

	Sulphur dioxide is a byproduct from ore smelting, coal-fired power stations, and other sources.

	These 11 samples of sulphur dioxide, SO\ :sub:`2`, measured in parts per billion [ppb], were taken from our plant.  Environmental regulations require us to report the 90% confidence interval for the mean SO\ :sub:`2` value.

		.. math::
			180, \,\, 340, \,\,220, \,\,410, \,\,101, \,\,89, \,\,210, \,\,99, \,\,128, \,\,113, \,\,111

	#.	What is the confidence interval that must be reported, given that the sample average of these 11 points is 181.9 ppb and the sample standard deviation is 106.8 ppb?
	#.	Why might Environment and Climate Change Canada require you to report the confidence interval instead of the mean?

.. admonition:: Solution

	#.	Assuming the 11 values are independent and normally distributed, the mean SO\ :sub:`2` value, :math:`\overline{x} \sim \mathcal{N}\left\{\mu, \sigma^2/n \right\}`, where :math:`\mu` and :math:`\sigma^2` are the mean and variance of the distribution from which the raw values come. The central limit theorem cannot be relied on with only 11 values, and these values are right-skewed, so the 90% level is approximate.

		Using the estimate :math:`s = 106.8` for :math:`\sigma` we can construct the :math:`z`-value and confidence interval.  :math:`z` will be :math:`t`-distributed with :math:`n-1 = 10` degrees of freedom, so :math:`c_t = 1.81`  At the 90% confidence level we can then write:

		.. math::

			\begin{array}{rcccl}
				  - c_t                                              &\leq& \displaystyle \frac{\overline{x} - \mu}{s/\sqrt{n}} &\leq &  +c_t\\
				\overline{x}  - c_t \dfrac{s}{\sqrt{n}}              &\leq&  \mu                                                &\leq& \overline{x}  + c_t\dfrac{s}{\sqrt{n}} \\
			     181.9 - 1.81 \times \frac{106.8}{\sqrt{11}}         &\leq&  \mu                                                 &\leq& 181.9 + 1.81 \times \frac{106.8}{\sqrt{11}} \\
			     123.6 \,\,\text{ppb}                                &\leq&  \mu                                                 &\leq& 240.2 \,\,\text{ppb}
			\end{array}

	#.	Environment and Climate Change Canada may require the confidence interval since in addition to providing an estimate of the mean (just the midpoint of the CI), it also provides an *estimate of the spread* -- variability in your process -- if :math:`n` is known, without requiring access to the raw data.

		A wide CI gives an indication that you might in fact be polluting too much on some days, and compensating on others, which is not desirable.  The confidence interval's width can also be compared between plants to find the most variable polluters.


.. admonition:: Question

	A concrete slump test is used to test for the fluidity, or workability, of concrete. It's a crude, but quick test often used to measure the effect of polymer additives that are mixed with the concrete to improve workability.

	The concrete mixture is prepared with a polymer additive. The mixture is placed in a cone-shaped mold, in layers, until it is full. The mold is then lifted vertically off the concrete. The height of the mold minus the height of the remaining concrete pile is called the "slump", as shown in this `figure from Wikipedia <https://en.wikipedia.org/wiki/File:Types_of_concrete_slump.jpg>`_.

	.. image:: ../figures/least-squares/concrete-slump.png
		:alt: Three drawings of the result of a slump test. Each shows the cone-shaped mould as a dashed outline, the pile of concrete that remains after the mould is lifted as a solid outline, and the slump as the vertical distance from the top of the mould to the top of the pile. In the drawing labelled Collapse the pile has spread out and the slump is more than half the height of the mould. In the drawing labelled Shear the top of the pile has slid down one side. In the drawing labelled True slump the pile keeps its shape and the slump is small.
		:scale: 70
		:align: center

	Your company provides the polymer additive, and you are developing an improved polymer formulation, call it B, that hopefully provides the same slump values as your existing polymer, call it A. Formulation B costs less money than A, but you don't want to upset, or lose, customers by varying the slump value too much.

	#.	You have a single day to run your tests (experiments). Preparation, mixing times, measurement and clean up take 1 hour, only allowing you to run 10 experiments. Describe all precautions, and why you take these precautions, when planning and executing your experiment. Be very specific in your answer (use bullet points).

	#.	The following slump values were recorded over the course of the day:

		==========  ================
		Additive	Slump value [cm]
		==========  ================
		A           5.2
		A           3.3
		B           5.8
		A           4.6
		B           6.3
		A           5.8
		A           4.1
		B           6.0
		B           5.5
		B           4.5
		==========  ================

		What is your conclusion on the performance of the new polymer formulation (system B)?  Your conclusion must either be "send the polymer engineers back to the lab" or "let's start making formulation B for our customers". Explain your choice clearly.

		To help you, :math:`\overline{x}_A = 4.6` and :math:`s_A = 0.97`. For system B: :math:`\overline{x}_B = 5.62` and :math:`s_B = 0.69`.

		*Note*: In your answer you must be clear on which assumptions you are using and, where necessary, why you need to make those assumptions.

	#.	Describe the circumstances under which you would rather use a paired test for differences between polymer A and B.

	#.	What are the advantage(s) of the paired test over the unpaired test?

	#.	Clearly explain which assumptions are used for paired tests, and why they are likely to be true in this case?

	#.	The slump tests were actually performed in a paired manner, where pairing was performed based on the cement supplier. Five different cement suppliers were used:

		==========  =======================  =======================
		Supplier    Slump value [cm] from A  Slump value [cm] from B
		==========  =======================  =======================
		1           5.2                      5.8
		2           3.3                      4.5
		3           4.6                      6.0
		4           5.8                      5.5
		5           4.1                      6.3
		==========  =======================  =======================

		Use these data, and provide, if necessary, an updated recommendation to your manager.

.. admonition:: Solution

	#.	The basic rule is to control what you can and randomize against what you cannot. Some of these items are:

		*	Control: clean equipment thoroughly between runs.
		*	Control: other factors that might affect the slump: temperature, humidity.
		*	Control: ensure the same person prepares all mixtures, or randomize the allocation of people if you have to use more than 1 person. Don't let person 1 prepare all the A mixtures and person 2 the B mixtures.
		*	Control: mixing times and how the mixture is created could have an effect. This should ideally be done by the same person.
		*	Randomize the order of all the A and B experiments: don't run all the A's, then all the B's, as that will confound with other factors. For example, even though temperature might vary during the day, if we randomize the run order, then we prevent temperature from affecting the results.
		*	Use raw materials (cement, binder, other ingredients) from all possible suppliers. And the supplier raw materials should be representative.

	#.	We will initially assume that :math:`\mu_A = \mu_B`, in other words, the outcome is "let's start making formulation B for our customers". We will construct a confidence interval for the difference, :math:`\mu_B - \mu_A` and interpret that CI.

		*	Assume the slump values within each group are independent, which will be true if we take the precautions above.

		*	With only five values per group we also assume the slump values are normally distributed; the central limit theorem cannot be relied on at this sample size. Then :math:`\overline{x}_A \sim \mathcal{N}\left(\mu_A, \sigma_A^2/n_A \right)` and :math:`\overline{x}_B \sim \mathcal{N}\left(\mu_B, \sigma_B^2/n_B \right)`.

		*	Assume the variances are the same: :math:`\sigma_A^2 = \sigma_B^2 = \sigma^2`: this is required to simplify the next step.

		*	Assume the :math:`\overline{x}_A` and :math:`\overline{x}_B` means are independent. This allows us to calculate a variance value,
			:math:`\mathcal{V} \left\{\overline{x}_B - \overline{x}_A \right\}` from which we can create a :math:`z`-value for :math:`\mu_B - \mu_A`:

			.. math::

					z = \frac{\left(\overline{x}_B - \overline{x}_A \right) - \left(\mu_B - \mu_A\right)}{\sqrt{\mathcal{V} \left\{\overline{x}_B - \overline{x}_A \right\}}}

			That denominator variance can be written as:

			.. math::

				\mathcal{V} \left\{\overline{x}_B - \overline{x}_A\right\} &= \mathcal{V} \left\{\overline{x}_B \right\} + \mathcal{V} \left\{\overline{x}_A\right\}\\
					&= \sigma^2\left(\frac{1}{n_B} + \frac{1}{n_A} \right)

			using our previous assumption that the variances are equal. We can verify this with an :math:`F`-test, but won't do it here.

			Because we do not have an external estimate of the variance, :math:`\sigma^2`, available, we must assume a good estimate for it can be found by  pooling the estimated variances of the group A and B samples (which requires our equal variance assumption from earlier).

			.. math::

				s_P^2 &= \frac{4s_A^2 + 4s_B^2}{4 + 4} \\
				s_P^2 &= \frac{4(0.97)^2 + 4(0.69)^2}{4 + 4} = 0.709\\

			This pooling also gives us 8 degrees of freedom for the :math:`t`-distribution, which is how the :math:`z`-value is distributed.

			Using that :math:`z`-value and filling our assumed difference of zero for the true means, we can construct a 95% confidence interval:

			.. math::

				\begin{array}{rcccl}
					-c_t &\leq& z	&\leq & +c_t \\
					(\overline{x}_B - \overline{x}_A) - c_t \sqrt{s_P^2 \left(\frac{1}{n_B} + \frac{1}{n_A}\right)}	&\leq& \mu_B - \mu_A	&\leq &  (\overline{x}_B - \overline{x}_A) + c_t \sqrt{s_P^2 \left(\frac{1}{n_B} + \frac{1}{n_A}\right)}\\
					1.02 - 2.3 \sqrt{0.709 \left(\frac{1}{5} + \frac{1}{5}\right)} 	&\leq& \mu_B - \mu_A	&\leq& 1.02 + 2.3 \sqrt{0.709 \left(\frac{1}{5} + \frac{1}{5}\right)} \\
					-0.21	&\leq& \mu_B - \mu_A	&\leq&   2.2
				\end{array}

			The statistical conclusion is that these data **do not show a difference between formulation A and B** at the 95% level, since the CI spans zero. However, the practical interpretation is that zero lies close to one end of the CI, and the CI is wide: the data cannot rule out a slump that is as much as 2.2 cm higher with formulation B. This should cause us to stop, and really consider the risk of the statistical conclusion.

			If one of the data points were in error just slightly, or if we ran a single additional experiment, it is quite possible the CI will *not span zero* anymore. In my mind, this risk is too great, and we risk upsetting the customers.

			So my conclusion would be to "send the polymer engineers back to the lab" and have them improve their formulation until the whole CI lies inside the range of slump differences that customers would not notice.

	#.	A paired test should be used when there is something in common *within* pairs of samples in group A and B, but that commonality does not extend between the pairs. Some examples:

		*	Pairing is appropriate: person 1 mixes polymer for test A and B; person 2 mixes polymer for test A and B (but with different time and agitation level than person 1); person 3 mixes ... *etc*
		*	Pairing *not* appropriate: person 1 mixes all the polymer A samples; person 2 mixes all the polymer B samples (pairing won't fix this, and even the unpaired results will be inaccurate - see precautions mentioned above).
		*	Pairing appropriate: you only have enough cement and raw materials to create the concrete mixture for 2 samples: one for A and one for B. You repeat this 5 times, each time using a different supplier's raw materials.

		In other words, pairing applies when each A result has a partner B result that shares the same conditions (the person, the raw materials).

	#.	The one advantage of the paired test is that it will cancel out any effect that is common between the pairs (whether that effect actually affects the slump value or not). Pairing is a way to guard against *potential effect*.

		This makes the test more sensitive to the difference actually being tested for (formulation A vs B) and prevents confounding from the effect we are not testing for (suppliers' raw material).

		Unpaired tests, but with randomization will only prevent us from being misled, however that supplier effect is still present in the 10 experimental values. The 5 difference values used in the paired tests will be free from that effect.

	#.	Pairing requires/assumes that the paired objects have something in common (e.g. a common bias due to the cement raw material). This common bias will be cancelled out once we calculate the difference in measurements.

		*	The difference values calculated, :math:`w_i`, are assumed to be independent. This is likely true in this case because each raw material supplier is different (unrelated) to the other.

		*	With only 5 differences, the :math:`w_i` values are also assumed to be normally distributed, so that the average of these differences, :math:`\overline{w} \sim \mathcal{N}\left(\mu_w, \sigma_w^2/n \right)`; the central limit theorem cannot be relied on at this sample size.

	#.	The 5 difference values are :math:`w_i = \left[ 0.6,\,\, 1.2,\,\, 1.4,\,\, -0.3, \,\, 2.2  \right]` and the average difference value is :math:`\overline{w} = 1.02` and its estimated variance is :math:`s_w^2 = 0.872`.

		.. code-block:: python

			slump_A = np.array([5.2, 3.3, 4.6, 5.8, 4.1])
			slump_B = np.array([5.8, 4.5, 6.0, 5.5, 6.3])
			w = slump_B - slump_A
			n = len(w)
			c_t = stats.t.ppf(0.975, df=n - 1)
			half_width = c_t * np.sqrt(w.var(ddof=1) / n)
			print(f"w_avg = {w.mean():.2f}; variance = {w.var(ddof=1):.3f}; "
			      f"c_t = {c_t:.2f}")
			# w_avg = 1.02; variance = 0.872; c_t = 2.78
			print(f"From {w.mean() - half_width:.2f} to "
			      f"{w.mean() + half_width:.2f}")
			# From -0.14 to 2.18

		Create the :math:`z`-value against the :math:`t`-distribution with 4 degrees of freedom (:math:`c_t = 2.78`), at the 95% confidence level, and unpack it into a confidence interval.

		.. math::

			\begin{array}{rcccl}
				-c_t &\leq& z	&\leq & +c_t \\
				\overline{w} - c_t \sqrt{\frac{s^2}{n}}      &\leq& \mu_w       &\leq &  \overline{w} + c_t \sqrt{\frac{s^2}{n}}\\
				1.02 - 2.78 \sqrt{\frac{0.872}{5}}           &\leq& \mu_w       &\leq &  1.02 + 2.78 \sqrt{\frac{0.872}{5}}\\
				-0.14                                        &\leq& \mu_w       &\leq &  2.18
			\end{array}

		The interpretation is that the true difference in slump, :math:`\mu_w`, when accounting for variation from the cement raw material, is again not statistically significant, at the 95% confidence level.

		Practically though, there is a bit of a risk, because zero lies close to one end of the confidence interval. I would be reluctant to hinge my company's profitability on this result, especially with the fact that there are only 5 pairs.  So my personal conclusion would be to still "send the polymer engineers back to the lab".

.. admonition:: Question

	.. Assignment 3, 2012

	You are planning a series of experiments to test alternative conditions in a store and see which conditions lead to higher sales.

	Which practical steps would you take to ensure independence in the experimental data, when investigating:

	#.	adjustable halogen lighting: **A** = soft and dim lighting and **B** = brighter lighting
	#.	alternative shelving: **A** = solid white metal shelves and **B** = commercial stainless steel racking

.. admonition:: Solution

	*By Cameron DiPietro and Andrew Haines*

	Randomization is expensive and inconvenient; however, the high cost is to ensure that the results attained in each study are not affected by unmeasured disturbances. We also have to take care to control measured disturbances as far as possible.

	#.	To ensure independence when investigating adjustable halogen lighting: A = soft and dim lighting and B = brighter lighting, the following experiments and conditions may be run:

		*	All light fixtures are changed correctly during the swap from A to B and the same scenario from B to A
		*	Keep prices of all products the same during days with A lighting and days with B lighting
		*	Do not inform customers of A to B swap or B to A swap in lighting
		*	Ensure product quality
		*	Use the same amount of voltage throughout the store for each lighting arrangement
		*	Keep the store stocked the same for everyday during experiment
		*	Use random days for each light fixture
		*	Maintain the same advertisements for the store during the study
		*	Do not inform employees of lighting swaps to ensure identical employee to customer relationships
		*	Compensate for any holiday or unexpected short days of store hours
		*	Have employees work randomized shifts to ensure no patterns in employees moods during light fixture swaps
		*	Employees have the same mindset to customers (if a retail business) during both A and B lighting arrangements

		If lighting A and B are installed simultaneously, then it might be possible to even run different tests during the day, randomly allocated.

	#.	To ensure independence when investigating alternative shelving: A = solid white metal shelves and B = commercial stainless steel racking, the following experiments and conditions may be run:

		*	Shelving size remains the same and in the same location
		*	Identical product placement on both shelves A and B, if possible
		*	Being able to control everything other than the variable being studied of shelves
		*	Distances between shelves identical
		*	Ensure employees have the same mindset during each customer visit
		*	Identical number of items per shelf
		*	Same shelf distances from checkout
		*	Clean each shelf in the same manner for both A and B
		*	Keep prices and sales the same throughout the study period

	Clearly the shelf study cannot be easily implemented, since the logistics of unstocking, removing shelf A, replacing with shelf B and restocking them is extremely costly.

	One thing to consider in such cases is to run the experiments in two separate stores that are as similar as possible in all other respects (e.g. built in the area with similar profiles of customers, similar store layout, etc.). With one store for each type of shelving, the shelving is confounded with every other difference between the two stores, so the stores should swap their shelving part-way through the study, or several stores should be used for each type of shelving.

.. admonition:: Question

	.. Assignment 2, 2014

	This question gives you exposure to analyzing a larger data set than seen in the preceding questions.

	Your manager has asked you to describe the flow rate characteristics of the overhead stream leaving the top of the `distillation column <https://en.wikipedia.org/wiki/Fractionating_column>`_ at your plant. You are able to download one month of data, `available from this website <https://openmv.net/info/distillate-flow>`_, from 1 March to 31 March, taken at one minute intervals to answer this question.

.. answer: use Ghassan Marjaba's solution (permission given by email in February 2014).

.. admonition:: Question

	A density analyzer checks incoming solvent shipments; its measurement standard deviation is
	known from calibration records to be :math:`\sigma = 5` kg/m\ :sup:`3`. Months of records for
	this supplier, corrected for the analyzer's own variation, show shipment densities centred at
	776 kg/m\ :sup:`3`, varying with a standard
	deviation of 4 kg/m\ :sup:`3` from shipment to shipment, which we encode as the prior
	:math:`\mu \sim \mathcal{N}(776, 4^2)`. A new shipment is measured 5 times:
	``781, 776, 785, 778, 780`` kg/m\ :sup:`3`.

	#.	Calculate the posterior for this shipment's density mean, and report the 95% credible
		interval. Use the update equations from the section on :ref:`Bayesian estimates and
		credible intervals <univariate_bayes_informative_prior>`.

	#.	Repeat the calculation with a prior so wide it expresses no preference, and compare the
		two intervals.

	#.	The solvent is usable if its density exceeds 775 kg/m\ :sup:`3`. What is the probability
		of that, given the 5 measurements and the supplier records?

.. admonition:: Solution

	#.	The sample average of the 5 measurements is :math:`\overline{x} = 780.0`. The posterior
		precision is :math:`1/4^2 + 5/5^2 = 0.0625 + 0.2 = 0.2625`, so
		:math:`\tau_{\text{post}} = 1/\sqrt{0.2625} = 1.952`, and the posterior mean is
		:math:`(776 \times 0.0625 + 780.0 \times 0.2)/0.2625 = 779.05`. The 95% credible interval
		is :math:`779.05 \pm 1.96 \times 1.952 = [775.2; 782.9]` kg/m\ :sup:`3`.

		.. code-block:: python

			import numpy as np
			from scipy import stats

			d = np.array([781, 776, 785, 778, 780])
			sigma, m0, tau0 = 5.0, 776.0, 4.0
			precision = 1 / tau0**2 + len(d) / sigma**2
			m_post = (m0 / tau0**2 + len(d) * d.mean() / sigma**2) / precision
			tau_post = 1 / np.sqrt(precision)
			lo, hi = stats.norm.ppf([0.025, 0.975], loc=m_post, scale=tau_post)
			print(f"[{lo:.1f}; {hi:.1f}], width {hi - lo:.1f}")
			# [775.2; 782.9], width 7.7

	#.	With a weak prior the posterior is centred at the sample average, with standard
		deviation :math:`\sigma/\sqrt{n} = 5/\sqrt{5} = 2.24`, so the interval is
		:math:`780.0 \pm 1.96 \times 2.24 = [775.6; 784.4]` kg/m\ :sup:`3`. The informative prior
		shifts the interval's centre from 780.0 toward the supplier's long-run 776 (to 779.0),
		and narrows it (7.7 kg/m\ :sup:`3` against 8.8 kg/m\ :sup:`3` wide), since the supplier
		records contribute information the 5 measurements alone do not have.

		.. code-block:: python

			lo, hi = stats.norm.ppf([0.025, 0.975], loc=d.mean(),
			                        scale=sigma / np.sqrt(len(d)))
			print(f"[{lo:.1f}; {hi:.1f}], width {hi - lo:.1f}")
			# [775.6; 784.4], width 8.8

	#.	The area of the posterior from part 1 above 775 kg/m\ :sup:`3` is 0.98.

		.. code-block:: python

			print(f"{1 - stats.norm.cdf(775, m_post, tau_post):.2f}")  # 0.98

.. admonition:: Question

	Two impeller designs are compared in a stirred batch reactor, with :math:`n_A = n_B = 8`
	batches per design, run in randomized order. The average conversions are
	:math:`\overline{x}_A = 64.2\%` and :math:`\overline{x}_B = 67.1\%`, and the two sample
	variances are comparable, pooling to :math:`s_P^2 = 16.0`. Following the section on
	:ref:`the Bayesian comparison of two systems <univariate_bayesian_two_sample>`, calculate the
	probability that impeller B's long-run conversion exceeds impeller A's, and give the
	complementary reading of the same number.

.. admonition:: Solution

	With weak priors and the pooled variance, the posterior for :math:`\mu_B - \mu_A` is a
	:math:`t`-distribution with :math:`8 - 1 + 8 - 1 = 14` degrees of freedom, centred at
	:math:`67.1 - 64.2 = 2.9` and scaled by :math:`\sqrt{16.0 \times (1/8 + 1/8)} = 2.0`. The area
	to the right of zero is :math:`p(\mu_B - \mu_A > 0 \,|\, \text{data}) = 0.92`.

	.. code-block:: python

		from scipy import stats

		print(f"{1 - stats.t.cdf(0, df=14, loc=2.9, scale=2.0):.2f}")  # 0.92
		print(f"{stats.t.cdf(0, df=14, loc=2.9, scale=2.0):.1%}")  # 8.5%

	The complementary reading of the same curve: if impeller B has no effect, a difference at
	least as large as the observed 2.9 percentage points of conversion would arise in 8.5% of such
	comparisons (about 1 in 12).

.. admonition:: Question

	An inspection of 50 gasket seals from a production lot finds 44 that conform to the
	specification.

	#.	Starting from a uniform :math:`\text{Beta}(1, 1)` prior, give the posterior for the lot's
		conforming proportion and its 95% credible interval, following :ref:`the Bayesian
		credible interval for the proportion <univariate_beta_binomial>`.

	#.	Compare the credible interval with the normal-approximation confidence interval, and
		comment on the difference in shape.

	#.	The customer asks for evidence that at least 90% of the lot conforms. What probability
		does the posterior assign to that statement?

.. admonition:: Solution

	#.	Adding the observed counts to the prior's parameters gives
		:math:`p \,|\, \text{data} \sim \text{Beta}(1 + 44, \; 1 + 6) = \text{Beta}(45, 7)`, with
		posterior mean :math:`45/52 = 0.865`. The central 95% of its area gives the credible
		interval :math:`[0.761; 0.943]`.

		.. code-block:: python

			from scipy import stats

			print(f"Posterior mean: {45 / 52:.3f}")  # Posterior mean: 0.865
			lo, hi = stats.beta.ppf([0.025, 0.975], 45, 7)
			print(f"[{lo:.3f}; {hi:.3f}]")  # [0.761; 0.943]

	#.	The sample proportion is :math:`\hat{p} = 44/50 = 0.88`, and the normal-approximation
		interval is :math:`0.88 \pm 1.96\sqrt{0.88 \times 0.12/50} = [0.790; 0.970]`, symmetric
		about 0.88 by construction. The credible interval is not: :math:`\hat{p} = 0.88` lies
		above its centre, since the :math:`\text{Beta}(45, 7)` posterior has the longer left
		tail. The two intervals have similar widths.

		.. code-block:: python

			import numpy as np

			half = 1.96 * np.sqrt(0.88 * 0.12 / 50)
			print(f"[{0.88 - half:.3f}; {0.88 + half:.3f}]")  # [0.790; 0.970]

	#.	The posterior's area above 0.90 is 0.25. The inspection does not support the customer's
		statement: the posterior gives it a probability of 0.25. A larger sample is needed to
		settle it either way.

		.. code-block:: python

			print(f"{1 - stats.beta.cdf(0.90, 45, 7):.2f}")  # 0.25
