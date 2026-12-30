Poisson distribution
=======================

.. index:: rare events, system failures

The :index:`Poisson distribution` is useful to characterize rare events (number of cell divisions in a small time unit), system failures and breakdowns, or number of flaws on a product (contaminations per cubic millimetre). These are events that have a very small probability of occurring within a given time interval or unit area (e.g. pump failure probability per minute = 0.000002), but there are many opportunities for the event to possibly occur (e.g. the pump runs continuously). A key assumption is that the events must be independent, and occur at a constant average rate over the interval. If one pump breaks down, then the other pumps must not be affected; if one flaw is produced per unit area of the product, then other flaws that appear on the product must be independent of the first flaw.

Let :math:`n` = number of opportunities for the event to occur. If this is a time-based system, then it would be the number of minutes the pump is running. If it were an area/volume based system, then it might be the number of square inches or cubic millimetres of the product. Let :math:`p` = probability of the event occurring: e.g. :math:`p = 0.000002` chance per minute of failure, or :math:`p = 0.002` of a flaw being produced per square inch.  The :index:`rate parameter <single: rate parameter; Poisson distribution>` at which the event occurs is then given by :math:`\eta = np` and is a count of events per unit time or per unit area. A value for :math:`p` can be found using long-term, historical data.

There are two important properties:

#.	The mean of the distribution, the expected number of events in the interval, is the rate at which unusual events occur = :math:`\eta = np`
#.	The variance of the distribution is also :math:`\eta`. This property is particularly interesting - state in your own words what this implies.

Formally, the Poisson distribution can be written as :math:`\displaystyle p(x) = \frac{e^{-\eta}\eta^{x}}{x!}`, for :math:`x = 0, 1, 2, \ldots`, with a plot as shown for :math:`\eta = 4`. Please note the lines are only guides, the probability is only defined at the integer values marked with a circle.

.. image:: ../figures/univariate/poisson-distribution.png
	:align: right
	:scale: 60
	:width: 900
	:alt: The Poisson distribution with eta = 4: the probability p(x) against the number of events, x, from 0 to 15, drawn as a dot on top of a vertical line at each whole number. The probability is highest, just under 0.20, at x = 3 and at x = 4, and it is close to zero from x = 11. A light line joins the dots as a guide.


:math:`p(x)` expresses the probability that there will be :math:`x` occurrences (must be an integer) of this rare event in the same interval of time or unit area as :math:`\eta` was measured.

*Example*: Equipment in a chemical plant can and will fail. Since it is a rare event, let's use the Poisson distribution to model the failure rates. Historical records on a plant show that a particular supplier's pumps are, on average, prone to failure in a month with probability :math:`p = 0.01` (1 in 100 chance of failure each month). There are 50 such pumps in use throughout the plant. *What is the probability that* either 0, 1, 3, 6, 10, or 15 *pumps will fail this year?* (Create a table)

	:math:`\eta = 12\,\frac{\displaystyle \text{months}}{\displaystyle \text{year}} \times 50\,\text{pumps} \times 0.01\,\frac{\displaystyle\text{failure}}{\displaystyle\text{month}} = 6\,\frac{\displaystyle\text{pump failures}}{\displaystyle\text{year}}`

	.. csv-table::
	   :header: :math:`x`, :math:`p(x)`
	   :widths: 30, 80

		0, 0.25% chance
		1, 1.5%
		3, 8.9%
		6, 16%
		10, 4.1%
		15, 0.089%

.. code-block:: python

	from scipy.stats import poisson

	x = [0, 1, 3, 6, 10, 15]

	# scipy calls the Poisson parameter 'mu'.
	print(poisson.pmf(x, mu=6))
	# [0.00247875 0.01487251 0.08923508
	#  0.16062314 0.04130309 0.00089126]
