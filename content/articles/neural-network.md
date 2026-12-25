---
title: Neural network
summary: A computing model made of layers of simple connected units, whose connection strengths are adjusted during training.
category: artificial-intelligence
tags: [machine-learning, neural-networks, computer-science]
sources:
  - { title: "A logical calculus of the ideas immanent in nervous activity", authors: "McCulloch, W. S.; Pitts, W.", published: "1943", publisher: "The Bulletin of Mathematical Biophysics", doi: "10.1007/BF02478259" }
  - { title: "Learning representations by back-propagating errors", authors: "Rumelhart, D. E.; Hinton, G. E.; Williams, R. J.", published: "1986", publisher: "Nature", doi: "10.1038/323533a0" }
  - { title: "Deep learning", authors: "LeCun, Y.; Bengio, Y.; Hinton, G.", published: "2015", publisher: "Nature", doi: "10.1038/nature14539" }
---
An artificial **neural network** is a computing model made of connected units arranged in layers. It is loosely inspired by nerve cells. Warren McCulloch and Walter Pitts described an early mathematical model of such units in 1943.[@1]

## Structure

Each unit multiplies its inputs by adjustable *weights*, adds them together, and passes the result through a nonlinear function. An input layer receives data, one or more hidden layers transform it, and an output layer gives the result. Networks with many hidden layers are called *deep*.

## Training

Networks are usually trained by gradient descent:

1. Run an example through the network.
2. Measure the error in the output.
3. Work backward to find how each weight contributed to the error.
4. Adjust each weight slightly to reduce it.

The third step is known as backpropagation. A 1986 paper by David Rumelhart, Geoffrey Hinton and Ronald Williams showed that it could lead hidden units to learn useful features of the data.[@2]

## Common designs

- **Convolutional networks** share weights across an image and are widely used in vision.[@3]
- **Recurrent networks** process sequences one step at a time.
- **[Transformers](/wiki/transformer-machine-learning-model)** use attention to relate all parts of a sequence.
