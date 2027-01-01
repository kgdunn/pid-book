Testing for differences and similarity
========================================

.. index::
	single: tests for differences
	see: significant difference; tests for differences

.. youtube:: https://www.youtube.com/watch?v=46qtZRg5nEg&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=16

These sort of questions often arise in data analysis:

	- We want to change to a cheaper material, B. Does it work as well as A?
	- We want to introduce a new catalyst B. Does it improve our product properties over the current catalyst A?

Either we want to check that the data are consistent with no change, or to show that there has been a change. Notice that in both the above cases we are testing the population mean (location). Has the mean shifted or is it the same?  There are also tests for changes in variance (spread), which we will cover. We will work with an example throughout this section.

*Example*: A process operator needs to verify that a new form of feedback control on the batch reactor leads to improved yields. Yields under the current control system, A, are compared with yields under the new system, B. The last ten runs with system A are compared to the next 10 sequential runs with system B. The data are shown in the table, and shown in graphical form as well. (Note that the box plot uses the median, while the plots on the right show the mean.)

.. image:: ../figures/univariate/system-comparison-boxplot-plots.png
	:alt: Three panels of the batch yield, in percent, for two trials. The left panel has a box plot for system A and one for system B. For A the median is 80.5, the box runs from 75 to 82, the whiskers from 69 to 87, and one outlier lies at 93. For B the median is 83, the box runs from 80 to 86 and the whiskers from 72 to 93. The middle panel shows the ten yields of A against the run order, with a horizontal line at their mean of 79.89. The right panel shows the ten yields of B in the same way, with a line at their mean of 82.93.
	:scale: 60
	:align: center

.. image:: ../figures/univariate/system-comparison-wikitable.png
	:alt: A table of 20 experiments, with the experiment number, the feedback system and the yield. Experiments 1 to 10 used system A, with yields of 92.7, 73.3, 80.5, 81.2, 87.1, 69.2, 81.9, 73.9, 78.6 and 80.5: a mean of 79.89 and a standard deviation of 6.81. Experiments 11 to 20 used system B, with yields of 83.5, 78.9, 82.7, 93.2, 86.3, 74.7, 81.6, 92.4, 83.6 and 72.4: a mean of 82.93 and a standard deviation of 6.70.
	:align: center

.. code-block:: python

	import pandas as pd

	pd.options.plotting.backend = "plotly"

	# Generate the boxplot
	A = [92.7, 73.3, 80.5, 81.2, 87.1,
	     69.2, 81.9, 73.9, 78.6, 80.5]
	B = [83.5, 78.9, 82.7, 93.2, 86.3,
	     74.7, 81.6, 92.4, 83.6, 72.4]

	data = pd.concat([
	    pd.DataFrame({"observe": A, "method": "A"}),
	    pd.DataFrame({"observe": B, "method": "B"}),
	])

	fig = data.plot.box(
	    x="method", y="observe",
	    title="Batch yield (%) for two trials",
	)
	fig.show()

We address the question of whether or not there was a *significant difference* between system A and B. A significant difference means that when system B is compared to a suitable reference, that the data give strong evidence that the long run implementation of B will lead, in general, to a different yield (%). We want to be sure that any change in the 10 runs under system B were not *only due to chance*, because system B will cost us $100,000 to install, and $20,000 in annual software license fees.

	*Note*: those with a traditional statistical background will recognize the yield example as a
	:index:`one-sided <single: hypothesis test; one-sided>`
	:index:`hypothesis test <single: hypothesis test>`, because it asks only whether system B gives
	a significant increase. Rather than casting the calculation as a formal hypothesis test with a
	fixed cut-off, we report the probability of seeing a difference at least as large as the observed
	one when system B has no effect; the underlying calculation is the same. That probability lets
	you weigh the risk against the cost of the change, instead of returning a clear-cut yes/no
	answer. The two-sided question, whether B changes the result in either direction, is answered
	with a confidence interval
	:ref:`at the end of this section <univariate-difference-confidence-interval>`.

There are two main ways to test for a significant increase or significant decrease.

Comparison to a long-term reference set
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	single: long-term reference set

Continuing the above example we can compare the past 10 runs from system B with the 10 runs from system A. The average difference between these runs is :math:`\overline{x}_B - \overline{x}_A = 82.93 - 79.89 = 3.04` units of improved yield. Now, if we have a long-term reference data set available, we can compare if any 10 historical, sequential runs from system A, followed by another 10 historical, sequential runs under system A had a difference that was this great. If not, then the difference seen with system B is unlikely to be caused by chance alone.

Here's the procedure:

	#.	Imagine that we have 300 historical data points from this system, tabulated in time order: yield from batch 1, 2, 3 ... (the data are available on the `website <https://openmv.net/info/batch-yields>`_).

	#.	Calculate the average yields from batches 1 to 10. Then calculate the average yield from batches 11 to 20. Notice that this is exactly like the experiment we performed when we acquired data for system B: two groups of 10 batches, with the groups formed from sequential batches.

	#.	Now subtract these two averages: (group average 11 to 20) minus (group average 1 to 10).

	#.	Repeat steps 2 and 3, but use batches 2 to 11 and 12 to 21. Repeat until all historical batch data are used up, i.e. batches 281 to 290 and 291 to 300. The plot below can be drawn, one point for each of these difference values.

		.. image:: ../figures/univariate/system-comparison-dotplot-grouped.png
			:alt: A dot plot of 281 values, the difference between the means of two adjacent groups of 10 batches, on an axis from -10 to 10. The dots pile up around 0 and lie between about -6 and 9. A vertical line stands at 3.04, and the dots at or beyond it are drawn in another colour. A note reads: 31 of 281 differences are at 3.04 or beyond (11%).
			:align: center
			:scale: 100

The vertical line at 3.04 is the difference value recorded between system B and system A.  From this we can see that historically, 31 out of the 281 differences, about 11%, had a value of 3.04 or greater, in comparisons where nothing had been changed. So a difference as large as the one we saw for system B is not unusual for the unchanged process. The 11% is not the probability that system B is no better than system A. Given this information, we can now judge, if the improved control system will be economically viable and judge, based on internal company criteria, if this is a suitable investment, also considering that an unchanged process produces a difference this large about 1 time in 9.

Notice that no assumption of independence or any form of distributions was required for this work! The only assumption made is that the historical data are relevant. We might know this if, for example, no substantial modification was made to the batch system for the duration over which the 300 samples were acquired. If however, a different batch recipe were used for sample 200 onwards, then we may have to discard those first 200 samples: it is not fair to judge control system B to the first 200 samples under system A, when a different operating procedure was in use.

So to summarize: we can use a historical data set if it is relevant. And there are no assumptions of independence or shape of the distribution, e.g. a normal distribution.

In fact, for this example, the data were not independent, they were autocorrelated. There was a relationship from one batch to the next: :math:`x[k] = \phi x[k-1] + a[k]`, where :math:`x[k]` is the deviation of the yield of batch :math:`k` from the long-term mean of 79.9, with :math:`\phi = -0.3`, and  :math:`a[k] \sim \mathcal{N}\left(\mu=0, \sigma^2=6.7^2\right)`. As an aside you can simulate your own set of autocorrelated data using this code:

.. code-block:: python

	import numpy as np
	import pandas as pd
	import statsmodels.api as sm

	pd.options.plotting.backend = "plotly"

	N = 300
	phi = -0.3
	spread = 6.7
	location = 79.9

	A_hist = np.zeros(N)
	for k in range(1, N):
	    A_hist[k] = (phi * A_hist[k - 1]
	                 + np.random.normal(loc=0,
	                                    scale=spread))
	A_hist = A_hist + location

	# Note: your plot will look different to
	# the text, because it will be from a
	# different set of random numbers.
	title = ("Autocorrelation between "
	         "successive values of batch yield")
	fig = pd.DataFrame(
	    {"x[k]":   A_hist[:-1],
	     "x[k+1]": A_hist[1:]}
	).plot.scatter(x="x[k]", y="x[k+1]",
	               title=title)
	fig.update_xaxes(range=[60, 100])
	fig.update_yaxes(range=[60, 100])

	# A smoothed trend through the points
	trend = sm.nonparametric.lowess(A_hist[1:],
	                               A_hist[:-1])
	fig.add_scatter(x=trend[:, 0], y=trend[:, 1],
	                mode="lines",
	                name="LOWESS trend")
	fig.show()

	# Hint: run the code several times, with
	# different values of variable `phi`.

We can visualize this :index:`autocorrelation` by plotting the values of :math:`x[k]` against :math:`x[k+1]`:

.. image:: ../figures/univariate/system-comparison-autocorrelation-scatterplot.png
	:align: center
	:scale: 50
	:width: 900
	:alt: A scatter plot titled Autocorrelation between successive batch yields: the yield of batch k + 1 against the yield of batch k, both in percent on axes from 60 to 100. A LOWESS trend line slopes downwards, from about 87% at the left to about 74% at the right.


We can immediately see the data are **not independent**, because the slope is non-zero.

.. _univariate-group-to-group-differences-no-reference-set:

Comparison when a reference set is not available
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

A reference data set may not always be available; we may only have the data from the 20 experimental runs (10 from system A and 10 from B) and nothing else. We can proceed to compare the data, but we will require a strong assumption of random sampling (independence), which is often not valid in engineering data sets. Fortunately, engineering data sets are usually large - we are good at collecting data - so the methodology in the preceding section on using a reference set, is greatly preferred, when possible.

How could the assumption of independence (random sampling) be made more realistically?  How is the :index:`lack of independence <single: independence; lack of>` detrimental?  We show below that the assumption of independence is made twice: the samples within group A and B must be independent; furthermore, the samples between the groups should be independent. But first we have to understand why the assumption of independence is required, by understanding the usual approach for estimating if differences are significant or not.

The usual approach for assessing if the difference between :math:`\overline{x}_B - \overline{x}_A` is significant follows this approach:

	#.	Assume the data for sample A and sample B have been independently sampled from their respective populations.

	#.	Assume the data for sample A and sample B have the same population variance, :math:`\sigma_A = \sigma_B = \sigma` (there is a :ref:`test for this <univariate_pooled_variance>`).

	#.	Let sample A come from a population with mean :math:`\mu_A` and sample B from a population with mean :math:`\mu_B`.

	#.	Because the samples within each group are independent, the variance of each average is:

		.. math::
			:nowrap:

			\begin{alignat*}{2}
				\mathcal{V}\left\{\overline{x}_A\right\} = \frac{\sigma^2_A}{n_A} &\qquad\qquad & \mathcal{V}\left\{\overline{x}_B\right\} = \frac{\sigma^2_B}{n_B}
			\end{alignat*}

	#.	Assuming independence again, but this time between groups, this implies the average of each sample group is independent, i.e. :math:`\overline{x}_A` and :math:`\overline{x}_B` are independent of each other. This allows us to write:

		.. math::
		   :label: eq_add_variance_1

				\mathcal{V}\left\{\overline{x}_B - \overline{x}_A\right\} = \frac{\sigma^2}{n_A} + \frac{\sigma^2}{n_B} = \sigma^2 \left(\frac{1}{n_A} + \frac{1}{n_B}\right)

		..	For a full proof of this result, please see :eq:`eq_add_variance_2`.

	#.	Using the central limit theorem, even if the samples in A and the samples in B are non-normal, the sample averages :math:`\overline{x}_A` and :math:`\overline{x}_B` will be more normal as the sample size becomes progressively larger. So the difference between these means will also be more normal: :math:`\overline{x}_B - \overline{x}_A`. Now express this difference in the form of a :math:`z`-deviate (:index:`standard form`):

		.. math::
			:label: zvalue-for-difference

				z = \frac{(\overline{x}_B - \overline{x}_A) - (\mu_B - \mu_A)}{\sqrt{\sigma^2 \left(\displaystyle \frac{1}{n_A} + \frac{1}{n_B}\right)}}

	 	We could ask, what is the probability of seeing a :math:`z` value from equation :eq:`zvalue-for-difference` of that magnitude?  Recall that this :math:`z`-value is the equivalent of :math:`\overline{x}_B - \overline{x}_A`, expressed in deviation form, and we are interested if this difference is due to chance. So we should ask, what is the probability of getting a value of :math:`z` **greater** than this, or **smaller** that this, depending on the case?

		The only question that remains is what is a suitable value for :math:`\sigma`?  As we have seen before, when we have a large enough reference set, then we can use the value of :math:`\sigma` from the historical data, called an *external estimate*. Or we can use an *internal estimate* of spread; both approaches are discussed below.

Now we know the approach required, using the above 6 steps, to determine if there was a significant difference. And we know the assumptions that are required: normally distributed and independent samples. But how can we be sure our data are independent?  This is the most critical aspect, so let's look at a few cases and discuss, then we will return to our example and calculate the :math:`z`-values with both an *external* and *internal* estimate of spread.

Discuss whether these experiments would lead to :index:`independent data <single: independence>` or not, and how we might improve the situation.

	a)	We are testing a new coating to repel moisture. The coating is applied to packaging sheets that are already hydrophobic, however this coating enhances the moisture barrier property of the sheet. In the lab, we take a large packaging sheet and divide it into 16 blocks. We coat the sheet as shown in the figure and then use the :math:`n_A=8` and :math:`n_B=8` values of hydrophobicity to judge if coating B is better than coating A.

		.. image:: ../figures/univariate/sheet-coating-application.png
			:align: center
			:scale: 30
			:width: 900px
			:alt: A square sheet divided into a grid of four rows and four columns. The eight squares in the top two rows are labelled A, and the eight squares in the bottom two rows are labelled B.

		Some problems with this approach:

		-	The packaging sheet to which the new coating is applied may not be uniform. The sheet is already hydrophobic, but the hydrophobicity is probably not evenly spread over the sheet, nor are any of the other physical properties of the sheet. When we measure the moisture repelling property with the different coatings applied, we will not have an accurate measure of whether coating A or B worked better. We must randomly assign blocks A and B on the packaging sheet.

		-	Even so, this may still be inadequate, because what if the packaging sheet selected has overly high or low hydrophobicity (i.e. it is not representative of regular packaging sheets). What should be done is that random packaging sheets should be selected, and they should be selected across different lots from the sheet supplier (sheets within one lot are likely to be more similar than between lots). Then on each sheet we apply coatings A and B, in a random order on each sheet.

		-	It is tempting to apply coating A and B to one half of the various sheets and measure the *difference* between the moisture repelling values from each half. It is tempting because this approach would cancel out any base variation between different sheets, as long as that variation is present across the entire sheet. Then we can go on to assess if this difference is significant.

			There is nothing wrong with this methodology, however, there is a different, specific test for paired data, covered in a :ref:`later section <univariate_paired_tests>`. If you use the above test, you violate the assumption in step 5, which requires that :math:`\overline{x}_A` and :math:`\overline{x}_B` be independent. Values within group A and B are independent, but not their sample averages, because the two halves of a sheet share that sheet's properties.

	b)	We are testing an alternative, cheaper raw material in our process, but want to be sure our product's final properties are unaffected. Our raw material dispensing system will need to be modified to dispense material B. This requires the production line to be shut down for 15 hours while the new dispenser, lent from the supplier, is installed. The new supplier has given us 8 representative batches of their new material to test, and each test will take 3 hours. We are inclined to run these 8 batches over the weekend: set up the dispenser on Friday night (15 hours), run the tests from Saturday noon to Sunday noon, then return the line back to normal for Monday's shift. How might we violate the assumptions required by the data analysis steps above when we compare 8 batches of material A (collected on Thursday and Friday) to the 8 batches from material B (from the weekend)?  What might we do to avoid these problems?

		-	The 8 tests are run sequentially, so **any changes** in conditions between these 8 runs and the 8 runs from material A will be :index:`confounded <single: confounding>` (confused) in the results. List some actual scenarios how confounding between the weekday and weekend experiments occur:

			-	For example, the staff running the equipment on the weekend are likely not the same staff that run the equipment on weekdays.

			-	The change in the dispenser may have inadvertently modified other parts of the process, and in fact the dispenser itself might be related to product quality.

			-	The samples from the tests will be collected and only analyzed in the lab on Monday, whereas the samples from material A are usually analyzed on the same day: that waiting period may degrade the sample.

		 This confounding with all these other, potential factors means that we will not be able to determine whether material B caused a true difference, or whether it was due to the other conditions.

		-	It is certainly expensive and impractical to randomize the runs in this case. :index:`Randomization` would mean we randomly run the 16 tests, with the A and B chosen in random order, e.g. ``A B A B A A B B A A B B B A B A``. This particular randomization sequence would require changing the dispenser 10 times.

		-	One suboptimal sequence of running the system is ``A A A A B B B B A A A A B B B B``. This requires changing the dispenser 4 times (one extra change to get the system back to material A). We run each (``A A A A B B B B``) sequence on two different weekends, changing the operating staff between the two groups of 8 runs, making sure the sample analysis follows the usual protocols: so  we reduce the chance of confounding the results.

Randomization might be expensive and time-consuming in some studies, but it is the insurance we require to avoid being misled. These two examples demonstrate this principle: **block what you can and randomize what you cannot** (see :index:`blocking <single: blocking; in experimental design>`). We will review these concepts again in the :ref:`design and analysis of experiments section <SECTION-design-analysis-experiments>`. If the change being tested is expected to improve the process, then we must follow these precautions to avoid a process upgrade/modification  that does not lead to the expected improvement; or the converse - a missed opportunity of implementing a change for the better.

.. _univariate-external-internal-spread:

External and internal estimates of spread
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

So to recap the progress so far, we are aiming to test if there is a *significant, long-term difference* between two systems: A and B. We showed the most reliable way to test this difference is to compare it with a body of historical data, with the comparison made in the same way as when the data from system A and B were acquired; this requires no additional assumptions, and even allows one to run experiments for system B in a **non-independent** way.

But, because we do not always have a large and relevant body of data available, we can calculate the difference between A and B and test if this difference could have occurred by chance alone. For that we use equation :eq:`zvalue-for-difference`, but we need an estimate of the spread, :math:`\sigma`.

**External estimate of spread**

The question we turn to now is what value to use for :math:`\sigma`  in equation :eq:`zvalue-for-difference`. We got to that equation by assuming we have no historical, external data. But what if we did have some external data?  We could at least estimate :math:`\sigma` from that.  For example, the 300 historical batch yields has :math:`\sigma = 6.61`.

Check the probability of obtaining the :math:`z`-value in :eq:`zvalue-for-difference` by using the hypothesis that the value :math:`\mu_B - \mu_A = 0`. In other words we are making a statement, or a test of significance. Then we calculate this :math:`z`-value and its associated *cumulative probability*:

.. math::
	:nowrap:

	\begin{alignat*}{2}
	    z &= \dfrac{(\overline{x}_B - \overline{x}_A) - (\mu_B - \mu_A)}{\sqrt{\sigma^2 \left( \dfrac{1}{n_A} + \dfrac{1}{n_B}\right)}} \\
		z &= \dfrac{(82.93-79.89) - (\mu_B - \mu_A)}{\displaystyle \sqrt{6.61^2 \left(\displaystyle \frac{1}{10} + \frac{1}{10}\right)}} \\
		z &= \dfrac{3.04 - 0}{2.956} = {\bf 1.03}
	\end{alignat*}


The probability of seeing a :math:`z`-value from :math:`-\infty` up to 1.03 is 84.8% (use ``norm.cdf(1.03)`` from ``scipy.stats``). But we are interested in the probability of obtaining a :math:`z`-value **larger** than this. Why?  Because :math:`z=0` represents no improvement, and a value of :math:`z<0` would mean that system B is worse than system A. So what are the chances of obtaining a :math:`z`-value of 1.03 or larger?  It is (100-84.8)% = 15.2%, which means that a difference at least as large as system B's occurs in 15.2% of cases when system B has no effect.


.. code-block:: python

	import numpy as np
	from scipy.stats import norm

	A = np.array([92.7, 73.3, 80.5, 81.2, 87.1,
	              69.2, 81.9, 73.9, 78.6, 80.5])
	B = np.array([83.5, 78.9, 82.7, 93.2, 86.3,
	              74.7, 81.6, 92.4, 83.6, 72.4])

	xA_avg = A.mean()
	xB_avg = B.mean()
	n_A = len(A)
	n_B = len(B)
	sigma_external = 6.61  # given

	den = sigma_external ** 2 * (1 / n_A + 1 / n_B)
	z = (xB_avg - xA_avg) / np.sqrt(den)

	# Probability of this z?
	# We have normalized to zero mean
	# and to unit standard deviation:
	p = norm.cdf(z, loc=0, scale=1)
	print(f"p = {p:.7f}")
	# p = 0.8481164
	print(f"Probability by chance: "
	      f"{round((1 - p) * 100, 1)}%")
	# Probability by chance: 15.2%

We interpret this number of "15.2%" in the summary section, but let's finally look at what happens if we have no historical data - then we generate an *internal* estimate of :math:`\sigma` from the 20 experimental runs alone.

**Internal estimate of spread**

The sample variance from each system was :math:`s_A^2 = 6.81^2` and :math:`s_B^2 = 6.70^2`, and in this case it happened that :math:`n_A = n_B = 10`, although the sample sizes do not necessarily have to be the same.

If the variances are comparable (there is a :ref:`test for that below <univariate_pooled_variance>`), then we can calculate a :index:`pooled variance`, :math:`s_P^2`, which is a weighted average of the sampled variances:

.. _univariate_eqn_pooled_variance:

.. math::

	s_P^2 &= \frac{(n_A -1) s_A^2 + (n_B-1)s_B^2}{n_A - 1 + n_B - 1} \\
	s_P^2 &= \frac{9\times 6.81^2 + 9 \times 6.70^2}{18} \\
	s_P^2 &= 45.63

Now using this value of :math:`s_P` instead of :math:`\sigma` in :eq:`zvalue-for-difference`:

.. math::


	z &= \frac{(\overline{x}_B - \overline{x}_A) - (\mu_B - \mu_A)}{\sqrt{\sigma^2 \left(\displaystyle \frac{1}{n_A} + \frac{1}{n_B}\right)}} \\
	  &= \frac{(82.93 - 79.89) - (\mu_B - \mu_A)}{\sqrt{s_P^2 \left(\displaystyle \frac{1}{10} + \frac{1}{10}\right)}} \\
	  &= \frac{3.04 - 0}{\sqrt{45.63 \times 2/10}} \\
	z  &= {\bf 1.01}

The probability of obtaining a :math:`z`-value greater than this can be calculated as 16.4% using the :math:`t`-distribution with 18 degrees of freedom (use ``1 - t.cdf(z, df=18)`` with the unrounded :math:`z`, as the code below does). We use a :math:`t`-distribution because an estimate of the variance is used, :math:`s_p^2`, not a population variance, :math:`\sigma^2`.

.. code-block:: python

	import numpy as np
	from scipy.stats import t

	A = np.array([92.7, 73.3, 80.5, 81.2, 87.1,
	              69.2, 81.9, 73.9, 78.6, 80.5])
	B = np.array([83.5, 78.9, 82.7, 93.2, 86.3,
	              74.7, 81.6, 92.4, 83.6, 72.4])

	xA_avg = A.mean()
	xB_avg = B.mean()
	n_A = len(A)
	n_B = len(B)
	# degrees of freedom
	dof = n_A - 1 + n_B - 1
	var_pooled = ((n_A - 1) * A.var(ddof=1)
	              + (n_B - 1) * B.var(ddof=1)) / dof

	den = var_pooled * (1 / n_A + 1 / n_B)
	z = (xB_avg - xA_avg) / np.sqrt(den)

	# Probability of this z?
	# Compare it against the t-distribution:
	p = t.cdf(z, df=dof)
	print(f"p = {p:.7f}")
	# p = 0.8361346

	print(f"Probability by chance: "
	      f"{round((1 - p) * 100, 1)}%")
	# Probability by chance: 16.4%

As an aside: we used a normal distribution for the external :math:`\sigma` and a :math:`t`-distribution for the internal :math:`s`. Both cases had a similar value for :math:`z` (compare :math:`z = 1.01` to :math:`z = 1.03`). Note however that the probabilities are higher in the :math:`t`-distribution's tails, which means that even though we have similar :math:`z`-values, the probability is greater: 16.4% against 15.2%. While this difference is not much from a practical point of view, it illustrates the difference between the :math:`t`-distribution and the normal distribution.

The results from this section were achieved by only using the 20 experimental runs, no external data. However, it made some strong assumptions:

	-	The variances of the two samples are comparable, and can :ref:`therefore be pooled <univariate_pooled_variance>` to provide an estimate of :math:`\sigma`.

	-	The usual assumption of independence within each sample is made (which we know not to be true for many practical engineering cases).

	-	The assumption of independence between the samples is also made (this is more likely to be true in this example, because the first runs to acquire data for A are not likely to affect the runs for system B).

	-	Each sample, A and B, is assumed to be normally distributed.

Summary and comparison of methods
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Let's compare the 3 estimates. Recall our aim is to convince ourself/someone that system B will have better long-term performance than the current system A.

If we play devil's advocate, our :index:`null hypothesis` is that system B has no effect. Then it is up to us to prove, convincingly, that the change from A to B has a systematic, permanent effect. Each calculated probability is the chance of seeing a difference at least as large as ours if system B really has no effect. A small value means the data are hard to explain without a real effect; it is not the probability that system B is no better.

	#.	Using only reference data: 11% (about 1 in 10)

	#.	Using the 20 experimental runs, but an external estimate of :math:`\sigma`: 15.2% (about 1 in 7)

	#.	Using the 20 experimental runs only, no external data: 16.4% (about 1 in 6)

The reference data method shows that 11% of the comparisons within the historical data, where nothing was changed, gave a difference at least as large as the one from the trial with system B. A risk-averse company may want this number to be around 5%, or as low as 1% (1 in 100), before accepting that the new system performs better; the size of the improvement must then still be weighed against the cost.

When constructing the reference set, we have to be sure the reference data are appropriate. Were the reference data acquired under conditions that were similar to the time in which data from system B were acquired?  In this example, they were, but in practice, careful inspection of plant records must be made to verify this.

The other two methods mainly use the experimental data, and provide essentially the same answer *in this case study*, though that is not always the case. The main point here is that our experimental data are usually not independent. However, by careful planning, and expense, we can meet the requirement of independence by randomizing the order in which we acquire the data. Randomization is the insurance (cost) we pay so that we do not have to rely on a large body of prior reference data. But in some cases it is not possible to randomize, so blocking is required. More on blocking in the :ref:`design of experiments section <DOE_blocking_section>`.

.. _univariate-difference-confidence-interval:

Testing for no difference with a confidence interval
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. index::
	single: confidence interval; for a difference between two means

A question such as "does a cheaper material B work as well as material A?" is two-sided: a change
in either direction matters, and a two-sided
:ref:`confidence interval <univariate_confidence_intervals>` for :math:`\mu_B - \mu_A` answers it.
If the interval spans zero, the data show no evidence of a difference at that confidence level. The
width of the interval shows how large a difference, in either direction, the data cannot rule out.
To claim that B works as well as A, first state the largest difference that would not matter in
practice; the claim is supported only if the whole interval lies inside that margin.

The interval bounds the :math:`z`-value of :eq:`zvalue-for-difference` between the critical values
:math:`-c_t` and :math:`+c_t`, with the :ref:`pooled variance <univariate_eqn_pooled_variance>`,
:math:`s_P^2`, in place of :math:`\sigma^2`, and then rearranges for :math:`\mu_B - \mu_A`:

.. math::

	\begin{array}{rcccl}
		-c_t &\leq& z &\leq& +c_t\\
		(\overline{x}_B - \overline{x}_A) - c_t \sqrt{s_P^2 \left(\frac{1}{n_A} + \frac{1}{n_B}\right)}
		&\leq& \mu_B - \mu_A &\leq&
		(\overline{x}_B - \overline{x}_A) + c_t \sqrt{s_P^2 \left(\frac{1}{n_A} + \frac{1}{n_B}\right)}
	\end{array}

The critical value :math:`c_t` comes from the :math:`t`-distribution with :math:`n_A + n_B - 2`
degrees of freedom. Because that distribution is symmetric, and the excluded area is split equally
between its two tails (2.5% in each for a 95% interval), the interval is symmetric about
:math:`\overline{x}_B - \overline{x}_A`: it treats a decrease and an increase alike. With an
external :math:`\sigma` in place of :math:`s_P`, the critical value :math:`c_n` comes from the
normal distribution instead.

Suppose the question for the yield example were whether system B changes the yield in either
direction. With the pooled variance and the 18 degrees of freedom of the internal estimate, the 20
runs give the 95% interval :math:`-3.31 \leq \mu_B - \mu_A \leq 9.39`:

.. code-block:: python

	# Two-sided: 2.5% of the area in each tail
	c_t = t.ppf(1 - 0.05 / 2, df=dof)
	LB = (xB_avg - xA_avg) - c_t * np.sqrt(den)
	UB = (xB_avg - xA_avg) + c_t * np.sqrt(den)
	print(f"95% interval: {LB:.2f} to {UB:.2f}")
	# 95% interval: -3.31 to 9.39

The interval spans zero, so the 20 runs show no evidence, at the 95% level, that system B changes
the yield. The interval is also wide: these runs cannot rule out a long-term change in yield
anywhere from a loss of 3.31 to a gain of 9.39 percentage points.

.. _univariate_bayesian_two_sample:

A Bayesian complement: the probability that system B exceeds system A
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	single: posterior
	single: credible interval

The three routes above all end with a statement of the same shape: the chance of seeing an
improvement of 3.04 units of yield or more if system B really has no effect. The section on
:ref:`Bayesian estimates and credible intervals <univariate_bayesian_credible_intervals>` supplies
a fourth, complementary route, which phrases its answer directly in terms of the two long-run
means. Recall the key object there: the posterior distribution, the probability distribution for a
parameter after the data have been taken into account.

State the scenario first. Use only the 20 experimental runs. Assume, as in the pooled-variance
calculation of :ref:`the internal estimate of spread <univariate_eqn_pooled_variance>`, that the
two systems share a common variance, and that the runs are independent and normally distributed.
Give the long-run means, :math:`\mu_A` and :math:`\mu_B`, flat priors, and the shared standard
deviation a prior that is flat on the logarithmic scale, :math:`p(\sigma) \propto 1/\sigma` (the
weak priors of that earlier section). The quantity of
interest is the difference :math:`\mu_B - \mu_A`.

With these ingredients, the posterior for :math:`\mu_B - \mu_A` works out to be a
:math:`t`-distribution with 18 degrees of freedom, centred at the observed difference
:math:`82.93 - 79.89 = 3.04` and scaled by :math:`\sqrt{s_P^2 \times 2/10} = 3.02`: the same
centre, spread, and degrees of freedom that appeared in the pooled-variance calculation. The
probability that system B's long-run mean exceeds system A's is the area of this posterior to the
right of zero:

.. math::

	p\left(\mu_B - \mu_A > 0 \,|\, \text{data}\right) = 84\%

.. code-block:: python

	import numpy as np
	import plotly.graph_objects as go
	from scipy import stats

	A = np.array([92.7, 73.3, 80.5, 81.2, 87.1,
	              69.2, 81.9, 73.9, 78.6, 80.5])
	B = np.array([83.5, 78.9, 82.7, 93.2, 86.3,
	              74.7, 81.6, 92.4, 83.6, 72.4])
	n_A, n_B = len(A), len(B)
	dof = n_A - 1 + n_B - 1
	diff = B.mean() - A.mean()
	var_pooled = ((n_A - 1) * A.var(ddof=1)
	              + (n_B - 1) * B.var(ddof=1)) / dof
	scale = np.sqrt(var_pooled * (1 / n_A + 1 / n_B))

	p_gt_0 = 1 - stats.t.cdf(0, df=dof, loc=diff, scale=scale)
	print(f"p(mu_B - mu_A > 0 | data) = {p_gt_0:.3f}")  # 0.836
	p_gt_2 = 1 - stats.t.cdf(2, df=dof, loc=diff, scale=scale)
	print(f"p(mu_B - mu_A > 2 | data) = {p_gt_2:.3f}")  # 0.633

	d = np.linspace(-8, 14, 500)
	density = stats.t.pdf(d, df=dof, loc=diff, scale=scale)
	fig = go.Figure()
	fig.add_trace(go.Scatter(x=d, y=density,
	                         name="Posterior of the difference"))
	fig.add_trace(go.Scatter(x=d[d >= 0], y=density[d >= 0],
	                         fill="tozeroy",
	                         name="Area where B exceeds A: 84%"))
	fig.update_layout(xaxis_title="Difference in long-run yields [%]",
	                  yaxis_title="Density")
	fig.show()

.. figure:: ../figures/univariate/bayes-yield-difference-posterior.png
	:alt:	Generated by univariate/bayesian_univariate_figures.py in the figures repository
	:width: 750px
	:align: center
	:scale: 90

For this weak-prior, pooled-variance formulation the 83.6% (84% rounded) is exactly
:math:`100\% - 16.4\%`: the
same :math:`t`-distribution curve with 18 degrees of freedom, read from the other side. The two
readings answer differently phrased questions. The 16.4% is the probability of observing a
difference at least this large if system B has no effect; the 84% is the probability, given the
data, the weak priors and the assumption of independent runs, that system B's long-run mean really does exceed system A's. Placed
beside the three earlier routes (11%, 15.2% and 16.4%), this fourth route reaches the same
practical conclusion about the two systems from the same 20 runs.

Having the full posterior also answers other direct questions with no further machinery. For
example, if the improvement only pays for the cost of switching control systems when it exceeds 2
units of yield, then :math:`p\left(\mu_B - \mu_A > 2 \,|\, \text{data}\right) = 63\%`, calculated
as the posterior's area to the right of 2.

One caution on scope: the exact agreement with the pooled-variance route holds for the weak
priors used here, and is approximate for other wide priors on the variance (82% to 83% here). An
informative prior on either mean, from experience with these control systems
elsewhere, would shift the posterior, and the 84% along with it.
