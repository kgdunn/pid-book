.. _lvm_spectral_data_example:

PCA example: analysis of spectral data
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

.. index::
	pair: spectral data example; latent variable modelling
	single: chemometrics
	single: spectroscopy

A data set, `available on the dataset website <https://openmv.net/info/tablet-spectra>`_, contains data on 460 tablets, measured at 650 different wavelengths.

.. image:: ../../figures/examples/tablet-spectra/pharma-spectra.png
	:alt: 460 tablet spectra overlaid, absorbance against wavelength
	:scale: 80
	:width: 750px
	:align: center

This code will calculate principal components for this data:

.. code-block:: python

	import pandas as pd
	from process_improve.multivariate import PCA, MCUVScaler

	# Read large data file
	file = "https://openmv.net/file/tablet-spectra.csv"
	spectra = pd.read_csv(file, header=None, index_col=0)

	# Only extract 4 components, but center and
	# scale the data before fitting. MCUVScaler is
	# mean-centring and unit-variance scaling.
	spectra_mcuv = MCUVScaler().fit_transform(spectra)
	model_pca = PCA(n_components=4).fit(spectra_mcuv)

	# Proportion of variance per component:
	print(model_pca.r2_per_component_.round(4).to_list())
	# [0.7367, 0.1853, 0.0199, 0.0165]

	# Cumulative proportion:
	print(model_pca.r2_cumulative_.round(4).to_list())
	# [0.7367, 0.9221, 0.942, 0.9585]

The first line printed is the :math:`R^2` of each component and the second is the cumulative :math:`R^2`. The first component explains 73.7% of the variability in |X|, the second explains an additional 18.5% for a cumulative total of 92.2%, and the third component explains an additional 1.99%. These three components together explain 94.2% of all the variation in |X|. This means we have reduced |X| from a :math:`460 \times 650` matrix to a :math:`460 \times 3` matrix of scores, |T|, and a :math:`650 \times 3` matrix of loadings, |P|. This is a large reduction in data size, with a minimal loss of information.

Let's visually show what the :math:`R^2` values are for each column. Shown below are these values for the first 3 components. The first component (green, thin line) explains certain regions of the spectra very well, particularly the region around 1100nm. Wavelengths beyond 1800 nm are not well explained at all. The second component is primarily responsible for explaining additional variability in the 700 to 1100nm region. The third component, and the fourth, which is not drawn, each explain a little more of the region from 1700 to 1800 nm, whose average :math:`R^2` rises from 0.84 after two components to 0.91 and then to 0.99, and of the noisy wavelengths beyond 1800 nm. For these data we could use 2 components for most applications; if the region between 1700 and 1800 nm is also important, four are needed.

.. image:: ../../figures/examples/tablet-spectra/spectral-data-R2-per-variable.png
	:alt: Cumulative R-squared per wavelength after one, two and three components
	:scale: 75
	:width: 750px
	:align: center

Finally, we can show the SPE plot for each observation. SPE values for each tablet become smaller and smaller as each successive component is added. Since each new component explains additional variance, the size of SPE must decrease. There don't appear to be any major outliers off the model's plane after the first component.

.. image:: ../../figures/examples/tablet-spectra/spectral-data-SPE-per-tablet.png
	:alt: Residual distance per tablet, shrinking as components are added
	:scale: 80
	:width: 750px
	:align: center

The code for the above plots is:

.. code-block:: python

	import numpy as np
	import plotly.graph_objects as go
	import pandas as pd
	from plotly.subplots import make_subplots
	from process_improve.multivariate import PCA, MCUVScaler
	from process_improve.multivariate.methods import spe_calculation

	file = "https://openmv.net/file/tablet-spectra.csv"
	spectra = pd.read_csv(file, header=None, index_col=0)

	# Center and scale the data before fitting.
	spectra_mcuv = MCUVScaler().fit_transform(spectra)
	model_pca = PCA(n_components=4).fit(spectra_mcuv)

	# The fitted PCA model exposes the per-variable R^2
	# (cumulative up to each component) and the per-row
	# SPE values directly, both indexed by component.
	# r2_per_variable_ is K-by-A; spe_ is N-by-A.
	wavelengths = np.arange(600, 1900, 2)
	colors = {1: "#009E73", 2: "#0072B2", 3: "#D55E00"}  # green, blue, vermillion
	widths = {1: 2, 2: 4, 3: 6}

	r2_fig = go.Figure()
	for a in (1, 2, 3):
	    r2_fig.add_trace(go.Scatter(
	        x=wavelengths,
	        y=model_pca.r2_per_variable_[a],
	        mode="lines",
	        name=f"Cumulative R^2 after {a} component" + ("s" if a > 1 else ""),
	        line=dict(color=colors[a], width=widths[a]),
	    ))
	r2_fig.update_layout(
	    xaxis_title_text="Wavelengths",
	    yaxis_title_text="R^2 per wavelength",
	    yaxis=dict(range=[0, 1]),
	)
	r2_fig.show()

	# Average R^2 from 1700 to 1800 nm after 2, 3 and 4 components.
	region = (wavelengths >= 1700) & (wavelengths <= 1800)
	print([f"{model_pca.r2_per_variable_[a][region].mean():.2f}" for a in (2, 3, 4)])
	# ['0.84', '0.91', '0.99']

	# SPE plot: 3 stacked panels (A=1, A=2, A=3).
	N = spectra.shape[0]
	spe_fig = make_subplots(
	    rows=3, cols=1, shared_xaxes=True,
	    subplot_titles=("SPE: A=1", "SPE: A=2", "SPE: A=3"),
	)
	for k, a in enumerate((1, 2, 3), start=1):
	    spe_fig.add_trace(
	        go.Scatter(x=np.arange(1, N + 1),
	                   y=model_pca.spe_[a],
	                   mode="lines",
	                   line=dict(color=colors[a], width=2),
	                   showlegend=False),
	        row=k, col=1,
	    )
	    # The 95% limit for the SPE values at this number of components.
	    limit = float(spe_calculation(model_pca.spe_[a], conf_level=0.95))
	    spe_fig.add_hline(y=limit, line_dash="dash", row=k, col=1,
	                      annotation_text=f"95% limit = {limit:.1f}")
	spe_fig.update_xaxes(title_text="Tablet number",
	                     row=3, col=1)
	spe_fig.show()
