.. _LVM_PCA_geometric_interpretation:

Geometric explanation of PCA
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	pair: principal component analysis; latent variable modelling
	single: principal component analysis (PCA)
	single: principal component
	pair: score; principal component analysis
	pair: loading vector; principal component analysis
	single: hyperplane
	pair: residual error; principal component analysis

We refer to a :math:`K`-dimensional space when referring to the data in |X|. We will start by looking at the geometric interpretation of PCA when |X| has 3 columns, in other words a 3-dimensional space, using measurements: :math:`[x_1, x_2, x_3]`.

.. image:: ../../figures/pca/geometric-PCA-1-and-2-swarm-with-mean.png
	:alt: Two panels with the axes x1, x2 and x3. Left: a swarm of points that lies away from the origin. Right: the same swarm, with its centre marked by a point of another colour.
	:width: 900px
	:scale: 70
	:align: center

The raw data in the cloud swarm show how the 3 variables move together. The first step in PCA is to move the data to the center of the coordinate system. This is called mean-centering and removes the arbitrary bias from measurements that we don't wish to model. We also scale the data, usually to unit-variance. This removes the fact that the variables are in different units of measurement. Additional discussion on centering and scaling is :ref:`in the section on data preprocessing <LVM_preprocessing>`.

After centering and scaling we have moved our raw data to the center of the coordinate system and each variable has equal scaling.

The best-fit line is drawn through the swarm of points. The more correlated the original data, the better this line will explain the actual values of the observed measurements. This best-fit line will *best explain* all the observations with minimum residual error.  Another, but equivalent, way of expressing this is that the line goes in the direction of *maximum variance of the projections onto the line*. Let's take a look at what that phrase means.

.. image:: ../../figures/pca/geometric-PCA-3-and-4-centered-with-first-component.png
	:alt: Two panels with the axes x1, x2 and x3. Left: the swarm of points moved so that its centre is at the origin. Right: the same swarm with a best-fit line through the origin, labelled 1st component.
	:width: 900px
	:scale: 70
	:align: center

When the direction of the best-fit line is found we can mark the location of each observation along the line. We find the 90 degree projection of each observation onto the line (see the next illustration). The distance from the origin to this projected point along the line is called the *score*. Each observation gets its own score value. When we say the best-fit line is in the direction of maximum variance, what we are saying is that the variance of these scores will be maximal. (There is one score for each observation, so there are :math:`N` score values; the variance of these :math:`N` values is at a maximum). Notice that some score values will be positive and others negative.

After we have added this best-fit line to the data, we have calculated the first principal component, also called the first latent variable. Each principal component consists of two parts:

	*	The direction vector that defines the best-fit line. This is a :math:`K`-dimensional vector that tells us which direction that best-fit line points, in the :math:`K`-dimensional coordinate system. We call this direction vector |p1|, it is a :math:`K \times 1` vector. This vector starts at the origin and moves along the best-fit line. Since vectors have both magnitude and direction, we chose to rescale this vector so that it has magnitude of exactly 1, making it a unit-vector.

	*	The collection of :math:`N` score values along this line. We call this our score vector, :math:`\mathbf{t}_1`, and it is an :math:`N \times 1` vector.

The subscript of "1" emphasizes that this is the first latent variable.

.. image:: ../../figures/pca/geometric-PCA-5-and-6-first-component-with-projections-and-second-component.png
	:alt: Two panels. Left: the centred swarm of points with the 1st component line, and two points joined to that line by perpendicular lines. Right: a second line through the origin, labelled 2nd component, perpendicular to the first.
	:width: 900px
	:scale: 70
	:align: center

This first principal component is fixed and we now add a second component to the system. We find the second component so that it is perpendicular to the first component's direction. Notice that this vector also starts at the origin, and can point in any direction as long as it remains perpendicular to the first component. We keep rotating the second component's direction vector around until we find a direction that gives the greatest variance in the score values when projected on this new direction vector.

.. image:: ../../figures/pca/geometric-PCA-7-and-8-second-component-and-both-components.png
	:alt: Two panels. Left: the swarm of points with both component lines, and two points joined to each line by perpendicular lines. Right: the same drawing with a dotted rectangle that outlines the plane the two components span.
	:width: 900px
	:scale: 70
	:align: center

What that means is that once we have settled on a direction for the second component, we calculate the scores values by perpendicularly projecting each observation towards this second direction vector. The score values for the second component are the locations along this line. As before, there will be some positive and some negative score values. This completes our second component:

	* This second direction vector, called :math:`\mathbf{p}_2`, is also a :math:`K \times 1` vector. It is a unit vector that points in the direction of next-greatest variation.

	* The scores (distances), collected in the vector called :math:`\mathbf{t}_2`, are found by taking a perpendicular projection from each observation onto the :math:`\mathbf{p}_2` vector.

Notice that the |p1| and :math:`\mathbf{p}_2` vectors jointly define a plane. This plane is the *latent variable model* with two components. With one component the latent variable model is just a line, with two components, the model is a plane, and with 3 or more components, the model is a higher-dimensional plane, loosely called a hyperplane. We will use the letter :math:`a` to index the components: :math:`a = 1, 2, 3, \ldots A`, where :math:`A` is the number of components, or latent variables, in the PCA model.

This hyperplane is really just the best approximation we can make of the original data. The perpendicular distance from each point onto the plane is called the *residual distance* or *residual error*. So what a principal component model does is break down our raw data into two parts:

 	#.	a latent variable model (given by vectors :math:`\mathbf{p}` and :math:`\mathbf{t}`), and

 	#.	a residual error.

The swarm below has 24 observations of three variables, all centered and scaled, so that their variances add up to 3.

.. interactive:: first-component
	:ask: Turn the line through the swarm. Where do the scores vary most?

	.. figure:: ../../figures/pca/first-component-and-what-is-left.png
		:align: center
		:width: 900px
		:alt: Three panels, and below each a bar of length 3 that shows how the total variance is divided. Left: a swarm of 24 points in the axes x1, x2 and x3, with some line through its center and a perpendicular from each point to the line; the scores have a variance of 0.74, and the residuals have 2.26. Middle: the same swarm with the first component; the perpendiculars are shorter, the scores have 1.99 and the residuals 1.01. Right: the plane of both components, seen from the front, with t1 across and t2 up; the scores t1 have 1.99, the scores t2 have 0.82, and the residuals 0.19.

		The direction with the largest variance of the scores is also the one that leaves the smallest
		residuals. Seen straight from the front, the plane of two components is the score plot.

A principal component model is one type of latent variable model. A PCA model is computed in such a way that the latent variables are oriented in the *direction that gives greatest variance* of the scores.  There are other latent variable models, but they are computed with different objectives.
