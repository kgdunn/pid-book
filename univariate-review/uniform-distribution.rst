Uniform distribution
=====================

A :index:`uniform distribution` arises when an observation's value is equally as likely to occur as all the other options of the recorded values. The classic example are dice: each face of a die is equally as likely to show up as any of the other faces. This forms a :index:`discrete, uniform distribution <single: uniform distribution; discrete>`.

The histogram for an event with 4 possible outcomes that are uniformly distributed is shown below. Notice that the *sample* histogram will not necessarily have equal bar heights for all categories (bins), especially for small sample sizes.

.. image:: ../figures/univariate/histogram-4-cuts.png
	:align: center
	:scale: 40
	:width: 900px
	:alt: A bar plot of the number of defects of four types, for 1000 defects in total: 244 of type A, 256 of type B, 246 of type C and 254 of type D. The four bars have almost the same height, but not exactly.

You can simulate uniformly distributed random numbers in most software packages. As an example, to generate 50 uniformly distributed random *integers* between 2 and 10, inclusive:

	.. literalinclude:: /univariate-review/gists/uniform-distribution-example.py
		:language: python

A :index:`continuous, uniform distribution <single: uniform distribution; continuous>` arises when there is equal probability of every measurement occurring within a given lower- and upper-bound. This sort of phenomenon is not often found in practice. Usually, continuous measurements follow some other distribution, of which we will discuss the normal and :math:`t`-distribution next.
