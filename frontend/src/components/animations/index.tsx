import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

// --- Shared Constants ---
const PAGE_TRANSITION = { duration: 0.35, ease: 'easeOut' as const };
const SECTION_TRANSITION = { duration: 0.3, ease: 'easeOut' as const };
const CARD_TRANSITION = { duration: 0.25, ease: 'easeOut' as const };
const HOVER_TRANSITION = { duration: 0.2, ease: 'easeOut' as const };

// --- Variants ---
export const pageVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { ...PAGE_TRANSITION, staggerChildren: 0.05 } 
  },
  exit: { opacity: 0, y: -10, transition: { duration: 0.25 } }
};

export const sectionVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: SECTION_TRANSITION
  }
};

export const cardVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: CARD_TRANSITION
  },
  hover: {
    y: -2,
    scale: 1.005,
    boxShadow: '0 10px 25px -5px rgba(79, 70, 229, 0.1), 0 8px 10px -6px rgba(79, 70, 229, 0.05)',
    transition: HOVER_TRANSITION
  }
};

export const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

export const listItemVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.2 } }
};

export const modalVariants = {
  hidden: { opacity: 0, scale: 0.96, y: 10 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring' as const, damping: 25, stiffness: 300 } },
  exit: { opacity: 0, scale: 0.96, y: 10, transition: { duration: 0.2 } }
};

export const drawerVariants = {
  hidden: { opacity: 0, x: '100%' },
  visible: { opacity: 1, x: 0, transition: { type: 'spring' as const, damping: 25, stiffness: 250 } },
  exit: { opacity: 0, x: '100%', transition: { duration: 0.25 } }
};

export const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.2 } }
};

// --- Components ---

export const AnimatedPage: React.FC<HTMLMotionProps<"div">> = ({ children, className, ...props }) => {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      exit="exit"
      variants={pageVariants}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
};

export const AnimatedSection: React.FC<HTMLMotionProps<"section">> = ({ children, className, ...props }) => {
  return (
    <motion.section
      variants={sectionVariants}
      className={className}
      {...props}
    >
      {children}
    </motion.section>
  );
};

export const AnimatedCard: React.FC<HTMLMotionProps<"div"> & { hoverEffect?: boolean }> = ({ children, className, hoverEffect = false, ...props }) => {
  return (
    <motion.div
      variants={cardVariants}
      whileHover={hoverEffect ? "hover" : undefined}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
};

export const AnimatedList: React.FC<HTMLMotionProps<"ul">> = ({ children, className, ...props }) => {
  return (
    <motion.ul
      initial="hidden"
      animate="visible"
      variants={listVariants}
      className={className}
      {...props}
    >
      {children}
    </motion.ul>
  );
};

export const AnimatedListItem: React.FC<HTMLMotionProps<"li">> = ({ children, className, ...props }) => {
  return (
    <motion.li
      variants={listItemVariants}
      className={className}
      {...props}
    >
      {children}
    </motion.li>
  );
};

export const AnimatedModal: React.FC<HTMLMotionProps<"div"> & { onClose?: () => void }> = ({ children, className, onClose, ...props }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        variants={backdropVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={onClose}
      />
      <motion.div
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className={`relative z-10 w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl bg-white dark:bg-gray-900 ${className}`}
        {...props}
      >
        {children}
      </motion.div>
    </div>
  );
};

export const AnimatedDrawer: React.FC<HTMLMotionProps<"div"> & { onClose?: () => void }> = ({ children, className, onClose, ...props }) => {
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <motion.div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        variants={backdropVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={onClose}
      />
      <motion.div
        variants={drawerVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className={`relative z-10 w-full max-w-md h-full shadow-2xl bg-white dark:bg-gray-900 ${className}`}
        {...props}
      >
        {children}
      </motion.div>
    </div>
  );
};
