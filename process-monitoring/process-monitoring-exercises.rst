Exercises
=========

.. index::
	pair: exercises; process monitoring

.. admonition:: Question

	Is it fair to say that a monitoring chart is like an online version of a :ref:`confidence interval <univariate_confidence_intervals>`?  Explain your answer.

.. admonition:: Solution

	This question is likely to generate a wide range of answers. No surprise, since there are strong feelings on this point in the `quality control literature <https://doi.org/10.1080/00224065.2000.11980013>`_ as well. The confusion stems from the fact that if you are in phase 1, then no, a monitoring chart is not a confidence interval, but in phase 2, then you can argue that confidence intervals have many similarities to monitoring charts.

	But, in general, I feel the above statement is incorrect. Even in phase 2 a monitoring chart is not really like an on-line confidence interval. Mainly because a monitoring chart is intended to check for *system stability*, and to alarm quickly if the system moves away from the assumed distribution (usually a normal distribution). The monitoring limits are calculated to provide the required alarm level (the ARL). A confidence interval, on the other hand, defines the limits within which we expect to find the true population mean with a certain degree of confidence when we use a given sample of data.

	The similarity comes from the way the monitoring chart's limits are calculated: by using the concept of a confidence interval. But a monitoring chart's limits can and *should be adjusted* up or down to improve your type I and II error levels, while for a confidence interval, the only way to alter the limits is to take a different sample size, take a new sample of data, or choose a different level of confidence. But doing this, will still only find you bounds within which you expect the population mean to lie. A monitoring chart's bounds are only there to signal when things are not the same any more.

.. admonition:: Question

    Use the `batch yields data <https://openmv.net/info/batch-yields>`_ and construct a monitoring chart using the 300 yield values. Use a subgroup of size 5. Report your target value, lower control limit and upper control limit, showing the calculations you made. I recommend that you write your code so that you can reuse it for other questions.

.. admonition:: Solution

	Please see the code below. The Shewhart chart's parameters are as below.

	-	Target = 80.4
	-	Lower control limit at 3 standard deviations = 71.1
	-	Upper control limit at 3 standard deviations = 89.6

	.. image:: ../figures/monitoring/batch-yields-monitoring.png
		:align: right
		:width: 750px
		:scale: 60
		:alt: A Shewhart chart of 60 subgroup means against the subgroup number, with a line at the target, 80.4, and at the control limits, 71.1 and 89.6. All 60 points lie inside the control limits, between about 74.5 and 85.

	.. raw:: html

		<div style="clear: both;"></div>

	Try it yourself:

	.. code-block:: python

		import numpy as np
		import pandas as pd
		from scipy.special import gamma

		pd.options.plotting.backend = "plotly"

		data_file = "https://openmv.net/file/batch-yields.csv"
		batch = pd.read_csv(data_file)

		# Make sure we have the expected data.
		batch.describe()
		Yield = batch["Yield"].to_numpy()

		# To get a feel for the data; looks pretty
		# good, no unusual outliers.
		pd.Series(Yield).plot.line().show()

		N = len(Yield)
		N_sub = 5  # subgroup size
		# Reshape so each column is one subgroup.
		subgroup = Yield.reshape(N // N_sub, N_sub).T
		N_groups = subgroup.shape[1]
		print(subgroup.shape)
		# (5, 60)

		subgroup_sd = subgroup.std(axis=0, ddof=1)
		subgroup_xbar = subgroup.mean(axis=0)

		# Take a look at what these numbers mean.
		pd.Series(subgroup_xbar).plot.line().update_layout(
		    yaxis_title_text="Subgroup average").show()
		pd.Series(subgroup_sd).plot.line().update_layout(
		    yaxis_title_text="Subgroup spread").show()

		# Report your target value, lower control
		# limit and upper control limit, showing
		# the calculations you made.
		target = subgroup_xbar.mean()
		Sbar = subgroup_sd.mean()

		# a_n value is from the table when
		# subgroup size = 5
		an_num = np.sqrt(2) * gamma(N_sub / 2)
		an_den = np.sqrt(N_sub - 1) * gamma(N_sub / 2 - 0.5)
		an = an_num / an_den
		sigma_estimate = Sbar / an
		LCL = target - 3 * sigma_estimate / np.sqrt(N_sub)
		UCL = target + 3 * sigma_estimate / np.sqrt(N_sub)
		print(f"LCL = {LCL:.1f}, target = {target:.1f}, UCL = {UCL:.1f}")
		# LCL = 71.1, target = 80.4, UCL = 89.6

		fig = pd.Series(subgroup_xbar).plot.line(
		    title="Shewhart chart")
		fig.update_layout(
		    yaxis=dict(range=[LCL - 5, UCL + 5],
		               title_text="Subgroup means"))
		fig.add_hline(y=target, line_color="green")
		fig.add_hline(y=UCL, line_color="red")
		fig.add_hline(y=LCL, line_color="red")
		fig.show()

.. admonition:: Question

    The `boards data <https://openmv.net/info/six-point-board-thickness>`_ on the website are from a line which cuts spruce, pine and fir (SPF) to produce general quality lumber that you could purchase at Rona, Home Depot, etc. The price that a saw mill receives for its lumber is strongly dependent on how accurate the cut is made. Use the data for the 2 by 6 boards (each row is one board) and develop a monitoring system using these steps. Each board has six thickness measurements, in mils (thousandths of an inch); use their median as the thickness of the board.

    	a) Plot all the data.
    	b) Now assume that boards 1 to 500 are the phase 1 data; identify any boards in this subset that appear to be unusual (where the board thickness is not consistent with most of the other operation)
    	c) Remove those unusual boards from the phase 1 data. Calculate the Shewhart monitoring limits and show the phase 1 data with these limits. Note: choose a subgroup size of 7 boards.
    	d) Test the Shewhart chart on boards 501 to 2000, the phase 2 data. Show the plot and calculate the type I error rate (:math:`\alpha`) from the phase 2 data; assuming, of course, that all the phase 2 data are from in-control operation.
    	e) Calculate the ARL and look at the chart to see if the number looks about right. Use the time information in the raw data and your ARL value to calculate how many minutes between a false alarm. Will the operators be happy with this?
    	f) Describe how you might calculate the consumer's risk (:math:`\beta`).
    	g) How would you monitor if the saws are slowly going out of alignment?

.. admonition:: Solution

	The answers to this question are derived in the code at the end.

	#.	A plot of the raw data:

		.. image:: ../figures/monitoring/boards-monitoring-raw-data.png
			:alt: A scatter plot titled Thickness: all data. The board thickness, the median of 6 positions, is plotted against the board number, from 1 to 5000. Most of the points lie between about 1620 and 1750, around 1680. The band of points becomes wider as the board number increases, and a few points lie below 1600.
			:width: 750px
			:align: center
	#.	A plot of just the phase 1 data shows no particular outliers. This is a subjective test: you may have marked a few boards, and if this were a process you were responsible for, then you would know more clearly what an outlier was.

		.. image:: ../figures/monitoring/boards-monitoring-find-outliers-phase1.png
			:alt: A scatter plot titled Phase 1 raw data (boards 1 to 500): the board thickness against the board number. The points lie between about 1617 and 1762, around 1680, with no trend. One point, near board 372, lies at about 1762, above all the others.
			:width: 750px
			:align: center

	#.	The thickness of each board is the median of its six measurements. The initial Shewhart parameters found, in mils, were:

		-	UCL = 1699
		-	Target = 1677
		-	LCL	= 1655

		When plotting these limits on the phase 1 data, there was only one subgroup that was found outside the limits (the first subgroup). This subgroup is removed and the limits recalculated. (For this case there was only one, very moderate, subgroup outside the limits - the new limits are basically the same). The new limits

		-	UCL = 1698
		-	Target = 1676
		- 	LCL = 1654

		A Shewhart chart of all the phase 1 data (including outliers, to highlight them) is shown here. The limits were the final limits, after iteratively removing the first unusual subgroup. The code contains all the calculation steps.

		.. image:: ../figures/monitoring/boards-monitoring-Shewhart-phase1.png
			:alt: A Shewhart chart titled Shewhart chart for phase I: training data. The subgroup mean is plotted against the subgroup number, from 1 to 71, with a target line at about 1676 and control limits at about 1654 and 1699. The first subgroup, at about 1701, lies above the upper limit. All the other subgroup means lie inside the limits.
			:width: 750px
			:align: center

	#.	Using these parameters on the phase 2 data generates the following plot:

		.. image:: ../figures/monitoring/boards-monitoring-Shewhart-phase2.png
			:alt: A Shewhart chart titled Shewhart chart for phase II: testing data. The subgroup mean is plotted against the subgroup number, from 72 to 285, with a target line at about 1676 and control limits at about 1654 and 1699. A few subgroup means lie outside the limits, most of them above the upper limit; the highest, about 1713, is near subgroup 158. From about subgroup 255 most of the means lie above the target line.
			:width: 750px
			:align: center

		Assuming the subgroups in phase 2 are all in control, the :math:`\alpha` value is sum of the points outside the limits, divided by the total number of subgroups in phase 2 = 6/214 = 2.8%. This is much greater than the theoretically expected :math:`\alpha` of 0.27%.

		Notice though there is a group of points all on one side of the target line. According to the Western Electric rules, eight or more successive points on one side of the target line are highly improbable and an alarm should be raised. This indicates that these phase 2 testing data are likely not from in-control operation.

	#.	The ARL = :math:`1/\alpha = 1/0.028` = 35.7; i.e. 1 subgroup in every 36 will lie outside the control limits, even if that subgroup is from in-control operation. That number looks about right from the above phase 2 chart, although, most of the outliers seem to occur in the last half of the chart (see answer to part 4). The time stamps in the raw data show that boards 1 to 2000 span about 5 hours and 24 minutes (324 minutes) of operation; during this time there were 285 subgroups that would have been shown on a real Shewhart chart. With an ARL of 36 subgroups, there would be about 8 (285/36) false alarms over these 324 minutes. In other words a false alarm about once every 41 minutes. This is still too high for practical use. Either the limits must be made wider, or this data really is not from in-control operation.


	#.	To calculate the consumer's risk (:math:`\beta`) we require a period of data where we know the blades have shifted, so that the board thickness has been increased or decreased to a new level (mean operating point). Using that out of control, or unstable data, we calculate Shewhart subgroups as usual, and count the number of data points falling within the current LCL and UCL. A count of those in control subgroups divided by the total number of these out of control subgroups would be an estimate of :math:`\beta`.

	#.	As the blades go out of alignment, the variability in the thickness values increases. Two ways to monitor this are

		-	To plot the subgroup standard deviation over time. I have added the nonparametric regression lines against time on the plot to highlight how the variability increases over time. This indicates to me that this data probably was not from in control operation. This is the reality in most processes: we are never sure that the data are from in-control operation; it is always trial and error.

		-	Use a CUSUM chart.

		-	A more sensitive monitoring chart for this would be the exponentially weighted moving variance: MacGregor, J.F. and Harris, T.J., "The Exponentially Weighted Moving Variance", *Journal of Quality Technology*, **25**, p 106-118, 1993.

		.. image:: ../figures/monitoring/boards-monitoring-subgroup-standard-deviation.png
			:alt: A scatter plot titled Slow increase in subgroup variability over the day. The subgroup standard deviation, between about 8 and 46, is plotted against the subgroup number, from 1 to 285. A smooth line through the points rises from about 17 at the first subgroup to about 23 at the last.
			:width: 750px
			:align: center
			:scale: 80


	The calculation steps, in Python:

	.. code-block:: python

		import numpy as np
		import pandas as pd
		from scipy.special import gamma

		pd.options.plotting.backend = "plotly"

		file = "https://openmv.net/file/six-point-board-thickness.csv"
		boards = pd.read_csv(file)

		# One thickness per board: the median of the six positions.
		positions = ["Pos1", "Pos2", "Pos3", "Pos4", "Pos5", "Pos6"]
		thickness = boards[positions].median(axis=1).to_numpy()

		N_sub = 7                    # subgroup size (7 boards)
		phase1_end = 500 // N_sub    # boards 1-500  -> 71 subgroups
		phase2_end = 2000 // N_sub   # boards 1-2000 -> 285 subgroups

		def an(n):
		    return (np.sqrt(2) * gamma(n / 2)
		            / (np.sqrt(n - 1) * gamma((n - 1) / 2)))

		# Subgroup means and standard deviations (7 consecutive boards).
		g = thickness[: (len(thickness) // N_sub) * N_sub].reshape(-1, N_sub).T
		xbar, S = g.mean(axis=0), g.std(axis=0, ddof=1)

		def limits(mask):
		    xdb, sbar = xbar[mask].mean(), S[mask].mean()
		    half = 3 * sbar / (an(N_sub) * np.sqrt(N_sub))
		    return xdb - half, xdb, xdb + half

		# Round 1: all phase-1 subgroups.
		phase1 = np.arange(phase1_end)
		LCL, target, UCL = limits(phase1)
		print(f"Round 1: LCL={LCL:.0f}, target={target:.0f}, UCL={UCL:.0f}")
		# Round 1: LCL=1655, target=1677, UCL=1699

		# Round 2: drop the phase-1 subgroups outside, then recompute.
		inside = phase1[(xbar[phase1] >= LCL) & (xbar[phase1] <= UCL)]
		LCL, target, UCL = limits(inside)
		print(f"Round 2: LCL={LCL:.0f}, target={target:.0f}, UCL={UCL:.0f}")
		# Round 2: LCL=1654, target=1676, UCL=1698

		# Phase 2: subgroups 72 to 285 (boards ~501 to 2000).
		x2 = xbar[phase1_end:phase2_end]
		outside = int((x2 < LCL).sum() + (x2 > UCL).sum())
		alpha = outside / len(x2)
		print(f"Phase 2: {outside} of {len(x2)} outside, "
		      f"alpha={100 * alpha:.1f}%, ARL={1 / alpha:.1f}")
		# Phase 2: 6 of 214 outside, alpha=2.8%, ARL=35.7

		# Part g: subgroup standard deviation rises over time, a sign the
		# saw blades are slowly going out of alignment.
		pd.Series(S[:phase2_end]).plot.line().update_layout(
		    xaxis_title_text="Subgroup number",
		    yaxis_title_text="Subgroup standard deviation").show()

.. admonition:: Question

	Your process with Cpk of 2.0 experiences a drift of :math:`1.5\sigma` away from the current process operating point towards the closest specification limit. What is the new Cpk value; how many defects per million items did you have before the drift?  And after the drift?

.. admonition:: Solution

	The new Cpk value is 1.5. The number of defects per million items at Cpk = 2.0 is 0.00099 (essentially no defects), while at Cpk = 1.5 it is 3.4 defects per million items. Only one side of the distribution is considered here, because Cpk fixes the distance to the closest specification limit only. The value before the drift is therefore a lower bound: a centered process, with the other specification limit equally far away, has twice as many defects (0.002 per million).

	.. code-block:: python

		from scipy.stats import norm

		for Cpk in (2.0, 1.5):
		    n_sigma_distance = 3 * Cpk
		    dpm = norm.cdf(-n_sigma_distance,
		                   loc=0,
		                   scale=1) * 1e6
		    print(f"Cpk = {Cpk}: {dpm:.2g} defects per million")
		# Cpk = 2.0: 0.00099 defects per million
		# Cpk = 1.5: 3.4 defects per million

		# A centered process at Cpk = 2.0 has both tails
		print(f"{2 * norm.cdf(-6) * 1e6:.1g}")  # 0.002

.. admonition:: Question

	Which type of monitoring chart would be appropriate to detect unusual spikes (outliers) in your production process?

.. admonition:: Solution

	A Shewhart chart has no memory, and is suited to detecting unusual spikes in your production. CUSUM and EWMA charts have memory, which makes them much less appropriate: an EWMA chart with a small :math:`\lambda` down-weights a single point and may not flag the spike at all, while a cumulative sum carries the spike forward in every later value.

.. admonition:: Question

	A tank uses small air bubbles to keep solid particles in suspension. If too much air is blown into the tank, then excessive foaming and loss of valuable solid product occurs; if too little air is blown into the tank the particles sink and drop out of suspension.

	.. image:: ../figures/monitoring/tank-suspension.png
		:scale: 70
		:align: right
		:width: 400px
		:alt: A drawing of a tank filled with liquid. A vertical tube runs down the centre of the tank: air enters the tube at the top and leaves near the bottom as bubbles, which rise among small solid particles. An arrow labelled Foam leaves over the edge of the tank at the top right.

	#.	Which monitoring chart would you use to ensure the airflow is always near target?

	#.	Use the `aeration rate dataset <https://openmv.net/info/aeration-rate>`_ from the website and plot the raw data (total litres of air added in a 1 minute period). Are you able to detect any problems?

	#.	Construct the chart you described in part 1, and show its performance on all the data. Make any necessary assumptions to construct the chart.

	#.	At what point in time are you able to detect the problem, using this chart?

	#.	Construct a Shewhart chart, choosing appropriate data for phase 1, and calculate the Shewhart limits. Then use the entire dataset as if it were phase 2 data.

		*	Show this phase 2 Shewhart chart.
		*	Compare the Shewhart chart's performance to the chart in part 3 of this question.

.. admonition:: Solution

	*Solution based on work by Ryan and Stuart (2011 class)*

	#.	A CUSUM chart would be a suitable chart to monitor that the airflow is near target. While a Shewhart chart is also intended to monitor the location of a variable, it has a much larger run length for detecting small shifts. An EWMA chart with small :math:`\lambda` (long memory) would approximate a CUSUM chart, and so would also be suitable

	#.	The aeration rate dataset is depicted below:

		.. image:: ../figures/monitoring/aeration-rate-raw-data.png
			:alt: A time-series plot of the aeration rate, in litres per minute, against time, from 0 to about 575 minutes. The rate varies around 24 L/min, between about 20.5 and 28 L/min, and no shift is obvious.
			:scale: 100
			:width: 750px
			:align: center

		It is very difficult to assess problems from the raw data plot. There might be a slight upward shift around 300 and 500 minutes.

	#.	Assumptions for the CUSUM chart:

		*	We will plot the CUSUM chart on raw data, though you could use subgroups if you wanted to.
		*	The target value can be the mean (24.18) of all the data, or more robustly, use the median (24.1), especially if we expect problems with the raw data (true of almost every real data set).

		The CUSUM chart, using the median as target value showed a problem starting to occur around :math:`t=300`. So we recalculated the median, using only data from 0 to :math:`t=200`, to avoid biasing the target value. Using this median instead, 23.95, we get the following CUSUM chart:

		.. image:: ../figures/monitoring/aeration-CUSUM.png
			:alt: A CUSUM chart: the cumulative deviations of the aeration rate against time, in minutes. The line stays near zero until about 250 minutes, climbs steeply to about 75 by 400 minutes, rises slowly until about 500 minutes and then climbs again, to about 130 at the end.
			:scale: 100
			:width: 750px
			:align: center

	#.	The revised CUSUM chart suggests that the error occurs around 275 min, as evidenced by the steep positive slope thereafter. It should be noted that the CUSUM chart begins to bear a positive slope around 200 min, but this initial increase in the cumulative error would likely not be diagnosable (i.e. using a V-mask).

	#.	For the Shewhart chart, with the limits calculated in the code below, we used

	 	*	Phase I was taken far enough away from the suspected error: 0 - 200 min
	 	*	Subgroup size of :math:`n=5`
		*	:math:`\bar{\bar{x}} = 23.9`
		*	:math:`\bar{S} = 1.28`
		*	:math:`a_n = 0.940`
		*	LCL = :math:`23.9 - 3\cdot\frac{1.28}{0.940\sqrt{5}}= 22.1`
		*	UCL = :math:`23.9 + 3\cdot\frac{1.28}{0.940\sqrt{5}}= 25.8`

	The Shewhart chart applied to the entire dataset is shown below. In contrast to the CUSUM chart, the Shewhart chart does not detect the problem in the aeration rate. The subgroup means stay inside the control limits, so the chart raises no alarm, although the level has shifted: the shift is small compared with the width of the limits, and, unlike the CUSUM chart, the Shewhart chart has no memory with which to accumulate it.

		.. image:: ../figures/monitoring/aeration-Shewhart-chart.png
			:alt: A Shewhart chart of the phase II subgroups against the time order, from 0 to about 565, with a target line at about 23.9 and control limits at about 22.1 and 25.8. All the subgroup means lie inside the limits; the last one lies at the upper limit. A vertical line at 275 carries the note: CUSUM detected the problem at t = 275. After that line more of the subgroup means lie above the target than below it.
			:scale: 100
			:width: 750px
			:align: center

	If you used the Western Electric rules, in addition to the Shewhart chart limits, you would have picked up a consecutive sequence of 8 points on one side of the target around :math:`t=350`.

	The full solution in Python:

	.. code-block:: python

		import numpy as np
		import pandas as pd
		from scipy.special import gamma

		pd.options.plotting.backend = "plotly"

		file = "https://openmv.net/file/aeration-rate.csv"
		aeration = pd.read_csv(file)["Aeration"].to_numpy()

		# Part 2: plot the raw data.
		pd.Series(aeration).plot.line().update_layout(
		    xaxis_title_text="Time [minutes]",
		    yaxis_title_text="Aeration rate").show()

		# Parts 3 and 4: CUSUM chart, using the median of the first
		# 200 points (before the suspected problem) as a robust target.
		target = np.median(aeration[:200])
		S = np.cumsum(aeration - target)
		print(f"mean={aeration.mean():.2f}, median={np.median(aeration):.2f}, "
		      f"CUSUM target={target:.2f}")
		      # mean=24.18, median=24.10, CUSUM target=23.95
		pd.Series(S).plot.line(title="CUSUM chart").update_layout(
		    xaxis_title_text="Time [minutes]",
		    yaxis_title_text="Cumulative sum, S(t)").show()

		# Part 5: Shewhart chart, phase 1 = first 200 points, subgroup n=5.
		N_sub = 5
		p1 = aeration[:200]
		g = p1[: (len(p1) // N_sub) * N_sub].reshape(-1, N_sub).T
		an = (np.sqrt(2) * gamma(N_sub / 2)
		      / (np.sqrt(N_sub - 1) * gamma((N_sub - 1) / 2)))
		xdb = g.mean(axis=0).mean()
		sbar = g.std(axis=0, ddof=1).mean()
		half = 3 * sbar / (an * np.sqrt(N_sub))
		print(f"Shewhart phase 1: xbar={xdb:.1f}, Sbar={sbar:.2f}, "
		      f"LCL={xdb - half:.1f}, UCL={xdb + half:.1f}")
		# xbar=23.9, Sbar=1.28, LCL=22.1, UCL=25.8

		# Use these limits on all the data, as if it were phase 2.
		g_all = aeration[: (len(aeration) // N_sub) * N_sub].reshape(-1, N_sub).T
		x_all = g_all.mean(axis=0)
		outside = int(((x_all < xdb - half) | (x_all > xdb + half)).sum())
		print(f"Subgroups outside: {outside} of {len(x_all)}")
		# Subgroups outside: 0 of 114
		fig = pd.Series(x_all).plot.line(title="Shewhart chart")
		fig.add_hline(y=xdb, line_color="green")
		fig.add_hline(y=xdb - half, line_color="red")
		fig.add_hline(y=xdb + half, line_color="red")
		fig.update_layout(xaxis_title_text="Subgroup number",
		                  yaxis_title_text="Subgroup average")
		fig.show()

.. admonition:: Question

	Do you think a Shewhart chart would be suitable for monitoring the closing price of a stock on the stock market?  Please explain your answer if you agree, or describe an alternative if you disagree.

.. admonition:: Solution

	No, a Shewhart chart is not suitable for monitoring stock prices. Stock prices are volatile variables (not stable), so there is no sense in monitoring their location. Hopefully the stock is moving up, which it should on average, but the point is that stock prices are not stable. Nor are stock prices independent day-to-day.

	So what aspect of a stock price is stable?  The day-to-day change in the price (better, the percentage change) has a roughly constant average and can be monitored. Its variability is not constant over time, though, so limits set in a calm period will alarm often in a turbulent one. Any other *stable* substitute for the price can be monitored too: another alternative is to remove the linear up or down trend from a stock price and monitor the residuals.

	There are many alternatives; if this sort of thing interests you, you might find the area called `technical analysis <https://en.wikipedia.org/wiki/Technical_analysis>`_ worth investigating. An EWMA chart is widely used in this sort of analysis.


.. admonition:: Question

	Describe how a monitoring chart could be used to prevent :index:`over-control` of a batch-to-batch process. (A batch-to-batch process is one where a batch of materials is processed, followed by another batch, and so on).

.. admonition:: Solution

	Over-control of any process takes place when too much corrective action is applied. Using the language of feedback control, your gain is the right sign, but the magnitude is too large. Batch processes are often subject to this phenomenon: e.g. the operator reduces the set-point temperature for the next batch, because the current batch produced product with a viscosity that was too high. But then the next batch has a viscosity that is too low, so the operator increases the temperature set-point for the following batch. This constant switching is known as over-control (the operator is the feedback controller and his/her gain is too high, i.e. they are over-reacting).

	A monitoring chart such as a Shewhart chart would help the operator: if the previous batch was within the limits, then s/he should not take any corrective action. Only take action when the viscosity value is outside the limits. An EWMA chart would additionally provide a one-step ahead prediction, which is an advantage.

.. admonition:: Question

	You need to construct a Shewhart chart. You go to your company's database and extract data from 10 periods of time lasting 6 hours each. Each time period is taken approximately 1 month apart so that you get a representative data set that covers roughly 1 year of process operation. You choose these time periods so that you are confident each one was from in control operation. Putting these 10 periods of data together, you get one long vector that now represents your phase 1 data.

		-	There are 8900 samples of data in this phase 1 data vector.
		-	You form subgroups: there are 4 samples per subgroup and 2225 subgroups.
		-	You calculate the mean within each subgroup (i.e. 2225 means). The mean of those 2225 means is 714.
		-	The standard deviation within each subgroup is calculated; the mean of those 2225 standard deviations is 98.

	#.	Give an unbiased estimate of the process standard deviation?

	#.	Calculate the lower and upper control limits at 3 standard deviations of the subgroup mean from the target. These are called the action limits.

	#.	Operators like warning limits on their charts, so they don't have to wait until an action limit alarm occurs. Discussions with the operators indicate that lines at 590 and 820 might be good warning limits. What percentage of in control operation will lie inside the proposed warning limit region?

.. admonition:: Solution

	#.	An unbiased estimate of the process standard deviation is :math:`\hat{\sigma} = \frac{\overline{S}}{a_n} = \frac{98}{0.921} = \mathrm{106.4}`, since the subgroup size is :math:`n=4`.
	#.	Using the data provided in the question:

		.. math::

			\text{UCL} &= \overline{\overline{x}} + 3 \frac{\overline{S}}{a_n \sqrt{n}} = 714 + 3 \times \frac{98}{0.921 \times 2 } = \mathrm{874} \\
			\text{LCL} &= \overline{\overline{x}} - 3 \frac{\overline{S}}{a_n \sqrt{n}} = 714 - 3 \times \frac{98}{0.921 \times 2 } = \mathrm{554}

	#.	Since Shewhart charts assume a normal distribution in their derivation, we can use the same principle to calculate a :math:`z`-value, and the fraction of the area under the distribution. But you have to be careful here: which standard deviation do you use to calculate the :math:`z`-value?   You should use the standard deviation of the subgroup means, :math:`\sigma/\sqrt{n}`, not the process standard deviation, :math:`\sigma`. The Shewhart chart shows the subgroup averages, so the values of 590 and 820 refer to the subgroup values.

	If that explanation doesn't make sense, think of the central limit theorem: the mean of a group of samples, :math:`\overline{x} \sim \mathcal{N}\left(\mu, \sigma^2/n\right)`, where :math:`\sigma^2` is the process variance, and :math:`\sigma^2/n` is the variance of the subgroup mean, :math:`\overline{x}`.

	.. math::
		z_{\text{low}}  &= \frac{x_\text{low} - \overline{\overline{x}}}{\hat{\sigma}/\sqrt{n}} = \frac{590 - 714}{106.4/\sqrt{4}} = -2.33 \\
		z_{\text{high}} &= \frac{x_\text{high} - \overline{\overline{x}}}{\hat{\sigma}/\sqrt{n}} =\frac{820 - 714}{106.4/\sqrt{4}} = +2.00

	The area below -2.33 is ``norm.cdf(-2.33) = 0.009903076`` (with ``norm`` from ``scipy.stats``), or about 1%. The area below +2.00 is 97.72%. So the total amount of normal operation within the warning limits is 97.72-1.00 = **96.7%**.

	The asymmetry in their chosen warning limits might be because a violation of the lower bound is more serious than the upper bound.

.. admonition:: Question

	.. From the final exam, 2010

	If an exponentially weighted moving average (EWMA) chart can be made to approximate either a CUSUM or a Shewhart chart by adjusting the value of :math:`\lambda`, what is an advantage of the EWMA chart over the other two?  Describe a specific situation where you can benefit from this.

.. admonition:: Solution

	The EWMA chart not only provides control limits for monitoring a process, it also provides a one-step-ahead prediction of the variable being monitored. This is particularly beneficial as the EWMA chart's prediction can be used to adjust process conditions, should the prediction show the process heading towards, or outside, the control limits. This means that changes to the process are only made if they are required. This is extremely important on slow-moving processes, which are prone to overly aggressive control.

.. admonition:: Question

	.. From the final exam, 2010

	The most recent estimate of the process capability ratio for an uncentered process, :math:`\text{PCR}_\text{k}` (Cpk), for a key quality variable was 1.30, and the average quality value was 64.0. Your process operates closer to the lower specification limit of 56.0. The upper specification limit is 93.0.

	What are the two parameters of the system you could adjust, and by how much, to achieve a :math:`\text{PCR}_\text{k}` of 1.67, required by recent safety regulations. Assume you can adjust these parameters independently.

.. admonition:: Solution

	The process capability ratio for an uncentered process, :math:`\text{PCR}_\text{k}`, is given by:

	.. math::
		\text{PCR}_\text{k} = \min \left( \frac{\text{Upper specification limit} - \overline{\overline{x}}}{3\sigma};  \frac{\overline{\overline{x}} - \text{Lower specification limit}}{3\sigma} \right)

	The two adjustable parameters are :math:`\overline{\overline{x}}`, the process target (operating point) and :math:`\sigma`, the process standard deviation. The current process standard deviation is:

	.. math::
		1.30 &= \frac{64.0 - 56.0}{3\sigma} \\
		\sigma &= \frac{64.0 - 56.0}{3 \times 1.30} = 2.05

	*	Adjusting the *operating point* (we would expect to move the operating point away from the LSL):

		.. math::
			1.67 &= \frac{\overline{\overline{x}} - 56.0}{3 \times 2.05}\\
			\overline{\overline{x}} &= 56.0 + 1.67 \times 3 \times 2.05  = 66.3

		So the operating point increases from 64.0 to 66.3 to obtain a higher capability ratio.

	*	Adjusting the *process standard deviation* (we would have to assume we can decrease the standard deviation, keeping the operating point fixed):

		.. math::
			1.67 &= \frac{64.0 - 56.0}{3 \times \sigma}\\
			\sigma &= \frac{64.0 - 56.0}{3 \times 1.67} = 1.60

		Decrease the process standard deviation from 2.05 to 1.60.

.. admonition:: Question

	A bagging system fills bags with a target weight of 37.4 grams and the lower specification limit is 35.0 grams. Assume the bagging system fills the bags with a standard deviation of 0.8 grams:

	#.	What is the current Cpk of the process?
	#.	To what target weight would you have to set the bagging system to obtain Cpk=1.3?
	#.	How can you adjust the Cpk to 1.3 without adjusting the target weight (i.e. keep the target weight at 37.4 grams)?

.. admonition:: Solution

	#.	Recall the Cpk is defined relative to the closest specification limit. So in this case it must be due to the lower limit. Cpk = :math:`\frac{\overline{\overline{x}} - LSL}{3\sigma} = \frac{37.4 - 35.0}{3 \times 0.8} = \mathrm{1.0}`
	#.	To obtain Cpk = 1.3 we solve the above equation for :math:`\overline{\overline{x}} = 1.3 \times 3 \times 0.8 + 35.0 = \mathrm{38.12}` grams.
	#.	Changing the lower specification limit is not an option to raise Cpk: a specification limit is set by what the customer requires, so changing it is in general an artificial way of changing Cpk. The only practical way to improve Cpk is to decrease the process variance (e.g. using better equipment with tighter control). The new :math:`\sigma = \frac{37.4 - 35.0}{3 \times 1.3} = \mathrm{0.615}` grams.

.. admonition:: Question

	Plastic sheets are manufactured on your blown film line. The Cp value is 1.7. You sell the plastic sheets to your customers with specification of 2 mm :math:`\pm` 0.4 mm.

		#.	List three important assumptions you must make to interpret the Cp value.
		#.	What is the theoretical process standard deviation, :math:`\sigma`?
		#.	What would be the Shewhart chart limits for this system using subgroups of size :math:`n=4`?
		#.	Illustrate your answer from part 2 and 3 of this question on a diagram of the normal distribution.

.. admonition:: Solution

	#.	Cp values require us to assume that (a) the process values follow a normal distribution, (b) the process was centered when the data were collected, and (c) that the process was stable (use a monitoring chart to verify this last assumption).
	#.	The range from the lower to the upper specification limit is 0.8 mm, which spans 6 standard deviations. Given the Cp value of 1.7, the process standard deviation must have been :math:`\sigma = \frac{0.8}{1.7 \times 6} = \mathrm{0.0784}` mm.
	#.	This time we have the process standard deviation, so there is no need to estimate it from historical phase 1 data (remember the assumption that Cp and Cpk value are calculated from stable process operation?). The Shewhart control limits would be: :math:`\overline{\overline{x}} \pm 3 \times \frac{\sigma}{\sqrt{n}} = 2 \pm 3 \times 0.0784 / 2`. The LCL = 1.88 mm and the UCL = 2.12 mm.
	#.	An illustration is shown here with the USL, LSL, LCL and UCL, and target values. It is enough to show the LCL and UCL within the LSL and USL on a normal distribution curve. The diagram also shows the distribution for the Shewhart chart (thicker line) and the distribution for the raw process data (thinner line).

	.. image:: ../figures/monitoring/plastic-sheet-control-specification-limits.png
		:alt: Two normal distribution curves on one axis, x from 1.6 to 2.4, both centred at the target, mu = 2.0. The wider, lower curve is the distribution of a single measurement, with its standard deviation marked as sigma. The narrower, taller curve is the distribution of the subgroup mean, with its standard deviation marked as sigma divided by the square root of n. Vertical lines mark the lower and upper specification limits, LSL at 1.6 and USL at 2.4, and inside them the lower and upper control limits, LCL at about 1.88 and UCL at about 2.12.
		:scale: 80
		:align: center
		:width: 600px

	The numbers in parts 2 and 3, in Python:

	.. code-block:: python

		import numpy as np

		# Cp relates the specification width to 6 standard deviations.
		Cp = 1.7
		USL, LSL = 2.0 + 0.4, 2.0 - 0.4
		sigma = (USL - LSL) / (Cp * 6)
		print(f"Process standard deviation = {sigma:.4f} mm")
		# Process standard deviation = 0.0784 mm

		# Shewhart limits for subgroups of size n = 4, at the target.
		n, target = 4, 2.0
		LCL = target - 3 * sigma / np.sqrt(n)
		UCL = target + 3 * sigma / np.sqrt(n)
		print(f"LCL = {LCL:.2f} mm, UCL = {UCL:.2f} mm")
		# LCL = 1.88 mm, UCL = 2.12 mm

	The diagram for part 4, drawn from the same values:

	.. code-block:: python

		import plotly.graph_objects as go
		from scipy.stats import norm

		# The single measurements have standard deviation sigma; the
		# subgroup means, which the Shewhart chart plots, sigma / sqrt(n).
		x = np.linspace(LSL, USL, 500)
		fig = go.Figure()
		fig.add_trace(go.Scatter(x=x, y=norm.pdf(x, target, sigma / np.sqrt(n)),
		                         line_width=4, name="subgroup mean"))
		fig.add_trace(go.Scatter(x=x, y=norm.pdf(x, target, sigma),
		                         name="single measurement"))
		for name, value in (("LSL", LSL), ("LCL", LCL),
		                    ("UCL", UCL), ("USL", USL)):
		    fig.add_vline(x=value, line_dash="dash", annotation_text=name)
		fig.add_vline(x=target)
		fig.update_layout(xaxis_title="Sheet thickness [mm]")
		fig.show()

.. admonition:: Question

	.. Final exam, 2010

	The following charts show the weight of feed entering your reactor. The variation in product quality leaving the reactor was unacceptably high during this period of time.

	.. image:: ../figures/monitoring/monitoring-chart-cycling.png
		:alt: Two charts of the weight of feed entering the reactor. The upper chart, titled Raw data, shows 100 time-ordered samples, in kg/s, that rise and fall in a repeating pattern between about 0.6 and 3.5, with a peak about every six samples. The lower chart, a Shewhart chart, shows 20 subgroup means: they all lie between the lower control limit, 0.99, and the upper control limit, 2.83, near the centre line at 1.91.
		:scale: 80
		:width: 750px
		:align: center

	#.	What can your group of process engineers learn about the problem, using the time-series plot (100 consecutive measurements, taken 1 minute apart).
	#.	Why is this variability not seen in the Shewhart chart?
	#.	Using concepts described elsewhere in this book, why might this sort of input to the reactor have an effect on the quality of the product leaving the reactor?

.. admonition:: Solution

	#.	The time-series plot shows a cyclical, almost saw-tooth, pattern in the weight of feed entering. I would investigate the feeding equipment to see what is leading to these fluctuations in the feed weight. Perhaps some rotary device is responsible for the periodic variation.

	#.	The variability is not seen in the Shewhart monitoring chart. The Shewhart chart used subgroups of size 5 (20 Shewhart samples for 100 time-series samples). Each subgroup spans about one cycle, so these fluctuations cancel out of the subgroup means (a limitation of the Shewhart chart). The cycle is also inside every subgroup, which inflates the subgroup standard deviations and so widens the limits.

	#.	As engineers we are aiming for stability in our processes; stability in the raw material characteristics, stability in how we operate the process over time and minimizing as many disturbances as possible. If we can do this, it will lead to greatly improved consistency in our products (low output variability). Having this sort of input to the reactor means we have to apply (feedback) control to counteract it. In this case the feedback control may not have been effective to eliminate the feed variation, or the feedback control itself caused other disruptions to the process quality.

.. admonition:: Question

	You will come across these terms in the workplace. Investigate one of these topics, using the Wikipedia link below to kick-start your research. Write a paragraph that (a) describes what your topic is and (b) how it can be used when you start working in a company after you graduate, or how you can use it now if you are currently working.

		- `Lean manufacturing <https://en.wikipedia.org/wiki/Lean_manufacturing>`_
		- `Six sigma <https://en.wikipedia.org/wiki/Six_Sigma>`_ and the DMAIC cycle. See the `list of companies <https://en.wikipedia.org/wiki/List_of_Six_Sigma_companies>`_ that use six sigma tools.
		- `Kaizen <https://en.wikipedia.org/wiki/Kaizen>`_ (a component of `The Toyota Way <https://en.wikipedia.org/wiki/The_Toyota_Way>`_)
		- `Genchi Genbutsu <https://en.wikipedia.org/wiki/Genchi_Genbutsu>`_  (also a component of `The Toyota Way <https://en.wikipedia.org/wiki/The_Toyota_Way>`_)

		In early 2010 Toyota received some of its worst press coverage on this topic; see `this article from February 2010 <https://www.reuters.com/article/us-toyota-us-manufacturers-analysis/toyota-stumbles-but-its-kaizen-cult-endures-idUSTRE6161RV20100207>`_.

.. _monitoring-kappa-number-question:

.. admonition:: Question

	The Kappa number is a widely used measurement in the pulp and paper industry. It can be measured on-line, and indicates the severity of chemical treatment that must be applied to a wood pulp to obtain a given level of whiteness (i.e. the pulp's bleachability). Data on the `website <https://openmv.net/info/kappa-number>`_ contain the Kappa values from a pulp mill. Use the first 2000 data points to construct a Shewhart monitoring chart for the Kappa number. You may use any subgroup size you like. Then use the remaining data as your phase 2 (testing) data. Does the chart perform as expected?

.. admonition:: Solution

	The intention of this question is for you to experience the process of iteratively calculating limits from phase 1 data and applying them to phase 2 data.

	The raw data for the entire data set looks as follows. There are already regions in the phase 2 data that we expect to not be from normal operation (around 2500 and 2900)

	.. image:: ../figures/monitoring/Kappa-raw-data.png
		:alt: A scatter plot of the Kappa number raw data against the sequence order, from 0 to about 4450. The values lie between about 10 and 37, around 22. A vertical line at 2000 separates the phase I data, to its left, from the phase II data, to its right. In the phase II data the values lie higher than usual for a short time near 2450 and near 2900.
		:align: center
		:width: 750px

	I used subgroups of size 6 for the figures in this answer, however, the code below is very general, and you can regenerate the plots if you chose a different subgroup size. Just change one of the lines near the top.

	The upper and lower control limits are calculated, and with a subgroup size of :math:`n=6`, there are 333 subgroups and the limits are: LCL = 18.26, target = 21.73, and UCL = 25.21. This is illustrated on the phase 1 data here:

	.. image:: ../figures/monitoring/Kappa-phaseI-first-round.png
		:alt: A Shewhart chart of the phase I subgroups, round 1, against the sequence order, from 1 to 333, with a target line at about 21.7 and control limits at about 18.3 and 25.2. A number of subgroup means lie outside the limits, some above the upper limit and some below the lower limit.
		:align: center
		:width: 750px

	Next we remove the subgroups which lie outside the limits. Please try using the code to see how to do it automatically. The new limits, after removing the subgroups beyond the limits from the first round are: LCL = 18.24, target = 21.71 and UCL = 25.19. They barely changed. But the updated plot with subgroups removed is now shown below. There is no need to perform another round of pruning. With a subgroup size of 4 or smaller you would need to do a third round. You could also have just shifted the limits to a different level, for example, to :math:`\pm 4` standard deviations. We can do this if we have enough process knowledge to understand the implication of it, in terms of profit.

	.. image:: ../figures/monitoring/Kappa-phaseI-second-round.png
		:alt: A Shewhart chart of the phase I subgroups, round 2, against the sequence order, from 1 to about 307, with a target line at about 21.7 and control limits at about 18.2 and 25.2. All the subgroup means lie inside or at the limits.
		:align: center
		:width: 750px

	Now apply these control limits to the phase 2 data. The plot is shown below:

	.. image:: ../figures/monitoring/Kappa-phaseII-testing.png
		:alt: A Shewhart chart of the phase II subgroups, the testing data, against the sequence order, from 1 to about 410, with a target line at about 21.7 and control limits at about 18.2 and 25.2. The subgroup means lie above the upper limit for a run of subgroups between about 70 and 85, reaching about 28, and again between about 140 and 150. Single subgroup means lie outside the limits at other places, the lowest at about 14.5 near subgroup 42.
		:align: center
		:width: 750px

	The limits identify 2 prolonged periods of unusual operation at sequence point 80 and 140. If we apply the Western Electric rules, we see a third unusual region around sequence step 220. A few other alarms are scattered in the phase 2 data. About 7% of the subgroups lie outside these control limits, so these phase 2 data are definitely not from in-control operation; which we expected from the raw data plot at the start of this question.

	The code for all the calculation steps is provided here in Python:

	.. code-block:: python

		import numpy as np
		import pandas as pd
		from scipy.special import gamma

		pd.options.plotting.backend = "plotly"

		file = "https://openmv.net/file/kappa-number.csv"
		kappa = pd.read_csv(file)["Kappa"].to_numpy()

		N_sub = 6              # subgroup size; try other sizes too
		phase1 = kappa[:2000]  # the first 2000 points are phase 1

		# Plot all the data; the vertical line marks the end of phase 1.
		fig = pd.Series(kappa).plot.line()
		fig.add_vline(x=len(phase1))
		fig.update_layout(xaxis_title_text="Sequence order",
		                  yaxis_title_text="Kappa number: raw data")
		fig.show()

		def an(n):
		    return (np.sqrt(2) * gamma(n / 2)
		            / (np.sqrt(n - 1) * gamma((n - 1) / 2)))

		def shewhart_limits(x):
		    """Subgroup ``x`` into columns of N_sub and return the subgroup
		    means together with the (LCL, target, UCL) Shewhart limits."""
		    g = x[: (len(x) // N_sub) * N_sub].reshape(-1, N_sub).T
		    xbar, S = g.mean(axis=0), g.std(axis=0, ddof=1)
		    xdb, sbar = xbar.mean(), S.mean()
		    half = 3 * sbar / (an(N_sub) * np.sqrt(N_sub))
		    return xbar, xdb - half, xdb, xdb + half

		def shewhart_chart(xbar, LCL, target, UCL, title):
		    fig = pd.Series(xbar).plot.line(title=title)
		    fig.add_hline(y=target, line_color="green")
		    fig.add_hline(y=LCL, line_color="red")
		    fig.add_hline(y=UCL, line_color="red")
		    fig.update_layout(xaxis_title_text="Sequence order",
		                      yaxis_title_text="Subgroup average")
		    fig.show()

		# Round 1: all phase-1 subgroups.
		xbar, LCL, target, UCL = shewhart_limits(phase1)
		print(f"Round 1: LCL={LCL:.2f}, target={target:.2f}, UCL={UCL:.2f}")
		# Round 1: LCL=18.26, target=21.73, UCL=25.21
		shewhart_chart(xbar, LCL, target, UCL, "Phase 1 subgroups: round 1")

		# Round 2: drop the subgroups that fell outside, then recompute.
		keep = (xbar >= LCL) & (xbar <= UCL)
		kept = phase1[: len(xbar) * N_sub].reshape(-1, N_sub)[keep].ravel()
		xbar, LCL, target, UCL = shewhart_limits(kept)
		print(f"Round 2: LCL={LCL:.2f}, target={target:.2f}, UCL={UCL:.2f}")
		# Round 2: LCL=18.24, target=21.71, UCL=25.19
		shewhart_chart(xbar, LCL, target, UCL, "Phase 1 subgroups: round 2")

		# Phase 2: everything after the first 2000 points.
		phase2 = kappa[2000:]
		g2 = phase2[: (len(phase2) // N_sub) * N_sub].reshape(-1, N_sub).T
		x2 = g2.mean(axis=0)
		frac = ((x2 < LCL) | (x2 > UCL)).mean()
		print(f"Phase 2 fraction outside limits = {100 * frac:.1f}%")
		# Phase 2 fraction outside limits = 7.1%
		shewhart_chart(x2, LCL, target, UCL, "Phase 2 subgroups")

.. admonition:: Question

	In this section we showed how one can monitor any variable in a process. Modern instrumentation, though, captures a wider variety of data. It is common to measure point values, e.g. temperature, pressure or concentration. But it is increasingly common to measure spectral data. These spectral data are a vector of numbers instead of a single number.

	Below is an example from a pharmaceutical process: a complete spectrum can be acquired many times per minute, and it gives a complete chemical fingerprint or signature of the system. There are 460 spectra in figure below; they could have come, for example, from a process where they are measured 5 seconds apart. It is common to find fibre optic probes embedded into pipelines and reactors to monitor the progress of a reaction or mixing.

	Write a few bullet points how you might monitor a process where a spectrum (a vector) is your data source, and not a "traditional" single point measurement, like a temperature value.

	.. /Users/kevindunn/ConnectMV/Datasets/Spectral data set - NIR/plot_spectra.py

	.. image:: ../figures/monitoring/pharma-spectra.jpg
		:alt: A plot of many spectra, drawn over each other in different colours: the absorbance, between about 2.4 and 6.6, against the wavelength, from 600 to 1900 nanometres. All the spectra have the same shape, with peaks near 1200, 1400, 1580 and 1680 nanometres, and they differ mainly by a vertical offset. Above 1800 nanometres the spectra are noisy, with many sharp spikes.
		:width: 750px
		:align: center
		:scale: 80

.. admonition:: Solution

	A complete spectrum (vector) of values is obtained with every observation. To monitor a process using one of the charts learned about so far (Shewhart, CUSUM, or EWMA chart) we have to reduce this vector down to a single number. Any of these methods will do:

	-	Use a single point at a particular wavelength in the spectrum (e.g. the peak at 1200 nm or 1675 nm).
	-	Use a weighted sum of a region of the spectrum, or the integrated area under a region in the spectrum (these 2 approaches are similar/equivalent)
	-	Use the spectrum to predict a certain property of interest, and then monitor that property instead. For example: use the spectrum to predict the colour of cookies (i.e. how well baked they are) and monitor the "well-bakedness" characteristic.

	Later on we will learn about :ref:`multivariate monitoring methods <LVM_monitoring>`.

.. _monitoring_gas_furnace_question:

.. admonition:: Question

	.. Advanced question

	The carbon dioxide measurement is available from a `gas-fired furnace <https://openmv.net/info/gas-furnace>`_. These data are from phase 1 operation.

	#.	Calculate the Shewhart chart upper and lower control limits that you would use during phase 2 with a subgroup size of :math:`n=6`.
	#.	Is this a useful monitoring chart? What is going in this data?
	#.	How can you fix the problem?

.. admonition:: Solution

	*Solution based on work by Ryan and Stuart (2011 class)*

	First a plot of the raw data will be useful:

	.. image:: ../figures/monitoring/CO2-raw-data.png
		:alt: A scatter plot of the carbon dioxide raw data, between about 45.5 and 60.5, against the sequence order, from 1 to about 296. The points move in slow waves: each value lies close to the one before it, and the series rises and falls by several units over 20 to 40 points.
		:scale: 75
		:width: 750px
		:align: center

	#.	Assuming that the CO\ :sub:`2` data set is from phase 1 operation, the control limits were calculated as follows:

		*	Assume subgroups are independent
		*	:math:`\bar{\bar{x}} =\frac{1}{K}\sum\limits_{k=1}^K\bar{x}_k= 53.5`\
		*	:math:`\bar{S} =\frac{1}{K}\sum\limits_{k=1}^K s_k= 1.10`
		*	:math:`a_n =0.952`
		*	LCL = :math:`53.5 -3 \cdot\frac{1.10}{0.952\sqrt{6}} = 52.1`
		*	UCL = :math:`53.5 +3 \cdot\frac{1.10}{0.952\sqrt{6}} = 54.9`

	#.	The Shewhart chart using a subgroup of size 6 is not a useful monitoring chart. There are too many false alarms, which will cause the operators to just ignore the chart. The problem is that the first assumption of independence is not correct and has a detrimental effect, as shown in :ref:`a previous question <lack_of_independence_question>`.

		.. image:: ../figures/monitoring/CO2-phaseI-first-round.png
			:alt: A Shewhart chart of the phase I subgroups, round 1, against the sequence order, from 1 to 49, with a target line at 53.5 and control limits at 52.1 and 54.9. More than half of the subgroup means lie outside the limits, on both sides, and they move in slow waves between about 47 and 60.
			:scale: 75
			:width: 750px
			:align: center

	#.	One approach to fixing the problem is to subsample the data, i.e. only use every :math:`k^\text{th}` data point as the raw data, with :math:`k` large enough that the sampled values are no longer correlated, and then form subgroups from that sampled data. Use the `autocorrelation function <https://en.wikipedia.org/wiki/Autocorrelation>`_, which ``plot_acf(...)`` from ``statsmodels`` draws in the code below, to verify the degree of relationship. ``plot_acf(CO2)`` shows that the autocorrelation in the raw data is small beyond about the 17th lag.

		A larger subgroup of consecutive values does not fix the problem. The limits use :math:`\overline{S}/(a_n\sqrt{n})`, which assumes the values inside a subgroup are independent; for autocorrelated data the standard deviation inside a subgroup understates :math:`\sigma`, so the limits are too narrow at any subgroup size. With subgroups of size 17 the Shewhart chart still shows frequent violations, though fewer than before.

		An EWMA chart with its usual limits does not fix it either: those limits are found from the assumption that the subgroup means (or raw data, if subgroup size is 1), are independent. What does take the :index:`autocorrelation` into account is to monitor the one-step-ahead prediction errors, and the EWMA can supply that prediction: see the section on :ref:`autocorrelated data <monitoring_autocorrelated_data>`.

		So we are finally left with the conclusion that perhaps these data really are not from in control operation, or, if they are, we must manually adjust the limits to be wider.

	.. code-block:: python

		import numpy as np
		import pandas as pd
		from scipy.special import gamma
		from statsmodels.graphics.tsaplots import plot_acf

		pd.options.plotting.backend = "plotly"

		file = "https://openmv.net/file/gas-furnace.csv"
		data = pd.read_csv(file)
		CO2 = data["CO2"].to_numpy()
		N_raw = len(CO2)
		N_sub = 6

		# Change N_sub to 10, 15, 20, etc. to see
		# the effect of the subgroup size.

		# Plot all the data.
		raw = pd.DataFrame({"Sequence order": np.arange(N_raw), "CO2": CO2})
		raw.plot.scatter(x="Sequence order", y="CO2").update_layout(
		    yaxis_title_text="CO2: raw data").show()

		# Create the subgroups on ALL the raw data.
		# Drop the last few samples so the count is a
		# multiple of N_sub, then reshape into N_sub rows
		# by N_raw/N_sub columns; each column is one
		# subgroup. Calculate the mean and standard
		# deviation within each subgroup.
		N_groups = N_raw // N_sub
		subgroups = CO2[: N_groups * N_sub].reshape(N_groups, N_sub).T
		subgroups_S = subgroups.std(axis=0, ddof=1)
		subgroups_xbar = subgroups.mean(axis=0)
		ylim = (subgroups_xbar.min() - 3,
		        subgroups_xbar.max() + 3)

		# The autocorrelation in the raw data, and
		# between the subgroup means.
		plot_acf(CO2)
		plot_acf(subgroups_xbar)

		# Create a function to calculate Shewhart
		# chart limits.
		def shewhart_limits(xbar, S, sub_n,
		                    N_stdev=3):
		    """Return (LCL, xdb, UCL) which are
		    N_stdev away from the target, given the
		    subgroup means xbar, subgroup standard
		    deviations S, and subgroup size sub_n."""
		    xdb = xbar.mean()  # x-double-bar
		    s_bar = S.mean()
		    num_an = np.sqrt(2) * gamma(sub_n / 2)
		    den_an = np.sqrt(sub_n - 1) * gamma(
		        (sub_n - 1) / 2)
		    an = num_an / den_an
		    LCL = xdb - N_stdev * s_bar / (
		        an * np.sqrt(sub_n))
		    UCL = xdb + N_stdev * s_bar / (
		        an * np.sqrt(sub_n))
		    return LCL, xdb, UCL

		LCL, xdb, UCL = shewhart_limits(
		    subgroups_xbar, subgroups_S, N_sub)
		print(f"LCL = {LCL:.1f}, target = {xdb:.1f}, UCL = {UCL:.1f}")
		# LCL = 52.1, target = 53.5, UCL = 54.9
		outside = ((subgroups_xbar < LCL)
		           | (subgroups_xbar > UCL)).sum()
		print(f"{outside} of {N_groups} subgroups outside")
		# 30 of 49 subgroups outside

		# Any points outside these limits?
		fig = pd.Series(subgroups_xbar).plot.line(
		    title="Phase I subgroups: round 1")
		fig.update_layout(
		    xaxis_title_text="Sequence order",
		    yaxis=dict(range=ylim))
		fig.add_hline(y=UCL, line_color="red")
		fig.add_hline(y=LCL, line_color="red")
		fig.add_hline(y=xdb, line_color="green")
		fig.show()

.. admonition:: Question

	The percentage yield from a batch reactor, and the purity of the feedstock are available as the `Batch yield and purity <https://openmv.net/info/batch-yield-and-purity>`_ data set. Assume these data are from phase 1 operation and calculate the Shewhart chart upper and lower control limits that you would use during phase 2. Use a subgroup size of :math:`n=3`.

	#.	What is phase 1?
	#.	What is phase 2?
	#.	Show your calculations for the upper and lower control limits for the Shewhart chart on the *yield value*.
	#.	Show a plot of the Shewhart chart on these phase 1 data.

.. admonition:: Solution

	*Solution based on work by Ryan McBride, Stuart Young, and Mudassir Rashid (2011 class)*

	#.	Phase 1 is the period from which historical data is taken that is known to be "in control". From this data, upper and lower control limits can be established for the monitored variable that contain a specified percent of all in control data.

	#.	Phase 2 is the period during which new, unseen data is collected by process monitoring in real-time. This data can be compared with the limits calculated from the "in control" data.

	#.	Assuming the dataset was derived from phase 1 operation, the batch yield data was grouped into subgroups of size 3. However, since the total number of data points (N=241) is not a multiple of three, the data set was truncated to the closest multiple of 3, i.e. :math:`N_{new} = 240`, by removing the last data point. Subsequently, the mean and standard deviation were calculated for each of the 80 subgroups. From this data, the lower and upper control limits were calculated as follows:

		.. math::

			\overline{\overline{x}} &= \frac{1}{80}\sum\limits_{k=1}^{80}\overline{x}_k = \bf{75.3}\\
			\overline{S}			&= \frac{1}{80}\sum\limits_{k=1}^{80}s_k = \bf{5.32}\\
			\text{LCL}				&= \overline{\overline{x}} - 3\cdot\frac{\overline{S}}{a_n\sqrt{n}} = \bf{64.9}\\
			\text{UCL}				&= \overline{\overline{x}} + 3\cdot\frac{\overline{S}}{a_n\sqrt{n}} = \bf{85.7}\\
			\text{using}\,\,a_n		&=  0.886\qquad \text{for a subgroup size of 3}\\
			\text{and}\,\,\overline{\overline{x}} &= 75.3

		Noticing that the mean for subgroup 42, :math:`\overline{x}_{42}=63.3`, falls below this LCL, the control limits were recalculated excluding this subgroup from phase 1 data (see the code below). Following this adjustment, the new control limits were calculated to be:

		*	LCL = 65.0
		*	UCL = 85.8

	#.	Shewhart charts for both rounds of the yield data (before and after removing the outlier):

		.. image:: ../figures/monitoring/batch-yield-phaseI-round-1-Yield.png
			:alt: A Shewhart chart of the phase I subgroups, round 1, against the sequence order, from 1 to 80, with a target line at 75.3 and control limits at 64.9 and 85.7. One subgroup mean, 63.3 at subgroup 42, lies below the lower limit. All the others lie inside the limits.
			:width: 750px
			:align: center
			:scale: 80

		.. image:: ../figures/monitoring/batch-yield-phaseI-round-2-Yield.png
			:alt: A Shewhart chart of the phase I subgroups, round 2, against the sequence order, from 1 to 79, with a target line at about 75.4 and control limits at 65.0 and 85.8. All the subgroup means lie inside the limits.
			:scale: 80
			:width: 750px
			:align: center

	.. raw:: html

		<div style="clear: both;"></div>

	.. code-block:: python

		import numpy as np
		import pandas as pd
		from scipy.special import gamma

		pd.options.plotting.backend = "plotly"

		# Recursively calculate the Shewhart limits,
		# trimming subgroups outside the limits each
		# round, until no more points are excluded.
		file = ("https://openmv.net/file/"
		        "batch-yield-and-purity.csv")
		data = pd.read_csv(file)
		y = data["yield"].to_numpy()
		variable = "Yield"
		N = 3

		# No further changes required. The code
		# below will work for any new data set.
		# Truncate to the closest multiple of N
		# so the reshape works.
		y = y[: (len(y) // N) * N]
		subgroups = y.reshape(len(y) // N, N).T
		x_mean = subgroups.mean(axis=0)
		x_sd = subgroups.std(axis=0, ddof=1)
		ylim = (x_mean.min() - 5, x_mean.max() + 5)

		num_an = np.sqrt(2) * gamma(N / 2)
		den_an = np.sqrt(N - 1) * gamma((N - 1) / 2)
		an = num_an / den_an

		k = 1
		doloop = True
		# Prevent infinite loops.
		while doloop and k < 5:
		    S = x_sd.mean()
		    xdb = x_mean.mean()  # x-double-bar
		    LCL = xdb - (3 * S / (an * np.sqrt(N)))
		    UCL = xdb + (3 * S / (an * np.sqrt(N)))
		    print((LCL, UCL))

		    fig = pd.Series(x_mean).plot.line(
		        title=f"Phase I subgroups: round {k}")
		    fig.update_layout(
		        xaxis_title_text="Sequence order",
		        yaxis=dict(range=ylim))
		    fig.add_hline(y=UCL, line_color="red")
		    fig.add_hline(y=LCL, line_color="red")
		    fig.add_hline(y=xdb, line_color="green")
		    fig.show()

		    if not ((x_mean < LCL).any()
		            or (x_mean > UCL).any()):
		        # Finally! No more points to exclude.
		        doloop = False
		    k += 1

		    # Keep only subgroups whose mean falls
		    # inside the current control limits.
		    keep = (x_mean >= LCL) & (x_mean <= UCL)
		    x_sd = x_sd[keep]
		    x_mean = x_mean[keep]

.. admonition:: Question

	You will hear about 6-sigma processes frequently in your career. What does it mean exactly that a process is "6-sigma capable"? Draw a diagram to help illustrate your answer.
