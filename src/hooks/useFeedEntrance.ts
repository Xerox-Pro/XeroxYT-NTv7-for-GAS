import {useEffect, type RefObject} from 'react';

export function useFeedEntrance(root: RefObject<HTMLDivElement | null>, enabled: boolean) {
  useEffect(() => {
    const container = root.current;
    if (!enabled || !container || !window.IntersectionObserver || !Element.prototype.animate) return;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const active = new Set<Animation>();
    const registered = new WeakSet<Element>();
    const entering = new IntersectionObserver(entries => {
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entering.unobserve(entry.target);
        if (reducedMotion.matches || entry.target.matches(':focus-within')) continue;
        const animation = entry.target.animate([
          {translate:'0 24px', opacity:0},
          {translate:'0 0', opacity:1},
        ], {duration:400, delay:Math.min(order++, 5) * 35, easing:'cubic-bezier(.2,.75,.2,1)', fill:'backwards'});
        active.add(animation);
        animation.finished.then(() => active.delete(animation), () => active.delete(animation));
      }
    }, {threshold:0});
    function track(element: Element) {
      if (!element.isConnected || registered.has(element)) return;
      registered.add(element);
      entering.observe(element);
    }
    const selector = '[data-feed-entry]';
    function visit(node: Node, callback: (element:Element) => void) {
      if (!(node instanceof Element)) return;
      if (node.matches(selector)) callback(node);
      node.querySelectorAll(selector).forEach(callback);
    }
    const changes = new MutationObserver(records => {
      for (const record of records) {
        record.removedNodes.forEach(node => visit(node, element => {
          if (!container.contains(element)) {
            entering.unobserve(element);
            registered.delete(element);
          }
        }));
        record.addedNodes.forEach(node => visit(node, track));
      }
    });
    container.querySelectorAll(selector).forEach(track);
    changes.observe(container, {childList:true, subtree:true});
    function stop() { for (const animation of active) animation.cancel(); }
    reducedMotion.addEventListener('change', stop);
    return () => {
      changes.disconnect();
      entering.disconnect();
      reducedMotion.removeEventListener('change', stop);
      stop();
    };
  }, [root, enabled]);
}
