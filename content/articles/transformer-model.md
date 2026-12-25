---
title: Transformer (machine learning model)
summary: A neural network design, introduced in 2017, that uses attention to relate every part of a sequence to every other part. It underlies most large language models.
category: artificial-intelligence
tags: [machine-learning, neural-networks, language-models]
sources:
  - { title: "Attention Is All You Need", authors: "Vaswani, A. et al.", published: "2017", publisher: "arXiv", url: "https://arxiv.org/abs/1706.03762" }
  - { title: "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding", authors: "Devlin, J.; Chang, M.-W.; Lee, K.; Toutanova, K.", published: "2018", publisher: "arXiv", url: "https://arxiv.org/abs/1810.04805" }
  - { title: "An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale", authors: "Dosovitskiy, A. et al.", published: "2020", publisher: "arXiv", url: "https://arxiv.org/abs/2010.11929" }
---
A **transformer** is a neural network design built around *attention*, a method for weighing how much each part of an input matters to every other part. It was introduced in the 2017 paper "Attention Is All You Need", which applied it to machine translation.[@1]

## How it works

Text is first split into tokens, and each token is turned into a list of numbers called an embedding. Because attention alone ignores order, information about each token's position is added.

### Self-attention

For each token, the model computes three vectors: a query, a key and a value. Comparing one token's query with every token's key gives a set of weights. The output is the weighted sum of the values:

```text
Attention(Q, K, V) = softmax(QKᵀ / √dₖ) V
```

Several attention operations run side by side, which the authors called multi-head attention.[@1]

### Layers

Each layer combines attention with a small feed-forward network, along with residual connections and normalisation. Models stack many such layers.

## Main variants

- **Encoder–decoder** models read an input and generate an output. The original transformer has this form.[@1]
- **Encoder-only** models, such as BERT, produce representations of text.[@2]
- **Decoder-only** models generate text one token at a time. Many large language models have this form.

The design has also been applied to images by treating patches of a picture as tokens.[@3]

## Limits

In the standard design, the cost of attention grows with the square of the sequence length. Much later research aims to reduce that cost for long inputs.

## See also

- [Retrieval-augmented generation](/wiki/retrieval-augmented-generation)
- [Word embedding](/wiki/word-embedding)
