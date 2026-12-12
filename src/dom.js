export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const root = document.documentElement;
export const main = $('main');
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const EASE = 'cubic-bezier(.22,1,.36,1)';
export const pageOf = (url) => new URL(url, location.href).pathname.replace(/\/$/, '/index.html');

// Build an element. `props` are DOM properties (className, href, onclick...); children are nodes
// or text.
export function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
}

// The same for SVG, whose elements need their namespace and take attributes, not properties.
export function svg(tag, attrs = {}, ...children) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    node.append(...children);
    return node;
}

// Markup the build itself wrote (never user input), parsed into nodes.
export function html(markup) {
    const template = document.createElement('template');
    template.innerHTML = markup;
    return template.content;
}
