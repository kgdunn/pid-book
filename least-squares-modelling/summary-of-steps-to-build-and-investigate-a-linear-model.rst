Summary of steps to build and investigate a linear model
==========================================================

.. index::
	pair: summary of steps; least squares

#.	Plot the data to assess model structure and degree of correlation between the |x| and |y| variable.

	The code for these steps uses the distillation data from the
	:ref:`single-x section <LS_single_x_sklearn_distillation>`: ``InvTemp3`` as |x| and
	``VapourPressure`` as |y|, on the first 150 rows (``build``).

	.. code-block:: python

		import pandas as pd
		import plotly.express as px

		distill = pd.read_csv(
		    "https://openmv.net/file/distillation-tower.csv"
		)
		build = distill.iloc[:150]

		# Plot the raw data, with a non-parametric
		# smoother superimposed to see the correlation.
		fig = px.scatter(build, x="InvTemp3",
		                 y="VapourPressure",
		                 trendline="lowess")
		fig.show()

#.	Fit the model and examine the printed output.

	.. code-block:: python

		from process_improve.regression import OLS

		x = build["InvTemp3"]
		y = build["VapourPressure"]
		model = OLS().fit(build[["InvTemp3"]], y)

		print(model)  # the summary of the fit

		# Confidence intervals: the intercept, then the slope
		print(model.conf_interval_intercept_,
		      model.conf_intervals_)

	- Investigate the model's standard error, how does it compare to the range of the |y| variable?
	- Calculate confidence intervals for the model parameters and interpret them.

#.	Visualize the model's predictions in the context of the model building data.

	.. code-block:: python

		fig = px.scatter(build, x="InvTemp3",
		                 y="VapourPressure",
		                 trendline="lowess")  # the smoother
		fig.add_scatter(x=x, y=model.fitted_values_,
		                mode="lines", name="Least squares model")
		fig.show()

#.	Plot a normal probability plot, or a q-q plot, of the residuals. Are they normally distributed?  If not, investigate if a transformation of the |y| variable might improve them. But also see the additional plots on checking for non-linearity and consider adding extra explanatory variables.

	.. code-block:: python

		import numpy as np
		from scipy.stats import probplot

		quantiles, ordered = probplot(model.residuals_,
		                              fit=False)
		fig = px.scatter(x=quantiles, y=ordered,
		                 labels={"x": "Normal quantile",
		                         "y": "Residual"})

		# A reference line through the first and third
		# quartiles, which the normal distribution has
		# at -0.6745 and +0.6745:
		q1, q3 = np.percentile(ordered, [25, 75])
		fig.add_scatter(
		    x=quantiles,
		    y=(q1 + q3) / 2 + (q3 - q1) / 1.349 * quantiles,
		    mode="lines", name="Through the quartiles",
		)
		fig.show()


#.	Plot the residuals against the |x|-values. We expect to see no particular structure. If you see trends in the data, it indicates that a transformation of the |x| variable might be appropriate, or that there are unmodelled phenomena in the |y| variable - we might need an additional |x| variable.

	.. code-block:: python

		fig = px.scatter(x=x, y=model.residuals_,
		                 labels={"x": "InvTemp3",
		                         "y": "Residual"})
		fig.add_hline(y=0, line_color="red")
		fig.show()

#.	Plot the residuals in time (sequence) order. We expect to see no particular trends in the data. If there are patterns in the plot, assess whether the residuals are autocorrelated (use the ``autocorrelation`` function in ``process_improve.univariate`` on ``model.residuals_``). If so, you might have to sub-sample the data, or resort to proper time-series analysis tools to fit your model.

	.. code-block:: python

		fig = px.scatter(y=model.residuals_,
		                 trendline="lowess",
		                 # a shorter smoothing span
		                 trendline_options={"frac": 0.2},
		                 labels={"x": "Sequence order",
		                         "y": "Residual"})
		fig.add_hline(y=0, line_color="red")
		fig.show()

#.	Plot the residuals against the fitted-values. By definition of the least-squares model, the covariance between the residuals and the fitted values is zero. You can verify that :math:`e^T\hat{y} = \sum_i^n{e_i\hat{y}_i} = 0`. A fan-shape to the residuals indicates the residual variance is not constant over the range of data: if the fan shape is pronounced, use weighted least squares or a transformation of the |y| variable to counteract that (see the section on :ref:`non-constant error variance <LS-non-constant-error-variance>`). It is better to use :ref:`studentized residuals <LS-studentized-residuals>`, rather than the actual residuals, since the actual residuals can show non-constant variance even though the errors have constant variance.

	.. That last line was from Fox's notes; cross reference it still

	.. code-block:: python

		import statsmodels.api as sm
		from statsmodels.stats.outliers_influence import (
		    OLSInfluence,
		)

		# The OLS class does not calculate studentized
		# residuals, so they come from statsmodels:
		studentized = OLSInfluence(
		    sm.OLS(y, sm.add_constant(x)).fit()
		).resid_studentized_external
		fig = px.scatter(x=model.fitted_values_,
		                 y=studentized,
		                 trendline="lowess",
		                 labels={"x": "Fitted value",
		                         "y": "Studentized residual"})
		fig.add_hline(y=0, line_color="red")
		fig.show()

#.	Plot the predictions of |y| against the actual values of |y|. We expect the data to fall around a 45 degree line.

	.. code-block:: python

		fig = px.scatter(x=y, y=model.fitted_values_,
		                 trendline="lowess",
		                 trendline_options={"frac": 0.5},
		                 labels={"x": "Actual",
		                         "y": "Predicted"})
		fig.add_scatter(x=[y.min(), y.max()],
		                y=[y.min(), y.max()],
		                mode="lines", name="45 degree line")
		fig.show()


.. _LS_workflow_blender_python:

A worked example of the workflow in Python
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

A data analysis project usually follows six steps: define the objective, get the data, explore,
clean, calculate and communicate. The steps above, which are specific to least squares, belong to
the calculation step. We illustrate the six steps, up to the point where a model is fitted, on the
`blender efficiency <https://openmv.net/info/blender-efficiency>`_ data set, which records the
result of designed experiments where four factors were varied to study blending efficiency:
``ParticleSize``, ``MixerDiameter``, ``MixerRotation``, and ``BlendingTime``.

The six-step workflow on these data:

#.	**Define the objective**: understand which factors drive ``BlendingEfficiency``.

#.	**Get the data**:

	.. code-block:: python

		import pandas as pd

		blender = pd.read_csv(
		    "https://openmv.net/file/blender-efficiency.csv"
		)

#.	**Explore**: look at a few rows, the column types, and a numeric summary.

	.. code-block:: python

		blender.head()
		blender.tail()
		blender.describe()
		blender.info()

#.	**Clean**: in this case the data are pre-cleaned, so we move on.

#.	**Calculate**: a correlation matrix and scatter-plot matrix highlight which factors are most
	related to the outcome variable.

	.. code-block:: python

		from pandas.plotting import scatter_matrix

		# Numeric correlation matrix:
		blender.corr()

		# Visual version: scatter plot of every
		# pair of variables, with a kde on the
		# diagonal.
		scatter_matrix(
		    blender,
		    alpha=0.2,
		    figsize=(10, 8),
		    diagonal="kde",
		)

	Filtering and grouping are part of the daily work of anyone working with data, and Pandas
	makes both very compact:

	.. code-block:: python

		# Boolean indexing returns only the rows
		# where the condition is true:
		blender[blender["ParticleSize"] == 2]
		blender[blender["ParticleSize"] <= 5]
		blender[blender["ParticleSize"] > 5]

		# groupby applies the same calculation
		# to each value of the grouping variable:
		blender.groupby("ParticleSize").mean()
		blender.groupby("ParticleSize").std()
		blender.groupby("ParticleSize").max()

#.	**Communicate**: create a separate plot per particle size, so each subgroup can be inspected
	on its own axes:

	.. code-block:: python

		for psize, subset in blender.groupby("ParticleSize"):
		    subset.plot.scatter(
		        x="BlendingTime",
		        y="BlendingEfficiency",
		        title=f"When particle size = {psize}",
		    )

	Once the patterns are clear, you can fit a least squares model using
	:ref:`process_improve <LS_single_x_sklearn_distillation>` or
	:ref:`statsmodels <LS-class-example>` and continue with the residual diagnostics outlined in
	the steps above.


..	R2 = corr(x,y) = cov(X,Y)/SD(X)/SD(Y): notice the symmetry, R2 is the same whether y~x or x~y

.. Notes for this section

	p 288 of Hogg and Ledolter:

	1.	Plot residuals (y) against fitted values(x):
	2.	Outliers should be investigated - they are often the most interesting points
	3.	Increase in variance in residuals vs fitted values
	4.	Residuals in sequence (trends?)
	5.	Residuals vs x-variable: model structure deficiency

	Residuals due to (a) experimental error or (b) model structure deficiency

	(b) Model structure deficiency:

		- residual-pattern-forgottern-term.png shows forgotten term


	Pure (experimental) error: assessed with replicate data. How to test for model deficiency?

	Show that the sum of squares of the errors = sum(e^2) = e^Te = y^Ty - beta^TX^Ty

	Leverage, outliers, influence and discrepancy
	- Chatterjee and Hadi paper (see PDF)
