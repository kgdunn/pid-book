.. _LS-investigating-an-existing-linear-model:

Investigating an existing linear model
=============================================

.. youtube:: https://www.youtube.com/watch?v=phufT1KE9Sk&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=25

Summary so far
~~~~~~~~~~~~~~~~~~~

We have introduced the linear model, :math:`y = \beta_0 + \beta_1 x + \epsilon` and shown how to estimate the 2 model parameters, :math:`b_0 = \hat{\beta}_0` and :math:`b_1 = \hat{\beta}_1`. This can be done on any data set without any additional assumptions. But, in order to calculate confidence intervals so we can better understand our model's performance, we must make several assumptions of the data. In the next sections we will learn how to interpret various plots that indicate when these assumptions are violated.

Along the way, while investigating these assumptions, we will introduce some new topics:

	*	Transformations of the raw data to better meet our assumptions
	*	Leverage, outliers, influence and discrepancy of the observations
	*	Inclusion of additional terms in the linear model (multiple linear regression, MLR)
	*	The use of training and testing data

It is a common theme in any modelling work that the most informative plots are those of the residuals - the unmodelled component of our data.  We expect to see no structure in the residuals, and since the human eye is excellent at spotting patterns in plots, it is no surprise that various types of :index:`residual plots` are used to diagnose problems with our model.

.. _LS_test_set_predictions_with_sklearn:

Testing the model on unseen data
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

The residual statistics on the building data give one view of the model. A more demanding assessment
is the residuals on data that the model has **never seen**. Continuing the
:ref:`distillation example <LS_single_x_sklearn_distillation>`, where we held out the rows from
index 150 onward as the testing partition, we can call ``.predict(...)`` again, but on the test
set:

.. code-block:: python

	# The held-out partition of the data set:
	X_test = test[["InvTemp3"]].values
	y_test = test["VapourPressure"].values

	prediction_test = mymodel.predict(X_test)
	errors_test = y_test - prediction_test

	avg_absolute_error_test = (
	    pd.Series(errors_test).abs().mean()
	)
	std_error_test = errors_test.std()

	print(
	    f"Testing-data: average absolute error = "
	    f"{avg_absolute_error_test:.3f}, "
	    f"std. dev. = {std_error_test:.3f}"
	)
	# Testing-data: average absolute error = 1.716, std. dev. = 1.847

	# The standard deviation subtracts the average residual, so print
	# the average too, and the root mean square error, which does not
	# subtract it. Last, the standard deviation of the building-data
	# residuals, for comparison.
	rms_error_test = np.sqrt(np.mean(errors_test ** 2))
	print(f"{errors_test.mean():.2f}, {rms_error_test:.2f}, {errors_build.std():.2f}")
	# -0.78, 2.01, 2.92

	# Inspect the residuals in time order; any
	# drift or pattern is a sign that the model
	# does not generalize.
	pd.Series(errors_test).plot(
	    grid=True,
	    title="Testing-data residuals (Actual - Predicted)",
	)

If the testing-data error is much larger than the building-data error, or if the residual time
series shows an obvious drift, then the model has not generalized: there is structure in the data
that is not captured by ``InvTemp3`` alone. The remedy is to add more explanatory variables, which
is the topic of the :ref:`section on multiple linear regression <LS_multiple_X_MLR>`.

Here the testing-data error is no larger than the building-data error: the root mean square error
of the testing residuals is 2.01 kPa, against a standard deviation of 2.92 kPa for the building
residuals. The testing residuals are offset, though: their average is :math:`-0.78` kPa, so the
model over-predicts on the later rows.

The assumption of normally distributed errors
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

We look for normally distributed errors because the confidence intervals derived earlier rely on the :math:`t`-distribution, which assumes the errors are normal. Non-normal errors, most often a few large residuals in the tails, inflate the standard error :math:`S_E` and the other variances that depend on :math:`S_E`, such as :math:`\mathcal{V}(b_1)`, and put their interpretation in doubt. This might, for example, lead us to infer that a slope coefficient is not important when it actually is.

This is one of the easiest assumptions to verify: use a :index:`q-q plot <pair: q-q plot; residuals>` (see the :ref:`univariate review <univariate_check_for_normality_qqplot>`) to assess the distribution of the residuals. Do *not* plot the residuals in sequence or some other order to verify normality - it is extremely difficult to see that. A q-q plot highlights very clearly when tails from the residuals are too heavy. A histogram may also be used, but for real data sets, the choice of bin width can dramatically distort the interpretation - rather use a q-q plot. The code below draws one for the residuals of the distillation model; the :ref:`studentized residuals <LS-studentized-residuals>` can be used in place of the raw residuals.

.. code-block:: python

	import numpy as np
	import pandas as pd
	import plotly.express as px
	from process_improve.regression import OLS
	from scipy.stats import probplot

	distill = pd.read_csv(
	    "https://openmv.net/file/distillation-tower.csv"
	)
	build = distill.iloc[:150]
	model = OLS().fit(build[["InvTemp3"]],
	                  build["VapourPressure"])

	# The ordered residuals against the quantiles
	# of the normal distribution:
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

If the residuals appear non-normal, then attempt the following:

	-	Remove the outlying observation(s) in the tails, but only after careful investigation whether that :index:`outlier` really was unusual

	-	Use a suitable transformation of the y-variable

	-	Add :ref:`additional terms to the least squares model <LS_multiple_X_MLR>`

The simple example shown here builds a model that predicts the price of a used vehicle using only the mileage as an explanatory variable. The data are from Shonda Kuiper, "`Introduction to Multiple Regression: How Much Is Your Car Worth? <https://doi.org/10.1080/10691898.2008.11889579>`_", *Journal of Statistics Education*, **16** (3), 2008.

.. image:: ../figures/least-squares/non-normal-errors-outliers.png
	:align: left
	:width: 900px
	:scale: 70
	:alt: Residual q-q plots for the used vehicle model, before and after removing the outlying cars

The group of outliers were due to 10 observations of a certain class of vehicle (Cadillac convertibles) that distorted the model. We removed these observations, which now limits our model to be useful only for other vehicle types, but we gain a smaller standard error and a tighter confidence interval. These residuals are still very non-normal though.

.. math::

	\begin{array}{rcccl}
		\text{Before}: \qquad & b_1 = -0.173 & \qquad -0.255 \leq \beta_1 \leq -0.0898 &\qquad S_E = \text{\$} 9789\\
		\text{After}:  \qquad & b_1 = -0.155 & \qquad -0.229 \leq \beta_1 \leq -0.0807 &\qquad S_E = \text{\$} 8655
	\end{array}

The slope coefficient (*interpretation*: each extra mile on the odometer reduces the sale price on average by 15 to 17 cents) has a tighter confidence interval after removing those unusual observations.

Removing the Cadillac cars from our model indicates that there is more than just mileage that affect their resale value. In fact, the lack of normality, and structure in the residuals leads us to ask which other explanatory variables can be included in the model.

In the next fictitious example the |y|-variable is non-linearly related to the |x|-variable. This non-linearity in the |y| shows up as non-normality in the residuals if only a linear model is used. The residuals become more normally distributed when using a square root transformation of the |y| before building the linear model.

.. image:: ../figures/least-squares/non-normal-errors-transformation-required.png
	:align: center
	:width: 900px
	:scale: 70
	:alt: Residual q-q plots before and after a square root transformation of y

More discussion about transformations of the data is given in the section on :ref:`model linearity <LS-model-linearity>`.

.. _LS-non-constant-error-variance:

Non-constant error variance
~~~~~~~~~~~~~~~~~~~~~~~~~~~~

It is common in many situations that the variability in |y| increases or decreases as |y| is increased (e.g. certain properties are more consistently measured at low levels than at high levels). Similarly, variability in |y| increases or decreases as |x| is increased (e.g. as temperature, |x|, increases the variability of a particular |y| increases).

When the assumption of constant error variance is violated (i.e. having :index:`non-constant error variance`), the :index:`standard error`, :math:`S_E`, is only an average of the differing variances. The formulas for the confidence intervals of the coefficients and for the prediction interval, which depend on the standard error, then no longer hold: the intervals can be too narrow or too wide. The coefficient estimates themselves remain unbiased. Fortunately, it is only problematic if the non-constant variance is extreme, so we can tolerate minor violations of this assumption.

To detect this problem you should plot:

 	-	the predicted values of |y| (on the x-axis) against the residuals (y-axis)

	-	the |x| values against the residuals (y-axis)

This problem reveals itself by showing a fan shape across the plot; an example is shown in the figure.

.. image:: ../figures/least-squares/residual-pattern-non-contant-error.png
	:scale: 70
	:align: center
	:width: 900px
	:alt: Fan-shaped residuals indicating non-constant error variance

To counteract this problem one can use :index:`weighted least squares <pair: weighted least squares; WLS>`, with smaller weights on the high-variance observations. Weighted least squares minimizes :math:`f(\mathrm{b}) = \sum_i^n{w_ie_i^2}`, with a different weight :math:`w_i` for each error term; choosing each weight inversely proportional to the error variance of that observation, :math:`w_i \propto 1/\sigma_i^2`, gives every weighted error term the same variance, so the constant-variance assumption holds for the weighted problem, and the noisier observations count for less. More on this topic can be found in the book by Draper and Smith (p 224 to 229, 3rd edition).

.. _LS-autocorrelation-test:

Lack of independence in the data
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	single: autocorrelation
	see: WLS; weighted least squares

.. youtube:: https://www.youtube.com/watch?v=7fd8Qu1i3Dk&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=26

The assumption of :index:`independence <single: independence in least squares>` in the data requires that values in the |y| variable are independent. Given that we have assumed the |x| variable to be fixed, this implies that the errors, :math:`\epsilon_i`, are independent of each other; we check this on the residuals, :math:`e_i`. Independence was required in the derivation of the standard errors: it is what allowed the variance of a sum to be written as the sum of the variances, with no covariance terms.

Data are not independent when they are correlated with each other. This is common on slow moving processes: for example, measurements taken from a large reactor are unlikely to change much from one minute to the next.

Treating this problem properly comes under the topic of time-series analysis, for which a number of excellent textbooks exist, in particular the one by Box and Jenkins. But we will show how to detect autocorrelation, and provide a make-shift solution to avoid it.

If you suspect that there may be lack of independence, use plots of the residuals in time order. Look for patterns such as slow drifts, or rapid criss-crossing of the zero axis.

.. image:: ../figures/least-squares/residual-pattern-unmodelled-dynamics.png
	:width: 900px
	:align: center
	:scale: 70
	:alt: Residuals plotted in time order showing unmodelled dynamics

One way around the autocorrelation is to subsample - keep one sample and skip the next :math:`k`, where :math:`k` is the gap between the points that are kept. How do we know how large a gap to leave?  Use the `autocorrelation function <https://en.wikipedia.org/wiki/Autocorrelation>`_ of the residuals to determine how many samples. You can use the ``autocorrelation(...)`` function in ``process_improve.univariate``, which returns the autocorrelation at each lag you ask for, with its approximate standard error: a lag is significant when its autocorrelation is more than about two standard errors from zero. Calculating the autocorrelation accurately requires a large data set, which is a requirement anyway if you need to subsample your data to obtain independence.

Here are some examples of the autocorrelation plot, each calculated from 100 observations: in the first case you would have to leave at least 16 samples between each sub-sample, while the second and third cases require a gap of 1 sample, i.e. use only every second data point. The number of significant lags is a lower bound on the gap. The significance band narrows as more observations are used, so a longer series from the same process shows more significant lags; the aim is a gap at which the autocorrelation is close to zero.

.. image:: ../figures/least-squares/demonstrate-autocorrelation.png
	:width: 900px
	:align: center
	:scale: 70
	:alt: Three examples of autocorrelation function plots with different lag structures

Another test for autocorrelation is the :index:`Durbin-Watson test <pair: Durbin-Watson test; autocorrelation>`. For more on this test see the book by Draper and Smith (Chapter 7, 3rd edition). Its statistic is :math:`d = \dfrac{\sum_t{(e_t - e_{t-1})^2}}{\sum_t{e_t^2}}`, which is approximately :math:`2(1 - r_1)`, where :math:`r_1` is the correlation between each residual and the one before it: near 2 for independent residuals, towards 0 for positive autocorrelation and towards 4 for negative autocorrelation. The ``statsmodels`` library calculates it with ``sm.stats.durbin_watson(residuals)``. Try generating autocorrelation of varying strength (positive, e.g. ``phi_long = 0.80`` and negative, e.g. ``phi_long = -0.75``) in the code below. Inspect the plots which are generated as a result, especially the time order plot: get a feeling for what a strong and weak positive/negative correlation looks like in the time order.

.. code-block:: python

	import numpy as np
	import pandas as pd
	import statsmodels.api as sm

	pd.options.plotting.backend = "plotly"

	# Adjust this autocorrelation parameter:
	phi_long = 0.80

	rng = np.random.default_rng(2)
	N = 1005
	data = np.zeros(N)
	for k in range(1, N):
	    data[k] = (rng.normal(scale=4)
	               + phi_long * data[k - 1])
	x = data + 50
	pd.Series(x).describe()

	# Plot the first 100 values in time order
	pd.Series(data[:100]).plot.line(
	    title="Raw data").update_layout(
	    xaxis_title_text="Time order").show()

	# Lag-1 scatter plot with a regression line.
	xk = x[:1000]
	xk1 = x[1:1001]
	X = sm.add_constant(xk)
	model = sm.OLS(xk1, X).fit()
	r = np.corrcoef(xk1, xk)[0, 1]
	print(f"Correlation = r = {r:.2f}")
	# Correlation = r = 0.77

	fig = pd.DataFrame({"x[k]": xk,
	                    "x[k+1]": xk1}
	                   ).plot.scatter(x="x[k]",
	                                  y="x[k+1]")
	fig.update_xaxes(range=[30, 70])
	fig.update_yaxes(range=[30, 70],
	                 scaleanchor="x",
	                 scaleratio=1)
	x_line = np.array([30, 70])
	fig.add_scatter(
	    x=x_line,
	    y=model.params[0] + model.params[1] * x_line,
	    mode="lines",
	    line=dict(color="darkgreen", width=2),
	    showlegend=False,
	)
	fig.add_annotation(
	    x=30, y=30, xanchor="left",
	    text=f"Correlation = r = {round(r, 2)}",
	    showarrow=False,
	    font=dict(color="darkgreen", size=18),
	)
	fig.show()


Two autocorrelated series can appear strongly related
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

The consequences of ignoring the independence assumption can be severe. A well-known case is the
paper by Coen, Gomme and Kendall (*Lagged relationships in economic forecasting*, Journal of the
Royal Statistical Society A, **132**, 133-163, 1969), which reported least squares models that
appeared to forecast the Financial Times share index from lagged economic series such as car
production. Box and Newbold (*Some comments on a paper of Coen, Gomme and Kendall*, same journal,
**134**, 229-240, 1971) showed that the apparently significant relationships were an artifact of
the assumed error structure: each series was strongly autocorrelated, and once that autocorrelation
was modelled, the evidence for a relationship disappeared.

The effect is straightforward to reproduce. Consider two *independent* random walks: each value is
the previous value plus fresh random noise, so each series is strongly autocorrelated, like many
slow-moving process measurements. Regressing one on the other produces what looks like a strong
model:

.. code-block:: python

	import numpy as np
	import statsmodels.api as sm

	rng = np.random.default_rng(7)
	n_steps = 100
	u = np.cumsum(rng.normal(size=n_steps))
	w = np.cumsum(rng.normal(size=n_steps))

	# Regressing one walk on the other gives a high R2 and
	# a very small slope p-value, yet the two series
	# are independent by construction. The Durbin-Watson
	# statistic, far below 2, warns that the residuals
	# are strongly autocorrelated. Printed: R2, the
	# slope's p-value, the Durbin-Watson statistic.
	walks = sm.OLS(w, sm.add_constant(u)).fit()
	dw_walks = sm.stats.durbin_watson(walks.resid)
	print(f"{walks.rsquared:.3f} {walks.pvalues[1]:.0e} {dw_walks:.2f}")
	# 0.585 2e-20 0.10

	# The differenced series recover the fresh noise
	# added at each step, so the independence assumption
	# holds for them. The apparent relationship is gone,
	# and the Durbin-Watson statistic is close to 2.
	diffs = sm.OLS(np.diff(w),
	               sm.add_constant(np.diff(u))).fit()
	dw_diffs = sm.stats.durbin_watson(diffs.resid)
	print(f"{diffs.rsquared:.4f} {diffs.pvalues[1]:.2f} {dw_diffs:.2f}")
	# 0.0003 0.87 2.26

The p-value from the first regression is not interpretable: its derivation assumed independent
errors, and the Durbin-Watson statistic shows that assumption fails here. Differencing the series
is the way to restore independence for a random-walk-like signal. The subsampling approach
:ref:`described in this section <LS-autocorrelation-test>` helps only when the autocorrelation
dies out after a number of lags. For a random walk it does not: every :math:`k^\text{th}` value of a
random walk is again a random walk, so the subsampled series are as strongly autocorrelated as the
original ones.

.. _LS-model-linearity:

Linearity of the model (incorrect model specification)
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Recall that the linear model is just a tool to either learn more about our data, or to make predictions. Many cases of practical interest are from systems where the general theory is either unknown, or too complex, or known to be non-linear.

Certain cases of non-linearity can be dealt with by simple transformations of the raw data: use a **non-linear transformation** of the raw data and then build a *linear model* as usual. An alternative method which fits the non-linear function, using concepts of optimization, by minimizing the sum of squares is called non-linear regression, and is not covered in this book. Again the book by Draper and Smith (Chapter 24, 3rd edition), may be consulted if this topic is of further interest to you. Let's take a look at a few examples.

We saw earlier a case where a square-root transformation of the |y| variable made the residuals more normally distributed. There is in fact a sequence of transformations that can be tried to modify the distribution of a single variable: :math:`x_\text{transformed} \leftarrow x^p_\text{original}`.

	*	When :math:`p` goes from 1 and higher, say 1.5, 1.75, 2.0, *etc*, it compresses small values of :math:`x` and inflates larger values.

	*	When :math:`p` goes down from 1, 0.5 (:math:`\sqrt{x}`), 0.25, -0.5, -1.0 (:math:`1/x`), -1.5, -2.0, *etc*, it compresses large values of :math:`x` and inflates smaller values. These powers need positive values of :math:`x`. A negative :math:`p` also reverses the order of the values, so the largest :math:`x` becomes the smallest; using :math:`-x^p` keeps the order.

	*	The case of :math:`\log(x)` approximates :math:`p=0` in terms of the severity of the transformation.

In other instances we may know from first-principles theory, or some other means, what the expected non-linear relationship is between an |x| and |y| variable.

	*	The logarithm of the vapour pressure of a liquid, :math:`P`, is linearly related to the reciprocal of the absolute temperature, :math:`1/T` with :math:`T` in kelvin (the Clausius-Clapeyron relationship). So fit a linear model, :math:`y = b_0 + b_1x` where :math:`x \leftarrow 1/T` and where :math:`y \leftarrow \log(P)`. The slope coefficient will have a different interpretation and a different set of units as compared to the case when predicting vapour pressure directly from temperature.

	*	If :math:`y = p \times q^x`, then we can take logs and estimate this linear model: :math:`\log(y) = \log(p) + x \log(q)`, which is of the form :math:`y = b_0 + b_1 x`. So the slope coefficient will be an estimate of :math:`\log(q)`.

	*	If :math:`y = \dfrac{1}{p+qx}`, then invert both sides and estimate the model :math:`y = b_0 + b_1 x` where :math:`b_0 \leftarrow p`, :math:`b_1 \leftarrow q` and :math:`y\leftarrow 1/y`.

	*	There are plenty of other examples, some classic cases being the non-linear models that arise during reactor design and biological growth rate models. With some ingenuity (taking logs, inverting the equation), these can often be simplified into linear models.

	*	These transformations also change the error term: the fit minimizes the squared error in :math:`\log(y)` or :math:`1/y`, not in :math:`y`. Check the residuals on the transformed scale for constant variance; if the error has constant variance on the original scale, the non-linear equation is fitted directly, as in the next point.

	*	Some cases cannot be linearized and are best estimated by non-linear least squares methods. However, a make-shift approach which works quite well for simple cases is to perform a grid search. For example imagine the equation to fit is :math:`y = \beta_1\left(1-e^{-\beta_2 x} \right)`, and you are given some data pairs :math:`(x_i, y_i)`. Then for example, create a set of trial values :math:`\beta_1 = [10, 20, 30, 40, 50]` and :math:`\beta_2 = [0.0, 0.2, 0.4, 0.8]`. Build up a grid for each combination of :math:`\beta_1` and :math:`\beta_2` and calculate the sum of squares objective function for each point in the grid. By trial-and-error you can converge to an approximate value of :math:`\beta_1` and :math:`\beta_2` that best fit the data. You can then calculate :math:`S_E`. The confidence interval formulas for a linear model do not apply to :math:`\beta_1` and :math:`\beta_2`, but the grid points whose sum of squares is close to the minimum show roughly how well each parameter is determined.

Before launching into various :index:`transformations` or non-linear least squares models, bear in mind that the linear model may be useful over the region of interest. In the figure we might only be concerned with using the model over the region shown, even though the system under observation is known to behave non-linearly over a wider region of operation.

	.. image:: ../figures/least-squares/nonlinear-linear-region.png
		:align: right
		:width: 900px
		:scale: 50
		:alt: A nonlinear system with an approximately linear subregion highlighted

How can we detect when the linear model is not sufficient anymore?  While a q-q plot might hint at problems, better plots are the same two plots for detecting :ref:`non-constant error variance <LS-non-constant-error-variance>`:

	-	the predicted values of |y| (on the x-axis) against the residuals (y-axis)
	-	the |x| values against the residuals (y-axis)

Here we show both plots for the example just prior (where we used a linear model for a smaller sub-region). The last two plots look the same, because the predicted :math:`\hat{\mathrm{y}}` values, :math:`\hat{\mathrm{y}} = b_0 + b_1 x`, are just a linear transformation of the |x| values.

	.. image:: ../figures/least-squares/nonlinear-detection.png
		:align: left
		:width: 900px
		:scale: 67
		:alt: Residual plots that reveal nonlinearity remaining in the linear model

Transformations are considered successful once the residuals appear to have no more structure in them. Also bear in mind that structure in the residuals might indicate the model is missing an additional explanatory variable (see the section on :ref:`multiple linear regression <LS_multiple_X_MLR>`).

Another type of plot to diagnose non-linearity present in the linear model is called a *component-plus-residual plot* or a *partial-residual plot*. This is an advanced topic not covered here, but well covered in the :ref:`Fox reference <LS_references>`.
