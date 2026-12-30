.. _DOE-design-resolution:

Design resolution
~~~~~~~~~~~~~~~~~~~

.. index::
	single: resolution III design
	single: resolution IV design
	single: resolution V design

.. _kg-resolution:

The :index:`resolution <pair: design resolution; experiments>` of a design is given by the length of the shortest word in the defining relation. We normally write the resolution as a subscript to the factorial design using Roman numerals. Some examples:

	#.	The :math:`2^{7-4}` *example 1* in the previous section had  the shortest word of 3 characters, so this would be called a :math:`2^{7-4}_\text{III}` design. Main effects were confounded with 2-factor interactions in that example.
	#.	.. _kg-ex-8-factor:

		The :math:`2^{8-4}` *example 2* had the shortest word of 4 characters, so this would be a :math:`2^{8-4}_\text{IV}` design. Main effects were confounded with 3-factor interactions.
	#.	Finally, imagine the case of :math:`2^{5-1}`, in other words a half-fraction design. The first four factors are written in the standard factorial way, but the fifth factor is generated from **E = ABCD**. So its defining relation is  **I = ABCDE**, where the shortest word, not counting the intercept, is 5 characters - it is a :math:`2^{5-1}_{\text{V}}` design. You can verify for yourself that main effects will be confounded with 4-factor interactions in this design.

You can consider the resolution of a design to be an indication of how clearly the effects can be separated in a design. The higher the resolution, the lower the degree of confounding: this is desirable. Within reason, always aim for a higher resolution design given your experimental budget, but also accept a lower resolution, at least initially, in order to test for more factors. We will discuss this further in the section on :ref:`screening designs <DOE-saturated-screening-designs>`.

You can interpret the resolution index as follows: let main effects = 1, two-factor interactions = 2, three-factor interactions = 3, *etc*. Then subtract this number from the resolution index to show how that effect is aliased. Consider a resolution IV design, since :math:`4-1=3`, it indicates that main effects are aliased with 3fi, but not with two-factor interactions; and :math:`4-2 = 2` indicates that 2fi are aliased with each other. Here is a summary:

Resolution III designs: are good for screening
	-	.. _kg-screening:

		Are excellent for initial screening: to separate out the important factors from the many potential factors. To identify important variables that can be studied in the next experiments.
	-	.. _kg-resolution-iii:

		Main effects are not confounded with each other.
	-	Main effects are aliased with two-factor interactions (:math:`3 - 1 = 2`).
	-	Two-factor interactions are aliased with main effects (:math:`3 - 2 = 1`).

Resolution IV designs: are good for characterizing
	-	Most useful for characterizing (learning about and understanding) a system, both the main effects and the interactions, since:
	-	Interactions are very interesting in many systems, since they go beyond just the main effects and can improve your process even more (or sometimes take away from it too!).
	-	Main effects are not confounded with each other.
	-	.. _kg-resolution-iv:

		Main effects are not aliased with two-factor interactions either (:math:`4-1=3`).
	-	Main effects are aliased with three-factor interactions though (:math:`4-1=3`).
	-	Two-factor interactions are still aliased with each other though (:math:`4-2=2`).

Resolution V designs: are good for optimizing
	-	For optimizing a process, learning about complex effects, and developing high-accuracy predictive models, since:
	-	Main effects are not confounded with each other.
	-	Main effects are not aliased with two-factor interactions.
	-	Two-factor interactions are not aliased with each other either.
	-	.. _kg-resolution-v:

		But two-factor interactions are aliased with three-factor interactions (:math:`5-2=3`).

The above guidance about using resolution IV and V designs for characterization and optimization is fairly general - there are many cases where a satisfactory optimization can be performed with a resolution IV experiment. A two-level design of any resolution cannot estimate the squared terms, so locating an optimum on a curved surface needs the second-order designs of the :ref:`response surface section <DOE_central_composite_designs>`.

.. _kg-trade-off-table:

:ref:`Plackett-Burman designs <kg-plackett-burman>` are another two-level screening family. :ref:`Definitive screening designs <DOE-definitive-screening-designs>` use three levels, so they screen and also detect curvature. The :ref:`central composite <DOE_central_composite_designs>` and :ref:`Box-Behnken <DOE-box-behnken-designs>` designs, which fit the full quadratic model, are covered with response surface methods.

.. you could also include ideas from this link?
	https://asq.org/quality-progress/2005/10/statistics-roundtable/how-to-choose-the-appropriate-design.html

.. youtube:: https://www.youtube.com/watch?v=uYdLP4TJHYA&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=49

You can use the following table to visualize the trade-off between design resolution, the number of factors (:math:`k`), the number of runs required, and the aliasing pattern. The table is adapted from the text by  Box, Hunter and Hunter (2nd edition, p 272), and (1st edition, p 410).

.. _DOE_design_trade_off_BHH_272:
.. image:: ../../figures/doe/DOE-trade-off-table.png
	:alt: A table of two-level designs, with the number of factors, k, from 3 to 9 in the columns and the number of runs, 4, 8, 16, 32 and 64, in the rows. Arrows mark increasing cost down the rows, and increasing information about additional factors, with lower resolution and greater aliasing, along the columns. With 4 runs: 3 factors in a resolution III half fraction, C = AB. With 8 runs: 3 factors in a full factorial; 4 factors at resolution IV, D = ABC; 5 factors at resolution III, D = AB and E = AC; 6 factors at resolution III, adding F = BC; 7 factors at resolution III, adding G = ABC. With 16 runs: 3 factors twice over; 4 factors in a full factorial; 5 factors at resolution V, E = ABCD; 6 factors at resolution IV, E = ABC and F = ABD; 7 factors at resolution IV, adding G = ACD; 8 factors at resolution IV, adding H = BCD; 9 factors at resolution III. With 32 runs: 5 factors in a full factorial; 6 factors at resolution VI, F = ABCDE; 7 factors at resolution IV, F = ABC and G = ABDE; 8 factors at resolution IV, F = ABC, G = ABD and H = ACDE; 9 factors at resolution IV. With 64 runs: 6 factors in a full factorial; 7 factors at resolution VII, G = ABCDEF; 8 factors at resolution V, G = ABCD and H = ABEF; 9 factors at resolution IV. Each generator can take a plus or a minus sign.
	:scale: 100
	:align: center

With :ref:`the code below <DOE-trade-off-table-in-code>`, ``process_improve`` gives the trade-off
for up to 50 factors in 64 or 128 runs. From 256 runs up, a cell with 12 factors or more shows ``?``,
because the minimum-aberration generators for it are not stored.

.. _DOE-trade-off-table-in-code:

Generating the trade-off table
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

The table is also computed, rather than read off the page, by ``process_improve``. The
generators in each cell are those of the *minimum-aberration* design: for each candidate set of
generators the defining relation is worked out, the lengths of its words are counted, and the
set that has the fewest short words is kept. Where there are too many candidate sets to score,
the design comes from a stored table, checked against the published minimum-aberration designs.
The cells agree with :ref:`the printed table <DOE_design_trade_off_BHH_272>`.

.. code-block:: python

	from process_improve.experiments import get_trade_off_table_entry, trade_off_table

	trade_off_table()                                       # the whole table
	get_trade_off_table_entry(n_runs=16, n_factors=7)       # one cell, with its alias chains

Two things follow from having the table as code rather than as an image. The first is that it
can be widened past the edge of a printed page:
``trade_off_table(runs=(8, 16, 32), factors=range(3, 12))`` carries it out to eleven factors.
The second is that a single cell can be asked for its details, which the image can only
summarise as a resolution:

.. code-block:: text

	With 16 experiments, and 7 factors:
	  Design: 2^(7-3) IV
	  Resolution: IV
	  Generators:
	      E=ABC
	      F=ABD
	      G=ACD
	      (each generator may be used with a + or a - sign)
	  Aliasing (main effects and 2-factor interactions only):
	      Main effects are not aliased with 2-factor interactions.
	      A = BCE + BDF + CDG + EFG + ABCFG + ABDEG + ACDEF
	      ...
	      AB = CE + DF + ACFG + ADEG + BCDG + BEFG + ABCDEF
	      ...

Read those two alias chains against the resolution. This is a :math:`2^{7-3}_\text{IV}` design,
so :math:`4 - 1 = 3` says the main effect **A** is aliased with three-factor interactions and not
with any two-factor interaction, which is what the report prints; and :math:`4 - 2 = 2` says the
two-factor interactions are aliased with each other, which is why the chain for **AB** opens with
**CE** and **DF**. Passing ``display=False`` returns the same information as an object
whose fields (``label``, ``resolution``, ``generators``, ``defining_relation``, ``aliases``) can
be read in code.
