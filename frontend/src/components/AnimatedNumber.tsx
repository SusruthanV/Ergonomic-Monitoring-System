import { useEffect, useRef, useState } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  pulseOnComplete?: boolean;
}

export default function AnimatedNumber({
  value,
  decimals = 0,
  duration = 1.5,
  prefix = '',
  suffix = '',
  className = '',
  pulseOnComplete = true,
}: AnimatedNumberProps) {
  const spring = useSpring(0, { duration: duration * 1000, bounce: 0 });
  const display = useTransform(spring, (current) => {
    if (decimals > 0) {
      return `${prefix}${current.toFixed(decimals)}${suffix}`;
    }
    return `${prefix}${Math.round(current)}${suffix}`;
  });
  const [hasCompleted, setHasCompleted] = useState(false);

  useEffect(() => {
    spring.set(value);
    const timeout = setTimeout(() => setHasCompleted(true), duration * 1000);
    return () => clearTimeout(timeout);
  }, [value, spring, duration]);

  return (
    <motion.span
      className={`inline-block tabular-nums ${className}`}
      animate={hasCompleted && pulseOnComplete ? { scale: [1, 1.05, 1] } : {}}
      transition={{ duration: 0.3 }}
    >
      <motion.span>{display}</motion.span>
    </motion.span>
  );
}
