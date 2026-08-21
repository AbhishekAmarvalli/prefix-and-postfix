# Infix -> Postfix / Prefix Stack Visualizer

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

## Files

- `StackVisualizer.jsx` - the React component source
- `infix_visualizer .html` - a standalone version that runs in any browser, no setup needed

## How to use it on a desktop

1. Download or clone this project to your computer.
2. Make sure the computer is connected to the internet. The standalone HTML file loads React, Babel, and the JetBrains Mono font from a CDN.
3. Double-click `infix_visualizer .html` to open it in a browser. You can also right-click the file and choose **Open with** a browser such as Chrome, Edge, or Firefox.
4. Enter an infix expression in the input box, for example `A+B*(C-D)`.
5. Click **Trace**, or press **Enter** while the input box is focused.
6. Choose **postfix** or **prefix** using the mode switch. The expression is recalculated when the mode changes.
7. Use **first**, **back**, **play**, **next**, or **last** to inspect the conversion. You can also drag the slider to jump to a particular step.
8. Read the green explanation panel to see why each operand or operator moved. The final answer appears in the **Final postfix** or **Final prefix** box.

## How to use it on a mobile phone or tablet

1. Transfer the project folder, or at least `infix_visualizer .html`, to the device.
2. Open the file from the device's file manager:
	- **Android:** tap the HTML file and choose Chrome or another browser. If it does not open directly, use a file manager with **Open with** support.
	- **iPhone/iPad:** save the file in the Files app, tap it, then use the share menu to open it in Safari or another browser that supports local HTML files.
3. Keep the device online so the React and Babel scripts can load from the CDN.
4. Tap the expression field, type an expression, and tap **Trace** on the on-screen keyboard.
5. Tap **postfix** or **prefix**, then use the step buttons. Swipe the horizontal step slider to move through the trace.
6. If the controls feel crowded on a narrow screen, rotate the device to landscape mode or zoom out slightly in the browser.

## Supported input

- Operands: letters and digits, such as `A`, `B`, `x`, and `7`
- Operators: `+`, `-`, `*`, `/`, `%`, and `^`
- Grouping: parentheses, such as `(A+B)*C`
- Spaces are ignored.
- `%` has the same precedence as `*` and `/`.
- `^` is treated as right-associative.

The file is self-contained and needs no installation or build step, but it will show a loading error when opened without internet access because its React and Babel dependencies are loaded from external CDN URLs.

---
*Built as a personal study tool for exam prep - not a production app, just something to make the stack rules click.*