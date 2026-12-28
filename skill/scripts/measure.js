// Runs inside the page. Paste into any browser tool's evaluate as `(<this file>)({selector: '...'})`.
({ selector, maxElements = 400 }) => {
  const PROPS = `display position top right bottom left z-index width height min-height max-width aspect-ratio
    margin-top margin-right margin-bottom margin-left padding-top padding-right padding-bottom padding-left
    flex-direction flex-wrap flex-grow flex-shrink flex-basis justify-content align-items align-self row-gap column-gap
    grid-template-columns grid-template-rows grid-column-start grid-column-end grid-row-start grid-row-end
    background-color background-image background-size background-position background-clip
    border-top-width border-right-width border-bottom-width border-left-width border-top-style border-top-color border-bottom-color
    border-top-left-radius border-top-right-radius border-bottom-right-radius border-bottom-left-radius
    box-shadow outline-style outline-color opacity filter backdrop-filter mix-blend-mode mask-image clip-path overflow-x overflow-y
    transform transform-origin perspective transition animation will-change object-fit fill stroke stroke-width content
    text-shadow text-overflow -webkit-line-clamp -webkit-text-fill-color`.split(/\s+/);
  const INHERITED = `color font-family font-size font-weight font-style line-height letter-spacing word-spacing text-align
    text-transform text-wrap white-space font-feature-settings font-variation-settings -webkit-font-smoothing cursor`.split(/\s+/);
  const DULL = new Set(['', 'none', 'normal', 'auto', '0px', '0', 'static', 'visible', 'rgba(0, 0, 0, 0)', 'repeat', '0% 0%',
    'border-box', 'nowrap', 'row', 'all', 'fill', 'inline', 'none 0s ease 0s', 'all 0s ease 0s', 'all 0s', 'none 0s']);

  const root = document.querySelector(selector);
  if (!root) throw new Error(`Nothing matches the selector ${selector}`);
  const origin = root.getBoundingClientRect();
  const round = (n) => Math.round(n * 100) / 100;
  const boxOf = (el) => {
    const r = el.getBoundingClientRect();
    return { x: round(r.left - origin.left), y: round(r.top - origin.top), w: round(r.width), h: round(r.height) };
  };
  const styleOf = (el, pseudo) => {
    const own = getComputedStyle(el, pseudo);
    const parent = pseudo ? getComputedStyle(el) : el !== root && el.parentElement && getComputedStyle(el.parentElement);
    const style = {};
    for (const p of PROPS) {
      const value = own.getPropertyValue(p);
      if (!DULL.has(value) || (p === 'opacity' && value === '0')) style[p] = value;
    }
    if (style.opacity === '1') delete style.opacity;
    for (const p of INHERITED) {
      const value = own.getPropertyValue(p);
      if (value && (!parent || parent.getPropertyValue(p) !== value)) style[p] = value;
    }
    return style;
  };
  const pseudoOf = (el, name) => {
    const content = getComputedStyle(el, name).content;
    return content && content !== 'none' && content !== 'normal' ? styleOf(el, name) : undefined;
  };

  const all = [root, ...root.querySelectorAll('*')].filter((el) => !el.matches('script,style,noscript,template,svg *'));
  const shown = all.filter((el) => el.checkVisibility?.() ?? true);
  const index = new Map(shown.map((el, i) => [el, i]));
  const elements = shown.slice(0, maxElements).map((el, i) => ({
    i,
    parent: index.get(el.parentElement),
    tag: el.tagName.toLowerCase(),
    classes: el.getAttribute('class') || undefined,
    text: [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data.trim()).join(' ').trim().slice(0, 120) || undefined,
    box: boxOf(el),
    style: styleOf(el),
    before: pseudoOf(el, '::before'),
    after: pseudoOf(el, '::after'),
  }));

  const animations = document.getAnimations()
    .filter((a) => a.effect?.target && root.contains(a.effect.target))
    .map((a) => ({
      target: index.get(a.effect.target),
      pseudo: a.effect.pseudoElement || undefined,
      name: a.animationName || a.transitionProperty || a.id || 'script',
      timing: (({ duration, delay, easing, iterations, direction, fill }) =>
        ({ duration, delay, easing, iterations: iterations === Infinity ? 'infinite' : iterations, direction, fill }))(a.effect.getTiming()),
      keyframes: a.effect.getKeyframes?.(),
    }));

  const breakpoints = new Set();
  let unreadableSheets = 0;
  const readRules = (rules) => {
    for (const rule of rules) {
      if (rule.media?.mediaText) breakpoints.add(rule.media.mediaText);
      if (rule.cssRules) readRules(rule.cssRules);
    }
  };
  for (const sheet of document.styleSheets) {
    try { readRules(sheet.cssRules); } catch { unreadableSheets += 1; } // Browsers hide rules of cross-origin sheets.
  }

  return {
    url: location.href,
    selector,
    viewport: { w: innerWidth, h: innerHeight },
    region: { w: round(origin.width), h: round(origin.height) },
    truncated: shown.length > maxElements ? `${maxElements} of ${shown.length} elements measured` : undefined,
    elements,
    animations,
    fontsLoaded: [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight} ${f.style}`))],
    breakpoints: [...breakpoints],
    unreadableSheets,
    media: all.filter((el) => el.matches('img,video,canvas,svg,iframe')).map((el) => ({
      tag: el.tagName.toLowerCase(), src: (el.currentSrc || el.src || '').toString().slice(0, 300) || undefined, box: boxOf(el),
      markup: el.matches('svg') ? el.outerHTML.slice(0, 4000) : undefined, // Fades and glows often hide in here.
    })),
    libraries: ['gsap', 'ScrollTrigger', 'Lenis', 'THREE', '__THREE__', 'Webflow', 'jQuery', 'React', '__NEXT_DATA__', 'next', '__NUXT__', 'Shopify', 'Swiper', 'lottie', 'barba', 'framerMotion']
      .filter((name) => name in window),
  };
}
