Other types of monitoring charts
================================

.. index::
	pair: S chart; process monitoring
	pair: R chart; process monitoring
	pair: p chart; process monitoring
	pair: np chart; process monitoring
	pair: EWMV chart; process monitoring
	see: range chart; R chart
	see: exponentially weighted moving variance; EWMV chart

You may encounter other charts in practice:

	*	The *S chart* is for monitoring the subgroup's standard deviation. Take the group of :math:`n` samples and show their standard deviation on a Shewhart-type chart. The limits for the chart are calculated using similar correction factors as were used in the derivation for the :math:`\overline{x}` Shewhart chart. This chart has a LCL :math:`\geq 0`.

	*	The *R chart* was a precursor for the *S chart*, where the *R* stands for range, the subgroup's maximum minus minimum. It was used when charting was done manually, as standard deviations were tedious to calculate by hand.

	*	The *np chart* and *p chart* are used when monitoring the proportion of defective items using a pass/fail criterion. The *np chart* plots the number of defective items in samples of a constant size :math:`n`; the *p chart* plots the fraction of defective items, and allows the sample size to vary. Both charts are derived using the binomial distribution.

	*	The *exponentially weight moving variance* (EWMV) chart is an excellent chart for monitoring for an increase in product variability. Like the :math:`\lambda` from an EWMA chart, the EWMV also has a sliding parameter that can balance current information and historical information to trade-off sensitivity. More information is available in the paper by J.F. MacGregor, and T.J. Harris, "`The Exponentially Weighted Moving Variance <https://learnche.org/literature/item/178/the-exponentially-weighted-moving-variance>`_", *Journal of Quality Technology*, **25**, p 106-118, 1993.
