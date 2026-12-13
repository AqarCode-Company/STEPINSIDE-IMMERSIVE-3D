import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'motion/react';

export const MOTION_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const MOTION_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const MOTION_SPRING_SOFT = {
  type: 'spring' as const,
  stiffness: 280,
  damping: 26,
  mass: 0.9,
};

/**
 * Root motion configuration honoring user OS prefers-reduced-motion settings.
 */
export const MotionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <MotionConfig reducedMotion="user" transition={{ duration: 0.35, ease: MOTION_EASE }}>
    {children}
  </MotionConfig>
);

/**
 * Hairline scroll-linked reading/exploration progress bar pinned above the top bar.
 */
export const ScrollProgressBar: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 inset-x-0 z-50 h-[2px] origin-left rtl:origin-right bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-500 pointer-events-none"
    />
  );
};

/**
 * Subtle architectural ambient gradient backdrop for non-canvas hero/editorial bands.
 * Uses compositor-only transforms and restrained contrast.
 */
export const AmbientAuraBackdrop: React.FC<{ className?: string }> = ({ className = '' }) => {
  const prefersReduced = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden -z-10 ${className}`}
    >
      <motion.div
        initial={prefersReduced ? false : { opacity: 0.45, scale: 0.96 }}
        animate={
          prefersReduced
            ? undefined
            : {
                opacity: [0.42, 0.62, 0.42],
                scale: [0.96, 1.04, 0.96],
                x: [0, 18, 0],
                y: [0, -12, 0],
              }
        }
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-28 start-[-8%] h-[420px] w-[520px] rounded-full bg-radial from-blue-500/14 via-sky-400/6 to-transparent dark:from-blue-500/18 dark:via-sky-500/8 blur-3xl"
      />
      <motion.div
        initial={prefersReduced ? false : { opacity: 0.3, scale: 1 }}
        animate={
          prefersReduced
            ? undefined
            : {
                opacity: [0.28, 0.46, 0.28],
                scale: [1, 0.94, 1],
                x: [0, -16, 0],
                y: [0, 14, 0],
              }
        }
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        className="absolute top-12 end-[-6%] h-[360px] w-[460px] rounded-full bg-radial from-indigo-500/10 via-blue-500/5 to-transparent dark:from-indigo-500/14 dark:via-blue-500/6 blur-3xl"
      />
    </div>
  );
};

export interface RevealOnScrollProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  immediate?: boolean;
}

/**
 * GPU-composited fade + directional elevation reveal for sections and cards.
 */
export const RevealOnScroll: React.FC<RevealOnScrollProps> = ({
  children,
  className = '',
  delay = 0,
  y = 18,
  immediate = false,
}) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay, ease: MOTION_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.46, delay, ease: MOTION_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface StaggerGroupProps {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
  immediate?: boolean;
}

/**
 * Coordinates staggered entrance choreography across bento grids, metric bars, and lists.
 */
export const StaggerGroup: React.FC<StaggerGroupProps> = ({
  children,
  className = '',
  staggerDelay = 0.055,
  immediate = false,
}) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: staggerDelay,
      },
    },
  };

  if (immediate) {
    return (
      <motion.div initial="hidden" animate="visible" variants={variants} className={className}>
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.05 }}
      variants={variants}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const StaggerItem: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 16 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.42, ease: MOTION_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface SplitTextRevealProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
  className?: string;
  immediate?: boolean;
  delay?: number;
  stagger?: number;
}

/**
 * Word-masked kinetic typography reveal. Preserves connected Arabic ligatures within words
 * while animating each word smoothly up from behind an overflow clip.
 */
export const SplitTextReveal: React.FC<SplitTextRevealProps> = ({
  text,
  as = 'h1',
  className = '',
  immediate = false,
  delay = 0.04,
  stagger = 0.032,
}) => {
  const prefersReduced = useReducedMotion();
  const words = text.split(/\s+/).filter(Boolean);
  const Tag = as;

  if (prefersReduced || words.length === 0) {
    return <Tag className={className}>{text}</Tag>;
  }

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: delay,
        staggerChildren: stagger,
      },
    },
  };

  const wordVariants = {
    hidden: { opacity: 0, y: '65%' },
    visible: {
      opacity: 1,
      y: '0%',
      transition: { duration: 0.42, ease: MOTION_EASE },
    },
  };

  return (
    <Tag className={className} aria-label={text}>
      <motion.span
        initial="hidden"
        {...(immediate ? { animate: 'visible' } : { whileInView: 'visible', viewport: { once: true, amount: 0.2 } })}
        variants={containerVariants}
        className="inline"
      >
        {words.map((word, idx) => (
          <React.Fragment key={`${word}-${idx}`}>
            <span className="inline-block overflow-hidden align-bottom">
              <motion.span variants={wordVariants} className="inline-block">
                {word}
              </motion.span>
            </span>
            {idx < words.length - 1 ? ' ' : null}
          </React.Fragment>
        ))}
      </motion.span>
    </Tag>
  );
};

export interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  hoverLift?: boolean;
}

/**
 * Interactive pointer-tracking spotlight card with zero React state re-renders on mouse move.
 */
export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  className = '',
  spotlightColor = 'rgba(37, 99, 235, 0.11)',
  hoverLift = true,
  onClick,
  ...rest
}) => {
  const prefersReduced = useReducedMotion();
  const mouseX = useMotionValue(-999);
  const mouseY = useMotionValue(-999);
  const opacity = useMotionValue(0);

  const spotlightBg = useMotionTemplate`radial-gradient(380px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}, transparent 75%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
    opacity.set(1);
    rest.onMouseMove?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    opacity.set(0);
    rest.onMouseLeave?.(e);
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      whileHover={prefersReduced || !hoverLift ? undefined : { y: -2 }}
      transition={{ duration: 0.2, ease: MOTION_EASE }}
      className={`group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors hover:border-blue-500/40 dark:hover:border-blue-500/40 ${className}`}
    >
      <motion.div
        aria-hidden="true"
        style={{ background: spotlightBg, opacity }}
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
};

export interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Tactile spring wrapper adding subtle cursor magnetism + tap compression around primary CTAs.
 */
export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  className = '',
  strength = 0.18,
}) => {
  const prefersReduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 320, damping: 22, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 320, damping: 22, mass: 0.4 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    if (typeof window !== 'undefined' && !window.matchMedia('(pointer: fine)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const offsetX = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const offsetY = (e.clientY - (rect.top + rect.height / 2)) * strength;
    x.set(offsetX);
    y.set(offsetY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  if (prefersReduced) {
    return <div className={`inline-block ${className}`}>{children}</div>;
  }

  return (
    <motion.div
      style={{ x: springX, y: springY }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileTap={{ scale: 0.97 }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
};

export interface AnimatedCounterProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  duration?: number;
}

/**
 * Smooth viewport-triggered tabular numeric ticker.
 */
export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  className = '',
  duration = 0.85,
}) => {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [displayValue, setDisplayValue] = useState<number>(value);

  useEffect(() => {
    if (prefersReduced) {
      setDisplayValue(value);
      return;
    }
    if (!inView) return;

    const controls = animate(0, value, {
      duration,
      ease: MOTION_EASE,
      onUpdate: (latest) => setDisplayValue(latest),
    });

    return () => controls.stop();
  }, [value, inView, duration, prefersReduced]);

  const formatted =
    decimals > 0
      ? displayValue.toFixed(decimals)
      : Math.round(displayValue).toLocaleString();

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

export interface InfiniteMarqueeProps {
  items: Array<{ id: string; label: string; tag?: string }>;
  isRtl?: boolean;
  speedSeconds?: number;
  className?: string;
}

/**
 * Seamless GPU-composited horizontal ticker with hover pause & RTL direction support.
 */
export const InfiniteMarquee: React.FC<InfiniteMarqueeProps> = ({
  items,
  isRtl = false,
  speedSeconds = 28,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();
  const [paused, setPaused] = useState(false);

  if (prefersReduced) {
    return (
      <div className={`flex flex-wrap items-center justify-center gap-3 py-3 ${className}`}>
        {items.map((item) => (
          <div
            key={item.id}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            <span>{item.label}</span>
            {item.tag && <span className="font-mono text-[10px] text-slate-500">{item.tag}</span>}
          </div>
        ))}
      </div>
    );
  }

  const renderTrack = (keyPrefix: string) => (
    <div className="flex items-center gap-3 shrink-0 pe-3">
      {items.map((item) => (
        <div
          key={`${keyPrefix}-${item.id}`}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 shadow-xs whitespace-nowrap"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-blue-600/80 dark:bg-blue-400/80" aria-hidden="true" />
          <span>{item.label}</span>
          {item.tag && (
            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">{item.tag}</span>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <div
      dir="ltr"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`relative overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] ${className}`}
    >
      <motion.div
        animate={paused ? undefined : { x: isRtl ? ['-50%', '0%'] : ['0%', '-50%'] }}
        transition={{
          duration: speedSeconds,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="flex w-max"
      >
        {renderTrack('a')}
        {renderTrack('b')}
      </motion.div>
    </div>
  );
};

/**
 * Lightweight AnimatePresence page-transition wrapper keeping route switches crisp.
 */
export const PageTransitionShell: React.FC<{
  routeKey: string;
  children: React.ReactNode;
}> = ({ routeKey, children }) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <>{children}</>;
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={routeKey}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.18, ease: MOTION_EASE }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};
