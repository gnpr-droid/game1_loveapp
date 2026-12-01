package series

import "testing"

func TestFibonacci(t *testing.T) {
	fib := Fibonacci(8)
	expected := []float64{0, 1, 1, 2, 3, 5, 8, 13}
	for i, v := range expected {
		if fib[i] != v {
			t.Errorf("Fibonacci[%d] = %.0f, want %.0f", i, fib[i], v)
		}
	}
}

func TestPrimes(t *testing.T) {
	primes := Primes(5)
	expected := []float64{2, 3, 5, 7, 11}
	for i, v := range expected {
		if primes[i] != v {
			t.Errorf("Primes[%d] = %.0f, want %.0f", i, primes[i], v)
		}
	}
}

func TestLetterWeight_Fibonacci(t *testing.T) {
	// A=index0=0, B=index1=1, C=index2=1, D=index3=2
	cases := []struct {
		ch       rune
		expected float64
	}{
		{'A', 0}, {'B', 1}, {'C', 1}, {'D', 2}, {'a', 0}, {'z', 75025},
	}
	for _, c := range cases {
		got := LetterWeight(c.ch, FibonacciSeries)
		if got != c.expected {
			t.Errorf("LetterWeight(%q, fibonacci) = %.0f, want %.0f", c.ch, got, c.expected)
		}
	}
}

func TestLetterWeight_Prime(t *testing.T) {
	// A=index0=2, B=index1=3, C=index2=5
	cases := []struct {
		ch       rune
		expected float64
	}{
		{'A', 2}, {'B', 3}, {'C', 5}, {'D', 7},
	}
	for _, c := range cases {
		got := LetterWeight(c.ch, PrimeSeries)
		if got != c.expected {
			t.Errorf("LetterWeight(%q, prime) = %.0f, want %.0f", c.ch, got, c.expected)
		}
	}
}

func TestLetterWeight_NonAlpha(t *testing.T) {
	if w := LetterWeight(' ', FibonacciSeries); w != 0 {
		t.Errorf("space should have weight 0, got %.0f", w)
	}
}
