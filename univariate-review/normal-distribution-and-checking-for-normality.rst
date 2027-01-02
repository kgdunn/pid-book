Normal distribution
====================

Before introducing the normal distribution, we first look at two important concepts: the Central limit theorem, and the concept of independence. Both concepts are used in important derivations, based on the normal distribution.

.. _central_limit_theorem:

Central limit theorem
~~~~~~~~~~~~~~~~~~~~~

.. youtube:: https://www.youtube.com/watch?v=32EIklHEhyE&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=9

The :index:`Central limit theorem` plays an important role in the theory of probability and in the derivation of the normal distribution. We don't prove this theorem here, but we only use the result that:

	Take :math:`n` independent values *from any one distribution* that has a finite variance, and calculate their average. If this is repeated many times, the averages follow a distribution that comes closer to the normal distribution as :math:`n` increases, whatever the shape of the original distribution.

The condition of finite variance is true for almost all systems of practical interest.

.. image:: ../figures/univariate/CLT-derivation.png
	:alt: A diagram of three steps joined by two arrows. A box reads: any distribution with finite variance. The first arrow, labelled take independent samples, leads to the values x1, x2, x3, x4 up to xn. The second arrow, labelled calculate the average of these n samples, leads to the symbol for the average, x-bar.
	:align: center

The critical requirement for the central limit theorem to be true is that the samples used to compute that average are independent of each other. Note: we **do not** require the original data to be normally distributed. This is a common misconception though.

Imagine a case where we are throwing dice. The distributions, shown below, are obtained when we throw a die :math:`M` times and we plot the distribution of the *average* of these :math:`M` throws.

.. image:: ../figures/univariate/simulate-CLT.png
	:alt: Six histograms of 500 values each, all on a horizontal axis from 1 to 6: one throw of a die, and the average of two, 4, 6, 8 and 10 throws. For one throw the six bars have similar heights. As the number of throws in the average increases, the histogram becomes narrower, with its peak near 3.5, and takes the bell shape of the normal distribution.
	:align: center

As one sees from the above figures, the distribution from these averages quickly takes the shape of the so-called *normal distribution*. As :math:`M` increases, the y-axis starts to form a peak.  Try it yourself:

.. code-block:: python

	import numpy as np
	import pandas as pd
	from plotly.subplots import make_subplots
	import plotly.graph_objects as go

	N = 500

	# Throw N six-sided dice, ten times.
	throws = np.random.randint(1, 7, size=(10, N))

	groupings = [(1, "One throw", 6),
	             (2, "Average of two throws", 8),
	             (4, "Average of 4 throws", 8),
	             (6, "Average of 6 throws", 8),
	             (8, "Average of 8 throws", 12),
	             (10, "Average of 10 throws", 12)]

	fig = make_subplots(rows=2, cols=3,
	                    subplot_titles=[g[1] for g in groupings])
	for k, (m, _label, bins) in enumerate(groupings):
	    averages = throws[:m].mean(axis=0)
	    fig.add_trace(
	        go.Histogram(x=averages, nbinsx=bins, showlegend=False),
	        row=k // 3 + 1, col=k % 3 + 1,
	    )
	fig.show()

The same happens with a biased die. The average of :math:`n` throws has the same mean as one throw,
and its standard deviation is that of one throw divided by :math:`\sqrt{n}`.

.. interactive:: averages
	:ask: Bias the die any way you like. What shape does the average of many throws take?

	.. figure:: ../figures/univariate/clt-biased-dice.png
		:width: 900px
		:align: center
		:alt: Twelve distributions in three rows: a fair die, a die that shows mostly 1, and a die that shows only 1 and 4. The columns are one throw, and the average of 2, 5 and 20 throws, with the curve of a normal distribution over the averages. The distributions of one throw have three different shapes. For 20 throws all three are narrow, have the shape of the normal distribution and follow the curve.

		Three dice, and the distribution of the average of 2, 5 and 20 throws. The curve is the
		normal distribution with the same mean and standard deviation.

What is the engineering significance of this averaging process (which is really just a weighted sum)?  Many of the quantities we measure are bulk properties, such as viscosity, density, or particle size. We can conceptually imagine that the bulk property measured is the combination of the same property, measured on smaller and smaller components. When a bulk property is the sum or average of the same property over many small, independent parts, its distribution tends to the normal distribution, even if the distribution for one part is not normal. Density is such a property.

Independence
~~~~~~~~~~~~~~~~~~~~~

The assumption of :index:`independence` is widely used in statistical work and is a condition for using the central limit theorem.

.. note:: Two observations are independent when knowing the value of one tells us nothing about the value of the other. Taking the samples *at random* from the population is the usual way to make this true.

We frequently violate this assumption of independence in engineering applications. Think about these
examples for a while. They are adapted from Henrik Dahl, "`Teaching Independence
<https://doi.org/10.1111/j.1467-9639.1994.tb00682.x>`_", *Teaching Statistics*, **16** (2), 34-37, 1994.

-	A questionnaire is given to a group of people. What happens if they discuss the questionnaire in sub-groups prior to handing it in?

		We are not going to receive :math:`n` independent answers, rather we will receive as many independent opinions as there are sub-groups.

-	The rainfall amount, recorded every day, over the last 30 days.

		These data are not independent: if it rains today, it can likely rain tomorrow as the weather usually stays around for some days. These data are not useful as a representative sample of typical rainfall, however they are useful for complaining about the weather. Think about the case if we had considered rainfall in hourly intervals, rather than daily intervals.

-	The snowfall, recorded on 3 January for every year since 1976: independent or not?

		These sampled data will be independent.

-	The impurity values in the last 100 batches of product produced is shown below. Which of the 3 time sequences has independent values?

	In chemical processes there is often a transfer from batch-to-batch: we usually use the same lot of raw materials for successive batches, the batch reactor may not have been cleaned properly between each run, and so on. It is very likely that two successive batches (:math:`k` and :math:`k+1`) are somewhat related, and less likely that batch :math:`k` and :math:`k+2` are related. In the figure below, can you tell which sequence of values are independent?

	.. image:: ../figures/univariate/simulate-independence.png
		:alt: Three time-series plots of 100 batches, one below the other, labelled Sequence 1, Sequence 2 and Sequence 3, each with values between about 40 and 135 against the batch number. Sequence 1 moves in slow waves: each value lies close to the one before it. Sequence 2 jumps up and down with no visible pattern. Sequence 3 alternates: a high value is usually followed by a low value.
		:align: center

	Sequence 2 (sequence 1 is positively correlated, while sequence 3 is negatively correlated).

-	We need a highly reliable pressure release system. Manufacturer A sells a system that fails 1 in every 100 occasions, and manufacturer B sells a system that fails 3 times in every 1000 occasions. Given this information, answer the following:

		-	The probability that system A fails: :math:`p(\text{A}_\text{fails}) = 1/100`
		-	The probability that system B fails: :math:`p(\text{B}_\text{fails}) = 3/1000`
		-	The probability that both system A and system B fail at the same time: :math:`p(\text{both A and B fail}) = \frac{1}{100} \cdot \frac{3}{1000} = 3 \times 10^{-5}`, but only if system A and B are totally independent.
		-	For the previous question, what does it mean for system A to be totally independent of system B?

				It means that the failure of system A tells us nothing about whether system B will fail: the two share no common cause of failure, such as the same fouling service, power supply, maintenance procedure or manufacturing defect.

		-	How would the probability of both A and B failing simultaneously change if A and B were not independent?

				If a common cause can fail both systems, the probability of both failing simultaneously is higher than :math:`3 \times 10^{-5}`; it can be as high as 3/1000.

.. See Hodges and Lehmann (1970): there is a whole Chapter devoted to it.



Formal definition for the normal distribution
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. youtube:: https://www.youtube.com/watch?v=_WQxr7yBw8k&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=10

.. index::
	single: normal distribution; formal definition

.. math:: p(x) = \dfrac{1}{\sqrt{2\pi \sigma^2}}e^{-\dfrac{\left(x-\mu\right)^2}{2\sigma^2}}

.. image:: ../figures/univariate/normal-distribution-standardized.png
	:align: center
	:width: 900px
	:scale: 70
	:alt: The curve of the normal distribution with a mean of 0 and a standard deviation of 1: the probability density p(x) against x, from -4 to 4. The curve is symmetric about x = 0, where it peaks at 0.4. Three arrows from the centre mark a distance of one, two and three standard deviations, to x = 1, 2 and 3.

-	:math:`x` is the variable of interest

-	:math:`p(x)` is the probability density at :math:`x`; the probability that :math:`x` lies in an interval is the area under :math:`p(x)` over that interval

-	:math:`\mu` is the population average for the distribution (first parameter)

-	:math:`\sigma` is the population standard deviation for the distribution, and is always a positive quantity (second parameter)

Some questions:

#.	What is the maximum value of :math:`p(x)` and where does it occur, using the formula above?

#.	What happens to the shape of :math:`p(x)` as :math:`\sigma` gets larger ?

#.	What happens to the shape of :math:`p(x)` as :math:`\sigma \rightarrow 0` ?

#.	Fill out this table:

	.. csv-table::
	   :header: :math:`x`, :math:`\sigma`, :math:`\mu`, :math:`p(x)`
	   :widths: 30, 30, 30, 80

		0, 1, 0,
		1, 1, 0,
		-1, 1, 0,

To calculate the point on the curve :math:`p(x)` we use the ``norm.pdf(...)`` function from ``scipy.stats``. It requires you specify the two parameters:

	.. code-block:: python

		from scipy.stats import norm

		# x=0, mu=0, and sigma=1
		# This is the maximum of the curve
		print(round(norm.pdf(x=0, loc=0, scale=1), 7))  # 0.3989423

		# x=1, mu=0, and sigma=1
		print(round(norm.pdf(x=1, loc=0, scale=1), 7))  # 0.2419707

		# x=-1, mu=0, and sigma=1
		# It is symmetrical
		print(round(norm.pdf(x=-1, loc=0, scale=1), 7))  # 0.2419707

		# x=+3, mu=0, and sigma=1
		# This is at a point very far from center
		print(round(norm.pdf(x=+3, loc=0, scale=1), 7))  # 0.0044318

Some useful points:

	-	The total area from :math:`x=-\infty` to :math:`x=+\infty` is 1.0. The area up to a finite value of :math:`x` has no closed-form expression, so it is calculated numerically or read from tables.

	-	:math:`\sigma` is the distance from the mean, :math:`\mu`, to the :index:`point of inflection <single: inflection point>`

	-	The normal distribution only requires two parameters to describe it: :math:`\mu` and :math:`\sigma`

	-	The area from :math:`x = \mu - \sigma` to :math:`x = \mu + \sigma` is about 68% (68.3% to three figures) of the distribution. So we have a probability of about 16% of seeing an :math:`x` value greater than :math:`\mu + \sigma`, and also 16% of :math:`x < \mu - \sigma`

	-	The :index:`tail <single: tail, in a histogram>` area outside :math:`\mu \pm 2\sigma` is about 5% (2.275% in each tail)


It is more useful to calculate the area under :math:`p(x)` from :math:`x=-\infty` to a particular point :math:`x`. This is called the cumulative distribution, and is discussed more fully in :ref:`the next section <univariate_check_for_normality_qqplot>`.

	.. code-block:: python

		from scipy.stats import norm

		# gives area from -Inf to -1,
		# for mu=0, sigma=1
		print(round(norm.cdf(-1, loc=0, scale=1), 7))  # 0.1586553

		# Gives area from -Inf to +1,
		# for mu=0, sigma=1
		print(round(norm.cdf(1, loc=0, scale=1), 7))  # 0.8413447

		# Spread is wider, but the
		# fractional area is the same
		print(round(norm.cdf(3, loc=0, scale=3), 7))  # 0.8413447


You might still find yourself having to refer to tables of cumulative area under the normal distribution, instead of using the ``norm.cdf()`` function (for example in a test or exam). If you look at the appendix of most statistical texts you will find these tables, and there is one :ref:`at the end of this chapter <univariate_statistical_tables>`. Since these tables cannot be produced for all combinations of mean and standard deviation parameters, they use what is called :index:`standard form`.

.. youtube:: https://www.youtube.com/watch?v=hkHJ5dc2l4c&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=11

.. math::

	z_i = \frac{x_i - \text{mean}}{\text{standard deviation}}

The values of the mean and standard deviation are either the population parameters, if known, or using the best estimate of the mean and standard deviation from the sampled data. The transformed quantity is called the :index:`z-value` (or :math:`z`-deviate).

For example, if our values of :math:`x_i` come from a normal distribution with mean of 34.2 and variance of 55. Then we could write :math:`x \sim \mathcal{N}(34.2, 55)`, which is short-hand notation of saying the same thing. The equivalent :math:`z`-values for these :math:`x_i` values would be: :math:`z_i = \dfrac{x_i - 34.2}{\sqrt{55}}`.

This transformation to standard form **does not change the distribution** of the original :math:`x`, it only changes the parameters of the distribution. You can easily prove to yourself that :math:`z` is normally distributed as :math:`z \sim \mathcal{N}(0.0, 1.0)`; the :index:`standard normal distribution <single: normal distribution; standard>` has mean of zero and unit variance. So statistical tables only report the area under the distribution of a :math:`z` value with mean of zero, and unit variance.

This is a common statistical technique, to :index:`standardize a variable`, which we will see several times. Standardization takes our variable from :math:`x \sim \mathcal{N}(\text{some mean}, \text{some variance})` and converts it to :math:`z \sim \mathcal{N}(0.0, 1.0)`. It is just as easy to go backwards, from a given :math:`z`-value and return back to our original :math:`x`-value.

The units of :math:`z` are dimensionless, no matter what the original units of :math:`x` were. Standardization also allows us to straightforwardly compare 2 variables that may have different means and spreads. For example if our company has two reactors at different locations, producing the same product. We can standardize a variable of interest, e.g. viscosity, from both reactors and then proceed to use the standardized variables to compare performance.

Consult a statistical table found in most statistical textbooks for the normal distribution, such as the one found at the :ref:`end of this chapter <univariate_statistical_tables>`. Make sure you can firstly understand how to read the table. Secondly, duplicate a few entries in the table using ``norm.cdf()``. Complete these small exercises by estimating what the rough answer should be. Use the tables first, then use ``norm.cdf()`` to get a more accurate estimate.

#.	Assume :math:`x`, the measurement of biological activity for a drug, is normally distributed with mean of 26.2 and standard deviation of 9.2. What is the probability of obtaining an activity reading less than or equal to 30.0?

	.. code-check: skip fill-in-the-blank exercise; the reader supplies sigma

	.. code-block:: python

		# We know that the probability should be 50%
		# if the activity is equal to the mean.
		from scipy.stats import norm

		x = 26.2
		mu = 26.2
		sigma = ____
		norm.cdf(x, loc=mu, scale=sigma)

		# Now modify this above to answer the question.


#.	Assume :math:`x` is the yield for a batch process, with mean of 85 g/L and **variance** of 16 :math:`\text{g}^2.\text{L}^{-2}`. What proportion of batch yield values lie between 75 and 95 g/L?

	.. code-check: skip fill-in-the-blank exercise; the reader supplies the limits

	.. code-block:: python

		import numpy as np
		from scipy.stats import norm

		mu = 85              # g/L
		sigma = np.sqrt(16)  # g/L
		x_left = ___
		area_left_tail = norm.cdf(x_left,
		                          loc=mu,
		                          scale=sigma)

		x_right = ___
		area_right_tail = norm.cdf(x_right,
		                           loc=mu,
		                           scale=sigma)

		# Now subtract the two areas to get
		# the answer. Why?

.. _univariate_check_for_normality_qqplot:

Checking for normality: using a q-q plot
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	single: quantile-quantile plot (q-q plot)
	single: normal distribution; check if

.. youtube:: https://www.youtube.com/watch?v=CIPvEjMO2Y0&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=12

Often we are not sure if a sample of data can be assumed to be normally distributed. This section shows you how to test whether the data are normally distributed, or not.

Before we look at this method, we need to introduce the concept of the inverse :index:`cumulative distribution` function (inverse CDF). Recall the **cumulative distribution** is the area underneath the distribution function, :math:`p(z)`, which goes from :math:`-\infty` to :math:`z`. For example, the area from :math:`-\infty` to :math:`z=-1` is about 16%, as we showed earlier, and we can use the ``norm.cdf()`` function to verify that.

.. index:: inverse cumulative distribution

Now the **inverse cumulative distribution** is used when we know the area, but want to get back to the value along the :math:`z`-axis. For example, below which value of :math:`z` does 95% of the area lie for a standardized normal distribution?  Answer: :math:`z=1.64`. We use ``norm.ppf(0.95, loc=0, scale=1)`` to calculate this value. The name ``ppf`` stands for percent point function, which is another name for the `quantile <https://en.wikipedia.org/wiki/Quantile>`_ function: we give it the area and it returns the :math:`z`-value, e.g. ``norm.ppf(0.5)`` gives 0.0.

.. image:: ../figures/univariate/show-norm-cdf-and-ppf.png
	:width: 900px
	:scale: 60 %
	:align: right
	:alt: The cumulative area under the normal distribution against z, from -4 to 4: an S-shaped curve that rises from 0 to 1 and passes 0.5 at z = 0. One arrow starts at z = -0.5, goes up to the curve and across to an area of about 0.31, with the note: start with z, read off the area, norm.cdf. A second arrow starts at an area of about 0.84, goes across to the curve and down to z = 1, with the note: start with the area, read off z, norm.ppf.

On to checking for normality. We start by first constructing some quantities that we would expect for truly normally distributed data. Secondly, we construct the same quantities for the actual data. A plot of these 2 quantities against each other will reveal if the data are normal, or not.

#.	Imagine we have :math:`N` observations which are normally distributed. Sort the data from smallest to largest. The first data point should be the :math:`(1/N \times 100)` percentile, the next data point is the :math:`(2/N \times 100)` percentile, the middle, sorted data point is the 50th percentile, :math:`(1/2 \times 100)`, and the last, sorted data point is the :math:`(N/N \times 100)` percentile.

	The middle, sorted data point from this truly normal distribution must have a :math:`z`-value on the standardized scale of 0.0 (we can verify that by using ``norm.ppf(0.5)``). By definition, 50% of the data should lie below this mid point. The first data point will be at ``norm.ppf(1/N)``, the second at ``norm.ppf(2/N)``, the middle data point at ``norm.ppf(0.5)``, and so on. In general, the :math:`i^\text{th}` sorted point should be at ``norm.ppf((i-0.5)/N)``, for values of :math:`i = 1, 2, \ldots, N`. We subtract off 0.5 by convention to account for the fact that ``norm.ppf(1.0) = inf``. So we construct this vector of theoretically expected quantities from the inverse cumulative distribution function.

	.. code-block:: python

		import numpy as np
		from scipy.stats import norm

		N = 10
		index = np.arange(1, N + 1)
		P = (index - 0.5) / N
		print(P)
		# [0.05 0.15 0.25 0.35 0.45 0.55 0.65 0.75 0.85 0.95]

		theoretical_quantity = norm.ppf(P)
		print(theoretical_quantity.round(2))
		# [-1.64 -1.04 -0.67 -0.39 -0.13  0.13  0.39  0.67  1.04  1.64]

#.	We also construct the actual quantiles for the sampled data. First, standardize the sampled data by subtracting off its mean and dividing by its standard deviation. Here is an example of 10 batch yields (see actual values below). The mean yield is 80.1 and the standard deviation is 8.35. The standardized yields are found by subtracting off the mean and dividing by the standard deviation. Then the standardized values are sorted. Compare them to the theoretical quantities.

	.. code-block:: python

		yields = np.array([86.2, 85.7, 71.9, 95.3, 77.1,
		                   71.4, 68.9, 78.9, 86.9, 78.4])
		mean_yield = yields.mean()
		sd_yield = yields.std(ddof=1)
		print(f"mean = {mean_yield:.1f}, sd = {sd_yield:.2f}")
		# mean = 80.1, sd = 8.35

		yields_z = (yields - mean_yield) / sd_yield
		yields_z_sorted = np.sort(yields_z)
		print(yields_z_sorted.round(2))
		# [-1.34 -1.04 -0.98 -0.36 -0.2  -0.14  0.67  0.73  0.82  1.82]

		print(theoretical_quantity.round(2))
		# [-1.64 -1.04 -0.67 -0.39 -0.13  0.13  0.39  0.67  1.04  1.64]

#.	The final step is to plot this data in a suitable way. If the sampled quantities match the theoretical quantities, then a scatter plot of these numbers should form a 45 degree line.

	.. code-block:: python

		import pandas as pd

		pd.options.plotting.backend = "plotly"

		fig = pd.DataFrame(
		    {"theoretical": theoretical_quantity,
		     "sample":      yields_z_sorted}
		).plot.scatter(x="theoretical", y="sample")
		fig.add_scatter(x=[-2, 2], y=[-2, 2], mode="lines",
		                name="45 degree line")
		fig.show()

	.. image:: ../figures/univariate/qqplot-derivation.png
		:align: left
		:scale: 30
		:width: 900
		:alt: A scatter plot of the standardized, sorted yield values against the theoretical normal quantiles, both from -2 to 2, with a dashed 45 degree line. The ten points lie close to the line.


The ``probplot`` function in ``scipy.stats`` calculates the points of a q-q plot directly from the
raw data. It leaves the sample values in their original units, and it places the points at slightly
different theoretical quantiles than ``norm.ppf((i-0.5)/N)`` gives. It also returns the slope and
intercept of the least squares line through the points. On this scale that line is the reference, in
place of the 45 degree line.

.. code-block:: python

	from scipy.stats import probplot

	(osm, osr), (slope, intercept, r) = probplot(
	    yields, dist="norm")
	print(osm.round(2))
	# [-1.5  -0.98 -0.65 -0.37 -0.12  0.12  0.37  0.65  0.98  1.5 ]

	fig = pd.DataFrame(
	    {"theoretical quantile": osm,
	     "yields":                osr}
	).plot.scatter(x="theoretical quantile",
	               y="yields")
	fig.add_scatter(x=osm, y=intercept + slope * osm,
	                mode="lines", name="reference line")
	fig.show()

.. image:: ../figures/univariate/qqplot-basic-and-envelope.png
	:alt: Two q-q plots of the same ten yield values, in percent, from about 69 to 95, against the theoretical quantile, from about -1.6 to 1.6. In the left plot, titled Basic q-q plot, in the original units, the ten points lie close to a straight reference line. The right plot, titled With a 95% confidence envelope, adds a dashed curve on each side of the line, and all ten points lie between the two curves.
	:align: center
	:scale: 100

Keeping the :math:`y`-axis (sample quantiles) in the original units makes interpretation easier. We
expect some departure from the reference line due to the fact that these are only a sample of data.
However, large deviations indicates the data are not normally distributed. An error region, or
confidence envelope, may be superimposed around the reference line, as in the right-hand panel.

The q-q plot, quantile-quantile plot, shows the quantiles of 2 distributions against each other. In fact, we can use the horizontal axis for any distribution, it need not be the theoretical normal distribution. We might be interested if our data follow an :math:`F`-distribution then we could use the quantiles for that theoretical distribution on the horizontal axis.

We can use the q-q plot to compare any 2 *samples of data*, even if they have different values of :math:`N`, by calculating the quantiles for each sample at different step quantiles (e.g. 1, 2, 3, 4, 5, 10, 15, .... 95, 96, 97, 98, 99), then plot the q-q plot for the two samples. You can calculate quantiles for any sample of data using the ``np.quantile`` function. The example below draws 2000 values from an :math:`F`-distribution and plots them against the theoretical quantiles of the normal distribution.

.. code-block:: python

	import pandas as pd
	from scipy.stats import f, probplot

	pd.options.plotting.backend = "plotly"

	# 2000 values from F-distribution
	rand_f = f.rvs(dfn=200, dfd=150, size=2000)

	# looks sort of normally distributed
	fig = pd.Series(rand_f).plot.hist(
	    histnorm="probability density",
	    title="Are these data from a normal distribution?",
	)
	fig.update_layout(yaxis_title_text="Relative density")
	fig.show()

	# But your eye is being fooled ...
	# See the heavy tail in the q-q plot.
	osm, osr = probplot(rand_f, dist="norm",
	                    fit=False)
	fig = pd.DataFrame(
	    {"theoretical quantile": osm,
	     "sample":                osr}
	).plot.scatter(x="theoretical quantile",
	               y="sample")
	fig.show()

.. image:: ../figures/univariate/qqplot-comparison.png
	:alt:   Histogram of 2000 F-distributed values, beside their q-q plot against the normal distribution
	:align: center

Even though the histogram of the :math:`F`-distribution samples looks normal to the eye (left), the q-q plot (right) quickly confirms it is definitely not normal, particularly, that the right-tail is too heavy.

The way in which the points leave the line shows how the data differ from the normal distribution.

.. interactive:: qq-plot
	:ask: Which of the samples A to D comes from a normal distribution?

	.. figure:: ../figures/univariate/qqplot-four-samples.png
		:width: 900px
		:align: center
		:alt: Histograms, and q-q plots below them, of four samples of 50 standardized values. A, uniform: the points form an S, above the line at the left end and below it at the right end. B, normal: the points follow the line, and all of them lie inside the envelope. C, long right tail: the points form a curve that lies above the line at both ends and below it in the middle. D, two long tails: the points lie below the line at the left end and above it at the right end.

		Four samples of 50 values. The band around each line is the 95% confidence envelope, and the
		points outside it are orange.

Introduction to confidence intervals from the normal distribution
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

We introduce the concept of confidence intervals here as a straightforward application of the normal distribution, Central limit theorem, and standardization.

Suppose we have a quantity of interest from a process, such as the daily profit. We have many measurements of this profit, and we can easily calculate the **average** profit. But we know that if we take a different data set of profit values and calculate the average, we will get a similar, but different average. Since we will never know the true population average, the question we want to answer is:

	What is the range within which the true (population) average value lies?  E.g. give a range for the true, but unknown, daily profit.

This range is called a :index:`confidence interval`, and we study them :ref:`in more depth later on <univariate_confidence_intervals>`. We will use an example to show how to calculate this range.

Let's take :math:`n` values of this daily profit value, let's say :math:`n=5`.

#.	An estimate of the population mean is given by :math:`\overline{x} = \displaystyle  \dfrac{1}{n}  \sum_{i=1}^{n}{x_i}\qquad\qquad` (we :ref:`saw this before <univariate_calculate_mean>`)

#.	The estimated population variance is :math:`s^2 =\displaystyle  \frac{1}{n-1}\sum_{i=1}^{n}{(x_i - \overline{x})^2}\qquad` (we also :ref:`saw this before <univariate_calculate_variance>`)

#.	This is new: the estimated mean, :math:`\overline{x}`, is a value that is also normally distributed with mean of :math:`\mu` and variance of :math:`\sigma^2/n`. This requires the :math:`x_i` values to be independent of each other. The result is exact when the :math:`x_i` come from a normal distribution, and an approximation that improves as :math:`n` increases when they do not.

	Mathematically we write: :math:`\displaystyle \overline{x} \sim \mathcal{N}\left(\mu, \sigma^2/n\right)`.

	This important result helps answer our question above. It says that repeated estimates of the mean will be an accurate, unbiased estimate of the population mean, and interestingly, the variance of that estimate is decreased by using a greater number of samples, :math:`n`, to estimate that mean. This makes intuitive sense: the more **independent** samples of data we have, the *better* our estimate ("better" in this case implies lower error, i.e. lower variance).

	We can illustrate this result as shown below:

	.. image:: ../figures/univariate/explain-confidence-interval.png
		:alt:	The distribution of the raw data, and the narrower distribution of the sample mean
		:scale: 70
		:width: 900
		:align: center

	The true population (but unknown to us) profit value is $700.

	-	The 5 samples come from the distribution given by the thinner line: :math:`\displaystyle x \sim \mathcal{N}\left(\mu, \sigma^2\right)`
	-	The :math:`\overline{x}` average comes from the distribution given by the thicker line: :math:`\displaystyle \overline{x} \sim \mathcal{N}\left(\mu, \sigma^2/n\right)`.

#.	Creating :math:`z` values for each :math:`x_i` raw sample point:

	.. math::

		z_i = \frac{x_i - \mu}{\sigma}

#.	The :math:`z`-value for :math:`\overline{x}` would be:

	.. math::

		z = \dfrac{\overline{x} - \mu}{\sigma / \sqrt{n}}

	which subtracts off the unknown population mean from our estimate of the mean, and divides through by the standard deviation for :math:`\overline{x}`. We can illustrate this as:

	.. image:: ../figures/univariate/explain-confidence-interval-normalized.png
		:alt:	Both distributions on the z scale; dashed lines contain 95% of the sample mean's distribution
		:scale: 70
		:width: 900
		:align: center

#.	Using the known normal distribution for :math:`\displaystyle \overline{x} \sim \mathcal{N}\left(\mu, \sigma^2/n\right)`, we can find the vertical, dashed red lines shown in the previous figure, that contain 95% of the area under the distribution for :math:`\overline{x}`.

#.	These vertical lines are symmetrical about 0, and we will call them :math:`-c_n` and :math:`+c_n`, where the subscript :math:`n` refers to the fact that they are from the normal distribution (it doesn't refer to the :math:`n` samples). From the preceding section on q-q plots we know how to calculate the :math:`c_n` value: using ``norm.ppf(1 - 0.05/2)``, so that there is 2.5% area in each tail.

#.	Finally, we construct an interval for the true population mean, :math:`\mu`, using the standard form:

	.. _univariate_eqn_CI-mean-variance-known:

	.. math::
			:label: CI-mean-variance-known

			\begin{array}{rcccl}
				  - c_n                                      &\leq& z                                                        &\leq &  +c_n\\
				  - c_n                                      &\leq& \displaystyle \frac{\overline{x} - \mu}{\sigma/\sqrt{n}} &\leq &  +c_n\\
				\overline{x}  - c_n \dfrac{\sigma}{\sqrt{n}} &\leq&  \mu                                                     &\leq& \overline{x}  + c_n\dfrac{\sigma}{\sqrt{n}} \\
				  \text{LB}                                  &\leq&  \mu                                                     &\leq& \text{UB}
			\end{array}

	Notice that the lower and upper bound are a function of the known sample mean, :math:`\overline{x}`, the values for :math:`c_n` which we chose, the known sample size, :math:`n`, and the unknown population standard deviation, :math:`\sigma`.

	So to estimate our bounds we must know the value of this population standard deviation. This is uncommon: it happens when a long history of data fixes the standard deviation, as in the :ref:`external estimate of spread <univariate-external-internal-spread>` used later in the chapter. There is also a hypothetical example in :ref:`the next section <univariate_confidence_interval_t_distribution>` to illustrate the calculations.

	The :math:`t`-distribution is required to remove this impractical requirement of knowing the population standard deviation.
