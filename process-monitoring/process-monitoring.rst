.. Header notes
   -------------

	=====
	~~~~~
	^^^^^
	-----


.. TODO list of plots
    Plot of Shewhart chart
        - just showing target + data
        - with UB and LB and data initial IC then OOC
        - with action and warning limits
	Real-time demo of monitoring lines (matplotlib animation?)
	Picture that shows (Inkscape): region of stable operation (common cause), vs region of assignable cause
	Boards thickness monitoring chart
	Show chart for Shewhart example in class
	Case study: total energy input

	Explain how to change Cpk if it is undesirable


Process monitoring in context
==============================

In the first section we learned about :ref:`visualizing data <SECTION-data-visualization>`, then we moved on to reviewing :ref:`univariate statistics <SECTION-univariate-review>`. This section now combines both topics, showing how to create a system that monitors a single, univariate, value from any process. These monitoring systems are easily implemented online, and generate great value for companies that use them in day-to-day production. This is one of their greatest advantages: the visualization is quick to read, although training operators to act on it takes time, and secondly the human eye can quickly pick up any patterns or trends in the plots; both expected and unexpected patterns.

Monitoring charts are a graphical tool, enabling anyone to rapidly detect a problem by visual analysis. The next logical step after detection of a problem is to diagnose it, but we will cover diagnosis in the section on :ref:`latent variable models <SECTION_latent_variable_modelling>`.

This section is the last section where we deal with univariate data; after this section we start to use and deal with 2 or more variables.

Usage examples
~~~~~~~~~~~~~~~

.. index::
	pair: usage examples; process monitoring

.. youtube:: https://www.youtube.com/watch?v=o97imeRitMI&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=60

The material in this section is used whenever you need to rapidly detect problems. It has tangible application in many areas - in fact, you have likely watched a display for unusual behaviour over time in areas such as a hospital (monitoring a patient's heart beat), stock market charts (for intraday trading), or in a processing/manufacturing facility (control room computer screens). A monitoring chart adds a target and statistically derived limits to such a display.

	-	*Co-worker*: We need a system to ensure an important dimension on our product is stable and consistent over the entire shift.
	-	*Yourself*: We know that as the position of a manufacturing robot moves out of alignment that our product starts becoming inconsistent; more variable. How can we quickly detect this slow drift in alignment and predict when to stop the process and perform preventative maintenance?
	-	*Manager*: the hourly average profit, and process throughput is important to the head-office; can we create a system for them to track that?
	-	*Potential customer*: what is your process capability - we are looking for a new supplier that can provide a low-variability raw material for us with |Cpk| of at least 1.6, preferably higher.

**Note**: process monitoring is mostly *reactive* and not *proactive*. So it is suited to *incremental* process improvement, which is typical of most improvements. However, using the monitoring charts to make proactive changes to avoid a bigger problem later in time is certainly possible by adding additional rules and calculations to the plots. For example, rules to forecast a few steps ahead, with prediction intervals, can be easily added.

We point out in the :ref:`next section <monitoring_is_not_feedback_control>` that process monitoring is not a feedback control system. So that section should be read in the context of thinking reactively and proactively (in a feed forward anticipatory manner).

What we will cover
~~~~~~~~~~~~~~~~~~~~

We will consider 3 main charts after introducing some basic concepts: Shewhart charts, CUSUM charts and EWMA (exponentially weighted moving average) charts. The EWMA chart has an adjustable parameter: at one extreme the chart is a Shewhart chart, and towards the other extreme it weights past observations almost equally, as a CUSUM chart does. A combination of both is possible by setting this parameter on a sliding scale.

Concepts
~~~~~~~~~~~~~~~

Concepts and acronyms that you must be familiar with by the end of this section:

	*	Shewhart chart, CUSUM chart and EWMA chart
	*	Phase 1 and phase 2 when building a monitoring system
	*	False alarms
	*	Type I and type II errors
	*	LCL and UCL
	*	Target
	*	C\ :sub:`p` and |Cpk|
	*	Outliers
	*	Real-time implementation of monitoring systems

.. OLD image: image: : ../figures/mindmaps/process-monitoring-concepts.png

References and readings
==============================

.. index::
	pair: references and readings; process monitoring

#.	**Recommended**: Box, Hunter and Hunter, *Statistics for Experimenters*, 2nd edition, Wiley, 2005, Chapter 14.

#.	**Recommended**: Montgomery and Runger, *Applied Statistics and Probability for Engineers*, 7th edition, Wiley, 2018, chapter 15.

#.	Hunter, J.S. "`The Exponentially Weighted Moving Average <https://literature.learnche.org/item/175/the-exponentially-weighted-moving-average>`_", *Journal of Quality Technology*, **18** (4) p 203 - 210, 1986.

#.	MacGregor, J.F. "`Using On-Line Process Data to Improve Quality: Challenges for Statisticians <https://literature.learnche.org/item/75/using-on-line-process-data-to-improve-quality-challenges-for-statisticians>`_", *International Statistical Review*, **65**, p 309-323, 1997.

..
	Box, The R. A. Fisher Memorial Lecture, 1988- Quality Improvement- An Expanding Domain for the Application of Scientific Method, Phil. Trans. R. Soc. Lond. A February 24, 1989 327:617-630, [https://dx.doi.org/10.1098/rsta.1989.0017 DOI]

.. (Not available): Box critique of Taguchi methods: https://dx.doi.org/10.1002/qre.4680040207
..	Bisgaard, S., "`The Quality Detective: A Case Study <https://dx.doi.org/10.1098/rsta.1989.0006>`_", Philosophical Transactions of the Royal Society-A, **327**, p 499-511, 1989.
.. UMetrics book: review chapter on (M)SPC
.. MacGregors 1997 paper on MSPC
.. * Controversy between monitoring charts and hypothesis tests: Woodall, W., "Controversies and Contradictions in Statistical Process Control", Journal of Quality Technology, 32(4), 341-350, 2000. https://doi.org/10.1080/00224065.2000.11979963
.. EWMV paper by MacGregor?
.. Box, G.E.P., Comparisons, Absolute Values, and How I Got to Go to the Folies Bergeres, Quality Engineering, 14(1), p167-169, 2001.
.. p 669 of Devore: see also Technometrics, 1989, p173-184, by David M Rocke
