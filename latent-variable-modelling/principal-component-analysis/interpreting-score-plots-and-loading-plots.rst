.. _LVM_interpreting_scores:

Interpreting score plots
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	pair: interpret score plot; latent variable modelling
	single: score plot

Before summarizing some points about how to interpret a score plot, let's quickly repeat what a score value is. There is one score value for each observation (row) in the data set, so there are :math:`N` score values for the first component, another :math:`N` for the second component, and so on.

The score value for an observation, for say the first component, is the distance from the origin, along the direction (loading vector) of the first component, up to the point where that observation projects onto the direction vector. We repeat :ref:`an earlier figure here <LVM_PCA_geometric_interpretation>`, which shows the projected values for 2 of the observations.

.. image:: ../../figures/pca/geometric-PCA-5-first-component-with-projections.png
	:alt: A centred swarm of points in the axes x1, x2 and x3, with a line through the origin labelled 1st component. Two points are joined to the line by perpendicular lines; the distance from the origin to where each perpendicular meets the line is the score of that point.
	:scale: 40
	:width: 900px
	:align: center

We used :ref:`geometric concepts in another section <LVM_mathematical_geometric_derivation>` that showed we can write: :math:`\mathbf{T} = \mathbf{X}\mathbf{P}` to get all the scores value in one go. In this section we are plotting values from the columns of :math:`\mathbf{T}`. In particular, for a single observation, for the :math:`a^\text{th}` component:

.. math::
	t_{i,a} = x_{i,1}\,\, p_{1,a} + x_{i,2}\,\, p_{2,a} + \ldots + x_{i,k}\,\, p_{k,a} + \ldots + x_{i,K}\,\, p_{K,a}

The first score vector, :math:`\mathbf{t}_1`, explains the greatest variation in the data; it is considered the most important score from that point of view, at least when we look at a data set for the first time. (After that we may find other scores that are more interesting). Then we look at the second score, which explains the next greatest amount of variation in the data, then the third score, and so on. Most often we will plot:

	*	time-series plots of the scores, or sequence order plots, depending on how the rows of |X| are ordered

	*	scatter plots of one score against another score

An important point with PCA is that every row of |X| is multiplied by the same loadings in |P|, so two rows that are similar in |X| have similar scores in :math:`\mathbf{T}`. We can see this quite easily using the previous equation. Imagine two similar observations taken from a process at different points in time. It would be quite hard to identify those similar points by looking at the :math:`K` columns of raw data, especially when the two rows are not close to each other. But with PCA, these two similar rows are multiplied by the same coefficients in |P| and will therefore give similar values of :math:`t`. So score plots allow us to rapidly locate similar observations.

The converse needs care. Two rows with similar scores are similar only in the part of |X| that the :math:`A` components describe, so check that both also have a small :ref:`SPE <LVM_geometric_predictions>`, their distance off the model plane.

When investigating score plots we look for *clustering*, *outliers*, time-based *patterns*. We can also colour-code our plots to be more informative. Let's take a look at each of these.

**Clustering**

We usually start by looking at the :math:`(\mathbf{t}_1, \mathbf{t}_2)` scatterplot of the scores, the two directions of greatest variation in the data. As just previously explained, observations in the rows of |X| that are similar will fall close to each other, i.e. they cluster together, in these score plots. Here is an example of a score plot, calculated from data from a fluidized catalytic cracking (FCC) process [Taken from the Masters thesis of Carol Slama (McMaster University, p 78, 1991)].

.. _LVM_slama_thesis_screenshot_:

.. image:: ../../figures/examples/refinery-troubleshooting/score-plot.png
	:alt:	Screenshot from thesis; used with permission (see gmail email on 16 December 2011)
	:scale: 50
	:width: 750px
	:align: center


It shows how the process was operating in region A, then moved to region B and finally region C. This provides a 2-dimensional window into the movements from the :math:`K=147` original variables.

**Outliers**

Outliers are readily detected in a score plot, and using the equation below we can see why. Recall that the data in |X| have been centered and scaled, so the :math:`x`-value for a variable that is operating at the mean level will be roughly zero. An observation that is at the mean value for all :math:`K` variables will have a score vector of :math:`\mathbf{t}_i = [0, 0, \ldots, 0]`. An observation that is unusual when the variables are considered together is called a :index:`multivariate outlier <single: multivariate outlier>`; it need not be unusual in any single variable. One kind has one or more score values that are far from zero, and will show up on the outer edges of the score scatterplots. The other kind lies far off the model plane, and shows up in the :ref:`SPE <LVM_geometric_predictions>` instead.

Sometimes all it takes is for one variable, :math:`x_{i,k}` to be far away from its average to cause :math:`t_{i,a}` to be large:

.. math::
	t_{i,a} = x_{i,1}\,\, p_{1,a} + x_{i,2} \,\, p_{2,a} + \ldots + x_{i,k} \,\, p_{k,a} + \ldots + x_{i,K} \,\, p_{K,a}

But usually it is a combination of more than one :math:`x`-variable. There are :math:`K` terms in this equation, each of which *contribute* to the score value. A bar plot of each of these :math:`K` terms, :math:`x_{i,k} \,\, p_{k,a}`, is called a :index:`contribution plot <single: contribution plot>`. It shows which variable(s) most contribute to the large score value.

As an example from the :ref:`food texture data <LVM_food_texture_example>` from earlier, we saw that observation 33 had a large negative :math:`\mathbf{t}_1` value. From :ref:`that prior equation <LVM_eqn_LVM_t1_food_texture>`:

.. math::

	t_{33,1} &= 0.46 \,\, x_\text{oil} - 0.48 \,\, x_\text{density} + 0.53 \,\, x_\text{crispy} - 0.50 \,\, x_\text{fracture}  + 0.15 \,\, x_\text{hardness}\\
	t_{33,1} &= 0.46 \times -1.069 - 0.48 \times +2.148 + 0.53 \times  -2.546 - 0.50 \times 2.221 + 0.15 \times -1.162\\
	t_{33,1} &= -4.16

The model itself reports :math:`t_{33,1} = -4.17`; the small gap comes from rounding the loadings to two decimals. The :math:`K=5` terms that contribute to this value are illustrated as a bar plot, where the sum of the bar heights add up to :math:`-4.17`:

.. interactive:: contributions
	:ask: Tap a pastry. Which variables put it there?

	.. figure:: ../../figures/pca/pastry-scores-and-contributions.png
		:align: center
		:width: 900px
		:alt: Three panels. Left: the score plot of 50 pastries, t1 with 61% of the variation across and t2 with 26% up; pastry 33 is at the far left and pastry 36 at the far right. Middle: the contributions to t1 of pastry 33, which are all negative: oil -0.49, density -1.03, crispy -1.35, fracture -1.12 and hardness -0.18, together -4.17. Right: those of pastry 36: oil +1.15, density +1.11, crispy +0.74, fracture +0.72 and hardness -0.11, together 3.61.

		Two pastries in the score plot, and what each variable contributes to their scores :math:`t_1`.

``score_contributions`` computes those :math:`K` terms, one row per observation:

.. code-block:: python

	import pandas as pd
	import plotly.graph_objects as go
	from process_improve.multivariate import PCA, MCUVScaler

	food = pd.read_csv("https://openmv.net/file/food-texture.csv", index_col=0)
	food_mcuv = MCUVScaler().fit_transform(food)
	model_pca = PCA(n_components=2).fit(food_mcuv)

	# One row per observation, one column per variable: entry [i, k] is the
	# term x[i, k] * p[k, 1] from the equation above.
	contributions = model_pca.score_contributions(food_mcuv, component=1)

	# Observation 33 is the 33rd row, at position 32 counting from zero.
	obs_33 = contributions.iloc[32]
	print(obs_33.round(3).to_dict())
	# {'Oil': -0.489, 'Density': -1.028, 'Crispy': -1.355,
	#  'Fracture': -1.12, 'Hardness': -0.178}
	print(f"they sum to {obs_33.sum():.3f}, which is t[33, 1]")
	# they sum to -4.171, which is t[33, 1]

	fig = go.Figure(go.Bar(x=obs_33.index, y=obs_33))
	fig.update_layout(yaxis_title_text="Contribution to t1, observation 33")
	fig.show()

The bars summing to the score is what makes them contributions: each one is the amount of
:math:`t_{33,1}` that a single variable supplied. Notice also that this is not the loading plot.
A loading describes the whole data set, while a contribution describes one observation, so a
variable with a large loading contributes nothing to an observation that sits at that variable's
average value.

This gives a more accurate indication of exactly how the low :math:`t_{33,1}` value was achieved. Previously we had said that pastry 33 was denser than the other pastries, and had a higher fracture angle; now we can see the relative contributions from each variable more clearly.

In the figure from the FCC process (in the :ref:`preceding subsection on clustering <LVM_slama_thesis_screenshot_>`), the cluster marked C was far from the origin, relative to the other observations. This indicates that the process was operating differently around that time. If the model is built only from normal operation, then normal operation is found around the center of the score plot. These outlying observations can be investigated as to why they are unusual by constructing contribution bar plots for a few of the points in cluster C.

**Time-based or sequence-based trends**

Any strong and consistent time-based or sequence-order trends in the raw data will be reflected in the scores also. Visual observation of each score vector may show interesting phenomena such as oscillations, spikes or other patterns of interest. As just described, contribution plots can be used to see which of the original variables in |X| are most related with these phenomena.

**Colour-coding**

Plotting any two score variables on a scatter plot shows how the observations are spread in those two uncorrelated directions. Additional information can be provided by :ref:`colour-coding the points on the plot <reference_to_use_of_colour>` by some other, 3rd variable of interest. For example, a binary colour scheme could denote success or failure of each observation.

A continuous 3rd variable can be implied using a sequential colour scale, going from light to dark, together with an accompanying legend. For example profitability of operation at that point, or some other process variable. A 4th dimension could be inferred by plotting smaller or larger points. We saw an example of these :ref:`high-density visualizations <reference_to_use_of_colour>` earlier.

**Summary**

*	Points close to the average appear at the origin of the score plot.

*	Scores further out are either outliers or naturally extreme observations.

*	We can infer, *in general*, why a point is at the outer edge of a score plot by cross-referencing with the loadings. This is because the scores are a linear combination of the data in |X| as given by the coefficients in |P|.

*	We can *determine exactly why* a point is at the outer edge of a score plot by constructing a contribution plot to see which of the original variables in |X| are most related with a particular score. This provides a more precise indication of exactly why a score is at its given position.

*	Original observations in |X| that are similar to each other will be similar in the score plot, while observations much further apart are dissimilar. This comes from the way the scores are computed: every row is multiplied by the same loadings. Two observations that are close in the score plot are similar in the part of |X| the model describes, provided both have a small SPE. It is much easier to detect this similarity in an :math:`A`-dimensional space than the original :math:`K`-dimensional space.

.. _LVM_interpreting_loadings:

Interpreting loading plots
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	single: loading plot

Recall that the :index:`loadings plot <pair: loadings plot, interpretation of; latent variable modelling>` is a plot of the direction vectors that define the model. Returning back to a previous illustration:

.. image:: ../../figures/pca/geometric-PCA-8-both-components-with-plane.png
	:alt: A centred swarm of points in the axes x1, x2 and x3, with two perpendicular lines through the origin, labelled 1st component and 2nd component, and a dotted rectangle that outlines the plane they span. Two points are joined to each line by perpendicular lines.
	:scale: 40
	:width: 750px
	:align: center

In this system the first component, :math:`\mathbf{p}_1`, is oriented primarily in the :math:`x_2` direction, with smaller amounts in the other directions. A loadings plot would show a large coefficient (negative or positive) for the :math:`x_2` variable and smaller coefficients for the others. Imagine this were the only component in the model, i.e. it is a one-component model. Suppose also that these three variables are in the same units and were centered but not scaled. Then :math:`x_2` varies far more than the other two, so most of the total variance in the system is in :math:`x_2`. Say these 3 variables represented the quality of our product, and we had been getting complaints about the variability of it. This model indicates that most of that variability, in these units, is in :math:`x_2`.

With centered and scaled data this cannot be read from a loading. Every variable then has a variance of 1.0, and a variable with a small coefficient in the first loading is one that the first component explains poorly (its :ref:`R2 value <LVM_PCA_R2_values>` is low), not one that varies little.

Let's consider another visual example where two variables, :math:`x_1` and :math:`x_2`, are the predominant directions in which the observations vary; the :math:`x_3` variable is only "noise". Further, let the relationship between :math:`x_1` and :math:`x_2` have a negative correlation.

.. image:: ../../figures/pca/two-variable-geometric-interpretation-of-loadings.png
	:alt: The axes x1, x2 and x3, each drawn in its positive and its negative direction. The points lie along a line labelled 1st component, which runs between the +x1 and -x2 directions on one side and between -x1 and +x2 on the other, with almost no spread in the x3 direction.
	:scale: 50
	:width: 750px
	:align: center

A model of such a system would have a loading vector with roughly equal weight in the :math:`+x_1` direction as it has in the :math:`-x_2` direction. The direction could be represented as :math:`\mathbf{p}_1 = [+1,\, -1,\, 0]`, or rescaled as a unit vector:  :math:`\mathbf{p}_1 = [+0.707,\, -0.707,\, 0]`. An equivalent representation, with exactly the same interpretation, could be :math:`\mathbf{p}_1 = [-0.707,\, +0.707,\, 0]`.

This illustrates three points:

	*	Variables which have little contribution to a direction have almost zero weight in that loading.
	*	Strongly correlated variables, will have approximately the same weight value when they are positively correlated. In a loadings plot of :math:`p_a` vs :math:`p_b` they will appear near each other, while negatively correlated variables will appear diagonally opposite each other. This holds for variables far from the origin of the loadings plot, that is, variables which those two components explain well.
	*	Signs of the loading variables are useful to compare within a direction vector; but a loading vector and its score vector can both be multiplied by :math:`-1` without changing the model or its interpretation.

This is why they are called loadings: they show how the original variables load, (contribute), to creating the component.

Another issue to consider is the case when one has many highly correlated variables. Consider the :ref:`room temperature example <LVM_room_temperature_example>` where the four temperatures are highly correlated with each other. The first component from the PCA model is shown here:

.. figure:: ../../figures/examples/room-temperature/temperatures-first-loading.png
	:alt: First loading vector: the four corners carry almost equal weight
	:scale: 75
	:width: 750px
	:align: center

Notice how the model spreads the weights out evenly over all the correlated variables. Each variable is individually important. A method that selects variables might keep one thermometer and drop the other three. PCA does not: the direction of greatest variance weights the four almost equally. This is a common feature in latent variable models: variables which have roughly equal influence on defining a direction are correlated with each other and will have roughly equal numeric weights.

Finally, a variable with small weights in every one of the :math:`A` components kept is poorly explained by the model: its :ref:`R2 value <LVM_PCA_R2_values>` is low, and it is nearly uncorrelated with the patterns the model describes. Whether to remove it depends on the purpose of the model; first check that a further component does not pick it up.

Interpreting loadings and scores together
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

It is helpful to visualize any two score vectors, e.g. :math:`\mathbf{t}_1` *vs* :math:`\mathbf{t}_2`, in a scatterplot: the :math:`N` points in the scatterplot are the projection of the raw data onto the model plane described by the two loadings vectors, :math:`\mathbf{p}_1` and :math:`\mathbf{p}_2`.

Any two loadings can also be shown in a scatterplot and interpreted by recalling that each loading direction is orthogonal to the other direction.

.. image:: ../../figures/examples/food-texture/pca-on-food-texture-scores-and-loadings.png
	:alt: Score plot and loading plot of the first two components, side by side
	:scale: 70
	:width: 900px
	:align: center

Side-by-side, these 2 plots very helpfully characterize all the observations in the data set. Recall observation 33 had a large, negative :math:`t_1` value. It had an above average fracture angle, an above average density, a below average crispiness value of 7, and below average oil level of 15.5.

It is no coincidence that we can mentally superimpose these two plots and come to exactly the same conclusions, using only the plots. This result comes from the fact that the scores (left) are just a linear combination of the raw data, with weighting given by the loadings (right).

Use these two plots to characterize what values the 5 measurements would have been for these observations:

	* sample 8:
	* sample 20:
	* sample 35:
	* sample 42:

Check your answers against the centered and scaled data, where 0 is the average of a variable and the units are standard deviations. Sample 42 is close to the origin of the score plot, and all five of its measurements are within 0.3 standard deviations of average.

.. code-block:: python

	# Samples 8, 20, 35 and 42 are at positions 7, 19, 34 and 41, counting from zero.
	print(food_mcuv.iloc[[7, 19, 34, 41]].round(1).to_string())
	#       Oil  Density  Crispy  Fracture  Hardness
	# B264  0.2     -0.7    -0.9       0.9      -2.1
	# B488  1.2     -0.8     1.4      -2.0       0.4
	# B727 -0.8      0.3     0.3       0.0       2.1
	# B869 -0.3      0.1     0.3      -0.2      -0.2

.. _LVM_biplot:

The biplot: scores and loadings on one plot
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. index::
	pair: biplot; latent variable modelling

A biplot draws the two plots on one pair of axes: a point for the scores of each observation, and an
arrow from the origin for the loadings of each variable. An observation that lies far out in the
direction of an arrow is high in that variable, and one that lies far out in the opposite direction is
low. Observation 33 lies in the direction of the arrows for density and fracture, and opposite to those
for oil and crispy, as the two separate plots showed.

The product of a score and a loading does not change if the score is divided by a number and the
loading is multiplied by the same number. A biplot can therefore be scaled in more than one way, and
the scaling decides what its distances and angles mean (Gabriel, 1971). Two scalings are common:

*	**The scores and loadings as they are**, :math:`t_{i,a}` and :math:`p_{k,a}`. The distance between
	two points approximates the distance between those two observations in the centered and scaled data.

*	**The scores divided by their standard deviation**, :math:`t_{i,a}/s_a`, **and the loadings
	multiplied by it**, :math:`s_a\,p_{k,a}`. The cosine of the angle between two arrows approximates the
	correlation between those two variables: a small angle is a strong positive correlation, 180 degrees
	a strong negative one, and 90 degrees no correlation.

Both approximations are good only for the observations and variables that the two components describe
well: a low SPE, or a high :ref:`R2 value <LVM_PCA_R2_values>`. In both scalings, all the arrows may be
made longer by the same factor, so that they can be seen among the points, and the two axes must have
the same scale.

.. code-block:: python

	import numpy as np
	from plotly.subplots import make_subplots

	correlation = food["Oil"].corr(food["Hardness"])
	print(f"correlation between oil and hardness: {correlation:.2f}")
	# correlation between oil and hardness: -0.10

	s_a = model_pca.scores_.std()  # the standard deviation of each score
	# For each scaling: the points, the arrows, and the factor that makes the arrows longer.
	scalings = {
	    "scores t, loadings p": (model_pca.scores_, model_pca.loadings_, 5),
	    "scores t/s, loadings s*p": (model_pca.scores_ / s_a, model_pca.loadings_ * s_a, 2),
	}
	fig = make_subplots(rows=1, cols=2, subplot_titles=list(scalings))
	for col, (name, (points, arrows, factor)) in enumerate(scalings.items(), start=1):
	    oil, hardness = arrows.loc["Oil"], arrows.loc["Hardness"]
	    cosine = (oil @ hardness) / (np.linalg.norm(oil) * np.linalg.norm(hardness))
	    print(f"{name}: cosine of the angle between oil and hardness {cosine:.2f}")

	    fig.add_scatter(x=points[1], y=points[2], mode="markers", marker_color="#0072B2",
	                    text=list(range(1, len(points) + 1)), row=1, col=col)
	    for variable, (x, y) in (arrows * factor).iterrows():
	        fig.add_scatter(x=[0, x], y=[0, y], mode="lines+markers+text", text=["", variable],
	                        textposition="top center", line_color="#D55E00", row=1, col=col,
	                        marker={"symbol": "arrow", "size": [0, 14], "angleref": "previous"})
	# scores t, loadings p: cosine of the angle between oil and hardness -0.47
	# scores t/s, loadings s*p: cosine of the angle between oil and hardness -0.20

	explained = model_pca.r2_per_component_
	fig.update_xaxes(title_text=f"Component 1 [{explained[1]:.0%}]")
	fig.update_yaxes(title_text=f"Component 2 [{explained[2]:.0%}]")
	# The same scale on both axes of a panel, so that its angles and distances can be read.
	fig.update_yaxes(scaleanchor="x", row=1, col=1)
	fig.update_yaxes(scaleanchor="x2", row=1, col=2)
	fig.update_layout(showlegend=False, height=500)
	fig.show()

.. figure:: ../../figures/examples/food-texture/pca-on-food-texture-biplot.png
	:alt: Two biplots of the food texture model, each with 50 points for the observations and five arrows for the variables. The axes are component 1, 61%, and component 2, 26%. In both, crispy points to the right and fracture to the opposite side, oil points to the lower right and density to the opposite side, and hardness points up. Observation 33 is the point furthest to the left, between the arrows for fracture and density. In the left panel the angle between oil and hardness is about 118 degrees; in the right panel it is about 102 degrees.
	:width: 850px
	:align: center

	The same model in two scalings. Read the distances between the points from the left panel, and the
	angles between the arrows from the right panel.

The two panels hold the same model, and lead to different readings. Oil and hardness are almost
uncorrelated. The angle between their arrows in the right panel agrees with that, while the angle in
the left panel suggests a clear negative correlation. Before you read a distance or an angle from a
biplot that someone else drew, find out which scaling it uses.

A biplot of a :ref:`company's product and that of its competitor <APPS_competitor_biplot>` shows how
much can be learned from one.
