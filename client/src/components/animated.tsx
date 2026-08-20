import { useEffect, useRef, useState, type ReactNode } from "react";

interface FadeInOnScrollProps {
  children: ReactNode;
  className?: string;
  variant?: "up" | "in" | "scale";
  delay?: number;
  amount?: number;
}

export function FadeInOnScroll({
  children,
  className = "",
  variant = "up",
  delay = 0,
  amount = 0.15,
}: FadeInOnScrollProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: amount }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [amount]);

  const base = "transition-[opacity,transform] will-change-[opacity,transform]";
  const hidden =
    variant === "in"
      ? "opacity-0"
      : variant === "scale"
      ? "opacity-0 scale-95"
      : "opacity-0 translate-y-10";
  const shown =
    variant === "in"
      ? "opacity-100"
      : variant === "scale"
      ? "opacity-100 scale-100"
      : "opacity-100 translate-y-0";

  return (
    <div
      ref={ref}
      className={`${base} ${visible ? shown : hidden} ${className}`}
      style={{
        transitionDelay: `${delay}ms`,
        transitionDuration: "900ms",
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {children}
    </div>
  );
}

interface PageLoadProps {
  children: ReactNode;
  className?: string;
}

export function PageLoad({ children, className = "" }: PageLoadProps) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setLoaded(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div
      className={`transition-[opacity,transform] ${
        loaded ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
      } ${className}`}
      style={{
        transitionDuration: "800ms",
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {children}
    </div>
  );
}

interface StaggerGridProps {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
}

export function StaggerGrid({ children, className = "", staggerDelay = 80 }: StaggerGridProps) {
  const items = Array.isArray(children) ? children : [children];
  return (
    <div className={className}>
      {items.map((child, i) => (
        <FadeInOnScroll key={i} delay={i * staggerDelay} variant="up">
          {child}
        </FadeInOnScroll>
      ))}
    </div>
  );
}

export function StaggerItem({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}

export function ScrollProgress() {
  const [progress, setProgress] = useState(0);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    const updateProgress = () => {
      if (frameRef.current !== null) return;

      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null;
        const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
        const nextProgress = scrollableHeight > 0
          ? Math.min(100, Math.max(0, (window.scrollY / scrollableHeight) * 100))
          : 0;
        setProgress(nextProgress);
      });
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);

    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, []);

  return (
    <div className="fixed inset-x-0 top-0 z-[60] h-px bg-white/10" aria-hidden="true">
      <div
        className="h-full origin-left bg-luxury-gold shadow-[0_0_12px_rgba(255,209,0,0.85)] will-change-transform"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
}
