Least squares model analysis
====================================

Once we have fitted the |b0| and |b1| terms using the data and the equations from :ref:`the prior section <LS_eqn_define-2-LS-b0-b1-result>`, it is of interest to know how well the model performed. That is what this section is about. In particular:

#.	Analysis of variance: breaking down the data's variability into components

#.	Confidence intervals for the model parameters, :math:`\beta_0` and :math:`\beta_1`

#.	Prediction error estimates for the :math:`y`-variable

#.	We will also take a look at the interpretation of the software output.

For the second and third parts, and for the p-value attached to the F-statistic in the first, we need to make a few assumptions about the data, and if the data follow those assumptions, then we can derive confidence intervals for the model parameters and prediction intervals for the :math:`y`-variable.

The variance breakdown
~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	pair: F-statistic; least squares

.. youtube:: https://www.youtube.com/watch?v=xIjAD_6nXto&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=21

Recall that :ref:`variability <univariate-about-variability>` is what makes our data interesting. Without variance (i.e. just flat lines) we would have nothing to do. The :index:`analysis of variance` is just a tool to show how much variability in the :math:`y`-variable is explained by:

 	#.	Doing nothing (no model: this implies :math:`\hat{y} = \overline{y}`)
 	#.	The model (:math:`\hat{y}_i = b_0 + b_1 x_i`)
 	#.	How much variance is left over in the errors, :math:`e_i`

These components must add up to the total variance we started with. By definition, the variance is computed about a mean, so the "doing nothing" case explains no variance: its prediction is the mean itself. So the total variance in vector :math:`y` is the sum of the other two components: the variance captured by the model, and the variance left in the errors. We show this next.

.. The variance breakdown: graphically
.. ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Using the accompanying figure, we see that geometrically, at any fixed value of :math:`x_i`, that any :math:`y` value above or below the least squares line, call it :math:`y_i` and shown with a circle, must obey the distance relationship:

.. math::

	\begin{array}{lrcl}
		\text{Distance relationship:} & (y_i - \overline{\mathrm{y}})         &=& (\hat{y}_i - \overline{\mathrm{y}}) + (y_i - \hat{y}_i) \\
		\text{Squaring both sides:}   & (y_i - \overline{\mathrm{y}})^2       &=& (\hat{y}_i - \overline{\mathrm{y}})^2 + 2(\hat{y}_i - \overline{\mathrm{y}})(y_i - \hat{y}_i) + (y_i - \hat{y}_i)^2 \\
		\text{Sum and simplify:}      & \sum{(y_i - \overline{\mathrm{y}})^2} &=& \sum{(\hat{y}_i - \overline{\mathrm{y}})^2} + \sum{(y_i - \hat{y}_i)^2} \\
		                              & \text{Total sum of squares (TSS)} &=& \text{Regression SS (RegSS)} + \text{Residual SS (RSS)}
	\end{array}

In the last step the cross term sums to zero, because :math:`\sum_i{(\hat{y}_i e_i)} = 0` and :math:`\sum_i{e_i} = 0` for a least squares model with an intercept.

.. image:: ../figures/least-squares/ANOVA-graphically.png
	:width: 900px
	:align: center
	:scale: 45
	:alt: Geometric breakdown of the distance from y to the mean of y into a model component and a residual component

The total sum of squares (TSS) measures the total variation in the vector of :math:`y`-data. This is broken down into two components: the sum of squares due to regression, :math:`\sum \left(\hat{y}_i - \overline{y}\right)^2`, called RegSS, and the sum of squares of the residuals (RSS), :math:`\sum e_i^2 = e^T e`.


.. _LS-ANOVA-table:

It is convenient to write these sums of squares in table form, called an Analysis of Variance (:index:`ANOVA`) table:

	=================== ========================================= ================================================== ======= ========================================
	Type of variance    Distance                                  Degrees of freedom                                 SSQ     Mean square
	=================== ========================================= ================================================== ======= ========================================
	Regression          :math:`\hat{y}_i - \overline{y}`          :math:`k-1` (:math:`k=2` in the examples so far)   RegSS   :math:`\text{RegSS}/(k-1)`
	------------------- ----------------------------------------- -------------------------------------------------- ------- ----------------------------------------
	Error               :math:`y_i - \hat{y}_i`                   :math:`n-k`                                        RSS     :math:`\text{RSS}/(n-k)`
	------------------- ----------------------------------------- -------------------------------------------------- ------- ----------------------------------------
	Total               :math:`y_i - \overline{y}`                :math:`n-1`                                        TSS     :math:`\text{TSS}/(n-1)`
	=================== ========================================= ================================================== ======= ========================================

Here :math:`k` is the number of parameters estimated in the model, so :math:`k = 2` for the model
:math:`\hat{y}_i = b_0 + b_1 x_i`. The degrees of freedom follow from the distances in the second
column. The total row uses :math:`n-1`, not :math:`n`, because the :math:`n` distances
:math:`y_i - \overline{y}` are computed from the estimated mean :math:`\overline{y}`, which removes
one degree of freedom (:ref:`seen earlier <univariate-variance>` when estimating a variance). The
error row uses :math:`n-k`, since :math:`k` parameters were estimated to compute the
:math:`\hat{y}_i`. The regression row gets the difference, :math:`(n-1) - (n-k) = k-1`, which is
the number of predictor terms in the model (one, for a straight line). The degrees of freedom of
the regression and error rows add up to the total row, as do the sums of squares.

The ratio of the two mean squares in the last column is called the :math:`F`-statistic:

.. math::

	F_0 = \dfrac{\text{RegSS}/(k-1)}{\text{RSS}/(n-k)}

It compares the variance explained by the model against the variance left in the residuals. A
value of :math:`F_0` near 1.0 says the model explains about as much per degree of freedom as the
noise; a large :math:`F_0` says the model explains far more than could be expected from noise.
Software packages report this number, together with the two degrees of freedom used to compute
it, and a p-value; we will point it out in the software output
:ref:`later in this section <LS-software-output>`.

.. _standard-error-section:

Interpreting the standard error
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

The term :math:`S_E^2 = \text{RSS}/(n-k)` is one way of quantifying the model's performance. The value :math:`S_E = \sqrt{\text{RSS}/(n-k)} = \sqrt{(e^Te)/(n-k)}` is called the :index:`standard error`. It is really just the standard deviation of the error term, accounting correctly for the degrees of freedom. It carries the units of the |y|-variable, so it can be compared directly against the accuracy that the application requires.

*Example*: Assume we have a model for predicting batch yield in kilograms from |x| = raw material purity, what does a standard error of 3.4 kg imply?

*Answer*: Recall if the assumption of normally distributed errors is correct, then this value of 3.4 kg indicates that about two thirds of the yield prediction errors will lie within :math:`\pm 3.4` kg, and that 95% of the prediction errors will lie within :math:`\pm 2 \times 3.4` kg. We will quantify the prediction interval more precisely, but the standard error is a good approximation for the error of |y|.

Exercise
^^^^^^^^^

For two extreme cases:

#. :math:`y_i = e_i`, i.e. where :math:`b_0 = 0` and :math:`b_1 = 0`. In other words, our :math:`y_i` measurements are just random noise.
#. :math:`y_i = b_0 + b_1 x_i + e_i`, for any values of :math:`b_0` and :math:`b_1`, that model fits the data perfectly, with no residuals.

Do the following in the space below:

 	- draw a generic plot
	- create an ANOVA table with fake values
 	- write down the value of the ratio :math:`\dfrac{\text{RegSS}}{\text{TSS}}`
	- also write down what happens to :math:`F_0 = \dfrac{\text{RegSS}/(k-1)}{\text{RSS}/(n-k)}`, the ratio of the two mean squares, in each case

.. raw:: latex

	\vspace{2cm}

From this exercise we learn that:

-	The null model (:math:`y_i = e_i`) has ratio :math:`\dfrac{\text{RegSS}}{\text{TSS}} = 0` when :math:`b_1` is exactly zero. For measured noise the fitted slope is small but not exactly zero, so the ratio is small but not zero, about :math:`(k-1)/(n-1)` on average, and :math:`F_0` averages about 1.
-	Models where the fit is perfect have :math:`\text{RSS} = 0`, so the ratio :math:`\dfrac{\text{RegSS}}{\text{TSS}} = 1` and :math:`F_0` grows without bound. This ratio is called :math:`R^2`, and we will see why it is called that next.


.. The variance breakdown: algebraically
	^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

	For those of you that prefer to understand concepts algebraically, you can get the equivalent result by starting with the definition of the variance of :math:`\mathrm{y}`.

	.. math::

		\mathcal{V}\{\mathrm{y}\} 	&= \mathcal{E}\{(\mathrm{y}-\overline{\mathrm{y}})^2\} \\
						 			&= \mathcal{E}\{(b_0 + b_1 \mathrm{x} - \overline{\mathrm{y}} + e)^2\} \\
						 			&= \mathcal{E}\{(b_0 + b_1 \mathrm{x} - \overline{\mathrm{y}})^2\} + \mathcal{E}\{e^2\} + 2\,\mathcal{E}\{(b_0 + b_1 \mathrm{x} - \overline{\mathrm{y}})\, e\} \\
						 			&= \mathcal{V}\{b_0 + b_1 \mathrm{x}\} + \mathcal{V}\{e\} + 2\text{Cov}\{b_0 + b_1 \mathrm{x}, e\}

	The last line uses two facts about a least squares model with an intercept: the residuals average to zero, and the predictions :math:`b_0 + b_1 \mathrm{x}` average to :math:`\overline{\mathrm{y}}`. So each expectation above is a variance or a covariance about its own mean.

	Since the covariance between the predicted |y| value and the residuals is zero (we proved that earlier with :math:`\mathrm{\hat{y}}^T\mathrm{e} = 0`), we have:

	.. math::

		\mathcal{V}\{\mathrm{y}\} 	&= \mathcal{V}\{b_0 + b_1 \mathrm{x}\} + \mathcal{V}\{e\} \\
									&= \mathcal{V}\{\hat{\mathrm{y}}\} + \mathcal{V}\{e\}


Derivation of :math:`R^2`
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^


.. index::
	single: R-squared
	see: R²; R-squared
	see: coefficient of determination; R-squared

.. To use this derivation you have to work in deviation variables (x-mean(x)) and (y-mean(y)). Too early in the notes to do that.
	.. image:: ../figures/least-squares/angle-between-two-vectors.png
		:alt: Two vectors, a and b, drawn as arrows from the same point, with the angle between them marked as theta.
		:width: 400px
		:align: center

	Recall, perhaps from a second year math course, that the cosine of the angle between any two vectors, :math:`a` and :math:`b` is related to the vector dot product

	.. math::

		\cos \theta_{ab} = \dfrac{a^Tb}{\|a\| \|b\|}

As introduced by example in the previous part, :math:`R^2 = \dfrac{\text{RegSS}}{\text{TSS}} = \dfrac{\sum_i{ \left(\hat{y}_i - \overline{\mathrm{y}}\right)^2}}{\sum_i{ \left(y_i - \overline{\mathrm{y}}\right)^2}}`: simply the ratio between the variation we can explain with the model (RegSS) and the total variation we started off with (TSS). We can also write that :math:`R^2 = 1-\dfrac{\text{RSS}}{\text{TSS}}`, based on the fact that TSS = RegSS + RSS.

From the above ratios it is straightforward to see that if :math:`R^2 = 0`, it requires that :math:`\hat{y}_i = \overline{\mathrm{y}}`: we are predicting just a flat line, the mean of the |y| data. On the other extreme, an :math:`R^2 = 1` implies that :math:`\hat{y}_i = y_i`, we have perfect predictions for every data point.

The nomenclature :math:`R^2` comes from the fact that, for a model with a single |x|-variable, it is the square of the correlation between |x| and |y|. (In the general case, with several |x|-variables, :math:`R^2` is the square of the correlation between |y| and :math:`\hat{y}`.) Recall from the :ref:`correlation section <LS_correlation>` that

.. math::

	r(x, y) = \dfrac{\mathcal{E}\left\{ (x - \overline{x}) (y - \overline{y})\right\}}{\sqrt{\mathcal{V}\left\{x\right\}\mathcal{V}\left\{y\right\}}} = \dfrac{\text{Cov}\left\{x, y\right\}}{\sqrt{\mathcal{V}\left\{x\right\}\mathcal{V}\left\{y\right\}}}

and can range in value from :math:`-1` to :math:`+1`. The :math:`R^2` ranges from 0 to +1, and is the square of :math:`r(x,y)`. :math:`R^2` is just a way to tell how far we are between predicting a flat line (no variation) and the extreme of being able to predict the model building data, :math:`y_i`, exactly.

The :math:`R^2` value is likely well known to anyone that has encountered least squares before. It
is most widely used as an answer to the question "*how good is my model*". You have likely said or
heard something like this before:

	#.	"the :math:`R^2` value is really high, 90%, so this is a good model".
	#.	"Wow, that's a really low :math:`R^2`, this model can't be right - it's no good".

The next two subsections take that question apart: first what the :math:`R^2` value is measuring,
and then which quantity answers the question you actually had in mind.

.. _LS_R2_two_properties:

Two properties of :math:`R^2`
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Two properties of :math:`R^2` mark out what it can and cannot report on. Both are for the
straight-line model with an intercept, :math:`\hat{y}_i = b_0 + b_1 x_i`, fitted by least squares.

**The value is unchanged when the roles of the two variables are swapped.** Both the numerator and
the denominator of :math:`r(x,y)` are symmetric in the two variables, so regressing |y| on |x| and
regressing |x| on |y| return the same :math:`R^2`, even though the two models have different slopes
and intercepts. Using the :ref:`11-point example <LS-class-example>` from this section:

.. code-block:: python

	import numpy as np
	import statsmodels.api as sm

	x = np.array([10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5])
	y = np.array([8.04, 6.95, 7.58, 8.81, 8.33, 9.96,
	              7.24, 4.26, 10.84, 4.82, 5.68])

	# Predict y from x, then x from y:
	forward = sm.OLS(y, sm.add_constant(x)).fit()
	reverse = sm.OLS(x, sm.add_constant(y)).fit()

	# Both print 0.6665, though the slopes are
	# 0.5001 and 1.3328 respectively:
	print(f"{forward.rsquared:.4f}  {reverse.rsquared:.4f}")

	# And the same value again, with no model fitted:
	print(f"{np.corrcoef(x, y)[0, 1] ** 2:.4f}")

Drawing both lines on the same axes, :ref:`in the figure below <LS_R2_symmetry_figure>`, shows
what the two models are doing differently. Each minimizes a different set of distances: vertical
distances to the line when predicting |y| from |x|, and horizontal distances when predicting |x|
from |y|. Both lines pass through :math:`(\overline{x}, \overline{y})`, and both report
:math:`R^2 = 0.6665`.

.. code-block:: python

	import plotly.graph_objects as go

	b0, b1 = forward.params
	a0, a1 = reverse.params
	grid = np.linspace(2.5, 15.5, 200)

	# The distances each model minimizes. The `None`
	# entries break the trace between the segments.
	vertical_x, vertical_y = [], []
	horizontal_x, horizontal_y = [], []
	for xi, yi in zip(x, y):
	    vertical_x += [xi, xi, None]
	    vertical_y += [yi, b0 + b1 * xi, None]
	    horizontal_x += [xi, a0 + a1 * yi, None]
	    horizontal_y += [yi, yi, None]

	fig = go.Figure()
	fig.add_scatter(x=vertical_x, y=vertical_y, mode="lines",
	                line=dict(color="#0072B2", width=1),
	                showlegend=False)
	fig.add_scatter(x=horizontal_x, y=horizontal_y, mode="lines",
	                line=dict(color="#D55E00", width=1),
	                showlegend=False)
	fig.add_scatter(x=grid, y=b0 + b1 * grid, mode="lines",
	                line=dict(color="#0072B2", width=3),
	                name=f"Predicting y from x: slope {b1:.3f}")

	# The reverse model, x = a0 + a1 * y, rewritten as a
	# line in these (x, y) axes:
	fig.add_scatter(x=grid, y=(-a0 / a1) + (1 / a1) * grid,
	                mode="lines",
	                line=dict(color="#D55E00", width=3, dash="dash"),
	                name=f"Predicting x from y: slope "
	                     f"{1 / a1:.3f} in these axes")
	fig.add_scatter(x=x, y=y, mode="markers", name="Data",
	                marker=dict(color="black", size=9))
	fig.add_scatter(x=[x.mean()], y=[y.mean()], mode="markers",
	                name="Mean of the data",
	                marker=dict(color="#666666", size=14,
	                            symbol="cross"))
	fig.update_layout(xaxis_title="x", yaxis_title="y",
	                  width=900, height=600)
	fig.show()

.. _LS_R2_symmetry_figure:

.. figure:: ../figures/least-squares/r-squared-symmetry.png
	:width: 750px
	:align: center
	:alt: Two least squares lines on one scatter plot, both reporting the same R-squared

	The 11-point example with both least squares lines drawn. The solid line predicts |y| from
	|x| and minimizes the vertical distances; the dashed line predicts |x| from |y| and minimizes
	the horizontal ones. The slopes are 0.500 and 0.750 (the second rewritten in these axes),
	and both models report :math:`R^2 = 0.6665`.

**The value can be calculated before the model is fitted.** The last line of that code shows it:
:math:`R^2 = r(x,y)^2`, and the correlation is computed from the raw data columns alone. It does
not require the slope, the intercept, or the residuals. This is not a coincidence of these
particular numbers; it is what :math:`r(x,y)`, and therefore :math:`R^2`, is defined to measure:
the strength of the *linear association* between two sequences of numbers.

Two boundaries on that second property are worth stating:

	-	With more than one |x|-variable, :math:`R^2` is the square of the correlation between |y|
		and :math:`\hat{y}`, so the model does have to be fitted first.

	-	The two expressions :math:`\text{RegSS}/\text{TSS}` and :math:`1 - \text{RSS}/\text{TSS}`
		agree only for a least squares fit with an intercept, evaluated on the same data used to
		fit it. Applied to new data the second expression is the one that is reported, and it can
		fall below zero: that happens when the model's predictions on the new data have larger
		squared errors than simply using :math:`\overline{y}` of the new data.

A third property, that :math:`R^2` on the building data cannot decrease when a term is added to the
model, is shown in the :ref:`MLR section <LS_R2_never_decreases>`. It is the reason the
:index:`adjusted R-squared <single: adjusted R-squared>` is sometimes reported instead, dividing
each sum of squares by its degrees of freedom:

.. math::

	R^2_\text{adj} = 1 - \dfrac{\text{RSS}/(n-k)}{\text{TSS}/(n-1)}

where :math:`k=2` for the case of estimating a model :math:`\hat{y}_i = b_0 + b_1 x_i`, as there are 2
parameters.

.. _LS_metric_matched_to_purpose:

Matching the metric to the purpose of the model
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

There are two common reasons for building a linear model, and each has a metric that reports on it
directly:

	#.	**To learn about the system**, by interpreting the slope or the intercept. Here the
		:ref:`confidence interval for that coefficient <LS-CI-for-model-parameters>` is the
		matching quantity. A rate constant reported as :math:`k = 0.81 \pm 0.26\,\text{s}^{-1}`
		and the same rate constant reported as :math:`k = 0.81 \pm 0.68\,\text{s}^{-1}` support quite
		different conclusions, and the interval is in units of :math:`\text{s}^{-1}`, which is
		what the reactor design calculation requires.

	#.	**To predict a new** :math:`y` **value**. Here the matching quantities are the
		:ref:`standard error <standard-error-section>`, :math:`S_E`, and the
		:ref:`prediction interval <LS-prediction-interval>`. Both are in the units of |y|: a
		prediction interval states the range, in kilograms or kPa, in which the next observation
		is expected to fall, and an :math:`R^2` of 0.78 does not.

The :math:`S_E` calculated on the building data is a within-sample number. The standard deviation
of the residuals on :ref:`testing data <LS_test_set_predictions_with_sklearn>`, or from
cross-validation when no testing data can be set aside, is the same quantity computed on
observations the model has not seen.

A higher :math:`R^2` does correspond to a narrower confidence interval and a smaller standard
error, and for the single-|x| model the connection is exact. Writing
:math:`z = b_1 / S_E(b_1)`, which carries the sign of the slope, for the ratio reported in the software output, and :math:`s_y` for the
standard deviation of the :math:`y`-data:

.. math::
	:label: R2-relation-to-SE

	|z| = \dfrac{|b_1|}{S_E(b_1)} = \sqrt{\dfrac{(n-k)R^2}{1-R^2}} \qquad\qquad
	S_E = s_y \sqrt{\dfrac{(1-R^2)(n-1)}{n-k}}

where :math:`k = 2` for the straight-line model, so :math:`n-k = 9` in the example below.

Both relationships are *relative*. The first fixes the width of the slope's confidence interval as
a fraction of the slope itself: at :math:`R^2 = 0.6665` and :math:`n = 11` we get :math:`z = 4.24`,
and with :math:`c_t = 2.26` the interval half-width is :math:`c_t/z = 53\%` of :math:`b_1`,
matching the :math:`0.233 \leq \beta_1 \leq 0.767` interval calculated in the
:ref:`subsection on confidence intervals for the coefficients <LS-CI-for-model-parameters>` below.
The second fixes :math:`S_E` as a fraction
of the spread of the |y|-data: the same :math:`R^2` gives a standard error of 0.3 kPa on data with
:math:`s_y = 0.5` kPa, and 3 kPa on data with :math:`s_y = 5` kPa. That is why no threshold on
:math:`R^2`, agreed ahead of time, can tell you whether a model is adequate: what counts as an
acceptable :math:`S_E` is set by the application, not by the variance ratio.

The :ref:`distillation tower model <LS_residuals_and_R2_with_sklearn>` built later in this section
gives a worked instance: :math:`R^2 = 0.781` with :math:`s_y = 6.25` kPa produces
:math:`S_E = 2.94` kPa. Whether a spread of roughly :math:`\pm 6` kPa on a predicted vapour
pressure is usable is a question about the process, and the 0.781 by itself does not answer it.

One further point about the range of the data: :math:`R^2` depends on how widely the |x|-values
were sampled. Collect data over a narrow band of |x|, and the TSS shrinks while the residual
variance stays where it is, so :math:`R^2` drops even though the underlying relationship, the
slope, and :math:`S_E` are unchanged. Two :math:`R^2` values from different data sets are therefore
not comparable, while two :math:`S_E` values, in the units of |y|, are.

Both effects can be shown together by simulating from a single model,
:math:`y = 5 + 1.0 x + e`, and changing only two things: the size of the error, and how widely
|x| was sampled. In the :ref:`four panels below <LS_R2_versus_SE_figure>`, :math:`R^2` runs from
0.60 to 0.97 while the relationship being estimated never changes.

.. code-block:: python

	from plotly.subplots import make_subplots

	rng = np.random.default_rng(225)
	n_sim = 40

	# The full range of x, then its middle half:
	spreads = {
	    "x sampled over 0 to 20": (0.0, 20.0),
	    "x sampled over 5 to 15": (5.0, 15.0),
	}

	fig = make_subplots(
	    rows=2, cols=2, shared_xaxes=True, shared_yaxes=True,
	    subplot_titles=list(spreads) + ["", ""],
	)
	for row, target in enumerate([1.0, 2.0], start=1):
	    for col, (low, high) in enumerate(spreads.values(), start=1):
	        x_sim = rng.uniform(low, high, n_sim)
	        errors = rng.normal(0.0, 1.0, n_sim)

	        # Rescale the errors so that the realised
	        # standard error is exactly the target. The
	        # residuals are linear in the errors, so
	        # scaling the errors scales S_E to match.
	        X_sim = sm.add_constant(x_sim)
	        draw = sm.OLS(5.0 + x_sim + errors, X_sim).fit()
	        y_sim = (5.0 + 1.0 * x_sim
	                 + errors * target / np.sqrt(draw.scale))

	        sim = sm.OLS(y_sim, X_sim).fit()
	        se_sim = np.sqrt(sim.scale)
	        grid_sim = np.linspace(low, high, 100)

	        fig.add_scatter(x=x_sim, y=y_sim, mode="markers",
	                        marker=dict(color="#0072B2"),
	                        row=row, col=col, showlegend=False)
	        fig.add_scatter(
	            x=grid_sim,
	            y=sim.predict(sm.add_constant(grid_sim)),
	            mode="lines", line=dict(color="#D55E00", width=3),
	            row=row, col=col, showlegend=False,
	        )
	        fig.add_annotation(
	            text=f"R<sup>2</sup> = {sim.rsquared:.2f}<br>"
	                 f"S<sub>E</sub> = {se_sim:.1f} kg<br>"
	                 f"slope = {sim.params[1]:.2f} kg/unit",
	            xref="x domain", yref="y domain",
	            x=0.04, y=0.96, align="left", showarrow=False,
	            row=row, col=col,
	        )
	        # R2, the standard error and the slope of this panel:
	        print(f"{sim.rsquared:.2f} {se_sim:.1f} {sim.params[1]:.2f}")
	# 0.97 1.0 0.97
	# 0.90 1.0 1.00
	# 0.90 2.0 1.00
	# 0.60 2.0 0.96

	fig.update_xaxes(title_text="x", row=2)
	fig.update_yaxes(title_text="y [kg]", col=1)
	fig.update_layout(width=1000, height=780)
	fig.show()

.. interactive:: r-squared
	:ask: Get R² to 0.90 in two different ways. Which of the two models predicts better?
	:keep:

	.. _LS_R2_versus_SE_figure:

	.. figure:: ../figures/least-squares/r-squared-versus-standard-error.png
		:width: 800px
		:align: center
		:alt: Four panels from the same model, showing R-squared and the standard error moving independently

		Four data sets simulated from :math:`y = 5 + 1.0 x + e`. The errors are scaled so that the
		realised standard error is exactly 1.0 kg in the top row and exactly 2.0 kg in the bottom
		row, and the two shaded panels, top right and bottom left, report the same :math:`R^2` of
		0.90.

There are three comparisons to make in the figure:

-	**Along a row**, the prediction error is identical in the two panels while :math:`R^2`
	changes: 0.97 and 0.90 in the top row, 0.90 and 0.60 in the bottom row. The panels differ
	only in the range of |x| that was sampled, so :math:`R^2` has moved with no change in how
	accurately either model predicts.

-	**Down a column**, the range of |x| is held the same and the size of the error is what
	differs: doubling the error takes :math:`R^2` from 0.97 to 0.90 on the left, and from 0.90
	to 0.60 on the right. This is the comparison in which :math:`R^2` moves for the reason
	usually attached to it.

-	**Across the two shaded panels**, top right and bottom left, :math:`R^2` is 0.90 in both, and
	the prediction error in one is twice that in the other: :math:`S_E` = 1.0 kg against 2.0 kg.

The slope is recovered in all four panels, between 0.96 and 1.00 kg per unit of |x|. The quantity
to report when the purpose is to learn about the system is unaffected by either change.

Both of the first two comparisons follow from what the ratio contains. :math:`R^2` is the share of
the variation in |y| that the model accounts for, and the variation in |y| grows as the |x|-values
are spread further apart. There are then two ways to raise it: reduce the error, or sample |x| over
a wider range. Only the first changes what the model can predict. Read this way, :math:`R^2`
reports whether the range of |x| was wide enough for the trend to stand out against the error,
which is a question about how the data were collected, rather than reporting how large the
prediction error is.

The standard error is not open to that second reading. It is in kilograms here, and it stays at
1.0 kg or 2.0 kg whether |x| was sampled over the full range or over the middle half of it, which
is what makes it comparable between two data sets.

Two consequences follow for practical work. A model built on data from a narrow operating window
will report a low :math:`R^2` even when the measurements are precise, which is a common situation
with routine process data. Widening the range covered by an experiment raises :math:`R^2` on its
own, with no change in the prediction error.

This leaves :math:`R^2` with a clear and narrower reading: it reports how strongly |x| and |y| are
linearly associated, on the data in hand. That is a useful thing to know, and it is a different
question from either of the two purposes listed at the start of this subsection. The suitability of
a model for a particular purpose is better assessed by:

- your engineering judgment: does the *interpretation* of model parameters make sense?
- the :ref:`confidence intervals for the coefficients <LS-CI-for-model-parameters>`, the
  :ref:`standard error <standard-error-section>` and the
  :ref:`prediction interval <LS-prediction-interval>`,
- testing data, or cross-validation tools (we will see this topic later on), to see how well the
  model performs on new, unseen and unused observations.


Confidence intervals for the model parameters
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. Note:: A good reference for this section is the book by Fox (Chapter 6), and the book by Draper and Smith.

Up to this point we have made no assumptions about the data. In fact we can calculate the model estimates, |b0| and |b1| as well as predictions from the model without any assumptions on the data. It is only when we need additional information such as :index:`confidence intervals <pair: confidence interval; least squares>` for the coefficients and prediction error estimates that we must make assumptions.

Recall the |b1| coefficient represents the average change in |y| associated with a 1-unit change in the |x|-variable. Let's say you are estimating a rate constant (kinetics) from a linear least squares model, a standard step in reactor design, you would want a measure of confidence of your coefficient. For example, if you calculate the rate constant as :math:`k = b_1 = 0.81 \,\text{s}^{-1}` you would benefit from knowing whether the 95% confidence interval was :math:`k = 0.81 \pm 0.26 \,\text{s}^{-1}` or :math:`k = 0.81 \pm 0.68 \,\text{s}^{-1}`. In the latter case the rate constant is known so imprecisely, anywhere from 0.13 to 1.49 :math:`\text{s}^{-1}`, that a reactor sized from the point estimate could be far from what is required. Point estimates of the least squares model parameters are satisfactory, but the confidence interval information is richer to interpret.

We first take a look at some assumptions in least squares modelling, then return to deriving the confidence interval.

.. _LS-assumptions:

Assumptions required for analysis of the least squares model
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. index::
	pair: least squares; assumptions for
	single: constant error variance
	see: homoscedasticity; constant error variance

.. youtube:: https://www.youtube.com/watch?v=Qls1R2HOzy0&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=22

Recall that the population (true) model is :math:`y_i = \beta_0 + \beta_1 x_i + \epsilon_i` and :math:`b_0` and :math:`b_1` are our estimates of the model's coefficients, and :math:`\mathrm{e}` is the estimate of the true error :math:`\epsilon`. Note we are assuming imperfect knowledge of the :math:`y_i` by lumping all errors into :math:`\epsilon_i`. For example, measurement error, structural error (we are not sure the process follows a linear structure), inherent randomness, and so on.

Furthermore, our derivation for the confidence intervals of |b0| and |b1| requires that we assume:

#.	Linearity of the model, and that the values of |x| are fixed (have no error). This implies that the error captured by :math:`\epsilon` is the error of |y|, since the :math:`\beta_0 + \beta_1 \mathrm{x}` terms are fixed.

	-	In an engineering situation this would mean that your |x| variable has much less uncertainty than the |y| variable; and is often true in many situations.

#.	The variance of |y| is the same (constant) at all values of |x|, known as the constant error variance assumption.

	-	The variability of |y| can be non-constant in several practical cases (e.g. our measurement accuracy deteriorates at extreme high and low levels of |x|).

	.. image:: ../figures/least-squares/constant-error-variance.png
		:width: 900px
		:align: center
		:scale: 60
		:alt: Illustration of constant error variance and normally distributed errors around the regression line

	Illustration of the constant error variance assumption and the normally distributed error assumption.

#.	The errors are normally distributed: :math:`\epsilon_i \sim \mathcal{N}(0, \sigma_\epsilon^2)`. This also implies that :math:`y_i \sim \mathcal{N}(\beta_0 + \beta_1x_i, \sigma_\epsilon^2)` from the first linearity assumption. (The residuals :math:`e_i` are our estimates of the unobservable :math:`\epsilon_i`, so this assumption is checked by examining the residuals.)

#.	Each error is independent of the other. This assumption is often violated in cases where the observations are taken in time order on slow moving processes (e.g. if you have a positive error now, your next sample is also likely to have a positive error). We will have more to say about this later when we check for independence with an :ref:`autocorrelation test <LS-autocorrelation-test>`.

#.	In addition to the fact that the |x| values are fixed, we also assume they are independent of the error. If the |x| value is fixed (i.e. measured without error), then it is already independent of the error.

	- When the |x| values are not fixed, there are cases where the error gets larger as |x| gets smaller/larger.

#.	All :math:`y_i` values are independent of each other. This again is violated in cases where the data are collected in time order and the :math:`y_i` values are autocorrelated.

.. note:: Derivation of the model's coefficients do not require these assumptions, only the derivation of the coefficient's confidence intervals require this.

Also, to read the model's :math:`S_E` as "about 95% of the errors lie within :math:`\pm 2 S_E`", the errors must be normally distributed. As the estimated standard deviation of the errors, :math:`S_E` needs constant error variance, but not normality.

.. _LS-CI-for-model-parameters:

Confidence intervals for :math:`\beta_0` and :math:`\beta_1`
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Recall from our discussions on :ref:`confidence intervals <univariate_confidence_intervals>` that we need to know the mean and variance of the population from which |b0| and |b1| come. Note that :math:`\beta_0` and :math:`\beta_1` are fixed population values; it is our *estimates* |b0| and |b1| that vary from one data sample to the next, and so have a distribution. Specifically for the least squares case:

.. math::

	\begin{array}{lcr}
		b_0 \sim \mathcal{N}(\beta_0, \mathcal{V}\{b_0\}) &\qquad\text{and}\qquad& b_1 \sim \mathcal{N}(\beta_1,\mathcal{V}\{b_1\})
	\end{array}

Once we know those parameters, we can create a :math:`z`-value for |b0| and |b1|, and then calculate the confidence interval for :math:`\beta_0` and :math:`\beta_1`. So our quest now is to calculate :math:`\mathcal{V}\{b_0\}` and :math:`\mathcal{V}\{b_1\}`, and we will use the 6 assumptions we made in the previous part.

Start from the equations that define |b0| and |b1| :ref:`in the prior section <LS_eqn_define-2-LS-b0-b1-result>` where we showed that:

.. math::

	\begin{array}{rclrcl}
		b_0 &=& \overline{\mathrm{y}} - b_1\overline{\mathrm{x}}  \\ \\
    	b_1 &=& \dfrac{ \sum_i{\left(x_i - \overline{\mathrm{x}}\right)\left(y_i - \overline{\mathrm{y}}\right) } }{ \sum_i{\left( x_i - \overline{\mathrm{x}}\right)^2}}\\ \\
    	b_1 &=& \sum{m_iy_i} &\text{where} \qquad m_i &=& \dfrac{x_i - \overline{\mathrm{x}}}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}}
	\end{array}

In going from the second line to the third, the :math:`\overline{\mathrm{y}}` term drops out. Expand the
numerator: :math:`\sum_i \left(x_i - \overline{\mathrm{x}}\right)\left(y_i - \overline{\mathrm{y}}\right) = \sum_i \left(x_i - \overline{\mathrm{x}}\right)y_i - \overline{\mathrm{y}} \sum_i \left(x_i - \overline{\mathrm{x}}\right)`,
and the last sum is zero, since :math:`\sum_i \left(x_i - \overline{\mathrm{x}}\right) = 0` by the definition of
the mean. So :math:`\overline{\mathrm{y}}` is the average of all the :math:`y_i`, but here it multiplies a
quantity that is identically zero, so it has no effect on :math:`b_1`.

That last form of expressing :math:`b_1` shows that every data point contributes a small amount to the coefficient :math:`b_1`. But notice how it is broken into 2 pieces: each term in the sum has a component due to :math:`m_i` and one due to :math:`y_i`. The :math:`m_i` term is a function of the x-data only, and since we assume the x's are measured without error, that term has no error. The :math:`y_i` component is the only part that has error.

Up to this point :math:`b_1` is a single number, computed from the data in hand. To describe how precise that number is, we change how we read the :math:`y_i`. We now treat each :math:`y_i` as one realisation of a random variable, drawn from :math:`y_i \sim \mathcal{N}(\beta_0 + \beta_1 x_i, \sigma_\epsilon^2)` (assumptions 1 to 3). Imagine repeating the experiment: hold every :math:`x_i` at exactly the same setting, take a fresh measurement of each :math:`y_i`, and recompute :math:`b_1`. Each repeat gives a slightly different :math:`b_1`. The expectation :math:`\mathcal{E}\{b_1\}` and variance :math:`\mathcal{V}\{b_1\}` below describe the distribution of :math:`b_1` over those hypothetical repeats. Because the :math:`x_i` are held fixed, the weights :math:`m_i` are constants that carry no error, and the only randomness enters through the :math:`y_i`.

.. interactive:: repeats
	:ask: Make the intervals narrower with the two sliders. How often do the intervals miss the true slope?

	.. figure:: ../figures/least-squares/repeated-experiments.png
		:width: 900px
		:align: center
		:alt: Left: 50 fitted lines around the dashed true line, close together at the mean of x and further apart at both ends. Right: the 50 confidence intervals for the slope, one above the other, with the true slope of 0.5 as a dashed vertical line. Three of the intervals, in orange, do not reach it.

		The same experiment, repeated. Each set of new :math:`y` values gives another line (left) and another 95% confidence interval for the slope (right). An interval that misses the true slope is orange; about 1 in 20 does.

So we can write:

.. math::

        b_1 &= m_1y_1 + m_2y_2 + \ldots + m_Ny_N \\
        \mathcal{E}\{b_1\} &= \mathcal{E}\{m_1y_1\} + \mathcal{E}\{m_2y_2\} + \ldots + \mathcal{E}\{m_Ny_N\} \\
        \mathcal{V}\{b_1\} &= m_1^2\mathcal{V}\{y_1\} + m_2^2 \mathcal{V}\{y_2\} + \ldots + m_N^2\mathcal{V}\{y_N\} \\
        \mathcal{V}\{b_1\} &= \sum_i{ \left( \dfrac{x_i - \overline{\mathrm{x}}}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}} \right)^2   } \mathcal{V}\{y_i\} \\
        \mathcal{V}\{b_1\} &= \dfrac{\mathcal{V}\{y_i\}}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}}

where :math:`j` is an index for all data points used to build the least squares model.

The expectation line evaluates to :math:`\mathcal{E}\{b_1\} = \sum_i m_i\left(\beta_0 + \beta_1 x_i\right) = \beta_1`, because :math:`\sum_i m_i = 0` and :math:`\sum_i m_i x_i = 1`. So :math:`b_1` is an unbiased estimate of :math:`\beta_1` when the linear model is correct and the errors have zero mean (assumptions 1 and 3).

Two rules take us from the first line to the variance line. First, a constant multiplying a random variable comes out of the variance as its square, :math:`\mathcal{V}\{m_i y_i\} = m_i^2 \mathcal{V}\{y_i\}`, in the same way that :math:`\mathcal{E}\{m_i y_i\} = m_i \mathcal{E}\{y_i\}` for the expectation. Second, the variance of a sum equals the sum of the individual variances when every pair of terms has zero :ref:`covariance <LS_covariance>`, that is, when the terms are uncorrelated. Assumption 6, that the :math:`y_i` are independent of one another, ensures this. The cross-covariance terms are then zero, so no products between different :math:`y_i` appear. If the :math:`y_i` were correlated, for example data collected in time order, those cross terms would not vanish and this step would not hold.

The last two lines use assumption 2, the constant error variance: every :math:`\mathcal{V}\{y_i\}` has the same value, so it factors out of the sum to leave :math:`\mathcal{V}\{b_1\} = \mathcal{V}\{y_i\} \sum_i m_i^2`. The remaining sum collapses because :math:`\sum_i m_i^2 = \dfrac{\sum_i (x_i - \overline{\mathrm{x}})^2}{\left(\sum_j (x_j - \overline{\mathrm{x}})^2\right)^2} = \dfrac{1}{\sum_j (x_j - \overline{\mathrm{x}})^2}`.

**Questions**:

#.	So now apart from the numerator term, how could you decrease the error in your model's |b1| coefficient?

	- Use samples that are far from the mean of the |x|-data.

	- Use more samples.

#.	What do we use for the numerator term :math:`\mathcal{V}\{y_i\}`?

	-	This term represents the variance of the :math:`y_i` values at a given point :math:`x_i`. It is the variance of :math:`y_i` about its true value on the line (the error variance), not the spread of the :math:`y_i` about their overall average :math:`\overline{\mathrm{y}}`. If you took repeated measurements at a fixed :math:`x_i`, it is the variance you would see around the average of those repeats; with no replicates we estimate it by pooling the residuals about the fitted line. If (a) there is no evidence of :index:`lack-of-fit` (which can be :ref:`tested formally <DOE-lack-of-fit>` when the design has replicated points), and (b) if |y| has the same error at all levels of |x|, then we can write that :math:`\mathcal{V}\{y_i\}` = :math:`\mathcal{V}\{e_i\}  = \dfrac{\sum{e_i^2}}{n-k}`, where :math:`n` is the number of data points used, and :math:`k` is the number of coefficients estimated (2 in this case). The :math:`n-k` quantity is the degrees of freedom.

Now for the variance of :math:`b_0 = \overline{\mathrm{y}} - b_1 \overline{\mathrm{x}}`. The only terms with error are :math:`b_1`, and :math:`\overline{\mathrm{y}}`. So we can derive that:

.. math::

	\mathcal{V}\{b_0\} = \left(\dfrac{1}{n} + \dfrac{\overline{\mathrm{x}}^2}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}} \right)\mathcal{V}\{y_i\}

**Summary of important equations**

.. math::

	\mathcal{V}\{b_0\} &= \left(\dfrac{1}{n} + \dfrac{\overline{\mathrm{x}}^2}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}} \right)\mathcal{V}\{y_i\} \\ \\
	\mathcal{V}\{b_1\} &= \dfrac{\mathcal{V}\{y_i\}}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}} \\ \\
	\text{where}\qquad \mathcal{V}\{y_i\} &= \mathcal{V}\{e_i\}  = \dfrac{\sum{e_i^2}}{n-k}, \,\,\text{if there is no lack-of-fit and the y's are independent of each other}.

For convenience we will define some short-hand notation, which is common in least squares:

.. math::

	S_E^2 &= \mathcal{V}\{e_i\}  = \mathcal{V}\{y_i\} = \dfrac{\sum{e_i^2}}{n-k} \qquad\qquad \text{or}\,\, S_E = \sqrt{ \dfrac{\sum{e_i^2}}{n-k} }\\
	S_E^2(b_0) &= \mathcal{V}\{b_0\} = \left(\dfrac{1}{n} + \dfrac{\overline{\mathrm{x}}^2}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}} \right)S_E^2\\
	S_E^2(b_1) &= \mathcal{V}\{b_1\} = \dfrac{S_E^2}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}}

You will see that :math:`S_E` is an estimate of the standard deviation of the error (residuals), while :math:`S_E(b_0)` and :math:`S_E(b_1)` are the standard deviations of estimates for |b0| and |b1| respectively.

Now it is straight forward to construct **confidence intervals for the least squares model parameters**. You will also realize that we have to use the :math:`t`-distribution, because we are using an estimate of the variance.

.. _LS_eqn_least-squares-CI:
.. math::
	:label: least-squares-CI

	\begin{array}{rccclrcccl}
		- c_t                &\leq& \dfrac{b_0 - \beta_0}{S_E(b_0)} &\leq &  +c_t               &\qquad- c_t                &\leq& \dfrac{b_1 - \beta_1}{S_E(b_1)} &\leq &  +c_t\\
		b_0 - c_t S_E(b_0)   &\leq& \beta_0                         &\leq&	b_0 + c_t S_E(b_0)  &\qquad b_1 - c_t S_E(b_1)   &\leq& \beta_1                         &\leq&	b_1 + c_t S_E(b_1)
	\end{array}

**Example**

.. youtube:: https://www.youtube.com/watch?v=sY8CVMGUD54&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=23

Returning :ref:`back to our ongoing example <LS-class-example>`, we can calculate the confidence interval for :math:`\beta_0` and :math:`\beta_1`. We calculated earlier already that |b0| = 3.0 and |b1| = 0.5. Using these values we can calculate the standard error:

.. code-block:: python

	import numpy as np
	import statsmodels.api as sm

	x = np.array([10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5])
	y = np.array([8.04, 6.95, 7.58, 8.81, 8.33, 9.96,
	              7.24, 4.26, 10.84, 4.82, 5.68])

	# Calculate the linear model, where y
	# is described by x.
	X = sm.add_constant(x)
	mod_ls = sm.OLS(y, X).fit()

	# We can find what `b0` and `b1` are in
	# several different ways:
	print(mod_ls.summary())

	# or using
	print("The model coefficients are: ")
	print(mod_ls.params.round(4))
	# [3.0001 0.5001]

	# Model predictions:
	print("The predicted values are: ")
	print(mod_ls.predict().round(3))
	# [ 8.001  7.001  9.501  7.501  8.501
	#  10.001  6.001  5.     9.001  6.501
	#   5.501]

	# Prediction error = observed - predicted
	error = y - mod_ls.predict()
	N = len(x)

	# The SE = standard error = 1.236603
	std_error = np.sqrt((error ** 2).sum() / (N - 2))
	print(f"Standard error SE = "
	      f"{round(std_error, 3)}")

Use that :math:`S_E` value to calculate the confidence intervals for :math:`\beta_0` and :math:`\beta_1`, and use that :math:`c_t = 2.26` at the 95% confidence level. You can calculate this value with ``scipy.stats.t.ppf(0.975, df=n-2)``. There are :math:`n-2` degrees of freedom, the number of degrees of freedom used to calculate :math:`S_E`.

First calculate the :math:`S_E` value and the standard errors for the |b0| and |b1|. Substitute these into the equation for the confidence interval and calculate:

.. math::

	S_E & = 1.237 \\
	S_E^2(b_1) &= \dfrac{S_E^2}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}} = \dfrac{1.237^2}{110} = 0.0139\\
	S_E^2(b_0) &= \left(\dfrac{1}{N} + \dfrac{\overline{\mathrm{x}}^2}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}} \right)S_E^2 = \left(\dfrac{1}{11} + \dfrac{9^2}{110} \right)1.237^2 = 1.266

The 95% confidence interval for :math:`\beta_0`:

.. math::

	\begin{array}{rccclrcccl}
		- c_t                &\leq& \dfrac{b_0 - \beta_0}{S_E(b_0)} &\leq &  +c_t               \\
		3.0 - 2.26 \times \sqrt{1.266}  &\leq& \beta_0   &\leq&	3.0 + 2.26 \times \sqrt{1.266}   \\
		0.457 &\leq& \beta_0   &\leq&	5.54
	\end{array}


The confidence interval for :math:`\beta_1`:

.. math::

	\begin{array}{rccclrcccl}
		- c_t                &\leq& \dfrac{b_1 - \beta_1}{S_E(b_1)} &\leq &  +c_t               \\
		0.5 - 2.26 \times \sqrt{0.0139}   &\leq& \beta_1                         &\leq& 0.5 + 2.26 \times \sqrt{0.0139}\\
		0.233  &\leq& \beta_1                         &\leq& 0.767	\\
	\end{array}

The plot shows the effect of varying the slope parameter, :math:`b_1`, from its lower bound to its upper bound. Notice that the line always passes through the mean of the data :math:`(\overline{x}, \overline{y})`.

.. image:: ../figures/least-squares/show-anscome-solution-marked.png
	:alt: A scatter plot of 11 points, y against x, with three straight lines that cross at a star at the mean of the data, x = 9 and y = 7.5. The solid line is the least squares fit, from y = 3 at x = 0 to y = 10 at x = 14. The dotted line, with the slope at its lower bound, is flatter. The dashed line, with the slope at its upper bound, is steeper.
	:width: 750px
	:align: center
	:scale: 40

In many cases the confidence interval for the intercept is not of any value because the data for |x| is so far away from zero, or the true value of the intercept is not of concern for us.


.. code-block:: python

	import numpy as np
	import statsmodels.api as sm

	x = np.array([10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5])
	y = np.array([8.04, 6.95, 7.58, 8.81, 8.33, 9.96,
	              7.24, 4.26, 10.84, 4.82, 5.68])

	# Calculate the linear model, where y
	# is described by x.
	X = sm.add_constant(x)
	mod_ls = sm.OLS(y, X).fit()

	# You can (and should at the beginning)
	# calculate the confidence intervals as shown
	# above. But there is a short-cut, to save
	# time, and is less error prone:
	print(mod_ls.conf_int().round(4))
	# [[0.4557 5.5444]
	#  [0.2334 0.7668]]

	# If you want the confidence interval at any
	# other level, for example, at the 90% level:
	print(mod_ls.conf_int(alpha=0.10).round(4))
	# [[0.9383 5.0619]
	#  [0.284  0.7162]]

	# Compare this to the calculated value by hand
	# above. It is the same, apart from the rounding
	# in the hand calculation.


.. _LS-prediction-interval:

Prediction error estimates for the y-variable
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. youtube:: https://www.youtube.com/watch?v=N8NF1_CBTw4&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=24

Apart from understanding the error in the model's coefficient, we also would like an estimate of the error when predicting :math:`\hat{y}_i` from the model, :math:`y_i = b_0 + b_1 x_i + e_i` for a new value of :math:`x_i`. This is known as the :index:`prediction interval`, or :index:`prediction error interval`.

.. _LS_naive_prediction_interval:

A naive first attempt
^^^^^^^^^^^^^^^^^^^^^^^

We might expect the error is related to the average size of the residuals. After all, :ref:`our assumptions we made earlier <LS-assumptions>` showed the standard error of the residuals was the standard error of the |y|: :math:`S_E^2 = \mathcal{V}\left\{e_i\right\} = \mathcal{V}\left\{y_i\right\} = \dfrac{\sum{e_i^2}}{n-k}`.

.. image:: ../figures/least-squares/residual-plots.png
	:width: 900px
	:align: center
	:scale: 65
	:alt: Histogram of residuals centered at zero, beside a normal q-q plot of the same residuals

A typical histogram of the residuals is shown here. The residuals of a model with an intercept always average zero; whether they are normally distributed has to be checked, for example with the q-q plot in the right panel. So we could expect to write our prediction error as :math:`\hat{y}_\text{new} = \left(b_0 + b_1 x_\text{new}\right) \pm c \cdot S_E`, where :math:`c` is the number of standard deviations around the average residual, for example we could have set :math:`c=2`, approximating the 95% confidence limit.

But there is something wrong with that error estimate. It says that our prediction error is constant at any value of :math:`x_i`, even at values far outside the range where we built the model. This is a naive estimate of the prediction error. We have forgotten that coefficients :math:`b_0` and :math:`b_1` have error, and that error must be propagated into :math:`\hat{y}_\text{new}`.

This estimate is however a reasonable guess for the prediction interval when you only know the model's :math:`S_E` and don't have access to a calculator or computer to calculate the proper prediction interval, shown next. The proper interval adds two terms to :math:`S_E^2`: one that shrinks as the number of observations grows, and one that grows with the distance of :math:`x_\text{new}` from the average |x|. It also replaces :math:`c` with a critical value from the :math:`t`-distribution with :math:`n-k` degrees of freedom, which is larger than the normal value, by more when :math:`n` is small. Near the center of the data, with many observations, both terms are small, the two critical values are close, and the naive interval is close to the proper one. Away from the center it is too narrow, and increasingly so the further out you predict.

A better attempt to construct prediction intervals for the least squares model
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. Note:: A good reference for this section is Draper and Smith, *Applied Regression Analysis*, page 79.

.. As is Devore, Probability and statistics for engineering and the sciences, page 506

The derivation for the :index:`prediction interval` is similar to that for |b1|. We require an estimate for the variance of the predicted |y| at a given value of |x|. Let's fix our |x| value at :math:`x_*` and since :math:`b_0 = \overline{\mathrm{y}} - b_1 \overline{\mathrm{x}}`, we can write the prediction at this fixed |x| value as :math:`\hat{y}_* = b_0 + b_1 x_* = \overline{\mathrm{y}} + b_1(x_* - \overline{\mathrm{x}})`.

.. math::

        \mathcal{V}\{\hat{y}_*\} &= \mathcal{V}\{\overline{\mathrm{y}}\} + \mathcal{V}\{b_1(x_* - \overline{\mathrm{x}})\} + 2 \text{Cov}\{\overline{\mathrm{y}}, b_1(x_* - \overline{\mathrm{x}})\} \\
        \mathcal{V}\{\hat{y}_*\} &= \dfrac{S_E^2}{n} + (x_* - \overline{\mathrm{x}})^2 S_E^2(b_1) + 0

You may read the reference texts for the interesting derivation of this variance. However, this is only the variance of the fitted line at :math:`x_*`: how far the estimated average |y| at :math:`x_*` would move if the model were rebuilt on a fresh set of data. A single new observation at :math:`x_*`, written :math:`y_\text{new}`, also carries its own error, of variance :math:`S_E^2`, and that is usually the larger part of the variance of its prediction error:

:math:`\mathcal{V}\{y_\text{new} - \hat{y}_*\} = S_E^2\left(1 + \dfrac{1}{n} + \dfrac{(x_* - \overline{\mathrm{x}})^2}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}}\right)`, where :math:`j` is the index for all points used to build the least squares model.

We may construct a prediction interval in the standard manner. The quantity being bracketed is the new observation itself, :math:`y_\text{new}`: the difference :math:`y_\text{new} - \hat{y}_*` is normally distributed with mean zero and the variance :math:`\mathcal{V}\{y_\text{new} - \hat{y}_*\}` given above. This holds when the new observation follows the same model as the data used to build it, with an independent error of the same variance, and when the errors are normally distributed; the prediction interval contains one raw error, so it is more sensitive to non-normal errors than the intervals for the coefficients, which average over all :math:`n` observations. We will use an estimate of this variance since we do not know the population variance. This requires we use the :math:`t`-distribution with :math:`n-k` degrees of freedom, at a given degree of confidence, e.g. 95%.

.. math::

    \begin{array}{rcccl}
        -c_t &<& \dfrac{y_\text{new} - \hat{y}_*}{\sqrt{\mathcal{V}\{y_\text{new} - \hat{y}_*\}}} &<& +c_t \\
        \hat{y}_* -c_t \sqrt{\mathcal{V}\{y_\text{new} - \hat{y}_*\}} &<& y_\text{new} &<& \hat{y}_* + c_t \sqrt{\mathcal{V}\{y_\text{new} - \hat{y}_*\}}
    \end{array}

This is a prediction interval for a new observation, :math:`y_\text{new}`, at a new |x| value, :math:`x_*`. For example, if :math:`\hat{y}_*` = 20 at a given value of :math:`x_*`, and if :math:`c_t \sqrt{\mathcal{V}\{y_\text{new} - \hat{y}_*\}}` = 5, then you will usually see written in reports and documents that, the prediction was :math:`20 \pm 5`. A more correct way of expressing this concept is to say the actual observation at the value of :math:`x_*` will lie within a bound from 15 to 25, with 95% confidence.

Implications of the prediction error of a new |y|
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Let's understand the interpretation of :math:`\mathcal{V}\{y_\text{new} - \hat{y}_*\} = S_E^2 \left(1 + \dfrac{1}{n} + \dfrac{(x_* - \overline{\mathrm{x}})^2}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}}\right)` as the variance of the prediction error, :math:`y_\text{new} - \hat{y}_*`, at the given value of :math:`x_*`. Using the previous example where we calculated the least squares line, now:

#.	Now let's say our :math:`x_\text{new}` happens to be :math:`\overline{\mathrm{x}}`, the center point of our data. Write down the upper and lower value of the prediction bounds for the corresponding :math:`\hat{y}`, given that :math:`c_t = 2.26` at the 95% confidence level.

	- The LB = :math:`\hat{y}_* - c_t \sqrt{\mathcal{V}\{y_\text{new} - \hat{y}_*\}} = 7.50 - 2.26 \times \sqrt{(1.237)^2  \left(1+\dfrac{1}{11} + 0\right)} = 7.50 - 2.26  \times 1.292 = 7.50 - 2.92 = 4.58`

	- The UB = :math:`\hat{y}_* + c_t \sqrt{\mathcal{V}\{y_\text{new} - \hat{y}_*\}} = 7.50 + 2.26 \times \sqrt{(1.237)^2  \left(1+\dfrac{1}{11} + 0\right)} = 7.50 + 2.26 \times 1.292 = 7.50 + 2.92 = 10.42`

#.	Now move left and right, away from :math:`\overline{\mathrm{x}}`, and mark the prediction intervals. What general shape do they have?

	-	The prediction bounds are curved: the term :math:`(x_* - \overline{\mathrm{x}})^2` under the square root is smallest at the center of the model and grows as :math:`x_*` moves away from :math:`\overline{\mathrm{x}}` in either direction. The narrowest prediction interval therefore occurs at the center of the model, and the interval widens progressively as one moves away from the model center. This is illustrated in the figure and makes intuitive sense as well.

The variance is :math:`S_E^2` times the sum of three terms, and only the last one depends on :math:`x_*`:

-	the 1 is the error of the new observation itself;
-	:math:`1/n` is the uncertainty in the level of the line;
-	:math:`(x_* - \overline{\mathrm{x}})^2 / \sum_j{(x_j - \overline{\mathrm{x}})^2}` is the uncertainty in the slope of the line. It is zero at the center of the model, and grows with the square of the distance from it.

The :ref:`naive interval <LS_naive_prediction_interval>`, :math:`\hat{y}_* \pm 2 S_E`, has the first term only. Its width is a constant, here :math:`\pm 2 \times 1.237 = \pm 2.47`: it does not show that a prediction far from the center is more uncertain than one at the center.

.. interactive:: prediction
	:ask: Why does the true prediction interval get wider away from the mean of x, while the naive interval does not?

	.. figure:: ../figures/least-squares/prediction-interval-terms.png
		:width: 900px
		:align: center
		:alt: Left: 11 points with the least squares line and two intervals around it. The true prediction interval is narrowest at the mean of x, where it is plus and minus 2.92, and wider on both sides: plus and minus 3.62 at x = 17. The naive interval is plus and minus 2.47 at both places. Right: the three terms of the variance as bars. At the mean of x they are 1, 0.091 and 0, and at x = 17 they are 1, 0.091 and 0.582.

		The true prediction interval gets wider away from the mean of x, because the third term grows. The naive interval has the first term only, so its width is the same at every x.

.. _LS-software-output:

Interpretation of software output
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

To complete this section we show how to interpret the output from computer software packages. Most packages have very standardized output, and you should make sure that whatever package you use, that you can interpret the estimates of the parameters, their confidence intervals and get a feeling for the model's performance.

The following code fits the :ref:`example <LS-class-example>` we have been using in this section with the ``OLS`` class of ``process_improve``, and prints the summary of the model. The ``statsmodels`` version follows below.

.. code-block:: python

	import numpy as np
	from process_improve.regression import OLS

	x = np.array([10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5])
	y = np.array([8.04, 6.95, 7.58, 8.81, 8.33, 9.96,
	              7.24, 4.26, 10.84, 4.82, 5.68])

	# Calculate the linear model, where y
	# is described by x.
	model = OLS().fit(x, y)

	print(model)
	# Call:
	#   OLS(fit_intercept=True, na_rm=True, conflevel=0.95)
	#   formula: y ~ x1
	#
	# Residuals:
	#        Min         1Q     Median         3Q        Max
	#   -1.92127   -0.45577   -0.04136    0.70941    1.83882
	#
	# Coefficients:
	#                Estimate  Std. Error   t value    Pr(>|t|)
	# (Intercept)     3.00009     1.12475   2.66735     0.02573 *
	# x1              0.50009     0.11791   4.24146     0.00217 **
	# ---
	# Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
	#
	# Residual standard error: 1.237 on 9 degrees of freedom
	# Multiple R-squared:  0.6665,  Adjusted R-squared:  0.6295
	# F-statistic: 17.99 on 1 and 9 DF, p-value: 0.00217

Make sure you can calculate the following values using the equations developed so far, based on the above software output:

	- The intercept term |b0| = 3.00009.
	- The slope term |b1| = 0.50009.
	- The standard error of the model, :math:`S_E` = 1.237, using :math:`n-k = 11 - 2 = 9` degrees of freedom.
	- Using the standard error, calculate the standard error for the intercept = :math:`S_E(b_0) = 1.12475`.
	- Using the standard error, calculate the standard error for the slope = :math:`S_E(b_1) = 0.11791`.
	- The :math:`z`-value for the |b0| term is 2.66735 (the printout calls this the ``t value``, but in our notes we have called this :math:`z = \dfrac{b_0 - \beta_0}{S_E(b_0)}`, evaluated here for the hypothesis :math:`\beta_0 = 0`, so it is :math:`b_0 / S_E(b_0)`. It follows the :math:`t`-distribution with :math:`n-k = 9` degrees of freedom, and is compared with the critical value :math:`c_t` of that distribution).
	- The :math:`z`-value for the |b1| term is 4.24146 (see the above comment again).
	- The two probability values, ``Pr(>|t|)``, for |b0| and |b1| should be familiar to you; each is the probability of observing a :math:`z`-value (called ``t value`` in the output above) at least as far from zero as the one calculated, *if the true coefficient were zero*. A small number is evidence the coefficient differs from zero; equivalently, the confidence interval for that coefficient does not contain zero.
	- You can construct the confidence interval for :math:`\beta_0` or :math:`\beta_1` from the estimate, its reported standard error and the critical value :math:`c_t` of the :math:`t`-distribution. For example, if you want 99% confidence limits, then look up the 99% values for the :math:`t`-distribution using :math:`n-k` degrees of freedom, in this case it would be ``scipy.stats.t.ppf((1-0.99)/2, df=9)``, which is :math:`\pm 3.25`. So the 99% confidence limits for the slope coefficient would be :math:`[0.5 - 3.25 \times 0.1179; 0.5 + 3.25 \times 0.1179] = [0.12; 0.88]`.
	- The :math:`R^2 = 0.6665` value.
	- The line ``F-statistic: 17.99 on 1 and 9 DF`` is the ratio of mean squares from the :ref:`ANOVA table <LS-ANOVA-table>`: :math:`F_0 = \dfrac{\text{RegSS}/(k-1)}{\text{RSS}/(n-k)}` on :math:`k-1 = 1` and :math:`n-k = 9` degrees of freedom, with its p-value alongside. That p-value tests the hypothesis that all the slope coefficients are zero. With one :math:`x`-variable this is the same test as the one on |b1|: :math:`F_0 = 4.24146^2 = 17.99`, with the same p-value of 0.00217.
	- Be able to calculate the residuals: :math:`e_i = y_i - \hat{y}_i = y_i - b_0 - b_1 x_i`. We expect the median of the residuals to be around 0, and the rest of the summary of the residuals gives a feeling for how far the residuals range about zero.

Using ``statsmodels``, you can run the following code:

.. code-block:: python

	import numpy as np
	import statsmodels.api as sm

	X = np.array([10, 8, 13, 9, 11, 14,
	              6, 4, 12, 7, 5])
	y = np.array([8.04, 6.95, 7.58, 8.81,
	              8.33, 9.96, 7.24, 4.26,
	              10.84, 4.82, 5.68])

	# We do want to estimate a 'b0' term
	X = sm.add_constant(X)
	model = sm.OLS(y, X)
	results = model.fit()
	print(results.summary())
	print('Standard error = {}'.format(\
	    np.sqrt(results.scale)))

which produces the following output:

.. code-block:: text

	                            OLS Regression Results
	==============================================================================
	Dep. Variable:                      y   R-squared:                       0.667
	Model:                            OLS   Adj. R-squared:                  0.629
	Method:                 Least Squares   F-statistic:                     17.99
	Date:                Tue, 01 Jan 2019   Prob (F-statistic):            0.00217
	Time:                        00:00:00   Log-Likelihood:                -16.841
	No. Observations:                  11   AIC:                             37.68
	Df Residuals:                       9   BIC:                             38.48
	Df Model:                           1
	Covariance Type:            nonrobust
	==============================================================================
	                 coef    std err          t      P>|t|      [0.025      0.975]
	------------------------------------------------------------------------------
	const          3.0001      1.125      2.667      0.026       0.456       5.544
	x1             0.5001      0.118      4.241      0.002       0.233       0.767
	==============================================================================
	Omnibus:                        0.082   Durbin-Watson:                   3.212
	Prob(Omnibus):                  0.960   Jarque-Bera (JB):                0.289
	Skew:                          -0.122   Prob(JB):                        0.865
	Kurtosis:                       2.244   Cond. No.                         29.1
	==============================================================================


	Standard error = 1.2366033227263207

As for the first output, we can see at a glance:

	- The intercept term |b0| = 3.0001.
	- The slope term |b1| = 0.5001.
	- The standard error of the model, :math:`S_E` = 1.237, using :math:`n-k = 11 - 2 = 9` degrees of freedom. The summary output table does not show the standard error, but you can get it from ``np.sqrt(results.scale)``, where ``results`` is the Python object from fitting the linear model.
	- Using the standard error, calculate the standard error for the intercept = :math:`S_E(b_0) = 1.1247`, which is reported directly in the table.
	- Using the standard error, calculate the standard error for the slope = :math:`S_E(b_1) = 0.1179`, which is reported directly in the table.
	- The :math:`z`-value for the |b0| term is 2.667 (``statsmodels`` calls this ``t`` in the printout, but in our notes we have called this :math:`z = \dfrac{b_0 - \beta_0}{S_E(b_0)}`, evaluated here for the hypothesis :math:`\beta_0 = 0`, so it is :math:`b_0 / S_E(b_0)`. It follows the :math:`t`-distribution with :math:`n-k = 9` degrees of freedom, and is compared with the critical value :math:`c_t` of that distribution).
	- The :math:`z`-value for the |b1| term is 4.241 (see the above comment again).
	- The two probability values, ``P>|t|``, for |b0| and |b1| should be familiar to you; each is the probability of observing a :math:`z`-value (called ``t`` in the output above) at least as far from zero as the one calculated, *if the true coefficient were zero*. A small number is evidence the coefficient differs from zero; equivalently, the confidence interval for that coefficient does not contain zero.
	- You can construct the confidence interval for :math:`\beta_0` or :math:`\beta_1` from the estimate, its reported standard error and the critical value :math:`c_t` of the :math:`t`-distribution. For example, if you want 99% confidence limits, then look up the 99% values for the :math:`t`-distribution using :math:`n-k` degrees of freedom, in this case it would be ``from scipy.stats import t; t.ppf(1-(1-0.99)/2, df=9)``, which is :math:`\pm 3.25`. So the 99% confidence limits for the slope coefficient would be :math:`[0.5 - 3.25 \times 0.1179; 0.5 + 3.25 \times 0.1179] = [0.117; 0.883]`. However, the table output gives you the 95% confidence interval. Under the column ``0.025`` and ``0.975`` (leaving 2.5% in the lower and upper tail respectively). For the slope coefficient, for example, this interval is [0.233; 0.767]. If you desire, for example, the 99% confidence interval, you can adjust the code: ``print(results.summary(alpha=1-0.99))``
	- The :math:`R^2 = 0.667` value.
	- Be able to calculate the residuals: :math:`e_i = y_i - \hat{y}_i = y_i - b_0 - b_1 x_i`.


.. _LS_visualizing_a_fit_with_seaborn:

Visualizing the fit
^^^^^^^^^^^^^^^^^^^

Returning to the larger distillation example from the
:ref:`prior section <LS_single_x_sklearn_distillation>`, the seaborn library has a useful function,
``regplot``, that draws the scatter plot of the raw data, overlays the least squares line, and
shades the confidence interval for the regression line in a single call. Note which band this is:
it is the interval for the *average* predicted |y| at each |x|, and it is narrower than the
:ref:`prediction interval <LS-prediction-interval>` for a single new observation, which carries the
extra :math:`S_E^2` term. Software packages differ in which of the two they shade by default, so it
is worth checking.

.. code-block:: python

	import pandas as pd
	import seaborn as sns

	distill = pd.read_csv(
	    "https://openmv.net/file/distillation-tower.csv"
	)

	# The first 150 rows: the data the model of the prior section was built on.
	build = distill.iloc[:150]

	ax = sns.regplot(
	    x="InvTemp3",
	    y="VapourPressure",
	    data=build,
	)
	ax.grid(True)

A common upgrade is the ``jointplot``, which adds a histogram (or kernel density estimate) of each
variable to the margins of the plot:

.. code-block:: python

	# Marginal histograms with the regression line:
	sns.jointplot(
	    x="InvTemp3",
	    y="VapourPressure",
	    data=build,
	    kind="reg",
	)

	# Or the kernel density estimate:
	sns.jointplot(
	    x="InvTemp3",
	    y="VapourPressure",
	    data=build,
	    kind="kde",
	)


.. _LS_residuals_and_R2_with_sklearn:

Residuals, standard error and :math:`R^2` for the model
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Once the ``OLS`` model object has been fitted, the residuals on the building
data are obtained by subtracting the predictions from the observed values. Two simple summaries
of the residuals are useful: their average absolute size, and their standard deviation. Both are
"smaller is better", and the standard deviation is the model's standard error :math:`S_E`.

We continue with the model fitted in the
:ref:`prior section <LS_single_x_sklearn_distillation>`:

.. code-block:: python

	# Predictions and residuals on the building data:
	X_build = build[["InvTemp3"]]
	y_build = build["VapourPressure"].values

	prediction_build = mymodel.predict(X_build)
	errors_build = y_build - prediction_build

	# Average absolute residual:
	avg_absolute_error = (
	    pd.Series(errors_build).abs().mean()
	)

	# Standard deviation of the residuals
	# (equivalent to S_E, up to the n-k correction):
	std_error = errors_build.std()

	# The standard error with the n-k degrees of
	# freedom is also available directly; 2.94 kPa,
	# against a spread of 6.25 kPa in the y-data:
	mymodel.se_
	y_build.std(ddof=1)

	print(
	    f"Average absolute error = "
	    f"{avg_absolute_error:.3f}, "
	    f"std. dev. of residuals = "
	    f"{std_error:.3f}"
	)

	# Plot residuals in time order to look for
	# trends or autocorrelation:
	pd.Series(errors_build).plot(
	    grid=True,
	    title="Building-data residuals (Actual - Predicted)",
	)

The :math:`R^2` value can be read off directly from the model object, using its ``.score(...)``
method:

.. code-block:: python

	# R-squared on the building data: 0.781
	mymodel.score(X_build, y_build)

As set out in the :ref:`subsection on matching the metric to the purpose
<LS_metric_matched_to_purpose>`, a high :math:`R^2` value is not a measure of prediction accuracy:
it reports how strongly :math:`x` and :math:`y` are linearly associated. Here the model returns
:math:`R^2 = 0.781` on the building data, with :math:`S_E = 2.94` kPa against a spread of
:math:`s_y = 6.25` kPa in the vapour pressure column. The prediction quality on **new** data is a
more demanding test, and that is what we turn to in the
:ref:`next section <LS_test_set_predictions_with_sklearn>`.
