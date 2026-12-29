'use client';

import { useEffect, useRef, type ReactNode } from 'react';

type MotionMode = 'intro' | 'reveal' | 'update';

export function Motion({ children, mode, revision, className }: {
  children: ReactNode;
  mode: MotionMode;
  revision?: string | number;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;

    let active = true;
    let observer: IntersectionObserver | undefined;
    let revert: (() => void) | undefined;

    function stop() {
      active = false;
      observer?.disconnect();
      revert?.();
    }

    const animate = () => {
      void import('gsap').then(({ gsap }) => {
        if (!active || reduced.matches) return;
        const context = gsap.context(() => {
          if (mode === 'intro') {
            const viewport = window.innerHeight;
            const items = Array.from(node.querySelectorAll('[data-enter]'))
              .filter(item => {
                const box = item.getBoundingClientRect();
                return box.height > 0 && box.top < viewport && box.bottom > 0;
              });
            gsap.fromTo(items, { y: 10, opacity: .78 }, {
              y: 0, opacity: 1, duration: .34, ease: 'power2.out',
              stagger: { amount: Math.min(.24, .043 * Math.max(0, items.length - 1)) }, clearProps: 'transform,opacity',
            });
          } else {
            gsap.fromTo(node, { y: mode === 'update' ? 3 : 8, opacity: .8 }, {
              y: 0, opacity: 1, duration: mode === 'update' ? .21 : .32,
              ease: 'power2.out', clearProps: 'transform,opacity',
            });
          }
        }, node);
        revert = () => context.revert();
      }).catch(() => { /* The content is already visible. */ });
    };

    if (mode === 'reveal' && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer?.disconnect();
        animate();
      }, { threshold: .1 });
      observer.observe(node);
    } else {
      animate();
    }

    const handlePreference = () => { if (reduced.matches) stop(); };
    reduced.addEventListener('change', handlePreference);
    return () => {
      reduced.removeEventListener('change', handlePreference);
      stop();
    };
  }, [mode, revision]);

  return <div className={className} ref={root}>{children}</div>;
}
