.. _LVM-PLS-conceptual-interpretation:

A conceptual explanation of PLS
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	pair: X-space; projection to latent structures (PLS)
	pair: Y-space; projection to latent structures (PLS)
	pair: inner relation; projection to latent structures (PLS)

Now that you are comfortable with the concept of a latent variable using PCA and PCR, you can interpret PLS as a latent variable model, but one that has a different objective function. In PCA the objective function was to calculate each latent variable so that it best explains the available variance in :math:`\mathbf{X}_a`, where the subscript :math:`a` refers to the matrix :math:`\mathbf{X}` *before* extracting the :math:`a^\text{th}` component.

In PLS, we also find these latent variables, but we find them so they explain :math:`\mathbf{X}_a` well and explain :math:`\mathbf{Y}_a` well, and so that these latent variables have a strong relationship between :math:`\mathbf{X}_a` and :math:`\mathbf{Y}_a`.

In other words, each PLS component is a trade-off among three objectives:

	#. A good explanation of the |X|-space.

	#. A good explanation of the |Y|-space.

	#. A strong relationship between the |X|- and |Y|-space.

None of the three is maximized on its own; the next section shows that it is their product which is maximized.

.. _LVM_PLS_mathematical_interpretation:

A mathematical/statistical interpretation of PLS
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

We will get back to the :ref:`mathematical details later on <LVM_PLS_calculation>`, but we will consider our conceptual explanation above in terms of mathematical symbols.

In PCA, the objective was to best explain :math:`\mathbf{X}_a`. To do this we calculated scores, |T|, and loadings |P|, so that each component, :math:`\mathbf{t}_a`, had the greatest variance, while keeping the loading direction, :math:`\mathbf{p}_a`, constrained to a unit vector.

.. math::

	\max : \mathbf{t}'_a \mathbf{t}_a \qquad \text{subject to}\quad \mathbf{p}'_a \mathbf{p}_a = 1.0

The above was shown to be a concise mathematical way to state that these scores and loadings best explain |X|; no other loading direction will have greater variance of :math:`\mathbf{t}_a`. (The scores have mean of zero, so their variance is proportional to :math:`\mathbf{t}'_a \mathbf{t}_a`).

For PCA, for the :math:`a^\text{th}` component, we can calculate the scores as follows (we are projecting the values in :math:`\mathbf{X}_a` onto the loading direction :math:`\mathbf{p}_a`):

.. math::

	\mathbf{t}_a = \mathbf{X}_a \mathbf{p}_a

Now let's look at PLS. Earlier we said that PLS extracts a single set of scores, |T|, from |X| and |Y| simultaneously. That was a simplification.  PLS actually extracts two sets of scores, one set for |X| and another set for |Y|. We write these scores for each space as:

.. math::
	:nowrap:

	\begin{align*}
	\mathbf{t}_a &= \mathbf{X}_a \mathbf{w}_a \qquad &\text{for the $\mathbf{X}$-space} \\
	\mathbf{u}_a &= \mathbf{Y}_a \mathbf{c}_a \qquad &\text{for the $\mathbf{Y}$-space}
	\end{align*}

The objective of PLS is to extract these scores so that they have *maximal covariance*. Let's take a look at this. :ref:`Covariance was shown <LS_covariance>` to be:

.. math::

	\text{Cov}\left(\mathbf{t}_a, \mathbf{u}_a\right) = \mathcal{E}\left\{ (\mathbf{t}_a - \overline{\mathbf{t}}_a) (\mathbf{u}_a - \overline{\mathbf{u}}_a)\right\}

Using the fact that these scores have mean of zero, the covariance is proportional (with a constant scaling factor of :math:`1/(N-1)`) to :math:`\mathbf{t}'_a \mathbf{u}_a`. So in summary, each component in PLS is maximizing that covariance, or the dot product: :math:`\mathbf{t}'_a \mathbf{u}_a`.

Now covariance is a hard number to interpret; a large covariance can come from a strong relationship, or *correlation*, between two vectors, or from large variances in either of them. So it is actually more informative to rewrite covariance in terms of :ref:`correlations <LS_correlation>` and variances:

.. math::

	\text{Cov}\left(\mathbf{t}_a, \mathbf{u}_a\right) &= \text{Correlation}\left(\mathbf{t}_a, \mathbf{u}_a\right) \times \sqrt{\text{Var}\left(\mathbf{t}_a\right)}\times \sqrt{\text{Var}\left(\mathbf{u}_a\right)} \\
	\text{Cov}\left(\mathbf{t}_a, \mathbf{u}_a\right) &\propto \text{Correlation}\left(\mathbf{t}_a, \mathbf{u}_a\right) \times \sqrt{\mathbf{t}'_a \mathbf{t}_a}  \times \sqrt{\mathbf{u}'_a \mathbf{u}_a} \\

As this shows then, maximizing the covariance between :math:`\mathbf{t}_a` and :math:`\mathbf{u}_a` is maximizing the product of the 3 objectives mentioned earlier:

	#. The explanation of the |X|-space: given by :math:`\sqrt{\mathbf{t}'_a \mathbf{t}_a}`

	#. The explanation of the |Y|-space: given by :math:`\sqrt{\mathbf{u}'_a \mathbf{u}_a}`

	#. The relationship between the |X|- and |Y|-space: given by :math:`\text{correlation}\left(\mathbf{t}_a, \mathbf{u}_a\right)`

Maximizing a product does not maximize each of its factors. A PLS component gives up some of the variance it could explain in |X| (the PCA direction explains more), and some of the correlation it could have with |Y|, to make the product of the three as large as possible.

.. interactive:: pca-and-pls
	:ask: Which line describes X best, and which one predicts y?

	.. figure:: ../../figures/pls/pca-pls-least-squares-directions.png
		:align: center
		:width: 900px
		:alt: Above, the same 30 points in the axes x1 and x2 three times, colored by y, each time with another line through the center. The line of PCA, at 45 degrees, has the most spread: 1.265 times a correlation of 0.560 is 0.71. That of PLS, at 14 degrees, has the most covariance: 1.132 times 0.729 is 0.83. That of least squares, at -22 degrees, has the most correlation: 0.764 times 0.873 is 0.67. Below, the three as curves against the angle of the line, each with its highest point marked.

		Three directions for the same observations of :math:`x_1`, :math:`x_2` and a single :math:`y`: the
		stronger the color of a point, the higher its :math:`y`. Above each, the spread of the scores
		times their correlation with :math:`y` gives their covariance.

These scores, :math:`\mathbf{t}_a` and :math:`\mathbf{u}_a`, are found subject to the constraints that :math:`\mathbf{\mathbf{w}'_a \mathbf{w}_a} = 1.0` and :math:`\mathbf{\mathbf{c}'_a \mathbf{c}_a} = 1.0`. This is similar to PCA, where the loadings :math:`\mathbf{p}_a` were constrained to unit length. In this statement of the objective we constrain the weights for |X|, called :math:`\mathbf{w}_a`, and the loadings for |Y|, called :math:`\mathbf{c}_a`, to unit length. The :ref:`NIPALS algorithm <LVM_PLS_calculation>` finds the same directions, but keeps only :math:`\mathbf{w}_a` at unit length: it leaves :math:`\mathbf{c}_a` as the regression slopes of :math:`\mathbf{Y}_a` on :math:`\mathbf{t}_a`, so the :math:`\mathbf{c}_a` and :math:`\mathbf{u}_a` it reports differ from the unit-length versions by a scale factor.

The above is the criterion that each component of the NIPALS algorithm satisfies, on the deflated matrices :math:`\mathbf{X}_a` and :math:`\mathbf{Y}_a`. A closely related variant, `known as SIMPLS <https://literature.learnche.org/item/79/simpls-an-alternative-approach-to-partial-least-squares-regression>`_, maximizes the same covariance without deflating |X| and |Y|, with the scores constrained to be orthogonal; the two give the same model for a single |y|-variable, and slightly different models for several.

.. index::
	single: SIMPLS
	pair: weight vector (w, c); projection to latent structures (PLS)
	pair: scores (t, u); projection to latent structures (PLS)

.. _LVM_PLS_geometric_interpretation:

A geometric interpretation of PLS
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

:ref:`As we did with PCA <LVM_PCA_geometric_interpretation>`, let's take a geometric look at the PLS model space. In the illustration below we happen to have :math:`K=3` variables in |X|, and :math:`M=3` variables in |Y|. (In general :math:`K \neq M`, but :math:`K=M=3` make explanation in the figures easier.)  Once the data are centered and scaled we have just shifted our coordinate system to the origin. Notice that there is one dot in |X| for each dot in |Y|. Each dot represents a row from the corresponding |X| and |Y| matrix.

.. image:: ../../figures/pls/geometric-interpretation-of-PLS-step1.png
	:alt: Two panels. Left: a centred swarm of points in the axes x1, x2 and x3. Right: a second centred swarm of points, in the axes y1, y2 and y3, which lies in a narrow band.
	:scale: 70
	:width: 900px
	:align: center

We assume here that you understand how the scores are the perpendicular projection of each data point onto each direction vector (if not, please review the :ref:`relevant section <LVM_PCA_geometric_interpretation>` in the PCA section). In PLS though, the direction vectors, :math:`\mathbf{w}_1` and :math:`\mathbf{c}_1`, are found and each observation is projected onto the direction. The point at which each observation lands is called the |X|-space score, :math:`t_i`, or the |Y|-space score, :math:`u_i`. These scores are found so that the covariance between the :math:`t`-values and :math:`u`-values is maximized.

.. image:: ../../figures/pls/geometric-interpretation-of-PLS-step3.png
	:alt: Two panels. Left: the swarm of points in the X-space with a line through the origin labelled 1st component (w1); perpendicular lines join two points to it, and one of them marks a score t_i. Right: the swarm of points in the Y-space with a line through the origin labelled 1st component (c1); a perpendicular line from one point marks a score u_i.
	:scale: 70
	:width: 900px
	:align: center

As :ref:`explained above <LVM-PLS-conceptual-interpretation>`, this means that the latent variable directions are oriented as a trade-off between explaining |X|, explaining |Y|, and having a strong relationship between |X| and |Y|.

The second component is then found so that it is orthogonal to the first component in the |X| space (in the |Y|-space the directions :math:`\mathbf{c}_1` and :math:`\mathbf{c}_2` are in general not orthogonal). For this second component the points are first deflated, that is, the part along the first component is removed, and then projected onto :math:`\mathbf{w}_2`; see the :ref:`difference between W and R <LVM_PLS_W_and_R>`.

.. image:: ../../figures/pls/geometric-interpretation-of-PLS-step4.png
	:alt: Two panels. Left: the X-space with the 1st component (w1), a 2nd component (w2) perpendicular to it, and a dotted rectangle that outlines the plane they span. Right: the Y-space with the 1st component (c1) and a 2nd component (c2) that crosses it at the origin.
	:scale: 70
	:width: 900px
	:align: center
