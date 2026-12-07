'use client';

import { motion } from 'framer-motion';

export function AnimatedLogo({
  size = 'md',
}: {
  size?: 'sm' | 'md' | 'lg';
}) {
  const dim =
    size === 'lg'
      ? 'w-20 h-20'
      : size === 'sm'
      ? 'w-8 h-8'
      : 'w-12 h-12';

  return (
    <motion.div
      initial={{ scale: 0.85, opacity: 0, rotate: -4 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      whileHover={{ scale: 1.06, rotate: 2 }}
      className={`relative ${dim} rounded-md overflow-hidden border-2 border-royal-gold shrink-0 bg-light-surface`}
    >
      <motion.img
        src="/images/wicket-royale-logo.jpg"
        alt="Wicket Royale Crest Logo"
        className="w-full h-full object-cover"
        animate={{ scale: [1, 1.03, 1] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      />
    </motion.div>
  );
}

