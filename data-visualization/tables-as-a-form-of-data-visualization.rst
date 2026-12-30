Tables as a form of data visualization
=======================================

.. index::
   pair: data table; visualization
   see: table; data table
   single: cell, in a data table
   single: grid lines
   single: Tufte, Edward

A data table, or a spreadsheet, is an efficient format for comparative data analysis on categorical objects. Usually, the items being compared are placed in a column, while the categorical objects are in the rows.  The quantitative value is then placed at the intersection of the row and column, called the *cell*. The following examples demonstrate data tables.

This table compares monthly payments for buying or leasing various cars (categories). The first two columns are being compared; the other columns contain additional, secondary information.

	.. figure:: ../figures/visualization/table-car-payments.png
		:alt: A table that compares five cars, one in each row: Ford Fusion, Honda Civic, Mazda 3, Toyota Yaris and VW Golf. The first two columns of numbers are the monthly payment on a bank loan (552, 538, 506, 435 and 596) and the monthly lease payment (395, 424, 478, 490 and 550). A heavy vertical line separates them from three more columns: the minimum downpayment for a lease (0, 0, 1,000, 1,000 and 2,500), the total interest paid over 48 months (2,529, 2,466, 2,318, 1,992 and 2,730) and the monthly insurance payment (180, 236, 251, 198 and 244).
		:align: center
		:scale: 75
		:width: 881px

The next table compares defect types (number of defects) for different product grades (categories).

	.. image:: ../figures/visualization/table-defect-counts.png
		:alt: A table of the number of defects for ten product grades, one grade in each row. The columns are the total defects and the five defect types, A to E. The rows are sorted by the total, from 131 defects for grade A4636 (37 of type A, 21 of B, 28 of C, none of D and 45 of E) to 39 defects for grade A2610. The last row gives the totals: 728 defects, of which 151 are of type A, 171 of type B, 162 of type C, 7 of type D and 237 of type E. A cell with no defects is left empty.
		:align: left
		:scale: 50

This particular table raises more questions:

	-	Which defects cost us the most money?
	-	Which defects occur most frequently?  The table does not contain any information about production rate. For example, if there were 1850 lots of grade A4636 (first row) produced, then defect A occurs at a rate of 37/1850 = 1/50. And if 250 lots of grade A2610 (last row) were produced, then, again, defect A occurs at a rate of 1/50. Redrawing the table on a production-rate basis would be useful if we are making changes to the process and want to target the most problematic defect.

	- If we are comparing a type of defect over different grades, then we are now comparing down the table, instead of across the table. In this case, the fraction of defects for each grade would be a more useful quantity to display.

	- If we are comparing defects within a grade, then we are comparing across the table. Here again, the fraction of each defect type, weighted according to the cost of that defect, would be more appropriate.


Three common pitfalls to avoid:

#.	*Avoid using* :index:`pie charts <pair: pie chart; visualization>` *when tables will do.*

	Pie charts are tempting when we want to graphically break down a quantity into components. I
	have used them erroneously myself (here is an example on a website that I helped with:
	https://www.macc.mcmaster.ca/gradstudies.php). We won't go into details here, but I strongly
	suggest you read the convincing evidence of :index:`Stephen Few <single: Few, Stephen>` in:
	`"Save the pies for dessert" <https://www.perceptualedge.com/articles/08-21-07.pdf>`_. The key
	problem is that the human eye decodes angles far less accurately than it judges positions and
	lengths. The graphical-perception experiments of Cleveland and McGill (1984), listed in the
	:ref:`references <visualization_references>`, tested this: readers judged values 1.96 times as
	accurately from position along a common scale (a bar chart) as from angle (a pie chart). Their
	ordering of the perceptual tasks places position first, then length, direction and angle
	together, then area. The :ref:`self-test in the exercises <visualization_perception_self_test>`
	lets you try these judgements yourself.

#.	*Avoid arbitrary ordering along the first column; order the rows by a criterion of interest.*

	.. _visualization_table_row_order:

	Listing the car types alphabetically is trivial, and time order is only meaningful when the
	rows are events. Instead, list the rows by another criterion of interest: perhaps minimum down
	payment required, typical lease duration, or total amount of interest paid on the loan. That
	way you get some extra context from the table for free.

#.	*Avoid using excessive grid lines.*

	Tabular data should avoid vertical grid lines, except when the columns are so close that mistakes will be made. The human eye will use the visual white space between the numbers to create its own columns.

	.. image:: ../figures/visualization/table-grid-comparison.png
		:alt: The table of defects for ten product grades, shown twice, side by side. The left version separates the rows with faint horizontal lines and has no vertical lines between the columns of the defect types. The right version has a line around every cell and a heavy frame around the whole table.
		:scale: 60
		:width: 1036px


.. _visualization_slopegraph:

To wrap up this section is a demonstration of tabular data in a different format, based on an idea of `Tufte (2001) <https://literature.learnche.org/item/53/the-visual-display-of-quantitative-information>`_ in *The Visual Display of Quantitative Information*, p. 158. Here we compare the corrosion resistance and roughness of a steel surface for two different types of coatings, A and B.

A layout that you expect to see in a standard engineering report:

	+----------+-----------+-----------+-----------+-----------+
	| Product  | Corrosion   resistance| Surface    roughness  |
	+----------+-----------+-----------+-----------+-----------+
	|          | Coating A |Coating B  | Coating A | Coating B |
	+==========+===========+===========+===========+===========+
	| K135     | 0.30      | 0.22      | 30        |   42      |
	+----------+-----------+-----------+-----------+-----------+
	| K136     | 0.45      | 0.39      | 86        |   31      |
	+----------+-----------+-----------+-----------+-----------+
	| P271     | 0.22      | 0.24      | 24        |   73      |
	+----------+-----------+-----------+-----------+-----------+
	| P275     | 0.40      | 0.44      | 74        |   52      |
	+----------+-----------+-----------+-----------+-----------+
	| S561     | 0.56      | 0.36      | 70        |   75      |
	+----------+-----------+-----------+-----------+-----------+
	| S567     | 0.76      | 0.51      | 63        |   70      |
	+----------+-----------+-----------+-----------+-----------+

And the layout advocated by Tufte, called a :index:`slopegraph <pair: slopegraph; visualization>`
or :index:`slope chart <pair: slope chart; visualization>`:

	.. image:: ../figures/visualization/tables-recast-as-plots-both.png
	   :alt: Two slopegraphs side by side, one titled Corrosion Resistance and one titled Surface roughness. In each, the names of the six products are written in a column for coating A on the left and again in a column for coating B on the right, at heights given by their values, and a straight line joins the two positions of each product. The lines are coloured by the first letter of the product name: K, P or S. For corrosion resistance the values run from 0.76 for S567 down to 0.22 for P271 with coating A, and from 0.51 for S567 down to 0.22 for K135 with coating B; the lines for S567 and S561 fall the most. For surface roughness the line for K136 falls from 86, the highest value with coating A, to 31, the lowest with coating B, and the line for P271 rises from 24 to 73. Some product names overlap where two values are close.
	   :scale: 75

A slopegraph suits paired values: two numbers for each item, here one for each coating. Note how the slopes carry the information about the effect of changing the coating type. The rearranged row ordering shows these changes as well. This idea is effective for two treatments but could be extended to three or four treatments by adding extra "columns". Only the extremes are numbered, but every point could be numbered if the values are also required by the readers.
