import {ReactNode, useRef} from 'react';
import {useScrollReveal} from '../../hooks/useScrollReveal';

interface ScrollRevealProps {
    children: ReactNode;
    className?: string;
    delay?: number;
}

export default function ScrollReveal({children, className = '', delay = 0}: ScrollRevealProps) {
    const ref = useRef<HTMLDivElement>(null);
    const visible = useScrollReveal(ref);

    return (
        <div
            ref={ref}
            className={`reveal ${visible ? 'reveal-visible' : ''} ${className}`}
            style={{transitionDelay: `${delay}ms`}}
        >
            {children}
        </div>
    );
}
