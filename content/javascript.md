---
topic: JavaScript
description: Core language questions you'll get asked out loud
---

## What is a closure?

### Hint
Think about what an inner function can still "see" after its outer function has already returned.

### Answer
A closure is a function bundled together with references to its surrounding lexical environment. In practice, an inner function keeps access to the variables of the outer function even after that outer function has finished executing.

Closures power data privacy (module pattern), function factories, and callbacks that need to remember state — for example, a counter that keeps its own private `count` variable across calls.

## Explain the difference between `==` and `===`.

### Hint
One of them does something extra before comparing.

### Answer
`===` is strict equality: it compares value **and** type, with no conversion. `==` is loose equality: it performs type coercion first, so `1 == "1"` is `true` but `1 === "1"` is `false`.

Rule of thumb: default to `===` to avoid surprising coercion bugs. The main legitimate use of `==` is `x == null`, which checks for both `null` and `undefined` in one shot.

## What is the difference between `let`, `const`, and `var`?

### Hint
Consider scope, reassignment, and hoisting behaviour.

### Answer
- `var` is function-scoped and hoisted, initialized to `undefined`, and can be redeclared — a common source of bugs.
- `let` is block-scoped, can be reassigned but not redeclared in the same scope, and lives in the "temporal dead zone" until its declaration.
- `const` is block-scoped like `let` but cannot be reassigned. Note it does not make objects immutable — the binding is constant, not the value.

Modern code should prefer `const` by default and `let` when reassignment is needed, avoiding `var`.

## What is the event loop?

### Hint
JavaScript is single-threaded, yet it handles async work. How?

### Answer
The event loop is the mechanism that lets single-threaded JavaScript handle asynchronous work without blocking. Synchronous code runs on the call stack. When the stack is empty, the event loop pulls callbacks from the task queues and pushes them onto the stack.

Microtasks (promise callbacks, `queueMicrotask`) have priority over macrotasks (`setTimeout`, I/O). The entire microtask queue is drained after each macrotask, which is why a resolved promise's `.then` runs before a `setTimeout(fn, 0)`.

## What is the difference between `null` and `undefined`?

### Hint
One is assigned by the engine, the other usually by you.

### Answer
`undefined` means a variable has been declared but not assigned a value — it's the engine's default for missing things (uninitialized variables, missing function arguments, absent object properties). `null` is an intentional "no value" that a developer assigns on purpose.

Quirk: `typeof undefined` is `"undefined"`, but `typeof null` is `"object"` — a long-standing bug kept for backwards compatibility.

## How does prototypal inheritance work?

### Hint
Property lookups don't stop at the object itself.

### Answer
Every object has an internal link to another object called its prototype. When you access a property, the engine looks on the object itself first; if it's not found, it walks up the prototype chain until it finds the property or reaches `null`.

This is how methods are shared: instances don't copy methods, they delegate to their constructor's `prototype`. `class` syntax is largely syntactic sugar over this prototype mechanism.

## What does the `this` keyword refer to?

### Hint
It depends on *how* the function is called, not where it's defined — except for one kind of function.

### Answer
`this` is determined by the call site:
- Regular function called plainly: `this` is `undefined` in strict mode (or the global object otherwise).
- Method call `obj.fn()`: `this` is `obj`.
- `call` / `apply` / `bind`: `this` is whatever you pass.
- `new`: `this` is the newly created instance.

Arrow functions are the exception — they don't have their own `this`; they capture it lexically from the enclosing scope, which is why they're handy for callbacks.

## What is the difference between `map`, `filter`, and `reduce`?

### Hint
Think about the shape and size of what each one returns.

### Answer
All three are non-mutating array iteration methods:
- `map` transforms each element and returns a **new array of the same length**.
- `filter` keeps elements that pass a predicate and returns a **new, possibly shorter array**.
- `reduce` folds the array into a **single accumulated value** (a number, object, or even another array).

They favour a declarative, immutable style over manual `for` loops.

## What are Promises and how do they improve async code?

### Hint
What problem did they solve compared to nesting callbacks?

### Answer
A Promise is an object representing the eventual result of an asynchronous operation, with three states: pending, fulfilled, or rejected. You attach `.then` / `.catch` handlers instead of passing nested callbacks, which flattens "callback hell" into a readable chain and gives you unified error handling.

`async/await` is syntactic sugar over promises: `await` pauses the async function until the promise settles, letting you write asynchronous code that reads synchronously.

## Explain debouncing versus throttling.

### Hint
Both limit how often a function runs, but they pick different moments to fire.

### Answer
Both control the rate of function execution for expensive handlers like scroll, resize, or search-input:
- **Debounce** waits until activity has stopped for a set delay, then fires once. Good for search-as-you-type — you only query after the user pauses.
- **Throttle** guarantees the function runs at most once per interval while activity continues. Good for scroll or resize handlers where you want steady, regular updates.

Debounce = "wait for quiet"; throttle = "at most once per window".
