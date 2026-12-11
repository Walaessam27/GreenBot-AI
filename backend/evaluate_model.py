from algorithms.preprocessing import load_dataset
from algorithms.perceptron import Perceptron

# Training
X_train, y_train = load_dataset("greenhouse_train.csv")

model = Perceptron(learning_rate=0.1, epochs=1000)
model.train(X_train, y_train)

# Testing
X_test, y_test = load_dataset("greenhouse_test.csv")

predictions = model.predict(X_test)

correct = int((predictions == y_test).sum())
incorrect = len(y_test) - correct

print("========== TEST RESULTS ==========")
print("Total Samples:", len(y_test))
print("Correct Predictions:", correct)
print("Incorrect Predictions:", incorrect)
print("Accuracy:", model.accuracy(X_test, y_test) * 100, "%")
print("SSE:", model.sse(X_test, y_test))
print("MSE:", model.mse(X_test, y_test))
print("Error Rate:", model.error_rate(X_test, y_test) * 100, "%")