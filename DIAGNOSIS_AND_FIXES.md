## ankfin-webapp-2.0 — Diagnostics & Fixes

This document records the high-impact design/implementation issues found during debugging and the recommended fixes (small, prioritized, low-risk steps you can apply). Use this as the basis for PRs and for handoff notes.

---

## Summary (high level)

- The most urgent issue was repeated/infinite API calls caused by unstable hook dependencies in `useApi` and callers.
- Other important problems: refresh-token queuing bug in axios interceptor, naive retry loops in `AuthContext`, lack of request cancellation, and brittle token/redirect handling.

Each section below contains: problem, impact, concrete fix, file pointers, risk and priority.

---

### 1) Unstable fetch identity → effect loops

- Files: `src/hooks/useApi.js`, callers such as `src/hooks/useBills.js`, `src/hooks/useTransactions.js`, `src/hooks/useGoals.js`.
- Problem: `execute`/effect depended on inline `serviceMethod` identity (and sometimes on objects) which changed every render. The effect re-ran and triggered more renders → repeated network requests.
- Impact: infinite/repeated API calls, excessive CPU/network usage, 429s from backend.
- Fix (concrete): Make `execute` stable by depending only on the caller-provided dependency array. The effect should depend on `immediate` and the stable `execute`. Require callers to pass a dependency array or memoize params (e.g., `useMemo` or `JSON.stringify`).
- Suggested patch (already applied): ensure `execute` uses `useCallback(..., [...dependencies])` and effect uses `[immediate, execute]`.
- Risk: low. Tests: run app and verify dashboard network requests stop repeating.
- Priority: P0

---

### 2) Refresh-token queue bug in axios interceptor

- File: `src/services/api/apiClient.js`
- Problem: queued requests waiting during refresh are pushed to `pendingRequests`, but when refresh finishes the queue is resolved without returning the retried response to each original call. The pattern should resolve each queued promise with the retried request's response or reject with the error.
- Impact: callers can receive undefined results, inconsistent behavior, and may retry themselves — causing loops or broken UX.
- Fix (concrete): implement the standard queue pattern:
  - When a 401 occurs and `isRefreshing` is true, return a new Promise that stores `resolve`/`reject` and the original `config`.
  - When refresh succeeds, for each queued item call the retry (e.g., set `config.__isRetryRequest = true` then `apiClient(config).then(resolve).catch(reject)`).
  - On refresh failure, reject all queued promises.
  - Ensure `isRefreshing` mutex correctly set/cleared.
- Risk: medium (affects auth flows). Add tests for concurrent 401 flows.
- Priority: P0

---

### 3) AuthContext startup retry / no cancellation

- File: `src/services/auth/AuthContext.jsx`
- Problem: `init()` runs a short fixed retry loop (3 attempts with 400ms delay) and has no unmount/cancellation guard. If the network is flaky or the interceptor triggers refreshes, this can generate noisy repeated calls.
- Impact: repeated profile calls on app start, interfering with refresh flow and causing more network load.
- Fix (concrete):
  - Use an AbortController or `let mounted = true` guard to cancel retries on unmount.
  - Use exponential backoff with jitter for retries (e.g., 300ms, 600ms, 1200ms) and stop retrying on non-transient errors (4xx except 429).
  - Delegate retry logic to `withRetry()` util and use the same retry util across codebase.
- Risk: low.
- Priority: P1

---

### 4) Token storage + global redirect side effects

- Files: `src/services/storage/*`, `src/services/api/apiClient.js` (redirect logic)
- Problem: storing refresh tokens in localStorage and doing `window.location.href = '/login'` inside interceptor is a blunt side-effect that can cause navigation loops and is harder to test.
- Impact: UX issues, possible security concerns for refresh tokens in localStorage.
- Fix (concrete):
  - Replace immediate redirect with an auth-context dispatch (e.g., `dispatch({type: 'LOGOUT'})`) and let the app route to login in one controlled place.
  - Consider switching to httpOnly cookies for refresh tokens (backend change required) for better security.
- Risk: medium (requires coordinated changes). Prioritize switching redirect to event dispatch first.
- Priority: P1

---

### 5) No request cancellation / AbortController support

- Files: `src/hooks/useApi.js`, `src/services/api/apiClient.js`
- Problem: `useApi` does not create or pass AbortController to axios; components don't cancel in-flight requests on unmount or when params change quickly.
- Impact: setState on unmounted components, wasted requests, spurious retries.
- Fix (concrete):
  - Add AbortController in `useApi` and pass `signal` to axios (axios 1+ supports `signal`). Cancel on cleanup.
  - For long-running background operations (websocket, polling), ensure cleanup on unmount.
- Risk: low.
- Priority: P2

---

### 6) Retry/backoff logic is simplistic

- Files: `src/utils/retryLogic.js`, `AuthContext.jsx` usage
- Problem: fixed retry count and fixed delays (no jitter or exponential backoff). This can amplify load during outages or rate limiting.
- Impact: causes repeated simultaneous retries across clients increasing backend load.
- Fix (concrete): implement exponential backoff + jitter, and respect `Retry-After`/429 headers when present.
- Risk: low.
- Priority: P2

---

### 7) Memoization and param objects

- Files: various hook callers (e.g., `useCashFlow.js`, `useBills.js`)
- Problem: callers sometimes pass objects to dependency arrays or create inline objects; this can cause unwanted re-fetches if identities change.
- Impact: extra fetches, possible loops if combined with unstable hook identities.
- Fix (concrete):
  - Prefer `useState` for params; if computing params inline, wrap with `useMemo`.
  - When using cache keys, prefer stable keys (e.g., `cacheKey = useMemo(() => 'bills:' + JSON.stringify(params), [params])`).
- Risk: low.
- Priority: P2

---

## Recommended immediate plan

1. Patch axios refresh queue (P0) — I can implement this now and run a short verification.
2. Keep `useApi` change (P0) — already applied. Verify with browser.
3. Convert interceptor redirect to auth dispatch and harden `AuthContext` retries (P1).
4. Add AbortController support to `useApi` (P2).

## Example: safe refresh-queue sketch (concept)

```js
// inside response interceptor
if (status === 401 && !config.__isRetryRequest) {
  if (isRefreshing) {
    return new Promise((resolve, reject) => {
      pendingRequests.push({ resolve, reject, config });
    });
  }
  isRefreshing = true;
  return axios.post(.../auth/refresh)
    .then((res) => {
      // update tokens
      pendingRequests.forEach(({ resolve, config: queuedConfig }) => {
        queuedConfig.__isRetryRequest = true;
        apiClient(queuedConfig).then(resolve).catch(reject);
      });
      pendingRequests = [];
      config.__isRetryRequest = true;
      return apiClient(config);
    })
    .catch(err => { pendingRequests.forEach(p => p.reject(err)); pendingRequests = []; throw err; })
    .finally(() => { isRefreshing = false; });
}
```

## Notes
- After applying fixes, run a build and test in an incognito browser to avoid cached JS. Use the Network tab and check the Initiator column to verify the offending component/hook.
- If you'd like, I can open a PR implementing (1) the axios fix and (2) abort support in `useApi` and run the build+restart.

---

If you want me to implement any of the recommended patches now, tell me which one (I recommend the axios refresh-queue fix first) and I will apply it and restart the webapp.
