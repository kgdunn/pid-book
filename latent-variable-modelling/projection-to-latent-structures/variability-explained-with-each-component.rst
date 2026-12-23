Variability explained with each component
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

We can calculate :math:`R^2` values, since PLS explains both the |X|-space and the |Y|-space. We use the :math:`\mathbf{E}_a` matrix to calculate the cumulative variance explained for the |X|-space.

.. math::
	R^2_{\mathbf{X}, a, \text{cum}} = 1 - \dfrac{\text{Var}(\mathbf{E}_a)}{\text{Var}(\mathbf{X}_{a=1})}

Before the first component is extracted we have :math:`R^2_{\mathbf{X}, a=0, \text{cum}} = 0.0`, since :math:`\mathbf{E}_{a=0} = \mathbf{X}_{a=1}`. After the first component, the residuals, :math:`\mathbf{E}_{a=1}`, will have decreased, so :math:`R^2_{\mathbf{X}, a, \text{cum}}` will have increased. The variance of a matrix is the sum of squares of its entries, as :ref:`defined for PCA <LVM_PCA_R2_values>`.

We can construct similar :math:`R^2` values for the |Y|-space using the :math:`\mathbf{Y}_a` and :math:`\mathbf{F}_a` matrices. Furthermore, we construct in an analogous manner the :math:`R^2` values for each column of :math:`\mathbf{X}_a` and :math:`\mathbf{Y}_a`, exactly as :ref:`we did for PCA <LVM_PCA_R2_values>`.

These :math:`R^2` values help us understand which components best explain different sources of variation. Bar plots of the :math:`R^2` values for each column in |X| and |Y|, after a certain number of |A| components are one of the best ways to visualize this information.

.. _LVM-PLS-number-of-components:

How many components?
^^^^^^^^^^^^^^^^^^^^^^

For PLS the number of components is chosen by how well the model predicts the |Y|-space on data it has
not yet seen, rather than by how much variance it explains in |X|. The tool is the same
cross-validation described for :ref:`PCA <LVM_number_of_components>`, but the residuals that matter are
those of |Y|. Leaving out one group of rows at a time as testing data, we predict their |Y| values and
gather their prediction error into :math:`Q^2_Y`, the cross-validated :math:`R^2` of the |Y|-space.
As with PCA, :math:`Q^2_Y` is smaller than :math:`R^2_Y`, and it stops rising, then falls, once a
component no longer improves prediction.

The ``process_improve`` package computes this with ``PLS.select_n_components``. It re-derives the
centring and scaling inside each cross-validation fold, so the testing data do not enter the model
that predicts them, and it applies the one-standard-error rule described for
:ref:`PCA <LVM_number_of_components>`: keep the fewest components whose cross-validated error is within
one standard error of the best.

.. code-block:: python

	import pandas as pd
	from process_improve.multivariate import PLS

	# Cheddar-cheese data: predict the sensory Taste (Y) from three
	# chemical measurements (X). The same data set is used in the PLS
	# exercises at the end of this section.
	cheese = pd.read_csv("https://openmv.net/file/cheddar-cheese.csv")
	Y = cheese[["Taste"]]
	X = cheese[["Acetic", "H2S", "Lactic"]]

	# Raw X and Y may be passed: the scaling is fit inside every fold.
	result = PLS.select_n_components(X, Y, random_state=0)
	print(result.n_components)                     # 1
	# One value per number of components, A, from one to three:
	print(result.rmsecv["total"].round(2).tolist())         # [10.88, 11.02, 11.08]
	print(result.r2y_validated["total"].round(3).tolist())  # [0.537, 0.525, 0.519]

For this small data set cross-validation retains a single component. The cross-validated
:math:`Q^2_Y` is highest at :math:`A = 1` (0.54) and edges down as further components are added, so the
second and third components do not improve the prediction of Taste.

There is one column per target, and two that summarise them. With a single target, as here,
they agree. With several they need not: ``total`` pools the targets on their original scale,
so a target with a wide range decides it almost alone, while ``scaled_total`` averages the
per-target values and gives each the same weight. Which to read follows from the question:
``scaled_total`` treats the targets as equally important, and is the one to compare against a
fitted :math:`R^2_Y` computed on scaled data. The
:ref:`multiblock case study <APPS_batch_case_fmc>` shows a block where the two disagree on
which set of predictors is better. Here the one-standard-error rule
and the plain minimum of the error curve agree; on data sets where the error curve is flat near its
minimum the one-standard-error rule returns the more parsimonious model.

Cross-validation on |Y| stops adding components once the prediction of |Y| stops improving. When the
|X|-space itself must also be well described, for example to monitor the squared prediction error of a
process, one or two components beyond the cross-validated number are sometimes retained so that |X| is
modelled as well.

.. _LVM-PLS-dropped-component:

Why a component that points the right way can still be dropped
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Each component adds a correction to every prediction, and the model sets the size of that correction
from the rows it was fitted on. On testing data the correction tends to be too large, because part of
what the model fitted is noise that belongs to those rows only. The prediction error on the testing
data therefore rises with a component whenever the true change is less than half its correction, even
if the correction points the right way. Above one half the error falls, but the one-standard-error
rule keeps the component only if the error falls by more than one standard error.

Half is the break-even point. Suppose a component raises a cheese's predicted taste by 4 units. If the
cheese's taste is really 4 units above the earlier prediction, the error falls from 4 to 0. If it is 2
units above, the prediction moves from 2 units too low to 2 units too high, and the error is unchanged.
If it is only 1.4 units above, the error grows from 1.4 to 2.6, although the correction pointed the
right way.

In one round of cross-validation each row is left out of one fold model, and a fold's left-out rows are
its testing data. Call :math:`\delta_i` the correction that component :math:`a` makes to the prediction
of test row :math:`i`, computed by the fold model that did not see that row, and :math:`r_i` the
prediction error before that correction: the actual |Y| value minus the prediction from the first
:math:`a-1` components. Call :math:`b_a` the least-squares slope of :math:`r_i` on :math:`\delta_i`
through the origin.
It is 1 when the testing data follow the corrections exactly, and 0 when they do not follow them at
all. The prediction error sum of squares, PRESS, then changes by

.. math::

	\text{PRESS}_{a-1} - \text{PRESS}_a = \sum_i r_i^2 - \sum_i \left(r_i - \delta_i\right)^2
	= \left(2 b_a - 1\right) \sum_i \delta_i^2

so the prediction error falls, and :math:`Q^2_Y` rises, only when :math:`b_a` is above one half.

The ``compare_cv_criteria`` function reports :math:`b_a` for every component, among other checks. It
runs a single seven-fold cross-validation, not the five folds repeated ten times that
``select_n_components`` ran, so its :math:`Q^2_Y` values differ slightly from those printed there.
The block below also computes :math:`b_a` from the fold models directly, one test cheese at a time,
which is what the figure draws.

.. code-block:: python

	import numpy as np
	from process_improve.multivariate import compare_cv_criteria

	# n_cv_permutations: the number of shuffles behind the p-value of r_cv, used further on.
	checks = compare_cv_criteria(X, Y, max_components=2, random_state=0, n_cv_permutations=1999)
	print(checks.table["slope_ratio"].round(2).tolist())  # [0.93, 0.36]
	print([f"{q2:.3f}" for q2 in checks.table["q2y"]])    # ['0.556', '0.545']

	# For every test cheese: the correction component a makes to its predicted taste
	# (delta in the text), and its prediction error before that correction (r).
	correction = np.zeros((len(X), 2))
	error_before = np.zeros((len(X), 2))
	fold_weights = []
	for fit_rows, test_rows in checks.cv_splits:
	    before = np.full(len(test_rows), Y.iloc[fit_rows, 0].mean())  # a = 0: the fold mean
	    for a in (1, 2):
	        fold_model = PLS(n_components=a).fit(X.iloc[fit_rows], Y.iloc[fit_rows])
	        after = fold_model.predict(X.iloc[test_rows]).to_numpy().ravel()
	        correction[test_rows, a - 1] = after - before
	        error_before[test_rows, a - 1] = Y.iloc[test_rows, 0].to_numpy() - before
	        before = after
	    fold_weights.append(fold_model.x_weights_.to_numpy())

	test_slope = (correction * error_before).sum(axis=0) / (correction**2).sum(axis=0)
	print(test_slope.round(2))  # [0.93 0.36]

	# The slope of component 2 without the cheese that has the largest correction:
	rest = np.abs(correction[:, 1]) < np.abs(correction[:, 1]).max()
	rest_slope = (correction[rest, 1] * error_before[rest, 1]).sum() / (correction[rest, 1] ** 2).sum()
	print(f"{rest_slope:.2f}")  # 0.76

.. code-block:: python

	import plotly.graph_objects as go
	from plotly.subplots import make_subplots

	fig = make_subplots(rows=1, cols=2, subplot_titles=["Component 1", "Component 2"])
	for a in (0, 1):
	    reach = 1.08 * np.abs(correction[:, a]).max()
	    high = 1.1 * np.abs(error_before[:, a]).max()
	    ends = np.array([-reach, reach])
	    # A correction delta reduces a cheese's error r when delta * (2 r - delta) > 0: shade that region.
	    fig.add_scatter(x=[0, reach, reach, 0, 0, None, 0, -reach, -reach, 0, 0],
	                    y=[0, reach / 2, high, high, 0, None, 0, -reach / 2, -high, -high, 0],
	                    mode="lines", fill="toself", fillcolor="rgba(120, 190, 100, 0.25)", line={"width": 0},
	                    name="where the correction reduces a cheese's error",
	                    showlegend=(a == 0), row=1, col=a + 1)
	    for slope, name, style in ((1.0, "correction exactly right", {"color": "black"}),
	                               (0.5, "break-even", {"color": "orange", "dash": "dot"}),
	                               (test_slope[a], "slope on the testing data", {"color": "darkblue", "dash": "dash"})):
	        fig.add_scatter(x=ends, y=slope * ends, mode="lines", name=name, line=style,
	                        showlegend=(a == 0), row=1, col=a + 1)
	    fig.add_scatter(x=correction[:, a], y=error_before[:, a], mode="markers",
	                    name="test cheese (one row of the testing data)", marker={"color": "darkblue"},
	                    showlegend=(a == 0), row=1, col=a + 1)
	    fig.update_xaxes(title_text=f"correction by component {a + 1} (change in predicted taste)",
	                     row=1, col=a + 1)
	fig.update_yaxes(title_text="prediction error before the component (actual - predicted)", row=1, col=1)
	fig.show()

.. _LVM-PLS-testing-slope-figure:

.. figure:: ../../figures/pls/pls-heldout-slope-ratio.png
	:alt: Test cheeses: the correction each component makes, against the prediction error before it
	:width: 750px
	:align: center

	Each dot is one cheese, a row of the testing data of its fold, predicted by the fold model that did
	not see it. The horizontal axis is the correction the component makes to its predicted taste, and the
	vertical axis the prediction error before that correction. On the solid line the correction removes
	the error exactly. In the shaded region the correction reduces a cheese's error, and the component
	lowers the prediction error overall when the dashed slope through all the dots lies there, above the
	dotted line at one half. The first component's slope does. With this fold assignment the second
	component's slope is positive but falls below it, and it rests on few cheeses: without the cheese
	furthest to the right it is 0.76.

The slope of the second component depends on how the 30 cheeses are dealt into folds. The block below
repeats the seven-fold cross-validation with 100 fold assignments, and then leaves out one cheese at a
time, which has no assignment to choose.

.. code-block:: python

	# n_cv_permutations=0 skips the shuffles, which the slope does not use.
	slopes = np.array([
	    compare_cv_criteria(X, Y, max_components=2, random_state=seed, n_cv_permutations=0)
	    .table["slope_ratio"].iloc[1]
	    for seed in range(100)
	])
	# The median slope of component 2, and the fraction of fold assignments with it above one half:
	print(f"{np.median(slopes):.2f}, {np.mean(slopes > 0.5):.2f}")  # 0.55, 0.57

	one_out = compare_cv_criteria(X, Y, max_components=2, cv=len(X), n_cv_permutations=0)
	print(f"{one_out.table['slope_ratio'].iloc[1]:.2f}")  # 0.55

For these cheeses the slope of the second component is near one half: 0.36 with the fold assignment
in the figure, above one half in 57% of the fold assignments, and 0.55 when one cheese is left out at
a time. The 30 cheeses cannot show whether the component improves the predictions for the testing
data, and the one-standard-error rule then keeps the smaller model.

Whether the second component is only noise is a separate question. The ``r_cv`` column is the
correlation, on the testing data, between the component's score and the prediction error it has left
to explain, after each fold model has divided that error by its own loading for |Y|. For the second
component it is positive. It is a different quantity from the slope, although both round to 0.36 here.
With 30 cheeses, though, it cannot be told apart from chance: when the tastes are shuffled among the
cheeses, which removes any real relation, a correlation at least this large turns up in about 7% of the
shuffles.

Its weights keep the same pattern in every fold model, Acetic against H2S. Fold models share most of
their cheeses, though, so their agreement understates the uncertainty: the angle between fold models
that ``compare_cv_criteria`` reports, scaled up to allow for the shared rows, is 28 degrees for the
second component, against 7 degrees for the first.

.. code-block:: python

	print(checks.table["r_cv"].round(2).tolist())           # [0.76, 0.36]
	# 0.0005 is the smallest value that 1999 shuffles can return.
	print([f"{p:.4f}" for p in checks.table["r_cv_p"]])     # ['0.0005', '0.0730']
	print([f"{angle:.0f}" for angle in checks.table["angle_component_deg"]])  # ['7', '28']

	full_weights = checks.global_model.x_weights_.to_numpy()
	fig = make_subplots(rows=1, cols=2, shared_yaxes=True,
	                    subplot_titles=["Weights of component 1", "Weights of component 2"])
	for a in (0, 1):
	    fig.add_bar(x=list(X.columns), y=full_weights[:, a], name="all 30 cheeses",
	                marker_color="lightgrey", showlegend=(a == 0), row=1, col=a + 1)
	    for k, weights in enumerate(fold_weights):
	        # The sign of a component is arbitrary: align each fold's to the full model.
	        aligned = weights[:, a] * np.sign(weights[:, a] @ full_weights[:, a])
	        fig.add_scatter(x=list(X.columns), y=aligned, mode="markers", name="fold models",
	                        marker={"color": "white", "line": {"color": "darkblue", "width": 1.5}},
	                        showlegend=(a == 0 and k == 0), row=1, col=a + 1)
	fig.show()

.. _LVM-PLS-fold-weights-figure:

.. figure:: ../../figures/pls/pls-fold-weights.png
	:alt: Weights of components 1 and 2 in the full model and in each of the seven fold models
	:width: 700px
	:align: center

	The bars are the weights of the model fitted to all 30 cheeses, and the dots those of the seven fold
	models. Every fold model gives the second component a positive weight on Acetic and a negative weight
	on H2S; its small weight on Lactic changes sign from fold to fold.

The second component is a contrast of Acetic against H2S that recurs in every fold model, but it
carries too little of the taste for 30 cheeses to show that it improves the prediction. A model used
only to predict taste has no use for it. A model that must also describe the chemistry of the cheeses,
as :ref:`inverting the model <LVM-PLS-inversion-components>` requires, keeps it, with the caveat set
out there: the sign pattern of the component is stable, but the direction of the null space built from
it is poorly determined by 30 cheeses.


.. Common questions about PLS models
.. ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
..
.. .. _LVM-PLS-what-in-X-and-Y:
..
.. What goes in |X| and what goes in |Y| ?
.. ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
..
.. .. Still to come.
..
.. .. 	* handles collinear variables
.. .. 	* handles multiple Y
.. .. 	* PLS1 vs PLS2
.. ..
.. .. Uses:
.. ..
.. .. 	* Predictive modelling; QSAR
.. .. 	* Monitoring
..
..
.. One Y or many Y's?
.. ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
..
.. .. Still to come.
..
.. .. Do PLS2 first, then do PLS1 if the Y's are relatively orthogonal.
..
.. .. Wold 2001, p 116
..
..
.. .. _LVM-PLS-number-of-components:
..
.. How many components?
.. ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
..
.. .. Still to come.
..
.. .. One technique to estimate Q2 is by cross-validation. This method consists of dividing the data into a number of groups. Models are built with a group of data left out – one group at a time. With each model, the corresponding omitted data are predicted and the total prediction error sum of squares calculated. Q2, like R2, varies between 0 and 1, where values closer to 1 indicate better prediction ability. The Q2 value will always be smaller than R2. Finally, Q2 is used to select the number of principal components (model complexity) to avoid over-fitting. PLS models can be converted to a standard linear regression form as given by the following equation:
..
.. .. Almost all software packages will use cross-validation for PLS to determine the number of components. The cross-validation for PLS only considers the predictive capability of |Y|; in other words the cross-validation criterion stops adding components once the variance explained in |Y| starts to drop off.
..
.. .. This is perfectly adequate in many cases; but is certain instances we would also like the |X|-space to be well explained. For example, when building a monitoring model, we would like to also monitor the SPE from the |X|-space. Fortunately, in many cases, just adding one or two components manually, beyond the number from cross-validation will achieve the objective of additionally modelling the |X|-space.
..
.. .. * Wold 2001, p 116
.. .. * Why can we have more than 1 PC when there is only a single y?
..
.. .. _LVM-PLS-on-new-data:
..
.. How do I use a PLS model on new data?
.. ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
..
.. .. Still to come.


.. What is the difference between |W| and |P|?
.. ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
..
.. This question is best answered by first reading the subsection above called ":ref:`How do I use a PLS model on new data <LVM-PLS-on-new-data>`". After that, please read the description of deflation in the section on the :ref:`NIPALS algorithm for PLS <LVM_PLS_calculation>`.

.. Comparison to MLR
.. ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
..
.. .. Still to come.
..
.. The properties of PLS
.. ~~~~~~~~~~~~~~~~~~~~~~~~
..
.. For reference, we list some properties of the PLS model structure:
..
.. *	The |A| vectors in the columns on :math:`\mathbf{W}` are orthogonal to each other: :math:`w_i \perp w_j` where :math:`i \neq j`, and :math:`i, j = 1, 2, \ldots, A`.
.. *	The vectors :math:`t_i` in the scores, |T|, are mutually orthogonal.
.. *	The vectors :math:`w_i` are orthogonal to the vectors :math:`p_j`, only for :math:`i \leq j`.
..
.. More still to come.
..
.. ..	u't = (c'c)^{-1}(c'Y') t
.. .. * Is c'c = 1 for each component?  I.e. can we see the u's as an orthogonal projection onto the loadings for Y?  They are not unit length and they are not orthogonal. So we cannot make that claim.
