'use client';

import React from 'react';
import { MotionConfig } from 'motion/react';
import { EASE_OUT } from '@/lib/ease';

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.24, ease: EASE_OUT }}
    >
      {children}
    </MotionConfig>
  );
}
