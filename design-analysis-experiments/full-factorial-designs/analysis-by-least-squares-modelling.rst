.. _DOE-analysis-by-least-squares:

Analysis by least squares modelling
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. _kg-coding:

.. youtube:: https://www.youtube.com/watch?v=f8HFKO7iGVU&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=40

Let's review the :ref:`original system (the one with little interaction) <DOE-two-level-factorials>` and analyze the experimental data using a least squares model. We represent the original data here, with the baseline conditions:

	.. tabularcolumns:: |l|c|c||c|

	+-----------+---------------+-----------------+--------------+
	| Experiment| :math:`T` [K] | :math:`S` [g/L] | :math:`y` [%]|
	+===========+===============+=================+==============+
	| Baseline  | **346 K**     | **1.50**        |              |
	+-----------+---------------+-----------------+--------------+
	| 1         | |-|  (338 K)  | |-| (1.25 g/L)  |  69          |
	+-----------+---------------+-----------------+--------------+
	| 2         | |+|  (354 K)  | |-| (1.25 g/L)  |  60          |
	+-----------+---------------+-----------------+--------------+
	| 3         | |-|  (338 K)  | |+| (1.75 g/L)  |  64          |
	+-----------+---------------+-----------------+--------------+
	| 4         | |+|  (354 K)  | |+| (1.75 g/L)  |  53          |
	+-----------+---------------+-----------------+--------------+

:factorial:`conversion`, the designed-experiments app, opens these four runs with their results, and fits this least squares model to them.

It is standard practice to represent the data from designed experiments in a centered and scaled form: :math:`\dfrac{\text{variable} - \text{center point}}{\text{range}/2}`. This gives the following values:

	*	:math:`T_{-} = \dfrac{338 - 346}{(354-338)/2} = \dfrac{-8}{8} = -1`
	*	:math:`S_{-} = \dfrac{1.25 - 1.50}{(1.75 - 1.25)/2} = \dfrac{-0.25}{0.25} = -1`

Similarly, :math:`T_{+} = +1` and :math:`S_{+} = +1`, while the center points (baseline experiment) would be :math:`T_{0} = 0` and :math:`S_{0} = 0`.

We will propose a least squares model that describes this system:

.. math::

	\text{Population model}: \qquad\qquad &y = \beta_0 + \beta_Tx_T + \beta_S x_S + \beta_{TS} x_Tx_S + \varepsilon\\
	\text{Sample model}: \qquad\qquad     &y = b_0 + b_Tx_T + b_S x_S + b_{TS} x_Tx_S + e\\

We have four parameters to estimate and four data points. This means when we fit the model to the data, we will have no residual error, because there are no degrees of freedom left. If we had replicate experiments, we would have degrees of freedom to estimate the error, but more on that later. Writing the above equation for each observation,

.. math::

	\begin{bmatrix} y_1\\ y_2\\ y_3 \\ y_4 \end{bmatrix} &=
	\begin{bmatrix} 1 & T_{-} & S_{-} & T_{-}S_{-}\\
	                1 & T_{+} & S_{-} & T_{+}S_{-}\\
	                1 & T_{-} & S_{+} & T_{-}S_{+}\\
	                1 & T_{+} & S_{+} & T_{+}S_{+}\\
	\end{bmatrix}
	\begin{bmatrix} b_0 \\ b_T \\ b_S \\ b_{TS} \end{bmatrix} +
	\begin{bmatrix} e_1\\ e_2\\ e_3 \\ e_4 \end{bmatrix}
	\\
	\begin{bmatrix} 69\\ 60\\ 64\\ 53 \end{bmatrix} &=
	\begin{bmatrix} 1 & -1 & -1 & +1\\
	                1 & +1 & -1 & -1\\
	                1 & -1 & +1 & -1\\
	                1 & +1 & +1 & +1\\
	\end{bmatrix}
	\begin{bmatrix} b_0 \\ b_T \\ b_S \\ b_{TS} \end{bmatrix} +
	\begin{bmatrix} e_1\\ e_2\\ e_3 \\ e_4 \end{bmatrix}\\
	\mathbf{y} &= \mathbf{X} \mathbf{b} + \mathbf{e}

Where the last line is a more compact representation. Notice then that the :ref:`matrices from linear regression <LS_multiple_X_MLR>` are:

.. math::

	\mathbf{X}^T\mathbf{X} &=
	\begin{bmatrix} 4   & 0   & 0   & 0\\
	                0   & 4   & 0   & 0\\
	                0   & 0   & 4   & 0\\
	                0   & 0   & 0   & 4
	\end{bmatrix} \\
	\mathbf{X}^T\mathbf{y} &= \begin{bmatrix} 246 \\ -20 \\ -12 \\ -2\end{bmatrix}
	\\
	\mathbf{b} = (\mathbf{X}^T\mathbf{X})^{-1}\mathbf{X}^T\mathbf{y} &=
	\begin{bmatrix} 1/4 & 0   & 0   & 0\\
	                0   & 1/4 & 0   & 0\\
	                0   & 0   & 1/4 & 0\\
	                0   & 0   & 0   & 1/4
	\end{bmatrix}
	\begin{bmatrix} 246 \\ -20 \\ -12 \\ -2\end{bmatrix}=
	\begin{bmatrix} 61.5 \\ -5 \\ -3 \\ -0.5 \end{bmatrix}\\

.. youtube:: https://www.youtube.com/watch?v=I2FKlFuUrow&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=41

.. _DOE_orthogonality:

Some things to note are (1) the :index:`orthogonality` of the columns of :math:`\mathbf{X}` and (2) the interpretation of these coefficients.

#.	.. _kg-orthogonality:

	Note how the :math:`\mathbf{X}^T\mathbf{X}` matrix has only zeros on the off-diagonals: it indicates that the columns of :math:`\mathbf{X}` are orthogonal to each other and confirms, algebraically, what we knew intuitively. The change we made in temperature, :math:`T`, was independent of the changes we made in substrate concentration, :math:`S`. This means that we can separately calculate *and interpret* the slope coefficients in the model.

#.	What is the interpretation of, for example, :math:`b_T = -5`?  Recall, from the section on :ref:`linear regression interpretation <MLR_coefficient_interpretation>`, that it is the effect of increasing the temperature by **1 unit**. In this case, the :math:`x_T` variable has been normalized, but this slope coefficient represents the effect of changing :math:`x_T` from 0 to 1, which in the original units of the variables is a change from 346 to 354 K, that is, an 8 K increase in temperature. It equally well represents the effect of changing :math:`x_T` from :math:`-1` to 0: a change from 338 K to 346 K decreases conversion by 5%. Because the model has an interaction term, this holds at the baseline substrate level, :math:`x_S = 0`; at another substrate level the slope is :math:`b_T + b_{TS}x_S`.

	Similarly, the slope coefficient for :math:`b_S = -3` represents the expected decrease in conversion when :math:`S` is increased from 1.50 g/L to 1.75 g/L.

	.. _kg-intercept:

	.. _kg-coefficient:

	Now contrast these numbers with those in the :ref:`graphical analysis done previously <DOE-two-level-factorials-main-effects>` and repeated below. They are the same, as long as we are careful to interpret them as the change over **half the range**.

	.. _kg-ex-two-factor:

	.. image:: ../../figures/doe/factorial-two-levels-two-variables-with-analysis.png
		:alt: A square with the conversion at each corner, for temperature T at 338 K and 354 K on the horizontal axis and substrate concentration S at 1.25 and 1.75 g/L on the vertical axis: 69 at low T and low S, 60 at high T and low S, 64 at low T and high S, and 53 at high T and high S. Two ovals join the values at each temperature, and a note gives the effect of substrate concentration: 53 - 60 = -7 and 64 - 69 = -5, an average of -6% per 0.5 g/L, or -3% per 0.25 g/L. Two ovals join the values at each concentration, and a note gives the effect of temperature: 53 - 64 = -11 and 60 - 69 = -9, an average of -10% per 16 K, or -5% per 8 K.
		:align: center
		:scale: 45

	The 61.5 term in the least squares model is the expected conversion at the baseline conditions. Notice from the least squares equations how it is just the average of the four experimental values: no run at the center is among the values the model was fitted to. The baseline itself was run in the :ref:`one-at-a-time example <DOE-COST-approach>`, and gave approximately 63%. With a single baseline run, that gap of 1.5 is consistent with the slight curvature of the surface plotted in the previous section, but does not establish it.

Let's return to the :ref:`system with high interaction <DOE-two-level-factorials-interaction-effects>` where the four outcome values in standard order were
77, 79, 81 and 89. Looking back, the baseline operation was :math:`T` = 395 K and :math:`S = \frac{1.25 + 0.5}{2}` = 0.875 g/L; you should prove to yourself that the least squares model is

	.. math::

		y = 81.5 + 2.5 x_T + 3.5 x_S + 1.5 x_T x_S

The interaction term can now be readily interpreted: it adds 1.5 units of conversion when temperature and substrate concentration are at the same level (both high or both low), and subtracts 1.5 units when they are at opposite levels. It is half the interaction of 3 calculated by hand in the previous section, because a coefficient is the change over half the range. If :math:`T` is at the high level and :math:`S` is at the low level, then the least squares model shows that conversion is expected at :math:`81.5 + 2.5 - 3.5 - 1.5 = 79`. The interaction term has *decreased* conversion by 1.5 units.

	.. image:: ../../figures/doe/factorial-two-level-surface-with-interaction-cropped.png
		:align: right
		:scale: 40
		:width: 900px
		:alt: Nonlinear response surface with the fitted least-squares surface below it

Finally, out of interest, the nonlinear surface that was used to generate the experimental data for the interacting system is shaded in the illustration. In practice we never know what this surface looks like, but we estimate it with the least squares surface, which appears as the grid below the nonlinear surface (the figure's legend calls it a plane). Because of the interaction term this fitted surface is not a plane: it is twisted. The corners of the box are outer levels at which we ran the factorial experiments.

The fitted surface passes exactly through the four corner values, because we have used the four values to estimate four model parameters. There are no degrees of freedom left, and the model's residuals are therefore zero. Obviously, the linear model will be less accurate away from the corner points when the true system is nonlinear, but it is a useful model over the region in which we will use it later in the :ref:`section on response surface methods <DOE-RSM>`.
