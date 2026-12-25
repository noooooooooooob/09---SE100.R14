/** Smoothly brings the first matching error into view without moving keyboard focus. */
export function scrollToFirstError(selector: string) {
  document.querySelector<HTMLElement>(selector)?.scrollIntoView({ behavior: "smooth", block: "center" });
}
