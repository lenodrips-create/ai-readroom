---
title: Word embedding
summary: A way of representing words as lists of numbers, so that words used in similar contexts end up close together.
category: artificial-intelligence
tags: [machine-learning, language-models, information-retrieval]
sources:
  - { title: "Efficient Estimation of Word Representations in Vector Space", authors: "Mikolov, T.; Chen, K.; Corrado, G.; Dean, J.", published: "2013", publisher: "arXiv", url: "https://arxiv.org/abs/1301.3781" }
  - { title: "Man is to Computer Programmer as Woman is to Homemaker? Debiasing Word Embeddings", authors: "Bolukbasi, T. et al.", published: "2016", publisher: "arXiv", url: "https://arxiv.org/abs/1607.06520" }
  - { title: "Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks", authors: "Reimers, N.; Gurevych, I.", published: "2019", publisher: "arXiv", url: "https://arxiv.org/abs/1908.10084" }
---
A **word embedding** represents a word as a vector: a fixed-length list of numbers. Words that appear in similar contexts receive similar vectors, so distance between vectors can stand in for difference in meaning.

## Learning embeddings

Embeddings are learned from large collections of text. The word2vec methods, published in 2013, train a small network either to predict a word from its neighbours or to predict the neighbours from the word.[@1] The network's internal weights become the word vectors.

The authors showed that some relationships appear as consistent directions. Taking the vector for *king*, subtracting *man* and adding *woman* gives a point close to *queen*.[@1]

## Comparing vectors

Similarity is often measured by the cosine of the angle between two vectors. Values near 1 mean the vectors point in nearly the same direction.

## From words to passages

Early methods gave each word a single vector, so *bank* had the same representation beside a river and in a city. Later models compute vectors from context. Some are trained to represent whole sentences, which makes them practical for search and clustering.[@3]

## Bias

Embeddings reflect patterns in the text they are trained on, including stereotypes. A 2016 study found gender stereotypes in vectors trained on news articles and proposed ways to reduce them.[@2]

## See also

- [Retrieval-augmented generation](/wiki/retrieval-augmented-generation)
- [Transformer](/wiki/transformer-machine-learning-model)
