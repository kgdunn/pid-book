import numpy as np

rng = np.random.default_rng()
# endpoint=True includes the upper limit.
print(rng.integers(low=2, high=10, size=50,
                   endpoint=True))

# run the code several times to verify
# the numbers are between 2 and 10
