Visualizing multivariate data
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The data, collected in a matrix |X|, contains rows that represent an *object* of some sort. We usually call each row an *observation*. The observations in |X| could be a collection of measurements from a chemical process at a particular point in time, various properties of a final product, or properties from a sample of raw material. The columns in |X| are the values recorded for each observation. We call these the *variables*.

Which variables should you use, and how many observations do you require? We address this issue later. For now though we consider that you have your data organized in this manner:

.. image:: ../../figures/data-types/X-matrix.png
	:alt: A rectangle labelled X, with N marked on its rows and K on its columns.
	:align: center
	:scale: 15
	:width: 900px

Consider the case of 2 variables, :math:`K=2` (left) and :math:`K=3` variables (right) for the room thermometers example :ref:`from earlier <LVM_room_temperature_example>`:

.. image:: ../../figures/examples/room-temperature/temperature-2d-and-3d-plot.png
	:alt: Two thermometers plotted against each other, and three of them as a data swarm
	:scale: 60
	:width: 900px
	:align: center

Each point in the plot represents one *object*, also called an *observation*. There are about 150 observations in each plot here. We sometimes call these plots *data swarms*, but they are really just ordinary scatterplots that we saw in the :ref:`visualization section <SECTION-data-visualization>`. Notice how the variables are correlated with each other, there is a definite trend. If we want to explain this trend, we could draw a line through the cloud swarm that *best explains* the data. This is not the least squares line of the :ref:`regression section <SECTION-least-squares-modelling>`: there the distance from a point to the line is measured along :math:`y` only, while here it is measured perpendicular to the line, so no variable is singled out as the one to be predicted.  This line now represents our best summary and estimate of what the data points are describing. If we wanted to describe that relationship to our colleagues we could just give them the equation of the best-fit line.

.. raw:: latex

	\par

.. _LVM_visualization_scatterplot_matrix:

Another effective way to visualize small multivariate data sets is to use a scatterplot matrix. Below is an example for :math:`K = 5` measurements on :math:`N=50` observations. Scatterplot matrices require :math:`K(K-1)/2` plots and can be enhanced with a univariate summary on the diagonal plots, and linear regressions and loess smoothers on the off-diagonals to indicate the level of correlation between any two variables. The diagonal here carries a smoothed density curve over a rug: a short tick for every value recorded. The rug is worth having alongside the curve, since it shows where the readings actually fall. Look at the ticks under ``Crispy`` and ``Fracture``: they are evenly spaced, because those two variables take only a few distinct whole-number values, which a smooth curve on its own would hide.

.. image:: ../../figures/examples/food-texture/pca-on-food-texture-scatterplot-matrix.png
	:alt: Scatterplot matrix of the five pastry quality attributes
	:scale: 70
	:width: 900px
	:align: center
