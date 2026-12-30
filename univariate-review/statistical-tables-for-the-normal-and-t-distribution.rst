
.. index::
	single: statistical tables
	single: normal distribution; table for
	single: t-distribution; table for

Statistical tables for the normal- and t-distribution
============================================================================

.. _univariate_statistical_tables:

.. image:: ../figures/univariate/Statistical-tables/Statistical-tables.png
	:alt: A page of statistical tables. The upper part, for the normal distribution, has two plots of the cumulative area q under the normal distribution against z, from -3 to 3: an arrow in the left plot goes from a value of z to its area, norm.cdf(z), and an arrow in the right plot goes from an area to its value of z, norm.ppf(q). Under the left plot a table gives the area for 19 values of z from -3.00 (0.001350) to 3.00 (0.9987). Under the right plot a table gives z for 19 areas from 0.001 (-3.090) to 0.999 (3.090). The lower part, for the t-distribution, has a plot of the distribution with the area in the right tail beyond z shaded, and a table of z for 17 values of the degrees of freedom, from 1 to 60 and infinite, in the rows, and for tail areas of 0.4, 0.25, 0.1, 0.05, 0.025, 0.01 and 0.005 in the columns. With infinite degrees of freedom the values are 0.253, 0.674, 1.28, 1.64, 1.96, 2.33 and 2.58.
	:scale: 67
	:width: 900
	:align: center

If interested, this code calculates the values in the two normal distribution tables and draws the
cumulative curve:

.. code-block:: python

	import numpy as np
	import pandas as pd
	from scipy.stats import norm, t

	pd.options.plotting.backend = "plotly"

	# Left table: the cumulative area under the
	# normal distribution, below each z-value
	z = np.array([-3, -2.75, -2.5, -2.25, -2, -1.8,
	              -1.5, -1, -0.5, 0, 0.5, 1, 1.5,
	              1.8, 2, 2.25, 2.5, 2.75, 3])
	cumulative_probability = norm.cdf(z)
	print(np.round(cumulative_probability, 5))
	# [0.00135 0.00298 0.00621 0.01222 0.02275
	#  0.03593 0.06681 0.15866 0.30854 0.5
	#  0.69146 0.84134 0.93319 0.96407 0.97725
	#  0.98778 0.99379 0.99702 0.99865]

	# Right table: the z-value below which each
	# cumulative area lies
	area = np.array([0.001, 0.0025, 0.005, 0.01,
	                 0.025, 0.05, 0.075, 0.1, 0.3,
	                 0.5, 0.7, 0.9, 0.925, 0.95,
	                 0.975, 0.99, 0.995, 0.9975,
	                 0.999])
	quantile = norm.ppf(area)
	print(np.round(quantile, 3))
	# [-3.09  -2.807 -2.576 -2.326 -1.96  -1.645
	#  -1.44  -1.282 -0.524  0.     0.524  1.282
	#   1.44   1.645  1.96   2.326  2.576  2.807
	#   3.09 ]

	fig = pd.DataFrame(
	    {"z": z,
	     "Cumulative area": cumulative_probability}
	).plot.line(x="z", y="Cumulative area",
	            markers=True)
	fig.show()

This code calculates the :math:`t`-distribution table and draws the curve of the
:math:`t`-distribution with 5 degrees of freedom:

.. code-block:: python

	# The z-value that leaves each tail area above
	# it, for each number of degrees of freedom
	dof = [1, 2, 3, 4, 5, 10, 15, 20, 30, 60, np.inf]
	tail_area = [0.4, 0.25, 0.1, 0.05, 0.025, 0.01,
	             0.005]
	t_table = pd.DataFrame(
	    {tail: t.ppf(1 - tail, df=dof)
	     for tail in tail_area},
	    index=dof,
	)
	print(t_table.round(3))
	#       0.400  0.250  0.100  0.050   0.025   0.010   0.005
	# 1.0   0.325  1.000  3.078  6.314  12.706  31.821  63.657
	# 2.0   0.289  0.816  1.886  2.920   4.303   6.965   9.925
	# 3.0   0.277  0.765  1.638  2.353   3.182   4.541   5.841
	# 4.0   0.271  0.741  1.533  2.132   2.776   3.747   4.604
	# 5.0   0.267  0.727  1.476  2.015   2.571   3.365   4.032
	# 10.0  0.260  0.700  1.372  1.812   2.228   2.764   3.169
	# 15.0  0.258  0.691  1.341  1.753   2.131   2.602   2.947
	# 20.0  0.257  0.687  1.325  1.725   2.086   2.528   2.845
	# 30.0  0.256  0.683  1.310  1.697   2.042   2.457   2.750
	# 60.0  0.254  0.679  1.296  1.671   2.000   2.390   2.660
	# inf   0.253  0.674  1.282  1.645   1.960   2.326   2.576

	# A line at z = 1.5 marks where the tail starts
	x = np.linspace(-5, 5, 1001)
	fig = pd.DataFrame(
	    {"z": x, "Density": t.pdf(x, df=5)}
	).plot.line(x="z", y="Density")
	fig.add_vline(x=1.5)
	fig.show()
