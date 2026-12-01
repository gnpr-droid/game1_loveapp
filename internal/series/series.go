// Package series maps alphabet letters to numeric weights
// using mathematical sequences (Fibonacci, Primes).
// A=index0, B=index1, ... Z=index25
package series

// Fibonacci returns the first n Fibonacci numbers (starting 0,1,1,2,3,5...)
func Fibonacci(n int) []float64 {
	seq := make([]float64, n)
	for i := 0; i < n; i++ {
		switch i {
		case 0:
			seq[i] = 0
		case 1:
			seq[i] = 1
		default:
			seq[i] = seq[i-1] + seq[i-2]
		}
	}
	return seq
}

// Primes returns the first n prime numbers (2,3,5,7,11...)
func Primes(n int) []float64 {
	primes := make([]float64, 0, n)
	candidate := 2
	for len(primes) < n {
		if isPrime(candidate) {
			primes = append(primes, float64(candidate))
		}
		candidate++
	}
	return primes
}

func isPrime(n int) bool {
	if n < 2 {
		return false
	}
	for i := 2; i*i <= n; i++ {
		if n%i == 0 {
			return false
		}
	}
	return true
}

// SeriesType represents the chosen letter-weighting series
type SeriesType string

const (
	FibonacciSeries SeriesType = "fibonacci"
	PrimeSeries     SeriesType = "prime"
)

// LetterWeight returns the numeric weight of a letter (a-z, case-insensitive)
// for the given series. Returns 0 for non-alpha characters.
func LetterWeight(ch rune, s SeriesType) float64 {
	ch = toLower(ch)
	if ch < 'a' || ch > 'z' {
		return 0
	}
	index := int(ch - 'a') // A=0, B=1, ... Z=25

	var seq []float64
	switch s {
	case FibonacciSeries:
		seq = Fibonacci(26)
	case PrimeSeries:
		seq = Primes(26)
	default:
		seq = Fibonacci(26)
	}
	return seq[index]
}

func toLower(ch rune) rune {
	if ch >= 'A' && ch <= 'Z' {
		return ch + 32
	}
	return ch
}
