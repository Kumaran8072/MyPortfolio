import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, FileText, Github, Linkedin, Mail, MapPin } from 'lucide-react';
import type { ProfileInfo } from '../types/project';
import { copyToClipboard, getSafeHttpUrl } from '../utils/safe';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

interface HeaderProps {
  profile: ProfileInfo;
}

export function Header({ profile }: HeaderProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = async () => {
    const ok = await copyToClipboard(profile.email);
    if (!ok) {
      return;
    }
    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 2000);
  };

  const safeGithubUrl = getSafeHttpUrl(profile.githubUrl);
  const safeLinkedinUrl = getSafeHttpUrl(profile.linkedinUrl);

  return (
    <header className="w-full min-w-0">
      <motion.h1
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
        className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-[#181A19] break-words"
      >
        {profile.name}
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.05, ease: EDITORIAL_EASE }}
        className="mt-3 text-base sm:text-[17px] leading-relaxed text-[#555956] max-w-2xl text-pretty break-words"
      >
        {profile.summary}
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1, ease: EDITORIAL_EASE }}
        className="mt-6 rounded-2xl bg-[#FCFBFA]/92 backdrop-blur-md border border-[#DDD8CE] px-5 py-3.5 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-[#181A19] shadow-[0_6px_24px_rgba(24,26,25,0.03)]"
      >
        <button
          type="button"
          onClick={handleCopyEmail}
          aria-label={copied ? 'Copied' : profile.email}
          className="inline-flex items-center gap-2 font-medium text-[#181A19] hover:text-[#1E4D3B] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCFBFA]"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-[#1E4D3B] shrink-0" aria-hidden="true" />
              <span className="text-[#1E4D3B]">Copied</span>
            </>
          ) : (
            <>
              <Mail className="w-4 h-4 text-[#555956] shrink-0" aria-hidden="true" />
              <span>{profile.email}</span>
            </>
          )}
        </button>

        {safeGithubUrl && (
          <a
            href={safeGithubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[#555956] hover:text-[#1E4D3B] transition-colors duration-200 whitespace-nowrap shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCFBFA]"
          >
            <Github className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>GitHub</span>
          </a>
        )}

        {safeLinkedinUrl && (
          <a
            href={safeLinkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[#555956] hover:text-[#1E4D3B] transition-colors duration-200 whitespace-nowrap shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCFBFA]"
          >
            <Linkedin className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>LinkedIn</span>
          </a>
        )}

        <a
          href="/resume.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-[#1E4D3B] hover:text-[#15382B] transition-colors duration-200 whitespace-nowrap shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCFBFA]"
        >
          <FileText className="w-[15px] h-[15px] shrink-0" aria-hidden="true" />
          <span>Resume</span>
        </a>

        <span className="inline-flex items-center gap-1.5 text-[#555956] sm:ml-auto whitespace-nowrap shrink-0">
          <MapPin className="w-[15px] h-[15px] text-[#828682] shrink-0" aria-hidden="true" />
          <span>Chennai, India</span>
        </span>
      </motion.div>
    </header>
  );
}
