.. _univariate-about-variability:

What is variability?
=====================

Life is pretty boring without :index:`variability`, and this book, and almost all the field of statistics would be unnecessary if things did not naturally vary.

.. image:: ../figures/concepts/variation/variation-none.png
		:alt: A plot titled No variability: the thickness of 500 boards, in mils, against the board number is a horizontal line at 1680 mils.
		:scale: 36
		:align: center

Fortunately, we have plenty of variability in the recorded data from our processes and systems:

	-	Raw material properties are not constant.

	-	Unknown sources, often called "*error*" (note that the word :index:`error <single: error; statistical>` in statistics does not have the usual negative connotation from English). These errors are all sources of variation which our imperfect knowledge of the process cannot account for.

		.. image:: ../figures/concepts/variation/variation-some.png
			:alt: A plot titled Some variation: the thickness of 500 boards, in mils, against the board number. The values scatter randomly about a dashed line at 1680 mils, most of them between 1640 and 1720 mils.
			:scale: 36
			:align: center

	-	Measurement and sampling variability: sensor drift, spikes, noise, recalibration shifts, errors in our sample analysis and laboratory equipment.

		.. image:: ../figures/concepts/variation/variation-more.png
			:alt: A plot titled A bit more variation: the thickness of 500 boards, in mils, against the board number, with a dashed line at 1680 mils. The values drift slowly between about 1657 and 1693 mils: they lie below the line for most of the boards from 20 to 410, and are lowest near board 400.
			:scale: 36
			:align: center

	-	Production disturbances:

		- external conditions change, such as ambient temperature, or humidity, and
		- pieces of plant equipment break down, wear out and are replaced.

		.. image:: ../figures/concepts/variation/variation-spikes.png
			:alt: A plot titled More variation, spikes and other real phenomena: the thickness of 500 boards, in mils, against the board number, with a dashed line at 1680 mils. The line has a gap from about board 175 to board 225, a spike up to about 1730 mils near board 315, and sudden drops to between 1600 and 1640 mils near boards 245, 380, 445 and 470, each followed by a slow return to the dashed line.
			:scale: 36
			:align: center

	-	:index:`Feedback control <single: feedback control>` systems introduce variability in your process, in order to reduce variability in another part of the process. Think of what a :ref:`feedback control system <univariate_feedback_and_variability>` does. See page 222 or page 879 of the freely available `textbook by Dr. Thomas Marlin <http://pc-textbook.mcmaster.ca>`_ for visual illustrations.

	-	Operating staff: introduce variability into a process in feedback manner (i.e. they react to process upsets) or in a feed-forward manner, for example, to preemptively act on the process to counteract a known disturbance. By doing so they introduce variability into a process.


All this variability, although a good opportunity to keep many of us employed, comes at a price as described next.

The high cost of variability in your final product
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	single: variability; cost of

**Assertion**
	Customers expect both uniformity and low cost when they buy your product. Variability defeats both objectives.

Three broad outcomes are possible when you sell a highly variable product:

#. The customer may be totally unable to use your product for the intended purpose. Imagine a food ingredient such as fresh milk, or a polymer with viscosity that is too high, or a motor oil with unsuitable properties that causes engine failure.

#. Your product leads to poor performance.  The user must compensate for the poor properties through additional cost: more energy will be required to work with a polymer whose melting point is higher than expected, longer reaction times will be required if the catalyst purity is not at specification.

#. Your brand is diminished: your products, even though acceptable will be considered with suspicion in the future.

	An extreme example was the food poisoning and deaths that occurred due to the listeriosis outbreak at Maple Leaf Foods, Canada in 2008. The ready-to-eat meats were contaminated with *Listeria monocytogenes*; in foods of this kind, in which the bacterium can grow, Health Canada treats its detection as a potential health risk.

	Another example was the unintended acceleration reported in some Toyota car models, which led to the recall of nearly 8 million vehicles in the United States. Investigators attributed the incidents to accelerator pedals that stuck, floor mats that trapped the pedal, and drivers pressing the wrong pedal.

In addition to the risk of decreasing your market share (see the above 3 points), variability in your product also has these costs:

.. index::
	single: inspection costs

#.	Inspection costs: to mitigate the above risks you must inspect your product before you ship it to your customers. It is prohibitively expensive and inefficient to test every product (known as "*inspecting quality into your product*"). A production line with low variability on the other hand, requires less inspection of every product.

	The pharmaceutical industry is well known to be inefficient in this respect, with terms such as "100% inspection" and even "200% inspection". Furthermore, some types of inspection are destructive, and therefore 100% inspection is not feasible.

	.. index::
		single: off-specification product

#.	Off-specification products: must be reworked, disposed of, or sold at a loss or much lower profit. These costs either reduce your profit, or you pass them on to your customers in a higher price, which makes your product less competitive.

Note: the above discussion assumes that you are able to quantify product quality with one or more univariate quality metrics and that these metrics are independent of each other. Quality is almost always a multivariate attribute of the product. We will :ref:`discuss the use of multivariate methods <SECTION_latent_variable_modelling>` to judge product quality later.

The high cost of variability in your raw materials
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	single: variability; in raw materials

.. index::
	single: raw material variability

.. _univariate_feedback_and_variability:

Turning the above discussion around, with you on the receiving end of a highly variable raw material:

-	If you do not implement any sort of process control system, then any variability in these raw materials that you receive and process is manifest as variability in your final product. This usually shows up in proportion: higher variability in the inputs results in higher variability in the product quality.

	.. image:: ../figures/concepts/variation/feedback-control-variance-reduction-reduced.png
		:align: center
		:width: 450px
		:alt: Two block diagrams. In the upper diagram, raw materials with a wide distribution enter an open-loop process, and the quality targets that leave it have a distribution just as wide. In the lower diagram the process has a feedback control loop, from its outlet back to the process, and a feedforward control path, from the raw material stream to the top of the process. The same wide distribution of raw materials gives a narrow distribution of the quality targets, and a wide distribution is drawn under the feedback loop.

-	Even if you do take feedback or feed-forward corrective control: you have to incur additional cost, since you have to process materials that are not to specification: this will require energy and/or time, reducing your profit due to the supplier's raw material variability.

	*Note*: Feedback control around a given set point can be seen as *introducing* additional variation into a process to counteract other sources of variation (called *disturbances* in the process control lingo). This is done with the hope of reducing the output variability.

Dealing with variability
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

So, how do we make progress despite this variability?  This whole book, and all of statistical data analysis, is about variability:

- in the :ref:`data visualization section <SECTION-data-visualization>` we gave some hints how to plot graphics that **show the variability** in our process clearly
- in this chapter we learn how to **quantify variability** and then **compare variability**
- later we consider how to :ref:`construct monitoring charts <SECTION-process-monitoring>` to **track variability**
- in the section on :ref:`least squares modelling <SECTION-least-squares-modelling>` we learn how **variation in one variable might affect another variable**
- with :ref:`designed experiments <SECTION-design-analysis-experiments>` we intentionally **introduce variation** into our process to learn more about the process (e.g. so that we can optimize our process for improved profitability); and
- and in the :ref:`latent variable modelling <SECTION_latent_variable_modelling>` section we learn how to deal with **multiple variables**, simultaneously extracting information from the data to understand how variability affects the process.
