
Interpreting the residuals
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	pair: residuals; principal component analysis
	pair: R-squared; principal component analysis

We consider three summaries of the residuals: one for each row of |X|, called the squared prediction error (SPE); one for each column of |X|, called :math:`R^2_k`; and finally one for the entire matrix |X|, usually just called :math:`R^2` for the model.

.. _LVM-interpreting-SPE-residuals:

Residuals for each observation: the squared prediction error
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

We have already introduced the :ref:`squared prediction error geometrically <LVM_geometric_predictions>`. We showed in that section that the residual vector between the actual observation and the model plane is given by:

.. math::
	\mathbf{e}'_{i,A} &= \mathbf{x}'_i - \widehat{\mathbf{x}}'_{i,A} \\
	\mathbf{e}'_{i,A} &= \mathbf{x}'_i - \mathbf{t}'_i \mathbf{P}'

Turning this last equation around we have:

.. math::
	\mathbf{x}'_i &= \mathbf{t}'_i \mathbf{P}' + \mathbf{e}'_{i,A} \\
	(1 \times K) &= (1 \times A)(A \times K)  + (1 \times K)

Or in general, for the whole data set

.. math::
	\mathbf{X} &= \mathbf{T} \mathbf{P}' + \mathbf{E} =  \widehat{\mathbf{X}} + \mathbf{E} \\
		(N \times K) &= (N \times A)(A \times K)  + (N \times K)

This shows that each observation (row in |X|) can be split and interpreted in two portions: a vector on-the-plane, :math:`\mathbf{t}'_i \mathbf{P}'`, and a vector perpendicular to the plane, :math:`\mathbf{e}'_{i,A}`. This residual portion, a vector, can be reduced to a single number, a distance value called SPE, as :ref:`previously described <LVM_geometric_predictions>`.

.. image:: ../../figures/pca/SPE-illustration.png
	:alt: Three matrices in a row: X minus X-hat equals E. Row i is marked in each matrix, and an arrow leads from E to a column vector labelled SPE, in which entry i is marked.
	:scale: 60
	:width: 900px
	:align: center

An observation in |X| that has :math:`\text{SPE}_i = 0` is exactly on the plane and follows the model structure exactly; this is the smallest SPE value possible. For a given data set we have a distribution of SPE values. We can calculate a limit below which we expect to find a certain fraction of the data, e.g. a 95% limit. The squared SPE values are approximately distributed as :math:`g\,\chi^2_h`, a chi-squared distribution with :math:`h` degrees of freedom scaled by :math:`g`, where :math:`g = v/(2m)` and :math:`h = 2m^2/v` are found from the mean :math:`m` and the variance :math:`v` of the squared SPE values of the model-building data. The 95% limit for SPE is the square root of the 95th percentile of that distribution; the ``spe_limit`` method of a fitted model in ``process_improve`` returns it.

The most convenient way to visualize these SPE values is as a sequence plot, or a line plot, where the :math:`y`-axis has a lower limit of 0.0, and the 95% and/or 99% SPE limit is also shown. Remember that we would expect 5 out of 100 points to naturally fall above the 95% limit.

If we find an observation that has a large squared prediction error, i.e. the observation is far off the model plane, then we say this observation is *inconsistent with the model*. For example, if you have data from a chemical process, taken over several days, your first 300 observations show SPE values mostly below the limit, with no pattern. Then on the 4th day you notice a persistent trend upwards in SPE values: this indicates that those observations are inconsistent with the model. Something in the process, or in its sensors, has changed, as reflected in the data captured during that time.

We would like to know why, specifically which variable(s) in |X|, are most related with this deviation off the model plane. As we did in the section on :ref:`interpreting scores <LVM_interpreting_scores>`, we can generate a contribution plot.

.. math::
	\mathbf{e}'_{i,A} = \mathbf{x}'_i - \widehat{\mathbf{x}}'_{i,A}

Dropping the :math:`A` subscript for convenience we can write the :math:`1 \times K` vector as:

.. math::
	\mathbf{e}'_{i} 	&= \mathbf{x}'_i - \widehat{\mathbf{x}}'_{i} \\
	(1 \times K)		&= \begin{bmatrix}(x_{i,1} - \hat{x}_{i,1}) & (x_{i,2} - \hat{x}_{i,2}) & \ldots & (x_{i,k} - \hat{x}_{i,k}) &  \ldots & (x_{i,K} - \hat{x}_{i,K})\end{bmatrix}

The SPE is the square root of the sum of the squares of these :math:`K` terms, so a residual contribution plot, most conveniently shown as a bar chart of these :math:`K` terms, indicates which of the original :math:`K` variable(s) are most associated with the deviation off the model plane. We say that the *correlation structure among these variables has been broken*. This is because PCA provides a model of the correlation structure in the data table. When an observation has a large residual, then that observation is said to break the correlation structure, and is inconsistent with the model.

Looking back at the :ref:`room-temperature example <LVM_room_temperature_example>`: if we fit a model with one component, then the residual distance, shown with the 95% limit, appears as follows:

.. code-block:: python

	rooms = pd.read_csv("https://openmv.net/file/room-temperature.csv").drop(columns="Date")
	rooms.index = range(1, len(rooms) + 1)  # count the observations from 1, as the figure does
	rooms_mcuv = MCUVScaler().fit_transform(rooms)
	rooms_pca = PCA(n_components=1).fit(rooms_mcuv)

	rooms_spe = rooms_pca.spe_.iloc[:, -1]
	rooms_limit = rooms_pca.spe_limit(0.95)
	print(f"95% limit: {rooms_limit:.2f}")
	# 95% limit: 2.09
	print(f"largest SPE: {rooms_spe.max():.2f}, observation {rooms_spe.idxmax()}")
	# largest SPE: 3.44, observation 51

	fig = go.Figure(go.Scatter(x=rooms_spe.index, y=rooms_spe, mode="lines+markers"))
	fig.add_hline(y=rooms_limit, line_color="#D55E00")
	fig.update_layout(xaxis_title_text="Time order", yaxis_title_text="SPE after 1 component")
	fig.update_yaxes(rangemode="tozero")
	fig.show()

.. image:: ../../figures/examples/room-temperature/temperatures-SPE-after-one-PC.png
	:alt: The SPE of each of the 144 observations, with the 95% limit at 2.09. Most values lie between 0 and 1.5. Observations 51 to 60 lie above the limit, or just below it, and the largest, 3.4, is labelled observation 51. Observation 131 is the only other one above the limit.
	:scale: 80
	:width: 750px
	:align: center

Using the `raw data for this example <https://openmv.net/info/room-temperature>`_, shown below, can you explain why we see those unusual points in the SPE plot around time 50 to 60?

.. image:: ../../figures/examples/room-temperature/room-temperature-plots.png
	:alt: Four thermometer readings over three days, one panel per corner of the room
	:scale: 90
	:width: 700px
	:align: center

A contribution plot and the raw data answer this question together: the contributions show which
variables no longer agree with each other, and the raw data show which of them changed. Take
observation 51, which has the largest SPE.

.. code-block:: python

	from plotly.subplots import make_subplots

	obs_51 = rooms_pca.spe_contributions(rooms_mcuv).loc[51]
	print("contributions:", obs_51.round(1).to_dict())
	# contributions: {'FrontLeft': -2.0, 'FrontRight': -1.4, 'BackLeft': 1.7, 'BackRight': 1.7}
	print("change from observation 50 [K]:", (rooms.loc[51] - rooms.loc[50]).round(1).to_dict())
	# change from observation 50 [K]: {'FrontLeft': -3.2, 'FrontRight': -2.9,
	#                                   'BackLeft': 0.5, 'BackRight': -0.5}

	# Blue for the front corners, orange for the back; a solid line for the left ones.
	colours = ["#0072B2", "#0072B2", "#D55E00", "#D55E00"]
	dashes = ["solid", "dash", "solid", "dash"]
	around = rooms.loc[39:68]
	fig = make_subplots(rows=1, cols=2, subplot_titles=("Contribution to SPE, observation 51",
	                                                    "Raw temperatures [K]"))
	fig.add_bar(x=obs_51.index, y=obs_51, marker_color=colours, showlegend=False, row=1, col=1)
	for corner, colour, dash in zip(rooms.columns, colours, dashes):
	    fig.add_scatter(x=around.index, y=around[corner], name=corner,
	                    line={"color": colour, "dash": dash}, row=1, col=2)
	fig.add_vline(x=51, line_dash="dot", row=1, col=2)
	fig.update_xaxes(title_text="Time order", row=1, col=2)
	fig.show()

.. figure:: ../../figures/examples/room-temperature/temperatures-SPE-contributions.png
	:alt: Two panels. Left, a bar plot of the SPE contributions of observation 51: front left -2.0, front right -1.4, back left 1.7 and back right 1.7. Right, the raw temperatures of observations 39 to 68, with a dotted line at observation 51. All four lie between 293 and 297 kelvin at first. The two front corners then drop to about 290 to 291 kelvin at observation 51, stay near 292 to 293 kelvin, and return to the back corners at observation 61. The two back corners stay between 296 and 298 kelvin throughout that period.
	:width: 750px
	:align: center

	The contributions to the SPE of observation 51 (left), and the raw temperatures around it (right;
	solid lines for the left corners, dashed for the right). All four contributions are large, but
	only the front of the room changed.

The front corners lie below the values that the model predicts, and the back corners above them: the
front and the back of the room no longer agree. The raw data show why. From observation 50 to 51 the
front corners fell by about 3 K, while the back corners changed by 0.5 K.

The back corners have large contributions although nothing unusual happened there, because the model
has one score for the whole room. The cold front pulls that score down, so the model predicts a colder back
than was measured. In general, a variable that did not change can have a large contribution when the
variables it is correlated with did. Use the contribution plot to find which variables to look at,
and the raw data to find which of them changed.

Finally, the SPE value summarizes the size of the residual vector in one number. As such, it is sometimes used to colour-code  score plots, as can be done with any third variable (see the section on :ref:`score plots <LVM_interpreting_scores>`).  Another interesting way people sometimes display SPE is to plot a 3D data cloud, with :math:`\mathbf{t}_1` and :math:`\mathbf{t}_2`, and use the SPE values on the third axis. This gives a fairly complete picture of the major dimensions in the model: the explained variation on-the-plane, given by :math:`\mathbf{t}_1` and :math:`\mathbf{t}_2`, and the residual distance off-the-plane, summarized by SPE.

.. _LVM_PCA_R2_values:

Residuals for each column
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Using the residual matrix :math:`\mathbf{E} = \mathbf{X} - \mathbf{T} \mathbf{P}' = \mathbf{X} - \widehat{\mathbf{X}}`, we can calculate the residuals for each column in the original matrix. This is summarized by the :math:`R^2` value for each column in |X| and gives an indication of how well the PCA model describes the data from that column.

.. image:: ../../figures/pca/column-residuals-PCA.png
	:alt: Three matrices in a row: X minus X-hat equals E. Column k is marked in each matrix, and an arrow leads from the column e_k of E to R-squared for variable k.
	:scale: 60
	:width: 900px
	:align: center

In the section on :ref:`least squares modelling <SECTION-least-squares-modelling>`, the :math:`R^2` number was shown to be the ratio between the variance remaining in the residuals over the total variances we started off with, subtracted from 1.0. Using the notation in the previous illustration:

.. math::
	R^2_k = 1 - \dfrac{\text{Var}(\mathbf{x}_k - \widehat{\mathbf{x}}_k)}{\text{Var}(\mathbf{x}_k)} = 1 -  \dfrac{\text{Var}(\mathbf{e}_k)}{\text{Var}(\mathbf{x}_k)}

The :math:`R^2_k` value for each variable cannot decrease when a component is added to the model, and it increases for the variables that have a non-zero loading in that component. The minimum value is 0.0 when there are no components (since :math:`\widehat{\mathbf{x}}_k = \mathbf{0}`), and the maximum value is 1.0, when the maximum number of components have been added (and :math:`\widehat{\mathbf{x}}_k = \mathbf{x}_k`, or :math:`\mathbf{e}_k = \mathbf{0}`). This latter extreme is usually not reached, because such a model would be fitting the noise inherent in :math:`\mathbf{x}_k` as well.

The :math:`R^2` values for each column can be visualized as a bar plot for dissimilar variables (chemical process data), or as a line plot if there are many similar variables that have a logical left-to-right relationship, such as the case with :ref:`spectral variables <lvm_spectral_data_example>` (wavelengths).

Residuals for the whole matrix X
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Finally, we can calculate an :math:`R^2` value for the entire matrix |X|. This is the ratio of the variance of |X| we can explain with the model to the variance initially present in |X|.

.. math::
	R^2 = 1 - \dfrac{\text{Var}(\mathbf{X} - \widehat{\mathbf{X}})}{\text{Var}(\mathbf{X})} = 1 - \dfrac{\text{Var}(\mathbf{E})}{\text{Var}(\mathbf{X})}

The variance of a general matrix, :math:`\mathbf{G}`, is taken as the sum of squares of every element in :math:`\mathbf{G}`. The example in the next section illustrates how to interpret these residuals. The smallest value of  :math:`R^2` value is :math:`R^2_{a=0} = 0.0` when there are no components. After the first component is added we can calculate :math:`R^2_{a=1}`. Then after fitting a second component we get :math:`R^2_{a=2}`. Since each component is extracting new information from |X|, we know that :math:`0 = R^2_{a=0} < R^2_{a=1} < R^2_{a=2} < \ldots < R^2_{a=A} \leq 1.0`. The value 1.0 is reached only if every component is extracted, :math:`A = \min(N-1, K)` for mean-centered data.
