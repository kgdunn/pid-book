Full factorial designs
=======================

.. index::
	pair: full factorial; experiments
	pair: factorial design; experiments
	single: 2^k design

.. youtube:: https://www.youtube.com/watch?v=LhK38-4ruU0&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=36

.. _kg-level:
.. _kg-operating-range:

In this section we learn how, and why, we should change more than one variable at a time. We will use factorial designs because

	-	We can visually interpret these designs, and see where to run future experiments;

	-	These designs require relatively few experiments per factor studied; and

	-	They are often building blocks for more complex designs.

Most often we have two or more factors that affect our response variable, :math:`y`. In this section we consider the case when these factors are at two levels. Some examples would be to operate at low or high pH, select long operating times or short operating times, use catalyst A or B and use mixing system A or B. The general guidance is to choose the low and high values at the edges of normal operation. It is **not** wise to use the minimum and maximum values that each factor could possibly have; they will likely be too extreme. We will see an example of this in the section on :ref:`saturated designs <DOE-saturated-screening-designs>`.

.. toctree::
   :maxdepth: 2

   using-two-levels-for-two-or-more-factors
   analysis-by-least-squares-modelling
   example-design-and-analysis-of-a-three-factor-experiment
   assessing-significance-of-main-effects-and-interactions
   summary-so-far
