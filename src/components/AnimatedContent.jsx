import { useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function AnimatedContent({
  children,
  distance = 100,
  direction = 'vertical',
  reverse = false,
  duration = 0.8,
  ease = 'power3.out',
  initialOpacity = 0,
  animateOpacity = true,
  scale = 1,
  blur = 0,
  stagger = 0.08,
  threshold = 0.1,
  delay = 0,
  className = '',
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const axis = direction === 'horizontal' ? 'x' : 'y';
    const offset = reverse ? -distance : distance;
    const startPct = (1 - threshold) * 100;
    const targets = stagger > 0 && el.children.length > 0 ? Array.from(el.children) : el;

    const ctx = gsap.context(() => {
      gsap.set(targets, {
        [axis]: offset,
        scale,
        opacity: animateOpacity ? initialOpacity : 1,
        filter: blur > 0 ? `blur(${blur}px)` : 'none',
      });

      gsap.to(targets, {
        [axis]: 0,
        scale: 1,
        opacity: 1,
        filter: 'blur(0px)',
        duration,
        ease,
        delay,
        stagger: stagger > 0 ? stagger : 0,
        clearProps: 'transform,opacity,filter',
        scrollTrigger: {
          trigger: el,
          start: `top ${startPct}%`,
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [distance, direction, reverse, duration, ease, initialOpacity, animateOpacity, scale, blur, stagger, threshold, delay]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
