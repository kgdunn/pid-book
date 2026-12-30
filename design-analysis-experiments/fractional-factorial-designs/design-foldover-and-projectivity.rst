.. _DOE-foldover-designs:

Design foldover
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	pair: foldover; experiments
	pair: dealiasing; experiments

.. _kg-sequential-experimentation:

Experiments are not a one-shot operation. They are almost always sequential, as we learn more and more about our system. Once the first screening experiments are complete there will always be additional questions. In this section we consider two common questions that arise after an initial set of fractional factorials have been run.

*Dealias a single main effect* (switch sign of one factor)

In the previous example we had a :math:`2^{7-4}_{\text{III}}` system with generators **D=AB**, **E=AC**, **F=BC**, and **G=ABC**. Effect **C** was the largest effect. But we cannot be sure it was large due to factor **C** alone: it might have been one of the interactions it is aliased with. The aliasing pattern for effect **C** was: :math:`\widehat{\beta}_{\mathbf{C}} \rightarrow` **C** + **AE** + **BF** + **DG**. For example, we might have reason to believe the **AE** interaction is large. We would like to do some additional experiments so that **C** becomes unconfounded with any two-factor interactions.

The way we can do this is to run another 8 experiments, but this time just change the sign of **C** to **-C**; in other words, re-run the original 8 experiments where the *only* thing that is changed is to flip the signs on column **C**; the columns which are generated from column **C** should remain as they were. This implies that the generators have become **D=AB**, **E=-AC**, **F=-BC**, and **G=-ABC**. We must emphasize, do not re-create these generated columns from new signs in column **C**. What we have now is another :math:`2^{7-4}_{\text{III}}` design. You can calculate the aliasing pattern for the recent 8 experiments is :math:`\widehat{\beta}_{\mathbf{C}} \rightarrow` **C** - **AE** - **BF** - **DG**.

.. _kg-foldover:

Now consider putting all 16 runs together and analyzing the joint results. There are now 16 parameters that can be estimated. Using computer software you can see that factor C will have no confounding with any two-factor interactions. Also, any two-factor interactions involving **C** are removed from the other main effects. For example, factor **A** was originally confounded with **CE** with the first 8 experiments; but that will be removed when analyzing all 16 together.

.. _kg-single-factor-foldover:

So our **general conclusion** is: switching the sign of one factor will de-alias that factor's main effect, and all its associated two-factor interactions when analyzing the two fractional factorials together. In the above example, we will have an estimate of **C** that is free of all two-factor interactions, and 2-factor interactions involving **C** will be unconfounded with main effects: i.e. **AC**, **BC**, **CD**, **CE**, **CF** and **CG**. The other six main effects remain aliased with the two-factor interactions that do not involve **C** (for example, **A** with **BD** and **FG**), so the 16 runs together are still a resolution III design.

*Increase design resolution* (switching all signs)

One can improve the aliasing structure of a design when switching all the signs of all factors from the first fraction. Switching the signs means that we take the complete design matrix of factor settings, and simply flip the signs to create the second fraction. A factor setting that was run at the low level in the first fraction is then run at a high level in the second fraction. This includes generated factors: imagine that **D = AB**, and we had **A** :math:`=-1`, **B** :math:`=+1` for a particular run in the first fraction. In the first fraction we would have **D** :math:`= (-1)(+1) = -1`, while in the second fraction it would simply be **D** :math:`=+1`, with **A** :math:`=+1` and **B** :math:`=-1` respectively, since we simply flip signs. **We do not regenerate the generated factors.**

.. _kg-full-foldover:

In the :math:`2^{7-4}_\text{III}` example we ran 8 experiments, with the defining relation

.. centered:: **I = ABD = ACE = BCF = ABCG = BCDE = ACDF = CDG = ABEF = BEG = AFG = DEF = ADEG = CEFG = BDFG = ABCDEFG**

whose shortest words have three letters, which is why the main effects are aliased with two-factor interactions. Now run another 8 experiments with every sign flipped. When the two sets of 8 runs are analyzed together, a word remains a defining word only if it appears with the *same* sign in both halves. Flipping all the factor signs multiplies a word by :math:`(-1)` raised to the power of its length, so the odd-length words change sign and drop out, leaving only the even-length words. (The odd-length words are not lost; they become confounded with the fold, that is, with the split between the two fractions.) The combined 16-run design therefore has the defining relation

.. centered:: **I = ABCG = ABEF = ACDF = ADEG = BCDE = BDFG = CEFG**

with three independent words among these seven, such as **ABCG**, **ABEF** and **ACDF**, serving as generators. Its shortest word now has four letters, so this is a :math:`2^{7-3}_\text{IV}` design: every main effect is aliased only with three-factor and higher interactions, clear of all two-factor interactions, while the two-factor interactions remain aliased with each other. Folding the whole design has bought a clean read on all seven main effects, at the cost of a second batch of 8 runs.

This is a good strategy in general: to run the first fraction of runs to assess the main effects. It serves as a good checkpoint and provides intermediate results to colleagues; it can also be used to get approval/budget to run the next set of experiments. If we then perform another set of runs we know that we are doing them in a way that captures the most additional information, and with the least confounding. Remember experimentation is not done in a single go; it is sequential. We perform experiments, analyze the results, and design further experiments to reach our goal.



Projectivity
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	pair: projectivity; experiments

A final observation for this section is how fractional factorials will collapse down to a full factorial under certain conditions.

Consider the diagram here, where a half fraction in factors **A**, **B** and **C** was run (4 experiments) at the closed points. Note that the markers are reversed from the figure of the :ref:`half fraction <DOE-half-fractions>`, where the open points were the runs; with the axes pointing as in that figure, the closed points here are the complementary half fraction, **C = -AB**.

.. image:: ../../figures/doe/projectivity-of-a-half-fraction-in-3-factors.png
	:align: right
	:scale: 30
	:width: 900px
	:alt: A cube with the factors A, B and C along its edges. Four of its eight corners are closed points, the half-fraction runs, and the other four are open points, the experiments not run. Dashed lines project the cube onto three squares, one for each pair of factors: A and B, A and C, and B and C. In each square all four corners are closed points.


.. FAKE WIDTH ABOVE


On analyzing the data, the experimenter discovers that factor **C** does not actually have an impact on response :math:`y`. This means the **C** dimension could have been removed from the experiment, and is illustrated by projecting the **A** and **B** factors forward, removing factor **C**. Notice that this is now a full factorial in factors **A** and **B**. The same situation would hold if either factor **B** or factor **A** were found to be unimportant. Furthermore if two factors are found to be unimportant, then this corresponds to 2 replicate experiments in 1 factor.

.. _kg-projectivity:

This projectivity of factorials holds in general for a larger number of factors. The above example, actually a :math:`2^{3-1}_\text{III}` experiment, was a case of projectivity = 2. In general, for a fractional factorial built from generators, as the ones in this chapter are, projectivity = :math:`P` = resolution :math:`-` 1. Designs that are not built from generators can have a higher projectivity: the 12-run :ref:`Plackett-Burman design <DOE-saturated-screening-designs>` has resolution III but projectivity 3. So if you have a resolution IV fractional factorial, then it has projectivity = :math:`P = 4 - 1`, implying that it contains a full factorial in 3 factors. So a :math:`2^{6-2}_\text{IV}` (16 runs) system with 6 factors, contains an embedded full factorial using a combination of any 3 factors; if any 3 factors were found unimportant, then a replicated full factorial exists in the remaining 3 factors.
