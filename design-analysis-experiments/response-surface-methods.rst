.. _DOE-RSM:

Response surface methods
==========================

.. _kg-rsm:

.. _kg-response-surface:

.. youtube:: https://www.youtube.com/watch?v=CFoj2mEVWvA&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=52

.. Add this somewhere appropriate: https://xkcd.com/605/   .... on extrapolation

.. index::
	pair: steepest ascent; response surface
	pair: coded units; experiments
	pair: contour plot; response surface
	see: path of steepest ascent; steepest ascent
	see: real-world units; coded units
	see: RSM; response surface methods

The purpose of :index:`response surface methods <pair: response surface methods; experiments>` (RSM) is to optimize a process or system. RSM is a way to explore the effect of operating conditions (the factors) on the response variable, :math:`y`. As we map out the unknown response surface of :math:`y`, we move our process as close as possible towards the optimum, taking into account any constraints.

Initially, when we are far away from the optimum, we will use factorial experiments. As we approach the optimum then these factorials are replaced with better designs that more closely approximate conditions at the optimum.

.. _kg-region-of-interest:

Each set of runs covers a :index:`region of interest <pair: region of interest; experiments>`: a range
for each factor, or a sphere in coded units, around the current conditions, over which the local
model is meant to hold.
When :ref:`constraints <DOE-handling-constraints>` rule out some combinations of factor settings,
they limit the region, and what remains is still called the region of interest.
:ref:`Coding <DOE-analysis-by-least-squares>` maps the ends of each range to :math:`-1` and :math:`+1`.

.. TODO: RSM overview figure here with COST approach superimposed

Notice how it is a *sequential* approach. RSM then is a tool the describes how we should run these sequential sets of experiments. At the start of this :ref:`section on designed experiments <DOE-COST-approach>` we showed how sequential experimentation (COST) leads to sub-optimal solutions. Why are we advocating sequential experimentation now?   The difference is that here we use sequential experiments by changing *multiple factors simultaneously*, and not changing only one factor at a time.

.. rubric:: RSM concept for a single variable: COST approach

We will however first consider just the effect of a single factor, :math:`x_1` as it relates to our response, :math:`y`. This is to illustrate the general response surface process.

.. youtube:: https://www.youtube.com/watch?v=id71dS8b8EA&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=53

.. image:: ../figures/doe/steepest-ascent-univariately-corrected.png
	:alt: steepest-ascent-univariately.svg
	:align: left
	:scale: 70
	:width: 900px

We start at the point marked :math:`i=0` as our initial baseline (cp=center point). We run a 2-level experiment, above and below this baseline at :math:`-1` and :math:`+1`, in coded units of :math:`x_1`, and obtain the corresponding response values of :math:`y_{0,-}` and :math:`y_{0,+}`. From this we can estimate a best-fit straight line and move in the direction that increases :math:`y`. The sloping tangential line, also called the *path of steepest ascent*. Make a move of step-size = :math:`\gamma_1` units along :math:`x_1` and measure the response, recorded as :math:`y_1`. The response variable increased, so we keep going in this direction.

.. _kg-step-size:

Make another step-size, this time of :math:`\gamma_2` units in the direction that increases :math:`y`. We measure the response, :math:`y_2`, and are still increasing. Encouraged by this, we take another step of size :math:`\gamma_3`. The step-sizes, :math:`\gamma_i` should be of a size that is big enough to cause a change in the response in a reasonable number of experiments, but not so big as to miss an optimum.

Our next value of :math:`y_3` is about the same size as :math:`y_2`, indicating that we have plateaued. At this point we can take some exploratory steps and refit the tangential line (which now has a slope in the opposite direction). Or we can just use the accumulated points :math:`y = [y_{0-},\,\, y_{0+},\,\, y_1,\,\, y_2,\,\, y_3]` and their corresponding :math:`x`-values to fit a non-linear curve. Either way, we can then estimate a different step-size :math:`\gamma_4` that will bring us closer to the optimum.

This univariate example is in fact what experimenters do when using the :ref:`COST approach <DOE-COST-approach>` described earlier. We have:

* exploratory steps of different sizes towards an optimum
* refit the model once we plateau
* repeat

.. youtube:: https://www.youtube.com/watch?v=jSOBZ4yT3Sc&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=54

This approach works well if there really is only a single factor that affects the response. But with most systems there are multiple factors that affect the response. We show next how the exact same idea is used, only we change multiple variables at a time to find the optimum on the response surface.

Response surface optimization via a 2-variable system example
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. youtube:: https://www.youtube.com/watch?v=7WXN3QgzkbE&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=55

This example considers a new system here where two factors, temperature **T**, and substrate concentration **S** are known to affect the yield from a bioreactor. But in this example we are not just interested in yield, but actually the total profit from the system. This profit takes into account energy costs, raw materials costs and other relevant factors. The illustrations in this section show the contours of profit in light grey, but in practice these are obviously unknown.

We currently operate at this baseline condition:

	*	**T** = 325 K
	*	**S** = 0.75 g/L
	*	Profit = $407 per day

We start by creating a full factorial around this baseline by choosing :math:`\Delta_T = 10` K, and :math:`\Delta_S = 0.5` g/L based on our knowledge that  these are sufficiently large changes to show an actual difference in the response value, but not too large so as to move to a totally different form of operation in the bioreactor.

The results from the full factorial are in the table here:

.. tabularcolumns:: |c||c|c||c|c||c|

+-----------+------------+-----------+------------+-----------+------------+
| Experiment| T (actual) | S (actual)| T (coded)  | S (coded) |  Profit    |
+===========+============+===========+============+===========+============+
| Baseline  | 325 K      | 0.75 g/L  | 0          | 0         |  407       |
+-----------+------------+-----------+------------+-----------+------------+
| 1         | 320 K      | 0.50 g/L  | |-|        | |-|       |  193       |
+-----------+------------+-----------+------------+-----------+------------+
| 2         | 330 K      | 0.50 g/L  | |+|        | |-|       |  310       |
+-----------+------------+-----------+------------+-----------+------------+
| 3         | 320 K      | 1.0 g/L   | |-|        | |+|       |  468       |
+-----------+------------+-----------+------------+-----------+------------+
| 4         | 330 K      | 1.0 g/L   | |+|        | |+|       |  571       |
+-----------+------------+-----------+------------+-----------+------------+

:factorial:`rsm-first-factorial`, the designed-experiments app, opens these four runs with their results; the baseline run is held back from the model, as it is here.

Clearly the promising direction to maximize profit is to operate at higher temperatures and higher substrate concentrations. But how much much higher and in what ratio should we increase :math:`T` and :math:`S`?  These answers are found by building a linear model of the system from the factorial data:

.. math::

	\hat{y} &= b_0 + b_T x_T + b_S x_S + b_{TS} x_T x_S \\
	\hat{y} &= 385.5 + 55 x_T + 134 x_S - 3.50 x_T x_S

where :math:`x_T = \dfrac{x_{T,\text{actual}} - \text{center}_T}{\Delta_T / 2} = \dfrac{x_{T,\text{actual}} - 325}{5}` and similarly,  :math:`x_S = \dfrac{x_{S,\text{actual}} - 0.75}{0.25}`.

The model is fitted from the four corner runs (the centre run is held back to check for curvature later), and the coded design is orthogonal, so the coefficients are read straight off the corner responses:

.. code-block:: python

	import numpy as np

	# Coded corner design (standard order) and the measured profit.
	xT = np.array([-1, +1, -1, +1])
	xS = np.array([-1, -1, +1, +1])
	profit = np.array([193, 310, 468, 571])

	X = np.column_stack([np.ones(4), xT, xS, xT * xS])
	b = np.linalg.solve(X.T @ X, X.T @ profit)
	print(b.round(2).tolist())
	# [385.5, 55.0, 134.0, -3.5]

	# Path of steepest ascent: move 1 coded unit in T, the ratio bS/bT in S,
	# then unscale to real-world units using the half-ranges (5 K, 0.25 g/L).
	dxS_coded = b[2] / b[1]         # 134 / 55
	dS_actual = dxS_coded * 1 * 0.5 / 2   # g/L, per +5 K step in temperature
	print(round(dS_actual, 2))
	# 0.61

	# Curvature check: the baseline run at the centre, $407, less the model's prediction there.
	print(f"{407 - b[0]:.1f}")
	# 21.5

The model shows that we can expect an increase of $55/day of profit for a unit increase in :math:`x_T` (coded units). In real-world units that would require increasing temperature by :math:`\Delta x_{T,\text{actual}} = (1) \times \Delta_T /2` = 5K to achieve that goal. That scaling factor comes from the coding we used:

.. math::

	x_T &= \displaystyle \frac{x_{T,\text{actual}} - \text{center}_T}{\Delta_T / 2} \\
	\Delta x_T &= \displaystyle \frac{\Delta x_{T,\text{actual}}}{\Delta_T / 2}

Similarly, we can increase :math:`S` by :math:`\Delta x_S = \text{1 unit} = 1 \times \Delta_S/2 = 0.5/2` = 0.25 g/L real-world units, to achieve a $134 per day profit increase.

The interaction term is small, so the fitted surface is a plane with little twist. The baseline run checks for curvature: the model predicts $385.5 at the centre and the baseline gave $407, a difference of $21.5, which is small compared with the coefficients of 55 and 134, so a planar model is adequate in this region. The illustration shows the model's contours (straight, green lines). Notice that the model contours are a good approximation to the actual contours (dotted, light grey), which are unknown in practice.

.. image:: ../figures/doe/RSM-base-case-with-first-factorial-notes.png
	:alt:	RSM-base-case.py
	:align: left
	:scale: 40
	:width: 900px

To improve our profit in the optimal way we move along our estimated model's surface, in the direction of steepest ascent. This direction is found by taking partial derivatives of the model function, ignoring the interaction term, since it is so small.

.. math::

		\dfrac{\partial \hat{y}}{\partial x_T} = b_T = 55  \qquad \qquad  \dfrac{\partial \hat{y}}{\partial x_S} = b_S = 134

This says for every :math:`b_T = 55` coded units that we move by in :math:`x_T` we should also move :math:`x_S` by :math:`b_S = 134` coded units. Mathematically:

.. math::

	\frac{\Delta x_S}{\Delta x_T} = \frac{134}{55}

The simplest way to do this is just to pick a move size in one of the variables, then change the move size of the other one.

So we will choose to increase :math:`\Delta x_T = 1` coded unit, which means:

.. math::

                                        \Delta x_T &= 1 \\
                        \Delta x_{T,\text{actual}} &= 5 \,\text{K} \\
	                                    \Delta x_S &= \frac{b_S}{b_T} \Delta x_T = \frac{134}{55} \Delta x_T \\
	\text{but we know that}\qquad\qquad \Delta x_S &= \frac{\Delta x_{S,\text{actual}}}{\Delta_S / 2} \\
	                    \Delta x_{S,\text{actual}} &= \frac{134}{55} \times 1 \times \Delta_S / 2\,\, \text{by equating previous 2 lines} \\
	                    \Delta x_{S,\text{actual}} &= \frac{134}{55} \times 1 \times 0.5 / 2  = \bf{0.61}\,\,\text{g/L}\\

*	:math:`T_5 = T_\text{baseline} + \Delta x_{T,\text{actual}} = 325 + 5 = 330` K
*	:math:`S_5 = S_\text{baseline} + \Delta x_{S,\text{actual}} = 0.75 + 0.61 = 1.36` g/L

So when we run the next experiment at these conditions. The daily profit is :math:`y_5 =` $ 669, improving quite substantially from the  baseline case.

.. _DOE-RSM-coding-and-path:

The path of steepest ascent is steepest only in the coded units chosen, and different factor
ranges give a different path. In real units, a planar surface rises by :math:`g_T` per kelvin and
:math:`g_S` per g/L. A half-range of :math:`h_T` then gives the coded coefficient
:math:`b_T = g_T h_T`, and similarly :math:`b_S = g_S h_S`. Moving :math:`\Delta x_S / \Delta x_T =
b_S / b_T` in coded units is a real move of

.. math::

	\frac{\Delta x_{S,\text{actual}}}{\Delta x_{T,\text{actual}}} = \frac{g_S}{g_T} \cdot \frac{h_S^2}{h_T^2}

so doubling the substrate half-range, with the temperature half-range unchanged, would make the
path four times steeper in substrate concentration. Neither path is wrong: each is the direction of
fastest increase for one way of measuring distance in the factor space. The ranges therefore carry
the experimenter's judgement of what a comparable change in each factor is.

We decide to make another move, in the same direction of steepest ascent, i.e. along the vector that points in the :math:`\frac{134}{55}` direction. We  move the temperature up 5K, although we could have used a larger or smaller step size if we wanted:

	*	:math:`T_6 = T_5 + \Delta x_{T,\text{actual}} = 330 + 5 = 335` K
	*	:math:`S_6 = S_5 + \Delta x_{S,\text{actual}} = 1.36 + 0.61 = 1.97` g/L

Again, we determine profit at :math:`y_6 =` $ 688. It is still increasing, but not by nearly as much. Perhaps we are starting to level off. However, we still decide to move temperature up by another 5 K and increase the substrate concentration in the required ratio:

	*	:math:`T_7 = T_6 + \Delta x_{T,\text{actual}} = 335 + 5 = 340` K
	*	.. _kg-last-best-point:

		:math:`S_7 = S_6 + \Delta x_{S,\text{actual}} = 1.97 + 0.61 = 2.58` g/L

The profit at this point is :math:`y_7 =` $ 463. We have gone too far as profit has dropped off. So we return back to our *last best point*, because the surface has obviously changed, and we should refit our model with a new factorial in this neighbourhood:

.. tabularcolumns:: |c||c|c||c|c||c|

+-----------+------------+-----------+------------+--------------+------------+
| Experiment| T (actual) | S (actual)| T          | S            |  Profit    |
+===========+============+===========+============+==============+============+
| 6         | 335 K      | 1.97 g/L  | 0          | 0            |  688       |
+-----------+------------+-----------+------------+--------------+------------+
| 8         | 331 K      | 1.77 g/L  | |-|        | |-|          |  694       |
+-----------+------------+-----------+------------+--------------+------------+
| 9         | 339 K      | 1.77 g/L  | |+|        | |-|          |  725       |
+-----------+------------+-----------+------------+--------------+------------+
| 10        | 331 K      | 2.17 g/L  | |-|        | |+|          |  620       |
+-----------+------------+-----------+------------+--------------+------------+
| 11        | 339 K      | 2.17 g/L  | |+|        | |+|          |  642       |
+-----------+------------+-----------+------------+--------------+------------+

:factorial:`rsm-second-factorial`, the designed-experiments app, opens the four factorial runs with their results.

This time we have decided to use slightly smaller ranges in the factorial, :math:`\text{range}_T = 8 = (339 - 331)` K and :math:`\text{range}_S = 0.4 = (2.17 - 1.77)` g/L, so that we can move more slowly along the surface.

The width of the next factorial can go either way, and each choice has a cost. Near an optimum
the surface flattens, so the effects a factorial of fixed width measures become smaller relative
to the run-to-run noise. A narrower factorial keeps a planar model accurate over the region it
covers, but its effects are harder to separate from that noise. A wider factorial measures larger
effects against the same noise, but the region then contains more curvature, so a first-order
model fits it less well and a second-order design is needed sooner.

.. figure:: ../figures/doe/RSM-base-case-combined.png
	:align: center
	:scale: 100
	:alt:	RSM-base-case.py

A least squares model from the 4 factorial points (experiments 8, 9, 10, 11, run in random order), seems to show that the promising direction now is to increase temperature but decrease the substrate concentration.

.. math::
		\hat{y} &= b_0 + b_T x_T + b_S x_S + b_{TS} x_T x_S \\
		\hat{y} &= 670.25 + 13.25 x_T - 39.25 x_S - 2.25 x_T x_S

As before we take a step in the direction of steepest ascent of :math:`b_T` units along the :math:`x_T` direction and :math:`b_S` units along the :math:`x_S` direction. Again we choose :math:`\Delta x_T = 1` unit, though we must emphasize that we could used a smaller or larger amount, if desired.

.. math::

	\frac{\Delta x_S}{\Delta x_T} &= \frac{-39}{13} \\
	\Delta x_S &= \frac{-39}{13} \times 1\\
	\Delta x_{S, \text{actual}} &= \frac{-39}{13} \times 1 \times 0.4 /2 = -0.6\,\text{g/L}\\
	\Delta x_{T, \text{actual}} &= 4\,\text{K}\\

*	:math:`T_{12} = T_6 + \Delta x_{T, \text{actual}}` = 335 + 4 = 339K
*	:math:`S_{12} = S_6 + \Delta x_{S, \text{actual}}` = 1.97 - 0.6 = 1.37 g/L

We determine that at run 12 the profit is :math:`y_{12}` = $ 716. But our previous factorial had a profit value of $725 on one of the corners. Now it could be that we have a noisy system; after all, the difference between $716 and $725 is not too much, but there is a relatively large difference in profit between the other points in the factorial.

One must realize that as one approaches an optimum we will find:

	-	.. _kg-optimum:

		.. _kg-plateau:

		The response variable will start to plateau, since, recall that the first derivative is zero at an optimum in the interior of the operating region, implying the surface flattens out, and all points, in all directions away from the optimum are worse off. An optimum on a constraint, at the edge of that region, need not be flat, because the response can still be improving where the constraint stops further moves.

	-	The response variable remains roughly constant for two consecutive jumps, because one has jumped over the optimum.

	-	.. _kg-overshoot:

		The response variable decreases, sometimes very rapidly, because we have overshot the optimum.

	-	.. _kg-curvature:

		.. _kg-big-interactions:

		.. _kg-near-optimum:

		The two-factor interaction terms become similar to, or larger than, the main effect terms. This signals that the planar (first-order) model no longer describes the surface well: a large interaction warps the plane into a twisted surface. It is a warning that the first-order approximation is breaking down, though it is distinct from the pure quadratic curvature detected by the centre-point check below.

An optimum exhibits curvature, so a model that only has linear terms in it will not be suitable to use to find the direction of steepest ascent along the *true response surface*. We must add terms that account for this curvature.

**Checking for curvature**

The model above was fitted from the four corner runs only, so the centre run is held back as an independent check for curvature. The linear model predicts the centre from :math:`(x_T, x_S) = (0, 0)`, which is just the intercept term. In the last factorial, the predicted centre point was :math:`\hat{y}_\text{cp}` = $670.25; yet the actual centre point from run 6 showed a profit of $688. This is a difference of about $18, which is substantial when compared to the main effects' coefficients, particularly of temperature.

So when the measured center point value is quite different from the predicted center point in the linear model, then that is a good indication there is :index:`curvature <pair: curvature; response surface>` in the response surface. The way to accommodate for that is to add quadratic terms to the estimate model.

The comparison is also an estimate. With :math:`n_F` factorial runs and :math:`n_C` centre runs,
the difference :math:`\bar{y}_F - \bar{y}_C` estimates the sum of the pure quadratic coefficients,
:math:`b_{TT} + b_{SS}`, because every factorial run has :math:`x_T^2 = x_S^2 = 1` and the centre
has both at zero. Here it is :math:`670.25 - 688 = -17.75`. If :math:`s` is the standard deviation
of a single run, the difference has a standard error of :math:`s \sqrt{1/n_F + 1/n_C}`, and their
ratio is a :math:`t`-statistic. This example has a single centre run and no replicates, so there is
no estimate of :math:`s` that is free of the model, and the comparison stays informal. With
replicated centre runs, ``analyze_experiment(..., analysis_type="curvature_test")`` in
``process_improve`` reports the difference, its standard error and the test.

**Adding higher-order terms using central composite designs**

.. _DOE_central_composite_designs:

We will not go into too much detail about :index:`central composite designs`, other than to show what they look like for the case of 2 and 3 variables. These designs take an existing orthogonal factorial and augment it with axial points. This is great, because we can start off with an ordinary factorial and always come back later to add the terms to account for nonlinearity.

.. _kg-axial-point:

The :index:`axial points <pair: axial points; experiments>` are placed :math:`4^{0.25} = \sqrt{2} \approx 1.4` coded units away from the center for a 2 factor system, and :math:`8^{0.25} = 1.7` units away for a :math:`k=3` factor system. Rules for higher numbers of factors, and the reasoning behind the 1.4 and 1.7 unit step size can be found, for example in the textbook by Box, Hunter and Hunter. These distances reach beyond the :math:`-1` to :math:`+1` range of each factor, so the region of interest decides whether they can be used: when a factor cannot go beyond its range, the axial points are placed on the faces of the cube instead, at 1 coded unit (the face-centred central composite design).

.. image:: ../figures/doe/central-composite-design.png
	:align: left
	:scale: 50
	:alt:	central-composite-design.svg
	:width: 900px

So a central composite design layout was added to the factorial in the above example and the experiments run, randomly, at the 4 axial points.

The four response values were :math:`y_{13} = 720`, :math:`y_{14} = 699`, :math:`y_{15} = 610`, and :math:`y_{16} = 663`. This allows us to estimate a model with quadratic terms in it: :math:`y = b_0 + b_T x_T + b_S x_S + b_{TS} x_T x_S + b_{TT} x_T^2 + b_{SS} x_S^2`. The parameters in this model are found in the usual way, using a least-squares model:

	.. math::
		\mathbf{y} &= \mathbf{X} \mathbf{b} + \mathbf{e}\\
		\begin{bmatrix} y_8\\ y_9\\ y_{10} \\ y_{11} \\ y_{6} \\ y_{13} \\ y_{14} \\ y_{15} \\ y_{16} \end{bmatrix} &=
		\begin{bmatrix} 1 & -1 & -1 & +1 & +1 & +1\\
						1 & +1 & -1 & -1 & +1 & +1\\
						1 & -1 & +1 & -1 & +1 & +1\\
						1 & +1 & +1 & +1 & +1 & +1\\
						1 &  0 &  0 &  0 &  0 &  0\\
						1 &  0 &-\sqrt{2}&  0 &  0 &  2\\
						1 & \sqrt{2}&   0&  0 &  2 &  0\\
						1 & 0  & \sqrt{2}&  0 &  0 &  2\\
						1 &-\sqrt{2}&   0&  0 &  2 &  0
		\end{bmatrix}
		\begin{bmatrix} b_0 \\ b_T \\ b_S \\ b_{TS} \\ b_{TT} \\ b_{SS} \end{bmatrix} + \mathbf{e}\\
		y &= 688 + 13x_T - 39x_S - 2.25 x_T x_S - 4.2 x_T^2 - 12.2 x_S^2

:factorial:`rsm-central-composite`, the designed-experiments app, opens these nine runs with their results, and fits this model to them.

The linear terms are close to those from the factorial alone, and the interaction term is unchanged, because the axial and center runs all have :math:`x_T x_S = 0`. The curvature in substrate concentration, :math:`b_{SS} = -12.2`, is large compared with the other effects, and it is what prevented the linear model from projecting out to point 12. The curvature in temperature, :math:`b_{TT} = -4.2`, is smaller, and its 95% confidence interval just includes zero.

The two pure quadratic coefficients sum to :math:`-16.4`, close to the :math:`-17.75` that the
factorial-minus-centre difference estimated before the axial runs were made.

.. code-block:: python

	import pandas as pd
	import statsmodels.formula.api as smf

	a = 2 ** 0.5
	# Runs 8, 9, 10, 11, 6 and 13 to 16, coded about T = 335 K and S = 1.97 g/L.
	rsm_ccd = pd.DataFrame({
	    "T": [-1, +1, -1, +1, 0, 0, +a, 0, -a],
	    "S": [-1, -1, +1, +1, 0, -a, 0, +a, 0],
	    "profit": [694, 725, 620, 642, 688, 720, 699, 610, 663],
	})
	rsm_fit = smf.ols("profit ~ T + S + T:S + I(T**2) + I(S**2)", data=rsm_ccd).fit()
	print(rsm_fit.params.round(2).tolist())
	# [688.0, 12.99, -39.07, -2.25, -4.19, -12.19]

	quad_sum = rsm_fit.params["I(T ** 2)"] + rsm_fit.params["I(S ** 2)"]
	print(f"{rsm_ccd['profit'][:4].mean() - 688:.2f}, {quad_sum:.3f}")
	# -17.75, -16.375

**Checking that the fitted surface stands out from its noise**

The contours of a fitted model separate one setting from another only where :math:`\hat{y}` changes
by several of its own standard errors; smaller differences can come from the run-to-run noise
alone. For a model with :math:`p` terms fitted to :math:`n` runs, the variance of :math:`\hat{y}`
averaged over the runs is :math:`p\sigma^2/n`, whatever the design, because the variance at run
:math:`i` is :math:`h_i \sigma^2` and the :doc:`leverages
<../least-squares-modelling/outliers-discrepancy-leverage-and-influence-of-the-observations>`
:math:`h_i` sum to :math:`p`. The check due to Box and Wetz compares the change in :math:`\hat{y}`
over the region with the square root of this average. The bioreactor has no replicated runs, so
:math:`s`, the square root of the residual mean square of the quadratic fit, takes the place of
:math:`\sigma`.

.. code-block:: python

	from scipy import stats
	from process_improve.experiments import analyze_experiment

	rsm_analysis = analyze_experiment(rsm_ccd[["T", "S"]], rsm_ccd["profit"], model="quadratic")
	# The average standard error of the fitted values, sqrt(p s^2 / n), with p = 6 and n = 9
	rsm_se_fit = rsm_analysis["model_summary"]["average_fitted_variance"] ** 0.5
	rsm_span = rsm_fit.fittedvalues.max() - rsm_fit.fittedvalues.min()
	print(f"{rsm_se_fit:.2f}, {rsm_span:.1f}, {rsm_span / rsm_se_fit:.0f}")
	# 1.88, 117.6, 62

	# Upper limit of the 95% confidence interval for sigma, as a multiple of s (3 degrees of freedom)
	rsm_sigma_factor = (3 / stats.chi2.ppf(0.025, 3)) ** 0.5
	print(f"{rsm_sigma_factor:.1f}, {rsm_span / (rsm_se_fit * rsm_sigma_factor):.0f}")
	# 3.7, 17

The fitted profit changes by about 62 average standard errors across the nine runs, so the
differences in profit that the model shows among the runs are not an artefact of noise. The check
covers the region of the runs. The predicted maximum lies outside that region, and the
:ref:`canonical analysis <DOE-RSM-canonical-analysis>` gives the standard error there.

That reading depends on :math:`s`, which rests on 3 degrees of freedom and also contains any lack of
fit. Lack of fit makes :math:`s` larger and the ratio smaller. The few degrees of freedom can make
:math:`s` smaller than :math:`\sigma`, but even at the upper limit of the :ref:`95% confidence
interval <univariate_CI_variance>` for :math:`\sigma`, 3.7 times :math:`s`, the ratio is about 17.

.. _kg-ex-rsm-profit:

The final step in the response surface methodology is to plot this model's contour plot and predict where to run the next few experiments. As the solid contour lines in the illustration show, we should run our next experiments roughly at :math:`T` = 343K and :math:`S` = 1.60 g/L where the expected profit is around $736. We get those two values by eye-balling the solid contour lines, drawn from the above non-linear model. :ref:`Canonical analysis <DOE-RSM-canonical-analysis>`, described below, finds it analytically.

This is not exactly where the true process optimum is, but it is close to it (the temperature of :math:`T` = 343 K is just a little lower than where the true optimum is).

.. _kg-canonical-analysis:

.. _DOE-RSM-canonical-analysis:

**Canonical analysis: the shape of the fitted surface**

.. index::
	pair: canonical analysis; response surface
	pair: ridge; response surface

.. _kg-stationary-point:

The eigenvalues of a fitted quadratic say whether it has a maximum, a minimum, a saddle, or a ridge,
and so whether a single best setting exists. Write the quadratic as :math:`\hat{y} = b_0 +
\mathbf{x}^T\mathbf{b} + \mathbf{x}^T\mathbf{B}\mathbf{x}`, where :math:`\mathbf{b}` holds the
linear coefficients and the symmetric matrix :math:`\mathbf{B}` holds the pure quadratic
coefficients on its diagonal and half of each interaction coefficient off it. Setting the gradient
to zero gives the *stationary point* :math:`\mathbf{x}_s = -\tfrac{1}{2}\mathbf{B}^{-1}\mathbf{b}`.
Each eigenvector of :math:`\mathbf{B}` is a direction through it, and its eigenvalue
:math:`\lambda` sets the curvature along that direction: a move of :math:`t` coded units from the
stationary point along the eigenvector changes :math:`\hat{y}` by :math:`\lambda t^2`.

* all eigenvalues negative: a maximum; all positive: a minimum; mixed signs: a saddle point;
* one eigenvalue close to zero: there is almost no curvature along that eigenvector, and the
  surface forms a *ridge* in that direction, either level or sloping.

.. code-block:: python

	from process_improve.experiments import optimize_responses

	rsm_terms = [{"term": t, "coefficient": float(v)} for t, v in rsm_fit.params.items()]
	rsm_shape = optimize_responses(
	    [{"response_name": "profit", "coefficients": rsm_terms, "factor_names": ["T", "S"]}],
	    method="canonical_analysis",
	)
	canonical = rsm_shape["canonical_analysis"]
	print(canonical["classification"], [round(v, 1) for v in canonical["eigenvalues"]])
	# maximum [-12.3, -4.0]

	top = rsm_shape["stationary_point"]
	xs = top["stationary_point_coded"]
	print(f"T {335 + 4 * xs['T']:.1f} K, S {1.97 + 0.2 * xs['S']:.2f} g/L, "
	      f"profit {top['predicted_response']:.0f}; inside the design: {top['inside_design_space']}")
	# T 343.1 K, S 1.61 g/L, profit 736; inside the design: False

	# The standard error of the fitted value at the stationary point.
	rsm_top = rsm_fit.get_prediction(pd.DataFrame({"T": [xs["T"]], "S": [xs["S"]]}))
	print(f"{rsm_top.se_mean[0]:.1f}")
	# 8.3

The profit surface is a maximum, at the setting read off the contours by eye. The eigenvector of the
eigenvalue larger in size, :math:`-12.3`, points almost along substrate concentration, and that of
the smaller one, :math:`-4.0`, almost along temperature. For the same move in coded units, profit
therefore falls about three times faster when substrate moves away from its best value than when
temperature does, so the best temperature is the less precisely located of the two. The stationary
point also lies outside the region the design covers, so it is an extrapolation: the fitted value
there has a standard error of 8.3, against an average of 1.88 at the runs. A confirmation run there
is what tests it.

A ridge takes one of two forms. On a *stationary ridge* the response is level along the ridge, so
a line (or, with more factors, a plane) of settings gives almost the same best response, and the
choice among them can be made on other grounds, such as cost or ease of control. On a *rising
ridge* the response keeps increasing slowly along it, the stationary point lies far outside the
region, and the next experiments follow the ridge. The *ridge form* of the fitted surface separates the two
cases. It is written about a point near the design and not about the stationary point. That point
is the one on the ridge axis (the
line through the stationary point along the eigenvector whose eigenvalue :math:`\lambda_k` is near
zero) nearest the centre of the design, and the surface becomes :math:`\hat{y} = y_0 + \theta X_k
+ \sum_i \lambda_i X_i^2`. The :math:`X_i` are distances from that point along the eigenvectors,
:math:`y_0` is the fitted response there, and :math:`\theta` is the slope along the ridge axis.
With :math:`\lambda_k` near zero, a :math:`\theta` near zero is a stationary ridge and a clearly
nonzero :math:`\theta` is a rising ridge. ``optimize_responses`` returns this form as
``ridge_form``. It is not either of the two forms that Box and Draper name in *Response Surfaces, Mixtures, and Ridge Analyses* (2007): their *A canonical
form* only rotates the axes about the centre of the design and keeps a slope along every axis, and
their *B canonical form* also moves the origin to the stationary point and has no linear terms. The
``flat_tolerance`` argument sets how small an
eigenvalue must be, relative to the largest, to be read as zero.

A ridge can also point to a better variable. Along a ridge one factor can be traded for another
with little change in the response: a longer reaction time at a lower temperature, for example, can
give about the same conversion. The process then responds to a combination of the two, a compound
variable, and a model written in that variable needs one factor fewer.

.. _kg-ridge-analysis:

What canonical analysis adds to a contour plot, or to a numerical optimizer, is a description of the
fitted surface that holds in any number of factors. With more than two factors a contour plot shows
two of them at a time, with the rest held fixed, and an optimizer returns one point without saying
how the response changes around it; the eigenvalues say both. When the stationary point is a saddle,
or lies far outside the region of interest,
:index:`ridge analysis <pair: ridge analysis; experiments>` complements it: it finds the settings
of highest (or lowest) predicted response on spheres of increasing radius about a chosen centre,
usually the design centre, which shows how the best predicted response changes as the settings move
away from the runs. For a first-order model that path is the path of steepest ascent.

.. _DOE-RSM-orthogonal-blocking:

**Running a composite design in two blocks**

.. index::
	pair: blocking; central composite design

.. _kg-orthogonal-blocking:

The axial runs of a composite design are often made days after the factorial, so the two sets of
runs form two :ref:`blocks <DOE_blocking_section>`, and the axial distance decides whether a shift between
them biases the quadratic coefficients. The block effect is orthogonal to every term of the
quadratic model when

.. math::

	\alpha^2 = \frac{F\,(2ks + c_a)}{2s\,(F + c_c)}

for :math:`F` factorial runs and :math:`c_c` centre runs in the factorial block, :math:`k`
factors whose :math:`2k` axial points are each run :math:`s` times, and :math:`c_a` centre runs in
the axial block. For the bioreactor, with one centre run (run 6) in the factorial block and none in
the axial block, that distance is 1.26 coded units, not the :math:`\sqrt{2}` used. With three centre
runs in each block it is exactly :math:`\sqrt{2}`, which is also the rotatable distance.

.. code-block:: python

	from process_improve.experiments.designs_response_surface import blocking_alpha

	print(f"{blocking_alpha(4, 1, 2, 0):.2f}, {blocking_alpha(4, 3, 2, 3):.2f}")
	# 1.26, 1.41

	rsm_ccd["axial_block"] = [0, 0, 0, 0, 0, 1, 1, 1, 1]   # 1 for the runs made later
	rsm_blocked = smf.ols("profit ~ T + S + T:S + I(T**2) + I(S**2) + axial_block", data=rsm_ccd).fit()
	print(rsm_blocked.params.round(3).tolist())
	# [688.0, 12.989, -39.07, -2.25, -4.875, -12.875, 2.75]

	rsm_quartic = smf.ols("profit ~ T + S + T:S + I(T**2) + I(S**2) + I(T**2 * S**2)", data=rsm_ccd).fit()
	print(f"residual sum of squares: {rsm_blocked.ssr:.3f} with the block term, "
	      f"{rsm_quartic.ssr:.3f} with an x_T^2 x_S^2 term instead")
	# residual sum of squares: 0.803 with the block term, 0.803 with an x_T^2 x_S^2 term instead

The block effect is estimated as $2.75 per day higher for the axial runs. Because the design is not
orthogonally blocked, adding the block term also moves both quadratic coefficients, from
:math:`-4.19` to :math:`-4.875` and from :math:`-12.19` to :math:`-12.875`. At the orthogonal
distance the block term would leave them unchanged.

These nine runs cannot tell a block effect apart from lack of fit. With no centre run in the axial
block, the block column lies in the same direction as an :math:`x_T^2 x_S^2` term, so fitting that
term instead leaves exactly the same residuals. The $2.75 could therefore be a shift between the
two sets of runs or curvature that the quadratic does not describe. A centre run in the axial block
separates the two.

This example has demonstrated the response surface method. Sixteen experiments after the baseline have brought the process from $407 per day to a region where $725 per day was measured, and the fitted model points to a nearby setting predicted to give about $736, which a confirmation run would test. We achieved this by building successive least squares models that approximate the underlying surface. Those least squares models are built using the tools of fractional and full factorials and basic optimization theory, to climb the hill of steepest ascent.

.. youtube:: https://www.youtube.com/watch?v=h80k3AusIcI&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=56

.. youtube:: https://www.youtube.com/watch?v=AcEPqVr4JJQ&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=57

.. youtube:: https://www.youtube.com/watch?v=s_sutHvaBZE&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=58


.. _DOE-lack-of-fit:

Checking the fit: pure error and the lack-of-fit test
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Once a quadratic model is fitted, a natural question is whether it actually describes the surface,
or whether it is still missing a term. Comparing a predicted centre point against its measured
value, as done above, is an informal version of this check. With *replicated* runs it can be made
into a formal test.

.. _kg-pure-error:

.. _kg-lack-of-fit-test:

The idea is to split the model's residual sum of squares into two parts. Replicated runs, meaning
two or more runs at exactly the same factor-level combination, differ only by noise, so the spread
among their responses estimates the *pure error*: the run-to-run variability of the system,
without reference to any model. Writing :math:`Y_{ij}` for the :math:`j`-th response at the
:math:`i`-th replicated combination, :math:`\bar{Y}_i` for its average, :math:`m` for the number
of replicated combinations, and :math:`n_i` for the number of replicates there, the pure-error
sum of squares is

.. math::

	\text{SS}_\text{PE} = \sum_{i=1}^{m} \sum_{j=1}^{n_i} \left(Y_{ij} - \bar{Y}_i\right)^2 .

Whatever is left of the residual sum of squares :math:`\text{SS}_\text{E}` is the *lack-of-fit*
sum of squares,

.. math::

	\text{SS}_\text{LOF} = \text{SS}_\text{E} - \text{SS}_\text{PE},

which measures the part of the residual that the model failed to explain but that is not just
noise. The degrees of freedom split the same way: with :math:`n` runs and :math:`p` parameters the
residual carries :math:`n - p`, the pure error carries
:math:`\text{df}_\text{PE} = \sum_i (n_i - 1)`, and the lack of fit carries the remainder,
:math:`\text{df}_\text{LOF} = n - p - \text{df}_\text{PE}`.

If the model is adequate, the lack-of-fit and pure-error mean squares both estimate the same noise
variance, so their ratio

.. math::

	F = \frac{\text{SS}_\text{LOF} / \text{df}_\text{LOF}}{\text{SS}_\text{PE} / \text{df}_\text{PE}}

follows an :math:`F`-distribution with :math:`\text{df}_\text{LOF}` and :math:`\text{df}_\text{PE}`
degrees of freedom. A large :math:`F`, with a small :math:`p`-value, is evidence that the model is
missing a term (often a higher-order effect). For example, a 15-run experiment fitting an
8-parameter model, with two combinations each run twice, has
:math:`\text{df}_\text{PE} = (2-1) + (2-1) = 2` and :math:`\text{df}_\text{LOF} = 15 - 8 - 2 = 5`.
An :math:`F`-ratio near 3 there carries a :math:`p`-value of about 0.27, which gives no reason to
doubt the model. The test needs both replicated points (to get :math:`\text{SS}_\text{PE}`) and
more distinct design points than parameters (to leave some :math:`\text{df}_\text{LOF}`).

.. _kg-analysis-of-variance:

Splitting a sum of squares into parts, each with its own degrees of freedom, extends the
:ref:`analysis of variance table <LS-ANOVA-table>` of the least squares chapter, which divided the
total sum of squares into a regression row and a residual row. An
:index:`analysis of variance <pair: analysis of variance; experiments>` of a designed experiment
splits the residual row into lack of fit and pure error when some runs are replicated, and splits
the regression row into one row per group of terms, such as the main effects, the interactions,
the quadratic terms or the blocks. Each group's mean square, its sum of squares divided by its
degrees of freedom, is compared with the residual mean square by an :math:`F` ratio, which shows
whether that group explains more variation than noise would. In an orthogonal design, such as a
full factorial, a group's sum of squares does not depend on which other groups are fitted, so the
group rows add up to the regression row.

.. _kg-extra-sum-of-squares-test:

Each :math:`F` ratio in such a table is an
:index:`extra sum of squares test <pair: extra sum of squares test; experiments>`, which judges a
group of terms at once rather than one coefficient at a time. Other texts call it the
:index:`general regression significance test <pair: general regression significance test; experiments>`.
It compares two models, one containing the other. The terms that the larger model adds lower the
residual sum of squares, and the test asks whether they lower it by more than noise would:

.. math::

	F = \frac{\left(\text{SS}_\text{E,small} - \text{SS}_\text{E,large}\right) / q}
	        {\text{SS}_\text{E,large} / \text{df}_\text{large}}

on :math:`q` and :math:`\text{df}_\text{large}` degrees of freedom, where :math:`q` is the number of
added terms and :math:`\text{df}_\text{large}` is the residual degrees of freedom of the larger model.

The least squares chapter's :math:`F`-statistic, the regression mean square over the residual mean
square, is this test with the intercept alone as the smaller model. The lack-of-fit test is this
test with a larger model that gives each distinct factor combination its own mean, so that its
residual sum of squares is :math:`\text{SS}_\text{PE}`. The same test checks whether both quadratic
terms of a :ref:`central composite design <DOE_central_composite_designs>` are needed, or whether
the several coefficients of an :ref:`interaction with a categorical factor
<APPS_mixed_level_profile_case_study>` are all zero.

The lack-of-fit test pools every direction into one number, so it does not say along which axis a
quadratic fails. A composite design can say this, because it measures each factor's slope twice:
from the factor's two axial runs, and from the factorial runs. Under a second-order model the two
slopes agree, so their difference, the *third-order contrast*, estimates the cubic term in that
factor less its terms with another factor squared (for :math:`T` at :math:`\alpha = \sqrt{2}`,
:math:`b_{TTT} - b_{TSS}`). A contrast several standard errors from zero locates the axis where the
quadratic fails, provided the standard error comes from replicated runs or another estimate of the
run-to-run noise that does not depend on the fitted model.

Each of the two slopes is the slope of a chord, a straight line between two points placed
symmetrically about the centre of the design. Whatever its curvature, a quadratic gives both chords
the slope of the surface at the centre, because each squared term adds the same amount at both ends
of a chord, and the linear term in :math:`x_S` and the interaction term are zero on the axial runs
and average out over the factorial runs at :math:`x_S = -1` and :math:`+1`. Only terms beyond the
quadratic can make the two chords differ, and the lower panels of the figure below show this for the
two third-order terms that change temperature's chords, :math:`x_T^3` and :math:`x_T x_S^2` (the
other two, :math:`x_T^2 x_S` and :math:`x_S^3`, do the same for substrate). In general the contrast
estimates :math:`(\alpha^2 - 1)\,b_{TTT} - b_{TSS}`, so with the axial runs on the faces of the cube
(:math:`\alpha = 1`) a cubic term in the factor itself tilts both chords equally and the contrast
does not detect it.

For the bioreactor, the axial runs 16 and 14 give one chord for temperature, and the factorial
runs, averaged at the low and at the high temperature, give the other.

.. code-block:: python

	import plotly.graph_objects as go

	axial = rsm_ccd[(rsm_ccd["S"] == 0) & (rsm_ccd["T"] != 0)].sort_values("T")   # runs 16 and 14
	corners = rsm_ccd[rsm_ccd["T"].abs() == 1].groupby("T")["profit"].mean()     # 8 with 10, 9 with 11
	slope_axial = axial["profit"].diff().iloc[1] / axial["T"].diff().iloc[1]
	slope_factorial = (corners.loc[1] - corners.loc[-1]) / 2
	print(f"{slope_axial:.2f}, {slope_factorial:.2f}, contrast {slope_axial - slope_factorial:.2f}")
	# 12.73, 13.25, contrast -0.52

	chords = go.Figure()
	chords.add_scatter(x=axial["T"], y=axial["profit"], mode="lines+markers", line_color="#D55E00",
	                   name="axial runs 16 and 14")
	chords.add_scatter(x=[-1, 1], y=corners.values, mode="lines+markers", line_color="#0072B2",
	                   name="factorial runs, averaged at each temperature")
	chords.update_layout(xaxis_title="Coded temperature, x_T", yaxis_title="Profit [$/day]")
	chords.show()

.. figure:: ../figures/doe/third-order-contrasts.png
	:align: center
	:width: 750px
	:alt: Four panels. The first shows the bioreactor's composite design with the two axial runs on the temperature axis and the four factorial runs, the two ways to measure the slope of temperature. The second plots profit against coded temperature: the chord through the axial runs and the chord through the averaged factorial runs are nearly parallel. The third adds a cubic term in temperature, and the axial chord becomes the steeper one. The fourth adds a term in temperature times substrate squared, and only the factorial chord becomes steeper.

	Each factor's slope is measured twice in a composite design. (a) For temperature: from axial
	runs 16 and 14, and from the factorial pairs 10 to 11 and 8 to 9. (b) In the bioreactor runs
	the two chords are close to parallel, as any quadratic surface makes them. (c) A cubic term in
	:math:`T` tilts both chords, the wider axial chord more, by :math:`(\alpha^2 - 1)\,b_{TTT}`. (d) A term in
	:math:`x_T x_S^2` tilts only the factorial chord, whose runs sit at :math:`x_S = \pm 1`, by
	:math:`b_{TSS}`. The cubic coefficients in (c) and (d) are illustrative. The faint curves are the
	fitted quadratic (with the added term in (c) and (d)) along :math:`x_S = 0` (orange) and averaged
	over :math:`x_S = \pm 1` (blue).

``third_order_contrasts`` in ``process_improve`` computes the contrast for every factor, with its
standard error.

.. code-block:: python

	from process_improve.experiments import third_order_contrasts

	rsm_sigma = float(rsm_fit.mse_resid ** 0.5)   # no replicates here; see the text below
	checks = third_order_contrasts(rsm_ccd, "profit", ["T", "S"], sigma=rsm_sigma)["contrasts"]
	for name, c in checks.items():
	    print(f"{name}: {c['contrast']:.2f} +/- {c['std_error']:.2f}")
	# T: -0.52 +/- 1.63
	# S: 0.36 +/- 1.63

	contrast_ss = sum((c["contrast"] / c["std_error"]) ** 2 for c in checks.values()) * rsm_sigma**2
	print(f"{contrast_ss:.3f} and {rsm_fit.ssr - rsm_blocked.ssr:.3f} of {rsm_fit.ssr:.3f}")
	# 0.803 and 15.125 of 15.928

The bioreactor design has no replicated runs, so the code takes the standard deviation from the
residual of the quadratic fit, and with that choice the check cannot flag an axis. Both contrasts
are part of that residual, so on its 3 degrees of freedom neither could exceed :math:`\sqrt{3}
\approx 1.7` standard errors, whatever the data. What the numbers do show is where the residual
lies. Of its 15.928 sum of squares, the two contrasts carry 0.803, and the direction the block term
takes up in the :ref:`two-block analysis <DOE-RSM-orthogonal-blocking>` carries the other 15.125.
Checking the axes needs a standard deviation that does not come from the fitted model, such as one
from replicated centre runs.

**When the quadratic does not fit: transforming the response or a factor**

A surface that a quadratic describes poorly in :math:`y` may be described well after a
transformation of the response or of a factor. The *Box-Cox transformation* uses the powers
:math:`y^\lambda` of the :ref:`section on model linearity <LS-model-linearity>`, written as
:math:`(y^\lambda - 1)/\lambda` so that :math:`\lambda = 0` gives :math:`\ln y`, and chooses
:math:`\lambda` by maximum likelihood for the model being fitted. When the factors act
multiplicatively, :math:`y = f_1(x_1)\, f_2(x_2)`, the interaction in :math:`y` disappears in
:math:`\ln y = \ln f_1(x_1) + \ln f_2(x_2)`, so the model needs fewer terms.

The *Box-Tidwell method* transforms a factor instead: it estimates the power :math:`\alpha` for
which the response is closest to a straight line in :math:`x^\alpha`, with :math:`x` in its own
positive units, not coded ones. In ``process_improve``,
``analyze_experiment(..., transform="box_cox")`` fits the model to the transformed response and
reports :math:`\lambda` as ``box_cox_lambda`` in its ``model_summary``, and
``process_improve.regression.box_tidwell`` estimates the power of a factor.

Both transformations are monotonic. The Box-Cox form keeps the order of the responses for every
:math:`\lambda`, and a power of a factor keeps or reverses the order of its settings. A maximum
inside the region therefore remains a maximum after either one, and the model still needs
curvature terms to locate it. What they can remove is curvature or interaction that comes
from the scale on which the response or the factor is measured.

.. _DOE-box-behnken-designs:

Box-Behnken designs
~~~~~~~~~~~~~~~~~~~~~~~~~~~~

A :index:`Box-Behnken design <pair: Box-Behnken designs; experiments>` (BBD) is a three-level
(:math:`-1, 0, +1`) response surface design that supports the same full second-order
(quadratic) model as the central composite design above. Box and Behnken (1960) constructed
them by combining two-level factorials with balanced incomplete block designs. Each non-centre
run sets a small group of factors to their extremes, a two-level factorial in that group, while
all the remaining factors are held at the centre. The group is a pair of factors for three to
five factors, and three factors for six and seven; with three factors the runs are the midpoints
of the edges of the experimental cube. Centre points are then replicated, to estimate the pure error and to stabilise
the prediction near the middle of the region.

.. _kg-box-behnken:

**The defining feature.** A BBD places no runs at the cube vertices: there is no run with every
factor simultaneously at its high or low setting. All the design points lie on a sphere of
radius :math:`\sqrt{2}` in coded units (:math:`\sqrt{3}` for six and seven factors), plus the
centre. This single
property is what separates a BBD from a central composite design (CCD), and it drives every
practical consequence. Because the extreme corner combinations are never required, a BBD is
attractive when the corners of the region are infeasible, unsafe, or physically meaningless:
high temperature with high pressure and high concentration all at once, for example. It also
keeps each factor at three operationally convenient settings, which simplifies the execution.

A BBD has these properties:

    *   it fits the full quadratic model: intercept, linear, two-factor interaction, and pure
        quadratic terms;
    *   it requires at least three factors, and does not exist for two;
    *   .. _kg-rotatability:

        it is rotatable for :math:`k = 4` (and :math:`k = 7`), and nearly rotatable for the other
        factor counts, including :math:`k = 3`, giving roughly uniform prediction variance at a
        fixed distance from the centre;
    *   it is spherical rather than cuboidal: the prediction quality is good in the interior, and
        degrades towards the corners, where there is no design support.

The run count, and how it compares with a rotatable CCD, is what usually decides the matter in
practice.

.. list-table:: Run counts for a Box-Behnken design.
    :header-rows: 1
    :widths: 22 20 32 18

    *   - Factors :math:`k`
        - Edge points
        - Centre points (typical)
        - Total runs
    *   - 3
        - 12
        - 3
        - 15
    *   - 4
        - 24
        - 3
        - 27
    *   - 5
        - 40
        - 6
        - 46
    *   - 6
        - 48
        - 6
        - 54
    *   - 7
        - 56
        - 6
        - 62

.. list-table:: Box-Behnken compared with central composite designs.
    :header-rows: 1
    :widths: 26 18 40

    *   - Aspect
        - Box-Behnken
        - Central composite
    *   - Factor levels
        - 3
        - 5 (rotatable) or 3 (face-centred)
    *   - Corner runs
        - none
        - yes (the factorial portion)
    *   - Region shape
        - spherical
        - spherical or cuboidal
    *   - Runs at :math:`k = 3`
        - 15
        - about 20
    *   - Sequential build
        - no
        - yes: augment a factorial with axial and centre points
    *   - Prediction at corners
        - weak
        - strong

For three and four factors a BBD is usually more economical than a rotatable CCD. The trade-off
is that a BBD cannot be assembled sequentially from a screening factorial, and it should not be
used when the corner conditions are themselves of interest, since the model is effectively
extrapolating there.

**Where they are used.** Box-Behnken designs are an optimisation-stage tool, reached once
screening has reduced the factor set to roughly three to five important continuous factors. They
are common in analytical method development and analytical quality by design (HPLC and other
separations), in pharmaceutical formulation and quality by design, in fermentation and
bioprocess optimisation, in extraction, and in food and beverage science. In each case the
appeal is the same: a compact second-order design that never asks for the dangerous or
impossible corner of the operating space.

There are three situations where a BBD is the wrong choice:

    *   with only two factors, or when the corner conditions must be explored: use a CCD, or a
        face-centred CCD;
    *   when a sequential path from screening to response surface modelling is planned: a CCD
        augments a factorial directly, whereas a BBD does not;
    *   with categorical factors, or hard constraints on the region: prefer an
        :ref:`optimal (D- or I-) design <DOE-optimal-designs>`.

`Factorial <https://factori.al/>`__, the designed-experiments app, generates Box-Behnken and
central composite designs for factors a reader enters, simulates their results from a process with
a known model, and analyses them, in the browser.

**Readings**

* Box, G.E.P. and Behnken, D.W.: "Some New Three Level Designs for the Study of Quantitative
  Variables", *Technometrics*, **2**, 455--475, 1960.
  `doi:10.1080/00401706.1960.10489912 <https://doi.org/10.1080/00401706.1960.10489912>`__
* Myers, Montgomery and Anderson-Cook, *Response Surface Methodology*, the chapter on
  second-order designs; and Montgomery, *Design and Analysis of Experiments*, the response
  surface chapter.


The general approach for response surface modelling
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

#.	Start at your baseline conditions and identify the main factors based on physics of the process, operator input, expert opinion input, and intuition. Also be aware of any constraints, especially for safe process operation. Perform factorial experiments (full or fractional factorials), completely randomized. Use the results from the experiment to estimate a linear model of the system:

	.. math::

		\hat{y} = b_0 + b_Ax_A + b_B x_B + b_C x_C  \ldots + b_{AB}x_Ax_B + b_{AC} x_A x_C + \ldots

#.	Far from the optimum the main effects are usually larger than the two-factor interactions. When that holds, the interaction terms are small enough to leave out of the direction calculation in the next step. Check it rather than assume it: if an interaction is comparable to or larger than the main effects, the simple gradient step below does not apply (see the note after this list). Any main effects that are not significant may be dropped for future iterations.

#.	Use the model to estimate the path of steepest ascent (or descent if minimizing :math:`y`):

	.. math::

		\dfrac{\partial \hat{y}}{\partial x_1} = b_1  \qquad\qquad \dfrac{\partial \hat{y}}{\partial x_2} = b_2 \qquad \ldots

	The path of steepest ascent is climbed. Move any one of the main effects, e.g. :math:`b_A` by a certain amount, :math:`\Delta x_A`. Then move the other effects: :math:`\Delta x_i = \frac{b_i}{b_A} \Delta x_A`. For example, :math:`\Delta x_C` is moved by :math:`\frac{b_C}{b_A} \Delta x_A`.

	.. _kg-steepest-ascent:

	This simple ratio is the gradient of the *first-order* (planar) part of the model, so it is a useful direction to climb while the main effects are large compared with the two-factor interactions, the curvature and the noise. If the two-factor interactions are similar to, or larger than, the main effects, the fitted surface is a twisted plane rather than a flat one, and the direction of steepest ascent turns as you move. In that case, do not follow the linear gradient blindly: draw the contour plot of the fitted model and read the next point off the surface, or move to a second-order design (:ref:`central composite design <DOE_central_composite_designs>`) that can describe the curvature.

	If any of the :math:`\Delta x_i` values are too large to safely implement, then take a smaller proportional step in all factors. Recall that these are coded units, so unscale them to obtain the move amount in real-world units. The direction itself depends on the factor ranges chosen for the coding, as shown for the bioreactor in the :ref:`two-variable example <DOE-RSM-coding-and-path>`.

#.	One can make several sequential steps until the response starts to level off, or if you become certain you have entered a different operating mode of the process.

#.	At this point you repeat the factorial experiment from step 1, making the last best response value your new baseline. This is also a good point to reintroduce factors that you may have omitted earlier. Also, if you have a binary factor; investigate the effect of alternating its sign at this point. These additional factorial experiments should also include center points.

#.	Repeat steps 1 through 5 until the linear model estimate starts to show evidence of curvature, or that the interaction terms start to dominate the main effects. This indicates that a plane no longer describes the surface, as happens near an optimum, and also on a ridge or near a saddle.

	-	.. _kg-curvature-check:

		.. _kg-center-mismatch:

		Curvature can be assessed by comparing the predicted center point, i.e. the model's intercept = :math:`b_0`, against the actual center point response(s). The difference between the factorial average and the centre average estimates the sum of the pure quadratic coefficients; a difference that is large compared with its standard error, :math:`s\sqrt{1/n_F + 1/n_C}`, indicates the response surface is curved.

#.	.. _kg-ccd:

	If there is curvature, add axial points to expand the factorial into a central composite design. Now estimate a quadratic model of the form:

	.. math::

		y = b_0 + b_1x_1 + b_2 x_2	+ \ldots + b_{12}x_1x_2 + \ldots + b_{11}x_1^2 + b_{22}x_2^2 +  \ldots

#.	.. _kg-contour-plot:

	Draw contour plots of this estimated response surface (all data analysis software packages have contour plotting functions) and determine where to place your sequential experiments. You can also find the model's :ref:`stationary point <DOE-RSM-canonical-analysis>` analytically by taking derivatives of the model function. It can be a maximum, a minimum or a saddle point, and canonical analysis tells which.


.. sidebar:: What is the response variable when optimizing more than one outcome?

	.. youtube:: https://www.youtube.com/watch?v=LrCvoK7Ve0Q&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=59

	.. _kg-multiple-responses:

	Response surface methods consider optimization of a single outcome, or response variable, called :math:`y`. In many instances we are interested in just a single response, but more often we are interested in a multi-objective response, i.e. there are trade-offs. For example we can achieve a higher production rate, but it is at the expense of more energy.

	.. _kg-single-combined-response:

	One way to balance all competing objectives is to rephrase the :math:`y` variable in terms of total costs, or better still, net profit. This makes calculating the :math:`y` value more complex, as we have to know the various costs and their relative weightings to calculate the profit. Now you have a single :math:`y` to work with. That is the route taken in the bioreactor example throughout this section.

	.. _kg-overlay-surfaces:

	Another way is to superimpose the response surfaces of two or more :math:`y`-variables. This is tremendously helpful when discussing and evaluating alternate operating points, because plant managers and operators can then visually see the trade-offs.

	Both routes, and a third that grades each response and optimizes the combination, are covered in the section on :ref:`multi-response optimization <DOE-multi-response-optimization>`, which continues this same bioreactor example with a second response measured alongside profit.

.. rubric:: Summary

#.	In the previous sections we used factorials and fractional factorials for screening the important factors. When we move to process optimization,  we are assuming that we have already identified the important variables. In fact, we might find that variables that were previously important, appear unimportant as we approach the optimum. Conversely, variables that might have been dropped out earlier, become important at the optimum.

#.	.. _kg-categorical-in-rsm:

	Response surface methods generally work best when the variables we adjust are numerically continuous. Categorical variables (yes/no, catalyst A or B) are handled by fixing them at one or the other value, and then performing the optimization conditional on those selected values. It is always worth investigating the alternative values once the optimum has been reached.

#.	Many software packages provide tools that help with an RSM study.
	The ``process_improve`` package used in this section is one: ``analyze_experiment`` fits a model
	and tests for curvature, and ``optimize_responses`` finds the stationary point of a fitted
	quadratic model and classifies it.

.. _DOE-EVOP:

Evolutionary operation
===========================

.. index::
	single: evolutionary operation (EVOP)
	see: EVOP; evolutionary operation (EVOP)

.. _kg-process-drift:

Evolutionary operation (EVOP) is a tool to help maintain a full-scale process at its optimum. Since the process is not constant, the optimum will gradually move away from its current operating point. Chemical processes drift due to things such as heat-exchanger fouling, build-up inside reactors and tubing, catalyst deactivation, and other slowly varying disturbances in the system.

.. _kg-evop:

EVOP is an iterative hunt for the process optimum by making small perturbations to the system. Similar to response surface methods, once every iteration is completed, the process is moved towards the optimum. The model used to determine the move direction and levels of next operation are from full or fractional factorials, or designs that estimate curvature, like the central composite design.

Because every experimental run is a run that is expected to produce saleable product (we don't want off-specification product), the range over which each factor is varied must be small. Replicate runs are also made to separate the signal from noise, because the optimum region is usually flat.

.. _kg-ref-box-1957:

Some examples of the success of EVOP and a review paper are in these readings:

- George Box: `Evolutionary Operation: A Method for Increasing Industrial Productivity <https://www.jstor.org/stable/2985505>`_", *Journal of the Royal Statistical Society* (Applied Statistics), **6**, 81 - 101, 1957.
- William G. Hunter and J. R. Kittrell, "`Evolutionary Operation: A Review <https://www.jstor.org/stable/1266686>`_", *Technometrics*, **8**, 389-397, 1966.

Current day examples of EVOP do not appear in the scientific literature much, because this methodology is now so well established.


..	Robust process operation
	============================

	* Process robustness lecture: https://ocw.mit.edu/OcwWeb/Mechanical-Engineering/2-830JSpring-2008/VideoLectures/index.htm
	* BHH(v2) has some discussion about this
