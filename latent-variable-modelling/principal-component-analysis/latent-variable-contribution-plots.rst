.. _LVM_contribution_plots:

Latent variable contribution plots
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

We have previously seen how :index:`contribution plots` are constructed for a :ref:`score value <LVM_interpreting_scores>` and for the :ref:`SPE <LVM-interpreting-SPE-residuals>`. This section repeats both and adds the contribution to |T2|. We break down the value, such as SPE, into its individual terms, one from each variable. Then we plot these |K| contribution values as a bar chart.

There are :math:`K` contribution terms for a score: :math:`t_{i,a} = \mathbf{x}'_{i} \mathbf{p}_a`:

.. math::
	\begin{bmatrix}x_{i,1} \,\, p_{1,a} & x_{i,2} \,\, p_{2,a} & \ldots & x_{i,k} \,\, p_{k,a} & \ldots & x_{i,K} \,\, p_{K,a} \end{bmatrix}

The contribution to |T2| is similar to a score contribution, except we sum the score contributions over all :math:`A` components, each weighted by :math:`t_{i,a}/s_a^2`, where :math:`s_a^2` is the variance of the :math:`a^\text{th}` score. The :math:`K` contributions are the terms of the outer sum, and they add up to :math:`T^2_i`:

.. math::
	T^2_i = \sum_{k=1}^{K}{x_{i,k} \sum_{a=1}^{A}{\dfrac{t_{i,a}}{s_a^2} \, p_{k,a}}}

For SPE = :math:`\sqrt{\mathbf{e}'_{i}\mathbf{e}_{i}}`, where :math:`\mathbf{e}'_{i} = \mathbf{x}'_i - \widehat{\mathbf{x}}'_{i}`, the bars in the contribution plots are:

.. math::
	\begin{bmatrix}(x_{i,1} - \hat{x}_{i,1}) & (x_{i,2} - \hat{x}_{i,2}) & \ldots & (x_{i,k} - \hat{x}_{i,k}) &  \ldots & (x_{i,K} - \hat{x}_{i,K})\end{bmatrix}

These are the signed residuals, :math:`e_{i,k} = (x_{i,k} - \hat{x}_{i,k})`, and they are what ``spe_contributions`` in ``process_improve`` returns. Their squares add up to the square of the SPE. Some software packages plot each bar as :math:`\text{sign}(e_{i,k}) \times e^2_{i,k}` instead: the squared values are the shares of :math:`\text{SPE}^2` from each variable, and the sign shows whether the variable was above or below the model's prediction.

The other point to mention here is that contributions are calculated *from* one point *to* another point. Most often, the *from* point is the model center or the model plane. So for SPE, the contributions are *from* the model plane *to* the :math:`i^\text{th}` observation off the model plane. The score contributions are *from* the model center *to* the observation's projection on the (hyper)plane.

But sometimes we would like to know, as in the figure below, what the contributions are from one point to another. And these start and end points need not be an actual point; for a group of points we can use a suitable average of the points in the cluster. So there are point-to-point, point-to-group, group-to-point, and group-to-group contributions in the scores.

.. image:: ../../figures/concepts/contributions/contribution-plots-in-the-scores.png
	:alt: Three score plots of t2 against t1, each with a dotted ellipse around the points. Left: an arrow from the model centre to one point outside the ellipse. Middle: four arrows from a circled group of points, one to each of four open points. Right: an arrow from one circled group of points to another circled group.
	:scale: 70
	:width: 750px
	:align: center

The calculation procedure is actually the same in all cases: for a group of points, collapse it down to the center point in the group, then calculate the point-to-point contribution. For component :math:`a`, the contribution of variable :math:`k` from point :math:`j` to point :math:`i` is :math:`(x_{i,k} - x_{j,k})\,p_{k,a}`, and these :math:`K` terms add up to :math:`t_{i,a} - t_{j,a}`; a move in a score plot of two components has one such set of bars for each component. If the starting point is not specified, then the contribution will be from the model center, i.e. :math:`(t_a, t_b) = (0, 0)` to the point.
