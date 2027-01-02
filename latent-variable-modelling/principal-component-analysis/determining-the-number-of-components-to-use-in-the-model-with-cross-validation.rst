.. _LVM_number_of_components:

Determining the number of components to use in the model with cross-validation
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	single: Q-squared statistic
	pair: number of components; latent variable modelling
	single: over-fitting

..	Any recorded values we have from a system, in |X|, can be broken down into 2 parts: the data structure that is systematic, :math:`\mathbf{TP}'`, and an error component, :math:`\textbf{E}`.

.. The problem of determining "*how many components*" is related to knowing when we have extracted all the systematic variables from the data, |X|, into the latent variable model, :math:`\mathbf{TP}'`. Step back for a minute and think what that means: it says we should stop adding latent variables to the model when there is no more systematic correlation remaining between the variables in |X|. That's all the PCA does: extract the variability in |X|. We should stop adding components when we have extracted, *reproducibly*, all systematic variation.

..	- scree plot
..	- size of eigenvalue: :math:`\sum_a^{a=K}{\lambda_a} = K`
..	- cross-validation

.. Check Q2 values: in ProMV they keep increasing, never decreasing.

:index:`Cross-validation <single: cross-validation>` is a general tool that helps to avoid over-fitting - it can be applied to any model, not just latent variable models.

As we add successive components to a model we are increasing the size of the model, |A|, and we are explaining the model-building data, |X|, better and better. (The equivalent in least squares models would be to add additional :math:`\mathbf{X}`-variable terms to the model.) The model's :math:`R^2` value will increase with every component. As the following equation shows, the variance of the :math:`\widehat{\mathbf{X}}` matrix increases with every component, while the residual variance in matrix :math:`\mathbf{E}` must decrease.

.. math::
	\mathbf{X} &= \mathbf{TP'} + \mathbf{E}  \\
	\mathbf{X} &= \widehat{\mathbf{X}} + \mathbf{E}  \\
	\text{Var}(\mathbf{X}) &= \text{Var}(\widehat{\mathbf{X}}) + \text{Var}(\mathbf{E})

Here the variance of a matrix, :math:`\text{Var}(\cdot)`, is taken as the sum of squares of its entries. The equation holds for any model where the :math:`\widehat{\mathbf{X}}` and :math:`\mathbf{E}` matrices are completely orthogonal to each other: :math:`\widehat{\mathbf{X}}'\mathbf{E} = \mathbf{0}` (a matrix of zeros), such as in PCA, PLS and least squares models.

There comes a point for any real data set where the number of components, |A| = the number of columns in :math:`\mathbf{T}` and :math:`\mathbf{P}`, extracts all systematic variance from :math:`\mathbf{X}`, leaving unstructured residual variance in :math:`\mathbf{E}`. Fitting any further components will start to fit this noise, and unstructured variance, in :math:`\mathbf{E}`.

Cross-validation for multivariate data sets was described by Svante Wold in his paper on `Cross-validatory estimation of the number of components in factor and principal components models <https://literature.learnche.org/item/12/cross-validatory-estimation-of-the-number-of-components-in-factor-and-principal-components-models>`_, in *Technometrics*, **20**, 397-405, 1978.

For a critical review of cross-validation procedures applied to component models, see `Bro, Kjeldahl, Smilde and Kiers (2008) <https://literature.learnche.org/item/110/cross-validation-of-component-models-a-critical-look-at-current-methods>`_, *Cross-validation of component models: A critical look at current methods*.

The general idea is to divide the matrix |X| into :math:`G` groups of rows. These rows should be selected randomly, but are often selected in order: row 1 goes in group 1, row 2 goes in group 2, and so on. We can collect the rows belonging to the first group into a new matrix called :math:`\mathbf{X}_{(1)}`, and leave behind all the other rows from all other groups, which we will call group :math:`\mathbf{X}_{(-1)}`. So in general, for the :math:`g^\text{th}` group, we can split matrix |X| into :math:`\mathbf{X}_{(g)}` and :math:`\mathbf{X}_{(-g)}`.

A row-wise cross-validation procedure asks to build the PCA model on the data in :math:`\mathbf{X}_{(-1)}` using |A| components. Then use data in :math:`\mathbf{X}_{(1)}` as new, testing data. In other words, we preprocess the :math:`\mathbf{X}_{(1)}` rows, calculate their score values, :math:`\mathbf{T}_{(1)} = \mathbf{X}_{(1)} \mathbf{P}`, calculate their predicted values, :math:`\widehat{\mathbf{X}}_{(1)} = \mathbf{T}_{(1)} \mathbf{P'}`, and their residuals, :math:`\mathbf{E}_{(1)} = \mathbf{X}_{(1)} - \widehat{\mathbf{X}}_{(1)}`.  We repeat this process, building the model on :math:`\mathbf{X}_{(-2)}` and testing it with :math:`\mathbf{X}_{(2)}`, to eventually obtain :math:`\mathbf{E}_{(2)}`.

After repeating this on :math:`G` groups, we gather up :math:`\mathbf{E}_{(1)}, \mathbf{E}_{(2)}, \ldots, \mathbf{E}_{(G)}` and assemble a type of residual matrix, :math:`\mathbf{E}_{A,\text{CV}}`, where the |A| represents the number of components used in each of the :math:`G` PCA models. The :math:`\text{CV}` subscript indicates that this is not the usual error matrix, :math:`\mathbf{E}`. The sum of squares of its entries, :math:`\text{Var}(\mathbf{E}_{A,\text{CV}})`, is called the prediction error sum of squares (PRESS). From this we can calculate a type of :math:`R^2` value. We don't call this :math:`R^2`, but it follows the same definition for an :math:`R^2` value. We will call it :math:`Q^2_A` instead, where |A| is the number of components used to fit the :math:`G` models.

.. math::
	Q^2_A = 1 - \dfrac{\text{Var}(\mathbf{E}_{A, \text{CV}})}{\text{Var}(\mathbf{X})}

We also calculate the usual PCA model on all the rows of |X| using |A| components, then calculate the usual residual matrix, :math:`\mathbf{E}_A`. This model's :math:`R^2` value is:

.. math::
	R^2_A = 1 - \dfrac{\text{Var}(\mathbf{E}_A)}{\text{Var}(\mathbf{X})}

The :math:`Q^2_A` is read in the same way as :math:`R^2`, but with two important differences. Like :math:`R^2`, it is a number less than 1.0 that indicates how well the testing data, in this case testing data that was generated by the cross-validation procedure, are explained by the model. The first difference is that :math:`Q^2_A` is usually smaller than the :math:`R^2` value, and unlike :math:`R^2` it can be negative, when the model predicts the held-out values worse than their column means do. The other difference is that :math:`Q^2_A` need not keep increasing with each successive component: after a certain number of components it can start to decrease. This decrease in :math:`Q^2_A` indicates the new component just added is not systematic: it is unable to explain the cross-validated testing data.

The decrease appears only when each held-out value is predicted without using that value, which is what the element-wise schemes described :ref:`below <LVM_q2_rowwise_caution>` do. With the row-wise procedure just described, :math:`Q^2_A` can only increase as components are added, so it cannot show where to stop.

.. interactive:: components
	:ask: Add noise. Does Q² still find the true number of components?

	.. figure:: ../../figures/pca/Q2-and-noise.png
		:align: center
		:width: 900px
		:alt: Two bar charts of R2 and Q2 for one to seven components. In both, R2 rises with every component. Left, little noise: Q2 rises to 0.78 at three components, which is the true number, and then falls. Right, much noise: Q2 is highest, 0.29, at one component, and is negative from four components onwards.

		Simulated data with 40 observations, 8 variables and three true components, at two levels of noise.

We often see plots such as this one, redrawn by the code below for the LDPE data used later in this section. The :math:`R^2` values are recomputed; the :math:`Q^2` values are the ones Simca-P 11.5 reported from its element-wise procedure, carried as recorded data because they come from a commercial package.

That package reports a *cumulative* :math:`Q^2`, which is a different statistic from the :math:`Q^2_A` defined above. It is built one component at a time. The prediction error sum of squares of component :math:`a`, :math:`\text{PRESS}_a`, is divided by :math:`\text{SS}_{a-1}`, the residual sum of squares that the model fitted with :math:`a-1` components leaves, and the cumulative value is one minus the product of these ratios (sections 16.5.5 and 16.8.1 of the SIMCA 15 User Guide):

.. math::
	Q^2_{\text{cum},A} = 1 - \prod_{a=1}^{A} \dfrac{\text{PRESS}_a}{\text{SS}_{a-1}}

Each component is compared with the variation that was left for it to explain, and not with the total variation in |X|, so the cumulative value falls when a ratio is above 1. The code below recovers the ratios from the recorded values. The fourth is 1.100: the package limits the ratio to 1.1 for a component that it finds not significant, and the values recorded from version 11.5 follow that rule.

.. code-block:: python

	import pandas as pd
	from plotly.subplots import make_subplots
	from process_improve.multivariate import PCA, MCUVScaler

	ldpe = pd.read_csv("https://openmv.net/file/LDPE.csv").iloc[:, 1:]
	components = list(range(1, 9))
	r2 = PCA(n_components=8).fit(MCUVScaler().fit_transform(ldpe)).r2_cumulative_.to_list()

	# Cumulative Q2 recorded from Simca-P 11.5, PCA on the same 54 rows and 19 columns
	q2_simca = [0.253787, 0.341342, 0.318556, 0.250411,
	            0.32386, 0.270315, 0.19828, 0.245897]
	print(f"R2: {r2[2]:.0%} to {r2[3]:.0%}; Q2: {q2_simca[2]:.0%} to {q2_simca[3]:.0%}")
	# R2: 66% to 75%; Q2: 32% to 25%

	# The ratio PRESS/SS of each component, recovered from the cumulative values
	left = [1.0] + [1 - q for q in q2_simca]
	ratios = [after / before for before, after in zip(left, left[1:])]
	print(", ".join(f"{ratio:.3f}" for ratio in ratios))
	# 0.746, 0.883, 1.035, 1.100, 0.902, 1.079, 1.099, 0.941

	fig = make_subplots(rows=1, cols=2, shared_yaxes=True)
	for col, values in ((1, r2), (2, q2_simca)):
	    fig.add_bar(x=components, y=values, text=[f"{v:.2f}" for v in values],
	                textposition="outside", showlegend=False, row=1, col=col)
	fig.add_vline(x=2.5, line_dash="dash", line_color="firebrick", row=1, col=2,
	              annotation_text="Q² is highest at 2 components")
	fig.update_xaxes(title_text="Component number", dtick=1)
	fig.update_yaxes(range=[0, 1.12])
	fig.update_yaxes(title_text="Cumulative R²", row=1, col=1)
	fig.update_yaxes(title_text="Cumulative Q² (Simca-P 11.5)", row=1, col=2)
	fig.show()

.. image:: ../../figures/pca/barplot-for-R2-and-Q2.png
	:alt: Cumulative R-squared beside cumulative Q-squared, which is highest at two components
	:scale: 60
	:width: 750px
	:align: center

The cut off for the number of components is not sharp. The highest :math:`Q^2` is at :math:`A=2`, and a 3rd component could be kept, depending on what it shows to the user and how interested they are in that component. Likely the 4th component, while boosting the :math:`R^2` value from 66% to 75%, is not really fitting any systematic variation. The :math:`Q^2` value drops from 32% to 25% when going from component 3 to 4. The fifth component shows :math:`Q^2` increasing again. Whether this is fitting actual variability in the data or noise is for the modeller to determine, by investigating that 5th component. These plots show that for this data set we would use between 2 and 5 components, with the highest :math:`Q^2` at 2, but not more.

Cross-validation, as this example shows, is never a precise answer to the number of components that should be retained when trying to learn more about a dataset. Many studies try to find the "true" or "best" number of components. This is a fruitless exercise; each data set means something different to the modeller and the objective for which the model was intended to assist.

The number of components to use should be judged by the relevance of each component. Use cross-validation as a guide, and always look at a few extra components and step back a few components; then make a judgement that is relevant to your intended use of the model.

However, cross-validation's objective is useful for predictive models, such as PLS, so we avoid over-fitting components. Models where we intend to learn from, or optimize, or monitor a process may well benefit from fewer or more components than suggested by cross-validation.

.. _LVM_q2_rowwise_caution:

**A caution: do not reconstruct a left-out row from its own values.** The row-wise procedure projects
each held-out row onto the loadings, :math:`\mathbf{T}_{(g)} = \mathbf{X}_{(g)} \mathbf{P}`, and then
reconstructs that same row from those scores. The scores used to predict the row are therefore
calculated from the very values we are trying to predict. As more components are added the loadings
span more of the measurement space, so the cross-validated reconstruction error can only shrink or
stay the same, even when the extra component is not real. As the number of components, |A|, approaches
the number of variables, :math:`K`, the held-out row is reproduced almost perfectly and :math:`Q^2_A`
approaches 1. The effect is strongest when there are few variables.

This weakness of the row-wise scheme is the central point of the Bro *et al.* (2008) review cited
earlier: a prediction must not use the value it is predicting. For the same reason, the
``process_improve`` package uses the element-wise k-fold scheme for PCA, ``cv_scheme="ekf"``
(described below), by default.

The remedy is older than the criticism. Wold's own 1978 paper left out individual *elements* of
:math:`\mathbf{X}`, a scattered group of cells at a time, and estimated each of them as a missing
value from a model that never used it. Eastment and Krzanowski (1982), *Technometrics*, **24**,
73-77, made the same property exact by a different route: an element is predicted from a model
fitted with its row deleted and one fitted with its column deleted, so it enters neither. The
row-wise procedure above is the later simplification, and it is the one the review argues against.

Either element-wise scheme keeps the prediction independent of the value being predicted. The
definition of :math:`Q^2_A` is unchanged; only the way each held-out value is predicted differs, and
with it the curve can turn over.

**Choosing the number of components robustly.** A single split into :math:`G` groups, of rows or, in
the element-wise k-fold scheme, of single cells, can move the recommended number of components up or
down by one or two, simply because of which rows or cells happened to land together. Three habits make the choice more reliable:

*	*Repeat the split.* Re-run the cross-validation several times with different random groupings and
	look at the spread of :math:`Q^2_A`, rather than trusting a single division of the data. A
	component that is real survives the reshuffling; one that is marginal does not.

*	*Avoid leaving out only one row at a time.* Leave-one-out cross-validation (:math:`G = N`) has
	only one possible split, so the spread of :math:`Q^2` over different splits cannot be measured.
	Seven to ten groups (:math:`G = 7` to :math:`10`), reshuffled a few times, give both an estimate
	and its spread.

*	*Prefer the simpler model when the difference is small.* Instead of taking the absolute best
	:math:`Q^2_A`, keep the *fewest* components whose cross-validated error is within one standard
	error of the best value, where the standard error is calculated across the folds of all the
	repeats. This "one standard error" rule (Hastie, Tibshirani and Friedman, 2009, *The Elements of
	Statistical Learning*, second edition, Springer, section 7.10) guards against
	adding a component that wins by a margin smaller than the noise in the estimate itself.

A complementary approach avoids splitting the data at all. A *randomization* (permutation) test asks
whether the structure captured by a candidate component is stronger than what the same data produce
after the values within each column have been shuffled independently of the other columns. That
removes the correlation between the columns and keeps each column's distribution; shuffling whole rows
would leave a PCA model unchanged. If a component is no better than the shuffled reference, it is not
retained. See Buja and Eyuboglu (1992), *Multivariate Behavioral Research*, **27**, 509-540, for the
test applied to principal components. For PLS, where the rows of |Y| are shuffled against |X|, see
Wiklund *et al.* (2007), *Journal of Chemometrics*, **21**, 427-439,
`DOI: 10.1002/cem.1086 <https://doi.org/10.1002/cem.1086>`_; Van der Voet (1994), *Chemometrics and
Intelligent Laboratory Systems*, **25**, 313-323, uses randomization to compare the prediction errors
of two models.

.. _LVM_q2_across_packages:

**The same data, two element-wise predictors.** The bar plot above is Simca-P's output. Simca-P
cross-validates a PCA by the Eastment and Krzanowski route, holding out rows to estimate the loadings
and columns to estimate the scores; its row-wise cross-validation is reserved for PLS. The same LDPE
data can be run through the ``process_improve`` package that accompanies this book, which holds out a
scattered group of cells and imputes them. Both work on the same 54 rows and 19 variables, and
fit the same eleven components. Their :math:`R^2` values agree to within :math:`5 \times 10^{-7}` at
every component, so whatever separates the two curves comes from the cross-validation, and from the
two statistics being defined differently (Simca-P's cumulative :math:`Q^2` against the :math:`Q^2_A`
of ``process_improve``), and not from the model underneath it.

.. code-block:: python

	# ldpe, loaded for the bar plot above, is passed raw. The element-wise
	# scheme centres and scales inside every fold, and measures its error
	# in that same space, so the units a column arrives in do not affect
	# its weight in the curve. That matters here: Mw carries 99.5% of the
	# sum of squares about the column means, in the raw units, and a
	# scheme measuring in the input units would
	# return Mw's own curve. Pass the raw block: one that is already
	# mean-centred and scaled to unit variance gives the same numbers, but
	# the library then warns, because scaling fitted on all the rows leaks
	# into every fold.
	#
	# cv_scheme="ekf" is the element-wise k-fold scheme: scattered single
	# cells of X are held out, and each is predicted from a model that
	# never used it. n_repeats reshuffles the folds; q2_se is the standard
	# error across all 35 folds (7 folds in each of the 5 repeats).
	chosen = PCA.select_n_components(ldpe, max_components=11, cv=7,
	                                 cv_scheme="ekf", n_repeats=5, random_state=42)
	print(chosen.q2.round(3).to_list())
	# [0.292, 0.404, 0.374, 0.343, 0.341, 0.24, 0.1, 0.193, 0.696, 0.85, 0.807]
	print(chosen.q2_se.round(3).to_list())
	# [0.016, 0.017, 0.021, 0.028, 0.039, 0.055, 0.064, 0.049, 0.017, 0.022, 0.016]
	print(chosen.n_components)    # the count with the best Q2 over all eleven
	# 10

	# The component count, among the first eight, with the lowest prediction
	# error in each of the five fold permutations (seven folds each).
	press = chosen.per_fold_press.iloc[:8]
	print([int(press.iloc[:, 7 * r : 7 * r + 7].sum(axis=1).idxmin()) for r in range(5)])
	# [5, 2, 2, 2, 5]

	# Q2 of each fold permutation on its own, at one, two and seven components:
	# the rise from one to two, then the fall from two to seven.
	by_perm = np.column_stack([press.iloc[:, 7 * r : 7 * r + 7].sum(axis=1) for r in range(5)])
	q2_perm = 1 - (1 - chosen.q2.to_numpy()[:8, None]) * by_perm / by_perm.mean(axis=1, keepdims=True)
	print((q2_perm[1] - q2_perm[0]).round(2).tolist())
	# [0.1, 0.12, 0.11, 0.11, 0.12]
	print((q2_perm[1] - q2_perm[6]).round(2).tolist())
	# [0.21, 0.45, 0.44, 0.35, 0.07]

	# The ratio PRESS/SS of components nine, ten and eleven, from the cumulative
	# Q2 that the commercial package recorded for them.
	late = [left[8]] + [1 - q for q in (0.774703, 0.963812, 0.990275)]
	ratios = [after / before for before, after in zip(late, late[1:])]
	print(", ".join(f"{ratio:.2f}" for ratio in ratios))
	# 0.30, 0.16, 0.27

	# Cumulative R2 of the model at nine and at ten components.
	r2_all = PCA(n_components=11).fit(MCUVScaler().fit_transform(ldpe)).r2_cumulative_
	print(f"{r2_all[9]:.1%} and {r2_all[10]:.1%}")
	# 99.1% and 99.9%

.. image:: ../../figures/pca/q2-across-packages.png
	:alt: Cross-validated Q-squared from two implementations on the same LDPE data
	:scale: 55
	:width: 800px
	:align: center

The shaded band on the element-wise curve is one standard error either side, calculated across the
35 folds (7 folds in each of the five fold permutations). That standard error, ``q2_se`` in the code
block above, runs from 0.016 at eleven components to 0.064 at seven components, and is widest in the dip between six and eight components.
Two features of the curve are large relative to it: the rise of 0.11 from one component to two, and
the fall of 0.30 from two components to seven. The rise is nearly the same in every fold
permutation, 0.10 to 0.12. The fall appears in every permutation, but its size depends on which
cells are held out together: from 0.07 to 0.45. The gaps between two, three, four and five
components (0.404, 0.374, 0.343 and 0.341) are each no more than about one to two standard errors, so the curve on its own does not separate
those component counts from one another; it does place all of them well above the value at seven
components.

The two curves track each other over the first eight components. They are different statistics, the
cumulative :math:`Q^2` and :math:`Q^2_A`, so it is the shape of each curve that is compared, and not
its height. Both reach their highest value at two components, 0.34 for Simca-P and 0.40 for the
element-wise scheme, and over those eight neither exceeds it again. That is the turnover described
:ref:`earlier in this section <LVM_number_of_components>`. The 0.40 is an average over five fold
permutations: taken one at a time, three of them have their lowest prediction error over those eight
components at two components and two of them at five. Two to five components, with the highest
averaged value at two, is the reading these data support. Two element-wise schemes that form their
predictions differently, and summarise them with different statistics, therefore read these data the
same way, which is more reassuring than either curve on its own.

Past the eighth component both curves climb steeply. The reason is in these simulated data: nine
components hold 99.1% of the variance and ten hold 99.9%, so the 19 variables lie almost exactly in
a ten-dimensional subspace. Once the model spans that subspace, a held-out cell is almost an exact
linear function of the other cells in its row, and it is predicted well. For Simca-P's curve the
product in its cumulative :math:`Q^2` adds to the climb. Components nine, ten and eleven have ratios
of 0.30, 0.16 and 0.27, each measured against the small residual left to that component and not
against the total, and three small ratios carry :math:`Q^2` to 0.99 whatever the ratios before them
were. Which part of the :math:`Q^2` curve to read depends on the purpose of the model: the early
maximum for the components that describe the main variation, the late rise for the count that
predicts a held-out cell best.

That has a practical consequence for anyone using an automatic rule. Asking for the
component count with the best :math:`Q^2` returns **ten** on this curve, because the late rise is
higher than the peak at two. Two changes each return the early maximum instead:

*	Stop the search before the late rise. Capping the search at eight components, or anywhere below
	it, returns two for this averaged curve. The cap has to be read from the curve, so it cannot be
	set before the cross-validation is run.

*	Use the incremental criterion rather than the best value. A criterion in the style of Wold's rule keeps
	a component only if it raises :math:`Q^2_A` by more than a set margin (0.01 by
	default), so it stops at the first
	component that fails the test and never sees the late rise. In ``process_improve`` this is
	``selection_rule="q2_increment"``, and it returns two on this data.

A rule that takes the maximum of the whole curve returns the count that predicts held-out cells best,
here ten. The choice of *where to stop looking* matters as much as the choice of criterion.


.. Determining the number of components by randomization
..
.. *	Concept of randomization is not new: Fisher's example of 5!6! playing cards for randomization of A/B fertilizer testing
.. *	The key is contrast a particular (statistical) outcome against a large body of data which could have only occurred by pure chance. We then calculate a risk value -- the risk of accepting the statistical outcome relative to the data occurring by chance.
.. *	In many cases our statistical outcome is clearly different to the randomized body of data <IMAGE OF histogram with a line to the far right>
.. *	In other cases it is clear the statistical outcome is quite similar to what could have occurred from chance alone.
.. *	There is obviously a transitionary area where the data analyst/modeller must make an informed decision. However, transferring the statistical value to a risk value is more interpretable in many cases, and can be understood even by non-experts (colleagues, managers and so forth, who are not statistically trained.)
..
.. *	Any statistic can be used: t's covariance with u (PLS objective function)
.. *	Eigenvalue in PCA?
..
.. *	PCA models?
.. *	Multiblock methods?
.. *	PLS-DA models? DOI:  10.1007/s11306-007-0099-6  (also see other paper by Westerhuis on this topic)
.. *	Batch data?
.. *	Does it work well for DOE data (the usual shortcoming for Q2 calculations)
.. *	Use a robust correlation estimate to guard against outliers in score correlations
.. 	*	https://www.jstor.org/stable/2349088
..
.. *	Risk metric more interpretably for automated model fitting (quite common nowadays)
.. *	Helpful to see the risk metric on a per-component basis, even if it is not used to determine the number of components.
..
.. *	Drawbacks: for dataset with large N, large K (batch datasets) the model rebuilding with :math:`G` in the order of 50 to 500 can be substantial. Contrast this to cross validation where the number of groups typically used is :math:`G = 7`.  Fortunately, this model rebuilding can be trivially parallelized, which is attractive on multicore CPUs, common on desktop computers.
..
.. PLS models
..
.. *	Statistic used: correlation between the :math:`t`-score and the :math:`u`-score
.. *	Details:
..
.. 	#.	Deflate the |X| and |Y| matrices from the previous component (for the first component, this would just be the data after preprocessing)
.. 	#.	Calculate the current component, called :math:`a`: we are going to test whether this :math:`a^\text{th}` additional component is significant or not
.. 	#.	Calculate the correlation between the :math:`t_a` and the :math:`u_a` score vectors: it is a number between 0 and 1, because these scores are positively correlated.
.. 	#.	Repeat a certain number, say :math:`G=1000` times:
..
.. 		*	randomize the rows in |X|, but not in |Y| (these are the same |X| and |Y| matrices that were just used to calculate the :math:`t_a` and the :math:`u_a` score vectors)
.. 		*	fit a PLS component to calculate the :math:`t_{a,g}` and the :math:`u_{a,g}` score vectors, where :math:`g = 1, 2, \ldots, G`
.. 		*	calculate the :math:`G` correlation values, in the same was as was done in step 3.
..
.. 	#.	Use the reference :math:`t_a` vs :math:`u_a` correlation, call it :math:`S_0`, and compare it to the :math:`G` other randomized correlation values, called :math:`S_1, S_2, \ldots, S_g, \ldots, S_G`. Determine whether or not to retain this :math:`a^\text{th}` component by assessing the risk.
..
.. 	One way to assess the risk that provides a clear signal whether or not to retain the component is to use a risk count of violations. We use two factors to make up the risk evaluation: the number of randomization trials that exceed the base statistic under test (:math:`S_0`), and the strength of the correlation, which is related to the PLS objective function.
..
.. 		*	Let risk = \frac{\text{number of}\,\,S_g\,\,\text{values exceeding}\,\,S_0}{G}
..
.. 			*	If risk :math:`\geq 0.08`, then ``points = points + 2``, as there is a high risk, one in 12 chance, we are accepting a component that should not be accepted.
..
.. 			*	or, if :math:`0.03 \leq \text{risk} < 0.08` then ``points = points + 1``  (moderately risky to accept this component)
..
.. 			*	or, if :math:`0.01 \leq \text{risk} < 0.03` then we accept the component without accumulating any points, however, but we might still add some points if the correlation, :math:`S_0` is small (see next step).
..
.. 			*	finally, if :math:`risk \leq 0.01` then accept the component unconditionally, since the risk is very low.
..
..
.. 				..	I'm reluctant to implement this: more complexity, hard to justify (ad hoc)
..
.. 					In addition, remove 1.0 risk points, or fewer if currently less than 1.0, from the current risk count. The reason is that sometimes we just cumulate half points (below) over several components, leading to early termination. See for example, the ISO_brightness.mat data file (Wiklund et al, 2007, J. Chemometrics paper DOI:10.1002/cem.1086)
..
.. 		*	Note that :math:`S_0` represents the correlation between :math:`t_a` and the :math:`u_a`, which is nothing more than a scaled version of the objective function of the PLS model, which each component is trying to maximize, subject to certain constraints. We accumulate risk based on the strength of this correlation as follows:
..
.. 			*	If :math:`S_0 \geq 0.50`, then we do not augment our risk, as this is a strong correlation
..
.. 			*	Or, if :math:`0.35 \leq S_0 < 0.50`, then ``points = points + 0.5`` (weak correlation between :math:`t_a` and :math:`u_a`)
..
.. 			*	Or, if :math:`S_0 \leq 0.35` then ``points = points + 1.0`` (very weak correlation between :math:`t_a` and :math:`u_a`)
..
.. 		We stop adding components when the total risk points *accumulated on the current and all previous components* equals or exceeds 2.0. We revert to the component where we had a risk points of 1.0 or less and stop adding components.
..
.. 	#.	Once we decide to accept this :math:`a^\text{th}` component then we deflate the |X| and |Y| matrices; increment the value of :math:`a` by one and repeat the process to decide whether the next component is significant.
..
..
.. Fitting :math:`G=1000` models can be prohibitive on some data sets, however this can be easily mitigated as follows. Fit :math:`G=200` permutations; if the risk is between 0.5% and 10%, then fit the greater number, say :math:`G=1000` permutations. Risk values outside this range will not likely change by using more permutations. The numbers of :math:`G=200` (fast) and :math:`G=1000` (slow) are just an example, and should obviously be adjusted in proportion to the size of the dataset.
