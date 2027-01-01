Other types of confidence intervals
====================================

There are several other confidence intervals that you might come across in your career. We merely mention them here and don't cover their derivation. What is important is that you understand *how* to interpret a confidence interval.  Hopefully the previous discussion achieved that.

.. _univariate_CI_variance:

Confidence interval for the variance
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	single: confidence interval; for variance
	single: chi-squared distribution

This confidence interval finds a region in which the normal distribution's variance parameter, :math:`\sigma^2`, lies. The range is positive, since variance is a positive quantity. For reference, this range is:

.. math::
	\left[\frac{(n-1)S^2}{\chi^2_{n-1,\, 1-\alpha/2}} \quad\text{to}\quad \frac{(n-1)S^2}{\chi^2_{n-1,\, \alpha/2}} \right]

-	:math:`n` is the number of samples
-	:math:`S^2` is the sample variance
-	:math:`\chi^2_{n-1,\, \alpha/2}` and :math:`\chi^2_{n-1,\, 1-\alpha/2}` are the values from the :math:`\chi^2` distribution with :math:`n-1` degrees of freedom, having a cumulative area of :math:`\alpha/2` and :math:`1-\alpha/2` respectively to their left. The smaller critical value, :math:`\chi^2_{n-1,\, \alpha/2}`, appears in the denominator of the upper bound.
-	:math:`1-\alpha`: is the level of confidence, usually 95%, so :math:`\alpha = 0.05` in that case.

.. todo: give some code still

.. _univariate_pooled_variance:

Confidence interval for the ratio of two variances
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	single: pooled variances
	single: F-distribution
	single: confidence interval; ratio of variances

One way to test whether we can pool (combine) two variances, taken from two different normal distributions, is to construct the ratio: :math:`\dfrac{s^2_2}{s^2_1}`. We can construct a confidence interval for the ratio of the two population variances, and if this interval contains the value of 1.0, then the data give no evidence that the variances differ. With small samples this interval is wide, and it relies heavily on both samples being normally distributed.

.. math::
	:nowrap:

	\begin{alignat*}{4}
		  F_{\alpha/2, \nu_1, \nu_2}\dfrac{s_2^2}{s_1^2} &\qquad<\qquad& \dfrac{\sigma_2^2}{\sigma_1^2} &\qquad<\qquad& F_{1-\alpha/2, \nu_1, \nu_2}\dfrac{s_2^2}{s_1^2}
	\end{alignat*}

where we use :math:`F_{\alpha/2, \nu_1, \nu_2}` to mean the point along the cumulative :math:`F`-distribution which has area of :math:`\alpha/2` using :math:`\nu_1` degrees of freedom for estimating :math:`s_1` and :math:`\nu_2` degrees of freedom for estimating :math:`s_2`. For example, the value of :math:`F_{0.05/2, 10, 20}` can be found from ``f.ppf(0.025, dfn=10, dfd=20)`` in ``scipy.stats`` as 0.2925. The point along the cumulative :math:`F`-distribution which has area of :math:`1-\alpha/2` is denoted as :math:`F_{1-\alpha/2, \nu_1, \nu_2}`,  and :math:`1-\alpha` is the level of confidence; :math:`\alpha = 0.05` gives a 95% confidence level.

.. Source: Devore, Probability and Statistics, 5th edition, p.392-395

Confidence interval for proportions: the binomial proportion confidence interval
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	single: confidence interval; for proportions

Sometimes we measure the proportion of successes (passes). For example, if we take a sample of :math:`n` independent items from our production line, and with an inspection system we can judge pass or failure. The proportion of passes is what is important, and we wish to construct a confidence region for the population *proportion*. This allows one to say the population proportion of passes lies between the given range. As in *the proportion of packaged pizzas with 20 or more pepperoni slices is between 86 and 92\%*.

Incidentally, it is this confidence interval that is used in polls to judge the proportion of people that prefer a political party. One can run this confidence interval backwards and ask: how many independent people do I need to poll to achieve a population proportion that lies within a range of :math:`\pm 2\%`, 19 times out of 20?  The answer actually is function of the poll result!  But the worst case scenario is a split-poll, and that requires 2400 respondents. Both statements use the large-sample interval for a proportion, :math:`\hat{p} \pm c_n \sqrt{\hat{p}(1-\hat{p})/n}`, where :math:`\hat{p}` is the proportion in the sample of :math:`n` and :math:`c_n = 1.96` at the 95% level. A half-width of :math:`E` then needs :math:`n = c_n^2\,\hat{p}(1-\hat{p})/E^2` respondents, which is largest at :math:`\hat{p} = 0.5`: :math:`1.96^2 \times 0.25 / 0.02^2 = 2401`.

The interval most often quoted rests on a normal approximation. If :math:`y` of the :math:`n`
inspected items pass, the sample proportion is :math:`\hat{p} = y/n`, and the confidence interval
is:

.. math::

	\hat{p} \,\pm\, c_n \sqrt{\frac{\hat{p}\,(1 - \hat{p})}{n}}

where :math:`c_n = 1.96` for a 95% interval, as before. As an example, return to the
:ref:`tablet-manufacturing setting <univariate_binary_distribution>`, where 97% of tablets are
acceptable. Suppose we inspect :math:`n = 200` tablets from a batch and find 194 acceptable, so
:math:`\hat{p} = 0.97`. The interval works out to :math:`[0.946; 0.994]`. Note that only
:math:`200 - 194 = 6` failures inform the interval's width, so with samples like this one the
normal approximation is being used near the edge of its useful range.

.. _univariate_beta_binomial:

A Bayesian credible interval for the proportion
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. index::
	single: credible interval
	single: Beta distribution

The section on :ref:`Bayesian estimates and credible intervals
<univariate_bayesian_credible_intervals>` built an interval from the posterior distribution: the
probability distribution for the parameter after the data have been taken into account. The same
complementary route applies to a proportion, and the calculation is short.

The :math:`\text{Beta}(a, b)` distribution describes a proportion :math:`p` between 0 and 1; its
density is proportional to :math:`p^{a-1} (1 - p)^{b-1}` and its mean is :math:`a/(a + b)`. Suppose
we choose not to use the machine's history for this batch's proportion :math:`p`, and start from
the uniform prior, written :math:`\text{Beta}(1, 1)`. It treats every proportion between 0 and 1 as
equally plausible, and acts as one pass and one failure seen beforehand.

Take the :math:`n` inspected items to be a random sample from the batch. The likelihood of
:math:`y` passes and :math:`n - y` failures is then proportional to :math:`p^{y} (1 - p)^{n-y}`, so
multiplying it by a :math:`\text{Beta}(a, b)` prior gives :math:`p^{a+y-1} (1 - p)^{b+n-y-1}`. The
posterior is again a Beta distribution, obtained by adding the observed counts to the prior's two
parameters:

.. math::

	p \,|\, \text{data} \,\sim\, \text{Beta}\left(1 + y, \; 1 + n - y\right) = \text{Beta}(195, 7)

for the 194 acceptable tablets out of 200. The posterior mean is :math:`195/202 = 0.965`, and the
central 95% of the posterior's area gives the credible interval :math:`[0.936; 0.986]`.

.. code-block:: python

	import numpy as np
	import plotly.graph_objects as go
	from scipy import stats
	from statsmodels.stats.proportion import proportion_confint

	n, y = 200, 194
	lo, hi = proportion_confint(y, n, method="normal")
	print(f"Normal approximation: [{lo:.3f}; {hi:.3f}]")  # [0.946; 0.994]
	lo, hi = proportion_confint(y, n, method="wilson")
	print(f"Wilson score: [{lo:.3f}; {hi:.3f}]")  # [0.936; 0.986]

	a, b = 1 + y, 1 + n - y
	print(f"Posterior mean: {a / (a + b):.3f}")  # 0.965
	lo, hi = stats.beta.ppf([0.025, 0.975], a, b)
	print(f"95% credible interval: [{lo:.3f}; {hi:.3f}]")  # [0.936; 0.986]
	print(f"Probability that p > 0.95: {1 - stats.beta.cdf(0.95, a, b):.2f}")
	# Probability that p > 0.95: 0.88
	p_half = 1 - stats.beta.cdf(0.95, 0.5 + y, 0.5 + n - y)
	print(f"With a Beta(1/2, 1/2) prior: {p_half:.2f}")
	# With a Beta(1/2, 1/2) prior: 0.91

	p = np.linspace(0.85, 1.0, 500)
	fig = go.Figure()
	fig.add_trace(go.Scatter(x=p, y=stats.beta.pdf(p, a, b),
	                         name="Posterior Beta(195, 7)"))
	fig.add_trace(go.Scatter(x=p, y=stats.beta.pdf(p, 1, 1),
	                         name="Prior Beta(1, 1): uniform"))
	fig.update_layout(xaxis_title="Proportion of acceptable tablets",
	                  yaxis_title="Density")
	fig.show()

.. figure:: ../figures/univariate/bayes-proportion-beta-posterior.png
	:alt:	Generated by univariate/bayesian_univariate_figures.py in the figures repository
	:width: 750px
	:align: center
	:scale: 90

The two intervals have similar widths, and they differ in shape. The normal-approximation interval
:math:`[0.946; 0.994]` is symmetric about :math:`\hat{p} = 0.97` by construction. The
:math:`\text{Beta}(195, 7)` posterior is not symmetric: its left tail is longer, and its density
is zero outside :math:`[0, 1]`, so the credible interval :math:`[0.936; 0.986]` sits lower. This
difference is most visible exactly where this example operates, with :math:`\hat{p}` close to 0
or 1 and few observed failures. The difference comes from the normal approximation, not from the
Bayesian route: the Wilson score interval, another confidence interval for a proportion, which is
not symmetric about :math:`\hat{p}`, is :math:`[0.936; 0.986]` for the same data, the same numbers
as the credible interval.

The posterior also answers direct questions: the posterior probability that the proportion exceeds
0.95 is 0.88. That is the probability, given the inspection and the uniform prior, that at least
95% of the batch is acceptable. Other weak priors are in use, and with only 6 failures the choice
changes the second decimal: 0.88 here, and 0.91 with :math:`\text{Beta}(1/2, 1/2)`.

Other Beta priors can encode past experience: choose :math:`a` and :math:`b` so that the prior's
mean and spread match how the proportion has varied from batch to batch of the same product, as the
plant records gave the mean and spread of the viscosity prior. Adding the earlier batches' counts
directly would assume every batch has the same proportion.

.. Hypothesis tests; test of significance
	=======================================

	A confidence interval gives an engineer a sense of the precision of a parameter from a distribution. The engineer can then use their judgement to determine if that confidence interval is important to them or not. For example, knowing that your plastic product has a melting point of 455K to 495K, with 95% probability, can be used by your customer, e.g. 3M, to judge whether that product is suitable in their extruders.

	A hypothesis test, or test of significance as it is also known, is use to make a statement, and then verify that statement. For example, 3M could say, we tried 8 samples of your plastic, and the average melting point for the 8 samples was 500K. Is that normal?  You product specification says your melting point is in the range 455K to 495K, with 95% probability.

	 455K to 495K. So then you go perform a hypothesis test to verify if 500K is reasonable. Your hypothesis is that 500K is not unusual. The alternative hypothesis is that 500K is unusual.

	  What is the significance level?  How do you get to a test statistic?
	  You must present strong evidence to

	reject that statement (hypothesis), otherwise it is accepted; sometimes we are prone to say this with a double-negative: "*there is no evidence to show that the melting point is not 472K*".

	Hypothesis tests always work in this way:

		#. Specify your *null hypothesis*, a statement of what you want to test: the melting point is 472K. The null hypothesis will be accepted as long as there is no evidence to show otherwise.
		#. Specify an alternative hypothesis, which will be accepted if you do have evidence to reject (disprove) the null hypothesis. The alternative hypothesis is not always the opposite of the null hypothesis, though it may be. We'll see some examples shortly.
		#. Specify a level of significance, a low probability number that indicates the threshold between a significant and insignificant difference, e.g. :math:`p = 0.05`. This number represents the strength of evidence we require
		#. Then construct a test statistic, which is a function of the sampled data that ....
		#. And define a rejection region, which is a region for the test statistic's values that will result in you rejecting the null hypothesis.

		.. todo:: how does this level change our answer as it varies?
