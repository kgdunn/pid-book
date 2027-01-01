
.. _DOE-general-approach:

General approach for experimentation
=====================================

.. index::
	pair: sequential experiments; experiments
	pair: center point; experiments

.. Reference: p 251 of BHH2, and personal experience

We complete this section with some guidance for experimentation in general. The main point is that experiments are never run in one go. You will always have more questions after the first round. Box, Hunter and Hunter (*Statistics for Experimenters*, 2nd edition, Wiley, 2005) provide two pieces of guidance on this:

	#.	.. _kg-after-the-experiment:

		"The best time to plan an experiment is after you've done it", a remark that they credit to R. A. Fisher. You will discover things from the previous experiment that you wish you had considered the first time around.
	#.	.. _kg-budget-rule:

		.. _kg-randomization-replication-and-blocking:

		For the above reason, and as a rough rule, spend only about 25% of your time and budget on your first group of experiments. Keep some time aside to add more experiments and learn more about the system.

Three principles underpin the design of any experiment: randomization, replication, and blocking. :ref:`Randomization <DOE-randomization>` runs the experiments in random order, so that unmeasured disturbances show up as noise rather than biasing a particular factor. Replication repeats one or more factor-level combinations, which gives a *model-independent* estimate of the noise (the :ref:`pure error <DOE-lack-of-fit>`), separate from the residuals of any fitted model. :ref:`Blocking <DOE_blocking_section>` groups the runs so that a known nuisance source of variation, such as a change of raw-material batch or a passage of time, is absorbed by a block effect instead of contaminating the factor effects. Replicates that fall in different blocks also differ by the block effect, so pure error comes only from replicates within the same block.

The **first phase** is usually *screening*. Screening designs are used when developing new products and tremendous uncertainty exists; or sometimes when a system is operating so poorly that one receives the go-ahead to manipulate the operating conditions wide enough to potentially upset the process, but learn from it.

	-	The ranges for each factor may also be uncertain; this is a perfect opportunity to identify suitable ranges for each factor.

	-	.. _kg-first-run-center:

		You also learn how to run the experiment on this system, as the operating protocol isn't always certain ahead of time. It is advisable to choose your first experiment to be the center point, since the first experiment will often "fail" for a variety of reasons (you discover that you need more equipment midway, you realize the protocol isn't sufficient, *etc*). Since the center point is not required to analyze the data, it is worth using that first run to learn about your system. If successful though, that center point run can be included in the least squares model.

	-	.. _kg-phase-screening:

		Include as many factors into as few runs as possible. Use a saturated, resolution III design, or a Plackett and Burman design.

	-	.. _kg-phase-sequential:

		Main effects will be aliased with two-factor interactions, but this is a preliminary investigation to isolate the important effects.

	-	When curvature or interactions are expected among a few active factors, a :ref:`definitive screening design <DOE-definitive-screening-designs>` or an :ref:`OMARS design <DOE-omars-designs>` is an alternative: it screens at three levels and keeps the main effects unaliased with the two-factor interactions, for more runs.

The **second phase** is to add *sequential experiments* to the previous experiments.

	-	Use the concept of foldover: switching the sign of the factor of interest to learn more about a single factor, or switch all signs to increase the design's resolution.
	-	If you had a prior screening experiment, use the concept of projectivity in the important factors to limit the number of additional experiments required.
	-	Move to quarter and half-fractions of higher resolution, to better understand the main effects and 2-factor interactions.
	-	Or let an :ref:`optimal design <DOE-optimal-designs>` algorithm choose the runs to add to the ones already made.

The **third phase** is to start *optimizing* by exploring the response surface using the important variables discovered in the prior phases.

	-	Use full or half-fraction factorials to estimate the direction of steepest ascent or descent.
	-	.. _kg-phase-optimize:

		Once you approach the optimum, then second order effects and curvature must be added to locate the optimum.
	-	If the first phase used a definitive screening or OMARS design, its runs may already support a second-order model in the active factors.

The **fourth phase** is to *maintain the process optimum* using the concepts of evolutionary operation (EVOP).

	-	.. _kg-phase-maintain:

		Where the process allows small deliberate changes, an EVOP program helps to track the optimum as raw materials change, as fouling and catalyst deactivation take place, and as other slow moving disturbances have an effect.
