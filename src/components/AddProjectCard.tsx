import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

interface AddProjectCardProps {
  onClick: () => void;
  delayIndex: number;
}

export function AddProjectCard({ onClick, delayIndex }: AddProjectCardProps) {
  return (
    <motion.button
      layout
      type="button"
      onClick={onClick}
      aria-label="Add project"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2, ease: EDITORIAL_EASE } }}
      transition={{
        duration: 0.52,
        delay: (delayIndex % 2) * 0.08,
        ease: EDITORIAL_EASE,
        layout: { duration: 0.35, ease: EDITORIAL_EASE },
      }}
      whileHover={{ y: -4, transition: { duration: 0.25, ease: EDITORIAL_EASE } }}
      className="group min-h-[380px] h-full w-full rounded-2xl border-2 border-dashed border-[#CEC8BC] hover:border-[#1E4D3B] bg-[#F5F3EF]/60 hover:bg-[#FCFBFA]/80 flex items-center justify-center cursor-pointer transition-colors duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F3EF]"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E9F1EC] text-[#1E4D3B] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.08]">
        <Plus
          className="w-6 h-6 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-90"
          strokeWidth={2}
          aria-hidden="true"
        />
      </span>
    </motion.button>
  );
}
