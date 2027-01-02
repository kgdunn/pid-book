.. _univariate_histograms:

Histograms and probability distributions
=========================================

.. youtube:: https://www.youtube.com/watch?v=oA5HgF1vmXE&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=6

.. index::
	single: histograms
	single: frequency distribution
	single: probability distribution

The :ref:`previous section <univariate-about-variability>` has hopefully convinced you that variation in a process is inevitable. This section aims to show how we can visualize and quantify any variability in a recorded vector of data.

A **frequency distribution** is a summary of the variation in a measured variable. It shows the *number* of samples that occur in a *category*. For example: number of children born, categorized against the sex recorded at birth: male or female.

.. image:: ../figures/univariate/histogram-children-by-gender.png
	:scale: 35
	:align: left
	:width: 900px
	:alt: A bar plot of the number of children born in Hamilton in April 2009, 2739 in total: 1420 male and 1319 female.

The raw data in the above example was a vector that consisted of 2739 text entries, with 1420 of them as ``Male`` and 1319 of them as ``Female``. In this case ``Female`` and ``Male`` represent the two categories.

A bar plot shows the frequency distribution of a :index:`categorical variable <single: categorical variable>`; for a :index:`continuous variable` the same idea gives a histogram, after dividing the range into bins. Here is an example showing the mass of cartons of 1 kg of flour. The continuous variable, mass, is divided into equal-size :index:`bins <single: bin, in a histogram>` that cover the range of the available data.  Notice how the packaging system has to overfill each carton so that the vast majority of packages weigh over 1 kg (what is the average package mass?). If the variability in the packaging system could be reduced - the spread of the data made narrower - then the histogram can be shifted to the left, thereby reducing overfill.

.. image:: ../figures/univariate/histogram-package-mass.png
	:scale: 50
	:align: center
	:width: 900px
	:alt: A histogram of the mass, in grams, of each of 500 packages. The masses run from 950 g to 1250 g, and the tallest bar, more than 90 packages, is near 1120 g. A dashed vertical line marks the nominal fill of 1 kg: almost all the packages lie above it.

.. literalinclude:: /univariate-review/gists/histogram-normal-distribution.py
	:language: python

Try creating a fictitious histogram for each of the following situations:

-	The grades for a class for a really easy test.
-	The numbers thrown from a 6-sided die.
-	The annual income for people in your country.
-   Analytical measurements taken in a laboratory, by the same person or computerized process.

.. - seeds with the same size later become plants of different heights and yield of fruit
.. - people born in the same year have lives of different duration due to environmental, genetic, health and societal factors
.. - games such as poker, roulette, lotteries, dice
.. - weight of corn seeds (average is 200mg)

In preparing the above histograms, what have you implicitly inferred about time-scales? These histograms show the long-term distribution (probabilities) of the system being considered. This is why *concepts of chance and random phenomena* can be used to describe systems and processes. Probabilities can be used to describe our long-term expectations. Let us contrast some long-term and short-term expectations next:

-	A long-term sex ratio at birth of 1.06:1 (boy:girl) is expected in Canada; but a newly pregnant mother would not know the sex.
-	The long-term data from a process shows an 85% output yield from our batch reactor; but tomorrow it could be 59% and the day after that 86%.
-	We know that a fair die has a 16.67% chance of showing a 4 when thrown, but we cannot predict the value of the next throw.

Even if we have complete mechanistic knowledge of our process, the concepts from probability and statistics are useful to summarize and communicate information about past behaviour, and the expected future behaviour.

Steps to creating a frequency distribution, illustrated with 4 examples, labelled A, B, C, and D.

	#.	Decide what you are measuring:

		A.	acceptable or unacceptable metal appearance: yes/no
		B.	number of defects on a metal sheet: none, low, medium, high
		C.	yield from the batch reactor: somewhat continuous - quantized due to rounding to the closest integer
		D.	daily ambient temperature, in kelvin: continuous values

	#.	Decide on a resolution for the measurement axis:

		A.	acceptable/unacceptable (1/0) code for the metal's appearance
		B.	use a scale from 1 to 4 that grades the number of defects: none, low, medium, high
		C.	batch yield is measured in 1% increments, reported either as 78, 79, 80, 81%, *etc*.
		D.	temperature is measured to a 0.05 K precision, but we can report the values in bins of 5 K

	#.	Report the number of observations in the sample or population that fall within each bin (resolution step):

		A.	the numbers of metal pieces with appearance level "acceptable" and "unacceptable" are added up
		B.	the number of pieces with each defect level (1, 2, 3, 4) is counted
		C.	the number of batches with yield inside each bin level is calculated
		D.	the number of temperature values inside each bin level is computed

	#.	Plot the number of observations in each category as a bar plot. If you plot the number of observations divided by the total number of observations, :math:`N`, then you are plotting the **relative frequency**.

The four cases are shown below. Notice how the resolution chosen in step 2 sets what the
plot can show: A has two bars and can only report a proportion, B has four ordered grades,
C is quantized to whole percentages so each bar is one distinct yield value, and D is a
continuous measurement that only becomes a distribution once it is collected into bins.

.. image:: ../figures/univariate/frequency-distribution-four-cases.png
	:alt: Four frequency distributions. A, metal appearance, yes or no: two bars, 51 unacceptable and 349 acceptable pieces out of 400. B, defects on a metal sheet, four grades: 188 sheets with none, 108 low, 72 medium and 32 high. C, batch yield, rounded to 1%: one bar for each whole percentage, from about 66% to 98%, for 300 batches, with the tallest bar near 81%. D, daily temperature, binned every 5 K: a histogram of 365 days from 260 K to 310 K, with the tallest bar between 280 K and 285 K.
	:scale: 20
	:align: center

.. literalinclude:: ../figures/univariate/frequency-distribution-four-cases.py
	:language: python

.. index::
	single: frequency, relative

A :index:`relative frequency` (the count divided by :math:`N`) is sometimes preferred:

-	we do not need to report the total number of observations, :math:`N`
-	it can be compared to other distributions
-	if :math:`N` is large enough, then the relative frequency histogram starts to resemble the population's distribution
-	dividing the relative frequency by the bin width gives the :index:`density`: the area under a density histogram is equal to 1, which is what relates it to probability

.. image:: ../figures/univariate/frequency-histogram.png
	:alt: Two histograms of the same 1000 random values, which lie between about -3.5 and 3.5 and pile up around 0. The left one, titled Frequency histogram (counts), has the count in each bin on its vertical axis: the tallest bar is about 190. The right one, titled Density histogram (area = 1), has the same shape with the density on its vertical axis: the tallest bar is about 0.38.
	:scale: 60
	:align: center


.. literalinclude:: /univariate-review/gists/histogram-area.py
	:language: python

The width of the bins is a choice, and it decides what a histogram can show. The height of a bar in
a density histogram is its count, divided by :math:`N` and by the width of the bin. So the area of
all the bars is 1, whatever the width.

.. interactive:: histogram
	:ask: Two packaging lines, 500 packages from each. Which line uses two filling machines?

	.. figure:: ../figures/univariate/bin-width.png
		:width: 900px
		:align: center
		:alt: Six density histograms of the mass of packages, in grams: line A in the top row and line B in the bottom row, with bins of 80, 20 and 4 g from left to right. With bins of 80 g both lines show one broad hump around 1100 g. With bins of 20 g line A has one peak near 1100 g, and line B has two peaks, near 1060 and 1140 g. With bins of 4 g the bars of both lines go up and down from one bin to the next.

		Two packaging lines with nearly the same average and standard deviation, in bins of three
		widths. One of the lines uses two filling machines.
