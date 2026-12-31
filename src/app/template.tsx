'use client';

import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { EASE_OUT } from '@/lib/ease';

/**
 * Next.js App Router template: remounts on every route change, providing
 * a calm, lightweight GPU-composited arrival transition across pages.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: reduce ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0.12 : 0.28, ease: EASE_OUT }}
      className="w-full min-w-0"
    >
      {children}
    </motion.div>
  );
}
