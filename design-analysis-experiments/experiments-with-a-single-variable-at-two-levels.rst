.. _DOE_expts_with_single_variable:

Experiments with a single variable at two levels
======================================================

This is the simplest type of experiment. It involves an outcome variable, :math:`y`, and one input variable, :math:`x`. The :math:`x`-variable could be a continuous numeric one, such as temperature, or discrete, such as yes/no, on/off, A/B. This type of experiment could be used to answer questions such as the following:

	*	Has the reaction yield increased when using catalyst A or B?

	*	Does the concrete's strength improve when adding a particular binder or not?

	*	Does the plastic's stretchability improve when extruded at various temperatures (a low or high temperature)?

We can perform several runs (experiments) at level A, and some runs at level B. These runs are randomized (i.e. do not perform all the A runs, and then the B runs). We strive to hold all other disturbance variables constant so we pick up only the A-to-B effect. Disturbances are any variables that might affect :math:`y` but, for whatever reason, we don't wish to quantify. If we cannot control the disturbance, then at least we can use :ref:`pairing <univariate_paired_tests>` and :ref:`blocking <DOE_blocking_section>`. Pairing is blocking with blocks of size two: the two runs of a pair are made under the same level of the disturbance, so its effect cancels in their difference. Blocking generalizes this to larger groups, and it is used even when there is only a single factor of interest.

Recap of group-to-group differences
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. _kg-two-group-comparison:

.. _kg-confidence-interval:

.. _kg-t-distribution:

.. _kg-practical-significance:

We have already seen in the :ref:`univariate statistics section <univariate-group-to-group-differences-no-reference-set>` how to analyze this sort of data. We first calculate a pooled variance, then a :math:`z`-value, and finally a confidence interval based on this :math:`z`. Please refer back to that section to review the important assumptions we have to make to arrive at this equation:

.. math::
	s_P^2 &= \frac{(n_A -1) s_A^2 + (n_B-1)s_B^2}{n_A - 1 + n_B - 1}\\
	z &= \frac{(\overline{x}_B - \overline{x}_A) - (\mu_B - \mu_A)}{\sqrt{s_P^2 \left(\frac{1}{n_A} + \frac{1}{n_B}\right)}} \\

.. math::
	\begin{array}{rcccl}
		-c_t &\leq& z &\leq & c_t\\
		(\overline{x}_B - \overline{x}_A) - c_t \times \sqrt{s_P^2 \left(\frac{1}{n_A} + \frac{1}{n_B}\right)} &\leq& \mu_B - \mu_A &\leq & (\overline{x}_B - \overline{x}_A) + c_t  \times \sqrt{s_P^2 \left(\frac{1}{n_A} + \frac{1}{n_B}\right)}
	\end{array}

.. note:: We keep the symbol :math:`z` here to match the univariate section, but because the pooled variance :math:`s_P^2` is *estimated* from the data (rather than known), this statistic is strictly :math:`t`-distributed, not standard normal. That is why the critical value :math:`c_t` and the degrees of freedom :math:`n_A + n_B - 2` come from the :math:`t`-distribution.

We consider the effect of changing from condition A to condition B to be a *statistically* significant effect when this confidence interval does not span zero. However, the width of this interval and how symmetrically it spans zero can cause us to come to a different, *practical* conclusion. In other words, we override the narrow statistical conclusion based on the richer information we can infer from the width of the confidence interval and the variance of the process.

.. _DOE-two-level-allocation:

How many runs at each level?
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. _kg-pooled-variance:

The recap above pooled the two groups into a single variance, :math:`s_P^2`, which already assumes the spread at level A equals the spread at level B. Before running the experiment, there is a planning question hiding inside that assumption: if the budget allows a fixed total of :math:`N` runs, how many should be measured at level A and how many at level B?

Write :math:`n_A` for the number of runs at level A and :math:`n_B = N - n_A` for the number at level B. Keeping the two variances separate, the estimated difference :math:`\overline{x}_B - \overline{x}_A` has variance

.. math::

	\text{var}\left(\overline{x}_B - \overline{x}_A\right) = \frac{\sigma_A^2}{n_A} + \frac{\sigma_B^2}{n_B}

where :math:`\sigma_A^2` and :math:`\sigma_B^2` are the variances of a single run at each level. A precise experiment makes this variance small, so the way we split the budget is itself a design choice. The function below computes the variance for every whole-run split of a budget, together with the *efficiency*: the smallest variance in the table divided by the variance of a given split, written as a percentage. The efficiency says how precise a split is relative to the best split of the same budget.

.. code-block:: python

	import pandas as pd

	def allocation_table(var_A, var_B, cost_A, cost_B, budget):
	    """Variance and efficiency of every whole-run split of a fixed budget."""
	    rows = []
	    n_A = 1
	    while cost_A * n_A < budget:
	        remainder = budget - cost_A * n_A
	        if remainder % cost_B == 0:
	            n_B = remainder // cost_B
	            variance = var_A / n_A + var_B / n_B
	            rows.append((n_A, n_B, variance))
	        n_A += 1
	    table = pd.DataFrame(rows, columns=["n_A", "n_B", "variance"])
	    table["efficiency"] = 100 * table["variance"].min() / table["variance"]
	    return table

	# Equal variances, equal costs, twelve runs (balanced split is best):
	print(allocation_table(1, 1, 1, 1, 12))

	# Level B nine times as variable as level A, equal costs, twelve runs:
	print(allocation_table(1, 9, 1, 1, 12))

	# Equal variances, but a run at level A costs twice as much, budget of 24:
	print(allocation_table(1, 1, 2, 1, 24))

When the two levels have the same variance, :math:`\sigma_A^2 = \sigma_B^2 = \sigma^2`, and a run at either level costs the same, the variance is smallest when the runs are divided evenly. The first call above, with :math:`\sigma^2 = 1` and :math:`N = 12`, gives:

.. tabularcolumns:: |c|c|c|c|

=========  =========  ==========  ============
Runs at A  Runs at B  Variance    Efficiency
=========  =========  ==========  ============
1          11         1.091       30.6%
2          10         0.600       55.6%
3          9          0.444       75.0%
4          8          0.375       88.9%
5          7          0.343       97.2%
6          6          0.333       100.0%
7          5          0.343       97.2%
8          4          0.375       88.9%
9          3          0.444       75.0%
10         2          0.600       55.6%
11         1          1.091       30.6%
=========  =========  ==========  ============

The balanced 6-and-6 split is best, matching the even division that most people would reach for. The penalty for a modest imbalance is small: a 5-and-7 split is still 97.2% efficient. The value of :math:`\sigma^2` does not change any of this. Doubling it doubles every variance in the table and leaves the efficiencies, and so the best split, unchanged.

If the two levels do not have the same variance, the even split is no longer best. Suppose level B is nine times as variable as level A, so :math:`\sigma_A^2 = 1` and :math:`\sigma_B^2 = 9`. The second call above, over the same :math:`N = 12` runs, gives:

.. tabularcolumns:: |c|c|c|c|

=========  =========  ==========  ============
Runs at A  Runs at B  Variance    Efficiency
=========  =========  ==========  ============
1          11         1.818       73.3%
2          10         1.400       95.2%
3          9          1.333       100.0%
4          8          1.375       97.0%
5          7          1.486       89.7%
6          6          1.667       80.0%
7          5          1.943       68.6%
8          4          2.375       56.1%
9          3          3.111       42.9%
10         2          4.600       29.0%
11         1          9.091       14.7%
=========  =========  ==========  ============

Now the best split is 3 runs at level A and 9 at level B, and the balanced split has fallen to 80.0% efficiency. The extra runs at level B offset its larger variance, keeping the term :math:`\sigma_B^2 / n_B` from dominating the sum. With equal costs the variance is smallest when the runs are shared in proportion to the standard deviations, :math:`n_A : n_B = \sigma_A : \sigma_B`, which places 3 and 9 runs here.

.. _kg-allocating-runs-between-two-levels:

Cost can move the split away from even in the same way. Suppose the two levels have the same variance, but a run at level A costs twice as much as a run at level B, and the budget is fixed at a total cost of 24, so that :math:`2 n_A + n_B = 24`. The third call above finds that the variance is smallest with 7 runs at level A and 10 at level B: an unbalanced design whose total run count is not even. Combining both effects, the variance is smallest when

.. math::

	n_A : n_B = \frac{\sigma_A}{\sqrt{c_A}} : \frac{\sigma_B}{\sqrt{c_B}}

where :math:`c_A` and :math:`c_B` are the cost of a single run at each level. The general principle is to place more runs where the variance is larger and where the runs are cheaper. For an even number of runs, the even split is best when :math:`\sigma_A^2 / c_A = \sigma_B^2 / c_B`, of which equal variances and equal costs is the common case. This allocation question, and the case study that motivates it, is treated in the opening chapter of :ref:`Goos and Jones <DOE_references>`.

In practice the two variances are seldom known before the experiment, whereas the two costs usually are. The balanced split stayed at least 80% efficient across every case above, so it is a reasonable default when nothing is known about the variances. When a cost difference is known, the split that accounts for it can be chosen deliberately.

Using linear least squares models
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. _kg-indicator-variable:

There's another interesting way that you can analyze data from an A versus B set of tests and get the identical result to the methods we showed in the section where :ref:`we made group-to-group comparisons <univariate-group-to-group-differences-no-reference-set>`. In this method, instead of using a :math:`t`-test, we use a least squares model of the form:

.. math::

	y_i = b_0 + g d_i + e_i

where :math:`y_i` is the response variable and :math:`d_i` is an indicator variable. For example, :math:`d_i = 0` when using condition A and :math:`d_i=1` for condition B. Build this linear model, and then examine the *confidence interval* for the coefficient :math:`g`.
The code below compares reactors TK104 and TK107 from :ref:`the carbon dioxide exercise in the
univariate section <univariate-CO2-question>` both ways: first with the pooled variance, then with
the least squares model:

.. code-block:: python

	import numpy as np
	from process_improve.regression import OLS
	from process_improve.univariate import ttest_independent

	brittle = pd.read_csv("https://openmv.net/file/brittleness-index.csv")
	group_A = brittle["TK104"].dropna()     # condition A: d = 0
	group_B = brittle["TK107"].dropna()     # condition B: d = 1

	# The pooled variance, the z-value and its confidence interval.
	pooled = ttest_independent(group_A, group_B, conflevel=0.95)
	print(f"z = {pooled['t value']:.4f}, "
	      f"{pooled['ConfInt: Lo']:.1f} <= difference <= {pooled['ConfInt: Hi']:.1f}")
	# z = 1.4056, -21.4 <= difference <= 119.6

	# The least squares model: y against the indicator variable d.
	y = np.concatenate((group_A, group_B))
	d = np.concatenate((np.zeros(len(group_A)), np.ones(len(group_B))))
	model = OLS().fit(d.reshape(-1, 1), y)
	lower, upper = model.conf_intervals_[0]
	print(f"g = {model.coefficients_[0]:.1f}, {lower:.1f} <= g <= {upper:.1f}")
	# g = 49.1, -21.4 <= g <= 119.6

Comparing TK104 and TK107, the first method gives :math:`z = 1.4056` and the 95% confidence interval is :math:`-21.4 \leq \mu_{107} - \mu_{104}\leq 119.6`. Similarly, when coding :math:`d_i = 0` for reactor TK104 and :math:`d_i = 1` for reactor TK107, we get the least squares confidence interval for parameter :math:`g`: :math:`-21.4 \leq g \leq 119.6`. This is a little surprising, because the first method creates a pooled variance and calculates a :math:`z`-value and then a confidence interval. The least squares method builds a linear model, and then calculates the confidence interval from the standard error of :math:`g`, which it estimates from the model's residuals.

Both methods give identical results, but by very different routes. Both also treat the two reactors' values as independent groups. Each row of this data set is in fact one lot of raw material split between the reactors, a pairing that the :ref:`section on randomization <DOE-randomization>` returns to.

.. _DOE-randomization:

The importance of randomization
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	pair: randomization; experiments
	pair: pairing; experiments

.. _kg-randomization:

We :ref:`emphasized in a previous section <univariate-group-to-group-differences-no-reference-set>` that experiments must be performed in random order, so that unmeasured and uncontrolled disturbances are not systematically aligned with the change we are testing. The disturbances still act, but their influence then appears as noise and not as a false effect.

.. _kg-ex-tea:

.. _kg-ref-fisher:

The concept of randomization was elegantly described in an example by Fisher in Chapter 2 of his book, :ref:`The Design of Experiments <DOE_references>`. A lady claims that she can taste the difference in a cup of tea when the milk is added after the tea or when the tea is added after the milk. By setting up :math:`N` cups of tea that contain either the milk first (M) or the tea first (T), the lady is asked to taste these :math:`N` cups and make her assessment. Fisher shows that if the experiments are performed in random order, the actual set of decisions made by the lady are just one of many possible outcomes. He calculates all possibilities (we show how below), and then he calculates the probability of the lady's actual set of decisions being due to chance alone. If the lady has test score values better than by random chance, then there is a reasonable claim the lady is reliable.

.. _kg-randomization-test:

Let's take a look at a more engineering-oriented example. We :ref:`previously considered <univariate-CO2-question>` the brittleness of a material made in either TK104 or TK107. Each lot of raw material was split between the reactors, so each row of that data set is a matched pair. To show the mechanics of a reference set for two independent groups, we first ignore the pairing and treat the values from each reactor as a separate sample; the pairing is taken up after the figure. Let's call them case A (TK104) and case B (TK107) so the notation is more general. We collected 20 brittleness values from TK104 and 23 values from TK107. We will only use the first 8 values from TK104 and the first 9 values from TK107 (you will see why soon):

.. tabularcolumns:: |l|lllllllll|

==========   === === === === === === === === ===
**Case A**   254 440 501 368 697 476 188 525
----------   --- --- --- --- --- --- --- --- ---
**Case B**   338 470 558 426 733 539 240 628 517
==========   === === === === === === === === ===

Fisher's insight was to create one long vector of these outcomes (length of vector = :math:`n_A + n_B`) and randomly assign "A" to :math:`n_A` of the values and "B" to :math:`n_B` of the values. One can show that there are :math:`\dfrac{(n_A + n_B)!}{n_A! n_B!}` possible combinations. For example, if :math:`n_A=8` and :math:`n_B = 9`, then the number of unique ways to split these 17 experiments into two groups of 8 (A) and 9 (B) is 24,310 ways. For example, one way is BABB ABBA ABAB BAAB A, and you would therefore assign the experimental values accordingly (B = 254, A = 440, B = 501, B = 368, A = 697, etc.).

.. _kg-null-hypothesis:

Only one of the 24,310 sequences will correspond to the actual data printed in the above table. Although all the other realizations are possible, they are fictitious. We do this because the null hypothesis, the statement a test takes as true until the data give evidence against it, is that there is no difference between A and B. Values in the table could have come from either system.

So for each of the 24,310 realizations, we calculate the difference of the averages, :math:`\overline{y}_B - \overline{y}_A`, and plot a histogram of these differences. This is shown below, together with a vertical line indicating the actual realization in the table. There are 4956 permutations that had a greater difference than the one actually realized; that is, 79.6% of the combinations had a difference no greater than it.

.. _kg-ex-brittleness:

Had we used a formal test of differences where we pooled the variances, we would have found a :math:`z`-value of 0.8435, and the probability of obtaining that value, using the :math:`t`-distribution with :math:`n_A + n_B - 2 = 15` degrees of freedom, would be 79.4%. See how close they agree?

.. _kg-reference-distribution:

You can build the reference distribution yourself; enumerating all 24,310 splits takes under a second:

.. code-block:: python

	import itertools
	import numpy as np
	import plotly.graph_objects as go

	case_A = np.array([254, 440, 501, 368, 697, 476, 188, 525])
	case_B = np.array([338, 470, 558, 426, 733, 539, 240, 628, 517])
	outcomes = np.concatenate((case_A, case_B))
	n_A, n_total, grand_total = len(case_A), len(outcomes), outcomes.sum()

	differences = []
	for subset in itertools.combinations(range(n_total), n_A):
	    sum_A = outcomes[list(subset)].sum()
	    differences.append((grand_total - sum_A) / (n_total - n_A) - sum_A / n_A)

	observed = case_B.mean() - case_A.mean()
	exceed = sum(d > observed for d in differences)
	print(len(differences), f"{observed:.1f}", exceed, f"{1 - exceed / len(differences):.1%}")
	# 24310 63.2 4956 79.6%

	# A random sample of the splits estimates that probability without enumerating them all.
	rng = np.random.default_rng(0)
	sampled = np.array([rng.permutation(outcomes) for _ in range(100_000)])
	sampled_differences = sampled[:, n_A:].mean(axis=1) - sampled[:, :n_A].mean(axis=1)
	print(f"{(sampled_differences <= observed).mean():.1%}")
	# 79.4%

	# The first 8 values of each case are matched pairs, one lot of raw material each. The
	# reference set for pairs is every assignment of signs to the 8 differences, B minus A.
	paired = case_B[:n_A] - case_A
	sign_sets = itertools.product([-1, 1], repeat=n_A)
	paired_means = [np.mean(np.array(signs) * paired) for signs in sign_sets]
	as_large = sum(m >= paired.mean() for m in paired_means)
	print(len(paired_means), f"{paired.mean():.1f}", as_large, f"{as_large / len(paired_means):.1%}")
	# 256 60.4 1 0.4%

	# The t-distribution with n_A + n_B - 2 = 15 degrees of freedom, on the scale of the
	# difference (its pooled standard error) and of the histogram's counts.
	from scipy import stats

	dof = n_total - 2
	s_pooled = np.sqrt(((n_A - 1) * case_A.var(ddof=1) + (len(case_B) - 1) * case_B.var(ddof=1)) / dof)
	std_error = s_pooled * np.sqrt(1 / n_A + 1 / len(case_B))
	print(f"{observed / std_error:.4f}", f"{stats.t.cdf(observed / std_error, dof):.1%}")
	# 0.8435 79.4%
	width = (max(differences) - min(differences)) / 50
	curve_x = np.linspace(min(differences), max(differences), 201)
	curve_y = stats.t.pdf(curve_x / std_error, dof) / std_error * len(differences) * width

	fig = go.Figure(go.Histogram(x=differences, name="splits",
	                            xbins=dict(start=min(differences), end=max(differences), size=width)))
	fig.add_scatter(x=curve_x, y=curve_y, mode="lines", name="t-distribution, 15 degrees of freedom")
	fig.add_vline(x=observed, line_color="red")
	fig.update_layout(xaxis_title="Difference in averages, B minus A",
	                  yaxis_title="Number of splits")
	fig.show()

.. figure:: ../figures/doe/single-experiment-randomization.png
	:align: center
	:scale: 60
	:width: 900px
	:alt: Histogram of the average B-minus-A difference over all randomization permutations

The figure shows the differences in the averages, :math:`\overline{y}_B - \overline{y}_A`, for the 24,310 realizations. The vertical line represents the difference in the average for the one particular set of numbers we measured in the experiment. The smooth curve is the :math:`t`-distribution with 15 degrees of freedom, scaled to the same number of experiments, so that the two ways of judging the result can be compared directly.

Recall that independence is required to calculate the :math:`z`-value for the average difference and compare it against the :math:`t`-distribution. Randomizing the runs is what justifies using the :math:`t`-distribution as an approximation to this reference distribution. Without randomization, these :math:`z`-values and confidence intervals may be misleading.

The two cases here are not independent groups, though. The first 8 values of each case come from the same 8 lots of raw material, and case B is the higher of the two in every one of those pairs. For matched pairs the reference set is built from the 8 differences, B minus A: if there is no difference between the reactors, each difference is as likely to be negative as positive, which gives :math:`2^8 = 256` assignments of signs. The observed average difference, 60.4, is the largest of the 256, a probability of 0.4%, where the unpaired reference set has 20.4% of its splits beyond the observed one. The variation from lot to lot is large compared with the difference between the reactors, and the :ref:`paired analysis <univariate_paired_tests>` removes it.

The reason we prefer using the :math:`t`-distribution approach over randomization is that formulating all random combinations and then calculating all the average differences as shown here quickly becomes impractical. The complete dataset has 20 values from group A and 23 values from group B, which can be split in 960,566,918,220 ways. Enumerating them in Python takes about 3.5 seconds per million combinations on a current machine, so the full set would take around 40 days of computing, against a fraction of a second for the :math:`t`-distribution result. In practice the splits are sampled and not enumerated: the 100,000 random splits of the 17 values in the code give 79.4%, against 79.6% from all 24,310.
