/**
 * cn — merges class name strings, filtering out falsy values.
 *
 * Usage:
 *   cn('btn', isActive && 'btn-active', disabled && 'btn-disabled')
 *
 * Keeps components readable when a className depends on several
 * conditions, instead of nesting ternaries or template literals.
 *
 * @param  {...(string|false|null|undefined)} classes
 * @returns {string}
 */
export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}