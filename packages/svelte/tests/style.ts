/**
 * An element's inline `style` with every whitespace character and the trailing semicolon removed. The DOM serialises a style
 * with spaces (`top: 10px;`), while the component writes the compact form (`top:10px`); comparing through this keeps a test about
 * what is set, not about how the browser or jsdom prints it.
 *
 * @param element The element to read.
 * @returns The compact style text, or an empty string when the element has no `style` attribute.
 */
export function styleOf(element: Element): string {
  return (element.getAttribute('style') ?? '').replace(/\s+/g, '').replace(/;$/, '');
}
