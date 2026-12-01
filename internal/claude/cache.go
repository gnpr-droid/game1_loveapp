package claude

import (
	"container/list"
	"crypto/sha256"
	"fmt"
	"sync"
)

// readingCache keeps recent readings so the same pair with the same
// answers gets the same text without another API call. Keys are SHA-256
// hashes of the request, so names are never held in memory as plain text.
type readingCache struct {
	mu    sync.Mutex
	max   int
	order *list.List // front = most recently used
	items map[[32]byte]*list.Element
}

type cacheEntry struct {
	key  [32]byte
	text string
}

func newReadingCache(max int) *readingCache {
	return &readingCache{max: max, order: list.New(), items: map[[32]byte]*list.Element{}}
}

func cacheKey(req NarrativeRequest) [32]byte {
	return sha256.Sum256([]byte(fmt.Sprintf("%s|%#v", model, req)))
}

func (c *readingCache) get(key [32]byte) (string, bool) {
	c.mu.Lock()
	defer c.mu.Unlock()
	el, ok := c.items[key]
	if !ok {
		return "", false
	}
	c.order.MoveToFront(el)
	return el.Value.(*cacheEntry).text, true
}

func (c *readingCache) put(key [32]byte, text string) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if el, ok := c.items[key]; ok {
		el.Value.(*cacheEntry).text = text
		c.order.MoveToFront(el)
		return
	}
	c.items[key] = c.order.PushFront(&cacheEntry{key: key, text: text})
	if c.order.Len() > c.max {
		oldest := c.order.Back()
		c.order.Remove(oldest)
		delete(c.items, oldest.Value.(*cacheEntry).key)
	}
}
