# Infix → Postfix / Prefix Stack Visualizer

I built this to help me learn and revise **infix to postfix/prefix conversion using stacks** for my exam.

## Why I made this

Converting infix expressions to postfix and prefix using the stack method is a core Data Structures topic, but it's hard to really understand just by reading rules off a page. I wanted something that shows the stack filling up and emptying **step by step**, so I could actually see:

- when an operand goes straight to output vs. when an operator gets pushed
- how precedence and associativity decide whether to pop before pushing
- why `^` (right-associative) behaves differently from `*`, `/`, `%`, `+`, `-`
- how prefix conversion works by reversing the expression, converting, then reversing the result

## What it does

- Type any infix expression (supports `+ - * / % ^` and parentheses)
- Switch between **Postfix** and **Prefix** mode
- Step through the conversion one move at a time (or auto-play it)
- Every step explains *why* that move happened, not just what happened
- `%` (modulo) is treated at the same precedence as `*` and `/`

## Screenshots

![Stepping through the postfix conversion](docs/screenshots/postfix-step-4.png)

![Finished trace with the final postfix expression](docs/screenshots/postfix-complete.png)

## Files

- `StackVisualizer.jsx` — the React component source
- `infix_visualizer.html` — a standalone version that runs in any browser, no setup needed (just double-click to open)

## How to use it

Open `infix_visualizer.html` in a browser, type an expression, hit **Trace**, and step through the stack operations using the controls or the slider.

---
*Built as a personal study tool for exam prep — not a production app, just something to make the stack rules click.*

## License

MIT - see [LICENSE](./LICENSE).
