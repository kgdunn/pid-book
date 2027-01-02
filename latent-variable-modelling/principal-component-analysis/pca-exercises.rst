PCA Exercises
~~~~~~~~~~~~~

.. index::
	pair: exercises; latent variable modelling

Each exercise introduces a new topic or highlights some interesting aspect of PCA.

Room temperature data
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

* :math:`N = 144`
* :math:`K = 4` + 1 column containing the date and time at which the 4 temperatures were recorded
* Web address: https://openmv.net/info/room-temperature
* Description: Temperature measurements from 4 corners of a room

.. image:: ../../figures/examples/room-temperature/room-temperature-plots.png
	:alt: Four thermometer readings over three days, one panel per corner of the room
	:scale: 80
	:width: 750px
	:align: center

**Objectives**

Before even fitting the model:

#.	How many latent variables do you expect to use in this model?  Why?

#.	What do you expect the first loading vector to look like?

Now build a PCA model.

#.	How much variation was explained by the first and second latent variables? Is this result surprising, :ref:`given the earlier description <LVM_room_temperature_example>` of the dataset?

#.	Plot a time series plot (also called a line plot) of :math:`t_1`. Did this match your expectations?  Why/why not?

#.	Plot a bar plot of the loadings for the second component. Given this bar plot, what are the characteristics of an observation with a large, positive value of :math:`t_2`; and a large, negative :math:`t_2` value?

#.	Now plot the time series plot for :math:`t_2`. Again, does this plot match your expectations?

Now use the :ref:`concept of brushing <LVM_linking_brushing>` to interrogate and learn from the model.

#.	Plot a score plot of :math:`t_1` against :math:`t_2`.

#.	Also plot the time series plot of the raw data.

#.	Select a cluster of interest in the score plot and see the brushed values in the raw data. Are these the values you expected to be highlighted?

#.	Next plot the Hotelling's |T2| line plot, as :ref:`described earlier <LVM-Hotellings-T2>`. Does the 95% limit in the Hotelling's |T2| line plot correspond to the 95% limit in the score plot?

#.	Also plot the SPE line plot. Brush the outlier in the SPE plot and find its location in the score plot.

#.	Why does this point have a large SPE value?

#.	Describe how a 3-D scatter plot would look with :math:`t_1` and :math:`t_2` as the :math:`(x,y)` axes, and SPE as the :math:`z`-axis.

.. image:: ../../figures/examples/room-temperature/3d-example-empty.png
	:alt: Empty three-dimensional axes, with t1 and t2 on the base and SPE as the height
	:scale: 50
	:width: 750px
	:align: center

What have we learned?

*	Interpreted that a latent variable is often a true driving force in the system under investigation.
*	How to interpret a loadings vector and its corresponding score vector.
*	Brushing multivariate and raw data plots to confirm our understanding of the model.
*	Learned about Hotelling's |T2|, whether we plot it as a line plot, or as an ellipse on a scatter plot.
*	We have confirmed how the scores are on the model plane, and the SPE is the distance from the model plane to the actual observation.

Food texture data set
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

* :math:`N = 50`
* :math:`K = 5` + 1 column containing the labels for each batch
* Web address: https://openmv.net/info/food-texture
* Description: Data from a :ref:`food manufacturer making a pastry product <LVM_food_texture_example>`. Each row contains the 5 quality attributes of a batch of product.

#.	Fit a PCA model.

#.	Report the :math:`R^2` values for the overall model and the :math:`R^2` values for each variable, on a per-component basis for components 1, 2, and 3. Comment on what each latent variable is explaining and by how much.

#.	Plot the loadings plot as a bar plot for :math:`p_1`. Does this match the values :ref:`given earlier <LVM_food_texture_example>`?  Interpret what kind of pastry would have a large positive :math:`t_1` value?

#.	What feature(s) of the raw data does the second component explain?  Plot sequence-ordered plots of the raw data to confirm your answer.

#.	Look for any observations that are unusual. Are there any unusual scores? SPE values?  Plot contribution plots for the unusual observations and interpret them.

#.	**Replicate the** :math:`t_1` **score for pastry "B758" by hand.** Pastry "B758" is row 36 of the dataset, with raw values
	``Oil = 21.2``, ``Density = 2570``, ``Crispy = 14``, ``Fracture = 13``, ``Hardness = 105``. Using the centring vector
	:math:`\bar{x} = [17.2, 2857.6, 11.5, 20.9, 128.2]` and the standard-deviation vector :math:`[1.6, 124.5, 1.78, 5.47, 31.1]`, both
	rounded from the table in the :ref:`worked example <LVM_food_texture_example>`, scale each variable, then form
	:math:`t_1 = 0.46\,x_\text{oil} - 0.48\,x_\text{density} + 0.53\,x_\text{crispy} - 0.50\,x_\text{fract} + 0.15\,x_\text{hard}`.
	You should get :math:`t_1 \approx 3.6`. Describe what a pastry with that profile looks like in terms of its five attributes.

#.	**Repeat for pastry "B694"**, row 33 of the dataset, with raw values ``Oil = 15.5``, ``Density = 3125``, ``Crispy = 7``, ``Fracture = 33``, ``Hardness = 92``. You should
	get :math:`t_1 \approx -4.14` by hand; the fitted model reports :math:`-4.17`, and the gap comes from the rounded loadings, means and
	standard deviations used in the hand calculation. Contrast this attribute profile against pastry B758. Which contributions to :math:`t_1`
	(variable-by-variable) are largest in magnitude for each of the two pastries, and what does that tell you about which raw measurements
	drive the first component?

**Reproducing this analysis in Python**

The block below runs the analysis in the order of the questions, including the hand-calculation verifications for questions 6 and 7. It uses the same
``process-improve`` package and plotly idiom as the rest of the book. Its score plot and |T2| plot judge the pastries the model was fitted
to, so they pass ``judged_rows="fitted"``, the :ref:`limit for those observations <LVM-Hotellings-T2-judged-rows>`.

.. code-block:: python

	import numpy as np
	import pandas as pd
	import plotly.graph_objects as go
	from plotly.subplots import make_subplots
	from process_improve.multivariate import PCA, MCUVScaler

	food = pd.read_csv("https://openmv.net/file/food-texture.csv", index_col=0)

	scaler = MCUVScaler().fit(food)
	food_scaled = scaler.transform(food)
	model = PCA(n_components=2).fit(food_scaled)

	# Q2: cumulative R^2 after 1, 2 and 3 components, overall and for each variable
	model_3 = PCA(n_components=3).fit(food_scaled)
	print(model_3.r2_cumulative_.round(3).tolist())
	# [0.606, 0.865, 0.927]
	print(model_3.r2_per_variable_.round(2))
	#              1     2     3
	# Oil       0.63  0.81  0.95
	# Density   0.69  0.86  0.86
	# Crispy    0.86  0.91  0.92
	# Fracture  0.77  0.83  0.93
	# Hardness  0.07  0.91  0.98

	# Q3: bar plot of the first loading p1
	p1 = model.loadings_.iloc[:, 0]
	fig = go.Figure(go.Bar(x=p1.index, y=p1.values,
		marker_color=["#1f77b4" if v >= 0 else "#d62728" for v in p1.values]))
	fig.add_hline(y=0, line_color="black", line_width=0.6)
	fig.update_layout(yaxis_title="p1 loading", height=380,
		margin=dict(l=70, r=20, t=20, b=60))
	fig.show()

	# Q4: scores plot t1 vs t2, and the raw data in sequence order
	fig = model.score_plot(pc_horiz=1, pc_vert=2, judged_rows="fitted")
	fig.show()

	sample = np.arange(len(food))
	fig = make_subplots(rows=5, cols=1, shared_xaxes=True, vertical_spacing=0.03,
		subplot_titles=list(food.columns))
	for k, col in enumerate(food.columns, start=1):
		fig.add_trace(go.Scatter(x=sample, y=food[col], mode="lines",
			showlegend=False), row=k, col=1)
	fig.update_xaxes(title_text="Sample number", row=5, col=1)
	fig.update_layout(height=720, margin=dict(l=70, r=20, t=40, b=40))
	fig.show()

	# Q5: Hotelling's T^2 and SPE of the two-component model, the pastries above each
	# 95% limit, and the contribution of each variable to their T^2 or SPE value
	model.t2_plot(judged_rows="fitted").show()
	model.spe_plot().show()

	t2 = model.hotellings_t2_.iloc[:, -1]
	spe = model.spe_.iloc[:, -1]
	high_t2 = t2[t2 > model.hotellings_t2_limit(0.95, judged_rows="fitted")].index.tolist()
	high_spe = spe[spe > model.spe_limit(0.95)].index.tolist()
	print(high_t2, high_spe)
	# ['B694', 'B758'] ['B485', 'B575']

	t2_contributions = model.t2_contributions(food_scaled).loc[high_t2]
	spe_contributions = model.spe_contributions(food_scaled).loc[high_spe]
	print(t2_contributions.round(2))
	#        Oil  Density  Crispy  Fracture  Hardness
	# B694  0.44     0.96    2.16      1.83      0.80
	# B758  2.63     2.44    0.51      0.43      0.68
	print(spe_contributions.round(2))
	#        Oil  Density  Crispy  Fracture  Hardness
	# B485 -1.15    -0.45    0.06     -0.72     -0.54
	# B575 -0.04    -1.23   -1.10      0.24      0.87

	for name, contributions in [("T^2", t2_contributions), ("SPE", spe_contributions)]:
		fig = go.Figure([go.Bar(x=food.columns, y=row.values, name=pastry)
			for pastry, row in contributions.iterrows()])
		fig.update_layout(barmode="group", yaxis_title=f"Contribution to {name}", height=380)
		fig.show()

	# Q6: hand calculation of t1 for B758 (row 36, i.e. iloc[35])
	xbar_pub = np.array([17.2, 2857.6, 11.5, 20.9, 128.2])
	sd_pub = np.array([1.6, 124.5, 1.78, 5.47, 31.1])
	p1_pub = np.array([0.46, -0.48, 0.53, -0.50, 0.15])

	b758_raw = food.iloc[35].values
	b758_scaled = (b758_raw - xbar_pub) / sd_pub
	t1_b758 = float(np.dot(b758_scaled, p1_pub))
	print(f"B758 by hand: {t1_b758:.2f}, from the model: {model.scores_.iloc[35, 0]:.2f}")
	# B758 by hand: 3.61, from the model: 3.61

	# Q7: repeat for B694 (row 33, i.e. iloc[32])
	b694_raw = food.iloc[32].values
	b694_scaled = (b694_raw - xbar_pub) / sd_pub
	t1_b694 = float(np.dot(b694_scaled, p1_pub))
	print(f"B694 by hand: {t1_b694:.2f}, from the model: {model.scores_.iloc[32, 0]:.2f}")
	# B694 by hand: -4.14, from the model: -4.17

	# Variable-by-variable contributions for each pastry, for the comparison
	# requested in Q7.
	contributions = pd.DataFrame({
		"B758": b758_scaled * p1_pub,
		"B694": b694_scaled * p1_pub,
	}, index=food.columns)
	print(contributions.round(2))

Food consumption data set
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

This data set has become a classic data set when learning about multivariate data analysis. It consists of

*	:math:`N=16` countries in the European area
*	:math:`K=20` food items
*	Missing data: yes
*	Web address: https://openmv.net/info/food-consumption
*	Description: The data table lists for each country the relative consumption of certain food items, such as tea, jam, coffee, yoghurt, and others.

.. image:: ../../figures/examples/food-consumption/food-consumption.png
	:alt: A table with one row for each of 16 countries, from Germany to Ireland, and one column for each of 20 food items, such as real coffee, tea, garlic and crisp bread. Each cell holds a number, except three shaded cells that hold no value.
	:scale: 80
	:width: 750px
	:align: center

#.	Fit a PCA model to the data using 2 components.

#.	Plot a loadings plot of :math:`p_1` against :math:`p_2`. Which are the important variables in the first component? And the second component?

#.	Since each column represents food consumption, how would you interpret a country with a high (positive or negative) :math:`t_1` value?  Find countries that meet this criterion.  Verify that this country does indeed have this interpretation (*hint*: use a contribution plot and examine the raw data in the table).

#.	Plot the SPE of the two-component model. Use a contribution plot to interpret any interesting outliers.

#.	Now add a third component and plot SPE after 3 components. What has happened to the observations you identified in the previous question?  Investigate the loadings plot for the third component now (as a bar plot)  and see which variables are heavily loaded in the 3rd component.

#.	Also plot the :math:`R^2` values for each variable, after two components, and after 3 components. Which variables are modelled by the 3rd component?  Does this match with your interpretation of the loadings bar plot in the previous question?
#.	Now plot a score plot of the 3rd component against the 1st component. Generate a contribution plot in the score from the interesting observation(s) you selected in part 4. Does this match up with your interpretation of what the 3rd component is modelling?

What we learned:

* Further practice of our skills in interpreting score plots and loading plots.
* How to relate contribution plots to the loadings and the :math:`R^2` values for a particular component.

Silicon wafer thickness
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

* :math:`N=184`
* :math:`K=9`
* Web address: https://openmv.net/info/silicon-wafer-thickness
* Description: These are nine thickness measurements recorded from various batches of silicon wafers. One wafer is removed from each batch and the thickness of the wafer is measured at the nine locations, as shown in the illustration.

.. figure:: ../../figures/examples/silicon-wafer-thickness/silicon-wafer-thickness-locations.png
	:alt: A circular wafer with nine numbered locations: 1 at the centre; 2, 3, 4 and 5 in a ring around it; and 6, 7, 8 and 9 near the edge, at the bottom, left, top and right.
	:scale: 50
	:width: 500px
	:align: center

#.	Build a PCA model on all the data.

#.	Plot the scores for the first two components. What do you notice?  Investigate the outliers, and the raw data for each of these unusual observations. What do you conclude about those observations?

#.	Exclude the unusual observations and refit the model.

#.	Now plot the scores plot again; do things look better?  Record the :math:`R^2` and :math:`Q^2` values (from cross-validation) for the first three components. Compare :math:`R^2` and :math:`Q^2` for each component; which components does cross-validation support?

#.	Plot a loadings plot for the first component. What is your interpretation of :math:`p_1`?  Given the :math:`R^2` and :math:`Q^2` values for this first component (previous question), what is your interpretation about the variability in this process?

#.	And the interpretation of :math:`p_2`?  From a quality control perspective, if you could remove the variability due to :math:`p_2`, how much of the variability would you be removing from the process?

#.	Also plot the corresponding time series plot for :math:`t_1`. What do you notice in the sequence of score values?

#.	Repeat the above question for the second component.

#.	Finally, plot both the :math:`t_1` and :math:`t_2` series overlaid on the same plot, in time-order, to see the smaller variance that :math:`t_2` explains.

#.	**Train / test split.** Rebuild the model using only the first 100 observations. Then apply that model to **all 184** rows as test data,
	in time order, and plot the Hotelling's :math:`T^2` and SPE traces over the full 184-sample span with a vertical line at sample 100 marking
	the train / test boundary.

#.	**Outlier persistence.** Do the wafers you flagged as outliers earlier still appear extreme on this train-on-100 model? Do new outliers
	surface in samples 101-184? For any sample that crosses the 95% :math:`T^2` or SPE limit, plot a contribution plot and report which of the
	nine grid locations is driving the alarm.

**Reproducing this analysis in Python**

The block below runs the exercise in the order of the questions: a model on all 184 wafers to find the unusual ones, the model refitted
without them for questions 3 to 9, then the train-and-test variant for questions 10 and 11. Wafers are numbered from 0, as in the code.

Wafers 38 and 39, two of the four excluded in question 3, are among the first 100. They are left out of the training set for question 10
as well, so that they do not bias that model or its limits, and are still projected onto it with all the other wafers. The 98 wafers
the model was fitted to are judged by the |T2| and SPE limits for those observations, and the other 86 by the wider limits for new
observations (:ref:`which observations a limit judges <LVM-Hotellings-T2-judged-rows>`).

.. code-block:: python

	import numpy as np
	import pandas as pd
	import plotly.graph_objects as go
	from process_improve.multivariate import PCA, MCUVScaler

	wafer = pd.read_csv("https://openmv.net/file/silicon-wafer-thickness.csv")

	# Q1, Q2: PCA on all 184 wafers, to find the unusual ones
	scaler = MCUVScaler().fit(wafer)
	model = PCA(n_components=2).fit(scaler.transform(wafer))
	print(model.r2_cumulative_.round(3).tolist())
	# [0.908, 0.937]

	model.score_plot(pc_horiz=1, pc_vert=2, judged_rows="fitted").show()
	model.t2_plot(judged_rows="fitted").show()
	model.spe_plot().show()

	t2_all = model.hotellings_t2_.iloc[:, -1]
	unusual = t2_all[t2_all > model.hotellings_t2_limit(0.99, judged_rows="fitted")].index.tolist()
	print(unusual)
	# [38, 39, 110, 154]

	# Q3, Q4: exclude them and refit; R^2 and Q^2 for the first three components.
	# select_n_components takes the raw data: it centres and scales inside every fold.
	clean = wafer.drop(index=unusual)
	scaler = MCUVScaler().fit(clean)
	model = PCA(n_components=3).fit(scaler.transform(clean))
	print(model.r2_cumulative_.round(3).tolist())
	# [0.828, 0.876, 0.922]
	chosen = PCA.select_n_components(clean, max_components=3, cv=7, cv_scheme="ekf",
		n_repeats=5, random_state=42)
	print(chosen.q2.round(3).to_list())
	# [0.778, 0.545, 0.442]

	# Q5, Q6: loadings of the first two components
	for a in (1, 2):
		p = model.loadings_.iloc[:, a - 1]
		fig = go.Figure(go.Bar(x=p.index, y=p.values,
			marker_color=["#1f77b4" if v >= 0 else "#d62728" for v in p.values]))
		fig.add_hline(y=0, line_color="black", line_width=0.6)
		fig.update_layout(yaxis_title=f"p{a} loading", height=380,
			margin=dict(l=70, r=20, t=20, b=60))
		fig.show()

	# Q7 to Q9: the two score sequences, in time order
	fig = go.Figure()
	fig.add_trace(go.Scatter(x=clean.index, y=model.scores_.iloc[:, 0],
		mode="lines", name="t1", line=dict(color="#1f77b4")))
	fig.add_trace(go.Scatter(x=clean.index, y=model.scores_.iloc[:, 1],
		mode="lines", name="t2", line=dict(color="#d62728", dash="dash")))
	fig.update_layout(xaxis_title="Sample (wafer index)",
		yaxis_title="Score", height=380)
	fig.show()

	# Q10: train on the first 100 wafers, without the unusual ones among them; test on all 184.
	train = wafer.iloc[:100].drop(index=[i for i in unusual if i < 100])
	scaler_t = MCUVScaler().fit(train)
	model_t = PCA(n_components=2).fit(scaler_t.transform(train))
	result = model_t.diagnose(scaler_t.transform(wafer))

	t2 = result.cumulative_hotellings_t2.iloc[:, -1]
	spe = result.spe
	# the wafers the model was fitted to, and the new ones, each against its own limit
	t2_limit = pd.Series(float(model_t.hotellings_t2_limit(conf_level=0.95, judged_rows="new")),
		index=t2.index)
	t2_limit.loc[train.index] = float(model_t.hotellings_t2_limit(conf_level=0.95,
		judged_rows="fitted"))
	spe_limit = pd.Series(float(model_t.spe_limit(conf_level=0.95, judged_rows="new")),
		index=spe.index)
	spe_limit.loc[train.index] = float(model_t.spe_limit(conf_level=0.95, judged_rows="fitted"))

	fig = go.Figure()
	fig.add_trace(go.Scatter(x=t2.index, y=t2.values, mode="lines",
		name="T^2 (cumulative)"))
	fig.add_trace(go.Scatter(x=t2_limit.index, y=t2_limit.values, mode="lines",
		line=dict(color="red", dash="dash", shape="hv"), name="95% limit"))
	fig.add_vline(x=99.5, line_color="grey", line_dash="dot",
		annotation_text="train / test boundary")
	fig.update_layout(xaxis_title="Sample (wafer index)",
		yaxis_title="Hotelling's T^2", height=380)
	fig.show()

	fig = go.Figure()
	fig.add_trace(go.Scatter(x=spe.index, y=spe.values, mode="lines",
		name="SPE"))
	fig.add_trace(go.Scatter(x=spe_limit.index, y=spe_limit.values, mode="lines",
		line=dict(color="red", dash="dash", shape="hv"), name="95% limit"))
	fig.add_vline(x=99.5, line_color="grey", line_dash="dot",
		annotation_text="train / test boundary")
	fig.update_layout(xaxis_title="Sample (wafer index)",
		yaxis_title="SPE", height=380)
	fig.show()

	# Q11: which wafers cross the 95% limits?
	flagged_t2 = t2[t2 > t2_limit].index.tolist()
	flagged_spe = spe[spe > spe_limit].index.tolist()
	print("Flagged by T^2:", flagged_t2)
	# Flagged by T^2: [8, 20, 25, 38, 39, 40, 44, 47, 56, 61, 65, 84, 110, 112, 117, 120, 121, 152, 154]
	print("Flagged by SPE:", flagged_spe)
	# Flagged by SPE: [20, 22, 48, 66, 145, 154, 160, 176]

	# Of the 84 held-out wafers, how many are above each limit? 5% of 84 is about 4.
	print(sum(i >= 100 for i in flagged_t2), sum(i >= 100 for i in flagged_spe))
	# 7 4

	# The contribution of each grid location, for the four wafers excluded in question 3
	t2_contributions = model_t.t2_contributions(scaler_t.transform(wafer)).loc[unusual]
	print(t2_contributions.round(1))
	#       G1    G2   G3    G4   G5    G6    G7     G8    G9
	# 38   4.9  14.5 -1.4  27.3  9.6  62.0  69.8  116.5  38.0
	# 39  -3.1  -1.4 -4.2   1.6 -1.8  12.7  12.1   29.0   4.8
	# 110  8.9   5.5  8.3   3.2  5.9  -1.0  -1.6   -2.7   0.3
	# 154  0.6   0.4  0.4   0.0  0.4   8.2  -0.1   -0.4  -0.1
	fig = go.Figure([go.Bar(x=wafer.columns, y=row.values, name=f"Wafer {i}")
		for i, row in t2_contributions.iterrows()])
	fig.update_layout(barmode="group", yaxis_title="Contribution to T^2", height=380)
	fig.show()

What we learned:

* Identifying outliers; removing them and refitting the model.
* Variability in a process can very often be interpreted. The :math:`R^2` and :math:`Q^2` values for each component show which part of the variability in the system is due to the particular phenomenon modelled by that component.
* Splitting the data into a model-building portion (the first 100 wafers) and a held-out portion (the remaining 84) is what tells you whether the structure the model has captured generalises beyond the period it was fit on; about 5% of the held-out wafers are expected above a 95% limit by chance, so a rate well beyond that, or a run of consecutive wafers above the limit, is the warning that the process has shifted.


.. _LVM-process-troubleshooting-plastic-pellets:

Process troubleshooting
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Recent trends show that the yield of your company's flagship product is declining. You are uncertain if the supplier of a key raw material is to blame, or if it is due to a change in your process conditions. You begin by investigating the raw material supplier.

The data available has:

*	:math:`N = 24`

*	:math:`K = 6` + 1 designation of process outcome

*	Web address: https://openmv.net/info/raw-material-characterization

*	Description: 3 of the 6 measurements are size values for the plastic pellets, while the other 3 are the outputs from thermogravimetric analysis (TGA), differential scanning calorimetry (DSC) and thermomechanical analysis (TMA), measured in a laboratory. These 6 measurements are thought to adequately characterize the raw material. Also provided is a designation ``Adequate`` or ``Poor`` that reflects the process engineer's opinion of the yield from that lot of materials.

Import the data with the lot number as the label of each observation, and keep the ``Outcome`` column aside: it is not a column of |X|, and is used only to colour the score plot. The illustration below shows the first rows.

.. figure:: ../../figures/examples/raw-material-outcome/raw-material-characterization.png
	:alt:	The first twelve rows of the data: lot number, Outcome, three size measurements, TGA, DSC and TMA
	:scale: 80
	:width: 750px
	:align: center

#.	Build a latent variable model for all observations and use cross-validation (``PCA.select_n_components``) to determine the number of components. Compare that with what a Pareto plot of the eigenvalues suggests.

#.	Interpret each component separately (using the loadings bar plot).

#.	Now plot the score plot for components 1 and 2, and colour code the score plot with the ``Outcome`` variable. Interpret why observations with ``Poor`` outcome are at their locations in the score plot (use a contribution plot).

#.	What would be your recommendations to your manager to get more of your batches classified as ``Adequate`` rather than ``Poor``?

#.	Now build a model only on the observations marked as ``Adequate`` in the Outcome variable.

#.	Re-interpret the loadings plot for :math:`p_1` and :math:`p_2`. Is there a substantial difference between this new loadings plot and the previous one?

#.	Project the lots marked as ``Poor`` onto this model, as testing data, and examine their SPE and Hotelling's |T2| values.

What we learned:

*	How to use a label that is not in the model, here ``Outcome``, to colour the score plot and learn more from it.

*	How to build a data set, and bring in new observations as testing data.

Repeated rows in a database extract
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Data extracted from a database to build a model sometimes contain the same row several times, for
example when a join matches one record more than once.

*	:math:`N = 50` unique rows
*	:math:`K = 5` + 1 column containing the labels for each batch
*	Web address: https://openmv.net/info/food-texture
*	Description: the :ref:`food texture data <LVM_food_texture_example>`, used here as the unique rows of
	an extract.

#.	Fit a PCA model with 2 components to the 50 unique rows, after mean centring and scaling each column
	to unit variance. Find the pastry farthest from the model centre, as the one with the largest
	Hotelling's |T2| value. Is it above the 95% limit?

#.	Mimic an extract that repeats that pastry: append 9 copies of its row, so that it appears 10 times
	in 59 rows. Refit the model with the same preprocessing and 2 components.

#.	How has the model changed? Compare the two models on:

	*	the angle between their :math:`p_1` vectors, and between their :math:`p_2` vectors;
	*	the :math:`R^2` of each component;
	*	the scores of the repeated pastry;
	*	the Hotelling's |T2| value of the repeated pastry, relative to each model's 95% limit.

#.	Explain why the model changed in this way.

.. admonition:: Solution

	A repeated row counts 10 times in every step that builds the model: the column means and standard
	deviations used for preprocessing, and the covariance matrix from which the loadings are calculated.
	The model moves toward the repeated observation, and that observation then looks less unusual than
	it is.

	.. code-block:: python

		import numpy as np
		import pandas as pd
		from process_improve.multivariate import PCA, MCUVScaler

		pastries = pd.read_csv("https://openmv.net/file/food-texture.csv", index_col=0)

		# Q1: model on the 50 unique rows; the pastry with the largest T2
		scaler_unique = MCUVScaler().fit(pastries)
		pca_unique = PCA(n_components=2).fit(scaler_unique.transform(pastries))
		t2_unique = pca_unique.hotellings_t2_.iloc[:, -1]
		repeated_id = t2_unique.idxmax()
		print(repeated_id)
		# B758

		# Q2: the extract repeats that row, so it appears 10 times in 59 rows
		pastries_repeated = pd.concat([pastries, pastries.loc[[repeated_id] * 9]])
		print(len(pastries_repeated), pastries_repeated.duplicated().sum())
		# 59 9

		scaler_repeated = MCUVScaler().fit(pastries_repeated)
		pca_repeated = PCA(n_components=2).fit(scaler_repeated.transform(pastries_repeated))

		# Q3: angle between matching loading vectors [degrees]. The sign of a component
		# is arbitrary, so the repeated model's scores are flipped to match where needed.
		cos_p = np.sum(pca_unique.loadings_.values * pca_repeated.loadings_.values, axis=0)
		print(np.degrees(np.arccos(np.abs(cos_p))).round(0))
		# [11. 12.]

		t2_repeated = pca_repeated.hotellings_t2_.iloc[:, -1]
		comparison = pd.DataFrame(
		    {
		        "Unique rows": [
		            *pca_unique.r2_per_component_,
		            *pca_unique.scores_.loc[repeated_id],
		            t2_unique[repeated_id],
		            pca_unique.hotellings_t2_limit(0.95, judged_rows="fitted"),
		        ],
		        "Repeated 10 times": [
		            *pca_repeated.r2_per_component_,
		            *pca_repeated.scores_.loc[repeated_id].iloc[0] * np.sign(cos_p),
		            t2_repeated[repeated_id].iloc[0],
		            pca_repeated.hotellings_t2_limit(0.95, judged_rows="fitted"),
		        ],
		    },
		    index=["R2, component 1", "R2, component 2", "t1, repeated pastry",
		           "t2, repeated pastry", "T2, repeated pastry", "T2 limit at 95%"],
		)
		print(comparison.round(2))
		#                      Unique rows  Repeated 10 times
		# R2, component 1             0.61               0.66
		# R2, component 2             0.26               0.25
		# t1, repeated pastry         3.61               2.77
		# t2, repeated pastry        -1.76              -0.72
		# T2, repeated pastry         6.69               2.74
		# T2 limit at 95%             5.75               5.79

		# Other pastries with a larger T2 than the repeated one, in the new model
		print((t2_repeated.drop(repeated_id) > t2_repeated[repeated_id].iloc[0]).sum())
		# 13

		# Q4: the repeated pastry, preprocessed with the unique rows' means and standard
		# deviations; then the change in each standard deviation [%]
		row_unique = scaler_unique.transform(pastries.loc[[repeated_id]]).iloc[0]
		print(row_unique.round(1).to_dict())
		# {'Oil': 2.5, 'Density': -2.3, 'Crispy': 1.4, 'Fracture': -1.4, 'Hardness': -0.7}
		sd_change = (scaler_repeated.scale_ / scaler_unique.scale_ - 1) * 100
		print(sd_change.round().astype(int).to_dict())
		# {'Oil': 29, 'Density': 24, 'Crispy': 5, 'Fracture': 6, 'Hardness': -4}

		# After each model's own preprocessing: the repeated pastry's squared distance
		# from the centre, and the angle between its row and p1 [degrees]
		row_repeated = scaler_repeated.transform(pastries.loc[[repeated_id]]).iloc[0]
		print(f"{row_unique @ row_unique:.1f} {row_repeated @ row_repeated:.1f}")
		# 16.2 8.2

		p1_unique = pca_unique.loadings_.values[:, 0]
		p1_repeated = pca_repeated.loadings_.values[:, 0]
		cos_row = [
		    abs(row_unique @ p1_unique) / np.linalg.norm(row_unique),
		    abs(row_repeated @ p1_repeated) / np.linalg.norm(row_repeated),
		]
		print(np.degrees(np.arccos(cos_row)).round(0))
		# [26. 15.]

	Pastry B758 has the largest |T2| value of the 50 unique pastries, 6.69, above the 95% limit of 5.75
	for the pastries the model was fitted to. With B758 repeated 10 times:

	*	Each column mean moves 9/59 of the way toward B758's value, and the standard deviations of Oil
		and Density, on which B758 lies more than two standard deviations from the mean, grow by 29%
		and 24%. After this preprocessing B758 lies closer to the centre: its squared distance from the
		centre falls from 16.2 to 8.2.
	*	The loadings rotate, :math:`p_1` by 11° and :math:`p_2` by 12°. The vector :math:`p_1` turns
		toward B758: the angle between B758's preprocessed row and :math:`p_1` falls from 26° to 15°. The
		first component explains more of the variation, and the second slightly less.
	*	B758's scores move toward the origin, and its |T2| value falls to 2.74, inside the 95% limit.
		Thirteen of the other 49 pastries now have a larger |T2| value than B758.

	The same mechanism applies to a PLS model: its preprocessing and its weights are calculated from the
	same rows, so the repeated row counts 10 times there too.

	Before building a model from a database extract, check it for exact duplicate rows, for example with
	``df.duplicated().sum()``, and either remove them with ``df.drop_duplicates()`` or keep them as a
	deliberate choice to give those observations more weight.


.. Principal properties of surfactants
.. ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
..
.. * :math:`N=38`
.. * :math:`K=19`
.. * :math:`M=4`
.. * Missing data: yes
.. * Web address: https://openmv.net/info/surfactants
.. * Description: These 38 non-ionic surfactants, ingredients for making a detergent, were characterized (described) by taking 19 measurements (the other 4 columns will be used in a future study). The first purpose of this data set was to understand how these 19 properties are related to each other, and to find a representative sub-sample from the rows in |X| which could be selected for further study.
..
.. #.	Import the data, making sure you *exclude* the ``YDet``, ``YConc``, ``YTemp``, and ``YTox`` variables. Build a PCA model on the 19 columns in remaining in |X|.
.. #.	Study the first two components. What do you notice in the score plot?  Investigate this feature that seems interesting and try to explain why it occurs.
.. #.	Exclude the cluster (they were related to surfactants which were too lipophilic) for the rest of the study.
.. #.	Rebuild the model.
.. #.	Since the purpose of the original data set was to find a smaller group of samples that are representative of all surfactants, which samples would you select for further study and why?
.. #.	Save the :math:`t_1` *vs* :math:`t_2` score plot to a figure (e.g. BMP) and mark these samples on it to show your colleagues/manager.
