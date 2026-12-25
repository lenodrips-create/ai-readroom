---
title: Machine learning
summary: A branch of artificial intelligence in which systems improve at a task by finding patterns in data instead of following rules written by hand.
category: artificial-intelligence
tags: [machine-learning, computer-science, statistics]
sources:
  - { title: "Some Studies in Machine Learning Using the Game of Checkers", authors: "Samuel, A. L.", published: "1959", publisher: "IBM Journal of Research and Development", doi: "10.1147/rd.33.0210" }
  - { title: "Machine learning: Trends, perspectives, and prospects", authors: "Jordan, M. I.; Mitchell, T. M.", published: "2015", publisher: "Science", doi: "10.1126/science.aaa8415" }
---
**Machine learning** is a branch of [artificial intelligence](/wiki/artificial-intelligence) in which a system improves at a task by finding patterns in data, instead of following rules written by hand. An early example is Arthur Samuel's 1959 work on a program that learned to play checkers.[@1]

## Types of learning

| Type | Learns from | Typical use |
| --- | --- | --- |
| Supervised | Examples with known answers | Classifying images |
| Unsupervised | Examples without answers | Grouping similar items |
| Reinforcement | Rewards for actions | Games and control |

A 2015 review describes these as three major paradigms, and notes that much research combines them.[@2] See also [reinforcement learning](/wiki/reinforcement-learning).

## Training and testing

A model has adjustable values called parameters. Training changes them to reduce a measure of error. The model is then tested on data it has not seen, because good results on training data alone can be misleading.

When a model fits its training data closely but performs poorly on new data, it is said to be *overfitting*.

## Limits

Results depend on the data. If the training examples are unrepresentative or mislabelled, the model is likely to reproduce those flaws. A pattern found by a model is also not by itself evidence of cause and effect.
