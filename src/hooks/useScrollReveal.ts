import {RefObject, useEffect, useState} from 'react';

interface UseScrollRevealOptions {
    threshold?: number;
    rootMargin?: string;
    once?: boolean;
}

export function useScrollReveal<T extends HTMLElement>(
    ref: RefObject<T | null>,
    {threshold = 0.12, rootMargin = '0px 0px -8% 0px', once = true}: UseScrollRevealOptions = {},
): boolean {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const node = ref.current;
        if (!node) return;

        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReducedMotion) {
            setVisible(true);
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                    if (once) observer.disconnect();
                } else if (!once) {
                    setVisible(false);
                }
            },
            {threshold, rootMargin},
        );

        observer.observe(node);
        return () => observer.disconnect();
    }, [ref, threshold, rootMargin, once]);

    return visible;
}
