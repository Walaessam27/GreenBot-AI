
import numpy as np


class Perceptron:

    def __init__(self, learning_rate=0.1, epochs=1000):
        self.learning_rate = learning_rate
        self.epochs = epochs

        self.weights = np.zeros(3)
        self.bias = 0.0

        self.training_history = []
        self.error_history = []

        self.best_accuracy = 0.0
        self.best_epoch = 0

    def activation(self, z):
        return np.where(z >= 0, 1, -1)

    def predict(self, X):
        z = np.dot(X, self.weights) + self.bias
        return self.activation(z)

    def accuracy(self, X, y):
        predictions = self.predict(X)
        return float(np.mean(predictions == y))

    def sse(self, X, y):
        predictions = self.predict(X)
        return float(np.sum((y - predictions) ** 2))

    def mse(self, X, y):
        predictions = self.predict(X)
        return float(np.mean((y - predictions) ** 2))

    def error_rate(self, X, y):
        return 1 - self.accuracy(X, y)

    def train(self, X, y):

        self.weights = np.zeros(3)
        self.bias = 0.0

        best_weights = self.weights.copy()
        best_bias = self.bias

        self.best_accuracy = -1.0
        self.best_epoch = 0

        self.training_history = []
        self.error_history = []

        # Random generator for shuffling
        rng = np.random.default_rng(42)

        for epoch in range(self.epochs):

            # Shuffle samples before each epoch
            indices = rng.permutation(len(X))

            for index in indices:

                inputs = X[index]
                target = y[index]

                prediction = self.predict(inputs)

                if prediction != target:

                    self.weights += (
                            self.learning_rate * target * inputs
                    )

                    self.bias += self.learning_rate * target

            accuracy = self.accuracy(X, y)
            mse = self.mse(X, y)

            self.training_history.append(accuracy)
            self.error_history.append(mse)

            if accuracy > self.best_accuracy:

                self.best_accuracy = accuracy
                self.best_epoch = epoch + 1

                best_weights = self.weights.copy()
                best_bias = self.bias

            if accuracy == 1.0:
                break

        self.weights = best_weights
        self.bias = best_bias

        return self.training_history
