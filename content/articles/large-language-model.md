---
title: Large language model
summary: A neural network trained on very large collections of text to predict what comes next, which can then be used for many language tasks.
category: artificial-intelligence
tags: [machine-learning, language-models, neural-networks]
sources:
  - { title: "Language Models are Few-Shot Learners", authors: "Brown, T. B. et al.", published: "2020", publisher: "arXiv", url: "https://arxiv.org/abs/2005.14165" }
  - { title: "Training language models to follow instructions with human feedback", authors: "Ouyang, L. et al.", published: "2022", publisher: "arXiv", url: "https://arxiv.org/abs/2203.02155" }
  - { title: "Survey of Hallucination in Natural Language Generation", authors: "Ji, Z. et al.", published: "2022", publisher: "arXiv", url: "https://arxiv.org/abs/2202.03629" }
---
A **large language model** (LLM) is a [neural network](/wiki/neural-network) trained on a very large collection of text. Most are based on the [transformer](/wiki/transformer-machine-learning-model) design.

## Training

Many models are first trained to predict the next piece of text, called a token, given the text before it. This stage needs no hand-labelled answers. A 2020 paper on GPT-3, a model with 175 billion parameters, reported that it could attempt many tasks from a few examples placed in its input, without further training.[@1]

Models are often trained further to follow instructions. One method asks people to rank possible responses and uses those rankings to guide the model.[@2]

## Uses

- drafting, summarising and translating text
- answering questions
- writing and explaining computer code

## Limits

A model can produce fluent text that is false or unsupported, a problem often called *hallucination*.[@3] Supplying relevant documents, as in [retrieval-augmented generation](/wiki/retrieval-augmented-generation), can help but does not remove it.
