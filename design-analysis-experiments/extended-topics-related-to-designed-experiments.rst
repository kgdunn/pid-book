Extended topics related to designed experiments
==========================================================================

.. p 414 Esbensen
.. Objectives of Trygg p 2 and p5 of wikipedia article

This section is just an overview  of some interesting topics, together with references to guide you to more information.

Experiments with mistakes, missing values, or belatedly discovered constraints
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. BHH1: p 503

.. youtube:: https://www.youtube.com/watch?v=AcEPqVr4JJQ&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=57

Many real experiments do not go smoothly. Once the experimenter has established their :math:`-1` and :math:`+1` levels for each variable, they back that out to real units. For example, if temperature was scaled as :math:`T = \dfrac{T_\text{actual} - 450\text{K}}{\text{25K}}`, then :math:`T = -1` corresponds to 425K and :math:`T= +1` corresponds to 475K.

.. _kg-off-target-run:

But if the operator mistakenly sets the temperature to :math:`T_\text{actual} = 465K`, then it doesn't quite reach the +1 level required. This is not a wasted experiment. Simply code this as :math:`T = \dfrac{465 - 450}{25} = 0.6`, and enter that value in the least squares model for matrix :math:`\mathbf{X}`. Then proceed to calculate the model parameters using the standard least squares equations. Note that the columns in the X-matrix will not be orthogonal anymore, so :math:`\mathbf{X}^T\mathbf{X}` will not be a diagonal matrix, but it will be almost diagonal.

Similarly, it might be discovered that temperature cannot be set to 475K when the other factor, for example concentration, is also at its high level. This might be due to physical or safety constraints. On the other hand, :math:`T=475K` can be used when concentration is at its low level. This case is the same as described above: set the temperature to the closest possible value for that experiment, and then analyze the data using a least squares model. The case when the constraint is known ahead of time is :ref:`dealt with later on <DOE-handling-constraints>`, but in this case, the constraint was discovered just as the run was to be performed.

Also see the section on :ref:`optimal designs <DOE-optimal-designs>` for how one can add one or more additional experiments to fix an existing bad set of experiments.

The other case that happens occasionally is that samples are lost, or the final response value is missing for some reason. Not everything is lost: recall the main effects for a full :math:`2^k` factorial are estimated :math:`2^{k-1}` times, once at :ref:`each combination of the other factors <DOE-COST-vs-factorial-efficiency>`.

.. _kg-missing-values:

If one or more experiments have missing :math:`y` values, you can still estimate these main effects, and sometimes the interaction parameters by hand. A main effect calculated by hand from the remaining pairs of runs is a main effect only if the interactions that involve that factor can be assumed negligible; otherwise each remaining difference is the effect of the factor at one particular setting of the other factors. Furthermore, if the least squares model was saturated, it becomes an underdetermined system: more unknowns than equations. You could choose to drop out higher-order interaction terms to reduce the equations to a square system: as many unknowns as equations. Then proceed to analyze the results from the least squares model as usual. There are actually slightly more sophisticated ways of dealing with this problem, as described by :index:`Norman Draper <single: Draper, Norman>` in "`Missing Values in Response Surface Designs <https://www.jstor.org/stable/1266729>`_", *Technometrics*, **3**, 389-398, 1961.

.. _kg-least-squares-model:

The above discussion illustrates clearly our preference for using the least squares model: whether the experimental design was executed accurately or not: the least squares model still works, as long as the runs available can support the terms in the model, whereas the :ref:`short cut tools <DOE-two-level-factorials>` developed for perfectly executed experiments will fail.


.. _DOE-handling-constraints:

Handling of constraints
~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	pair: constraints; experiments

Most engineering systems have limits of performance, either by design or from a safety standpoint. It is also common that optimum production levels are found close to these constraints. The factorials we use in our experiments must, by necessity, span a wide range of operation so that we see systematic change in our response variables, and not merely measure noise. These large ranges that we choose for the factors often run up against constraints.

.. _kg-lost-orthogonality:

A simple reactor example for 2 factors is shown: at high temperatures and high substrate concentrations we risk activating a different, undesirable side-reaction. The shaded region represents the constraint where we may not operate. We could for example replace the :math:`(T_{+}, C_{+})` experiment with two others, and then analyze these 5 runs using least squares.

.. image:: ../figures/doe/two-factors-with-constraint.png
	:align: right
	:scale: 40
	:alt: A square with temperature on the horizontal axis, from 425 K to 475 K, and concentration on the vertical axis, from low to high. A shaded triangle labelled Constraint covers the corner at high temperature and high concentration, and the run at that corner is crossed out. Five runs are marked: the other three corners, a point about half way along the top edge and a point about two thirds of the way up the right edge.
	:width: 900px

Unfortunately, the columns of :math:`\mathbf{X}` for these 5 runs are no longer orthogonal, so the coefficient estimates are correlated. We have lost orthogonality. We have also reduced the space (or volume when we have 3 or more factors) spanned by the factorial design.

It is easy to find experiments that obey the constraints for 2-factor cases: run them on the corner points. But for 3 or more factors the constraints form planes that cut through a cube. We then use :ref:`optimal designs <DOE-optimal-designs>` to determine where to place our experiments. A D-optimal design works well for constraint-handling because it places the experiments, within the constraints, so that the model's coefficients are estimated as precisely as possible, jointly. It does this by maximizing the determinant of :math:`\mathbf{X}^T\mathbf{X}`, which is why it is called D-optimal.

These designs are generated by a computer, using iterative algorithms. See the D-optimal reference in the :ref:`section on optimal designs <DOE-optimal-designs>` for more information.

Mixture designs
~~~~~~~~~~~~~~~~~~~~~~~~~

Recipe experiments, where the factors are ingredient proportions that must sum to a
constant, need their own designs and models. This topic has its own section: see
:ref:`mixture experiments <DOE-mixture-experiments>`.
