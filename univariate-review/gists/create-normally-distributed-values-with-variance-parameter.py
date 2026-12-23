# A vector of 50 normally distributed
# random numbers with a standard
# deviation of 5.

import numpy as np

N = 50
spread = 5
x = np.random.normal(loc=0, scale=spread, size=N)

# ddof=1 divides by n - 1, as in the formula
# for the sample variance. NumPy's default,
# ddof=0, divides by n.
print("Standard deviation      = " +\
       str(np.std(x, ddof=1)))
print("The variance is         = " +\
       str(np.var(x, ddof=1)))
print("Square root of variance = " +\
       str(np.sqrt(np.var(x, ddof=1))))

# Run the code several times.
