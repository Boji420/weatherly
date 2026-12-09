"use client"

// Prints the live value of a CSS variable, e.g. "--background" -> "#14120b".
//
// Why read it in the browser instead of typing the value here: the values
// live in globals.css only. Typing them again would be a second copy that
// could drift. This reads what the browser actually applied, in whatever
// theme box the label sits in, so the page can't lie about a value.

export function TokenValue({ name }: { name: string }) {
  return (
    <span
      className="font-mono text-[12px] text-muted"
      // A ref callback runs once the element exists in the page. It has
      // no React children, so writing its text directly is safe.
      ref={(element) => {
        if (element) {
          element.textContent = getComputedStyle(element)
            .getPropertyValue(name)
            .trim()
        }
      }}
    />
  )
}
