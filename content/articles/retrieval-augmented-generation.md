---
title: Retrieval-augmented generation
summary: A technique in which a language model is given relevant documents, found by a search step, before it writes an answer.
category: artificial-intelligence
tags: [machine-learning, language-models, information-retrieval]
sources:
  - { title: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks", authors: "Lewis, P. et al.", published: "2020", publisher: "arXiv", url: "https://arxiv.org/abs/2005.11401" }
  - { title: "Lost in the Middle: How Language Models Use Long Contexts", authors: "Liu, N. F. et al.", published: "2023", publisher: "arXiv", url: "https://arxiv.org/abs/2307.03172" }
---
**Retrieval-augmented generation** (RAG) is a technique that supplies a language model with documents relevant to a question before the model answers it. The name comes from a 2020 paper that combined a text generator with a searchable index of Wikipedia.[@1]

## Process

1. **Index.** Documents are divided into passages. Each passage is usually stored with an [embedding](/wiki/word-embedding), a list of numbers that represents its meaning.
2. **Retrieve.** The question is compared with the index, and the closest passages are selected. Keyword search is often used as well.
3. **Generate.** The passages are placed in the model's input, and the model writes an answer based on them.

## Reasons for use

A model's internal knowledge is fixed when training ends. Retrieval lets a system use newer or private information without retraining, and makes it possible to show which documents an answer relied on. The 2020 paper reported that its RAG models generated more specific and factual language than a comparable model without retrieval.[@1]

## Limits

Retrieval does not guarantee a correct answer. The search step may miss the right passage, the source may be wrong, or the model may misread it. A 2023 study found that models used information less reliably when it appeared in the middle of a long input than when it appeared at the beginning or end.[@2]

Retrieved text can also contain instructions intended to manipulate the model. Systems therefore need to treat it as data, not as commands.
