.. _DOE-replicate_points:

Assessing significance of main effects and interactions
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. _kg-noise-standard-deviation:

When there are no :index:`replicate points <pair: replicates; experiments>`, then the number of parameters to estimate from a full factorial is :math:`2^k` from the :math:`2^k` observations. There are no degrees of freedom left to estimate the noise standard deviation, the run-to-run scatter of the response when every factor is held fixed. Its estimate is written :math:`S_E`, which the :ref:`least squares section <standard-error-section>` calls the model's standard error. Without :math:`S_E` the main effects and interactions have no standard errors (the estimated standard deviation of each one), and so no confidence intervals.

.. _kg-replicate:

.. _kg-repeat-measurement:

The noise standard deviation can be estimated if replicates are available. A replicate is one run repeated in full: system setup, running the experiment and measuring the result, which is why replicates are onerous. Taking two samples from one actual experiment and measuring :math:`y` twice is not a true replicate. That is only an estimate of the measurement error and analytical error. Other texts also call one complete pass through all the runs of a design a replicate; in this book a replicate is a single run, and a design that is run twice has every run replicated.

Furthermore, there are better ways to spend our experimental budget than replicating every run -- see the section on :ref:`screening designs <DOE-saturated-screening-designs>` later on. Only later in the overall experimental procedure should we run replicate experiments as a verification step and to assess the statistical significance of effects.

.. _kg-statistical-significance:

There are three ways to judge whether a main effect or interaction is significant. The first two need no replicate runs: a Pareto plot ranks the effects, and :ref:`Lenth's method <DOE-lenth-method>`, together with the half-normal plot, adds an objective cutoff to that ranking. The third uses each effect's standard error, and becomes available once replicate runs, center points, or an external estimate of the noise supply some degrees of freedom.

.. _DOE-Pareto-plot:

Pareto plot
^^^^^^^^^^^^^^^^^^^^^^^^^

.. index::
	single: Pareto plot of effects
	see: Pareto plot; Pareto plot of effects

.. _kg-pareto-plot:

.. Note:: The Pareto plot ranks the effects but leaves the cutoff to the eye; the :ref:`next section <DOE-lenth-method>` adds an objective one. It is only meaningful when the factors are centered and scaled, so that the coefficients are directly comparable.


A full factorial with :math:`2^k` experiments has :math:`2^k` parameters to estimate. Once these parameters have been calculated, for example, by using a :ref:`least squares model <DOE-analysis-by-least-squares>`, then plot as shown the absolute value of the model coefficients in sorted order, from largest magnitude to smallest, ignoring the intercept term. Significant coefficients are established by visual judgement -- establishing a visual cutoff by contrasting the small coefficients to the larger ones.

The example below is from a :math:`2^4` full factorial (four factors, sixteen runs): the pilot plant experiment on a filtration rate in :ref:`Montgomery <DOE_references>` (Example 6.2 of the eighth edition), where the results for :math:`y` in standard order were :math:`y = \left[45,71,48,65,68,60,80,65,43,100,45,104,75,86,70,96 \right]`. The code fits the sixteen-parameter model by least squares and plots the sorted magnitudes of the fifteen coefficients, the intercept excluded.

.. code-block:: python

	import itertools
	import numpy as np
	import plotly.graph_objects as go

	# Full 2^4 factorial in standard (Yates) order: factor A alternates fastest.
	levels = [-1, 1]
	design = np.array(list(itertools.product(levels, levels, levels, levels)))[:, ::-1]
	y = np.array([45, 71, 48, 65, 68, 60, 80, 65,
	              43, 100, 45, 104, 75, 86, 70, 96])

	# Build every main effect and interaction column, then fit by least squares.
	names = ["A", "B", "C", "D"]
	factor = {name: design[:, i] for i, name in enumerate(names)}
	terms = {}
	for order in range(1, 5):
	    for combo in itertools.combinations(names, order):
	        column = np.ones(16)
	        for f in combo:
	            column = column * factor[f]
	        terms["".join(combo)] = column

	X = np.column_stack([np.ones(16)] + list(terms.values()))
	b = np.linalg.solve(X.T @ X, X.T @ y)   # the columns of X are orthogonal, so this is exact
	coefficients = dict(zip(terms.keys(), b[1:]))  # drop the intercept

	# Pareto plot: absolute coefficients, largest bar at the top. Colour each bar by the
	# sign of its coefficient, using the colourblind-safe Okabe-Ito pair: orange for a
	# positive coefficient, blue for a negative one.
	ordered = sorted(coefficients, key=lambda name: abs(coefficients[name]))
	orange, blue = "#E69F00", "#0072B2"
	colours = [orange if coefficients[name] > 0 else blue for name in ordered]
	fig = go.Figure(go.Bar(x=[abs(coefficients[name]) for name in ordered],
	                       y=ordered, orientation="h", marker_color=colours))
	# Lenth's two margins of error; the next section shows how to calculate them.
	fig.add_vline(x=3.37, line_dash="dash", annotation_text="ME")
	fig.add_vline(x=6.85, line_dash="dot", annotation_text="SME")
	fig.update_layout(xaxis_title_text="|coefficient|", yaxis_title_text="Term",
	                  showlegend=False)
	fig.show()

.. image:: ../../figures/doe/pareto-plot-full-fraction.png
	:align: left
	:scale: 30
	:width: 900px
	:alt: A Pareto plot of the 15 terms of a two-level factorial in four factors, as horizontal bars of the size of each coefficient. From large to small: A, AC, AD, D and C, between 10.8 and 4.9, and then ten terms below 2.1. AC and four of the small terms are negative. A dashed line at 3.37 marks the margin of error, ME, and a dotted line at 6.85 the simultaneous margin of error, SME. A, AC, AD and D lie beyond both lines, and C lies between them.

Each bar is coloured by the *sign* of its effect: orange for a positive coefficient and blue for a negative one (the colourblind-safe Okabe-Ito pair), so the bar length shows the magnitude while its colour shows the direction. The two dashed and dotted vertical lines in the figure are the Lenth margins of error introduced in the :ref:`next section <DOE-lenth-method>`; they, not the colour, mark where significance begins.

We would interpret that factors **A**, **C** and **D**, as well as the interactions of **AC** and **AD**, have a significant and causal effect on the response variable, :math:`y`. The main effect of **B** on the response :math:`y` is small, at least over the range that **B** was used in the experiment. Factor **B** can be omitted from future experimentation in this region, though it might be necessary to include it again if the system is operated at a very different point.

The reason why we can compare the coefficients this way, which is not normally the case with least squares models, is that we have both centered and scaled the factor variables. If the centering is at typical baseline operation, and the range spanned by each factor is that expected over the typical operating range, then we can fairly compare each coefficient in the bar plot. Each bar represents the influence of that term on :math:`y` for a one-unit change in the factor, that is, a change over half its operating range.

If the factors are not scaled appropriately, then this method will be error prone. The effects themselves are always estimated by least squares; what the Pareto plot adds is a ranking. For :ref:`highly fractionated and saturated designs <DOE-saturated-screening-designs>`, where there are no degrees of freedom for a standard error, the Pareto plot and the Lenth's-method cutoff of the next section are the tools available.


.. _DOE-lenth-method:

Lenth's method and the half-normal plot: an objective cutoff
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. index::
	single: Lenth's method
	pair: half-normal plot; experiments
	single: pseudo standard error

.. _kg-lenth-method:

.. _kg-pseudo-standard-error:

.. _kg-margin-of-error:

.. _kg-simultaneous-margin-of-error:

The Pareto plot ranks the effects but leaves the cutoff to the eye. When the design is unreplicated, so there are no degrees of freedom for a standard error, we can still place an objective cutoff by using the idea of :index:`effect sparsity`: in most systems only a few of the many effects are real, and the rest scatter around zero at the size of the experimental noise. Those many near-zero effects can therefore be used to estimate the noise, and any effect standing well clear of that noise is judged significant.

:index:`Lenth's method <single: Lenth's method>` turns this into a number. Work with the estimated effects, here the model coefficients :math:`c_1, c_2, \ldots, c_m`, excluding the intercept (for a :math:`2^4` factorial :math:`m = 15`). The steps are:

.. math::

	s_0 &= 1.5 \times \text{median}\left(|c_i|\right) \\
	\text{PSE} &= 1.5 \times \text{median}\left\{ |c_i| \;:\; |c_i| < 2.5\, s_0 \right\} \\
	\text{ME}  &= t_{0.975,\, d} \times \text{PSE}, \qquad\qquad d = m/3 \\
	\text{SME} &= t_{\gamma,\, d} \times \text{PSE}, \qquad\qquad \gamma = \left(1 + 0.95^{1/m}\right)/2

The :index:`pseudo standard error` (PSE) is a robust estimate of the standard error of an effect. The first median sets a rough scale, :math:`s_0`; the second median is then taken only over the effects small enough (within :math:`2.5\, s_0`) to be plausibly noise, so that a few large, real effects cannot inflate it. The *margin of error* (ME) is the individual 95% cutoff: an effect whose magnitude exceeds the ME is significant on its own. The *simultaneous margin of error* (SME) allows for testing all :math:`m` effects at once. Its :math:`t`-value is taken at :math:`\gamma`, so that each noise effect stays below the SME with probability :math:`0.95^{1/m}`, and all :math:`m` of them together, were they independent, with probability 0.95. It is the stricter cutoff to use when scanning many effects at once. Lenth's rule sets the degrees of freedom for the :math:`t`-value to :math:`d = m/3`.

Applying this to the :math:`2^4` example above, reusing the ``coefficients`` computed for the Pareto plot:

.. code-block:: python

	import numpy as np
	from scipy import stats

	coeffs = np.array(list(coefficients.values()))
	m = len(coeffs)                                       # 15 coefficients
	abs_c = np.abs(coeffs)
	s0 = 1.5 * np.median(abs_c)
	pse = 1.5 * np.median(abs_c[abs_c < 2.5 * s0])
	d = m / 3
	ME = stats.t.ppf(0.975, d) * pse
	SME = stats.t.ppf((1 + 0.95 ** (1 / m)) / 2, d) * pse
	print(f"PSE = {pse:.2f}, ME = {ME:.2f}, SME = {SME:.2f}")
	# PSE = 1.31, ME = 3.37, SME = 6.85

	print(sorted((k for k in coefficients if abs(coefficients[k]) > ME),
	             key=lambda k: -abs(coefficients[k])))
	# ['A', 'AC', 'AD', 'D', 'C']

The pseudo standard error is :math:`\text{PSE} = 1.31`, so the margin of error is :math:`\text{ME} = 3.37`. Five effects exceed it, **A**, **C**, **D**, **AC** and **AD**, exactly the five the eye picked from the Pareto plot. The simultaneous margin of error is :math:`\text{SME} = 6.85`: **A**, **D**, **AC** and **AD** clear even that stricter bar, while **C** (:math:`|c_C| = 4.9`) sits between the two margins, significant individually but not once we allow for having scanned all fifteen effects.

.. _kg-half-normal-plot:

.. _kg-normal-probability-plot-of-effects:

The :index:`half-normal plot <pair: half-normal plot; experiments>` shows the same judgement graphically, and is one of the effects plots that JMP, Minitab and Stat-Ease offer for two-level designs. Order the effects by absolute value and plot them against the quantiles of the half-normal distribution at the plotting positions :math:`(i - 0.5)/m`. Noise effects fall along a straight line through the origin; the real effects break away to the upper right.
A :index:`normal probability plot of effects <pair: normal probability plot of effects; experiments>`,
which some software draws instead, plots the signed effects against normal quantiles. The real
effects then leave the line of noise effects at both ends, positive ones at the upper right and
negative ones at the lower left. The half-normal plot folds those two ends into one corner.

.. code-block:: python

	import plotly.graph_objects as go

	ordered = sorted(coefficients, key=lambda k: abs(coefficients[k]))
	absv = np.array([abs(coefficients[k]) for k in ordered])
	quantiles = stats.halfnorm.ppf((np.arange(1, m + 1) - 0.5) / m)
	fig = go.Figure(go.Scatter(x=quantiles, y=absv, mode="markers+text",
	                           text=ordered, textposition="top left"))
	fig.update_layout(xaxis_title_text="Half-normal quantile",
	                  yaxis_title_text="|coefficient|", showlegend=False)
	fig.show()

Running the block draws the half-normal plot: the ten noise effects sit on a line through the origin, and **A**, **C**, **D**, **AC** and **AD** stand clear of it.

The same result is available directly from ``process_improve``. Note that ``analyze_experiment`` reports effects as high minus low (twice the model coefficient, the Box, Hunter and Hunter convention), so its ``PSE``, ``ME`` and ``SME`` come out at twice the values above; the significance decision is identical, because both the effects and the cutoff double.

.. code-block:: python

	import pandas as pd
	from process_improve.experiments.analysis import analyze_experiment
	from process_improve.experiments.visualization.plots.registry import create_plot

	frame = pd.DataFrame(design, columns=names)
	frame["y"] = y
	res = analyze_experiment(frame, response_column="y", model="A*B*C*D",
	                         analysis_type=["effects", "lenth_method"])
	lenth = res["lenth_method"]
	print(f"PSE = {lenth['PSE']:.3f}, ME = {lenth['ME']:.3f}, SME = {lenth['SME']:.3f}")
	# PSE = 2.625, ME = 6.748, SME = 13.699

	create_plot("pareto", analysis_results=res).to_plotly()  # Pareto with ME and SME lines
	create_plot("half_normal", analysis_results=res).to_plotly()  # the half-normal plot

The pseudo-standard-error cutoff is from :index:`Lenth <single: Lenth, Russell>` (1989), "`Quick and Easy Analysis of Unreplicated Factorials <https://doi.org/10.1080/00401706.1989.10488595>`_", *Technometrics*, **31**, 469-473. The half-normal plot of effects is due to :index:`Daniel <single: Daniel, Cuthbert>` (1959), "`Use of Half-Normal Plots in Interpreting Factorial Two-Level Experiments <https://doi.org/10.1080/00401706.1959.10489866>`_", *Technometrics*, **1**, 311-341.

.. _kg-conditional-inference-chart:

A :index:`conditional inference chart <pair: conditional inference chart; experiments>` is a further aid for an unreplicated two-level design, beside the Pareto plot and Lenth's method (Bisgaard, "`Conditional inference chart for small unreplicated two-level factorial experiments <https://doi.org/10.1080/08982119808919238>`_", *Quality Engineering*, **11** (2), 267-271, 1998). Each assumed value of the noise standard deviation fixes the standard error of the effects, and the chart draws limits at plus and minus two standard errors for a range of such values. The effect estimates outside the limits at one assumed value would be judged significant there, so the chart shows how the conclusion depends on that value.

Standard errors of the effects, from replicate runs or an external dataset
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. note:: It is often better to spend your experimental budget screening for additional factors rather than replicating experiments.

If every run of the factorial has been replicated once, then the noise standard deviation can be estimated directly:

	-	Let :math:`y_{i,1}` and :math:`y_{i,2}` be the two response values for each of the :math:`i^\text{th}` runs, where :math:`i=1, 2, \ldots, 2^k`.
	-	The mean response for the :math:`i^\text{th}` run is :math:`\overline{y}_i = 0.5\,y_{i,1} + 0.5\,y_{i,2}`.
	-	Denote the difference between them as :math:`d_i = y_{i,2} - y_{i,1}` (the sign does not matter).
	-	Each pair gives a variance estimate on a single degree of freedom, :math:`s_i^2 = \dfrac{(y_{i,1} - \overline{y}_i)^2 + (y_{i,2} - \overline{y}_i)^2}{1} = \dfrac{d_i^2}{2}`.
	-	Pooling these :math:`2^k` single-degree-of-freedom estimates means *averaging* them, giving :math:`\widehat{\sigma}^2 = S_E^2 = \dfrac{1}{2^k}\displaystyle\sum_{i=1}^{2^k}{s_i^2} = \dfrac{1}{2^{k+1}}\displaystyle\sum_{i=1}^{2^k}{d_i^2}`, on :math:`2^k` degrees of freedom.
	-	Each coefficient's ratio :math:`(b_i - \beta_i) / S_E(b_i)`, with :math:`S_E(b_i) = S_E / \sqrt{2^{k+1}}` for these :math:`2^{k+1}` runs, is then :math:`t`-distributed on those :math:`2^k` degrees of freedom, which is what makes the confidence interval and significance test possible.

The noise standard deviation can be estimated in a similar way if each run has more than one replicate. Note that replicating every run is expensive: as discussed in the :ref:`screening designs <DOE-saturated-screening-designs>` section, it is often more productive to spend those extra runs on additional factors than on replicating existing runs.

.. _kg-dispersion-effect:

A factor can change the spread of the response and not only its average. This is called a :index:`dispersion effect <pair: dispersion effect; experiments>`, and with replicated runs it shows as the replicates scattering more at one level of the factor than at the other.

.. _kg-degrees-of-freedom:

If there are more experiments than parameters to be estimated, then we have extra degrees of freedom. Having degrees of freedom implies we can estimate the noise standard deviation, :math:`S_E`. Once :math:`S_E` has been found, we can also calculate the standard error for each model coefficient, and then confidence intervals can be constructed for each main effect and interaction. And because the columns of the model matrix are orthogonal, the estimate of each effect is uncorrelated with the others. This is because the variance-covariance matrix of the estimates is :math:`\mathcal{V}\left(\mathbf{b}\right) = \left(\mathbf{X}^T\mathbf{X}\right)^{-1}S_E^2`, and the off-diagonal elements in :math:`\mathbf{X}^T\mathbf{X}` are zero, so the estimates are uncorrelated. The confidence interval for each coefficient is then :math:`b_i \pm c_t \sqrt{\mathcal{V}(b_i)}`.

.. _kg-standard-error:

For an experiment with :math:`n` runs, and where we have coded our :math:`\mathbf{X}` matrix to contain :math:`-1` and :math:`+1` elements, and when the columns of :math:`\mathbf{X}` are orthogonal, the standard error for coefficient :math:`b_i` is :math:`S_E(b_i) = \sqrt{\mathcal{V}\left(b_i\right)} = \sqrt{\dfrac{S_E^2}{\sum{x_i^2}}}`. Some examples:

	*	A :math:`2^3` factorial in which every run has been replicated (each condition run twice) will have :math:`n=16` runs, so the standard error for each coefficient will be the same, at :math:`S_E(b_i) = \sqrt{\dfrac{S_E^2}{16}} = \dfrac{S_E}{4}`.
	*	.. _kg-center-point:

		.. _kg-se-significance:

		A :math:`2^3` factorial with three additional runs at the center point would have the following least squares representation:

		.. math::

			\mathbf{y} &= \mathbf{X} \mathbf{b} + \mathbf{e}\\
			\begin{bmatrix} y_1\\ y_2\\ y_3 \\ y_4 \\ y_5 \\ y_6 \\ y_7 \\ y_8 \\ y_{c,1} \\ y_{c,2} \\ y_{c,3}\end{bmatrix} &=
			\begin{bmatrix} 1 & A_{-} & B_{-} & C_{-} & A_{-}B_{-} & A_{-}C_{-} & B_{-}C_{-} & A_{-}B_{-}C_{-}\\
							1 & A_{+} & B_{-} & C_{-} & A_{+}B_{-} & A_{+}C_{-} & B_{-}C_{-} & A_{+}B_{-}C_{-}\\
							1 & A_{-} & B_{+} & C_{-} & A_{-}B_{+} & A_{-}C_{-} & B_{+}C_{-} & A_{-}B_{+}C_{-}\\
							1 & A_{+} & B_{+} & C_{-} & A_{+}B_{+} & A_{+}C_{-} & B_{+}C_{-} & A_{+}B_{+}C_{-}\\
							1 & A_{-} & B_{-} & C_{+} & A_{-}B_{-} & A_{-}C_{+} & B_{-}C_{+} & A_{-}B_{-}C_{+}\\
							1 & A_{+} & B_{-} & C_{+} & A_{+}B_{-} & A_{+}C_{+} & B_{-}C_{+} & A_{+}B_{-}C_{+}\\
							1 & A_{-} & B_{+} & C_{+} & A_{-}B_{+} & A_{-}C_{+} & B_{+}C_{+} & A_{-}B_{+}C_{+}\\
							1 & A_{+} & B_{+} & C_{+} & A_{+}B_{+} & A_{+}C_{+} & B_{+}C_{+} & A_{+}B_{+}C_{+}\\
							1 & 0     & 0     & 0     & 0          & 0          & 0          & 0              \\
							1 & 0     & 0     & 0     & 0          & 0          & 0          & 0              \\
							1 & 0     & 0     & 0     & 0          & 0          & 0          & 0
			\end{bmatrix}
			\begin{bmatrix} b_0 \\ b_A \\ b_B \\ b_{C} \\ b_{AB} \\ b_{AC} \\ b_{BC} \\ b_{ABC} \end{bmatrix} +
			\begin{bmatrix} e_1\\ e_2\\ e_3 \\ e_4 \\ e_5 \\ e_6 \\ e_7 \\ e_8 \\ e_{c,1} \\ e_{c,2} \\ e_{c,3} \end{bmatrix}\\

		And substituting in the values, using vector shortcut notation for :math:`\mathbf{y}` and :math:`\mathbf{e}`:

		.. math::

			\mathbf{y} &=
			\begin{bmatrix} 1 & -1 & -1 & -1 & +1 & +1 & +1 & -1\\
							1 & +1 & -1 & -1 & -1 & -1 & +1 & +1\\
							1 & -1 & +1 & -1 & -1 & +1 & -1 & +1\\
							1 & +1 & +1 & -1 & +1 & -1 & -1 & -1\\
							1 & -1 & -1 & +1 & +1 & -1 & -1 & +1\\
							1 & +1 & -1 & +1 & -1 & +1 & -1 & -1\\
							1 & -1 & +1 & +1 & -1 & -1 & +1 & -1\\
							1 & +1 & +1 & +1 & +1 & +1 & +1 & +1\\
							1 &  0 &  0 &  0 &  0 &  0 &  0 &  0\\
							1 &  0 &  0 &  0 &  0 &  0 &  0 &  0\\
							1 &  0 &  0 &  0 &  0 &  0 &  0 &  0
			\end{bmatrix}
			\begin{bmatrix} b_0 \\ b_A \\ b_B \\ b_{C} \\ b_{AB} \\ b_{AC} \\ b_{BC} \\ b_{ABC} \end{bmatrix} + \mathbf{e}

		Note that the center point runs do not change the orthogonality of the columns of :math:`\mathbf{X}` (verify this by writing out and computing the :math:`\mathbf{X}^T\mathbf{X}` matrix and observing that all off-diagonal entries are zeros). However, as we expect after having studied the section on :ref:`least squares modelling <SECTION-least-squares-modelling>`, additional runs decrease the variance of the model parameters, :math:`\mathcal{V}(\mathbf{b})`. In this case, there are :math:`n=2^3+3 = 11` runs and 8 parameters, which leaves 3 residual degrees of freedom. Two of them come from the spread of the three center runs and estimate the noise variance. The third is the difference between the average of the center runs and the average of the eight factorial runs, which is a check for curvature. The model's residual variance, :math:`S_E^2 = \dfrac{\mathbf{e}^T\mathbf{e}}{11 - 8}`, pools all three, so it estimates the noise variance only when there is no curvature; with curvature it is larger than the noise variance. However, the center points do not further reduce the variance of the parameters in :math:`\sqrt{\dfrac{S_E^2}{\sum{x_i^2}}}`, because the denominator is still :math:`2^k` (**except for the intercept term**, whose variance is reduced by the center points).

An external estimate of the noise, such as the standard deviation of earlier runs of the same system at fixed conditions, is used in the same way: its :math:`S_E` goes into the formula for :math:`S_E(b_i)`, and the critical :math:`t`-value takes the degrees of freedom of that external estimate. This assumes the noise during the experiment is the same as when the external data were collected.

Once we obtain :math:`S_E` for our system and calculate the standard error of each coefficient, we can multiply it by the critical :math:`t`-value at the desired confidence level in order to calculate the confidence limit. However, it is customary to just report the standard error next to the coefficients, so that users can apply their own level of confidence. They also need the degrees of freedom of that standard error, because the critical :math:`t`-value depends on them. For example,

	.. math::

		\text{Temperature coefficient}, b_T &= 11.5 \pm 0.707\\
		\text{Catalyst coefficient}, b_K &= 1.1 \pm 0.707

Even though the confidence interval of the temperature effect would be :math:`11.5 - c_t \times 0.707 \leq \beta_T \leq 11.5 + c_t \times 0.707`, it is clear that at the 95% confidence level, the above representation shows the temperature effect is significant, while the catalyst effect is not. This holds for any number of degrees of freedom: :math:`c_t` is 3.18 with the 3 degrees of freedom of the design above, and it falls towards 1.96 only when there are many (2.31 with 8, 2.00 with 60).

Refitting the model after removing nonsignificant effects
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. _kg-refit:

.. _kg-residual-analysis:

After having established which effects are significant, we can exclude the nonsignificant effects and increase the degrees of freedom. (We do not have to recalculate the model parameters -- why?) The residuals will be nonzero now, so we can then estimate the noise standard deviation, :math:`S_E`, and apply all the tools from least squares modelling to assess the residuals. Plots of the residuals in experimental order, against fitted values, q-q plots and all the other assessment tools from earlier are used, as usual.

.. _kg-response-transformation:

A :ref:`fan shape <LS-non-constant-error-variance>` in the residuals against the fitted values,
with the noise growing as the response grows, points to a
:index:`response transformation <pair: response transformation; experiments>`:
fitting the model to a function of the response, such as :math:`\log y`, instead of :math:`y`.
When the noise standard deviation grows in proportion to the response, the log scale makes the
noise variance nearly constant. If the factors also act by scaling the response, their effects
multiply on the original scale and add on the log scale, so the model needs fewer interaction terms.

As an example, consider a :math:`2^4` factorial (16 runs), the process development study of Box, Hunter and Hunter (*Statistics for Experimenters*, 1st edition, Wiley, 1978, Table 10.7), where the response values in standard order were :math:`y = [71, 61, 90, 82, 68, 61, 87, 80, 61, 50, 89, 83, 59, 51, 85, 78]`. Assessing the 15 effects with a Pareto plot, or with :ref:`Lenth's method <DOE-lenth-method>`, identifies **A**, **B**, **D** and **BD** as the significant ones. Now, omitting the nonsignificant effects, there are only five parameters to estimate, including the intercept, so the noise variance is estimated as :math:`S_E^2 = \dfrac{39}{16-5} = 3.55`, with 11 degrees of freedom. The :math:`S_E(b_i)` value for every coefficient, the intercept included, is :math:`\sqrt{\dfrac{S_E^2}{16}} = 0.471`, and the critical :math:`t`-value at the 95% level is ``scipy.stats.t.ppf(0.975, df=11)`` = 2.2. So the confidence intervals can be calculated to confirm that these are indeed significant effects. The same yardstick, :math:`2.2 \times 0.471 = 1.04`, is also exceeded by one of the omitted effects, :math:`b_C = -1.125`.

:factorial:`significance`, the designed-experiments app, opens these 16 runs with their results, fitted with only **A**, **B**, **D** and **BD**.

There is some circular reasoning here: postulate that one or more effects are zero and increase the degrees of freedom by removing those parameters in order to confirm the remaining effects are significant. Some general advice is to first exclude effects that are definitely small, and then retain medium-size effects in the model until you can confirm they are not significant.

.. _DOE-COST-vs-factorial-efficiency:

Variance of estimates from the COST approach versus the factorial approach
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. image:: ../../figures/doe/comparison-of-variances.png
	:align: center
	:scale: 50
	:width: 900px
	:alt: Comparison of effect-estimate variance for the COST and factorial approaches

Finally, we end this section on factorials by illustrating their efficiency. Contrast the two cases: COST and the full factorial approach. For this analysis we define the main effect simply as the difference between the high and low values (normally we divide through by 2, but the results still hold). Define the variance of the measured :math:`y` value as :math:`\sigma_y^2`.

	.. tabularcolumns:: |l|l|

.. _kg-factorial-efficiency:

+--------------------------------------------------------------------------+----------------------------------------------------------------------------------------------------------------+
| COST approach                                                            | Factorial approach                                                                                             |
+==========================================================================+================================================================================================================+
| The main effect of :math:`T` is :math:`b_T = y_2 - y_1`.                 | The main effect is :math:`b_T = 0.5(y_2 - y_1) + 0.5(y_4 - y_3)`.                                              |
+--------------------------------------------------------------------------+----------------------------------------------------------------------------------------------------------------+
| The variance is :math:`\mathcal{V}(b_T) = \sigma_y^2 + \sigma_y^2`.      | The variance is :math:`\mathcal{V}(b_T) = 0.25(\sigma_y^2 + \sigma_y^2) + 0.25(\sigma_y^2 + \sigma_y^2)`.      |
+--------------------------------------------------------------------------+----------------------------------------------------------------------------------------------------------------+
| So :math:`\mathcal{V}(b_T) = 2\sigma_y^2`.                               | And :math:`\mathcal{V}(b_T) = \sigma_y^2`.                                                                     |
+--------------------------------------------------------------------------+----------------------------------------------------------------------------------------------------------------+

The factorial uses all four runs to estimate :math:`b_T`, whereas the COST comparison uses only two, which accounts for the whole of this variance reduction. The point is that those same four runs *also* estimate :math:`b_S` to the same precision, and the interaction :math:`b_{TS}`, at no additional cost, whereas the COST approach cannot estimate the effect of interactions at all. To match that precision on both main effects, the COST approach needs six runs: each of its three conditions run twice. Interactions are important, especially as systems approach optima that lie on ridges (see the contour plots earlier in this section for an example).

Factorial designs make each experimental observation work twice.
