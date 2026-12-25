---
title: Reinforcement learning
summary: A type of machine learning in which an agent learns which actions to take by receiving rewards or penalties from its environment.
category: artificial-intelligence
tags: [machine-learning, computer-science]
sources:
  - { title: "Human-level control through deep reinforcement learning", authors: "Mnih, V. et al.", published: "2015", publisher: "Nature", doi: "10.1038/nature14236" }
  - { title: "Mastering the game of Go with deep neural networks and tree search", authors: "Silver, D. et al.", published: "2016", publisher: "Nature", doi: "10.1038/nature16961" }
---
**Reinforcement learning** is a type of [machine learning](/wiki/machine-learning) in which an *agent* learns by acting in an environment and receiving rewards or penalties. No one tells it the correct action. It has to discover which choices lead to a high total reward over time.

## Main ideas

- **State:** the situation the agent is in.
- **Action:** a choice available in that state.
- **Reward:** a number that signals how good the immediate result was.
- **Policy:** the agent's rule for choosing actions.

### Exploration and exploitation

An agent must balance trying unfamiliar actions, which may turn out to be better, with repeating those already known to work.

## Notable results

In 2015 researchers described a system that learned to play 49 Atari 2600 games from screen images and scores.[@1] In 2016 a paper on AlphaGo reported a program that combined deep neural networks with tree search and defeated a professional Go player.[@2]

## Difficulties

Learning can require a very large number of attempts. A poorly chosen reward may also be satisfied in ways the designer did not intend.
