.. _DOE-COST-approach:

Changing one single variable at a time (COST)
==============================================

.. index::
	pair: COST approach; experiments
	pair: one-factor-at-a-time; experiments
	single: Fisher, R. A.
	see: OFAT; one-factor-at-a-time
	see: change one single variable at a time; COST approach

.. youtube:: https://www.youtube.com/watch?v=BpCxktmoTig&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=35

How do we go about running our experiments when there is more than one variable present that affects our outcome, :math:`y`?  In this section we describe **how not to do it**.

You will certainly have seen the recommendation that we must **c**\ hange **o**\ ne **s**\ ingle variable at a **t**\ ime (COST):

	*	Something goes wrong with a recipe: for example, the pancakes are not as fluffy as normal, or the muffins don't rise as much as they should. You are convinced it is the new brand of all-purpose flour you recently bought. You change only the flour the next time you make pancakes to check your hypothesis.

	*	.. _kg-cost:

		University labs are notorious for asking you to change one variable at a time. The reason is that these labs intend for you to learn what the effect of a single variable is on some other variable (e.g. change temperature in a distillation column to improve product purity). The labs teach you that this is good scientific procedure, and it does isolate the effect of one variable when nothing else changes. It does not show how the variables act together.

		However, when you want to *optimize and improve* a process, then a different style of experiments is required, where multiple factors are changed simultaneously.

We have known since the 1920s, due to the work by :ref:`R. A. Fisher <DOE_references>` (his 1926 paper, `The arrangement of field experiments <https://doi.org/10.23637/rothamsted.8v61q>`_, already makes the case), that changing **o**\ ne **f**\ actor **a**\ t a **t**\ ime (OFAT) is not an efficient way for experimentation. Note that OFAT is an alternative name for COST, and an example of OFAT is illustrated in the figure.

Consider a catalytic reactor that converts a substrate to our product. The conversion, our outcome variable, is known to be affected by these six variables: dissolved oxygen level, agitation rate, reaction duration, feed substrate concentration, substrate type and reactor temperature. For illustration purposes, let's assume that temperature and feed substrate concentration are chosen, as they have the greatest effect on the conversion. The goal would be to maximize the conversion.

The base operating point is 346 K with a feed substrate concentration of 1.5 g/L, marked with a circle in the figure below. At these conditions, we report a conversion of approximately 63%.

.. interactive:: one-at-a-time
	:ask: Eight runs, changing one variable at a time. In which process do they find the best conversion?

	.. _DOE-fig-COST:
	.. figure:: ../figures/doe/one-at-a-time-two-processes.png
		:align: center
		:width: 900px
		:alt: Two contour plots of the conversion over temperature, from 317 to 378 K, and substrate concentration, from 0 to 2 g/L, with the same eight runs in both. They start at the base case, 346 K and 1.5 g/L: four along a horizontal line at 1.5 g/L, and four along a vertical line at 330 K. On the left, a simple process: the contours are ovals around a top of 93% at 330 K and 1.0 g/L, and run 7 stands on it. On the right, a process with severe curvature: the contours form a narrow ridge that rises towards high temperature and low substrate concentration, to a top of 93% near 365 K and 0.2 g/L. The best run, run 8 at 330 K and 0.75 g/L, gives 69.7% and lies at the foot of the ridge.

		The same eight runs on two processes; the one described in the text is on the right. The dotted
		contours are the true conversion, which an experimenter does not know.

At this point, we start to investigate the effect of temperature. We decide to move up by 8 K to 354 K, marked as point 1. After running the experiment, we record a lower conversion than at our starting point. So we go in the other direction and try temperatures at 338 K, 330 K and 322 K. We are happy that the conversion is increasing, but experiment 4 shows a slightly lower value. So we figure that we've reached a plateau in terms of the temperature variable. Our manager is pretty satisfied because we've boosted the conversion from 63% to around 67%. These four runs have cost us around $10,000 in equipment time and manpower costs so far.

We now get approval to run four more experiments, and we decide to change the substrate feed concentration. But we're going to do this at the best temperature found so far, 330 K, at run 3. Our intuition tells us that higher feed concentrations should boost the conversion, so we try 1.75 g/L. Surprisingly, that experiment lowers the conversion. There's likely something we don't understand about the reaction mechanism. Anyhow, we try the other direction, down to 1.25 g/L, and we see an increase. We decide to keep going, down to 1.0 g/L, and finally to 0.75 g/L. We see very little change between these last two runs, and we believe we have reached another plateau. Also, our budget of eight experimental runs is exhausted.

.. _kg-ex-cost-bioreactor:

Our final operating point chosen is marked on the plot with a hexagon, at 330 K and 0.75 g/L. We're proud of ourselves because we have boosted our conversion from 63% to 67%, and then from 67% to 69.7%. We have also learned something interesting about our process: the temperature appears to be negatively correlated with the conversion, and the substrate concentration is negatively correlated with the conversion. An unexpected observation!

.. _kg-false-optimum:

The problem with this approach is that it leaves undiscovered values behind. Changing one single variable at a time leads you into thinking you've reached the optimum, when all you've done in fact is trap yourself at a suboptimal solution.

The cause is that the two factors interact: the temperature that gives the best conversion depends on the substrate concentration, so the ridge in the figure runs diagonally. Changing one factor with the other held fixed cannot show this; :ref:`interaction effects <DOE-two-level-factorials-interaction-effects>` are taken up with the factorial designs.

.. _kg-order-dependence:

Furthermore, notice that we would have got a completely different outcome had we decided to first change substrate concentration, :math:`S`, and then temperature, :math:`T`. We would have likely landed closer to the optimum. This is very unsatisfactory: we cannot use methods to optimize our processes that depend on the order of experiments!

We have not yet even considered the effect of the other four variables of dissolved oxygen level, agitation rate, reaction duration and substrate type. We have suboptimally optimized the system in two dimensions, but there are in fact six dimensions. Although the OFAT (or COST) approach can get you close to the optimum in two variables, you have little to no hope of using this approach successfully with multiple factors.

.. _kg-designed-experiment:

Designed experiments, on the other hand, provide an efficient mechanism to learn about a system, often in fewer runs than the COST approach, and avoid misleading conclusions that might be drawn from the COST approach. The runs of a designed experiment are chosen before any of them is made, and they are run in random order, as we will presently see. The conclusions then do not depend on which factor we chose to investigate first.
