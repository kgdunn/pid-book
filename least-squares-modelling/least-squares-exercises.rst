.. _LS-exercises:

Exercises
=========

.. index::
	pair: exercises; least squares

.. admonition:: Question

	Use the `distillation column data set <https://openmv.net/info/distillation-tower>`_ and choose any two variables, one for |x| and one as |y|. Then fit the following models by least squares in any software package you prefer:

		-	:math:`y_i = b_0 + b_1 x_i`
		-	:math:`y_i = b_0 + b_1 (x_i - \overline{x})` (what does the :math:`b_0` coefficient represent in this case?)
		-	:math:`(y_i - \overline{y}) = b_0 + b_1 (x_i - \overline{x})`

		Prove to yourself that centering the |x| and |y| variables gives the same slope coefficient :math:`b_1`, the same standard error for it, and the same :math:`S_E` and :math:`R^2` in the 3 cases; only the intercept and its standard error change.

.. admonition:: Solution

	Once you have created an ``x`` and ``y`` variable, compare the output from these 3 models, here in
	Python using ``statsmodels``:

	.. code-block:: python

		import pandas as pd
		import statsmodels.api as sm

		distill = pd.read_csv(
		    "https://openmv.net/file/distillation-tower.csv"
		)
		x = distill["TempC2"].values
		y = distill["VapourPressure"].values

		# Model 1: y ~ x
		print(sm.OLS(y, sm.add_constant(x)).fit().summary())

		# Model 2: y ~ (x - mean(x))
		x_mc = x - x.mean()
		print(sm.OLS(y, sm.add_constant(x_mc)).fit().summary())

		# Model 3: (y - mean(y)) ~ (x - mean(x))
		y_mc = y - y.mean()
		print(sm.OLS(y_mc, sm.add_constant(x_mc)).fit().summary())

		# The intercept of model 2 is the average of y
		print(f"{y.mean():.2f}")  # 36.65

	In the second model :math:`b_0` is the average of the :math:`y`-values, 36.65: it is the prediction
	when |x| is at its average.

.. admonition:: Question

	For a :math:`x_{\text{new}}` value and the linear model :math:`y = b_0 + b_1 x` the prediction interval for a new observation :math:`y_\text{new}` is:

		.. math::

			\hat{y}_\text{new} \pm c_t \sqrt{V\{\hat{y}_\text{new}\}}

		where :math:`c_t` is the critical t-value, for example at the 95% confidence level.

	Use the `distillation column data set <https://openmv.net/info/distillation-tower>`_ and with |y| as ``VapourPressure`` (units are kPa) and |x| as ``TempC2`` (units of degrees Fahrenheit) fit a linear model. Calculate the prediction interval for vapour pressure at these 3 temperatures: 430, 480, 520 °F.

.. admonition:: Solution

	The prediction interval is dependent on the value of :math:`x_\text{new}` used to make the prediction. For this model, :math:`S_E = 2.989` kPa, :math:`n=253`,  :math:`\sum_j{(x_j - \overline{x})^2} = 86999.6`, and :math:`\overline{x} = 480.82`.

	.. math::

		\mathcal{V}\left\{\hat{y}_\text{new}\right\} = S_E^2 \left(1 + \dfrac{1}{n} + \dfrac{\left(x_\text{new}-\overline{x}\right)^2}{ \sum_j{(x_j - \overline{x})^2}} \right)

	Calculating this term manually, or with the ``prediction_interval`` method of the ``OLS`` class in Python, gives the 95% prediction interval:

		*	:math:`x_\text{new} = 430` °F: :math:`\hat{y}_\text{new} = 53.49 \pm 5.99`, or [47.50, 59.47]
		*   :math:`x_\text{new} = 480` °F: :math:`\hat{y}_\text{new} = 36.92 \pm 5.90`, or [31.02, 42.82]
		*	:math:`x_\text{new} = 520` °F: :math:`\hat{y}_\text{new} = 23.67 \pm 5.95`, or [17.72, 29.62]

	.. code-block:: python

		import pandas as pd
		from process_improve.regression import OLS

		tower = pd.read_csv(
		    "https://openmv.net/file/distillation-tower.csv"
		)
		model = OLS().fit(tower[["TempC2"]],
		                  tower["VapourPressure"])
		x = tower["TempC2"]
		print(f"S_E = {model.se_:.3f}, n = {model.n_samples_}, "
		      f"Sxx = {((x - x.mean())**2).sum():.1f}, "
		      f"x_bar = {x.mean():.2f}")
		# S_E = 2.989, n = 253, Sxx = 86999.6, x_bar = 480.82

		new_T = [430, 480, 520]
		interval = model.prediction_interval(new_T)
		for T, fit, low, high in zip(new_T, interval.predicted,
		                             interval.lower, interval.upper):
		    print(f"{T} F: {fit:.2f} +/- {high - fit:.2f}, "
		          f"or [{low:.2f}, {high:.2f}]")
		# 430 F: 53.49 +/- 5.99, or [47.50, 59.47]
		# 480 F: 36.92 +/- 5.90, or [31.02, 42.82]
		# 520 F: 23.67 +/- 5.95, or [17.72, 29.62]

	.. image:: ../figures/least-squares/distillation-prediction-interval.png
		:align: center
		:width: 900px
		:scale: 40
		:alt: Distillation data with the least squares fit and prediction intervals

	.. literalinclude:: ../figures/least-squares/distillation-prediction-intervals.py
		:language: python

.. admonition:: Question

	 Refit the distillation model from the previous question with a transformed temperature variable. Use :math:`1/T` instead of the actual temperature.

		-	Does the model fit improve?
		-	Are the residuals more normally distributed with the untransformed or transformed temperature variable?
		-	How do you interpret the slope coefficient for the transformed temperature variable?
		-	Use the model to compute the predicted vapour pressure at a temperature of 480 °F, and also calculate the corresponding prediction interval at that new temperature.

.. admonition:: Solution

	-	Fitting the model with the inverse temperature as the |x|-variable gives the model summary below
		(the code is at the end of this solution). The model fit has improved slightly: the standard error
		is 2.88 kPa, reduced from 2.99 kPa.

		.. code-block:: text

			Call:
			  OLS(fit_intercept=True, na_rm=True, conflevel=0.95)
			  formula: VapourPressure ~ InvTempC2

			Residuals:
			       Min         1Q     Median         3Q        Max
			  -5.35815   -2.27855   -0.08518    1.95057   13.38436

			Coefficients:
			               Estimate  Std. Error   t value    Pr(>|t|)
			(Intercept)  -120.76045     4.60399  -26.22953   7.224e-74 ***
			InvTempC2    75571.30630  2208.63145  34.21635   1.671e-96 ***
			---
			Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1

			Residual standard error: 2.88 on 251 degrees of freedom
			Multiple R-squared:  0.8235,	Adjusted R-squared:  0.8228
			F-statistic: 1171 on 1 and 251 DF, p-value: 1.671e-96

	-	The residuals have roughly the same distribution as before, maybe a little more normal on the left tail, but hardly noticeable.

		.. image:: ../figures/least-squares/distillation-prediction-qqplots.png
			:align: left
			:width: 900px
			:scale: 65
			:alt: Q-q plots of the residuals for the raw and inverse temperature models

	-	The slope coefficient of 75571 has units of ``kPa.°F``, indicating that each one unit *decrease* in temperature results in an *increase* in vapour pressure. Since division is not additive, the change in vapour pressure when decreasing 10 degrees from 430 °F is a different increase to that when temperature is 530 °F. The interpretation of transformed variables in linear models is often a lot harder. The easiest interpretation is to show a plot of 1/T against vapour pressure.

		.. image:: ../figures/least-squares/distillation-prediction-inverted-temperature.png
			:align: right
			:width: 900px
			:scale: 35
			:alt: Vapour pressure plotted against the inverse of temperature

	-	The predicted vapour pressure at 480 °F is 36.68 kPa :math:`\pm 5.68`, or within the range [31.0 to 42.4] with 95% confidence, very similar to the prediction interval from the previous question.

	The code for this solution; ``print(model_inv)`` gives the summary shown above:

	.. code-block:: python

		# `tower` is from the prediction interval solution.
		tower["InvTempC2"] = 1 / tower["TempC2"]
		model_inv = OLS().fit(tower[["InvTempC2"]],
		                      tower["VapourPressure"])
		print(model_inv)
		# (Intercept)  -120.76045     4.60399  -26.22953   7.224e-74 ***
		# InvTempC2    75571.30630  2208.63145  34.21635   1.671e-96 ***

		interval = model_inv.prediction_interval(1 / 480)
		fit = interval.predicted[0]
		low, high = interval.lower[0], interval.upper[0]
		print(f"S_E = {model_inv.se_:.2f}; at 480 F: "
		      f"{fit:.2f} +/- {high - fit:.2f}, "
		      f"or [{low:.1f}, {high:.1f}]")
		# S_E = 2.88; at 480 F: 36.68 +/- 5.68, or [31.0, 42.4]


.. admonition:: Question

	Again, for the distillation model, use the data from 2000 and 2001 to build the model (the first column in the data set contains the dates). Then use the remaining data to test the model. Use |x| = ``TempC2`` and |y| = ``VapourPressure`` in your model.

		-	Calculate the RMSEP for the testing data. How does it compare to the standard error from the model?
		-	Now draw an :ref:`influence plot <LS-outlier-diagnostics-python>`, to highlight the influential
			observations in the model building data (2000 and 2001). Show your plot with observation labels
			(observation numbers are OK).
		-	Explain how the points you selected are influential on the model?
		-	Remove these influential points, and refit the model on the training data. How has the model's slope and standard error changed?
		-	Recalculate the RMSEP for the testing data; how has it changed?

.. admonition:: Solution

	-	The testing data starts at index 160. The code at the end of this question shows how RMSEP was calculated as 4.18 kPa, as compared to the standard error from the model building data (observations 1 to 159) of 2.679 kPa. This indicates the predictions on totally new data have greater error than those observations used to build the model - an expected result.

	-	The influence plot from the model building data is given below.

		.. image:: ../figures/least-squares/distillation-influence-plot.png
			:alt: An influence plot titled Marker area is proportional to Cook's distance. The studentized residuals, from about -2.5 to 4.7, are plotted against the hat value (leverage), from about 0.006 to 0.061, with one circle for each observation. Dashed horizontal lines lie at -3, -2, 2 and 3, and dashed vertical lines at hat values of about 0.025 and 0.038. Most of the circles are small and lie at hat values below 0.025, with residuals between -2.5 and 1.5. Eight circles are labelled with their observation numbers. Observation 38 has the largest circle, the highest hat value, about 0.061, and the largest residual, about 4.7. Observation 84 has the second largest circle, at a hat value of about 0.044 and a residual of 2.3. Observations 53 and 101 lie at or beyond the second vertical line, with residuals below 2. Observation 93 has a residual of about 3.1 at a low hat value. Observations 25, 39 and 41 have residuals near 2.
			:align: center
			:width: 750px
			:scale: 45

	-	The points considered as influential would be 38 and 84, which have both high leverage and high discrepancy. Points 53 and 101 are also selected, for their leverage and not for their Cook's D: their leverage is about three times the average, though their residuals are moderately sized. The other points marked in red have a Cook's D value as large as that of point 101, however, their leverage is low, so it is unlikely that their removal will change the plot and its interpretation by very much.

	-	The points selected for removal are [38, 53, 84, 101]. The model was rebuilt and the slope coefficient changed from -0.368 to -0.358, while the standard error decreased from 2.679 to 2.455. The confidence interval for the slope has moved, but it has the same width of 0.053 (before: :math:`-0.395 \leq \beta_T \leq - 0.342`, and after: :math:`-0.385 \leq \beta_T \leq -0.332`). The standard error decreased, but removing high-leverage points also reduced the spread of the temperatures, and the two effects cancel in the standard error of the slope.

	-	The RMSEP has reduced from 4.18 kPa to 3.92 kPa, a smallish reduction, given the range of the |y| variable.

	The code for these steps, with the rows numbered from 1:

	.. code-block:: python

		import numpy as np

		rows = tower.set_axis(range(1, len(tower) + 1))
		build = rows.loc[:159]  # 2000 and 2001
		test = rows.loc[160:]   # 2002 onwards
		before = OLS().fit(build[["TempC2"]],
		                   build["VapourPressure"])

		# Leverage (the x-axis of the influence plot) and
		# Cook's D (its circle size), largest Cook's D first:
		influence = pd.DataFrame(
		    {"leverage": before.leverage_,
		     "cooks_D": before.influence_},
		    index=build.index,
		)
		print(influence.nlargest(6, "cooks_D").round(3))
		#      leverage  cooks_D
		# 38      0.061    0.633
		# 84      0.044    0.119
		# 53      0.038    0.057
		# 39      0.022    0.049
		# 25      0.025    0.040
		# 101     0.041    0.037

		kept = build.drop(index=[38, 53, 84, 101])
		after = OLS().fit(kept[["TempC2"]],
		                  kept["VapourPressure"])
		for fitted in (before, after):
		    errors = (test["VapourPressure"]
		              - fitted.predict(test[["TempC2"]]))
		    rmsep = np.sqrt(np.mean(errors**2))
		    low, high = fitted.conf_intervals_[0]
		    print(f"slope {fitted.coefficients_[0]:.3f} "
		          f"[{low:.3f}, {high:.3f}], "
		          f"width {high - low:.3f}, "
		          f"S_E {fitted.se_:.3f}, RMSEP {rmsep:.2f}")
		# slope -0.368 [-0.395, -0.342], width 0.053, S_E 2.679, RMSEP 4.18
		# slope -0.358 [-0.385, -0.332], width 0.053, S_E 2.455, RMSEP 3.92

.. admonition:: Question

	The `Kappa number data set <https://openmv.net/info/kappa-number>`_ was used in an :ref:`earlier question <monitoring-kappa-number-question>` to construct a Shewhart chart. The :ref:`"Mistakes to avoid" <monitoring_mistakes_to_avoid>` section (Process Monitoring), warns that the subgroups for a Shewhart chart must be independent to satisfy the assumptions used to derive the Shewhart limits. If the subgroups are not independent, then it will increase the type I (false alarm) rate.

	This is no different to the independence required for least squares models. Use the autocorrelation tool to determine how far apart the Kappa values must be sampled, before forming subgroups from them, to satisfy the Shewhart chart assumptions. Show your autocorrelation plot and interpret it as well.

.. admonition:: Solution

	The autocorrelation plot shows significant lags up to lag 3, or even 4. So subsampling the vector with every 4th or 5th element should yield samples that are close to independent, and the subgroups are then formed from those samples. The autocorrelation of every 5th observation is inside the band at lag 1, and slightly outside it at lags 2 to 5. You could also use every 6th, 7th, *etc* observation. Using every 30th observation though is not too useful, since it would lead to a long delay before the control chart showed any problems.

	.. image:: ../figures/least-squares/kappa-number-autocorrelation.png
		:alt: Two autocorrelation plots, for lags from 0 to 50, each with a pair of dashed limits close to zero. The upper one, titled Autocorrelation for the Kappa number variable, has values of 1.0 at lag 0, 0.40 at lag 1, 0.28 at lag 2, 0.16 at lag 3 and 0.05 at lag 4; the values rise again to about 0.1 between lags 9 and 15, above the limit. The lower one, titled Autocorrelation after subsampling every 5th value, has a value of 1.0 at lag 0, and at every other lag a value inside or close to the limits, below 0.1.
		:align: center
		:width: 750px
		:scale: 50

	The ACF plot indicates that there is significant reappearance of correlation around lags 9 to 15. This is the correlation seen at lags 2 to 5 of the subsampled series. It is usually related to a recycle stream that reenters a reactor, or to an oscillation in a control loop.

	You can also verify the autocorrelation by plotting scatterplots of the vector against itself. The first plot below shows what an ACF coefficient of 1.0 means, while the second plot shows what it means to use a lag offset of 1 position. The correlation value = :math:`\sqrt{R^2}` is shown on each plot. Compare that value shown to the y-axis of the ACF plots.

	.. image:: ../figures/least-squares/kappa-number-autocorrelation-scatterplots.png
		:alt: Six scatter plots of the Kappa number against itself, with the value at position k on the horizontal axis and the value at position k plus the lag on the vertical axis, each with a trend line. At lag 0 all the points lie on a straight line, r = 1.00. At lags 1 to 5 the points form a round cloud and the trend line becomes flatter: r = 0.40, 0.28, 0.16, 0.05 and -0.01.
		:align: center
		:width: 900px
		:scale: 100

	.. literalinclude:: ../figures/least-squares/kappa-number-autocorrelation.py
	       :language: python

	The scatterplots, and the correlation shown on each, come from this code:

	.. code-block:: python

		import plotly.express as px

		# `kappa` and `np` are from the code above. Plot the
		# vector against itself, offset by 0 to 5 positions.
		for lag in range(6):
		    earlier = kappa[:len(kappa) - lag]
		    later = kappa[lag:]
		    r = np.corrcoef(earlier, later)[0, 1]
		    px.scatter(x=earlier, y=later,
		               title=f"Lag {lag}").show()
		    print(f"Lag {lag}: r = {r:.2f}")
		# Lag 0: r = 1.00
		# Lag 1: r = 0.40
		# Lag 2: r = 0.28
		# Lag 3: r = 0.16
		# Lag 4: r = 0.05
		# Lag 5: r = -0.01

.. admonition:: Question

	You presume the yield from your lab-scale bioreactor, :math:`y`, is a function of reactor temperature, batch duration, impeller speed and reactor type (one with baffles and one without). You have collected these data from various experiments.

	.. tabularcolumns:: |C|p{5em}|C|C|C|

	.. csv-table::
	   :header: Temp = :math:`T` [°C], Duration = :math:`d` [minutes], Speed = :math:`s` [RPM], Baffles = :math:`b` [Yes/No], Yield = :math:`y` [%]
	   :widths: 30, 30, 30, 30, 30

			82,      260,  4300,       No,      51
			90,      260,  3700,       Yes,     30
			88,      260,  4200,       Yes,     40
			86,      260,  3300,       Yes,     28
			80,      260,  4300,       No,      49
			78,      260,  4300,       Yes,     49
			82,      260,  3900,       Yes,     44
			83,      260,  4300,       No,      59
			64,      260,  4300,       No,      60
			73,      260,  4400,       No,      59
			60,      260,  4400,       No,      57
			60,      260,  4400,       No,      62
			101,     260,  4400,       No,      42
			92,      260,  4900,       Yes,     38


	-	Use software to fit a linear model that predicts the yield from these variables (the `data set is available from the website <https://openmv.net/info/bioreactor-yields>`_).
	-	Interpret the meaning of each effect in the model. The confidence interval of each coefficient will be helpful as well. Show plots of each |x| variable in the model against yield. Use a box plot for the baffles indicator variable.
	-	Now calculate the :math:`\mathbf{X}^T\mathbf{X}` and :math:`\mathbf{X}^T\mathbf{y}` matrices; include a column in the :math:`\mathbf{X}` matrix for the intercept. Since you haven't mean centered the data to create these matrices, it would be misleading to try interpret them.
	-	Calculate the least squares model estimates from these two matrices. You should get the same answer here as in the first part of this question.

.. admonition:: Solution

	-	After importing the data, convert the ``baffles`` variable from ``Yes`` and ``No`` to 1 and 0. Then build the model as usual. The computer output below shows the linear model's coefficients.

		.. code-block:: python

			import pandas as pd
			from process_improve.regression import OLS

			bio = pd.read_csv(
			    "https://openmv.net/file/bioreactor-yields.csv"
			)
			# Code the Yes/No baffles column as 1/0:
			bio["baffles"] = (bio["baffles"] == "Yes").astype(int)

			terms = ["speed", "baffles", "temperature"]
			bio_model = OLS().fit(bio[terms], bio["yield"])
			print(bio_model)
			# Residuals:
			#        Min         1Q     Median         3Q        Max
			#   -5.55212   -3.25428   -0.43561    2.29530    8.15190
			#
			# Coefficients:
			#                Estimate  Std. Error   t value    Pr(>|t|)
			# (Intercept)    52.48365    18.42151   2.84904     0.01728 *
			# speed           0.00871     0.00376   2.31855     0.04288 *
			# baffles        -9.09070     3.04881  -2.98172     0.01377 *
			# temperature    -0.47100     0.11924  -3.94992     0.00273 **
			#
			# Residual standard error: 4.651 on 10 degrees of freedom
			# Multiple R-squared:  0.8659, Adjusted R-squared:  0.8256
			# F-statistic: 21.52 on 3 and 10 DF, p-value: 0.0001108

	-	Each coefficient is significant at the 95% level: none of the confidence intervals spans zero. The duration variable must be omitted from the model, because it has no variation. While it might affect the yield, there is no variability in this data set to assess that.

		* :math:`0.00034 \leq b_\text{speed} \leq 0.017`: a 100 rpm increase in impeller speed serves to increase yield by 0.87 percentage points on average, keeping all other variables constant
		* :math:`-15.9 \leq b_\text{baffles} \leq -2.30`: the use of baffles decreases yield, on average, by 9.1 percentage points, keeping all other variables constant
		* :math:`-0.74 \leq b_\text{temp} \leq -0.21`: each one degree increase in temperature lowers yield by 0.47 percentage points on average, keeping all other variables constant
		* We cannot say anything about the effect of batch duration

		The plots are not shown here, they can be drawn with ``px.scatter_matrix(bio)`` to obtain a scatterplot matrix of plots.

	-	For the model :math:`y = b_0  + b_\text{speed}x_\text{speed} + b_\text{baffles}x_\text{baffles} + b_\text{temp}x_\text{temp}` let the coefficient vector be :math:`\mathrm{b} = [b_0, b_\text{speed},  b_\text{baffles}, b_\text{temp}]`, then we can write down the following X matrix to estimate it:

		.. math::

			\mathrm{X} = \begin{bmatrix}
							1 &  4300 & 0 & 82  \\
							1 &  3700 & 1 & 90  \\
							1 &  4200 & 1 & 88  \\
							1 &  3300 & 1 & 86  \\
							1 &  4300 & 0 & 80  \\
							1 &  4300 & 1 & 78  \\
							1 &  3900 & 1 & 82  \\
							1 &  4300 & 0 & 83  \\
							1 &  4300 & 0 & 64  \\
							1 &  4400 & 0 & 73  \\
							1 &  4400 & 0 & 60  \\
							1 &  4400 & 0 & 60  \\
							1 &  4400 & 0 & 101 \\
							1 &  4900 & 1 & 92
						\end{bmatrix}

		The code at the end of this solution builds the above :math:`\mathrm{X}` matrix with ``np.column_stack``. The :math:`\mathrm{X}^T\mathrm{X}` and :math:`\mathrm{X}^T\mathrm{y}` matrices are:

		.. math::

			\mathrm{X}^T\mathrm{X} = \begin{bmatrix}
							14      &   59100      &    6  &  1119 \\
							59100   & 251330000    & 24300 & 4714700 \\
							6       & 24300        & 6     & 516     \\
							1119    & 4714700      & 516   & 91351
						\end{bmatrix}
			\qquad \text{and} \qquad
			\mathrm{X}^T\mathrm{y} = \begin{bmatrix}
							668 \\
							2849600 \\
							229 \\
							52082
						\end{bmatrix}

	-	Using these matrices to solve for :math:`\mathrm{b}`

	 	.. math::

			\mathrm{b} = \left(\mathrm{X}^T\mathrm{X} \right)^{-1}\mathrm{X}^T\mathrm{y} =  \begin{bmatrix} 52.48 \\ 0.00871 \\ -9.09 \\ -0.471 \end{bmatrix}


		This result matches the coefficients of the model in the first part. Note however that most
		software packages will not invert :math:`\mathrm{X}^T\mathrm{X}` directly to compute
		:math:`\mathrm{b}`; instead they use a matrix decomposition, such as the
		`QR decomposition <https://en.wikipedia.org/wiki/QR_decomposition>`_.

		.. code-block:: python

			import numpy as np
			import plotly.express as px

			# Confidence intervals for the three slopes, to 3
			# significant figures (the # keeps a trailing zero)
			intervals = pd.DataFrame(bio_model.conf_intervals_,
			                         index=terms,
			                         columns=["lower", "upper"])
			print(intervals.map("{:#.3g}".format))
			#                 lower   upper
			# speed        0.000340  0.0171
			# baffles         -15.9   -2.30
			# temperature    -0.737  -0.205

			# Show a scatterplot matrix
			px.scatter_matrix(bio).show()

			# The model's coefficients from inv(X'X) X'y
			X = np.column_stack([np.ones(len(bio), dtype=int),
			                     bio[terms]])
			y = bio["yield"].to_numpy()
			XtX = X.T @ X
			Xty = X.T @ y
			print(XtX)
			# [[       14     59100         6      1119]
			#  [    59100 251330000     24300   4714700]
			#  [        6     24300         6       516]
			#  [     1119   4714700       516     91351]]
			print(Xty)
			# [    668 2849600     229   52082]
			b = np.linalg.inv(XtX) @ Xty
			print(f"{b[0]:.2f}, {b[1]:.5f}, {b[2]:.2f}, {b[3]:.3f}")
			# 52.48, 0.00871, -9.09, -0.471

.. admonition:: Question

	In the section on comparing differences between two groups we used, without proof, the fact that:

	.. math::

		\mathcal{V}\left\{\overline{x}_B - \overline{x}_A\right\} = \mathcal{V}\left\{\overline{x}_B\right\} + \mathcal{V}\left\{\overline{x}_A\right\}

	Prove this statement, and clearly explain all steps in your proof.

.. admonition:: Solution

	I don't normally concentrate on proofs in the book, unless they show something interesting, or are used over and over. This short mathematical statement fits both criteria.

	The important point with this proof is that :math:`\overline{x}_A` and :math:`\overline{x}_B` are the variables, not :math:`x`. These variables come from a normal distribution (Central limit theorem), as long as we assume independent sampling: :math:`\overline{x}_A \sim \mathcal{N} \left(\mu; \sigma^2/n_A\right)`, and similarly for :math:`\overline{x}_B`.

	.. math::

		\mathcal{V}\left\{\overline{x}_B - \overline{x}_A\right\}	&= \mathcal{V}\left\{\overline{x}_B + \left(-\overline{x}_A\right) \right\} \\
														&= \mathcal{V}\left\{\overline{x}_B \right\} + 2\text{Cov}\left\{\overline{x}_B, \left(-\overline{x}_A\right)\right\} + \mathcal{V}\left\{-\overline{x}_A \right\} \\
														&= \mathcal{V}\left\{\overline{x}_B \right\} + 0 + \left(-1\right)^2\mathcal{V}\left\{\overline{x}_A \right\} \\
														&= \mathcal{V}\left\{\overline{x}_B\right\} + \mathcal{V}\left\{\overline{x}_A\right\}

	The second line is a result shown earlier. The third line requires that we assume the between-group means :math:`\overline{x}_B` and :math:`\overline{x}_A` are independent, and so they are uncorrelated (their covariance is zero). This was one of the key assumptions when we studied between-group differences; and is one assumption that is often true in many real cases.

.. admonition:: Question

	The production of low density polyethylene is carried out in long, thin pipes at high temperature and pressure (1.5 kilometres long, 50mm in diameter, 500 K, 2500 atmospheres). One quality measurement of the LDPE is its melt index. Laboratory measurements of the melt index can take between 2 to 4 hours. Being able to predict this melt index, in real time, allows for faster adjustment to process upsets, reducing the product's variability. There are many variables that are predictive of the melt index, but in this example we only use a temperature measurement that is measured along the reactor's length.

	These are the data of temperature (K) and melt index (units of melt index are "grams per 10 minutes"), made up for this exercise. A higher temperature gives shorter polymer chains, and so a higher melt index.

	.. Previous table
		======================= ======================
		Temperature = :math:`T` Melt index = :math:`m`
		----------------------- ----------------------
		(Kelvin)       			(g per 10 mins)
		======================= ======================
		     441       			  0.6
		     453       			  3.3
		     461       			  3.3
		     470       			  2.9
		     478       			  3.8
		     481       			  6.4
		     483       			  7.7
		     485       			  6.3
		     499       			  7.0
		     500       			  6.3
		     506       			  5.7
		     516       			  6.4
		======================= ======================

	=============================================  === === === === === === === === === === === ===
	**Temperature** = :math:`T` [Kelvin]           441 453 461 470 478 481 483 485 499 500 506 516
	---------------------------------------------  --- --- --- --- --- --- --- --- --- --- --- ---
	**Melt index** = :math:`m`  [g per 10 mins]    0.6 3.3 3.3 2.9 3.8 6.4 7.7 6.3 7.0 6.3 5.7 6.4
	=============================================  === === === === === === === === === === === ===


	The following calculations have already been performed:

		* Number of samples, :math:`n = 12`
		* Average temperature = :math:`\overline{T} = 481` K
		* Average melt index, :math:`\overline{m} = 4.975` g per 10 minutes.
		* The summed product, :math:`\sum_i{\left(T_i-\overline{T}\right)\left(m_i - \overline{m}\right)} = 422.1`
		* The sum of squares, :math:`\sum_i{\left(T_i-\overline{T}\right)^2} = 5469.0`

	#.	Use this information to build a predictive linear model for melt index from the reactor temperature.
	#.	What is the model's standard error and how do you interpret it in the context of this model?  You might find the following software output helpful, but it is not required to answer the question.

		.. code-block:: text

			Call:
			  OLS(fit_intercept=True, na_rm=True, conflevel=0.95)
			  formula: MeltIndex ~ Temperature

			Residuals:
			       Min         1Q     Median         3Q        Max
			  -1.28112   -1.20355   -0.12997    0.73723    2.57706

			Coefficients:
			               Estimate  Std. Error   t value    Pr(>|t|)
			(Intercept)    --------     8.60936  -3.73524     0.00388
			Temperature    --------     0.01788   4.31734     0.00152

			Residual standard error: 1.322 on 10 degrees of freedom
			Multiple R-squared:  0.6508,	Adjusted R-squared:  0.6159
			F-statistic: 18.64 on 1 and 10 DF, p-value: 0.001519

	#.	Quote a confidence interval for the slope coefficient in the model and describe what it means. Again, you may use the above software output to help answer your question.

.. admonition:: Solution

	#.	The simplest linear predictive model possible is :math:`m = \beta_0 + \beta_1 T + \varepsilon`, predicting the melt index from temperature. Once we find estimates for these coefficients we write: :math:`m = b_0 + b_1 T + e`. And one way to calculate these coefficients is by least squares. The :ref:`least squares solution <LS_eqn_define-2-LS-b0-b1-result>` for a variable :math:`x` used to predict a variable :math:`y` is:

	.. math::

		b_0 &= \overline{\mathrm{y}} - b_1\overline{\mathrm{x}} \\
		b_1 &= \dfrac{ \sum_i{\left(x_i - \overline{\mathrm{x}}\right)\left(y_i - \overline{\mathrm{y}}\right) } }{ \sum_i{\left( x_i - \overline{\mathrm{x}}\right)^2} }

	Using the pre-calculated values, and that in our case :math:`T = x`, and that :math:`m = y`

	.. math::

		b_1 &= \dfrac{ 422.1 }{ 5469.0 } = 0.0772 \frac{\text{g per 10 minutes}}{K}\\
		b_0 &= 4.975 - 0.0772 \times 481 = -32.2 \text{ g per 10 minutes}

	A predictive model of melt flow is: :math:`\hat{m} = -32.2 + 0.0772 \times T`

	#.	The standard error, :math:`S_E` can be read directly from the software output as 1.322 g per 10 minutes. If you like, you could also have calculated it by hand, using the above predictive model, calculating residuals (:math:`e_i = m_i - \hat{m}_i`), from which the standard error is :math:`\sqrt{\dfrac{\sum_i^n{e_i^2}}{n-k}}`, where :math:`n=12` and :math:`k=2` (there are 2 parameters in the model). However I recommend you always use the software output and avoid these tedious hand calculations.

	The interpretation of the standard error for this model is that the approximate prediction error of melt index has a standard deviation of 1.322 grams per 10 minutes (if the residuals are normally distributed).

	#.	The slope coefficient estimate, :math:`b_1` has standard error of 0.01788 (from the software output), or it could be calculated as :math:`S_E^2(b_1) = \dfrac{S_E^2}{\sum_j{\left( T_j - \overline{T} \right)^2}} = \dfrac{1.322^2}{5469.0} = 0.01788^2 = 3.19 \times 10^{-4}`.

	From this we can construct the confidence interval for the actual slope coefficient, :math:`\beta_1`. I have used the 95% confidence level, but you could use any level you prefer. The degrees of freedom to use for the :math:`t`-distribution are :math:`n-k = 12 -2 = 10`.

	.. math::

		\begin{array}{rcccl}
			- c_t                			&\leq& \dfrac{b_1 - \beta_1}{S_E(b_1)} &\leq &  +c_t\\
			b_1 - c_t S_E(b_1)   			&\leq& \beta_1                         &\leq&	b_1 + c_t S_E(b_1) \\
			0.0772 - 2.23 \times 0.01788	&\leq& \beta_1                         &\leq&	0.0772 + 2.23 \times 0.01788 \\
			0.037							&\leq& \beta_1                         &\leq&	0.117
		\end{array}

	You may also have chosen to answer at the 99% confidence level:

	.. math::

		\begin{array}{rcccl}
			b_1 - c_t S_E(b_1)   			&\leq& \beta_1                         &\leq&	b_1 + c_t S_E(b_1) \\
			0.0772 - 3.17 \times 0.01788	&\leq& \beta_1                         &\leq&	0.0772 + 3.17 \times 0.01788 \\
			0.0205							&\leq& \beta_1                         &\leq&	0.134
		\end{array}

	This shows, at which ever confidence level (95% or 99%), the range within which we can expect to find the true slope coefficient. This slope represents the magnitude by which the melt index changes, on average, for a one degree change in temperature. If we plan to manipulate the melt index using temperature, then this range will help us estimate an upper and lower bound for the effort required to adjust the melt index.

.. admonition:: Question

	For a distillation column, it is well known that the column temperature directly influences the purity of the product, and this is used in fact for feedback control, to achieve the desired product purity. Use the `distillation data set <https://openmv.net/info/distillation-tower>`_ , and build a least squares model that predicts ``VapourPressure`` from the temperature measurement, ``TempC2``. Report the following values:

	#.	the slope coefficient, and describe what it means in terms of your objective to control the process with a feedback loop
	#.	the interquartile range and median of the model's residuals
	#.	the model's standard error
	#.	a confidence interval for the slope coefficient, and its interpretation.

	You may use any computer package to build the model and read these values off the computer output.

.. admonition:: Solution

	The solution to this question can be read almost entirely from the summary that the software
	prints for the model. This code, with its output in the comments, was used:

	.. code-block:: python

		import pandas as pd
		from process_improve.regression import OLS

		distillation = pd.read_csv(
		    "https://openmv.net/file/distillation-tower.csv"
		)
		model = OLS().fit(distillation[["TempC2"]],
		                  distillation["VapourPressure"])
		print(model)
		# Residuals:
		#        Min         1Q     Median         3Q        Max
		#   -5.59621   -2.37597    0.06674    2.00212   14.18660
		#
		# Coefficients:
		#                Estimate  Std. Error   t value    Pr(>|t|)
		# (Intercept)   195.96141     4.87669  40.18332  2.519e-111 ***
		# TempC2         -0.33133     0.01013  -32.69239   1.917e-92 ***
		#
		# Residual standard error: 2.989 on 251 degrees of freedom
		# Multiple R-squared:  0.8098, Adjusted R-squared:  0.8091
		# F-statistic: 1069 on 1 and 251 DF, p-value: 1.917e-92

		# The 95% confidence interval for the slope
		low, high = model.conf_intervals_[0]
		print(f"{low:.2f} to {high:.2f}")  # -0.35 to -0.31


	#.	This predictive model allows us to achieve better control of the vapour pressure, because we can predict it from temperature (measured in real-time), rather than wait several hours for the laboratory vapour pressure value. The slope coefficient is -0.331, in units of pressure divided by units of temperature: kPa per °F, with the units used in the earlier questions on this data set. What this means, in terms of feedback control of the vapour pressure is that we must decrease the temperature to raise the vapour pressure. This is important when tuning the feedback control loop in 2 ways: (a) firstly, the sign of the gain in the feedback controller (i.e. negative gain) must be the same as the process gain to achieve a stable feedback loop, (b) the magnitude of the slope provides an estimate of how sensitive the vapour pressure is to temperature. For example: do we have to add a large amount of energy into the distillation column to achieve a smallish reduction in vapour pressure?  The answer depends on the units.

	#.	These are reported in the above software output: (a) the residual IQR is 2.00 - (-2.38) = 4.38 units of vapour pressure, while (b) the median residual is close to zero, as expected.

	#.	The model's standard error is 2.989 in the output, or around 3.00 units of vapour pressure.

	#.	The slope coefficient's confidence interval can be calculated from its :math:`z`-value = :math:`\dfrac{b_1 - \beta_1}{S_E(b_1)}`; but we require the standard error of the slope coefficient, which is :math:`S_E(b_1) = 0.01013` from the software output. The value for :math:`c_t = 1.969` from the :math:`t`-distribution at the 95% confidence level, with :math:`n-k = 253 - 2 = 251` degrees of freedom (a normal distribution would work equally well in this case).

		.. math::

			\begin{array}{rcccl}
				- c_t                			&\leq& \dfrac{b_1 - \beta_1}{S_E(b_1)} &\leq &  +c_t\\
				-0.33133 - 1.969 \times 0.01013	&\leq& \beta_1                         &\leq&	-0.33133 + 1.969 \times 0.01013 \\
				-0.35							&\leq& \beta_1                         &\leq&	-0.31
			\end{array}

		This shows, at the 95% confidence level, the range within which we can expect to find the true slope coefficient. This range is remarkably narrow; i.e. the process gain is unlikely to change on either extreme. So we can likely design our control loop at the center point, and be sure it will work over the entire range of expected operation.

		If you used 99% confidence levels, the answer should be: :math:`-0.358 \leq \beta_1 \leq -0.305`.

		The accompanying figure shows the least squares line (solid), the 99% confidence interval for the line (dashed) and, though not required for this question, the 99% prediction interval (dotted).

		.. image:: ../figures/least-squares/distillation-least-squares.png
			:alt: A scatter plot of the vapour pressure, in kilopascals, against the tray temperature, from about 420 to 526 degrees Fahrenheit. The pressure decreases as the temperature increases, from about 64 to about 25 kilopascals. A solid line shows the least squares fit, which falls from about 57 to about 22 kilopascals. Two dashed lines close to it show the 99% confidence interval on the line, and two dotted lines, about 8 kilopascals above and below it, show the 99% prediction interval. Most of the points lie between the two dotted lines; one point near 440 degrees lies well above the upper one.
			:align: center
			:width: 750px
			:scale: 60

	I recommended that you reproduce the software's output yourself. The code below calculates these same values.

	.. literalinclude:: ../figures/least-squares/distillation-least-squares.py
	       :language: python

.. admonition:: Question

	.. _bioreactor_LS_question:

	Use the `bioreactor data <https://openmv.net/info/bioreactor-yields>`_, which shows the percentage yield from the reactor when running various experiments where temperature was varied, impeller speed and the presence/absence of baffles were adjusted.

	#.	Build a linear model that uses the reactor temperature to predict the yield. Interpret the slope and intercept term.

	#.	Build a linear model that uses the impeller speed to predict yield. Interpret the slope and intercept term.

	#.	Build a linear model that uses the presence (represent it as 1) or absence (represent it as 0) of baffles to predict yield. Interpret the slope and intercept term.

		*Note*: the ``baffles`` column in the data file holds the text ``Yes`` and ``No``. To convert it
		to 1's and 0's, try this:

		.. code-block:: python

			import pandas as pd

			# Read in the data frame
			bio = pd.read_csv(
			    "https://openmv.net/file/bioreactor-yields.csv"
			)

			# Convert the baffles variable to 0's and 1's
			bio["baffles"] = (bio["baffles"] == "Yes").astype(int)

	#.	Which variable(s) would you change to boost the batch yield, at the lowest cost of implementation?

	#.	Draw a *scatterplot matrix* of the data: a grid of scatter plots, one for each pair of
		variables. One way is ``px.scatter_matrix(bio)`` from ``plotly.express``, where ``bio`` is the
		data frame you loaded with ``pd.read_csv(...)``. Describe how the scatterplot matrix agrees with
		your interpretation of the slopes in parts 1, 2 and 3 of this question.

.. admonition:: Solution

	The code at the end of this solution was used to answer all questions.

	#.
		*	The model is: :math:`\hat{y} = 102.5 - 0.69T`, where :math:`T` is tank temperature.
		*	Intercept = :math:`102.5` % points is the yield when operating at 0 :math:`^\circ \text{C}`. Obviously not a useful interpretation, because data have not been collected in a range that spans, or is even close to 0 :math:`^\circ \text{C}`. It is likely that this bioreactor system won't yield any product under such cold conditions. Further, a yield greater than 100% is not realizable.
		*	Slope = -0.69 :math:`\frac{[\%]}{[^\circ \text{C}]}`, indicating the yield decreases, on average, by about 0.7 units for every degree increase in tank temperature.

	#.
		*	The model is: :math:`\hat{y} = -20.3 + 0.016S`, where :math:`S` is impeller speed.
		*	Intercept = :math:`-20.3` % points is the yield when operating no agitation. Again, obviously not a useful interpretation, because the data have not been collected under these conditions, and yield can't be a negative quantity.
		*	Slope = 0.016 :math:`\frac{[\%]}{[\text{RPM}]}`, indicating the yield increases, on average, by about 1.6 percentage points per 100 RPM increase.

	#.
		*	The model is: :math:`\hat{y} = 54.9 - 16.7B`, where :math:`B` is 1 if baffles are present and :math:`B=0` with no baffles.
		*	Intercept = :math:`54.9` % points yield is the yield when operating with no baffles (it is in fact the average yield of all the rows that have "No" as their baffle value).
		*	Slope = -16.7 %, indicating the presence of baffles decreases the yield, on average, by about 16.7 percentage points.

	#.	This is an open-ended, and case specific. Some factors you would include are:

		*	Remove the baffles, but take into account the cost of doing so. Perhaps it takes a long time (expense) to remove them, especially if the reactor is used to produce other products that do require the baffles.

		*	Operate at lower temperatures. The energy costs of cooling the reactor would factor into this.

		*	Operate at higher speeds and take that cost into account. Notice however there is one observation at 4900 RPM that seems unusual: was that due to the presence of baffles, or due to temperature in that run?  We'll look into this issue with multiple linear regression later on.

		.. note::

			Please note that our calculations above are not the true effect of each of the variables (temperature, speed and baffles) on yield. Each of these models leaves the other two variables out. Because temperature, speed and baffles are correlated with each other in this data set, each slope also carries part of the effect of the omitted variables. See the section on :ref:`interpreting MLR coefficients <MLR_coefficient_interpretation>` to learn how to "control for the effects" of other variables.

	#.	The scatterplot matrix, shown below, agrees with our interpretation. This is an information rich visualization that gives us a feel for the multivariate relationships and really summarizes all the variables well (especially the last row of plots).

		*	The yield-temperature relationship is negative, as expected.
		*	The yield-speed relationship is positive, as expected.
		*	The yield-baffles relationship is negative, as expected.
		*	We can't tell anything about the yield-duration relationship, as it doesn't vary in the data we have (there could/should be a relationship, but we can't tell).

		.. image:: ../figures/least-squares/bioreactor-scatterplot-matrix.png
			:scale: 60
			:width: 900px
			:align: center
			:alt: A scatterplot matrix of five variables of the bioreactor data: temperature, duration, speed, baffles and yield. In the last row, the yield falls as the temperature rises, rises with the speed, and is lower with baffles than without them. The duration is 260 in every run, so its panels show the points on one line.

	.. code-block:: python

		import plotly.express as px
		from process_improve.regression import OLS

		# `bio` is the data frame from the question, with
		# the baffles coded as 0 and 1.
		for x_name in ["temperature", "speed", "baffles"]:
		    print(OLS().fit(bio[[x_name]], bio["yield"]))
		# (Intercept)   102.51972    14.25794   7.19036   1.101e-05 ***
		# temperature    -0.68568     0.17651  -3.88470     0.00217 **
		# (Intercept)   -20.26036    30.34636  -0.66764     0.51700
		# speed           0.01610     0.00716   2.24822     0.04414 *
		# (Intercept)    54.87500     2.61348  20.99688   7.899e-11 ***
		# baffles       -16.70833     3.99216  -4.18528     0.00126 **

		# Scatterplot matrix
		px.scatter_matrix(bio).show()

.. admonition:: Question

	.. _gas_furnace_LS_question:

	Use the `gas furnace data <https://openmv.net/info/gas-furnace>`_ from the website to answer these questions. The data represent a coded gas feed rate to a furnace and the corresponding CO\ :sub:`2` measurement in the outlet gas. The source of the data (Box and Jenkins, series J) codes the gas rate with a negative scale factor, so a larger value in the ``InputGasRate`` column is a lower gas feed rate.

	#.	Make a scatter plot of the data to visualize the relationship between the variables. How would you characterize the relationship?

	#.	Calculate the variance for both variables, the covariance between the two variables, and the correlation between them, :math:`r(x,y)`. Interpret the correlation value; i.e. do you consider this a strong correlation?

	#.	Now calculate a least squares model relating the gas flow rate as the :math:`x` variable to the CO\ :sub:`2` measurement as the :math:`y`-variable. Report the intercept and slope from this model.

	#.	Report the :math:`R^2` from the regression model. Compare the squared value of :math:`r(x,y)` to :math:`R^2`. What do you notice? Now reinterpret what the correlation value means (i.e. compare this interpretation to your answer in part 2).

	#.	**Advanced**: Switch :math:`x` and :math:`y` around and rebuild your least squares model. Compare the new :math:`R^2` to the previous model's :math:`R^2`. Is this result surprising?  How do interpret this?

.. admonition:: Solution

	#.	Relationship: the data are negatively correlated.

		.. image:: ../figures/least-squares/CO2-gas-furnace-raw-data.png
			:alt: A scatter plot of CO2 against the gas flow rate, under the title Scatter plot with smoother, spread, and L/S line. The points slope downwards, from a CO2 of about 55 at a gas flow rate of -2 to about 50 at a gas flow rate of 2. The plot shows the least squares line as a solid line, a LOESS smoother as a dashed line, the spread about the smoother as two dotted lines, and a box plot of each variable beside its axis.
			:scale: 70
			:width: 750px
			:align: center

		The figure shows the least squares line (solid), a LOESS smoother (dashed), the spread about the
		smoother (dotted) and a box plot for each axis.

		This is a great example of an information-rich visualization: packing the maximum amount of information into a small space. This plot answers so many questions we might have about the data.

	#.	The ``cov()`` method of the data frame supplies the variance and covariance, and the ``corr()``
		method gives the correlation.

		*	Variance of input gas flow rate = 1.15 [gas flow units] :math:`^2`
		*	Variance of CO\ :sub:`2` = 10.3 [CO\ :sub:`2` units] :math:`^2`
		*	Covariance between input gas flow and CO\ :sub:`2` = -1.66 [gas flow units][CO\ :sub:`2` units]
		*	Correlation = -0.48, i.e. around -0.5.

		From my experience with data, I personally would interpret this as a reasonably strong correlation. There is reasonably strong linear behaviour in the data cloud shown above, enough of a relationship to say that the CO\ :sub:`2` output decreases at higher values of the coded gas rate. Because the coding reverses the sign, that is an increase in CO\ :sub:`2` at a higher gas feed rate.

	#.	From the model output:

		*	intercept is 53.4 units of CO\ :sub:`2`
		*	slope is -1.45 :math:`\frac{[\text{units of CO}_2]}{[\text{units of gas flow}]}`

	#.
		*	From the model output: :math:`R^2 = 0.2347`
		*	From earlier, the squared correlation is :math:`(-0.484)^2 = 0.2347`, the same value.
		*	Correlation can be interpreted as the square root of the :math:`R^2` value when regressing :math:`y` on :math:`x` (i.e. fitting a linear model to :math:`y` using :math:`x` as the input), with the sign taken from the slope: here :math:`r = -\sqrt{0.2347} = -0.484`.
		*	Most novices would be misled and consider an :math:`R^2` value of 0.23 quite low. But notice that there is a repeatable and consistent negative linear relationship between :math:`x` and :math:`y` in this data.


	#.	This shows the interesting result that when regressing :math:`x` on :math:`y` (instead of the usual regression of :math:`y` on :math:`x`), that we get the same :math:`R^2` value. Note however that the *intercept* and *slope* are different between the two regressions. This symmetry, and what follows from it, is covered in the :ref:`section on the two properties of R-squared <LS_R2_two_properties>`.

		This also calls into question the interpretation of the :math:`R^2` value in regression. :math:`R^2` is just the square of the correlation coefficient. The `Wikipedia examples of correlation <https://en.wikipedia.org/wiki/File:Correlation_examples.png>`_ include cases where :math:`r(x,y) = \sqrt{R^2}` is zero, but a strong *relationship* still exists in the data. So we should interpret :math:`R^2` as a measure only of the *linear relationship* between two variables. The correlation is the slope between the two variables once each is scaled to unit variance, so it is on a linear scale in that one sense; it is not a linear measure of how much better the predictions become.

	.. code-block:: python

		import numpy as np
		import pandas as pd
		import plotly.express as px
		from process_improve.regression import OLS
		from scipy.stats import probplot

		gas = pd.read_csv(
		    "https://openmv.net/file/gas-furnace.csv"
		)

		# Scatter plot with a smoother, and a box plot of
		# each variable
		fig = px.scatter(gas, x="InputGasRate", y="CO2",
		                 trendline="lowess",
		                 marginal_x="box", marginal_y="box")
		fig.show()

		# (Co)variance, to 3 significant figures, and
		# correlation
		print(gas.cov().map("{:.3g}".format))
		#              InputGasRate    CO2
		# InputGasRate         1.15  -1.66
		# CO2                 -1.66   10.3
		r = gas["InputGasRate"].corr(gas["CO2"])
		print(f"r = {r:.3f}, r squared = {r**2:.4f}")
		# r = -0.484, r squared = 0.2347

		# Linear model
		gas_model = OLS().fit(gas[["InputGasRate"]], gas["CO2"])
		print(gas_model)
		# (Intercept)     53.42694     0.16333  327.11645   0.000e+00 ***
		# InputGasRate    -1.44605     0.15229  -9.49523   7.968e-19 ***
		# Multiple R-squared:  0.2347, Adjusted R-squared:  0.2321

		# ANOVA values
		y_mean = gas["CO2"].mean()
		RegSS = ((gas_model.fitted_values_ - y_mean) ** 2).sum()
		RSS = (gas_model.residuals_ ** 2).sum()
		TSS = ((gas["CO2"] - y_mean) ** 2).sum()
		mean_square_residual = RSS / gas_model.df_resid_
		print(f"RegSS = {RegSS:.1f}, RSS = {RSS:.1f}, "
		      f"TSS = {TSS:.1f}")
		# RegSS = 709.9, RSS = 2314.9, TSS = 3024.8
		print(f"Mean squares: {mean_square_residual:.2f} and "
		      f"{TSS / (len(gas) - 1):.1f}, "
		      f"S_E = {np.sqrt(mean_square_residual):.1f}")
		# Mean squares: 7.87 and 10.3, S_E = 2.8

		# Test normality of the residuals
		quantiles, ordered = probplot(gas_model.residuals_,
		                              fit=False)
		fig = px.scatter(x=quantiles, y=ordered, trendline="ols",
		                 labels={"x": "Normal quantile",
		                         "y": "Residual"})
		fig.show()

.. admonition:: Question

	.. _thermocouple_LS_question:

	A new type of `thermocouple <https://en.wikipedia.org/wiki/Thermocouple>`_ is being investigated by your company's process control group. These devices produce an *almost* linear voltage  (millivolt) response at different temperatures. In practice though it is used the other way around: use the millivolt reading to predict the temperature. The process of fitting this linear model is called *calibration*.

	#.	Use the following data to calibrate a linear model:

		================= ==== ==== ==== ==== ==== ==== ==== ==== ==== ====
		Temperature [K]   273  293  313  333  353  373  393  413  433  453
		----------------- ---- ---- ---- ---- ---- ---- ---- ---- ---- ----
		Reading [mV]	  0.01 0.12 0.24 0.38 0.51 0.67 0.84 1.01 1.15 1.31
		================= ==== ==== ==== ==== ==== ==== ==== ==== ==== ====

		Show the linear model and provide the predicted temperature when reading 1.00 mV.

	#.	Are you satisfied with this model, based on the coefficient of determination (:math:`R^2`) value?

	#.	What is the model's standard error?  Now, are you satisfied with the model's prediction ability, given that standard thermocouples are accurate to about :math:`\pm 1` to :math:`\pm 2` K?

	#.	What is your (revised) conclusion now about the usefulness of the :math:`R^2` value?

	**Note**: This example explains why we don't use the terminology of *independent* and *dependent* variables in this book. Here the temperature truly is the independent variable, because it causes the voltage difference that we measure. But the voltage reading is the independent variable in the least squares model. The word *independent* is being used in two different senses (its English meaning *vs* its mathematical meaning), and this can be misleading.

.. admonition:: Solution

	#.	The linear model is used to predict temperature given the reading in millivolts. The reason is that in modelling, in general, we specify as :math:`x` the variable(s) we always have available, while :math:`y` is the variable we would like to predict from the :math:`x`.

		The model has the form: :math:`T = b_0 + b_1V`, where :math:`T` is temperature and :math:`V` is the voltage reading. Coefficients in the linear model are:

		.. math::

			T = 278.6 + 135.3 V

		implies that recording an increase in 0.1 mV means, on average, the temperature has increased by 13.5 K in the system.

		The temperature prediction at 1.00 mV would be 413.9 K.

		.. image:: ../figures/least-squares/voltage-linear-model.png
			:alt: A scatter plot of temperature, in kelvin, against voltage, in millivolts, for ten points, with the fitted line and a dashed line at two standard errors on each side of it. The points lie close to the line, which rises from about 280 K at 0 mV to about 455 K at 1.3 mV. A note on the plot gives the standard error as 3.9 K.
			:scale: 38
			:align: center

		The following Python code was used to fit the model and draw the plot.

		.. literalinclude:: ../figures/least-squares/voltage_linear_model.py
			:language: python

		The ``OLS`` class from ``process_improve`` fits the same model, and prints a summary of it:

		.. code-block:: python

			import pandas as pd
			from process_improve.regression import OLS

			thermocouple = pd.DataFrame({
			    "V": [0.01, 0.12, 0.24, 0.38, 0.51,
			          0.67, 0.84, 1.01, 1.15, 1.31],
			    "T": [273, 293, 313, 333, 353,
			          373, 393, 413, 433, 453],
			})
			calibration = OLS().fit(thermocouple[["V"]],
			                        thermocouple["T"])
			print(calibration)
			# Residuals:
			#        Min         1Q     Median         3Q        Max
			#   -6.92724   -2.12117   -0.19543    2.74805    5.42393
			#
			# Coefficients:
			#                Estimate  Std. Error   t value    Pr(>|t|)
			# (Intercept)   278.57426     2.20401  126.39402   1.716e-14 ***
			# V             135.29765     2.92190  46.30462   5.229e-11 ***
			#
			# Residual standard error: 3.916 on 8 degrees of freedom
			# Multiple R-squared:  0.9963, Adjusted R-squared:  0.9958
			# F-statistic: 2144 on 1 and 8 DF, p-value: 5.229e-11

			# The standard error, and the prediction at 1.00 mV
			new = pd.DataFrame({"V": [1.00]})
			print(f"S_E = {calibration.se_:.2f} K, "
			      f"T = {calibration.predict(new)[0]:.1f} K")
			# S_E = 3.92 K, T = 413.9 K

			# The 95% prediction interval at 1.00 mV
			interval = calibration.prediction_interval([1.00])
			half_width = interval.upper[0] - interval.predicted[0]
			print(f"+/- {half_width:.1f} K")  # +/- 9.8 K

	#.	The :math:`R^2` value from this linear fit is :math:`R^2 = 0.996`, which being so close to 1.0, implies the linear relationship in the data is strong (the linear model fits the data very well) - that's all.

		One cannot be satisfied with only an :math:`R^2` value: on its own it does not say whether the model's prediction error is small enough for the purpose.

	#.	The model's standard error is 3.92 K. If we assume the prediction error is normally distributed around the linear fit, this corresponds to one standard deviation. So 95% of our prediction error lies roughly within a range of :math:`\pm 2\times 3.92` or :math:`\pm 7.8` K. These are the dashed red lines drawn on the figure. Please note that with only 10 calibration points this shortcut understates the interval: the 95% prediction interval, which uses the :math:`t`-value for 8 degrees of freedom, is :math:`\pm 9.8` K at 1.00 mV, and it is curved, not parallel to the regression line.

		This prediction ability of :math:`\pm 8` to :math:`\pm 10` K is probably not satisfying for most engineering applications, since we can predict temperatures far more accurately, over the range from 273K to 453K, using off-the-shelf commercial thermocouples.

	#.	The purpose of this question is to mainly point out the misleading nature of :math:`R^2` - this value looks really good: 99.6%, yet it does not say whether the model meets its purpose, which is to predict temperature from the millivolt reading to the accuracy required. :math:`R^2` fixes the standard error only as a fraction of the spread in :math:`y`: the temperatures here span 180 K, so an :math:`R^2` of 0.996 still leaves :math:`S_E = 3.92` K. The standard error, in the units of :math:`y`, is what must be compared with the accuracy required.

	.. sd(T) = 60.5
	.. diff(range(T)) = 180
	.. baseline_ratio = 60/180 = 0.3333
	.. SE = 3.9
	.. model_ratio = 3.9/180 = 0.0216
	.. ratio = 1 - 0.0216/0.3333 = 0.935: seems pretty good


.. admonition:: Question

	#.	Use the linear model you derived in the :ref:`gas furnace question <gas_furnace_LS_question>`, where you used the gas flow rate to predict the CO\ :sub:`2` measurement, and construct the analysis of variance table (ANOVA) for the dataset. Use your ANOVA table to reproduce the residual standard error, :math:`S_E` value, that you get from the software output.

		The ``residuals_`` and ``fitted_values_`` attributes of a fitted ``OLS`` model hold the residuals
		and the predicted values.

	#.	Also for the above linear model, verify whether the residuals are normally distributed.

	#.	Use the linear model you derived in :ref:`the thermocouple question <thermocouple_LS_question>`, where you used the voltage measurement to predict the temperature, and construct the analysis of variance table (ANOVA) for that dataset. Use your ANOVA table to reproduce the residual standard error, :math:`S_E` value, that you get from the software output.

.. admonition:: Solution

	#.	The ANOVA table values were calculated in the code of the :ref:`gas furnace solution <gas_furnace_LS_question>`:

		=================== ========================================= =================== ============== ========================================
		Type of variance    Distance                                  Degrees of freedom  SSQ            Mean square
		=================== ========================================= =================== ============== ========================================
		Regression          :math:`\hat{y}_i - \overline{\mathrm{y}}` :math:`k-1 = 1`     709.9          709.9
		------------------- ----------------------------------------- ------------------- -------------- ----------------------------------------
		Error               :math:`y_i - \hat{y}_i`                   :math:`n-k = 294`   2314.9         7.87
		------------------- ----------------------------------------- ------------------- -------------- ----------------------------------------
		Total               :math:`y_i - \overline{\mathrm{y}}`       :math:`n-1 = 295`   3024.8         10.3
		=================== ========================================= =================== ============== ========================================

		The residual standard error, or just standard error, :math:`S_E = \sqrt{\frac{2314.9}{296-2}} = 2.8` %CO\ :sub:`2`, which agrees with the value in the software output.

	#.	The residuals show no important departure from normality in the q-q plot:

		.. image:: ../figures/least-squares/CO2-gas-furnace-residuals.png
			:alt: A quantile-quantile plot of the studentized residuals against the quantiles of the t-distribution, from -3 to 3, with a straight reference line and a dashed confidence envelope. The points follow the line in the middle and bend away from it a little at both ends, and one point at the upper end lies just outside the envelope.
			:scale: 35
			:width: 900px
			:align: center


		The dashed lines are the confidence envelope at the 95% level. The single point just outside the confidence envelope is not going to have any practical effect on our assumption of normality.

		Read ahead, if required, on the meaning of :ref:`studentized residuals <LS-studentized-residuals>`, which are used on the :math:`y`-axis.

	#.	For the thermocouple data set:

		=================== ========================================= =================== ============== ========================================
		Type of variance    Distance                                  Degrees of freedom  SSQ            Mean square
		=================== ========================================= =================== ============== ========================================
		Regression          :math:`\hat{y}_i - \overline{\mathrm{y}}` :math:`k-1 = 1`     32877          32877
		------------------- ----------------------------------------- ------------------- -------------- ----------------------------------------
		Error               :math:`y_i - \hat{y}_i`                   :math:`n-k = 8`     122.7          15.3
		------------------- ----------------------------------------- ------------------- -------------- ----------------------------------------
		Total               :math:`y_i - \overline{\mathrm{y}}`       :math:`n-1 = 9`     33000          3667
		=================== ========================================= =================== ============== ========================================

		The residual standard error, or just standard error, :math:`S_E = \sqrt{\frac{122.7}{10-2}} = 3.9` K, which agrees with the value in the software output.

.. admonition:: Question

	Use the mature `cheddar cheese data set <https://openmv.net/info/cheddar-cheese>`_ for this question.

	#.	Choose any :math:`x`-variable, either ``Acetic`` acid concentration (already log-transformed), ``H2S`` concentration  (already log-transformed), or ``Lactic`` acid concentration (in original units) and use this to predict the ``Taste`` variable in the data set. The ``Taste`` is a subjective measurement, presumably measured by a panel of tasters.

		Prove that you get the same slope coefficient, the same confidence interval for it, and the same :math:`R^2` and :math:`S_E` whether or not you first mean center the :math:`x` and :math:`y` variables. Only the intercept changes.

	#.	What is the level of correlation between each of the :math:`x`-variables. Also show a scatterplot matrix to learn what this level of correlation looks like visually.

		*	Report your correlations as a :math:`3 \times 3` matrix, where there should be 1.0's on the diagonal, and values between :math:`-1` and :math:`+1` on the off-diagonals.

	#.	Build a linear regression that uses all three :math:`x`-variables to predict :math:`y`.

		-	Report the slope coefficient and confidence interval for each :math:`x`-variable
		-	Report the model's standard error. Has it decreased from the model in part 1?
		-	Report the model's :math:`R^2` value. Has it decreased?

.. admonition:: Solution

	#.	We used the acetic acid variable as :math:`x` and derived the following two models to predict taste, :math:`y`:

		*	No mean centering of :math:`x` and :math:`y`: :math:`y = -61.5 + 15.65x`
		*	With mean centering of :math:`x` and :math:`y`: :math:`y = 0 + 15.65x`

		These results were found from *both* models:

		*	Residual standard error, :math:`S_E` = 13.8 on 28 degrees of freedom
		*	Multiple R-squared, :math:`R^2` = 0.30
		*	Confidence interval for the slope, :math:`b_a` was:  :math:`6.4 \leq b_A \leq 24.9`.

		Please see the code at the end of this question.

		If you had used :math:`x` = ``H2S``, then :math:`S_E = 10.8` and if used :math:`x` = ``Lactic``, then :math:`S_E = 11.8`.

	#.	The visual level of correlation is shown in the first :math:`3 \times 3` plots below, while the relationship of each :math:`x` to :math:`y` is shown in the last row and column:

		.. image:: ../figures/least-squares/cheese-data-correlation.png
			:alt: A scatterplot matrix of the four variables of the cheese data: Acetic, H2S, Lactic and Taste. Every pair of variables has a positive relationship, and in the last row Taste rises with each of the other three variables.
			:width: 900px
			:scale: 50
			:align: left

		The numeric values for the correlation between the :math:`x`-variables are:

		.. math::

			\begin{bmatrix} 1.0   & 0.618 & 0.604\\
			    			0.618 & 1.0   & 0.644\\
			                0.604 & 0.644 & 1.0 \end{bmatrix}

		There is about a 60% correlation between each of the :math:`x`-variables in this model, and in each case the correlation is positive.

	#.	A combined linear regression model is :math:`y = -28.9 + 0.31 x_A + 3.92 x_S + 19.7 x_L` where :math:`x_A` is the log of the acetic acid concentration, :math:`x_S` is the log of the hydrogen sulphide concentration and :math:`x_L` is the lactic acid concentration in the cheese. The confidence intervals for each coefficient are:

		*	:math:`-8.9 \leq b_A \leq  9.5`
		*	:math:`1.4 \leq b_S \leq  6.5`
		*	:math:`1.9 \leq b_L \leq  37`

		The :math:`R^2` value is 0.65 in the MLR, compared to the value of 0.30 in the single variable regression. The :math:`R^2` value, computed on the building data, never decreases when adding a new variable to the model, even if that variable has little value to the regression model (yet another caution related to :math:`R^2`).

		The MLR standard error is 10.13 on 26 degrees of freedom, a decrease of about 4 units from the individual regression in part 1; a small decrease given the :math:`y`-variable's range of about 57 units.

		Since each :math:`x`-variable is about 60% correlated with the others, we can loosely interpret this by inferring that *either* ``lactic``, *or* ``acetic`` *or* ``H2S`` could have been used in a single-variable regression. In fact, if you compare :math:`S_E` values for the single-variable regressions, (13.8, 10.8 and 11.8), to the combined regression :math:`S_E` of 10.13, there isn't much of a reduction in the MLR's standard error.

		This interpretation can be quite profitable: it means that we get by with only one :math:`x`-variable to make a reasonable prediction of taste in the future, however, the other two measurements must be consistent. In other words we can pick lactic acid as our predictor of taste (it might be the cheapest of the 3 to measure). But a new cheese with high lactic acid, must also have high levels of ``H2S`` and ``acetic`` acid for this prediction to work. If those two, now unmeasured variables, had low levels, then the predicted taste may not be an accurate reflection of the true cheese's taste!  We say "the correlation structure has been broken" for that new observation.

		*Other, advanced explanations*:

		Correlated :math:`x`-variables are problematic in least squares, because the confidence intervals and slope coefficients are not independent anymore. This leads to the problem we see above: the acetic acid's effect is shown to be insignificant in the MLR, yet it was significant in the single-variable regression!	  Which model do we believe?

		The resolution to this problem is simple: look at the raw data and see how correlated each of the :math:`x`-variables are with each other. One of the shortcomings of least squares is that we must invert :math:`\mathbf{X}'\mathbf{X}`. For strongly correlated variables, more so than in this data set, this matrix is unstable in that small changes in the data lead to large changes in the inversion. What we need is a method that handles correlation.

		One quick, simple, but suboptimal way to deal with correlation is to create a new variable, :math:`x_\text{avg} = 0.33 x_A + 0.33 x_S + 0.33 x_L` that blends the 3 separate pieces of information into an average. An average is usually less noisy than the separate variables that make up the average. Then use this average in a single-variable regression. See the code below for an example. The three variables here are on different scales, so the average is dominated by ``H2S``, which has the largest spread; scaling each variable first gives a more even blend.

	.. literalinclude:: ../figures/least-squares/cheddar-cheese.py
		:language: python

	A Pandas / ``process_improve`` version of the same workflow is given below for reference:

	.. code-block:: python

		import pandas as pd
		from pandas.plotting import scatter_matrix
		from process_improve.regression import OLS

		cheese = pd.read_csv(
		    "https://openmv.net/file/cheddar-cheese.csv"
		)

		# Drop the case identifier; it is not a
		# variable to model with.
		cheese = cheese.drop(columns="Case")

		# Correlation matrix and scatter plot matrix:
		print(cheese.corr().round(3))
		#         Acetic    H2S  Lactic  Taste
		# Acetic   1.000  0.618   0.604  0.550
		# H2S      0.618  1.000   0.644  0.756
		# Lactic   0.604  0.644   1.000  0.703
		# Taste    0.550  0.756   0.703  1.000

		scatter_matrix(
		    cheese,
		    alpha=0.8,
		    marker="s",
		    figsize=(8, 8),
		    diagonal="kde",
		)

		# Single-variable model: predict Taste from
		# acetic acid concentration, first without and
		# then with mean centering of x and y.
		X = cheese[["Acetic"]]
		y = cheese["Taste"]
		for X_fit, y_fit in ((X, y),
		                     (X - X.mean(), y - y.mean())):
		    single = OLS().fit(X_fit, y_fit)
		    low, high = single.conf_intervals_[0]
		    print(
		        f"Intercept = {single.intercept_:.1f}, "
		        f"slope = {single.coefficients_[0]:.2f} "
		        f"[{low:.1f}, {high:.1f}], "
		        f"S_E = {single.se_:.1f}, "
		        f"R^2 = {single.r2_:.2f}"
		    )
		# Intercept = -61.5, slope = 15.65 [6.4, 24.9], S_E = 13.8, R^2 = 0.30
		# Intercept = 0.0, slope = 15.65 [6.4, 24.9], S_E = 13.8, R^2 = 0.30
		print(f"Range of Taste = {y.max() - y.min():.1f}")
		# Range of Taste = 56.5

		# The standard error with each of the other two
		# x-variables:
		for name in ["H2S", "Lactic"]:
		    other = OLS().fit(cheese[[name]], y)
		    print(f"{name}: S_E = {other.se_:.1f}")
		# H2S: S_E = 10.8
		# Lactic: S_E = 11.8

		# Multiple linear regression with all three
		# x-variables:
		X_mlr = cheese[["Acetic", "H2S", "Lactic"]]
		mlr = OLS().fit(X_mlr, y)
		print(mlr)
		# (Intercept)   -28.85436    19.74165  -1.46160     0.15583
		# Acetic          0.31471     4.46390   0.07050     0.94434
		# H2S             3.92036     1.24766   3.14217     0.00416 **
		# Lactic         19.67439     8.64662   2.27539     0.03136 *
		print(mlr.conf_intervals_.round(1))
		# [[-8.9  9.5]
		#  [ 1.4  6.5]
		#  [ 1.9 37.4]]
		print(f"S_E = {mlr.se_:.2f}, R^2 = {mlr.r2_:.2f}")
		# S_E = 10.13, R^2 = 0.65

		# A single x-variable instead: the average of the
		# three x-variables.
		x_avg = X_mlr.mean(axis=1).to_frame("x_avg")
		print(OLS().fit(x_avg, y))
		# (Intercept)   -35.20984     9.24382  -3.80902     0.00070 ***
		# x_avg          13.91383     2.10739   6.60240   3.677e-07 ***

.. admonition:: Question

	The `Kamyr digester data set <https://openmv.net/info/kamyr-digester>`_ comes from a pulp and
	paper plant. Use it to practise the early steps of the data-analysis workflow before fitting
	a least squares model.

	#.	Read the data, drop any non-numeric identifier columns, and produce a histogram of every
		variable. Find two variables with a clearly bimodal distribution, and two that are
		roughly normally distributed.

	#.	For each bimodal variable, plot it in time order. Does the bimodal histogram now make
		sense?

	#.	Find the three columns most strongly positively correlated, and the three most strongly
		negatively correlated, with the outcome variable ``Y-Kappa``. Build a 7-column data frame
		that combines those six predictors with ``Y-Kappa``, and produce a scatter plot matrix
		for that subset only.

	#.	If you needed to *increase* the Kappa number for this process, which variables would you
		change, and in which direction?

.. admonition:: Solution

	The code answers parts 1 to 3:

	.. code-block:: python

		import pandas as pd
		import plotly.express as px

		digester = pd.read_csv(
		    "https://openmv.net/file/kamyr-digester.csv"
		)
		# The first column is a time stamp (day and hour), not
		# a measurement; drop it before any arithmetic. The
		# rows stay in time order.
		digester = digester.drop(columns="Observation")
		digester.columns = digester.columns.str.strip()

		# A histogram per column, one panel each.
		# Adjust nbins to taste:
		px.histogram(digester.melt(), x="value", nbins=30,
		             facet_col="variable", facet_col_wrap=5
		             ).update_xaxes(matches=None).show()

		# Two bimodal variables and two that are roughly normal,
		# in time order, with the histogram on the same y axis
		heaters = ["Lower-HeatT-3", "Upper-HeatT-3"]
		for name in heaters + ["WeakLiquorF", "ChipMoisture-4"]:
		    fig = px.scatter(digester, y=name, marginal_y="histogram",
		                     labels={"index": "Hours from the start"})
		    fig.update_traces(mode="lines", selector={"type": "scatter"})
		    fig.show()

		# The medians of the two bimodal variables in two periods
		print(digester.loc[40:180, heaters].median().tolist())
		# [321.387, 296.514]
		print(digester.loc[210:, heaters].median().tolist())
		# [330.348, 305.116]

		# Correlation matrix.
		# Sort by the column we care about,
		# from most negative to most positive:
		correlations = digester.corr()["Y-Kappa"]
		correlations.sort_values()

		# Pick the 3 strongest positive and 3
		# strongest negative correlations, then
		# build a 7-column subset:
		positives = (
		    correlations.drop("Y-Kappa")
		    .sort_values(ascending=False)
		    .head(3)
		    .index.tolist()
		)
		negatives = (
		    correlations.drop("Y-Kappa")
		    .sort_values()
		    .head(3)
		    .index.tolist()
		)
		subset = digester[positives + negatives + ["Y-Kappa"]]
		for name in positives + negatives:
		    print(f"{name}: {correlations[name]:.2f}")
		# ChipLevel4: 0.42
		# T-Top-Chips-4: 0.31
		# BlackFlow-2: 0.20
		# SteamHeatF-3: -0.53
		# WhiteFlow-4: -0.52
		# SteamFlow-4: -0.52

		from pandas.plotting import scatter_matrix
		scatter_matrix(subset, alpha=0.4,
		               figsize=(12, 12), diagonal="kde")

	.. image:: ../figures/least-squares/kamyr-digester-time-and-histogram.png
		:align: center
		:width: 700px
		:alt: Four rows, one per variable. Each row has the variable in time order over 301 hours, and at its right end a histogram on its side, on the same vertical axis. The lower and the upper heating temperature are high for about 30 hours, low until about hour 185, and high again until the end, and their histograms have two separate peaks at those two levels. The weak liquor flow and the chip moisture vary around one level, and their histograms have one broad peak.

	For part 1, ``Lower-HeatT-3`` and ``Upper-HeatT-3`` each have two clear peaks, while
	``WeakLiquorF`` and ``ChipMoisture-4`` are roughly normal.

	For part 2, the time order explains the two peaks. The rows are one hour apart, and both
	temperatures are low from about hour 35 to hour 185, and high before and after that. Each peak is
	a period of operation, so the mean of such a variable falls between the peaks, at a temperature
	where the digester seldom ran.

	For part 4, these correlations suggest raising the three positively correlated variables and
	lowering the three negatively correlated ones to increase the Kappa number. They are correlations
	in routine operating data, though: they show which variables move with the Kappa number, not that
	changing one of them will change it.

.. admonition:: Question

	In this question we will revisit the `bioreactor yield <https://openmv.net/info/bioreactor-yields>`_ data set and fit a linear model with all :math:`x`-variables to predict the yield. (This data was also used :ref:`in a previous question <bioreactor_LS_question>`.)

	#.	Provide the interpretation for each coefficient in the model, and also comment on each one's confidence interval when interpreting it.

	#.	Compare the 3 slope coefficient values you just calculated, to those from the previous question:

		-	:math:`\hat{y} = 102.5 - 0.69T`, where :math:`T` is tank temperature
		-	:math:`\hat{y} = -20.3 + 0.016S`, where :math:`S` is impeller speed
		-	:math:`\hat{y} = 54.9 - 16.7B`, where :math:`B` is 1 if baffles are present and :math:`B=0` with no baffles

		Explain why your coefficients do not match.

	#.	Are the residuals from the multiple linear regression model normally distributed?

	#.	In this part we are investigating the matrices used to calculate the linear model. For centered data their entries are sums of squares and cross-products, which are :math:`n-1` times the variances and covariances.

		#.	First center the :math:`x`-variables and the :math:`y`-variable that you used in the model.

			*Note*: feel free to use MATLAB, or any other tool to answer this question. In Python,
			subtracting the column means from a data frame mean-centers its columns: ``X - X.mean()``.

		#.	Show your calculated :math:`\mathbf{X}^T\mathbf{X}` and :math:`\mathbf{X}^T\mathbf{y}` matrices from the centered data.

		#.	Explain why the interpretation of the entries in :math:`\mathbf{X}^T\mathbf{y}` matches the results from the full MLR model you calculated in part 1 of this question.

		#.	Calculate :math:`\mathbf{b} =\left(\mathbf{X}^T\mathbf{X}\right)^{-1}\mathbf{X}^T\mathbf{y}` and show that it agrees with the estimates from part 1 (even though the model in part 1 has an intercept term, while your :math:`\mathbf{b}` does not).

	#.	What would be the predicted yield for an experiment run without baffles, at 4000 rpm impeller speed, run at a reactor temperature of 90 °C?

.. admonition:: Solution

	#.	The full linear model that relates bioreactor yield to 3 factors is:

		.. math::

			y = 52.5 - 0.47 x_T + 0.0087 x_S -9.1 x_B

		where :math:`x_T` is the temperature value in °C, :math:`x_S` is the speed in RPM and :math:`x_B` is a coded variable, 0=no baffles and 1=with baffles.

		*	*Temperature effect*: :math:`-0.74 < \beta_T < -0.21`, with :math:`b_T = -0.47` indicates that increasing the temperature by 1 °C will decrease the yield on average by 0.47 units, holding the speed and baffle effects constant. The confidence interval does not span zero, indicating this coefficient is significant. An ad-hoc way I sometimes use to gauge the effect of a variable is to ask what is the effect over the entire range of temperature, :math:`\sim 40 \text{°C}`:

			*	:math:`\Delta y = -0.74 \times 40 = -29.6` % decrease in yield
			*	:math:`\Delta y = -0.21 \times 40 = -8.4` % decrease in yield

			A tighter confidence interval will have these two values even closer, but given the range of the y's in the data cover about 35% units, this temperature effect is important, and will have a noticeable effect at either end of the confidence interval.

		*	*Speed effect*: :math:`0.34 < \beta_S <  17.1` with :math:`b_S = 8.7`, all expressed per 1000 RPM: increasing the impeller speed by 1000 RPM will increase the yield by about 8.7 percentage points, holding the other factors constant. While the confidence interval does not span zero, it is quite wide.

		*	*Baffles effect*: :math:`-15.9 < \beta_B < -2.30` with :math:`b_B = -9.1` indicates the presence of baffles decreases yield on average by 9.1 units, holding the temperature and speed effects constant. The confidence interval does not span zero, indicating this coefficient is significant. It is an important effect to consider when wanting to change yield.

	#.	In the :ref:`previous question <bioreactor_LS_question>` we considered the separate effects:

		-	:math:`\hat{y} = 102.5 - 0.69T`, where :math:`T` is tank temperature
		-	:math:`\hat{y} = -20.3 + 0.016S`, where :math:`S` is impeller speed
		-	:math:`\hat{y} = 54.9 - 16.7B`, where :math:`B` is 1 if baffles are present and :math:`B=0` with no baffles

		The signs of the coefficients from the multiple regression and from the single-variable regressions are in agreement, but not the magnitudes. The problem is that when building the single-variable regression model we place all the other effects into the residuals. For example, a model considering only temperature, but ignoring speed and baffles is essentially saying:

		.. math::

			y &= b_0 + b_T x_T + e \\
			y &= b_0 + b_T x_T + (e' + b_S' x_S + b_B' x_B)

		i.e. we are lumping the effect of speed and baffles which we have omitted from the model, into the residuals, and the part of these effects that the slope does not absorb leaves structure in our residuals.

		Since the objective function for least squares is to minimize the sum of squares of the residuals, the effect of speed and baffles is carried partly by the coefficient we are estimating, the :math:`b_T` coefficient, because those variables are correlated with temperature in this data set. Were they uncorrelated with temperature, :math:`b_T` would not change.

	#.	The residuals from the multiple linear regression model show no important departure from normality in the q-q plot below:

		.. image:: ../figures/least-squares/bioreactor-residuals-qq-plot.png
			:alt: A quantile-quantile plot of the 14 residuals against the quantiles of the normal distribution, with a straight reference line and a dashed confidence envelope. The residuals lie between about -5.5 and 8, close to the line, and all of them are inside the envelope.
			:scale: 50
			:width: 550px
			:align: center

	#.	The :math:`\mathbf{X}^T\mathbf{X}` and :math:`\mathbf{X}^T\mathbf{y}` matrices from the centered data, rounded to 4 significant figures, where the order of the variables is: temperature, speed and then baffles:

		.. math::

			\mathbf{X}^T\mathbf{X} &= \begin{bmatrix}  1911 &  -9079  & 36.43 \\
													 -9079 & 1844000 & -1029 \\
													  36.43&  -1029  &  3.43  \end{bmatrix} \\
			\mathbf{X}^T\mathbf{y} &= \begin{bmatrix} -1310 \\  29690 \\-57.3 \end{bmatrix}

		The entries of :math:`\mathbf{X}^T\mathbf{y}`, which are :math:`n-1` times the covariances, show a negative relationship between temperature and yield (:math:`-1310`), a positive relationship between speed and yield (:math:`29690`) and a negative relationship between baffles and yield (:math:`-57.3`). Unfortunately, covariances are unit-dependent, so we cannot interpret the relative magnitude of these values: i.e. it would be wrong to say that speed has a greater effect than temperature because its covariance magnitude is larger. If we had two :math:`x`-variables with the same units, then we could compare them fairly, but not in this case where all 3 units are different.

		We can calculate

		.. math::

			\mathbf{b}  =\left(\mathbf{X}^T\mathbf{X}\right)^{-1}\mathbf{X}^T\mathbf{y} = \begin{bmatrix} -0.471 \\ 0.0087 \\ -9.1 \end{bmatrix}

		which agrees with the estimates from part 1 (even though the model in part 1 has an intercept term, while we do not estimate an intercept).

	#.	The predicted yield for an experiment run without baffles, at 4000 rpm impeller speed, run at a reactor temperature of 90 °C would be 45%:

		.. math::

			\hat{y} &= 52.5 - 0.47 x_T + 0.0087 x_S -9.1 x_B \\
			\hat{y} &= 52.5 - 0.47 (90) + 0.0087 (4000) - 9.1 (0) = \bf{45.0}

	All the code for this question is given below:

	.. code-block:: python

		import numpy as np
		import pandas as pd
		import plotly.express as px
		from process_improve.regression import OLS
		from scipy.stats import probplot

		bio = pd.read_csv(
		    "https://openmv.net/file/bioreactor-yields.csv"
		)
		bio["baffles"] = (bio["baffles"] == "Yes").astype(int)

		# Model with all three x-variables
		terms = ["temperature", "speed", "baffles"]
		model_all = OLS().fit(bio[terms], bio["yield"])
		print(model_all)
		# (Intercept)    52.48365    18.42151   2.84904     0.01728 *
		# temperature    -0.47100     0.11924  -3.94992     0.00273 **
		# speed           0.00871     0.00376   2.31855     0.04288 *
		# baffles        -9.09070     3.04881  -2.98172     0.01377 *

		# Confidence intervals for the three slopes, to 3
		# significant figures (the # keeps a trailing zero)
		intervals = pd.DataFrame(model_all.conf_intervals_,
		                         index=terms,
		                         columns=["lower", "upper"])
		print(intervals.map("{:#.3g}".format))
		#                 lower   upper
		# temperature    -0.737  -0.205
		# speed        0.000340  0.0171
		# baffles         -15.9   -2.30

		# Residuals normally distributed? No important
		# departure
		quantiles, ordered = probplot(model_all.residuals_,
		                              fit=False)
		fig = px.scatter(x=quantiles, y=ordered, trendline="ols",
		                 labels={"x": "Normal quantile",
		                         "y": "Residual"})
		fig.show()

		# Center the x-variables and the y-variable first
		X = (bio[terms] - bio[terms].mean()).to_numpy()
		y = (bio["yield"] - bio["yield"].mean()).to_numpy()

		# Now calculate the sums of squares and cross-products
		XTX = X.T @ X
		XTy = X.T @ y
		with np.printoptions(precision=2, suppress=True):
		    print(XTX)
		    # [[   1910.93   -9078.57      36.43]
		    #  [  -9078.57 1843571.43   -1028.57]
		    #  [     36.43   -1028.57       3.43]]
		    print(XTy)
		    # [-1310.29 29685.71   -57.29]

		# b agrees with the slopes of `model_all`
		b = np.linalg.inv(XTX) @ XTy
		print(f"{b[0]:.3f}, {b[1]:.4f}, {b[2]:.1f}")
		# -0.471, 0.0087, -9.1

		# No baffles, 4000 rpm and 90 degrees Celsius
		new = pd.DataFrame({"temperature": [90],
		                    "speed": [4000],
		                    "baffles": [0]})
		print(f"Yield = {model_all.predict(new)[0]:.0f}%")
		# Yield = 45%


.. admonition:: Question

	In this question we will use the `LDPE data <https://openmv.net/info/ldpe>`_ which is data from a high-fidelity simulation of a low-density polyethylene reactor. LDPE reactors are very long, thin tubes. In this particular case the tube is divided in 2 zones, since the feed enters at the start of the tube, and some point further down the tube (start of the second zone). There is a temperature profile along the tube, with a certain maximum temperature somewhere along the length. The maximum temperature in zone 1, ``Tmax1`` is reached some fraction ``z1`` along the length; similarly in zone 2 with the ``Tmax2`` and ``z2`` variables.

	We will build a linear model to predict the ``SCB`` variable, the short chain branching (per 1000 carbon atoms) which is an important quality variable for this product. Note that the last 4 rows of data are known to be from abnormal process operation, when the process started to experience a problem. However, we will pretend we didn't know that when building the model, so keep them in for now.

	#.	Use only the following subset of :math:`x`-variables: ``Tmax1``, ``Tmax2``, ``z1`` and ``z2`` and the :math:`y` variable = ``SCB``. Show the relationship between these 5 variables in a scatter plot matrix.

		Use this code to get you started (make sure you understand what it is doing):

		.. code-block:: python

			import pandas as pd

			# The first column of the file holds the row numbers
			LDPE = pd.read_csv("https://openmv.net/file/ldpe.csv",
			                   index_col=0)
			subdata = LDPE[["Tmax1", "Tmax2", "z1", "z2", "SCB"]]

		Using bullet points, describe the nature of relationships between the 5 variables, and particularly the relationship to the :math:`y`-variable.

	#.	Let's start with a linear model between ``z2`` and ``SCB``. We will call this the ``z2`` model. Let's examine its residuals:

		#.	Are the residuals normally distributed?
		#.	What is the standard error of this model?
		#.	Are there any time-based trends in the residuals (the rows in the data are already in time-order)?
		#.	Use any other relevant plots of the predicted values, the residuals, the :math:`x`-variable, and diagnose the problem with this linear model.
		#.	What can be done to fix the problem? (You don't need to implement the fix yet).

	#.	Show a plot of the hat-values (leverage) from the ``z2`` model.

		#.	Add suitable horizontal cut-off lines to your hat-value plot.
		#.	Identify on your plot the observations that have large leverage on the model
		#.	Remove the high-leverage outliers and refit the model. Call this the updated ``z2`` model
		#.	Show the updated hat-values and verify whether the problem has mostly gone away

		*Note*: to rebuild a model without certain points, remove their rows with the ``drop`` method of
		the data frame and fit the model again.

	#.	Plot the Cook's distance, the Studentized residuals and the hat-values against the observation
		number (an influence index plot), for both the ``z2`` model and the updated ``z2`` model.
		Interpret what each plot is showing for the two models.


.. admonition:: Solution

	#.	A scatter plot matrix of the 5 variables is

		.. image:: ../figures/least-squares/ldpe-scatterplot-matrix.png
			:alt: A scatterplot matrix of five variables of the LDPE data: Tmax1, Tmax2, z1, z2 and SCB. Tmax2 and z2 have a strong negative relationship, and four points with a high value of z2 lie apart from the others in every panel that shows z2. Tmax1 and SCB rise together, and z1 and z2 each fall as SCB rises.
			:scale: 50
			:width: 900px
			:align: right

		*	``Tmax1`` and ``z1`` show a strongish negative correlation
		*	``Tmax1`` and ``SCB`` show a strong positive correlation
		*	``Tmax2`` and ``z2`` have a really strong negative correlation, and the 4 outliers are very clearly revealed in almost any plot with ``z2``
		*	``z1`` and ``SCB`` have a negative correlation
		*	``z2`` and ``SCB`` have a negative correlation
		*	``Tmax2`` and ``SCB`` have a positive correlation
		*	Very little relationship appears between ``Tmax1`` and ``Tmax2``, which is expected, given how/where these 2 data variables are recorded.
		*	Similarly for ``z1`` and ``z2``.


	#.	A linear model between ``z2`` and ``SCB``: :math:`\widehat{\text{SCB}} = 32.23 - 10.6 z_2`

		First start with a plot of the raw data with this regression line superimposed:

		.. image:: ../figures/least-squares/ldpe-z2-SCB-raw-data-identify.png
			:alt: A scatter plot of short-chain branching, SCB, against the conversion in zone 2, z2, with the least squares line, which slopes downwards. Most of the 54 points lie at a z2 between 0.57 and 0.60. Several points are circled and labelled with their observation numbers, among them 52, 53 and 54, which lie to the right of the others at a z2 of about 0.605, 0.616 and 0.631.
			:scale: 35
			:width: 900px
			:align: right

		which helps when we look at the q-q plot of the Studentized residuals to see the positive and the negative residuals:

		.. image:: ../figures/least-squares/ldpe-z2-SCB-resids-qqplot.png
			:alt: A quantile-quantile plot of the studentized residuals against the quantiles of the t-distribution, with a straight reference line and a dashed confidence envelope. The points stay inside the envelope, and in both tails they drift a little away from the line.
			:scale: 35
			:width: 900px
			:align: right

		#.	We notice there is no strong evidence of non-normality, however, we can see a trend in the tails on both sides (there are large positive residuals and large negative residuals). The identified points in the two plots help understand which points affect the residual tails.

		#.	This model's standard error is :math:`S_E = 0.115`, which should be compared to the range of the :math:`y`-axis, 0.72 units, to get an idea whether this is large or small, so about 16% of the range. Given that a rough estimate of the prediction interval is :math:`\pm 2 S_E` (the proper interval is wider), or a total range of :math:`4S_E`, this is quite large.


		#.	The residuals in time-order

			.. image:: ../figures/least-squares/ldpe-z2-SCB-raw-resids-in-order.png
				:alt: A plot of the residuals against the observation number, from 1 to 54, joined by a line, with a horizontal line at zero. The residuals vary between about -0.24 and 0.24 without a consistent pattern, and the last four rise steadily.
				:scale: 32
				:width: 900px
				:align: left

			Show no consistent structure, however we do see the short upward trend in the last 4 points. The autocorrelation function (not shown here), shows there is no autocorrelation, i.e. the residuals appear independent.


		#.	Three plots that do show a problem with the linear model:

			*	*Predictions vs residuals*: definite structure in the residuals. We expect to see no structure, but a definite trend, formed by the 4 points is noticeable, as well as a negative correlation at high predicted ``SCB``.

				.. image:: ../figures/least-squares/ldpe-z2-SCB-predictions-vs-residuals.png
					:alt: A scatter plot of the residuals against the predicted SCB, with a horizontal line at zero. Most points have a predicted SCB between 26.0 and 26.2, where the residuals spread from about -0.24 to 0.24. Four points lie at lower predictions, from about 25.57 to 25.94, and their residuals fall steadily from 0.14 to zero.
					:scale: 32
					:width: 900px
					:align: left

			*	:math:`x`-variable vs residuals: definite structure in the residuals, which is similar to the above plot.

			*	Predicted vs measured :math:`y`: we expect to see a strong trend about a 45° line (the solid line). The strong departure from this line indicates there is a problem with the model

				.. image:: ../figures/least-squares/ldpe-z2-SCB-predictions-vs-actual.png
					:alt: A scatter plot of the predicted SCB against the observed SCB, with a 45 degree line. The points are flatter than the line: the predicted values of most points stay between 26.0 and 26.2, while the observed values run from about 25.85 to 26.45.
					:scale: 32
					:width: 900px
					:align: left

		#.	We can consider removing the 4 points that strongly bias the observed *vs* predicted plot above.

	#.	A plot of the hat-values (leverage) from the regression of ``SCB`` on ``z2`` is:

		.. image:: ../figures/least-squares/ldpe-z2-SCB-hat-values.png
			:alt: A plot of the hat value, or leverage, of each of the 54 observations against the observation number, under the title All observations, with horizontal lines at 2 and at 3 times the average hat value. Observations 1 to 50 lie below 0.05. Observation 51 is at 0.05, observation 52 is at 0.11, on the upper line, observation 53 is at 0.21 and observation 54 is at 0.42.
			:scale: 32
			:width: 900px
			:align: left

		with 2 and 3 times the average hat value shown for reference. Points 52, 53 and 54 have leverage that is excessive, confirming what we saw in the previous part of this question.

		Once these points are removed, the model was rebuilt, and this time showed point 51 as an high-leverage outlier. This point was removed and the model rebuilt.

		The hat values from this updated model are:

		.. image:: ../figures/least-squares/ldpe-z2-SCB-hats-again.png
			:alt: A plot of the hat value of each of the 50 remaining observations, under the title After removing observations 51 to 54, with horizontal lines at 2 and at 3 times the average hat value, 0.08 and 0.12. Observation 27 lies just above the upper line, at 0.13, and observations 38 and 41 lie between the two lines, near 0.10. All the other observations lie below 0.08.
			:scale: 32
			:width: 900px
			:align: left

		which is reasonable to stop at, since the problem has mostly gone away. If you keep omitting points, you will likely deplete all the data. At some point, especially when there is no obvious structure in the residuals, it is time to stop interrogating (i.e. investigating) and removing outliers.

		 The updated model has a slightly improved standard error :math:`S_E = 0.109` and the least squares model fit (see the code) appears much more reasonable in the data.

	#.	The influence index plots for the model with all 54 points is shown first, followed by the influence index plot of the model with only the first 50 points. You may ignore the *Bonferroni p-values* panel in these figures.

		.. image:: ../figures/least-squares/ldpe-z2-SCB-iip-before.png
			:alt: An influence index plot of all 54 observations: four panels against the observation number, for Cook's distance, the studentized residuals, the Bonferroni p-values and the hat-values. Observations 51 to 54 are labelled. The hat-values rise from observation 51 to 0.42 at observation 54, and the Cook's distance of observation 54 is close to 1, far above all the others.
			:scale: 50
			:width: 900px
			:align: left

		The increasing leverage, as the abnormal process operation develops is clearly apparent. This leverage is not "bad" (i.e. influential) initially, because it is "in-line" with the regression slope. But observation 54 also has a large residual, and therefore a combined high influence on the model (high Cook's D).

		.. image:: ../figures/least-squares/ldpe-z2-SCB-iip-after.png
			:alt: An influence index plot of the 50 remaining observations, under the title after removing 51 to 54: four panels against the observation number, for Cook's distance, the studentized residuals, the Bonferroni p-values and the hat-values. Observations 27, 38 and 41 are labelled and have the highest hat-values, of which the largest is 0.13. Observation 8 has the largest Cook's distance, 0.26, and the only Bonferroni p-value below 1.
			:scale: 50
			:width: 900px
			:align: left

		The updated model shows point 8 as the most influential observation, due to its moderate leverage
		and large residual: its Cook's distance is 0.26, about three times the rule-of-thumb cut-off value
		of :math:`4/(n-k) = 4/(50-2) = 0.083`. Points 27, 36 and 49 are only marginally above that cut-off.
		However, point 8 does not warrant removal on this evidence alone: its hat value is below twice the
		average, and a point past a rule of thumb is not, on its own, a reason to discard it.

		The other large hat values don't have large Studentized residuals, so they are not influential on the model.

		Notice how the residuals in the updated model are all a little smaller than in the initial model.

	All the code for this question is given here. For parts 1 and 2:

	.. code-block:: python

		import numpy as np
		import pandas as pd
		import plotly.express as px
		import statsmodels.api as sm
		from process_improve.regression import OLS
		from scipy.stats import probplot

		# `subdata` is the data frame from the question.
		px.scatter_matrix(subdata).show()
		print(subdata.corr().round(2))
		#        Tmax1  Tmax2    z1    z2   SCB
		# Tmax1   1.00   0.24 -0.86 -0.20  0.76
		# Tmax2   0.24   1.00 -0.27 -0.92  0.78
		# z1     -0.86  -0.27  1.00  0.20 -0.69
		# z2     -0.20  -0.92  0.20  1.00 -0.70
		# SCB     0.76   0.78 -0.69 -0.70  1.00

		model_z2 = OLS().fit(subdata[["z2"]], subdata["SCB"])
		print(model_z2)
		# (Intercept)    32.22598     0.86431  37.28506   3.397e-39 ***
		# z2            -10.55084     1.48474  -7.10619   3.351e-09 ***

		# The standard error, compared to the range of y
		y_range = subdata["SCB"].max() - subdata["SCB"].min()
		print(f"S_E = {model_z2.se_:.3f}, range = {y_range:.2f}, "
		      f"ratio = {model_z2.se_ / y_range:.0%}")
		# S_E = 0.115, range = 0.72, ratio = 16%

		# Raw data, each point labelled with its row number,
		# and the least squares line
		fig = px.scatter(subdata, x="z2", y="SCB",
		                 text=subdata.index)
		fig.add_scatter(x=subdata["z2"],
		                y=model_z2.fitted_values_,
		                mode="lines", showlegend=False)
		fig.update_traces(textposition="top center")
		fig.show()

		# Residuals normal? Yes, but they have heavy tails
		residuals = model_z2.residuals_
		quantiles, ordered = probplot(residuals, fit=False)
		px.scatter(x=quantiles, y=ordered, trendline="ols",
		           labels={"x": "Normal quantile",
		                   "y": "Residual"}).show()

		# Residuals in time order, and their autocorrelation:
		# no problems detected
		px.line(y=residuals, markers=True,
		        title="Residuals in time order").show()
		px.bar(y=sm.tsa.acf(residuals, nlags=17),
		       title="Autocorrelation of the residuals").show()

		# Predictions vs residuals, and x-variable vs
		# residuals: definite structure in the residuals
		predictions = model_z2.fitted_values_
		px.scatter(x=predictions, y=residuals,
		           title="Predictions vs residuals").show()
		px.scatter(x=subdata["z2"], y=residuals,
		           title="z2 vs residuals").show()

		# Predicted vs measured, with the 45 degree line
		fig = px.scatter(x=subdata["SCB"], y=predictions,
		                 title="Measured vs predicted SCB")
		fig.add_scatter(x=subdata["SCB"], y=subdata["SCB"],
		                mode="lines", showlegend=False)
		fig.show()

	For part 3:

	.. code-block:: python

		# Hat values, with lines at 2 and 3 times their
		# average: for all the data, then without
		# observations 52, 53 and 54, then also without 51.
		for removed in ([], [52, 53, 54], [51, 52, 53, 54]):
		    kept = subdata.drop(index=removed)
		    refit = OLS().fit(kept[["z2"]], kept["SCB"])
		    hat = pd.Series(refit.leverage_, index=kept.index)
		    fig = px.scatter(x=hat.index, y=hat,
		                     labels={"x": "Observation",
		                             "y": "Hat value"})
		    fig.add_hline(y=2 * hat.mean(), line_dash="dash")
		    fig.add_hline(y=3 * hat.mean(), line_dash="dot")
		    fig.show()
		    print(hat[hat > 2 * hat.mean()].round(3).to_dict())
		# {52: 0.107, 53: 0.212, 54: 0.421}
		# {27: 0.107, 38: 0.092, 41: 0.08, 51: 0.175}
		# {27: 0.129, 38: 0.101, 41: 0.097}

		# The last model, without 51 to 54, is the updated
		# z2 model.
		model_z2_updated = refit
		print(f"S_E = {model_z2_updated.se_:.3f}")  # S_E = 0.109

		# Problem in the residuals gone? Yes
		px.scatter(x=model_z2_updated.fitted_values_,
		           y=model_z2_updated.residuals_,
		           title="Predictions vs residuals").show()

		# Does the least squares line fit the data better?
		fig = px.scatter(subdata, x="z2", y="SCB")
		fig.add_scatter(x=kept["z2"],
		                y=model_z2_updated.fitted_values_,
		                mode="lines", showlegend=False)
		fig.show()

	For part 4:

	.. code-block:: python

		from plotly.subplots import make_subplots
		from statsmodels.stats.outliers_influence import (
		    OLSInfluence,
		)

		# Influence index plot: Cook's distance, Studentized
		# residuals and hat values against the observation
		# number, for the z2 model and the updated z2 model.
		for rows, fitted in ((subdata, model_z2),
		                     (kept, model_z2_updated)):
		    studentized = OLSInfluence(
		        sm.OLS(rows["SCB"],
		               sm.add_constant(rows["z2"])).fit()
		    ).resid_studentized_external
		    fig = make_subplots(
		        rows=3, cols=1, shared_xaxes=True,
		        subplot_titles=("Cook's distance",
		                        "Studentized residuals",
		                        "Hat values"),
		    )
		    fig.add_bar(x=rows.index, y=fitted.influence_,
		                row=1, col=1)
		    fig.add_bar(x=rows.index, y=studentized,
		                row=2, col=1)
		    fig.add_bar(x=rows.index, y=fitted.leverage_,
		                row=3, col=1)
		    fig.update_layout(showlegend=False)
		    fig.show()

		# Cook's distances of the updated z2 model that are
		# above the cut-off of 4/(n - k)
		cooks = pd.Series(model_z2_updated.influence_,
		                  index=kept.index)
		cutoff = 4 / (len(kept) - 2)
		print(f"Cut-off = {cutoff:.3f}")  # Cut-off = 0.083
		print(cooks[cooks > cutoff].round(3))
		# 8     0.260
		# 27    0.086
		# 36    0.100
		# 49    0.090

		# All four x-variables in one model (not required
		# for the question)
		print(OLS().fit(subdata[["z1", "z2", "Tmax1", "Tmax2"]],
		                subdata["SCB"]))
		# (Intercept)    -1.03311     2.63327  -0.39233     0.69652
		# z1              3.56193     5.11430   0.69647     0.48943
		# z2             -0.10172     1.14224  -0.08906     0.92940
		# Tmax1           0.05769     0.00513  11.25150   3.480e-15 ***
		# Tmax2           0.03515     0.00433   8.11079   1.294e-10 ***

.. admonition:: Question

	A concrete slump test is used to test for the fluidity, or workability, of concrete. It's a crude, but quick test often used to measure the effect of polymer additives that are mixed with the concrete to improve workability.

	The concrete mixture is prepared with a polymer additive. The mixture is placed in a cone-shaped mold in layers and compacted. The mold is lifted straight up and removed. The height of the mold minus the height of the remaining concrete pile is called the "slump".

	.. image:: ../figures/least-squares/concrete-slump.png
		:alt: Three drawings of the result of a slump test. Each shows the cone-shaped mould as a dashed outline, the pile of concrete that remains after the mould is lifted as a solid outline, and the slump as the vertical distance from the top of the mould to the top of the pile. In the drawing labelled Collapse the pile has spread out and the slump is more than half the height of the mould. In the drawing labelled Shear the top of the pile has slid down one side. In the drawing labelled True slump the pile keeps its shape and the slump is small.
		:width: 900px
		:align: right
		:scale: 60

	Figure `from Wikipedia <https://en.wikipedia.org/wiki/File:Types_of_concrete_slump.jpg>`_

	Your company provides the polymer additive, and you are developing an improved polymer formulation, call it B, that hopefully provides the same slump values as your existing polymer, call it A. Formulation B costs less money than A, but you don't want to upset, or lose, customers by varying the slump value too much.

	The following slump values were recorded over the course of the day:

		==========  ================
		Additive	Slump value [cm]
		==========  ================
		A           5.2
		A           3.3
		B           5.8
		A           4.6
		B           6.3
		A           5.8
		A           4.1
		B           6.0
		B           5.5
		B           4.5
		==========  ================

	You can derive the 95% confidence interval for the true, but unknown, difference between the effect of the two additives:

		.. math::

			\begin{array}{rcccl}
				-c_t &\leq& z	&\leq & +c_t \\
				(\overline{x}_B - \overline{x}_A) - c_t \sqrt{s_P^2 \left(\frac{1}{n_B} + \frac{1}{n_A}\right)}	&\leq& \mu_B - \mu_A	&\leq &  (\overline{x}_B - \overline{x}_A) + c_t \sqrt{s_P^2 \left(\frac{1}{n_B} + \frac{1}{n_A}\right)}\\
				1.02 - 2.306 \sqrt{0.706 \left(\frac{1}{5} + \frac{1}{5}\right)} 	&\leq& \mu_B - \mu_A	&\leq& 1.02 + 2.306 \sqrt{0.706 \left(\frac{1}{5} + \frac{1}{5}\right)} \\
				-0.205	&\leq& \mu_B - \mu_A	&\leq&   2.245
			\end{array}

	Fit a least squares model to the data using an integer variable, :math:`x_A = 0` for additive A, and :math:`x_A = 1` for additive B. The model should include an intercept term also: :math:`y = b_0 + b_A x_A`.

	Show that the 95% confidence interval for :math:`b_A` gives exactly the same lower and upper bounds, as derived above with the traditional approach for tests of differences.

.. admonition:: Solution

	This short piece of code shows the expected result when regressing the slump value onto the binary variable:

	.. code-block:: python

		import pandas as pd
		from process_improve.regression import OLS

		concrete = pd.DataFrame({
		    "additive": list("AABABAABBB"),
		    "slump": [5.2, 3.3, 5.8, 4.6, 6.3,
		              5.8, 4.1, 6.0, 5.5, 4.5],
		})
		# The integer variable: 0 for additive A, 1 for B
		concrete["x_A"] = (concrete["additive"] == "B").astype(int)

		slump_model = OLS().fit(concrete[["x_A"]],
		                        concrete["slump"])
		# Confidence interval for the intercept, then the slope
		print(slump_model.conf_interval_intercept_.round(3))
		# [3.733 5.467]
		print(slump_model.conf_intervals_.round(3))
		# [[-0.205  2.245]]


	Note that this approach works only if your coding has a one unit difference between the two levels. For example, you can code :math:`A = 17` and :math:`B = 18` and still get the same result. Usually though :math:`A=0` and :math:`B=1` or the :math:`A = 1` and :math:`B = 2` coding is the most natural, but all 3 of these codings would give the same confidence interval (the intercept changes though).

.. admonition:: Question

	Some data were collected from tests where the compressive strength of concrete, :math:`x`, was measured, as well as the intrinsic permeability of the product, :math:`y`. There were 16 data points collected. The mean :math:`x`-value was :math:`\overline{x} = 3.1` and the variance of the :math:`x`-values was 1.52. The average :math:`y`-value was 40.9. The estimated covariance between :math:`x` and :math:`y` was :math:`-5.5`.

	The least squares estimate of the slope and intercept was: :math:`y = 52.1 - 3.6 x`.

	#.	What is the expected permeability when the compressive strength is at 5.8 units?

	#.	Calculate the 95% confidence interval for the slope if the standard error from the model was 4.5 units. Is the slope coefficient statistically significant?

	#.	Provide a rough estimate of the 95% prediction interval when the compressive strength is at 5.8 units (same level as for part 1). What assumptions did you make to provide this estimate?

	#.	Now provide a more accurate, calculated 95% prediction interval for the previous part.

.. admonition:: Solution

	#.	It is :math:`\hat{y} = 52.1 - 3.6(5.8) = 31.22`

	#.	From the definition:

		.. math::

			S_E^2(b_1)	&= \dfrac{S_E^2}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}} \\
						&= \dfrac{4.5^2}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}}

		We need the denominator term, which can be found by back-calculation:

		.. math::

			\mathcal{V}(x) = 1.52 &= \frac{\sum_j{(x_j - \overline{\mathrm{x}})^2}}{n-1} \\
			\sum_j{(x_j - \overline{\mathrm{x}})^2} &= 1.52 \times (16-1) = 22.8

		So the 95% confidence interval for the slope, :math:`b_1`:

		.. math::

			b_1 &\pm c_t S_E(b_1) \\
			-3.6 &\pm 2.14 \sqrt{\dfrac{4.5^2}{22.8}}\\
			-3.6 &\pm 2.02

		where :math:`c_t = 2.14` from the :math:`t`-distribution with :math:`n-k = 16-2` degrees of freedom.

		Since this confidence interval *does not* span zero, we conclude the slope coefficient is statistically significant.

	#.	A rough estimate would be at :math:`\hat{y} \pm 2 S_E`, in other words, :math:`31.2 \pm 9.0`, which is :math:`[22.2, 40.2]`. This assumes the errors are independent and normally distributed with constant variance, and it ignores the uncertainty in :math:`b_0` and :math:`b_1`.

	#.	A more accurate prediction interval is given by :math:`\hat{y}_i \pm c_t \sqrt{V\{\hat{y}_i\}}`, where:

		.. math::

		    V\{\hat{y}_i\} &= S_E^2 \left(1 + \dfrac{1}{n} + \dfrac{(x_i - \overline{\mathrm{x}})^2}{\sum_j{\left( x_j - \overline{\mathrm{x}} \right)^2}}\right)\\
						   &= 4.5^2 \left(1 + \dfrac{1}{16} + \dfrac{(5.8 - 3.1)^2}{22.8}\right)\\
						   &= 27.99

		and represents the variance of the predicted :math:`\hat{y}_i` at the given value of :math:`x_i = 5.8`.

		The prediction interval for this :math:`\hat{y}_i` is :math:`\pm c_t \sqrt{V\{\hat{y}_i\}} = \pm 2.14 \sqrt{27.99} = \pm 11.3`,  a bit larger than the rough estimate above.

.. admonition:: Question

	A simple linear model relating reactor temperature to polymer viscosity is desirable, because measuring viscosity online, in real time is far too costly, and inaccurate. Temperature, on the other hand, is quick and inexpensive. This is the concept of *soft sensors*, also known as *inferential sensors*.

	Data were collected from a rented online viscosity unit and a least squares model built:

	.. math::

		\hat{v} = 858 - 1.29 T

	where the viscosity, :math:`v`, is measured in Pa.s (Pascal seconds) and the temperature is in Kelvin. A reasonably linear trend was observed over the 86 data points collected. Temperature values were taken over the range of normal operation: 430 to 480 K and the raw temperature data had a sample standard deviation of 8.2 K.

	The output from a certain commercial software package was:

	.. code-block:: text

		                    Analysis of Variance
		---------------------------------------------------------
		                                    Sum of           Mean
		Source                   DF        Squares         Square
		Model                     1         9532.7         9532.7
		Error                    84         9963.7          118.6
		Total                    85        19496.4
		Root MSE              XXXXX
		R-Square              XXXXX


	#.	Which is the causal direction: does a change in viscosity cause a change in temperature, or does a change in temperature cause a change in viscosity?

	#.	Calculate the ``Root MSE``, what we have called standard error, :math:`S_E` in this book.

	#.	What is the :math:`R^2` value that would have been reported in the above output?

	#.	What is the interpretation of the slope coefficient, -1.29, and what are its units?

	#.	What is the viscosity prediction at 430K?  And at 480K?

	#.	In the future you plan to use this model to adjust temperature, in order to meet a certain viscosity target. To do that you must be sure the change in temperature will lead to the desired change in viscosity.

	 	What is the 95% confidence interval for the slope coefficient, *and interpret* this confidence interval in the context of how you plan to use this model.

	#.	The standard error features prominently in all derivations related to least squares. Provide an interpretation of it and be specific in any assumption(s) you require to make this interpretation.

.. admonition:: Solution

	#.	The causal direction is that a change in temperature causes a change in viscosity.

	#.	The ``Root MSE``  :math:`= S_E = \displaystyle \sqrt{\frac{\sum{e_i^2}}{n-k}} = \sqrt{\frac{\displaystyle 9963.7}{84}} = \bf{10.9}` Pa.s.

	#.	:math:`R^2 = \displaystyle \frac{\text{RegSS}}{\text{TSS}} = \frac{9532.7}{19496.4} = \bf{0.49}`

	#.	The slope coefficient is :math:`-1.29 \frac{\text{Pa.s}}{\text{}K}` and implies that the viscosity is expected to decrease by 1.29 Pa.s for every one degree increase in temperature.

	#.	The viscosity prediction at 430K is :math:`858 - 1.29 \times 430 = \bf{303.3}` Pa.s and is :math:`\bf{238.8}` Pa.s at 480 K.

	#.	The confidence interval is

		.. math::

			b_1   & \pm c_t S_E(b_1)\\
			-1.29 & \pm 1.99\displaystyle \sqrt{\frac{S_E^2}{\sum_{j}{\left(x_j - \overline{x}\right)^2}}} \\
			-1.29 & \pm 1.99\sqrt{\frac{118.6}{5715}}\\
			-1.29 & \pm 0.29

		where the raw temperature data had a sample *standard deviation* of 8.2 K, so :math:`\displaystyle \sum_j \left(x_j - \overline{x}\right)^2 = 8.2^2 \times (n-1) = 8.2^2 \times 85 = 5715\,\text{K}^2` and :math:`c_t = 1.99`, using :math:`n-k = 84` degrees of freedom at 95% confidence.

		*Interpretation*: the interval, from :math:`-1.58` to :math:`-1.00`, does not include zero, so an increase in temperature lowers the viscosity. The size of that change is known less precisely: for a given change in temperature, the change in viscosity could be about 22% smaller or larger than the slope estimate gives, and the feedback control system must work over that range.

	#.	The standard error, :math:`S_E = 10.9` Pa.s is interpreted as the amount of spread in the residuals. If we also assume the residuals to be normally distributed (easily confirmed with a q-q plot) and independent, then :math:`S_E` is the one-sigma standard deviation for the residuals and we can say 95% of the residuals are expected within a range of :math:`\pm 2 S_E`.

	These calculations, in Python. The first line confirms that the slope agrees with the analysis of
	variance table, because the regression sum of squares equals
	:math:`b_1^2 \sum_j \left(x_j - \overline{x}\right)^2`:

	.. code-block:: python

		import numpy as np
		from scipy.stats import t

		n, RegSS, RSS = 86, 9532.7, 9963.7
		Sxx = 8.2**2 * (n - 1)
		print(f"Sxx = {Sxx:.0f}, slope = {-np.sqrt(RegSS / Sxx):.2f}")
		# Sxx = 5715, slope = -1.29

		S_E = np.sqrt(RSS / (n - 2))
		print(f"S_E = {S_E:.1f}, R2 = {RegSS / (RegSS + RSS):.2f}")
		# S_E = 10.9, R2 = 0.49

		b0, b1 = 858, -1.29
		print(f"{b0 + b1 * 430:.1f} and {b0 + b1 * 480:.1f} Pa.s")
		# 303.3 and 238.8 Pa.s

		c_t = t.ppf(0.975, n - 2)
		half_width = c_t * S_E / np.sqrt(Sxx)
		print(f"c_t = {c_t:.2f}, interval = {b1} +/- {half_width:.2f}, "
		      f"from {b1 - half_width:.2f} to {b1 + half_width:.2f}, "
		      f"or +/- {half_width / abs(b1):.0%}")
		# c_t = 1.99, interval = -1.29 +/- 0.29, from -1.58 to -1.00, or +/- 22%
