.. _monitoring_shewhart_chart:

Shewhart charts
===============

.. Source for the derivation of the x-bar chart limits below: the chapter on statistical quality
	control in Montgomery and Runger, *Applied Statistics and Probability for Engineers*, which this
	chapter's reading list recommends. An older note cited "p174 to p186 of Barnes", most likely
	J. W. Barnes, *Statistical Analysis for Engineers and Scientists* (McGraw-Hill, 1994). Those
	pages could not be checked, so that citation is not used.

.. youtube:: https://www.youtube.com/watch?v=8Ln3emiwQzU&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=61

.. index::
	single: Shewhart, Walter

A :index:`Shewhart chart <pair: Shewhart chart; process monitoring>`, named after Walter Shewhart from Bell Telephone and Western Electric, who sketched the first one in 1924 and described it in his book *Economic Control of Quality of Manufactured Product* (Van Nostrand, 1931), monitors that a process variable remains on target and within given upper and lower limits. It is a monitoring chart for *location*. It answers the question whether the variable's :index:`location <single: location (process monitoring)>` is stable over time. It does not track anything else about the measurement, such as its standard deviation. Looking ahead: :ref:`we show later <monitoring_shewart_chart_slugishness>` that a pure Shewhart chart needs extra rules to help monitor the location of a variable effectively.

The defining characteristics of a Shewhart chart are: a target, upper and lower control limits (:index:`UCL <single: upper control limit>` and :index:`LCL <single: lower control limit>`). These action limits are defined so that no action is required as long as the variable plotted remains within the limits. In other words a special cause is not likely present if the points remain within the UCL and LCL.

Derivation using theoretical parameters
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Define the variable of interest as :math:`x`, and assume that we have samples of :math:`x` available in sequence order. The values of :math:`x` need not be exactly normally distributed for the chart to work, but the constant :math:`a_n` used below to estimate :math:`\sigma` is derived for normally distributed :math:`x`. The average of :math:`n` of these :math:`x`-values is defined as :math:`\overline{x}`, which from the :ref:`Central limit theorem <central_limit_theorem>` we know will be more normally distributed with unknown population mean :math:`\mu` and unknown population variance :math:`\sigma^2/n`, where :math:`\mu` and :math:`\sigma` refer to the distribution that samples of :math:`x` came from. The figure here shows the case for :math:`n=5`. This normal approximation for :math:`\overline{x}` improves as :math:`n` grows; for small subgroups drawn from a strongly skewed distribution it is weaker, and the nominal false-alarm rate derived below should then be read as approximate.

.. image:: ../figures/monitoring/explain-Shewhart-data-source.png
	:align: left
	:scale: 50
	:width: 800px
	:alt: A sequence of raw values split into consecutive subgroups of five, with one average calculated per subgroup

So by taking :index:`subgroups <single: subgroups (monitoring charts)>` of size :math:`n` values, we now have for each subgroup a newly calculated variable, :math:`\overline{x}` and we will define a shorthand symbol for its standard deviation: :math:`\sigma_{\overline{X}} = \sigma/\sqrt{n}`. That expression assumes the :math:`n` values within a subgroup are independent of each other; the list of :ref:`mistakes to avoid <monitoring_mistakes_to_avoid>` describes what happens to the limits when they are not. Writing a :math:`z`-value for :math:`\overline{x}`, and its associated confidence interval for :math:`\mu` is now easy after studying :ref:`the section on confidence intervals<univariate_confidence_intervals>`:

.. math::

	z = \frac{\displaystyle \overline{x} - \mu}{\displaystyle \sigma_{\overline{X}}}

Assuming we know :math:`\sigma_{\overline{X}}`, which we usually do not in practice, we can invoke the normal distribution and calculate the probability of finding a value of :math:`z` between :math:`-c_n` and :math:`+c_n`, with :math:`c_n = 3`:

.. math::
	:label: shewhart-theoretical

	\begin{array}{rcccl}
		  - c_n                                              &\leq& \dfrac{\overline{x} - \mu}{\sigma_{\overline{X}}} &\leq&  +c_n\\ \\
		\overline{x}  - c_n\sigma_{\overline{X}}             &\leq&  \mu                                              &\leq& \overline{x}  + c_n\sigma_{\overline{X}} \\ \\
		\text{LCL}                                           &\leq&  \mu                                              &\leq& \text{UCL}
	\end{array}

The reason for :math:`c_n = 3` is that the total area between that lower and upper bound spans 99.73% of the area (``norm.cdf(3) - norm.cdf(-3)`` gives 0.9973, with ``norm`` from ``scipy.stats``). So it is highly unlikely, a chance of 1 in 370, that a data point, :math:`\overline{x}`, calculated from a subgroup of :math:`n` raw :math:`x`-values, will lie outside these bounds.

The algebra above is written as an interval that brackets :math:`\mu`, but in operation the centre line is held fixed (at the target, or at |xdb| once it is estimated) and these same limits are used to bracket each newly plotted :math:`\overline{x}`. The two views describe the same event, :math:`|\overline{x} - \mu| \leq c_n\sigma_{\overline{X}}`, so the limits have the same half-width; on the chart they are centred on the fixed centre line.

The following illustration should help connect the concepts: the raw data's distribution happens to have a mean of 6 and standard deviation of 2, while it is clear the distribution of the subgroups of 5 samples (thicker line) is much narrower.

.. code-block:: python

	import numpy as np
	import plotly.graph_objects as go
	from scipy.stats import norm

	# The raw data distribution, and the distribution of
	# subgroup averages (n = 5), which is narrower by sqrt(n).
	raw_mean, raw_sd, n = 6, 2, 5
	sub_sd = raw_sd / np.sqrt(n)
	x = np.linspace(raw_mean - 4 * raw_sd, raw_mean + 4 * raw_sd, 500)

	fig = go.Figure()
	fig.add_trace(go.Scatter(x=x, y=norm.pdf(x, raw_mean, raw_sd),
	                         name="raw data, x"))
	fig.add_trace(go.Scatter(x=x, y=norm.pdf(x, raw_mean, sub_sd),
	                         name="subgroup average (n=5)", line_width=4))
	fig.update_layout(xaxis_title="x", yaxis_title="Probability density")
	fig.show()

.. image:: ../figures/monitoring/explain-shewhart.png
	:source: monitoring/shewhart_capability_figures.py
	:alt: Two normal curves centred at 6: a wide one for the raw data and a much narrower one for the averages of subgroups of five
	:scale: 70
	:width: 750px
	:align: right


Using estimated parameters instead
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The derivation in equation :eq:`shewhart-theoretical` requires knowing the population standard deviation, :math:`\sigma`, and assuming that our target for :math:`x` is :math:`\mu`. The latter assumption is reasonable, but we will estimate a value for :math:`\sigma` instead, using the data.

.. index:: ! phase 1 (monitoring charts)

Let's take a look at phase 1, the step where we are building the monitoring chart's limits from historical data. Create a new variable |xdb| :math:`= \displaystyle \frac{1}{K} \sum_{k=1}^{K}{ \overline{x}_k}`, where :math:`K` is the number of :math:`\overline{x}` samples we have available to build the monitoring chart, called the :index:`phase 1 <single: phase 1 (monitoring charts)>` data. Note that |xdb| is sometimes called the :index:`grand mean <see: grand mean; mean>`. Alternatively, just set |xdb| to the desired target value for :math:`x` or use a long portion of stable data to estimate a suitable target.

The next hurdle is :math:`\sigma`. Define :math:`s_k` to be the standard deviation of the :math:`n` values in the :math:`k^\text{th}` subgroup. We do not show it here, but for a subgroup of :math:`n` samples of normally distributed :math:`x`, an unbiased estimator of :math:`\sigma` is given by :math:`\displaystyle \frac{\overline{S}}{a_n}`, where :math:`\overline{S} =  \displaystyle \frac{1}{K} \displaystyle \sum_{k=1}^{K}{s_k}` is simply the average standard deviation calculated from :math:`K` subgroups. (The :ref:`CUSUM section <monitoring_CUSUM_charts>` uses the letters :math:`K` and :math:`S` again, with other meanings: there :math:`K` is the reference value and :math:`S_t` the cumulative sum.) Values for :math:`a_n` are looked up from a table, or using the formula below, and depend on the number of samples we use within each subgroup.

===========  ====== ====== ====== ====== ====== ====== ====== ====== ======
:math:`n`    2      3      4      5      6      7      8      10     15
-----------  ------ ------ ------ ------ ------ ------ ------ ------ ------
:math:`a_n`  0.7979 0.8862 0.9213 0.9400 0.9515 0.9594 0.9650 0.9727 0.9823
===========  ====== ====== ====== ====== ====== ====== ====== ====== ======

..	See Devore, page 683

With one measurement per time point there are no subgroups (:math:`n=1`), and so no :math:`s_k`. Estimate
:math:`\sigma` from the :index:`moving range` instead, which is the absolute difference between each value
and the one before it: :math:`\widehat{\sigma} = \overline{MR}/1.128`. Here :math:`\overline{MR}` is the
average moving range, and 1.128 is the average distance between two values from a normal distribution with
:math:`\sigma = 1`. A slow drift in the phase 1 data inflates this estimate less than it inflates the
standard deviation of all the values. Positive autocorrelation makes the estimate too small, because
successive values are then close together: see the section on :ref:`autocorrelated data
<monitoring_autocorrelated_data>`.

More generally, using the :math:`\Gamma(...)` function, for example ``math.gamma(...)`` in Python, you can reproduce the above :math:`a_n` values.

.. math::

	a_n = \frac{\sqrt{2}\,\,\Gamma(n/2)}{\sqrt{n-1}\,\,\Gamma(n/2 - 0.5)}

Notice how the :math:`a_n` values tend to 1.0 the larger the subgroup size, indicating we need less of a correction to make the standard deviation less biased. Once we have this unbiased estimator for the standard deviation from these :math:`K` subgroups, we can write down suitable :index:`lower <single: lower control limit>` and :index:`upper control limits <single: upper control limit>` for the Shewhart chart:

.. math::
	:label: shewhart-limits

	\begin{array}{rcccl}
		 \text{LCL} = \overline{\overline{x}} - 3 \cdot \frac{\displaystyle \overline{S}}{\displaystyle a_n\sqrt{n}} &&  &&  \text{UCL} = \overline{\overline{x}} + 3 \cdot \frac{\displaystyle \overline{S}}{\displaystyle a_n\sqrt{n}}
	\end{array}

Historical data usually contain periods of unstable operation, so some of the subgroups chosen to calculate the phase 1 limits will often lie outside these calculated LCL and UCLs. (For data from stable operation, about 1 subgroup in 370 does so by chance alone.) Those portions of data not from stable operation, which are outside the limits, should not have been used to calculate these limits. Those unstable data bias the limits to be wider than required.

Exclude these :index:`outlier` data points and recompute the LCL and UCLs. Usually this process is repeated 2 to 3 times. It is wise to investigate the data being excluded to ensure they truly are from unstable operation. If they are from stable operation, then they should not be excluded. These data may be :ref:`violating the assumption of independence <monitoring_mistakes_to_avoid>`. One may consider using wider limits, or use an :ref:`EWMA control chart <monitoring_EWMA>`.

.. rubric:: Example

Bales of rubber are being produced, with every 10th bale automatically removed from the line for testing. Measurements of colour intensity are made on 5 sides of that bale, using calibrated digital cameras under controlled lighting conditions. The rubber compound is used for medical devices, so it needs to have the correct colour, as measured on a scale from 0 to 255. The average of the 5 colour measurements is to be plotted on a Shewhart chart. So we have a new data point appearing on the monitoring chart after every 10th bale.

In the above example the raw data are the bale's colour. There are :math:`n = 5` values in each subgroup. Collect say :math:`K=20` samples of good production bales considered to be from stable operation. No special process events were recorded while these bales were manufactured.

The data below represent the average of the :math:`n=5` samples from each bale, there are :math:`K=20` of these subgroups.

.. math::
 	\overline{x} = [245, 239, 239, 241, 241, 241, 238, 238, 236, 248, 233, 236, 246, 253, 227, 231, 237, 228, 239, 240]

The overall average is :math:`\overline{\overline{x}} = 238.8` and :math:`\overline{S} = 9.28`. The raw data are `available on this website <https://openmv.net/info/rubber-colour>`_ and you can verify the values of :math:`\overline{\overline{x}}` and :math:`\overline{S}` were correctly calculated.


*	Calculate the lower and upper control limits for this Shewhart chart.
*	Were there any points in the phase 1 data (training phase) that exceeded these limits?

	*	LCL = :math:`\overline{\overline{x}} - 3 \cdot \frac{\displaystyle \overline{S}}{\displaystyle a_n\sqrt{n}} = 238.8 - 3 \cdot \displaystyle \frac{9.28}{(0.94)(\sqrt{5})} = 225.6`
	*	UCL = :math:`\overline{\overline{x}} + 3 \cdot \frac{\displaystyle \overline{S}}{\displaystyle a_n\sqrt{n}} = 238.8 + 3 \cdot \displaystyle \frac{9.28}{(0.94)(\sqrt{5})} = 252.0`
	*	The group with :math:`\overline{x}` = 253 exceeds the calculated upper control limit.
	*	Investigate that subgroup before excluding it. Its 5 raw values lie between 251 and 255, and their standard deviation of 1.58 is far below the average of 9.28, so this bale is unlike the others. That :math:`\overline{x}` point is excluded and the limits recomputed. You can show the new :math:`\overline{\overline{x}} = 238.0` and :math:`\overline{S} = 9.68` and the new LCL = 224 and UCL = 252.


In source code:

.. code-block:: python

	import numpy as np
	from scipy.special import gamma

	# Given information (but calculate yourself
	# from https://openmv.net/info/rubber-colour)
	xbar = np.array([245, 239, 239, 241, 241, 241, 238,
	                 238, 236, 248, 233, 236, 246, 253,
	                 227, 231, 237, 228, 239, 240],
	                dtype=float)

	# Number of measurements per subgroup
	N_sub = 5

	# Average of the 20 standard deviations
	# of the 20 subgroups
	S = 9.28

	# xdb = x double bar = overall mean =
	#       mean of the means
	xdb = xbar.mean()

	num_an = np.sqrt(2) * gamma(N_sub / 2)
	den_an = np.sqrt(N_sub - 1) * gamma((N_sub - 1) / 2)
	an = num_an / den_an

	LCL = xdb - (3 * S / (an * np.sqrt(N_sub)))
	UCL = xdb + (3 * S / (an * np.sqrt(N_sub)))
	print(f"Control limits: [{round(LCL, 2)}; "
	      f"{round(UCL, 2)}]")
	# Control limits: [225.55; 252.05]

	print(f"Number > UCL: {(xbar > UCL).sum()}")
	# Number > UCL: 1
	print(f"Number < LCL: {(xbar < LCL).sum()}")
	# Number < LCL: 0

	# Look at the raw data of the subgroup above the UCL,
	# the 14th bale, before excluding it.
	import pandas as pd

	raw = pd.read_csv("https://openmv.net/file/rubber-colour.csv")
	bale = raw["Colour"].values.reshape(-1, N_sub)[13]
	print(bale, f"{bale.std(ddof=1):.2f}")
	# [254 255 253 252 251] 1.58

	# Exclude the one subgroup above the UCL.
	# Do this by setting it to NaN (missing).
	xbar[xbar > UCL] = np.nan

	# Calculate the mean, ignoring NaN.
	xdb = np.nanmean(xbar)

	# 'S' will change also. If you download the
	# raw data (link above), you can prove
	# that the new 'S' will be:
	S = 9.68

	# 'an' and N_sub will not change.

	LCL = xdb - (3 * S / (an * np.sqrt(N_sub)))
	UCL = xdb + (3 * S / (an * np.sqrt(N_sub)))
	print(f"Control limits: [{round(LCL)}; "
	      f"{round(UCL)}]")
	# Control limits: [224; 252]

Phase 1 versus phase 2 in this example
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The rubber-bale calculation above is entirely **phase 1**: we used a batch of historical subgroups to *estimate* where the chart's limits should sit. The steps were:

#.	collect :math:`K=20` subgroups believed to be from stable operation;
#.	compute the grand mean |xdb| and the average subgroup standard deviation :math:`\overline{S}`, giving a first set of limits, [225.6, 252.0];
#.	notice the subgroup with :math:`\overline{x}=253` lies above the UCL, investigate it, exclude it, and recompute, arriving at the final limits, [224, 252].

Nothing has been monitored yet. Phase 1 answers only the question "where should the limits sit?".

**Phase 2** begins once those limits are frozen. Each new subgroup average, as its bale is tested, is plotted against the fixed centre line and the fixed [224, 252] limits; no limit is recomputed. A point outside the limits raises a signal. Suppose the next six bales give subgroup averages of 242, 236, 248, 254, 240, and 233. Only the fourth, :math:`\overline{x}=254`, lies above the UCL of 252, so the chart signals on that bale and the operator investigates.

.. code-block:: python

	# Phase 1 produced these frozen limits:
	LCL, UCL = 224.0, 252.0

	# Phase 2: plot each new subgroup average against
	# the frozen limits and flag any that fall outside.
	new_xbar = np.array([242, 236, 248, 254, 240, 233])
	signals = (new_xbar > UCL) | (new_xbar < LCL)
	for k, (value, flag) in enumerate(zip(new_xbar, signals), start=1):
	    state = "SIGNAL" if flag else "in control"
	    print(f"Bale {k}: xbar={value} -> {state}")
	# Bale 1: xbar=242 -> in control
	# Bale 2: xbar=236 -> in control
	# Bale 3: xbar=248 -> in control
	# Bale 4: xbar=254 -> SIGNAL
	# Bale 5: xbar=240 -> in control
	# Bale 6: xbar=233 -> in control

The limits are calculated *once*, in phase 1, and then held fixed throughout phase 2. Re-estimating them from the phase 2 data as it arrives would let the centre line, and the limits with it, follow a slow drift and hide the very problem you are trying to detect.

.. _monitoring_judging_performance:

Judging the chart's performance
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. youtube:: https://www.youtube.com/watch?v=vHbjFQSOiNQ&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=62

There are 2 ways to :index:`judge performance of a monitoring chart <single: monitoring chart assessment>`. In particular here we discuss the Shewhart chart:

.. rubric:: 1. Error probability.

.. index::
	single: type I error
	single: type II error
	pair: type I error; type II error
	see: false alarm; type I error
	see: false positive; type I error
	see: producer's risk; type I error
	see: false rejection rate; type I error
	see: false negative; type II error
	see: consumer's risk; type II error
	see: false acceptance rate; type II error

We define two types of errors, Type I and Type II, which are a function of the lower and upper control limits (LCL and UCL).

You make a **type I error** when your sample is typical of normal operation, yet, it falls outside the UCL or LCL limits. We showed in the theoretical derivation that the area covered by the upper and lower control limits is 99.73%. The probability of making a type I error, usually denoted as :math:`\alpha` is then :math:`100 - 99.73 = 0.27\%`.

*Synonyms* for a **type I error**: false alarm, false positive (used mainly for testing of diseases), producer's risk (used for acceptance sampling, because here as the producer you will be rejecting an acceptable sample), false rejection rate, or alpha.

You make a **type II error** when your sample really is abnormal, but falls within the UCL and LCL limits and is therefore not detected. This error rate is denoted by :math:`\beta`, and it is a function of the degree of abnormality, which we derive next.

*Synonyms* for a **type II error**: false negative (used mainly for testing of diseases), consumer's risk (used for acceptance sampling, because your consumer will be receiving product that was accepted but is defective), false acceptance rate, or beta.

To quantify the probability :math:`\beta`, recall that a Shewhart chart is for monitoring location, so we make an assumption that the new, abnormal sample comes from a distribution which has shifted its location from :math:`\mu` to :math:`\mu + \Delta\sigma` (:math:`\Delta` can be positive or negative). Now, what is the probability this new sample, which comes from the shifted distribution, will fall within the existing LCL and UCL? The figure below shades that probability, :math:`\beta`: the part of the shifted distribution that still lies between the LCL and the UCL.

.. math::

	\alpha &= Pr\left(\overline{x}\,\,\text{is in control, but lies outside the limits}\right) = \text{type I error rate}\\
	\beta &= Pr\left(\overline{x}\,\,\text{is not in control, but lies inside the limits}\right) = \text{type II error rate}

.. code-block:: python

	# Type II error: the probability a shifted subgroup mean still
	# lands inside the limits. Working in units of the raw sigma,
	# with n = 4 and a shift of delta = 1 sigma.
	n, delta = 4, 1.0
	se = 1 / np.sqrt(n)              # standard error of xbar, in sigma units
	LCL, UCL = -3 * se, 3 * se       # limits around the in-control mean of 0
	beta = norm.cdf(UCL, delta, se) - norm.cdf(LCL, delta, se)
	print(f"beta = {beta:.4f} for a {delta} sigma shift, n = {n}")
	# beta = 0.8413 for a 1.0 sigma shift, n = 4

	x = np.linspace(-4 * se, delta + 4 * se, 600)
	fig = go.Figure()
	fig.add_trace(go.Scatter(x=x, y=norm.pdf(x, 0, se), name="in control"))
	fig.add_trace(go.Scatter(x=x, y=norm.pdf(x, delta, se), name="shifted"))
	# Shade the beta region: the shifted curve between the limits.
	mask = (x >= LCL) & (x <= UCL)
	fig.add_trace(go.Scatter(x=x[mask], y=norm.pdf(x[mask], delta, se),
	                         fill="tozeroy", mode="none",
	                         fillcolor="rgba(0,0,200,0.3)", name="beta"))
	for limit in (LCL, UCL):
	    fig.add_vline(x=limit, line_dash="dash")
	fig.show()

.. figure:: ../figures/monitoring/show-shift-beta-error.png
	:width: 800px
	:align: center
	:scale: 70
	:alt: The distribution of subgroup averages before and after a shift in the mean; the part of the shifted distribution that still lies between the control limits is shaded as the type II error

.. _monitoring_sluggish_shewhart_chart:

The table below shows that :math:`\beta` is a function of the amount by which the process shifts = :math:`\Delta`, where :math:`\Delta=1` implies the process has shifted up by :math:`1\sigma`. The table was calculated for :math:`n=4` and used critical limits of :math:`\pm 3 \sigma_{\overline{X}}`. Each entry is :math:`\beta = \Phi(3 - \Delta\sqrt{n}) - \Phi(-3 - \Delta\sqrt{n})`, the probability that the shifted subgroup mean still lands between the limits, where :math:`\Phi` is the cumulative distribution function of the standard normal. The code below reproduces the table.

==============================  ====== ====== ====== ====== ====== ======
:math:`\Delta`                  0.25   0.50   0.75   1.00   1.50   2.00
------------------------------  ------ ------ ------ ------ ------ ------
:math:`\beta` when :math:`n=4`  0.9936 0.9772 0.9332 0.8413 0.5000 0.1587
==============================  ====== ====== ====== ====== ====== ======

.. code-block:: python

	import numpy as np
	from scipy.stats import norm

	n = 4
	delta = np.array([0.25, 0.50, 0.75, 1.00, 1.50, 2.00])
	beta = (norm.cdf(+3 - delta * np.sqrt(n))
	        - norm.cdf(-3 - delta * np.sqrt(n)))

	print(" ".join(f"{b:.4f}" for b in beta))
	# 0.9936 0.9772 0.9332 0.8413 0.5000 0.1587

.. _monitoring_shewart_chart_slugishness:

The key point you should note from the table is that a Shewhart chart is *not good* (it is slow) at detecting a change in the location (level) of a variable. This is surprising given the intention of the plot is to monitor the variable's location. Even a moderate shift of :math:`0.75\sigma` units :math:`(\Delta=0.75)` will only be detected around 6.7% of the time (:math:`100-93.3\%`) when :math:`n=4`. That 6.7% is the chance of detecting the shift on any *single* subgroup; because each new subgroup is another independent opportunity, the shift is caught after about 15 subgroups on average. The chart is slow, not blind, as the :ref:`average run length <monitoring_arl>` below makes precise. We will discuss :ref:`CUSUM charts <monitoring_CUSUM_charts>` and the Western Electric rules, next, as a way to speed up detection.

It is straightforward to see how the type I, :math:`\alpha`, error rate can be adjusted - simply move the LCL and UCL up and down, as required, to achieve your desired error rates. There is nothing wrong in arbitrarily shifting these limits - :ref:`more on this later <monitoring_adjust_limits>` in the section on adjusting limits.

However what happens to the type II error rate as the LCL and UCL bounds are shifted away from the target?  Imagine the case where you want to have :math:`\alpha \rightarrow 0`. As you make the UCL higher and higher, the value for :math:`\alpha` drops, but the value for :math:`\beta` increases, since the control limits have become wider!  **For a given chart and subgroup size, you cannot simultaneously lower the type I and type II error by moving the limits**, or as said more colloquially, "there is no free lunch".

.. _monitoring_arl:

.. rubric:: 2. Using the average run length (ARL)

The :index:`average run length` (ARL) is defined as the average number of sequential samples we expect before seeing an out-of-bounds, or out-of-control signal. When the process is on target, this is given by the inverse of :math:`\alpha`, as :math:`\text{ARL}_0 = \frac{1}{\alpha}`. This assumes that the plotted points are independent and that the limits are known exactly; with limits estimated from a few dozen subgroups the realised :math:`\text{ARL}_0` can differ noticeably from the value calculated here. Recall for the theoretical distribution we had :math:`\alpha = 0.0027`, so :math:`\text{ARL}_0 = 370`. Thus we expect a run of 370 samples between false alarms; this is the *in-control* ARL, written :math:`\text{ARL}_0`.

The complementary quantity is the *out-of-control* ARL, :math:`\text{ARL}_1 = \frac{1}{1-\beta}`, the average number of subgroups needed to detect a shift that is genuinely present. For the :math:`0.75\sigma` shift discussed above (:math:`n=4`, :math:`\beta = 0.9332`), :math:`\text{ARL}_1 = 1/(1-0.9332) \approx 15` subgroups; for a :math:`1\sigma` shift it is :math:`1/(1-0.8413) \approx 6`. So the single-subgroup :math:`\beta` overstates how blind the chart is: each new subgroup is another chance to detect, and detection compounds over successive samples. A good chart has a large :math:`\text{ARL}_0` (rare false alarms) and a small :math:`\text{ARL}_1` (fast detection); the two are traded off against each other.

Each new subgroup mean is a draw from the shifted distribution. It lies inside the limits with probability :math:`\beta`, and outside them with probability :math:`1 - \beta`. The run length is the number of draws up to the first one outside, so it differs from run to run, and :math:`\text{ARL}_1` is its average.

.. interactive:: shewhart
	:ask: How many subgroups go by before the chart signals the shift?

	.. figure:: ../figures/monitoring/shewhart-run-length.png
		:width: 900px
		:align: center
		:alt: A Shewhart chart of 16 subgroup means of four samples each, in units of sigma from the target, between limits at -1.5 and 1.5. The mean shifts up by one sigma after subgroup 10. Subgroups 11 to 15 lie inside the limits, and subgroup 16 lies above the upper limit: a signal, detected after 6 subgroups. At the right, on the same axis, is the distribution of the subgroup means after the shift, centered at 1: the part inside the limits, beta, is 0.8413, and the part above the upper limit is 0.1587. The average run length is 1 / (1 - 0.8413) = 6.3.

		The mean shifts after subgroup 10. The distribution at the right is that of the subgroup means after the shift, on the same axis: the blue part lies inside the limits, and the orange part is the chance that the next subgroup gives a signal.


Extensions to the basic Shewhart chart to help monitor stability of the location
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	single: center line

The :index:`Western Electric rules`: we saw above how sluggish the Shewhart chart is in detecting a small shift in the process mean, from :math:`\mu` to :math:`\mu + \Delta\sigma`. The **Western Electric rules** are an attempt to more rapidly detect a process shift, by raising an alarm when these *improbable* events occur. The basic chart already implements the primary rule, a single point beyond :math:`3\sigma_{\overline{X}}`, where :math:`\sigma_{\overline{X}}` is the standard deviation of the plotted value; the three supplementary run rules are added on top of it:

#. Two out of 3 consecutive points lie beyond :math:`2\sigma_{\overline{X}}` on the same side of the centre line
#. Four out of 5 consecutive points lie beyond :math:`1\sigma_{\overline{X}}` on the same side of the centre line
#. Eight successive points lie on the same side of the center line

However, an alternative chart, the CUSUM chart is more effective at detecting a small, sustained shift in the mean. Notice also that each extra rule is another way to signal, so the rules raise sensitivity but shorten the in-control ARL: the four rules together give :math:`\text{ARL}_0 \approx 92` rather than 370 (calculated as in Champ and Woodall, "`Exact results for Shewhart control charts with supplementary runs rules <https://doi.org/10.1080/00401706.1987.10488266>`_", *Technometrics*, **29** (4), 393-399, 1987), meaning more frequent false alarms. Adding still more rules continues this trade-off.

**Adding robustness**: the phase 1 derivation of a monitoring chart is iterative. If you find a point that violates the LCL and UCL limits, then the approach is to remove that point, and recompute the LCL and UCL values. That is because the LCL and UCL limits would have been biased up or down by these unusual :math:`\overline{x}_k` points.

	This iterative approach can be tiresome with data that has spikes, missing values, outliers, and other problems typical of data pulled from a process database (:index:`historian <single: data historian>`). :index:`Robust monitoring charts <single: robust monitoring chart>` are procedures to calculate the limits so the LCL and UCL are resistant to the effect of outliers. For example, a robust procedure might use the medians and MAD instead of the mean and standard deviation. An examination of various robust procedures, especially that of the interquartile range, is given in the paper by D. M. Rocke, `Robust Control Charts <https://literature.learnche.org/item/174/robust-control-charts>`_, *Technometrics*, **31** (2), p 173 - 184, 1989.

	*Note*: do not use robust methods to calculate the values plotted on the charts during phase 2, only use robust methods to calculate the chart limits in phase 1!

.. index::
	single: warning limits
	single: action limits

**Warning limits**: it is common to see warning limits on a monitoring chart at :math:`\pm 2 \sigma_{\overline{X}}`, while the :math:`\pm 3\sigma_{\overline{X}}` limits are called the action limits. Real-time computer systems usually use a colour scheme to distinguish between the warning state and the action state. For example, the chart background changes from green, to orange to red as the deviations from target become more severe.

.. _monitoring_adjust_limits:

**Adjusting the limits**: The :math:`\pm 3\sigma_{\overline{X}}` limits are not set in stone. Depending on the degree to which the source data obey the assumptions, and the frequency with which spikes and outliers contaminate your data, you may need to adjust your limits, usually wider, to avoid frequent false alarms. Nothing makes a monitoring chart more useless to operators than frequent false alarms ("`crying wolf <https://en.wikipedia.org/wiki/The_Boy_Who_Cried_Wolf>`_"). However, :ref:`recall that there is no free lunch <monitoring_judging_performance>`: for a given chart and subgroup size, moving the limits lowers one error and raises the other.

**Changing the subgroup size**: It is perhaps a counterintuitive result that increasing the subgroup size, :math:`n`, leads to a more sensitive detection system for shifts in the mean, because the control limits are pulled in tighter. However, the larger :math:`n` also means that it will take longer to see the detection signal as the subgroup mean is averaged over more raw data points. So there is a trade-off between subgroup size and the run length (time to detection of a signal).

.. _monitoring_mistakes_to_avoid:

Mistakes to avoid
~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	single: specification limits

#.	Imagine you are monitoring an aspect of the final product's quality, e.g. viscosity, and you have a product specification that requires that viscosity to be within, say 40 to 60 cP. It is a mistake to place those **specification limits** on the monitoring chart as a guide when to take action. It is also a mistake to use the required specification limits instead of the LCL and UCL. The monitoring chart is to detect abnormal variation in the process and gives a signal on when to take action, not to inspect for quality specifications. You can certainly have another chart for that, but the process monitoring chart's limits are intended to monitor process stability, and these Shewhart stability limits are calculated differently. Ideally the specification limits lie beyond the spread of the individual values, :math:`\mu \pm 3\sigma` (see the section on :ref:`process capability <monitoring_process_capability>`). For a chart of subgroup means the LCL and UCL are narrower than that spread by a factor of :math:`\sqrt{n}`, so they cannot be compared with the specification limits directly.

#.	Shewhart chart limits were calculated with the assumption of **independent subgroups** (e.g. subgroup :math:`i` has no effect on subgroup :math:`i+1`). For a process with mild autocorrelation, averaging :math:`n` samples into each subgroup reduces, though does not remove, the relationship between successive subgroup means. However processes with heavy autocorrelation (slow moving processes sampled at a high rate, for example), will have LCL and UCL calculated from equation :eq:`shewhart-limits` that will raise false alarms too frequently. In these cases you can widen the limits, or remove the autocorrelation from the signal. More on this in the later section on :ref:`autocorrelated data <monitoring_autocorrelated_data>`.

#.	The limits also assume that the :math:`n` values **within each subgroup** are independent, since :math:`\sigma_{\overline{X}} = \sigma/\sqrt{n}` relies on it. Consecutive samples from a process are often positively autocorrelated, which has two effects that act in the same direction: the within-subgroup standard deviations understate :math:`\sigma`, and the subgroup means vary more than :math:`\sigma/\sqrt{n}`. Both make the LCL and UCL too narrow, so the chart raises false alarms on a process that has not changed. The :ref:`flotation cell example <APPS_multivariate_monitoring_univariate>` shows this on plant data, and compares those limits with limits estimated from the spread of the subgroup means.

#.	Using Shewhart charts on two or more **highly correlated quality variables**, usually on your final product measurement, can increase your type II (consumer's risk) dramatically. We will come back to this very important topic in the section on :ref:`latent variable models <LVM_monitoring>`, where we will counterintuitively prove that an observation can be within the limits of every individual chart and still be outside the joint limits.
