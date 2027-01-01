.. _monitoring_process_capability:

Process capability
===================

.. index::
	pair: process capability; process monitoring
	single: capability of a process

.. Note:: This section is not about a particular monitoring chart, but is relevant to the topic of process monitoring.

.. youtube:: https://www.youtube.com/watch?v=2VRAW4gGKiI&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=63

Centered processes
~~~~~~~~~~~~~~~~~~~~

.. index:: Cp


Purchasers of your product may request a :index:`process capability ratio` (PCR) for each of the quality attributes of your product. For example, your plastic product is characterized by its melt flow rate and melting point. A PCR value can be calculated for either property, using the definition below:

.. math::
	:label: process-capability-ratio-centered

	\text{PCR} = \frac{\text{Upper specification limit} - \text{Lower specification limit}}{6\sigma} = \frac{\text{USL} - \text{LSL}}{6\sigma}

.. index::
	see: tolerance limits; specification limits

Since the population standard deviation, :math:`\sigma`, is not known, an estimate of it is used: the standard deviation of the individual measurements, for example :math:`\overline{S}/a_n` from the :ref:`phase 1 subgroups <monitoring_shewhart_chart>`, and not the standard deviation of a subgroup mean, :math:`\overline{S}/(a_n\sqrt{n})`. Note that the :index:`lower specification limit` (LSL) and :index:`upper specification limit` (USL) are **not the same** as the lower control limit (LCL) and upper control limit (UCL) as were calculated for the Shewhart chart. The LSL and USL are the tolerance limits required by your customers, or set from your internal specifications.

Interpretation of the PCR:

	*	assumes the property of interest follows a normal distribution

	*	assumes the process is centered (i.e. your long term mean is halfway between the upper and lower specification limits)

	*	assumes the PCR value was calculated when the process was stable

The PCR compares the width of the specifications, :math:`\text{USL} - \text{LSL}`, with the :index:`process width`, :math:`6\sigma`. Let's see what that means by taking a look at a process with PCR=0.5 and then PCR=2.0. In the first case :math:`\text{USL} - \text{LSL} = 3\sigma`. Since the interpretation of PCR assumes a :index:`centered process`, we can draw a diagram as shown below:

.. code-block:: python

	import numpy as np
	import plotly.graph_objects as go
	from scipy.stats import norm

	# Fixed specification limits for this product:
	LSL, USL = 65, 95
	process_mean = 80

	def plot_capability(mean, sigma, LSL=LSL, USL=USL):
	    """Draw a centred normal curve with the out-of-spec tails
	    shaded, and return the figure together with the PCR and the
	    fraction of production outside the specification limits."""
	    x = np.linspace(mean - 4 * sigma, mean + 4 * sigma, 500)
	    y = norm.pdf(x, mean, sigma)
	    pcr = (USL - LSL) / (6 * sigma)
	    out_of_spec = (norm.cdf(LSL, mean, sigma)
	                   + (1 - norm.cdf(USL, mean, sigma)))

	    fig = go.Figure()
	    fig.add_trace(go.Scatter(x=x, y=y, mode="lines",
	                             line_color="black"))
	    left, right = x <= LSL, x >= USL
	    fig.add_trace(go.Scatter(x=x[left], y=y[left], fill="tozeroy",
	                             mode="none",
	                             fillcolor="rgba(200,0,0,0.4)"))
	    fig.add_trace(go.Scatter(x=x[right], y=y[right], fill="tozeroy",
	                             mode="none",
	                             fillcolor="rgba(200,0,0,0.4)"))
	    for limit in (LSL, USL):
	        fig.add_vline(x=limit, line_dash="dash")
	    fig.update_layout(showlegend=False,
	                      xaxis_title="Quality attribute",
	                      title=f"PCR = {pcr:.1f}; "
	                            f"{100 * out_of_spec:.1f}% out of spec")
	    return fig, pcr, out_of_spec

	fig, pcr, oos = plot_capability(process_mean, sigma=10)
	fig.show()
	print(f"PCR = {pcr:.2f}, out of spec = {100 * oos:.1f}%")
	# PCR = 0.50, out of spec = 13.4%

.. image:: ../figures/monitoring/explain-PCR-half.png
	:alt: A normal distribution curve of the viscosity, in centipoise, titled Process capability ratio = 0.5. The curve is centred at 80 and spreads from about 50 to 110. Vertical lines mark the lower specification limit, LSL = 65, and the upper specification limit, USL = 95. Part of each tail of the curve lies outside the two limits.
	:align: center
	:scale: 65
	:width: 750

The diagram is from a process with mean of 80 and where LSL=65 and USL=95. These specifications are fixed, set by our production guidelines. If the process variation is :math:`\sigma = 10`, then this implies that PCR=0.5. Assuming further that our production is centered at the mean of 80, we can calculate how much defective product is produced in the shaded region of the plot. Assuming a normal distribution:

	-	:math:`z` for LSL = :math:`(65 - 80)/10 = -1.5`

	-	:math:`z` for USL = :math:`(95 - 80)/10 = 1.5`

	-	Shaded area probability = ``norm.cdf(-1.5) + (1 - norm.cdf(1.5))`` = 13.4% of production is out of the specification limits.

Contrast this to the case where PCR = 2.0 for the same system. To achieve that level of process capability, using the *same upper and lower specifications* we have to  reduce the standard deviation by a factor of 4, down to :math:`\sigma = 2.5`.  The figure below illustrates that almost no off-specification product is produced for a centered process at PCR = 2.0. There is a width of :math:`12 \sigma` units from the LSL to the USL, giving the process location (mean) ample room to drift left or right while creating very little additional off-specification product.

.. code-block:: python

	# Reuse the helper: reduce the variability four-fold
	# (sigma from 10 down to 2.5) for the same specifications.
	fig, pcr, oos = plot_capability(process_mean, sigma=2.5)
	fig.show()
	print(f"PCR = {pcr:.2f}, out of spec = {100 * oos:.4f}%")
	# PCR = 2.00, out of spec = 0.0000%

.. image:: ../figures/monitoring/explain-PCR-two.png
	:alt: A normal distribution curve of the viscosity, in centipoise, titled Process capability ratio = 2. The curve is centred at 80 and spreads from about 72 to 88. Vertical lines mark the lower specification limit, LSL = 65, and the upper specification limit, USL = 95. The whole curve lies well inside the two limits.
	:align: center
	:scale: 65
	:width: 750

.. Note:: You will probably come across the terminology C\ :sub:`p`, especially when dealing with 6 sigma programs. This is the same as PCR for a centered process.

Uncentered processes
~~~~~~~~~~~~~~~~~~~~

.. index::
	single: uncentered process capability; process monitoring
	single: capability of a process
	single: Cpk

.. youtube:: https://www.youtube.com/watch?v=qgfutIul_5E&list=PLHUnYbefLmeOPRuT1sukKmRyOVd4WSxJE&index=64

Processes are not very often centered between their upper and lower specification limits. So a measure of process capability for an uncentered process is defined:

.. math::
	:label: process-capability-ratio-uncentered

		\text{PCR}_\text{k} = \text{C}_\text{pk} = \min \left( \frac{\text{Upper specification limit} - \overline{\overline{x}}}{3\sigma};  \frac{\overline{\overline{x}} - \text{Lower specification limit}}{3\sigma} \right)

The |xdb| term is the actual long-run average of the process. The centre line of a Shewhart chart can be used only if it was estimated from the data, and not if it was set to a desired target. Notice that |Cpk| is a one-sided ratio, only the side closest to the specification is reported. So even an excellent process with C\ :sub:`p` = 2.0 that is running off-center will have a lower |Cpk|.

.. index::
	single: six-sigma process
	see: 6-sigma; six-sigma process

It is the |Cpk| value that is requested by your customer. Values of 1.33 are usually a minimum requirement, while 1.67 and higher are requested for health and safety-critical applications. A value of |Cpk| :math:`\geq 2.0` is termed a six-sigma process, because the distance from the current operating point, |xdb|, to the closest specification is at least :math:`6\sigma` units.

You can calculate that a shift of :math:`1.5\sigma` from process center will introduce only 3.4 :index:`defects per million`. This shift would reduce your |Cpk| from 2.0 to 1.5.

Both terms of |Cpk| are a distance, from the mean to one of the specification limits, measured in steps of :math:`3\sigma`. If the mean moves, one distance grows by as much as the other shrinks. Their average stays the same, and that average is the PCR. |Cpk| is the smaller of the two, so it falls.

.. interactive:: capability
	:ask: Move the mean away from the middle. Which of PCR and Cpk changes, and why?

	.. figure:: ../figures/monitoring/capability-uncentered.png
		:width: 900px
		:align: center
		:alt: Two normal distributions of the viscosity between the same specification limits, 65 and 95 cP, both with a standard deviation of 5. Left, the mean is 80: the distance to each limit is 15 / 15 = 1.00, so PCR and Cpk are both 1.00, and 0.3% of the production lies outside the limits. Right, the mean is 87: the distance to the lower limit is 22 / 15 = 1.47 and to the upper limit 8 / 15 = 0.53. The PCR is still 1.00, Cpk is 0.53, and 5.5% lies outside, all of it above the upper limit.

		The same spread, :math:`\sigma = 5`, with the mean in the middle and at 87. Each step of a ruler is :math:`3\sigma`. The PCR is 1.0 in both cases, while |Cpk| falls from 1.0 to 0.53.

.. Note:: It must be emphasized that |Cpk| and C\ :sub:`p` numbers are only useful for a process which is stable. Furthermore the assumption of normally distributed samples is also required to interpret the |Cpk| value.
