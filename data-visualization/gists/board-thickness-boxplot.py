import pandas as pd

pd.options.plotting.backend = "plotly"

all_boards = pd.read_csv("https://openmv.net/file/six-point-board-thickness.csv")
boards = all_boards.iloc[0:100, 1:7]

# Look at the start and end of the data.
# Examine and summarize your data before
# doing anything else.
print(boards.head())
print(boards.tail())

# The five-number summary at each position
five_numbers = ["min", "25%", "50%", "75%", "max"]
print(boards.describe().loc[five_numbers])
#         Pos1     Pos2     Pos3     Pos4     Pos5    Pos6
# min  1524.00  1603.00  1594.00  1452.00  1568.00  1503.0
# 25%  1671.00  1657.25  1653.75  1666.75  1661.75  1652.5
# 50%  1680.00  1673.50  1672.00  1678.50  1673.00  1671.0
# 75%  1705.25  1688.00  1696.25  1693.00  1685.00  1695.0
# max  1822.00  1762.00  1763.00  1788.00  1741.00  1765.0

fig = boards.plot.box()
fig.update_layout(yaxis_title_text="Thickness [mils]")
fig.show()
