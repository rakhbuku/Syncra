// src/app/page.tsx
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import WorkspaceAuth, {
  PENDING_KEY_STORAGE,
  SAVED_KEY_STORAGE,
} from '@/components/WorkspaceAuth';
import {
  Activity,
  Bell,
  BookOpen,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  KeyRound,
  LayoutDashboard,
  Link2,
  LogOut,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  Sparkles,
  Target,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

interface DeadlineItem {
  id: string;
  user_id?: string;
  source?: string;
  external_event_id?: string;
  course_code?: string;
  title: string;
  due_date?: string;
  due_at?: string;
  deadline?: string;
  url?: string | null;
  is_completed?: boolean;
  completed?: boolean;
  status?: string;
}

interface FeedItem {
  id: string;
  user_id?: string;
  course_code?: string;
  source?: string;
  sender?: string;
  title?: string;
  content?: string;
  created_at?: string;
}

interface CachedBriefing {
  dateKey: string;
  briefing: string;
  updatedAt: string;
}

interface BriefingStep {
  id: string;
  label: string;
  text: string;
}

interface BriefingTaskCard {
  id: string;
  number: string;
  courseCode: string | null;
  title: string;
  timeEstimate: string | null;
  emoji: string;
  notes: string[];
  steps: BriefingStep[];
}

interface ParsedBriefing {
  intro: string[];
  cards: BriefingTaskCard[];
}

interface ParsedIcsEvent {
  external_event_id: string;
  course_code: string | null;
  title: string;
  due_date: string;
  url: string | null;
}

interface StudyResource {
  id: string;
  title: string;
  courseCode: string;
  url: string;
  category: 'Notes' | 'Repo' | 'Drive' | 'Link';
  addedAt: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface UmCourseInfo {
  code: string;
  name: string;
  faculty: string;
}

type NavTab =
  | 'dashboard'
  | 'courses'
  | 'tasks'
  | 'calendar'
  | 'files'
  | 'assistant';

type TaskFilter = 'all' | 'pending' | 'overdue' | 'today' | 'completed';

const COURSE_DOT_COLORS = [
  'bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.8)]',
  'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]',
  'bg-pink-400 shadow-[0_0_8px_rgba(244,114,182,0.8)]',
  'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]',
  'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]',
];

const UM_FACULTIES = [
  'All Faculties',
  'Computing (FSKTM)',
  'Engineering',
  'Science',
  'Business & Economics',
  'Law',
  'Built Environment',
  'Arts & Social Sciences',
  'Languages & Linguistics',
  'Education',
  'Health & Medical',
  'Arts, Sports & Academies',
  'University (CITRA)',
] as const;

const UM_COURSE_CATALOG: UmCourseInfo[] = [
  // Faculty of Computer Science & Information Technology (FSKTM)
  { code: 'WIX1001', name: 'Computing Mathematics I', faculty: 'Computing (FSKTM)' },
  { code: 'WIX1002', name: 'Fundamentals of Programming', faculty: 'Computing (FSKTM)' },
  { code: 'WIX1003', name: 'Computer Systems and Organization', faculty: 'Computing (FSKTM)' },
  { code: 'WIX2001', name: 'Thinking and Communication Skills', faculty: 'Computing (FSKTM)' },
  { code: 'WIX2002', name: 'Project Management', faculty: 'Computing (FSKTM)' },
  { code: 'WIX3001', name: 'Industrial Training', faculty: 'Computing (FSKTM)' },
  { code: 'WIA1001', name: 'Information Systems', faculty: 'Computing (FSKTM)' },
  { code: 'WIA1002', name: 'Data Structure', faculty: 'Computing (FSKTM)' },
  { code: 'WIA1003', name: 'Computer System Architecture', faculty: 'Computing (FSKTM)' },
  { code: 'WIA1004', name: 'Fundamentals of Artificial Intelligence', faculty: 'Computing (FSKTM)' },
  { code: 'WIA1005', name: 'Network Technology Foundation', faculty: 'Computing (FSKTM)' },
  { code: 'WIA2001', name: 'Database', faculty: 'Computing (FSKTM)' },
  { code: 'WIA2002', name: 'Software Modelling', faculty: 'Computing (FSKTM)' },
  { code: 'WIA2003', name: 'Probability and Statistics', faculty: 'Computing (FSKTM)' },
  { code: 'WIA2004', name: 'Operating Systems', faculty: 'Computing (FSKTM)' },
  { code: 'WIA2005', name: 'Algorithm Design and Analysis', faculty: 'Computing (FSKTM)' },
  { code: 'WIA2006', name: 'Machine Learning', faculty: 'Computing (FSKTM)' },
  { code: 'WIA3001', name: 'Academic Project I', faculty: 'Computing (FSKTM)' },
  { code: 'WIA3002', name: 'Academic Project II', faculty: 'Computing (FSKTM)' },
  { code: 'WIA3003', name: 'Knowledge Representation and Reasoning', faculty: 'Computing (FSKTM)' },
  { code: 'WIA3004', name: 'Neural Networks and Deep Learning', faculty: 'Computing (FSKTM)' },
  { code: 'WIA3005', name: 'Natural Language Processing', faculty: 'Computing (FSKTM)' },
  { code: 'WIA3006', name: 'Computer Vision and Image Processing', faculty: 'Computing (FSKTM)' },
  { code: 'WIA3007', name: 'Autonomous Robotics', faculty: 'Computing (FSKTM)' },
  { code: 'WIF2001', name: 'Requirement Engineering', faculty: 'Computing (FSKTM)' },
  { code: 'WIF2002', name: 'Software Design', faculty: 'Computing (FSKTM)' },
  { code: 'WIF2003', name: 'Web Programming', faculty: 'Computing (FSKTM)' },
  { code: 'WIF3001', name: 'Software Testing', faculty: 'Computing (FSKTM)' },
  { code: 'WIF3002', name: 'Software Evolution and Maintenance', faculty: 'Computing (FSKTM)' },
  { code: 'WIC2001', name: 'Digital Design', faculty: 'Computing (FSKTM)' },
  { code: 'WIC2002', name: 'Network Security', faculty: 'Computing (FSKTM)' },
  { code: 'WIC2003', name: 'Distributed Systems', faculty: 'Computing (FSKTM)' },
  { code: 'WID2001', name: 'Knowledge Discovery in Databases', faculty: 'Computing (FSKTM)' },
  { code: 'WID3001', name: 'Big Data Analytics', faculty: 'Computing (FSKTM)' },
  { code: 'WIG2001', name: 'Digital Image Processing', faculty: 'Computing (FSKTM)' },
  { code: 'WIG2002', name: 'Computer Graphics', faculty: 'Computing (FSKTM)' },

  // Faculty of Engineering
  { code: 'KIX1001', name: 'Engineering Mathematics 1', faculty: 'Engineering' },
  { code: 'KIX1002', name: 'Engineering Mathematics 2', faculty: 'Engineering' },
  { code: 'KIX2001', name: 'Engineering Economics and Project Management', faculty: 'Engineering' },
  { code: 'KIX3001', name: 'Law, Ethics and Sustainability for Engineers', faculty: 'Engineering' },
  { code: 'KIA1001', name: 'Statics and Dynamics', faculty: 'Engineering' },
  { code: 'KIA1002', name: 'Fluid Mechanics I', faculty: 'Engineering' },
  { code: 'KIA2001', name: 'Structural Analysis I', faculty: 'Engineering' },
  { code: 'KIB1001', name: 'Circuit Analysis I', faculty: 'Engineering' },
  { code: 'KIB1002', name: 'Digital Logic Design', faculty: 'Engineering' },
  { code: 'KIB2001', name: 'Signals and Systems', faculty: 'Engineering' },
  { code: 'KIB2003', name: 'Microprocessor Systems', faculty: 'Engineering' },
  { code: 'KIC1001', name: 'Thermodynamics I', faculty: 'Engineering' },
  { code: 'KIC1002', name: 'Mechanics of Materials', faculty: 'Engineering' },
  { code: 'KIC2001', name: 'Heat Transfer', faculty: 'Engineering' },
  { code: 'KID1001', name: 'Chemical Process Principles', faculty: 'Engineering' },
  { code: 'KID2001', name: 'Chemical Reaction Engineering', faculty: 'Engineering' },
  { code: 'KIE1001', name: 'Human Anatomy and Physiology for Engineers', faculty: 'Engineering' },
  { code: 'KIE2001', name: 'Biomechanics', faculty: 'Engineering' },

  // Faculty of Science
  { code: 'SIX1001', name: 'Introduction to Science and Technology Studies', faculty: 'Science' },
  { code: 'SIX1002', name: 'Ethics and Safety in Science', faculty: 'Science' },
  { code: 'SIA1001', name: 'Calculus I', faculty: 'Science' },
  { code: 'SIA1002', name: 'Linear Algebra', faculty: 'Science' },
  { code: 'SIA2001', name: 'Differential Equations', faculty: 'Science' },
  { code: 'SIA2003', name: 'Probability and Mathematical Statistics', faculty: 'Science' },
  { code: 'SIB1001', name: 'Mechanics and Thermal Physics', faculty: 'Science' },
  { code: 'SIB1002', name: 'Electromagnetism and Optics', faculty: 'Science' },
  { code: 'SIB2001', name: 'Quantum Mechanics I', faculty: 'Science' },
  { code: 'SIC1001', name: 'Principles of Chemistry', faculty: 'Science' },
  { code: 'SIC1002', name: 'Organic Chemistry I', faculty: 'Science' },
  { code: 'SIC2001', name: 'Physical Chemistry I', faculty: 'Science' },
  { code: 'SID1001', name: 'Cell Biology', faculty: 'Science' },
  { code: 'SID1002', name: 'Genetics and Molecular Biology', faculty: 'Science' },
  { code: 'SIE1001', name: 'Physical Geology', faculty: 'Science' },
  { code: 'SIH1001', name: 'Principles of Biochemistry', faculty: 'Science' },
  { code: 'SIM1001', name: 'Introduction to Actuarial Mathematics', faculty: 'Science' },

  // Faculty of Business and Economics (FPE)
  { code: 'CIX1001', name: 'Principles of Microeconomics', faculty: 'Business & Economics' },
  { code: 'CIX1002', name: 'Principles of Macroeconomics', faculty: 'Business & Economics' },
  { code: 'CIX1003', name: 'Business Statistics', faculty: 'Business & Economics' },
  { code: 'CIX2001', name: 'Financial Management', faculty: 'Business & Economics' },
  { code: 'CIX2007', name: 'Commercial Law', faculty: 'Business & Economics' },
  { code: 'CIA1001', name: 'Introductory Accounting', faculty: 'Business & Economics' },
  { code: 'CIA1002', name: 'Financial Accounting and Reporting I', faculty: 'Business & Economics' },
  { code: 'CIA2001', name: 'Management Accounting', faculty: 'Business & Economics' },
  { code: 'CIA2008', name: 'Company Law', faculty: 'Business & Economics' },
  { code: 'CIB1001', name: 'Principles of Management', faculty: 'Business & Economics' },
  { code: 'CIB1002', name: 'Human Resource Management', faculty: 'Business & Economics' },
  { code: 'CIB2001', name: 'Organizational Behaviour', faculty: 'Business & Economics' },
  { code: 'CID2001', name: 'Operations Management', faculty: 'Business & Economics' },
  { code: 'CID2002', name: 'E-Commerce', faculty: 'Business & Economics' },
  { code: 'CIF1001', name: 'Principles of Marketing', faculty: 'Business & Economics' },
  { code: 'CIF2004', name: 'Digital Marketing', faculty: 'Business & Economics' },

  // Faculty of Law
  { code: 'LIA1001', name: 'Malaysian Legal System', faculty: 'Law' },
  { code: 'LIA1002', name: 'Law of Contract I', faculty: 'Law' },
  { code: 'LIA1003', name: 'Constitutional Law I', faculty: 'Law' },
  { code: 'LIA1004', name: 'Law of Torts I', faculty: 'Law' },
  { code: 'LIA2001', name: 'Criminal Law I', faculty: 'Law' },
  { code: 'LIA2002', name: 'Land Law I', faculty: 'Law' },
  { code: 'LIA3001', name: 'Equity and Trusts I', faculty: 'Law' },
  { code: 'LIA3002', name: 'Public International Law', faculty: 'Law' },

  // Faculty of Built Environment
  { code: 'BIA1001', name: 'Architectural Design Studio I', faculty: 'Built Environment' },
  { code: 'BIA1002', name: 'History and Theory of Architecture', faculty: 'Built Environment' },
  { code: 'BIB1001', name: 'Construction Technology I', faculty: 'Built Environment' },
  { code: 'BIC1001', name: 'Measurement of Building Works I', faculty: 'Built Environment' },
  { code: 'BID1001', name: 'Principles of Real Estate', faculty: 'Built Environment' },
  { code: 'BIE1001', name: 'Introduction to Urban and Regional Planning', faculty: 'Built Environment' },

  // Faculty of Arts & Social Sciences (FSSS)
  { code: 'AIA1001', name: 'Introduction to Anthropology and Sociology', faculty: 'Arts & Social Sciences' },
  { code: 'AIB1001', name: 'Introduction to International Relations', faculty: 'Arts & Social Sciences' },
  { code: 'AIC1001', name: 'Introduction to Media and Communication', faculty: 'Arts & Social Sciences' },
  { code: 'AID1001', name: 'Principles of Geography', faculty: 'Arts & Social Sciences' },
  { code: 'AIE1001', name: 'Introduction to Southeast Asian Studies', faculty: 'Arts & Social Sciences' },
  { code: 'AIF1001', name: 'Introduction to East Asian Studies', faculty: 'Arts & Social Sciences' },
  { code: 'AIG1001', name: 'History of Malaysia', faculty: 'Arts & Social Sciences' },
  { code: 'AIH1001', name: 'Introduction to English Literature', faculty: 'Arts & Social Sciences' },
  { code: 'AII1001', name: 'Introduction to Social Administration', faculty: 'Arts & Social Sciences' },
  { code: 'AIJ1001', name: 'Introduction to Environmental Studies', faculty: 'Arts & Social Sciences' },

  // Faculty of Languages & Linguistics (FBL)
  { code: 'TIA1001', name: 'Introduction to Linguistics', faculty: 'Languages & Linguistics' },
  { code: 'TIA1002', name: 'Phonetics and Phonology', faculty: 'Languages & Linguistics' },
  { code: 'TIB1001', name: 'Modern Chinese I', faculty: 'Languages & Linguistics' },
  { code: 'TIC1001', name: 'Modern Arabic I', faculty: 'Languages & Linguistics' },
  { code: 'TID1001', name: 'Japanese Language I', faculty: 'Languages & Linguistics' },
  { code: 'TIE1001', name: 'French Language I', faculty: 'Languages & Linguistics' },
  { code: 'TIF1001', name: 'German Language I', faculty: 'Languages & Linguistics' },
  { code: 'TIG1001', name: 'Spanish Language I', faculty: 'Languages & Linguistics' },
  { code: 'TIH1001', name: 'Tamil Language I', faculty: 'Languages & Linguistics' },

  // Faculty of Education
  { code: 'PIA1001', name: 'Foundations of Education', faculty: 'Education' },
  { code: 'PIA1002', name: 'Educational Psychology', faculty: 'Education' },
  { code: 'PIB1001', name: 'Introduction to Counselling', faculty: 'Education' },
  { code: 'PIC1001', name: 'Principles of TESL', faculty: 'Education' },

  // Medicine, Pharmacy & Dentistry
  { code: 'MIX1001', name: 'Basic Medical Sciences I', faculty: 'Health & Medical' },
  { code: 'MIX1002', name: 'Human Structure and Function', faculty: 'Health & Medical' },
  { code: 'OIX1001', name: 'Pharmaceutical Chemistry I', faculty: 'Health & Medical' },
  { code: 'OIX1002', name: 'Pharmaceutics I', faculty: 'Health & Medical' },
  { code: 'DIX1001', name: 'Oral Biology and Dental Anatomy', faculty: 'Health & Medical' },

  // Creative Arts, Sports, Islamic Studies & Malay Studies
  { code: 'RIX1001', name: 'Introduction to Performing Arts', faculty: 'Arts, Sports & Academies' },
  { code: 'VIX1001', name: 'Anatomy and Physiology of Exercise', faculty: 'Arts, Sports & Academies' },
  { code: 'IIX1001', name: 'Introduction to Islamic Jurisprudence (Usul Fiqh)', faculty: 'Arts, Sports & Academies' },
  { code: 'JIX1001', name: 'Introduction to Malay Studies', faculty: 'Arts, Sports & Academies' },

  // University Courses (CITRA)
  { code: 'GIG1003', name: 'Basic Entrepreneurship Enculturation', faculty: 'University (CITRA)' },
  { code: 'GIG1004', name: 'Information Literacy', faculty: 'University (CITRA)' },
  { code: 'GIG1005', name: 'Social Engagement', faculty: 'University (CITRA)' },
  { code: 'GIG1012', name: 'Philosophy and Current Issues (FIS)', faculty: 'University (CITRA)' },
  { code: 'GIG1013', name: 'Appreciation of Ethics and Civilisations', faculty: 'University (CITRA)' },
  { code: 'GKS1001', name: 'Volunteerism', faculty: 'University (CITRA)' },
  { code: 'GLT1017', name: 'Effective Oral Communication', faculty: 'University (CITRA)' },
  { code: 'GLT1021', name: 'Proficiency in English II', faculty: 'University (CITRA)' },
  { code: 'GLT1024', name: 'Proficiency in English III', faculty: 'University (CITRA)' },
  { code: 'GLT1049', name: 'Malay Language Communication', faculty: 'University (CITRA)' },
];

const CELEBRATION_MESSAGES = [
  'Nice! +1 done ✨',
  'Crushed it! 🚀',
  'One less task! 🎉',
  'Smooth! 💜',
];

const CONFETTI_PIECES = [
  { tx: '-34px', ty: '-36px', rot: '-140deg', color: 'bg-pink-400' },
  { tx: '36px', ty: '-34px', rot: '150deg', color: 'bg-sky-400' },
  { tx: '-48px', ty: '-10px', rot: '-95deg', color: 'bg-purple-400' },
  { tx: '48px', ty: '-12px', rot: '110deg', color: 'bg-pink-300' },
  { tx: '-24px', ty: '-52px', rot: '-180deg', color: 'bg-sky-300' },
  { tx: '24px', ty: '-50px', rot: '175deg', color: 'bg-purple-300' },
  { tx: '-14px', ty: '24px', rot: '-70deg', color: 'bg-pink-400' },
  { tx: '18px', ty: '22px', rot: '85deg', color: 'bg-sky-400' },
  { tx: '0px', ty: '-58px', rot: '120deg', color: 'bg-white' },
  { tx: '-38px', ty: '14px', rot: '-125deg', color: 'bg-purple-400' },
];

function getMYTDateKey(date = new Date()): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
}

function getTimeGreeting(): string {
  const hourStr = new Date().toLocaleTimeString('en-GB', {
    hour: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kuala_Lumpur',
  });
  const hour = Number(hourStr);
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function getCourseInfo(code: string): UmCourseInfo {
  const found = UM_COURSE_CATALOG.find(
    (c) => c.code.toUpperCase() === code.toUpperCase()
  );
  return (
    found || {
      code: code.toUpperCase(),
      name: 'Universiti Malaya Course',
      faculty: 'Universiti Malaya',
    }
  );
}

function formatInlineMarkdown(text: string) {
  return text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-semibold text-sky-200">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={index} className="italic text-pink-200/90">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

function inferEmoji(text: string): string {
  const lower = text.toLowerCase();
  if (
    lower.includes('overdue') ||
    lower.includes('urgent') ||
    lower.includes('due today') ||
    lower.includes('asap')
  ) {
    return '🔥';
  }
  if (
    lower.includes('group') ||
    lower.includes('team') ||
    lower.includes('meeting') ||
    lower.includes('discussion')
  ) {
    return '👥';
  }
  if (
    lower.includes('code') ||
    lower.includes('github') ||
    lower.includes('lab') ||
    lower.includes('sql') ||
    lower.includes('program')
  ) {
    return '💻';
  }
  if (
    lower.includes('report') ||
    lower.includes('draft') ||
    lower.includes('essay') ||
    lower.includes('assignment') ||
    lower.includes('pdf')
  ) {
    return '📝';
  }
  return '📚';
}

function parseBriefingContent(rawText: string): ParsedBriefing {
  const lines = rawText.split(/\r?\n/);
  const intro: string[] = [];
  const cards: BriefingTaskCard[] = [];

  let currentCard: BriefingTaskCard | null = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const numberedMatch = trimmed.match(/^(\d+)[\.\)]\s+(.+)$/);
    if (numberedMatch) {
      if (currentCard) cards.push(currentCard);

      const number = numberedMatch[1];
      let headerRest = numberedMatch[2].replace(/\*\*/g, '').trim();

      const codeMatch = headerRest.match(/\b([A-Z]{2,5}\d{3,4}[A-Z]?)\b/i);
      const courseCode = codeMatch ? codeMatch[1].toUpperCase() : null;
      if (codeMatch) {
        headerRest = headerRest
          .replace(
            new RegExp(`\\[?${codeMatch[1]}\\]?\\s*[:\\-–—]?\\s*`, 'i'),
            ''
          )
          .trim();
      }

      const timeMatch = headerRest.match(
        /\(?\s*(~?\d+(?:\.\d+)?\s*(?:mins?|minutes?|menit|hrs?|hours?|jam))\s*\)?/i
      );
      const timeEstimate = timeMatch
        ? timeMatch[1].startsWith('~')
          ? timeMatch[1]
          : `~${timeMatch[1]}`
        : null;
      if (timeMatch) {
        headerRest = headerRest.replace(timeMatch[0], '').trim();
      }

      const emojiMatch = headerRest.match(
        /([\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}])/u
      );
      const emoji = emojiMatch ? emojiMatch[1] : inferEmoji(trimmed);
      if (emojiMatch) {
        headerRest = headerRest.replace(emojiMatch[0], '').trim();
      }

      const cleanTitle =
        headerRest.replace(/^[:\-–—\s]+|[:\-–—\s]+$/g, '') ||
        courseCode ||
        `Task ${number}`;

      currentCard = {
        id: `briefing-card-${number}-${courseCode || cleanTitle.slice(0, 12)}`,
        number,
        courseCode,
        title: cleanTitle,
        timeEstimate,
        emoji,
        notes: [],
        steps: [],
      };
      continue;
    }

    if (!currentCard) {
      intro.push(trimmed);
      continue;
    }

    const withoutLetterPrefix = trimmed.replace(/^[a-z][\.\)]\s+/i, '').trim();

    if (
      /^(langkah|steps|action items|next steps)\s*:?\s*$/i.test(
        withoutLetterPrefix
      )
    ) {
      continue;
    }

    if (/^(due|status|deadline)\s*:/i.test(withoutLetterPrefix)) {
      currentCard.notes.push(withoutLetterPrefix);
      continue;
    }

    const stepMatch = trimmed.match(/^([a-z])[\.\)]\s+(.+)$/i);
    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);

    if (stepMatch || bulletMatch) {
      const stepText = (stepMatch ? stepMatch[2] : bulletMatch![1]).trim();
      const cleanLabel = String.fromCharCode(97 + currentCard.steps.length);
      currentCard.steps.push({
        id: `${currentCard.id}-step-${cleanLabel}-${stepText.slice(0, 16)}`,
        label: cleanLabel,
        text: stepText,
      });
    } else {
      currentCard.notes.push(trimmed);
    }
  }

  if (currentCard) cards.push(currentCard);
  return { intro, cards };
}

function extractCourseCode(item: {
  course_code?: string;
  source?: string;
  title?: string;
  content?: string;
}): string | null {
  if (item.course_code) return item.course_code.toUpperCase();
  const combined = `${item.source || ''} ${item.title || ''} ${item.content || ''}`;
  const match = combined.match(/\b([A-Z]{2,5}\d{3,4}[A-Z]?)\b/i);
  return match ? match[1].toUpperCase() : null;
}

function isDone(item: DeadlineItem): boolean {
  if (typeof item.is_completed === 'boolean') return item.is_completed;
  if (typeof item.completed === 'boolean') return item.completed;
  if (typeof item.status === 'string') {
    return ['completed', 'done'].includes(item.status.toLowerCase());
  }
  return false;
}

function getDueValue(item: DeadlineItem): string {
  return item.due_date || item.due_at || item.deadline || '';
}

function formatDue(dateStr: string): string {
  if (!dateStr) return 'No due date';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;

  const d = date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kuala_Lumpur',
  });
  const t = date
    .toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kuala_Lumpur',
    })
    .replace(':', '.');

  return `Due ${d}, ${t}`;
}

function getDeadlineBadge(
  dateStr: string,
  done: boolean
): { label: string; className: string } | null {
  if (done || !dateStr) return null;
  const due = new Date(dateStr);
  if (Number.isNaN(due.getTime())) return null;

  const now = new Date();
  const diffMs = due.getTime() - now.getTime();

  if (diffMs < 0) {
    return {
      label: 'OVERDUE',
      className: 'border-pink-500/45 bg-pink-500/20 text-pink-300',
    };
  }

  if (getMYTDateKey(due) === getMYTDateKey(now)) {
    return {
      label: 'DUE TODAY',
      className: 'border-purple-400/45 bg-purple-500/25 text-purple-200',
    };
  }

  if (diffMs <= 48 * 60 * 60 * 1000) {
    return {
      label: 'SOON',
      className: 'border-sky-400/40 bg-sky-500/15 text-sky-300',
    };
  }

  return null;
}

function isAttendanceItem(title?: string): boolean {
  if (!title) return false;
  return /\b(attendance|presensi|absensi)\b/i.test(title);
}

function parseIcsDate(raw: string): string | null {
  const clean = raw.trim().replace(/^.*:/, '');
  const dtMatch = clean.match(
    /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/
  );
  if (dtMatch) {
    const [, y, m, d, hh, mm, ss, z] = dtMatch;
    if (z === 'Z') {
      return new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}Z`).toISOString();
    }
    return new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}+08:00`).toISOString();
  }

  const dateOnly = clean.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (dateOnly) {
    const [, y, m, d] = dateOnly;
    return new Date(`${y}-${m}-${d}T23:59:00+08:00`).toISOString();
  }

  const fallback = new Date(clean);
  return Number.isNaN(fallback.getTime()) ? null : fallback.toISOString();
}

function parseIcsText(icsText: string): ParsedIcsEvent[] {
  const unfolded = icsText.replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const events: ParsedIcsEvent[] = [];
  let inBlock = false;
  let uid = '';
  let summary = '';
  let categories = '';
  let description = '';
  let dtEnd = '';
  let dtStart = '';
  let due = '';
  let url = '';

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT' || line === 'BEGIN:VTODO') {
      inBlock = true;
      uid = '';
      summary = '';
      categories = '';
      description = '';
      dtEnd = '';
      dtStart = '';
      due = '';
      url = '';
      continue;
    }

    if ((line === 'END:VEVENT' || line === 'END:VTODO') && inBlock) {
      inBlock = false;
      const rawDate = due || dtEnd || dtStart;
      const isoDate = rawDate ? parseIcsDate(rawDate) : null;
      const cleanTitle = summary
        .replace(/\\,/g, ',')
        .replace(/\\;/g, ';')
        .replace(/\\n/g, ' ')
        .trim();

      if (cleanTitle && isoDate && !isAttendanceItem(cleanTitle)) {
        const combined = `${categories} ${cleanTitle} ${description}`;
        const codeMatch = combined.match(/\b([A-Z]{2,5}\d{3,4}[A-Z]?)\b/i);
        const fallbackId = `ics:${cleanTitle.toLowerCase().replace(/\s+/g, '_')}::${isoDate}`;

        events.push({
          external_event_id: uid || fallbackId,
          course_code: codeMatch ? codeMatch[1].toUpperCase() : null,
          title: cleanTitle,
          due_date: isoDate,
          url: url.trim() || null,
        });
      }
      continue;
    }

    if (!inBlock) continue;

    if (line.startsWith('UID')) {
      uid = line.replace(/^UID[^:]*:/, '').trim();
    } else if (line.startsWith('SUMMARY')) {
      summary = line.replace(/^SUMMARY[^:]*:/, '');
    } else if (line.startsWith('CATEGORIES')) {
      categories = line.replace(/^CATEGORIES[^:]*:/, '');
    } else if (line.startsWith('DESCRIPTION')) {
      description = line.replace(/^DESCRIPTION[^:]*:/, '');
    } else if (line.startsWith('DTEND')) {
      dtEnd = line.replace(/^DTEND[^:]*:/, '');
    } else if (line.startsWith('DTSTART')) {
      dtStart = line.replace(/^DTSTART[^:]*:/, '');
    } else if (line.startsWith('DUE')) {
      due = line.replace(/^DUE[^:]*:/, '');
    } else if (line.startsWith('URL')) {
      url = line.replace(/^URL[^:]*:/, '');
    }
  }

  return events;
}

function buildLocalAssistantReply(
  prompt: string,
  activeDeadlines: DeadlineItem[],
  completedCount: number,
  enrolledCourses: string[]
): string {
  const lower = prompt.toLowerCase();
  const now = new Date();
  const overdue = activeDeadlines.filter((d) => {
    const dt = new Date(getDueValue(d));
    return !Number.isNaN(dt.getTime()) && dt < now;
  });
  const upcoming = activeDeadlines.filter((d) => {
    const dt = new Date(getDueValue(d));
    return Number.isNaN(dt.getTime()) || dt >= now;
  });

  if (activeDeadlines.length === 0) {
    return `You're completely clear right now—**0 pending deadlines** and **${completedCount} completed** tasks! Use a 25-minute Focus session to review lecture slides for ${enrolledCourses[0] || 'your UM courses'}.`;
  }

  if (lower.includes('workload') || lower.includes('course')) {
    const counts = new Map<string, number>();
    activeDeadlines.forEach((d) => {
      const code = extractCourseCode(d) || 'General';
      counts.set(code, (counts.get(code) || 0) + 1);
    });
    const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    const lines = sorted.map(
      ([code, count], i) =>
        `${i + 1}. **${code}** (${getCourseInfo(code).name}) — **${count} pending task${count > 1 ? 's' : ''}**`
    );
    return `Here is your current workload breakdown across **${sorted.length} subject${sorted.length > 1 ? 's' : ''}**:\n\n${lines.join('\n')}\n\nFocus on **${sorted[0][0]}** first since it carries the heaviest queue.`;
  }

  if (lower.includes('pomodoro') || lower.includes('25')) {
    const topTasks = [...overdue, ...upcoming].slice(0, 3);
    const blocks = topTasks.map((t, i) => {
      const code = extractCourseCode(t);
      return `${i + 1}. **Session ${i + 1} (25m + 5m break):** ${code ? `[${code}] ` : ''}${t.title} — outline deliverables & complete the core section.`;
    });
    return `Here is a focused **90-minute Pomodoro sprint** built around your highest-priority UM Spectrum tasks:\n\n${blocks.join('\n')}\n\nHead to the **Dashboard** timer and hit **Start Focus** when you're ready!`;
  }

  if (lower.includes('schedule') || lower.includes('plan') || lower.includes('3-day')) {
    const top = [...overdue, ...upcoming].slice(0, 6);
    const day1 = top.slice(0, 2);
    const day2 = top.slice(2, 4);
    const day3 = top.slice(4, 6);

    const fmt = (list: DeadlineItem[]) =>
      list.length > 0
        ? list
            .map(
              (t) =>
                `• **${extractCourseCode(t) || 'Task'}**: ${t.title} (${formatDue(getDueValue(t))})`
            )
            .join('\n')
        : '• Review notes & buffer time';

    return `Here is a balanced **3-Day Action Plan** for your **${activeDeadlines.length} active deadlines**:\n\n**Day 1 (Urgent & Overdue)**\n${fmt(day1)}\n\n**Day 2 (Next Up)**\n${fmt(day2)}\n\n**Day 3 (Ahead of Schedule)**\n${fmt(day3)}`;
  }

  const topThree = [...overdue, ...upcoming].slice(0, 3);
  const priorityLines = topThree.map((t, idx) => {
    const code = extractCourseCode(t);
    const dueStr = getDueValue(t);
    const isLate = dueStr && new Date(dueStr) < now;
    return `${idx + 1}. ${isLate ? '🔥 **OVERDUE** — ' : ''}**${code ? `${code}: ` : ''}${t.title}** (${formatDue(dueStr)})`;
  });

  return `You currently have **${activeDeadlines.length} active deadline${activeDeadlines.length > 1 ? 's' : ''}**${overdue.length > 0 ? ` (**${overdue.length} overdue**)` : ''}. Tackle these top 3 first:\n\n${priorityLines.join('\n')}\n\nOnce you knock out #1, check it off in **Tasks** to keep momentum rolling!`;
}

function HeroLaptopCatIllustration() {
  return (
    <svg
      viewBox="0 0 280 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-32 w-64 select-none drop-shadow-[0_12px_28px_rgba(168,85,247,0.28)]"
      aria-label="Sleeping cat beside Syncra laptop"
    >
      <defs>
        <linearGradient id="laptop-lid" x1="20" y1="30" x2="135" y2="115" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B2763" />
          <stop offset="100%" stopColor="#1E1538" />
        </linearGradient>
        <linearGradient id="laptop-base" x1="12" y1="112" x2="155" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6D4AFF" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <linearGradient id="hero-cat-body" x1="145" y1="55" x2="245" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E9D5FF" />
        </linearGradient>
      </defs>

      <ellipse cx="145" cy="126" rx="115" ry="9" fill="#A855F7" fillOpacity="0.22" />
      <path d="M236 28L238 34L244 36L238 38L236 44L234 38L228 36L234 34L236 28Z" fill="#E9D5FF" />
      <path d="M254 54L255.2 57.5L258.5 58.5L255.2 59.5L254 63L252.8 59.5L249.5 58.5L252.8 57.5L254 54Z" fill="#38BDF8" />
      <circle cx="96" cy="22" r="2" fill="#F472B6" fillOpacity="0.7" />

      <g transform="skewX(8)">
        <rect
          x="22"
          y="34"
          width="108"
          height="78"
          rx="10"
          fill="url(#laptop-lid)"
          stroke="#A855F7"
          strokeOpacity="0.5"
          strokeWidth="2"
        />
        <path
          d="M82 63C80.5 60 72 60 71 64.5C70 69 83 71 82 76C81 81 72 81 70.5 78"
          stroke="#E9D5FF"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
      </g>

      <rect x="28" y="112" width="126" height="8" rx="4" fill="url(#laptop-base)" />
      <rect x="195" y="108" width="66" height="12" rx="4" fill="#38BDF8" fillOpacity="0.85" />
      <rect x="200" y="96" width="58" height="12" rx="4" fill="#C084FC" fillOpacity="0.9" />

      <g>
        <path
          d="M225 106C238 106 244 114 238 119C232 123 220 120 214 116"
          stroke="#DDD6FE"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M142 118C142 92 162 78 190 78C216 78 232 93 232 114C232 117 230 118 227 118H142Z"
          fill="url(#hero-cat-body)"
        />
        <path d="M188 79C190 85 190 90 188 95" stroke="#C084FC" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M199 80C201 86 201 91 199 96" stroke="#C084FC" strokeWidth="3.5" strokeLinecap="round" />

        <circle cx="155" cy="95" r="22" fill="url(#hero-cat-body)" />
        <path d="M137 82L135 61L152 74Z" fill="#FFFFFF" />
        <path d="M139 79L138 66L149 74Z" fill="#F472B6" />
        <path d="M161 74L176 61L175 82Z" fill="#E9D5FF" />
        <path d="M163 75L173 66L172 79Z" fill="#F472B6" />

        <path d="M143 95C146 98.5 150 98.5 153 95" stroke="#6B21A8" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M158 95C161 98.5 165 98.5 168 95" stroke="#6B21A8" strokeWidth="2.4" strokeLinecap="round" />

        <ellipse cx="142" cy="101" rx="3.8" ry="2" fill="#F472B6" fillOpacity="0.55" />
        <ellipse cx="169" cy="101" rx="3.8" ry="2" fill="#F472B6" fillOpacity="0.55" />
        <circle cx="155.5" cy="100" r="2" fill="#EC4899" />

        <ellipse cx="143" cy="116" rx="7.5" ry="4.5" fill="#FFFFFF" stroke="#E9D5FF" strokeWidth="1.2" />
        <ellipse cx="161" cy="116" rx="7.5" ry="4.5" fill="#FFFFFF" stroke="#E9D5FF" strokeWidth="1.2" />
      </g>

      <text x="176" y="64" fill="#38BDF8" fontSize="14" fontWeight="700" className="font-heading animate-zzz-1">
        z
      </text>
      <text x="190" y="51" fill="#C084FC" fontSize="17" fontWeight="700" className="font-heading animate-zzz-2">
        z
      </text>
      <text x="206" y="39" fill="#F472B6" fontSize="20" fontWeight="700" className="font-heading animate-zzz-3">
        Z
      </text>
    </svg>
  );
}

function SleepingCatIllustration() {
  return (
    <svg
      viewBox="0 0 240 165"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-36 w-52 select-none drop-shadow-[0_10px_25px_rgba(168,85,247,0.22)]"
      aria-label="Cozy sleeping cat on a stack of books"
    >
      <defs>
        <linearGradient id="book-sky" x1="35" y1="122" x2="205" y2="146" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#818CF8" />
        </linearGradient>
        <linearGradient id="book-purple" x1="45" y1="102" x2="195" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
        <linearGradient id="book-pink" x1="55" y1="84" x2="185" y2="102" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F472B6" />
          <stop offset="100%" stopColor="#C084FC" />
        </linearGradient>
        <linearGradient id="cat-fur" x1="85" y1="36" x2="160" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#E9D5FF" />
        </linearGradient>
      </defs>

      <ellipse cx="122" cy="149" rx="84" ry="8" fill="#A855F7" fillOpacity="0.18" />

      <rect x="38" y="122" width="166" height="22" rx="7" fill="url(#book-sky)" />
      <rect x="48" y="126" width="148" height="14" rx="4" fill="#F8FAFC" fillOpacity="0.92" />
      <line x1="56" y1="131" x2="186" y2="131" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="56" y1="135" x2="178" y2="135" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />

      <rect x="48" y="102" width="148" height="20" rx="6.5" fill="url(#book-purple)" />
      <rect x="56" y="106" width="132" height="12" rx="3.5" fill="#FDF4FF" fillOpacity="0.92" />
      <line x1="64" y1="112" x2="176" y2="112" stroke="#E9D5FF" strokeWidth="1.5" strokeLinecap="round" />

      <rect x="58" y="84" width="128" height="18" rx="6" fill="url(#book-pink)" />
      <rect x="66" y="87.5" width="112" height="11" rx="3" fill="#FFF1F2" fillOpacity="0.95" />
      <path d="M156 84V109L161 105L166 109V84H156Z" fill="#38BDF8" />

      <g>
        <path
          d="M29 124H41C43.5 124 45.5 126 45.5 128.5V134.5C45.5 137 43.5 139 41 139H29"
          stroke="#F472B6"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <rect x="13" y="119" width="21" height="25" rx="5" fill="#1E1635" stroke="#C084FC" strokeWidth="2" />
        <path d="M18 112C18 109 21 109 21 106" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" className="animate-steam" />
        <path d="M25 113C25 110 28 110 28 107" stroke="#F472B6" strokeWidth="2" strokeLinecap="round" className="animate-steam" />
      </g>

      <g>
        <path
          d="M158 77C170 77 176 84 172 91C169 96 160 95 154 91"
          stroke="#DDD6FE"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M84 84C84 64 102 54 126 54C149 54 164 65 164 81C164 83.2 162.2 84 160 84H84Z"
          fill="url(#cat-fur)"
        />
        <path d="M126 55C128 60 128 64 126 68" stroke="#C084FC" strokeWidth="3" strokeLinecap="round" />
        <path d="M136 56C138 61 138 65 136 69" stroke="#C084FC" strokeWidth="3" strokeLinecap="round" />
        <circle cx="96" cy="65" r="19" fill="url(#cat-fur)" />
        <path d="M80 54L78 36L93 47Z" fill="#F8FAFC" />
        <path d="M82 51L81 40L90 47Z" fill="#F472B6" />
        <path d="M101 47L114 36L113 54Z" fill="#E9D5FF" />
        <path d="M103 48L111 40L110 51Z" fill="#F472B6" />
        <path d="M86 65C88 68 92 68 94 65" stroke="#6B21A8" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M99 65C101 68 105 68 107 65" stroke="#6B21A8" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="85" cy="70" rx="3.2" ry="1.8" fill="#F472B6" fillOpacity="0.55" />
        <ellipse cx="108" cy="70" rx="3.2" ry="1.8" fill="#F472B6" fillOpacity="0.55" />
        <circle cx="96.5" cy="69" r="1.8" fill="#EC4899" />
        <ellipse cx="86" cy="82" rx="6.5" ry="4" fill="#FFFFFF" stroke="#E9D5FF" strokeWidth="1.2" />
        <ellipse cx="102" cy="82" rx="6.5" ry="4" fill="#FFFFFF" stroke="#E9D5FF" strokeWidth="1.2" />
      </g>

      <text x="119" y="40" fill="#38BDF8" fontSize="13" fontWeight="700" className="font-heading animate-zzz-1">
        z
      </text>
      <text x="131" y="29" fill="#C084FC" fontSize="16" fontWeight="700" className="font-heading animate-zzz-2">
        z
      </text>
      <text x="145" y="19" fill="#F472B6" fontSize="19" fontWeight="700" className="font-heading animate-zzz-3">
        Z
      </text>
    </svg>
  );
}

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [pendingKeyAck, setPendingKeyAck] = useState(false);
  const [savedWorkspaceKey, setSavedWorkspaceKey] = useState<string | null>(
    null
  );
  const [copiedSidebarKey, setCopiedSidebarKey] = useState(false);

  const [activeNav, setActiveNav] = useState<NavTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);

  const [calendarUrl, setCalendarUrl] = useState(
    'https://spectrum.um.edu.my/calendar/export_execute.php'
  );
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncLabel, setLastSyncLabel] = useState<string>('Ready to sync');

  const [briefing, setBriefing] = useState<string | null>(null);
  const [briefingUpdatedAt, setBriefingUpdatedAt] = useState<string | null>(
    null
  );
  const [generating, setGenerating] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>(
    {}
  );
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);
  const [showCompleted, setShowCompleted] = useState(false);
  const [celebratingId, setCelebratingId] = useState<string | null>(null);
  const [celebrationText, setCelebrationText] = useState<string>(
    CELEBRATION_MESSAGES[0]
  );

  // Tasks Tab State
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('all');
  const [taskCourseFilter, setTaskCourseFilter] = useState<string>('ALL');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCourse, setNewTaskCourse] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');
  const [newTaskUrl, setNewTaskUrl] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  // Courses Tab State
  const [coursesTabInput, setCoursesTabInput] = useState('');
  const [selectedFaculty, setSelectedFaculty] =
    useState<string>('All Faculties');
  const [activeCourseDetail, setActiveCourseDetail] = useState<string | null>(
    null
  );

  // Calendar Tab State
  const [calendarMonthOffset, setCalendarMonthOffset] = useState(0);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(() =>
    getMYTDateKey()
  );

  // Files & Resources Tab State
  const [studyResources, setStudyResources] = useState<StudyResource[]>([]);
  const [resTitle, setResTitle] = useState('');
  const [resCourse, setResCourse] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resCategory, setResCategory] =
    useState<StudyResource['category']>('Notes');

  // AI Assistant Tab State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [enrolledCourses, setEnrolledCourses] = useState<string[]>([]);
  const [showSidebarAddCourse, setShowSidebarAddCourse] = useState(false);
  const [newCourseInput, setNewCourseInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [savingCourse, setSavingCourse] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<string>('ALL');

  const [weekOffset, setWeekOffset] = useState(0);

  const [focusMinutes, setFocusMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const autoCheckedRef = useRef(false);

  // Monitor Supabase Auth Session
  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      try {
        setPendingKeyAck(!!sessionStorage.getItem(PENDING_KEY_STORAGE));
        setSavedWorkspaceKey(localStorage.getItem(SAVED_KEY_STORAGE));
      } catch {
        // Ignore storage errors
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (mounted) {
        setUser(session?.user ?? null);
        setAuthLoading(false);
      }
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      try {
        setPendingKeyAck(!!sessionStorage.getItem(PENDING_KEY_STORAGE));
        setSavedWorkspaceKey(localStorage.getItem(SAVED_KEY_STORAGE));
      } catch {
        // Ignore storage errors
      }
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const effectiveWorkspaceKey = user
    ? String(user.user_metadata?.workspace_key || '').trim() ||
      savedWorkspaceKey ||
      String(user.email || '').split('@')[0] ||
      ''
    : '';

  useEffect(() => {
    if (!user || !effectiveWorkspaceKey) return;
    try {
      if (localStorage.getItem(SAVED_KEY_STORAGE) !== effectiveWorkspaceKey) {
        localStorage.setItem(SAVED_KEY_STORAGE, effectiveWorkspaceKey);
        setSavedWorkspaceKey(effectiveWorkspaceKey);
      }
    } catch {
      // Ignore storage errors
    }
    if (user.user_metadata?.workspace_key !== effectiveWorkspaceKey) {
      supabase.auth.updateUser({
        data: { workspace_key: effectiveWorkspaceKey },
      });
    }
  }, [user, effectiveWorkspaceKey]);

  // Load per-user saved study resources
  useEffect(() => {
    if (!user) return;
    try {
      const raw = localStorage.getItem(`syncra_resources_${user.id}`);
      if (raw) {
        setStudyResources(JSON.parse(raw) as StudyResource[]);
      } else {
        setStudyResources([]);
      }
    } catch {
      setStudyResources([]);
    }
  }, [user]);

  const saveResources = (next: StudyResource[]) => {
    setStudyResources(next);
    if (!user) return;
    try {
      localStorage.setItem(`syncra_resources_${user.id}`, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setDeadlines([]);
    setFeedItems([]);
    setEnrolledCourses([]);
    setBriefing(null);
    setBriefingUpdatedAt(null);
    setChatMessages([]);
    autoCheckedRef.current = false;
  };

  const handleCopySidebarKey = async () => {
    if (!effectiveWorkspaceKey) return;
    await navigator.clipboard.writeText(effectiveWorkspaceKey);
    setCopiedSidebarKey(true);
    setTimeout(() => setCopiedSidebarKey(false), 2000);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchDropdownOpen(true);
      } else if (e.key === 'Escape') {
        setSearchDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    if (!focusRunning) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          return focusMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [focusRunning, focusMinutes]);

  const handleSelectFocusDuration = (mins: number) => {
    setFocusMinutes(mins);
    setFocusRunning(false);
    setSecondsLeft(mins * 60);
  };

  const formattedTimer = useMemo(() => {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [secondsLeft]);

  const parsedBriefing = useMemo(
    () => (briefing ? parseBriefingContent(briefing) : null),
    [briefing]
  );

  const briefingCacheKey = user
    ? `syncra_daily_briefing_${user.id}`
    : 'syncra_daily_briefing_anon';
  const briefingStepsKey = user
    ? `syncra_briefing_steps_${user.id}`
    : 'syncra_briefing_steps_anon';

  useEffect(() => {
    if (!user) return;
    try {
      const rawSteps = localStorage.getItem(briefingStepsKey);
      if (rawSteps) {
        const parsed = JSON.parse(rawSteps) as {
          dateKey: string;
          steps: Record<string, boolean>;
        };
        if (parsed.dateKey === getMYTDateKey() && parsed.steps) {
          setCheckedSteps(parsed.steps);
          return;
        }
      }
      setCheckedSteps({});
    } catch {
      // Ignore storage errors
    }
  }, [user, briefingStepsKey]);

  const toggleBriefingStep = (stepId: string) => {
    setCheckedSteps((prev) => {
      const next = { ...prev, [stepId]: !prev[stepId] };
      try {
        localStorage.setItem(
          briefingStepsKey,
          JSON.stringify({ dateKey: getMYTDateKey(), steps: next })
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const toggleAccordionCard = (cardId: string) => {
    setExpandedCards((prev) => {
      const isCurrentlyOpen = prev[cardId] ?? true;
      return { ...prev, [cardId]: !isCurrentlyOpen };
    });
  };

  const handleGenerate = useCallback(async () => {
    setGenerating(true);
    setBriefingError(null);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const res = await fetch('/api/ai/briefing', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session?.access_token || ''}`,
        },
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate briefing');
      }

      const nowIso = new Date().toISOString();
      setBriefing(data.briefing);
      setBriefingUpdatedAt(nowIso);
      setExpandedCards({});

      try {
        const cachePayload: CachedBriefing = {
          dateKey: getMYTDateKey(),
          briefing: data.briefing,
          updatedAt: nowIso,
        };
        localStorage.setItem(briefingCacheKey, JSON.stringify(cachePayload));
      } catch {
        // Ignore storage quota errors
      }
    } catch (err: unknown) {
      setBriefingError(
        err instanceof Error ? err.message : 'Server error occurred'
      );
    } finally {
      setGenerating(false);
    }
  }, [briefingCacheKey]);

  const loadData = useCallback(async () => {
    const [
      { data: d, error: dErr },
      { data: f },
      { data: c, error: cErr },
    ] = await Promise.all([
      supabase.from('deadlines').select('*'),
      supabase.from('feed_items').select('*'),
      supabase
        .from('enrolled_courses')
        .select('code')
        .order('created_at', { ascending: true }),
    ]);

    if (dErr) {
      setBriefingError(`Supabase error: ${dErr.message}`);
    } else if (cErr) {
      setBriefingError(`Supabase enrolled_courses error: ${cErr.message}`);
    }

    const sortedDeadlines = d
      ? [...(d as DeadlineItem[])].sort((a, b) =>
          getDueValue(a).localeCompare(getDueValue(b))
        )
      : [];
    if (d) setDeadlines(sortedDeadlines);

    if (f) {
      const sortedFeed = [...(f as FeedItem[])]
        .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
        .slice(0, 40);
      setFeedItems(sortedFeed);
    }

    if (c) {
      const codes = c
        .map((row: { code: string }) => String(row.code).toUpperCase().trim())
        .filter(Boolean);
      setEnrolledCourses(codes);
    }

    return sortedDeadlines;
  }, []);

  useEffect(() => {
    if (!user || pendingKeyAck) return;
    let isMounted = true;

    const initDashboard = async () => {
      let hasTodayBriefing = false;
      try {
        const rawCache = localStorage.getItem(briefingCacheKey);
        if (rawCache) {
          const parsed = JSON.parse(rawCache) as CachedBriefing;
          if (parsed.dateKey === getMYTDateKey() && parsed.briefing) {
            setBriefing(parsed.briefing);
            setBriefingUpdatedAt(parsed.updatedAt);
            hasTodayBriefing = true;
          }
        }
      } catch {
        // Ignore invalid JSON cache
      }

      const loadedDeadlines = await loadData();
      const nonAttendanceDeadlines = loadedDeadlines.filter(
        (d) => !isAttendanceItem(d.title)
      );

      if (
        isMounted &&
        !autoCheckedRef.current &&
        !hasTodayBriefing &&
        nonAttendanceDeadlines.length > 0
      ) {
        autoCheckedRef.current = true;
        await handleGenerate();
      }
    };

    initDashboard();
    return () => {
      isMounted = false;
    };
  }, [user, pendingKeyAck, briefingCacheKey, loadData, handleGenerate]);

  const addCourseCode = async (rawCode: string) => {
    if (!user) return;
    const normalized = rawCode.toUpperCase().replace(/\s+/g, '').trim();
    if (!normalized) return;

    if (enrolledCourses.includes(normalized)) {
      setNewCourseInput('');
      setCoursesTabInput('');
      setShowSuggestions(false);
      setShowSidebarAddCourse(false);
      return;
    }

    setSavingCourse(true);
    setBriefingError(null);
    try {
      const { error } = await supabase
        .from('enrolled_courses')
        .upsert([{ user_id: user.id, code: normalized }], {
          onConflict: 'user_id,code',
          ignoreDuplicates: true,
        });

      if (error) {
        setBriefingError(`Failed to add course: ${error.message}`);
        return;
      }

      setEnrolledCourses((prev) =>
        prev.includes(normalized) ? prev : [...prev, normalized]
      );
      setNewCourseInput('');
      setCoursesTabInput('');
      setShowSuggestions(false);
      setShowSidebarAddCourse(false);
    } finally {
      setSavingCourse(false);
    }
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    await addCourseCode(newCourseInput);
  };

  const handleImportFromDeadlines = async () => {
    if (!user) return;
    const detected = new Set<string>();
    deadlines.forEach((d) => {
      const code = extractCourseCode(d);
      if (code) detected.add(code);
    });

    const missing = Array.from(detected).filter(
      (code) => !enrolledCourses.includes(code)
    );
    if (missing.length === 0) return;

    setSavingCourse(true);
    setBriefingError(null);
    try {
      const payload = missing.map((code) => ({ user_id: user.id, code }));
      const { error } = await supabase
        .from('enrolled_courses')
        .upsert(payload, {
          onConflict: 'user_id,code',
          ignoreDuplicates: true,
        });

      if (error) {
        setBriefingError(`Failed to import courses: ${error.message}`);
        return;
      }

      setEnrolledCourses((prev) => Array.from(new Set([...prev, ...missing])));
    } finally {
      setSavingCourse(false);
    }
  };

  const handleRemoveCourse = async (codeToRemove: string) => {
    setBriefingError(null);
    const prevCourses = enrolledCourses;
    setEnrolledCourses((prev) => prev.filter((c) => c !== codeToRemove));
    if (selectedCourse === codeToRemove) {
      setSelectedCourse('ALL');
    }
    if (activeCourseDetail === codeToRemove) {
      setActiveCourseDetail(null);
    }

    const { error } = await supabase
      .from('enrolled_courses')
      .delete()
      .eq('code', codeToRemove);

    if (error) {
      setEnrolledCourses(prevCourses);
      setBriefingError(`Failed to remove course: ${error.message}`);
    }
  };

  const unaddedDeadlineCodes = useMemo(() => {
    const detected = new Set<string>();
    deadlines.forEach((d) => {
      const code = extractCourseCode(d);
      if (code && !enrolledCourses.includes(code)) detected.add(code);
    });
    return Array.from(detected);
  }, [deadlines, enrolledCourses]);

  const filteredSuggestions = useMemo(() => {
    const query = newCourseInput.trim().toLowerCase();
    return UM_COURSE_CATALOG.filter((item) => {
      if (enrolledCourses.includes(item.code)) return false;
      if (!query) return true;
      return (
        item.code.toLowerCase().includes(query) ||
        item.name.toLowerCase().includes(query) ||
        item.faculty.toLowerCase().includes(query)
      );
    }).slice(0, 10);
  }, [newCourseInput, enrolledCourses]);

  // Global Top Search Results
  const globalSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return { courses: [], tasks: [], links: [], feed: [], total: 0 };
    }

    const courses = UM_COURSE_CATALOG.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.faculty.toLowerCase().includes(q)
    ).slice(0, 5);

    const tasks = deadlines
      .filter((d) => !isAttendanceItem(d.title))
      .filter((d) => {
        const info = d.course_code ? getCourseInfo(d.course_code).name : '';
        return `${d.course_code || ''} ${info} ${d.title}`
          .toLowerCase()
          .includes(q);
      })
      .slice(0, 5);

    const links = studyResources
      .filter((r) =>
        `${r.courseCode} ${r.title} ${r.category}`.toLowerCase().includes(q)
      )
      .slice(0, 3);

    const feed = feedItems
      .filter((f) =>
        `${extractCourseCode(f) || ''} ${f.title || ''} ${f.content || ''} ${f.source || ''}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 3);

    return {
      courses,
      tasks,
      links,
      feed,
      total: courses.length + tasks.length + links.length + feed.length,
    };
  }, [searchQuery, deadlines, studyResources, feedItems]);

  // Courses Tab Filtered Enrolled & Directory
  const filteredEnrolledCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return enrolledCourses;
    return enrolledCourses.filter((code) => {
      const info = getCourseInfo(code);
      return (
        code.toLowerCase().includes(q) ||
        info.name.toLowerCase().includes(q) ||
        info.faculty.toLowerCase().includes(q)
      );
    });
  }, [enrolledCourses, searchQuery]);

  const filteredDirectoryCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const inputQ = coursesTabInput.trim().toLowerCase();
    return UM_COURSE_CATALOG.filter((item) => {
      if (
        selectedFaculty !== 'All Faculties' &&
        item.faculty !== selectedFaculty
      ) {
        return false;
      }
      if (q) {
        const matchGlobal =
          item.code.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.faculty.toLowerCase().includes(q);
        if (!matchGlobal) return false;
      }
      if (inputQ) {
        const matchInput =
          item.code.toLowerCase().includes(inputQ) ||
          item.name.toLowerCase().includes(inputQ);
        if (!matchInput) return false;
      }
      return true;
    });
  }, [selectedFaculty, searchQuery, coursesTabInput]);

  const filteredFeed = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return feedItems.filter((item) => {
      const code = extractCourseCode(item);
      if (selectedCourse !== 'ALL' && code !== selectedCourse) {
        return false;
      }
      if (
        selectedCourse === 'ALL' &&
        enrolledCourses.length > 0 &&
        (!code || !enrolledCourses.includes(code))
      ) {
        return false;
      }
      if (q) {
        const hay =
          `${code || ''} ${item.title || ''} ${item.content || ''} ${item.sender || ''}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [feedItems, selectedCourse, enrolledCourses, searchQuery]);

  const activeDeadlines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deadlines.filter((d) => {
      if (isDone(d) || isAttendanceItem(d.title)) return false;
      if (!q) return true;
      const courseName = d.course_code ? getCourseInfo(d.course_code).name : '';
      return `${d.course_code || ''} ${courseName} ${d.title}`
        .toLowerCase()
        .includes(q);
    });
  }, [deadlines, searchQuery]);

  const completedDeadlines = useMemo(
    () => deadlines.filter((d) => isDone(d) && !isAttendanceItem(d.title)),
    [deadlines]
  );

  const overdueCount = useMemo(() => {
    const now = new Date();
    return activeDeadlines.filter((d) => {
      const dueStr = getDueValue(d);
      if (!dueStr) return false;
      const due = new Date(dueStr);
      return !Number.isNaN(due.getTime()) && due < now;
    }).length;
  }, [activeDeadlines]);

  const nextDeadlineMetric = useMemo(() => {
    if (activeDeadlines.length === 0) {
      return { value: 'All clear', sub: 'No pending deadlines' };
    }
    const now = new Date();
    const upcomingFuture = activeDeadlines
      .map((d) => new Date(getDueValue(d)))
      .filter((dt) => !Number.isNaN(dt.getTime()) && dt >= now)
      .sort((a, b) => a.getTime() - b.getTime());

    if (upcomingFuture.length === 0) {
      return {
        value: `${overdueCount} overdue`,
        sub: 'Action needed now',
      };
    }

    const diffMs = upcomingFuture[0].getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays <= 1) {
      const diffHours = Math.max(1, Math.round(diffMs / (1000 * 60 * 60)));
      return {
        value: `${diffHours} hrs`,
        sub: 'Until Next Deadline',
      };
    }
    return {
      value: `${diffDays} days`,
      sub: 'Until Next Deadline',
    };
  }, [activeDeadlines, overdueCount]);

  // Tasks Tab Filtered List
  const tasksViewItems = useMemo(() => {
    const now = new Date();
    const todayKey = getMYTDateKey(now);
    const q = searchQuery.trim().toLowerCase();

    return deadlines.filter((d) => {
      if (isAttendanceItem(d.title)) return false;
      const done = isDone(d);
      const dueStr = getDueValue(d);
      const dueDate = dueStr ? new Date(dueStr) : null;
      const isOverdue =
        !done && dueDate && !Number.isNaN(dueDate.getTime()) && dueDate < now;
      const isToday =
        !done &&
        dueDate &&
        !Number.isNaN(dueDate.getTime()) &&
        getMYTDateKey(dueDate) === todayKey;

      if (taskFilter === 'pending' && done) return false;
      if (taskFilter === 'completed' && !done) return false;
      if (taskFilter === 'overdue' && !isOverdue) return false;
      if (taskFilter === 'today' && !isToday) return false;

      if (taskCourseFilter !== 'ALL') {
        const code = extractCourseCode(d);
        if (code !== taskCourseFilter) return false;
      }

      if (q) {
        const courseName = d.course_code
          ? getCourseInfo(d.course_code).name
          : '';
        return `${d.course_code || ''} ${courseName} ${d.title}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [deadlines, taskFilter, taskCourseFilter, searchQuery]);

  // Full Monthly Calendar Grid Data
  const fullMonthCalendar = useMemo(() => {
    const now = new Date();
    const q = searchQuery.trim().toLowerCase();
    const viewDate = new Date(
      now.getFullYear(),
      now.getMonth() + calendarMonthOffset,
      1
    );
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayKey = getMYTDateKey(now);

    const byDate = new Map<string, DeadlineItem[]>();
    deadlines.forEach((d) => {
      if (isAttendanceItem(d.title)) return;
      if (q && !`${d.course_code || ''} ${d.title}`.toLowerCase().includes(q)) {
        return;
      }
      const raw = getDueValue(d);
      if (!raw) return;
      const dt = new Date(raw);
      if (Number.isNaN(dt.getTime())) return;
      const key = getMYTDateKey(dt);
      const existing = byDate.get(key) || [];
      existing.push(d);
      byDate.set(key, existing);
    });

    const cells: {
      key: string;
      dayNum: number | null;
      isToday: boolean;
      items: DeadlineItem[];
    }[] = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({
        key: `pad-start-${i}`,
        dayNum: null,
        isToday: false,
        items: [],
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(year, month, day, 12, 0, 0);
      const key = getMYTDateKey(dt);
      cells.push({
        key,
        dayNum: day,
        isToday: key === todayKey,
        items: byDate.get(key) || [],
      });
    }

    while (cells.length % 7 !== 0) {
      cells.push({
        key: `pad-end-${cells.length}`,
        dayNum: null,
        isToday: false,
        items: [],
      });
    }

    const monthLabel = viewDate.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    return {
      monthLabel,
      cells,
      selectedItems: byDate.get(selectedCalendarDate) || [],
    };
  }, [calendarMonthOffset, deadlines, selectedCalendarDate, searchQuery]);

  // Mini Calendar Week Data
  const weekDays = useMemo(() => {
    const today = new Date();
    const todayKey = getMYTDateKey(today);
    const dayOfWeek = today.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

    const monday = new Date(today);
    monday.setDate(today.getDate() + diffToMonday + weekOffset * 7);

    const deadlineDateKeys = new Set(
      activeDeadlines
        .map((d) => getDueValue(d))
        .filter(Boolean)
        .map((raw) => {
          const dt = new Date(raw);
          return Number.isNaN(dt.getTime()) ? '' : getMYTDateKey(dt);
        })
        .filter(Boolean)
    );

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const key = getMYTDateKey(d);
      days.push({
        key,
        dayShort: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dateNum: d.getDate(),
        isToday: key === todayKey,
        hasDeadline: deadlineDateKeys.has(key),
      });
    }

    const monthHeader = monday.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    return { days, monthHeader };
  }, [weekOffset, activeDeadlines]);

  const recentActivityItems = useMemo(() => {
    const items: {
      id: string;
      type: 'completed' | 'feed' | 'sync';
      text: string;
      time: string;
    }[] = [];

    completedDeadlines.slice(0, 2).forEach((d, idx) => {
      items.push({
        id: `act-done-${d.id}`,
        type: 'completed',
        text: `Completed: ${d.title}${d.course_code ? ` (${d.course_code})` : ''}`,
        time: idx === 0 ? 'Recently' : 'Earlier today',
      });
    });

    feedItems.slice(0, 2).forEach((f) => {
      const code = extractCourseCode(f);
      items.push({
        id: `act-feed-${f.id}`,
        type: 'feed',
        text: `${f.source || 'Update'}: ${f.title || 'New message'}${code ? ` (${code})` : ''}`,
        time: f.created_at
          ? new Date(f.created_at).toLocaleTimeString('en-GB', {
              hour: '2-digit',
              minute: '2-digit',
              timeZone: 'Asia/Kuala_Lumpur',
            })
          : 'Today',
      });
    });

    items.push({
      id: 'act-sync-spectrum',
      type: 'sync',
      text: 'UM Spectrum LMS connection active',
      time: lastSyncLabel,
    });

    return items.slice(0, 3);
  }, [completedDeadlines, feedItems, lastSyncLabel]);

  const filteredStudyResources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return studyResources;
    return studyResources.filter((r) =>
      `${r.courseCode} ${r.title} ${r.category}`.toLowerCase().includes(q)
    );
  }, [studyResources, searchQuery]);

  const spectrumLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deadlines
      .filter((d) => d.url && !isAttendanceItem(d.title))
      .filter((d) => {
        if (!q) return true;
        return `${d.course_code || ''} ${d.title}`.toLowerCase().includes(q);
      });
  }, [deadlines, searchQuery]);

  const openSyncModal = () => {
    setSyncError(null);
    setShowSyncModal(true);
  };

  const postToSyncEndpoint = async (init: RequestInit) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const mergedInit: RequestInit = {
      ...init,
      headers: {
        ...(init.headers || {}),
        Authorization: `Bearer ${session?.access_token || ''}`,
      },
    };

    const endpoints = [
      '/api/calendar/sync/ical',
      '/calendar/sync/ical',
      '/api/calendar/sync',
      '/api/sync',
    ];

    let res = await fetch(endpoints[0], mergedInit);
    for (let i = 1; i < endpoints.length && res.status === 404; i++) {
      res = await fetch(endpoints[i], mergedInit);
    }
    return res;
  };

  const handleSyncUrl = async () => {
    if (!calendarUrl.trim()) return;
    setSyncing(true);
    setSyncError(null);

    try {
      const res = await postToSyncEndpoint({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: calendarUrl }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || `URL sync failed (${res.status})`);
      }

      const nowTime = new Date().toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Kuala_Lumpur',
      });
      setLastSyncLabel(`Today, ${nowTime}`);
      await loadData();
      setShowSyncModal(false);
    } catch (err: unknown) {
      setSyncError(err instanceof Error ? err.message : 'URL sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const handleUploadIcs = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setSyncing(true);
    setSyncError(null);

    try {
      const icsText = await file.text();
      if (!icsText.includes('BEGIN:VCALENDAR')) {
        throw new Error('Invalid .ics file: missing BEGIN:VCALENDAR header.');
      }

      const parsedEvents = parseIcsText(icsText);
      if (parsedEvents.length === 0) {
        throw new Error('No coursework deadlines found inside this .ics file.');
      }

      const seenIds = new Set<string>();
      const seenTitleDates = new Set<string>();
      const uniqueEvents: ParsedIcsEvent[] = [];

      for (const ev of parsedEvents) {
        const titleDateKey = `${ev.title.trim().toLowerCase()}::${ev.due_date.slice(0, 10)}`;
        if (
          seenIds.has(ev.external_event_id) ||
          seenTitleDates.has(titleDateKey)
        ) {
          continue;
        }
        seenIds.add(ev.external_event_id);
        seenTitleDates.add(titleDateKey);
        uniqueEvents.push(ev);
      }

      const { data: existing } = await supabase
        .from('deadlines')
        .select('external_event_id, title, due_at, due_date');

      const existingIds = new Set(
        (existing || [])
          .map((row: { external_event_id?: string }) => row.external_event_id)
          .filter(Boolean)
      );

      const existingTitleDates = new Set(
        (existing || []).map(
          (row: { title?: string; due_at?: string; due_date?: string }) => {
            const rawDate = String(row.due_date || row.due_at || '').slice(0, 10);
            return `${String(row.title || '').trim().toLowerCase()}::${rawDate}`;
          }
        )
      );

      const freshRows = uniqueEvents
        .filter((ev) => {
          const titleDateKey = `${ev.title.trim().toLowerCase()}::${ev.due_date.slice(0, 10)}`;
          return (
            !existingIds.has(ev.external_event_id) &&
            !existingTitleDates.has(titleDateKey)
          );
        })
        .map((ev) => ({
          user_id: user.id,
          source: 'ical',
          external_event_id: ev.external_event_id,
          course_code: ev.course_code,
          title: ev.title,
          due_at: ev.due_date,
          due_date: ev.due_date,
          url: ev.url,
          is_completed: false,
        }));

      if (freshRows.length > 0) {
        const { error: insertError } = await supabase
          .from('deadlines')
          .insert(freshRows);

        if (insertError) {
          throw new Error(`Database save failed: ${insertError.message}`);
        }
      }

      const nowTime = new Date().toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Kuala_Lumpur',
      });
      setLastSyncLabel(`Today, ${nowTime}`);
      await loadData();
      setShowSyncModal(false);
    } catch (err: unknown) {
      setSyncError(err instanceof Error ? err.message : '.ics upload failed');
    } finally {
      setSyncing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleExportIcs = () => {
    const toIcsStamp = (iso: string) => {
      const dt = new Date(iso);
      if (Number.isNaN(dt.getTime())) return '20261126T120000Z';
      return dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    };

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Syncra//UM Academic Workspace//EN',
    ];

    deadlines.forEach((d) => {
      if (isAttendanceItem(d.title)) return;
      const dueIso = getDueValue(d) || new Date().toISOString();
      const stamp = toIcsStamp(dueIso);
      const summary = `${d.course_code ? `[${d.course_code}] ` : ''}${d.title}`;
      lines.push(
        'BEGIN:VEVENT',
        `UID:${d.external_event_id || d.id}@syncra.app`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${stamp}`,
        `DTEND:${stamp}`,
        `SUMMARY:${summary.replace(/[,;]/g, ' ')}`,
        ...(d.url ? [`URL:${d.url}`] : []),
        'END:VEVENT'
      );
    });

    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], {
      type: 'text/calendar;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'syncra-um-deadlines.ics';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTaskTitle.trim()) return;

    setAddingTask(true);
    setBriefingError(null);
    try {
      const dueIso = newTaskDue
        ? new Date(`${newTaskDue}:00+08:00`).toISOString()
        : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      const cleanCode = newTaskCourse.trim().toUpperCase() || null;
      const row = {
        user_id: user.id,
        source: 'manual',
        external_event_id: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        course_code: cleanCode,
        title: newTaskTitle.trim(),
        due_at: dueIso,
        due_date: dueIso,
        url: newTaskUrl.trim() || null,
        is_completed: false,
      };

      const { error } = await supabase.from('deadlines').insert([row]);
      if (error) {
        setBriefingError(`Could not create task: ${error.message}`);
        return;
      }

      setNewTaskTitle('');
      setNewTaskCourse('');
      setNewTaskDue('');
      setNewTaskUrl('');
      await loadData();
    } finally {
      setAddingTask(false);
    }
  };

  const handleDeleteTask = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDeadlines((prev) => prev.filter((d) => d.id !== id));
    await supabase.from('deadlines').delete().eq('id', id);
  };

  const toggleDeadline = async (item: DeadlineItem) => {
    const next = !isDone(item);

    if (next) {
      const randomMsg =
        CELEBRATION_MESSAGES[
          Math.floor(Math.random() * CELEBRATION_MESSAGES.length)
        ];
      setCelebrationText(randomMsg);
      setCelebratingId(item.id);

      setTimeout(() => {
        setCelebratingId((prev) => (prev === item.id ? null : prev));
      }, 1350);
    }

    setDeadlines((prev) =>
      prev.map((d) =>
        d.id === item.id
          ? {
              ...d,
              is_completed: next,
              completed: next,
              status: next ? 'completed' : 'pending',
            }
          : d
      )
    );

    const payload: Record<string, unknown> = {};
    if ('is_completed' in item) payload.is_completed = next;
    if ('completed' in item) payload.completed = next;
    if ('status' in item) payload.status = next ? 'completed' : 'pending';

    if (Object.keys(payload).length > 0) {
      await supabase.from('deadlines').update(payload).eq('id', item.id);
    }
  };

  const handleAddResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim() || !resUrl.trim()) return;
    const formattedUrl = /^https?:\/\//i.test(resUrl.trim())
      ? resUrl.trim()
      : `https://${resUrl.trim()}`;

    const newItem: StudyResource = {
      id: `res_${Date.now()}`,
      title: resTitle.trim(),
      courseCode: resCourse.trim().toUpperCase() || 'GENERAL',
      url: formattedUrl,
      category: resCategory,
      addedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
      }),
    };

    saveResources([newItem, ...studyResources]);
    setResTitle('');
    setResCourse('');
    setResUrl('');
  };

  const handleSendChat = async (customPrompt?: string) => {
    const text = (customPrompt ?? chatInput).trim();
    if (!text || chatLoading) return;

    const nowTime = new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kuala_Lumpur',
    });

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: nowTime,
    };

    setChatMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) setChatInput('');
    setChatLoading(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      let replyText = '';
      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session?.access_token || ''}`,
          },
          body: JSON.stringify({
            message: text,
            deadlines: activeDeadlines.slice(0, 20),
            courses: enrolledCourses,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.reply) replyText = data.reply;
        }
      } catch {
        // Fallback to local deadline-aware planner
      }

      if (!replyText) {
        replyText = buildLocalAssistantReply(
          text,
          activeDeadlines,
          completedDeadlines.length,
          enrolledCourses
        );
      }

      const assistantMsg: ChatMessage = {
        id: `msg_a_${Date.now()}`,
        role: 'assistant',
        content: replyText,
        timestamp: new Date().toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Kuala_Lumpur',
        }),
      };

      setChatMessages((prev) => [...prev, assistantMsg]);
    } finally {
      setChatLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090712] text-purple-200">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <RefreshCw className="h-4 w-4 animate-spin text-pink-400" />
          <span>Unlocking workspace...</span>
        </div>
      </div>
    );
  }

  if (!user || pendingKeyAck) {
    return (
      <WorkspaceAuth
        onAuthenticated={() => {
          setPendingKeyAck(false);
          loadData();
        }}
      />
    );
  }

  const displayName =
    String(user.user_metadata?.display_name || '').trim() || 'Student';
  const avatarInitial = displayName.charAt(0).toUpperCase();

  const renderDeadlineRow = (
    item: DeadlineItem,
    index: number,
    allowDeleteManual = false
  ) => {
    const done = isDone(item);
    const dueStr = getDueValue(item);
    const badge = getDeadlineBadge(dueStr, done);
    const isCelebrating = celebratingId === item.id;

    return (
      <div
        key={item.id}
        onClick={() => toggleDeadline(item)}
        style={{ animationDelay: `${Math.min(index * 45, 300)}ms` }}
        className={`animate-pop-in group relative flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-all duration-200 hover:-translate-y-0.5 ${
          done
            ? 'border-purple-500/10 bg-[#151026]/45 opacity-65 hover:opacity-100'
            : badge?.label === 'OVERDUE'
              ? 'border-pink-500/30 bg-[#181029] hover:border-pink-400/60'
              : 'border-purple-500/15 bg-[#161129]/90 hover:border-sky-400/40'
        }`}
      >
        {isCelebrating && (
          <>
            <div className="pointer-events-none absolute left-5 top-5 z-20">
              {CONFETTI_PIECES.map((piece, idx) => (
                <span
                  key={idx}
                  style={
                    {
                      '--tx': piece.tx,
                      '--ty': piece.ty,
                      '--rot': piece.rot,
                    } as CSSProperties
                  }
                  className={`animate-confetti absolute h-2 w-2 rounded-xs ${piece.color}`}
                />
              ))}
            </div>
            <div className="animate-float-up-fade pointer-events-none absolute right-3 -top-3 z-20 rounded-full bg-gradient-to-r from-pink-500 via-purple-500 to-sky-400 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-lg">
              {celebrationText}
            </div>
          </>
        )}

        <button
          type="button"
          className="shrink-0 transition-transform duration-200 group-hover:scale-110"
          aria-label="Toggle deadline"
        >
          {done ? (
            <CheckCircle2 className="animate-check-bounce h-4 w-4 text-sky-400" />
          ) : (
            <Circle className="h-4 w-4 text-sky-400/70 group-hover:text-pink-400 transition-colors" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {item.course_code && (
              <span className="shrink-0 rounded-md border border-purple-400/30 bg-purple-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-purple-200">
                {item.course_code}
              </span>
            )}
            <p
              className={`truncate text-xs font-semibold ${
                done
                  ? 'line-through text-slate-500'
                  : 'text-slate-100 group-hover:text-white'
              }`}
            >
              {item.title}
            </p>
            {item.url && (
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="shrink-0 text-sky-400 hover:text-pink-300"
                title="Open in UM Spectrum"
              >
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="text-[11px] text-purple-200/55">
              {formatDue(dueStr)}
            </span>
            <div className="flex items-center gap-1.5">
              {badge && (
                <span
                  className={`rounded px-1.5 py-0.2 font-mono text-[9px] font-semibold ${badge.className}`}
                >
                  {badge.label}
                </span>
              )}
              {allowDeleteManual && item.source === 'manual' && (
                <button
                  type="button"
                  onClick={(e) => handleDeleteTask(e, item.id)}
                  className="rounded p-0.5 text-purple-300/50 hover:text-pink-400"
                  title="Delete custom task"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const navItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'courses', label: 'Courses', icon: BookOpen },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
    { id: 'files', label: 'Files', icon: FolderOpen },
    { id: 'assistant', label: 'AI Assistant', icon: Sparkles, badge: 'Beta' },
  ];

  return (
    <div className="relative flex min-h-screen bg-[#090712] text-slate-100">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="animate-float-slow absolute -top-28 left-[22%] h-80 w-80 rounded-full bg-purple-600/15 blur-3xl" />
        <div className="animate-float-reverse absolute top-40 right-[10%] h-80 w-80 rounded-full bg-pink-500/10 blur-3xl" />
        <div className="animate-float-slow absolute bottom-10 left-[35%] h-80 w-80 rounded-full bg-sky-500/10 blur-3xl" />
      </div>

      {/* LEFT SIDEBAR (STICKY PINNED) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between overflow-y-auto border-r border-purple-500/15 bg-[#0E0B1A]/95 p-5 lg:flex [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-purple-500/20">
        <div className="space-y-6">
          <div
            onClick={() => setActiveNav('dashboard')}
            className="group flex cursor-pointer items-center gap-3 px-1"
          >
            <svg
              viewBox="0 0 54 54"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-10 w-10 shrink-0 drop-shadow-[0_6px_14px_rgba(168,85,247,0.4)] transition-transform duration-300 group-hover:scale-105"
              aria-label="Syncra Logo"
            >
              <defs>
                <linearGradient
                  id="syncra-sidebar-grad"
                  x1="6"
                  y1="8"
                  x2="48"
                  y2="50"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#F472B6" />
                  <stop offset="52%" stopColor="#A855F7" />
                  <stop offset="100%" stopColor="#38BDF8" />
                </linearGradient>
              </defs>
              <rect
                x="5"
                y="7"
                width="44"
                height="44"
                rx="14"
                fill="url(#syncra-sidebar-grad)"
              />
              <path
                d="M32.5 21.5C31 18.5 22.5 18.5 21.5 23C20.5 27.5 33.5 29.5 32.5 34.5C31.5 39.5 22.5 39.5 21 36.5"
                stroke="white"
                strokeWidth="5.2"
                strokeLinecap="round"
              />
              <path
                d="M40.5 13.5L41.4 16L43.9 16.9L41.4 17.8L40.5 20.3L39.6 17.8L37.1 16.9L39.6 16L40.5 13.5Z"
                fill="white"
              />
            </svg>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                Syncra
              </h1>
              <p className="text-[11px] text-purple-200/60">
                UM Academic Workspace
              </p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-purple-500/35 to-purple-500/15 text-white border border-purple-400/30 shadow-sm shadow-purple-500/15'
                      : 'text-purple-200/70 hover:bg-purple-500/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 ${
                        isActive ? 'text-purple-300' : 'text-purple-300/60'
                      }`}
                    />
                    {item.label}
                  </span>
                  {item.badge && (
                    <span className="rounded-md border border-purple-400/35 bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-purple-200">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="space-y-2.5 border-t border-purple-500/15 pt-5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold tracking-wide text-purple-200/55">
                Quick Access
              </span>
              {unaddedDeadlineCodes.length > 0 && (
                <button
                  type="button"
                  onClick={handleImportFromDeadlines}
                  disabled={savingCourse}
                  title={`Import ${unaddedDeadlineCodes.join(', ')}`}
                  className="text-[10px] font-medium text-sky-300 hover:text-pink-300"
                >
                  + Auto-import
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              {enrolledCourses.map((code, idx) => (
                <div
                  key={code}
                  onClick={() => {
                    setSelectedCourse((prev) => (prev === code ? 'ALL' : code));
                    setActiveNav('dashboard');
                  }}
                  className={`group flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs font-mono font-semibold transition-all ${
                    selectedCourse === code
                      ? 'border-pink-400/40 bg-purple-500/20 text-white'
                      : 'border-purple-500/15 bg-[#151026]/80 text-slate-200 hover:border-purple-400/35'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        COURSE_DOT_COLORS[idx % COURSE_DOT_COLORS.length]
                      }`}
                    />
                    {code}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveCourse(code);
                    }}
                    className="opacity-0 group-hover:opacity-100 text-purple-300/60 hover:text-pink-400 transition-opacity"
                    aria-label={`Remove ${code}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            {showSidebarAddCourse ? (
              <div className="relative pt-1">
                <form onSubmit={handleAddCourse} className="flex gap-1.5">
                  <input
                    type="text"
                    autoFocus
                    value={newCourseInput}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() =>
                      setTimeout(() => setShowSuggestions(false), 180)
                    }
                    onChange={(e) => {
                      setNewCourseInput(e.target.value);
                      setShowSuggestions(true);
                    }}
                    placeholder="e.g. WIA2001, KIX1001"
                    className="w-full rounded-xl border border-purple-400/35 bg-[#16112b] px-2.5 py-1.5 text-xs text-white placeholder-purple-300/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={savingCourse || !newCourseInput.trim()}
                    className="rounded-xl bg-purple-500/30 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-purple-500/45 disabled:opacity-40"
                  >
                    Add
                  </button>
                </form>

                {showSuggestions && filteredSuggestions.length > 0 && (
                  <div className="absolute left-0 z-30 mt-1.5 w-60 overflow-hidden rounded-xl border border-purple-400/30 bg-[#151029] shadow-2xl">
                    {filteredSuggestions.map((preset) => (
                      <button
                        key={preset.code}
                        type="button"
                        onMouseDown={() => addCourseCode(preset.code)}
                        className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-[11px] hover:bg-purple-500/25"
                      >
                        <span className="shrink-0 font-mono font-semibold text-sky-300">
                          {preset.code}
                        </span>
                        <span className="truncate text-purple-200/75">
                          {preset.name}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSidebarAddCourse(true)}
                className="flex w-full items-center gap-2 rounded-xl border border-dashed border-purple-500/25 bg-[#130f22]/60 px-3 py-2 text-xs font-medium text-purple-200/70 hover:border-purple-400/45 hover:text-white transition-all"
              >
                <Plus className="h-3.5 w-3.5 text-purple-300" />
                Add Course
              </button>
            )}
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="space-y-1.5 border-t border-purple-500/15 pt-4">
          {effectiveWorkspaceKey && (
            <button
              type="button"
              onClick={handleCopySidebarKey}
              className="flex w-full items-center justify-between rounded-xl border border-purple-500/20 bg-[#151026]/80 px-3 py-2 text-[11px] font-mono text-sky-300 hover:border-sky-400/40 transition-all"
              title="Copy your Private Workspace Key"
            >
              <span className="flex items-center gap-2 truncate">
                <KeyRound className="h-3.5 w-3.5 shrink-0 text-pink-400" />
                <span className="truncate">{effectiveWorkspaceKey}</span>
              </span>
              {copiedSidebarKey ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0 text-purple-300/70" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={openSyncModal}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-purple-200/70 hover:bg-purple-500/10 hover:text-white transition-all"
          >
            <Settings className="h-4 w-4 text-purple-300/70" />
            Settings & Sync
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-pink-300/80 hover:bg-pink-500/15 hover:text-pink-200 transition-all"
          >
            <LogOut className="h-4 w-4 text-pink-400" />
            Lock / Switch Key
          </button>
        </div>
      </aside>

      {/* MAIN WORKSPACE AREA */}
      <div className="flex-1 overflow-x-hidden px-5 py-5 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Top Search & Actions Header */}
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div ref={searchContainerRef} className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-300/50" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setSearchDropdownOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchDropdownOpen(true);
                }}
                placeholder="Search UM courses (WIA, KIX, CIA...), tasks, files..."
                className="w-full rounded-xl border border-purple-500/20 bg-[#120E22]/90 py-2 pl-10 pr-14 text-xs text-slate-100 placeholder-purple-300/45 focus:border-purple-400/50 focus:outline-none transition-all"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchDropdownOpen(false);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-purple-300/60 hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-purple-400/20 bg-purple-950/70 px-1.5 py-0.5 font-mono text-[10px] text-purple-300/70">
                  ⌘ K
                </span>
              )}

              {/* Live Global Search Dropdown */}
              {searchDropdownOpen && searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 z-50 mt-2 max-h-[420px] overflow-y-auto rounded-2xl border border-purple-400/35 bg-[#130E24]/95 p-3 shadow-2xl backdrop-blur-xl [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-purple-500/30">
                  {globalSearchResults.total === 0 ? (
                    <div className="space-y-2 py-4 text-center">
                      <p className="text-xs text-purple-200/75">
                        No matches for &ldquo;{searchQuery.trim()}&rdquo;
                      </p>
                      {/^[A-Za-z]{2,5}\d{3,4}[A-Za-z]?$/.test(
                        searchQuery.trim()
                      ) && (
                        <button
                          type="button"
                          onClick={() => {
                            addCourseCode(searchQuery.trim());
                            setSearchDropdownOpen(false);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-purple-500/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-500/45"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Enroll in {searchQuery.trim().toUpperCase()}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {globalSearchResults.courses.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between px-2 pb-1">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-purple-300/65">
                              UM Courses
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveNav('courses');
                                setSearchDropdownOpen(false);
                              }}
                              className="text-[10px] text-sky-300 hover:underline"
                            >
                              View Directory
                            </button>
                          </div>
                          <div className="space-y-1">
                            {globalSearchResults.courses.map((c) => {
                              const isEnrolled = enrolledCourses.includes(
                                c.code
                              );
                              return (
                                <div
                                  key={c.code}
                                  className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 hover:bg-purple-500/20"
                                >
                                  <div
                                    onClick={() => {
                                      setActiveCourseDetail(c.code);
                                      setActiveNav('courses');
                                      setSearchDropdownOpen(false);
                                    }}
                                    className="min-w-0 flex-1 cursor-pointer"
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-xs font-bold text-sky-300">
                                        {c.code}
                                      </span>
                                      <span className="truncate text-xs font-medium text-white">
                                        {c.name}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-purple-200/55">
                                      {c.faculty}
                                    </p>
                                  </div>

                                  {isEnrolled ? (
                                    <span className="shrink-0 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                      Enrolled
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => addCourseCode(c.code)}
                                      className="shrink-0 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2 py-1 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/30"
                                    >
                                      + Enroll
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {globalSearchResults.tasks.length > 0 && (
                        <div className="border-t border-purple-500/15 pt-2">
                          <div className="flex items-center justify-between px-2 pb-1">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-purple-300/65">
                              Tasks & Deadlines
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveNav('tasks');
                                setSearchDropdownOpen(false);
                              }}
                              className="text-[10px] text-sky-300 hover:underline"
                            >
                              Open Tasks
                            </button>
                          </div>
                          <div className="space-y-1">
                            {globalSearchResults.tasks.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                  setTaskFilter('all');
                                  setActiveNav('tasks');
                                  setSearchDropdownOpen(false);
                                }}
                                className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left hover:bg-purple-500/20"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-medium text-white">
                                    {t.course_code ? `[${t.course_code}] ` : ''}
                                    {t.title}
                                  </p>
                                  <p className="text-[10px] text-purple-200/55">
                                    {formatDue(getDueValue(t))}
                                  </p>
                                </div>
                                <span
                                  className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                                    isDone(t)
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-pink-500/20 text-pink-300'
                                  }`}
                                >
                                  {isDone(t) ? 'Done' : 'Pending'}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {globalSearchResults.links.length > 0 && (
                        <div className="border-t border-purple-500/15 pt-2">
                          <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-purple-300/65">
                            Pinned Resources
                          </p>
                          <div className="space-y-1">
                            {globalSearchResults.links.map((r) => (
                              <a
                                key={r.id}
                                href={r.url}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs text-sky-200 hover:bg-purple-500/20"
                              >
                                <span className="truncate">
                                  [{r.courseCode}] {r.title}
                                </span>
                                <ExternalLink className="h-3 w-3 shrink-0" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={openSyncModal}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-purple-500/25 bg-[#120E22] px-3 py-2 text-xs font-medium text-purple-200 hover:border-sky-400/40 hover:text-white transition-all"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-sky-300 ${syncing ? 'animate-spin' : ''}`}
                />
                Sync Spectrum
              </button>

              <button
                type="button"
                onClick={() => setActiveNav('tasks')}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-purple-500/20 bg-[#120E22] text-purple-200 hover:border-purple-400/45 hover:text-white transition-all"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {overdueCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-pink-500 text-[9px] font-bold text-white">
                    {overdueCount}
                  </span>
                )}
              </button>

              <div
                title={displayName}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-pink-400/40 bg-gradient-to-br from-pink-500/30 via-purple-500/30 to-sky-500/30 text-xs font-bold text-white shadow-md"
              >
                {avatarInitial}
              </div>
            </div>
          </header>

          {/* Mobile Nav Bar */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-purple-500/30 text-white border border-purple-400/40'
                      : 'bg-[#120E22] text-purple-200/70'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* ============================================================== */}
          {/* TAB 1: DASHBOARD                                               */}
          {/* ============================================================== */}
          {activeNav === 'dashboard' && (
            <>
              <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <h2 className="text-3xl font-bold tracking-tight text-white">
                    {getTimeGreeting()}, {displayName}! 👋
                  </h2>
                  <p className="text-sm text-purple-200/75">
                    {activeDeadlines.length === 0
                      ? 'All caught up! No overdue or upcoming deadlines right now.'
                      : overdueCount > 0
                        ? `You have ${overdueCount} overdue and ${activeDeadlines.length - overdueCount} upcoming deadline${activeDeadlines.length - overdueCount === 1 ? '' : 's'} to tackle.`
                        : `You have ${activeDeadlines.length} upcoming deadline${activeDeadlines.length === 1 ? '' : 's'} on your radar.`}
                  </p>
                </div>

                <div className="shrink-0 self-end sm:self-center">
                  <HeroLaptopCatIllustration />
                </div>
              </section>

              {/* 4 KPI Summary Cards */}
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div
                  onClick={() => setActiveNav('tasks')}
                  className="group cursor-pointer rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-400/45"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-purple-400/30 bg-purple-500/15 text-purple-300">
                      <CheckSquare className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-white">
                        {activeDeadlines.length}
                      </p>
                      <p className="text-xs text-purple-200/65">
                        Upcoming Deadlines
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  onClick={() => {
                    setTaskFilter('completed');
                    setActiveNav('tasks');
                  }}
                  className="group cursor-pointer rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/45"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-white">
                        {completedDeadlines.length}
                      </p>
                      <p className="text-xs text-purple-200/65">
                        Completed Tasks
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  onClick={() => setActiveNav('courses')}
                  className="group cursor-pointer rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-400/45"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/15 text-sky-300">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-white">
                        {enrolledCourses.length}
                      </p>
                      <p className="text-xs text-purple-200/65">
                        Enrolled Courses
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  onClick={() => setActiveNav('calendar')}
                  className="group cursor-pointer rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-pink-400/45"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-pink-400/30 bg-pink-500/15 text-pink-300">
                      <CalendarIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-white">
                        {nextDeadlineMetric.value}
                      </p>
                      <p className="text-xs text-purple-200/65">
                        {nextDeadlineMetric.sub}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* AI Daily Briefing Card */}
              <section className="relative overflow-hidden rounded-2xl border border-purple-400/25 bg-gradient-to-r from-[#1A1133] via-[#150F2B] to-[#111833] p-5 shadow-xl shadow-purple-950/30">
                <div className="animate-gradient-pan pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-pink-500 via-purple-500 to-sky-400" />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-purple-300 animate-pulse" />
                      <h3 className="text-sm font-bold text-white">
                        AI Daily Briefing
                      </h3>
                    </div>

                    {briefingUpdatedAt && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-purple-400/25 bg-purple-950/70 px-2.5 py-0.5 text-[11px] text-purple-200/80">
                        <Clock className="h-3 w-3 text-pink-300" />
                        Auto-daily •{' '}
                        {new Date(briefingUpdatedAt).toLocaleTimeString(
                          'en-GB',
                          {
                            hour: '2-digit',
                            minute: '2-digit',
                            timeZone: 'Asia/Kuala_Lumpur',
                          }
                        )}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={generating}
                    className="flex items-center gap-1.5 rounded-xl border border-purple-400/30 bg-purple-500/20 px-3 py-1.5 text-xs font-medium text-purple-100 hover:bg-purple-500/30 active:scale-95 disabled:opacity-50 transition-all"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 text-sky-300 ${generating ? 'animate-spin' : ''}`}
                    />
                    {generating ? 'Brewing...' : 'Refresh'}
                  </button>
                </div>

                <div className="mt-3.5">
                  {briefingError && (
                    <p className="text-xs text-pink-400 whitespace-pre-wrap">
                      {briefingError}
                    </p>
                  )}

                  {generating && !parsedBriefing ? (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 animate-pulse">
                      <div className="h-24 rounded-xl bg-purple-500/15" />
                      <div className="h-24 rounded-xl bg-pink-500/10" />
                    </div>
                  ) : parsedBriefing ? (
                    parsedBriefing.cards.length > 0 ? (
                      <div className="space-y-3.5">
                        {parsedBriefing.intro.length > 0 && (
                          <p className="text-xs text-purple-100/90 leading-relaxed">
                            {formatInlineMarkdown(
                              parsedBriefing.intro.join(' ')
                            )}
                          </p>
                        )}

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          {parsedBriefing.cards.map((card, cardIdx) => {
                            const isOpen = expandedCards[card.id] ?? true;
                            const completedStepsCount = card.steps.filter(
                              (s) => checkedSteps[s.id]
                            ).length;

                            return (
                              <div
                                key={card.id}
                                style={{
                                  animationDelay: `${Math.min(cardIdx * 70, 280)}ms`,
                                }}
                                className="animate-pop-in rounded-xl border border-purple-400/20 bg-[#0D0A1A]/85 p-3.5 transition-all hover:border-sky-400/40"
                              >
                                <button
                                  type="button"
                                  onClick={() => toggleAccordionCard(card.id)}
                                  className="flex w-full items-start justify-between gap-2 text-left"
                                >
                                  <div className="flex items-start gap-2.5">
                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-pink-400/30 bg-purple-500/15 text-sm">
                                      {card.emoji}
                                    </span>
                                    <div>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        {card.courseCode && (
                                          <span className="rounded border border-sky-400/30 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                                            {card.courseCode}
                                          </span>
                                        )}
                                        {card.timeEstimate && (
                                          <span className="inline-flex items-center gap-1 rounded border border-purple-400/25 bg-purple-500/15 px-1.5 py-0.5 font-mono text-[10px] text-purple-200">
                                            <Clock className="h-2.5 w-2.5 text-pink-300" />
                                            {card.timeEstimate}
                                          </span>
                                        )}
                                      </div>
                                      <h4 className="mt-1 text-xs font-semibold text-white leading-snug">
                                        {card.title}
                                      </h4>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0 pt-0.5">
                                    {card.steps.length > 0 && (
                                      <span className="font-mono text-[10px] text-purple-300/75">
                                        {completedStepsCount}/
                                        {card.steps.length}
                                      </span>
                                    )}
                                    {isOpen ? (
                                      <ChevronDown className="h-3.5 w-3.5 text-sky-300" />
                                    ) : (
                                      <ChevronRight className="h-3.5 w-3.5 text-purple-300" />
                                    )}
                                  </div>
                                </button>

                                {isOpen && (
                                  <div className="mt-2.5 space-y-2 border-t border-purple-500/15 pt-2.5">
                                    {card.notes.map((note, nIdx) => (
                                      <p
                                        key={nIdx}
                                        className="text-[11px] text-purple-200/75 leading-relaxed"
                                      >
                                        {formatInlineMarkdown(note)}
                                      </p>
                                    ))}

                                    {card.steps.length > 0 && (
                                      <div className="space-y-1.5">
                                        {card.steps.map((step) => {
                                          const isStepDone =
                                            !!checkedSteps[step.id];
                                          return (
                                            <button
                                              key={step.id}
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                toggleBriefingStep(step.id);
                                              }}
                                              className={`group flex w-full items-start gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-all ${
                                                isStepDone
                                                  ? 'border-sky-400/20 bg-sky-500/10 text-slate-400'
                                                  : 'border-purple-500/15 bg-purple-950/25 text-slate-200 hover:border-pink-400/35'
                                              }`}
                                            >
                                              <span
                                                className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border transition-all ${
                                                  isStepDone
                                                    ? 'animate-check-bounce border-sky-400 bg-sky-400 text-[#090712]'
                                                    : 'border-purple-400/50 group-hover:border-pink-400'
                                                }`}
                                              >
                                                {isStepDone && (
                                                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                                                )}
                                              </span>

                                              <span
                                                className={`leading-relaxed ${
                                                  isStepDone
                                                    ? 'line-through text-slate-500'
                                                    : ''
                                                }`}
                                              >
                                                <span className="mr-1 font-mono font-semibold text-pink-300">
                                                  {step.label}.
                                                </span>
                                                {formatInlineMarkdown(
                                                  step.text
                                                )}
                                              </span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-purple-100/90 leading-relaxed">
                        {formatInlineMarkdown(briefing || '')}
                      </p>
                    )
                  ) : (
                    !briefingError && (
                      <p className="text-xs text-purple-200/75">
                        Click Refresh to organize your priorities for today ✨
                      </p>
                    )
                  )}
                </div>
              </section>

              {/* MAIN 2-COLUMN DASHBOARD GRID */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-7">
                  <section className="rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                      <div className="flex items-center gap-2">
                        <Bell className="h-4 w-4 text-purple-300" />
                        <h3 className="text-sm font-bold text-white">
                          Unified Feed
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {['ALL', ...enrolledCourses].map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setSelectedCourse(code)}
                            className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition-all ${
                              selectedCourse === code
                                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-sm'
                                : 'bg-[#1A1430] text-purple-200/70 hover:text-white'
                            }`}
                          >
                            {code === 'ALL' ? 'All' : code}
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredFeed.length === 0 ? (
                      <div className="flex min-h-[250px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-purple-500/20 bg-[#0F0B1D]/70 px-6 py-8 text-center">
                        <SleepingCatIllustration />
                        <h4 className="text-sm font-bold text-white">
                          Inbox Zero — All Caught Up!
                        </h4>
                        <p className="max-w-xs text-xs text-purple-200/65 leading-relaxed">
                          No new messages from Outlook or Teams right now. Enjoy
                          the peace while your study buddy naps!
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {filteredFeed.map((item) => {
                          const code = extractCourseCode(item);
                          return (
                            <div
                              key={item.id}
                              className="rounded-xl border border-purple-500/15 bg-[#161129] p-3.5 transition-all hover:border-sky-400/35"
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] text-purple-200/60">
                                <div className="flex items-center gap-2">
                                  {code && (
                                    <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono font-semibold text-sky-300">
                                      {code}
                                    </span>
                                  )}
                                  <span className="font-semibold text-pink-400">
                                    {item.source || 'Outlook'}
                                  </span>
                                </div>
                                {item.created_at && (
                                  <span>
                                    {new Date(
                                      item.created_at
                                    ).toLocaleDateString('en-GB', {
                                      day: '2-digit',
                                      month: 'short',
                                      timeZone: 'Asia/Kuala_Lumpur',
                                    })}
                                  </span>
                                )}
                              </div>
                              {item.title && (
                                <h4 className="mt-1 text-xs font-semibold text-white">
                                  {item.title}
                                </h4>
                              )}
                              {item.content && (
                                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                                  {item.content}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  <section className="rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-5">
                    <div className="flex items-center justify-between pb-3.5">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-purple-300" />
                        <h3 className="text-sm font-bold text-white">
                          Recent Activity
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveNav('tasks')}
                        className="text-xs font-medium text-purple-300/75 hover:text-white"
                      >
                        View All
                      </button>
                    </div>

                    <div className="divide-y divide-purple-500/10">
                      {recentActivityItems.map((act) => (
                        <div
                          key={act.id}
                          className="flex items-center justify-between gap-3 py-2.5 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {act.type === 'completed' ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                            ) : act.type === 'feed' ? (
                              <Upload className="h-4 w-4 shrink-0 text-sky-400" />
                            ) : (
                              <Link2 className="h-4 w-4 shrink-0 text-purple-300" />
                            )}
                            <span className="truncate text-slate-200">
                              {act.text}
                            </span>
                          </div>
                          <span className="shrink-0 text-[11px] text-purple-200/50">
                            {act.time}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="space-y-6 lg:col-span-5">
                  <section className="rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-5">
                    <div className="flex items-center justify-between pb-4">
                      <h3 className="text-sm font-bold text-white">
                        {weekDays.monthHeader}
                      </h3>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setWeekOffset((w) => w - 1)}
                          className="rounded-lg p-1 text-purple-200/70 hover:bg-purple-500/15 hover:text-white"
                          aria-label="Previous week"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setWeekOffset((w) => w + 1)}
                          className="rounded-lg p-1 text-purple-200/70 hover:bg-purple-500/15 hover:text-white"
                          aria-label="Next week"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center">
                      {weekDays.days.map((day) => (
                        <div
                          key={day.key}
                          onClick={() => {
                            setSelectedCalendarDate(day.key);
                            setActiveNav('calendar');
                          }}
                          className="flex cursor-pointer flex-col items-center gap-1.5"
                        >
                          <span className="text-[11px] text-purple-200/55">
                            {day.dayShort}
                          </span>
                          <div
                            className={`relative flex h-8 w-8 items-center justify-center rounded-xl text-xs font-semibold transition-all ${
                              day.isToday
                                ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-md shadow-purple-500/35'
                                : 'text-slate-200 hover:bg-purple-500/15'
                            }`}
                          >
                            {day.dateNum}
                            {day.hasDeadline && !day.isToday && (
                              <span className="absolute bottom-1 h-1 w-1 rounded-full bg-pink-400" />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-5">
                    <div className="flex items-center justify-between pb-3.5">
                      <div className="flex items-center gap-2">
                        <CalendarIcon className="h-4 w-4 text-purple-300" />
                        <h3 className="text-sm font-bold text-white">
                          Upcoming Deadlines ({activeDeadlines.length})
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowCompleted((prev) => !prev)}
                        className="text-xs font-medium text-purple-300/75 hover:text-white"
                      >
                        {showCompleted ? 'Hide Done' : 'View All'}
                      </button>
                    </div>

                    <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-purple-500/30 hover:[&::-webkit-scrollbar-thumb]:bg-purple-400/50">
                      {activeDeadlines.length === 0 ? (
                        <div className="space-y-2 py-4 text-center">
                          <p className="text-xs text-purple-200/60">
                            No pending deadlines yet.
                          </p>
                          <button
                            type="button"
                            onClick={openSyncModal}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            Sync UM Spectrum
                          </button>
                        </div>
                      ) : (
                        activeDeadlines.map((item, idx) =>
                          renderDeadlineRow(item, idx)
                        )
                      )}
                    </div>

                    {showCompleted && completedDeadlines.length > 0 && (
                      <div className="mt-4 max-h-[200px] space-y-2 overflow-y-auto border-t border-purple-500/15 pt-3 pr-1.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-purple-500/30">
                        <p className="text-[11px] font-semibold text-purple-200/60">
                          Completed ({completedDeadlines.length})
                        </p>
                        {completedDeadlines.map((item, idx) =>
                          renderDeadlineRow(item, idx)
                        )}
                      </div>
                    )}
                  </section>

                  <section className="rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <Target className="h-4 w-4 text-pink-400" />
                          <h3 className="text-sm font-bold text-white">
                            Study Focus
                          </h3>
                        </div>
                        <p className="mt-1 text-xs text-purple-200/65">
                          Stay productive with a quick focus session.
                        </p>
                      </div>

                      <span className="font-mono text-lg font-bold text-sky-300">
                        {formattedTimer}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setFocusRunning((prev) => !prev)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-pink-500 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-purple-500/25 hover:brightness-110 active:scale-95 transition-all"
                      >
                        {focusRunning ? (
                          <>
                            <Pause className="h-3.5 w-3.5 fill-current" />
                            Pause Focus
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5 fill-current" />
                            Start Focus
                          </>
                        )}
                      </button>

                      {focusRunning || secondsLeft !== focusMinutes * 60 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setFocusRunning(false);
                            setSecondsLeft(focusMinutes * 60);
                          }}
                          className="rounded-xl border border-purple-500/25 bg-[#19132E] p-2.5 text-purple-200 hover:text-white"
                          aria-label="Reset timer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      ) : null}

                      <select
                        value={focusMinutes}
                        onChange={(e) =>
                          handleSelectFocusDuration(Number(e.target.value))
                        }
                        aria-label="Focus duration"
                        className="rounded-xl border border-purple-500/25 bg-[#19132E] px-3 py-2.5 text-xs font-medium text-purple-100 focus:border-purple-400 focus:outline-none"
                      >
                        <option value={15}>15 min</option>
                        <option value={25}>25 min</option>
                        <option value={45}>45 min</option>
                        <option value={60}>60 min</option>
                      </select>
                    </div>
                  </section>
                </div>
              </div>
            </>
          )}

          {/* ============================================================== */}
          {/* TAB 2: COURSES                                                 */}
          {/* ============================================================== */}
          {activeNav === 'courses' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-white">
                    Enrolled Courses ({enrolledCourses.length})
                  </h2>
                  <p className="mt-1 text-xs text-purple-200/70">
                    Enroll in any Universiti Malaya course code across all
                    faculties or browse the directory below.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {unaddedDeadlineCodes.length > 0 && (
                    <button
                      type="button"
                      onClick={handleImportFromDeadlines}
                      disabled={savingCourse}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Auto-Import ({unaddedDeadlineCodes.join(', ')})
                    </button>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      addCourseCode(coursesTabInput);
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={coursesTabInput}
                      onChange={(e) => setCoursesTabInput(e.target.value)}
                      placeholder="Filter or add code (e.g. KIX1001)"
                      className="rounded-xl border border-purple-500/25 bg-[#120E22] px-3 py-2 text-xs text-white placeholder-purple-300/45 focus:border-sky-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={savingCourse || !coursesTabInput.trim()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Enroll
                    </button>
                  </form>
                </div>
              </div>

              {filteredEnrolledCourses.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-purple-500/25 bg-[#120E22]/80 p-8 text-center">
                  <BookOpen className="h-9 w-9 text-purple-300/70" />
                  <h3 className="mt-2.5 text-sm font-bold text-white">
                    {enrolledCourses.length === 0
                      ? 'No Courses Enrolled Yet'
                      : 'No Enrolled Courses Match Your Search'}
                  </h3>
                  <p className="mt-1 max-w-md text-xs text-purple-200/65">
                    Pick any course from the Universiti Malaya directory below or
                    type any UM course code above.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filteredEnrolledCourses.map((code, idx) => {
                    const info = getCourseInfo(code);
                    const coursePending = activeDeadlines.filter(
                      (d) => extractCourseCode(d) === code
                    );
                    const courseDone = completedDeadlines.filter(
                      (d) => extractCourseCode(d) === code
                    );
                    const isSelected = activeCourseDetail === code;

                    return (
                      <div
                        key={code}
                        onClick={() =>
                          setActiveCourseDetail(isSelected ? null : code)
                        }
                        className={`cursor-pointer rounded-2xl border p-5 transition-all hover:-translate-y-0.5 ${
                          isSelected
                            ? 'border-pink-400/50 bg-[#1A1230]'
                            : 'border-purple-500/20 bg-[#120E22]/90 hover:border-sky-400/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${
                                COURSE_DOT_COLORS[
                                  idx % COURSE_DOT_COLORS.length
                                ]
                              }`}
                            />
                            <span className="font-mono text-sm font-bold text-sky-300">
                              {code}
                            </span>
                            <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] text-purple-200/75">
                              {info.faculty}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveCourse(code);
                            }}
                            className="rounded-lg p-1 text-purple-300/50 hover:bg-pink-500/15 hover:text-pink-400"
                            title="Remove course"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <h3 className="mt-2 text-sm font-semibold text-white">
                          {info.name}
                        </h3>

                        <div className="mt-4 flex items-center gap-3 text-[11px]">
                          <span className="rounded-lg border border-purple-400/25 bg-purple-500/15 px-2.5 py-1 text-purple-200">
                            {coursePending.length} pending
                          </span>
                          <span className="rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">
                            {courseDone.length} completed
                          </span>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-purple-500/15 pt-3 text-[11px]">
                          <span className="truncate text-purple-200/60">
                            {coursePending[0]
                              ? `Next: ${coursePending[0].title}`
                              : 'All tasks completed'}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setTaskCourseFilter(code);
                              setTaskFilter('all');
                              setActiveNav('tasks');
                            }}
                            className="shrink-0 font-semibold text-sky-300 hover:text-pink-300"
                          >
                            Open Tasks →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {activeCourseDetail && (
                <section className="rounded-2xl border border-purple-400/30 bg-[#120E22]/95 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">
                      {activeCourseDetail} —{' '}
                      {getCourseInfo(activeCourseDetail).name} Tasks
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveCourseDetail(null)}
                      className="text-xs text-purple-300 hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2">
                    {deadlines
                      .filter(
                        (d) =>
                          extractCourseCode(d) === activeCourseDetail &&
                          !isAttendanceItem(d.title)
                      )
                      .map((item, idx) => renderDeadlineRow(item, idx, true))}
                  </div>
                </section>
              )}

              {/* Universiti Malaya All-Faculties Course Directory */}
              <section className="rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Universiti Malaya Course Directory (
                      {filteredDirectoryCourses.length})
                    </h3>
                    <p className="text-xs text-purple-200/65">
                      Filter by faculty or use the top search bar to find and
                      enroll in any UM subject.
                    </p>
                  </div>
                </div>

                {/* Faculty Filter Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {UM_FACULTIES.map((fac) => (
                    <button
                      key={fac}
                      type="button"
                      onClick={() => setSelectedFaculty(fac)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all ${
                        selectedFaculty === fac
                          ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-sm'
                          : 'border border-purple-500/20 bg-[#17122B] text-purple-200/75 hover:text-white'
                      }`}
                    >
                      {fac}
                    </button>
                  ))}
                </div>

                <div className="grid max-h-[420px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 md:grid-cols-2 xl:grid-cols-3 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-purple-500/30">
                  {filteredDirectoryCourses.map((course) => {
                    const isEnrolled = enrolledCourses.includes(course.code);
                    return (
                      <div
                        key={course.code}
                        className="flex items-center justify-between gap-3 rounded-xl border border-purple-500/15 bg-[#161129] px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-sky-300">
                              {course.code}
                            </span>
                            <span className="truncate text-[10px] text-purple-300/60">
                              {course.faculty}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs font-medium text-slate-100">
                            {course.name}
                          </p>
                        </div>

                        {isEnrolled ? (
                          <span className="shrink-0 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                            Enrolled
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={savingCourse}
                            onClick={() => addCourseCode(course.code)}
                            className="shrink-0 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/30 disabled:opacity-40"
                          >
                            + Enroll
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: TASKS                                                   */}
          {/* ============================================================== */}
          {activeNav === 'tasks' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-white">
                    Tasks & Deadlines
                  </h2>
                  <p className="mt-1 text-xs text-purple-200/70">
                    Track Spectrum assignments, filter by urgency, or add
                    custom study tasks.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      [
                        'all',
                        `All (${deadlines.filter((d) => !isAttendanceItem(d.title)).length})`,
                      ],
                      ['pending', `Pending (${activeDeadlines.length})`],
                      ['overdue', `Overdue (${overdueCount})`],
                      ['today', 'Due Today'],
                      ['completed', `Completed (${completedDeadlines.length})`],
                    ] as [TaskFilter, string][]
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTaskFilter(key)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                        taskFilter === key
                          ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-sm'
                          : 'border border-purple-500/20 bg-[#120E22] text-purple-200/75 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Add Custom Task Form */}
              <form
                onSubmit={handleCreateTask}
                className="grid grid-cols-1 gap-3 rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-4 sm:grid-cols-12"
              >
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="New task title (e.g. Finish Lab 4 Report)..."
                  className="sm:col-span-5 rounded-xl border border-purple-500/25 bg-[#0D0A1A] px-3.5 py-2 text-xs text-white placeholder-purple-300/45 focus:border-sky-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={newTaskCourse}
                  onChange={(e) => setNewTaskCourse(e.target.value)}
                  placeholder="Course (WIA2001)"
                  className="sm:col-span-2 rounded-xl border border-purple-500/25 bg-[#0D0A1A] px-3 py-2 font-mono text-xs text-white placeholder-purple-300/45 focus:border-sky-400 focus:outline-none"
                />
                <input
                  type="datetime-local"
                  value={newTaskDue}
                  onChange={(e) => setNewTaskDue(e.target.value)}
                  className="sm:col-span-3 rounded-xl border border-purple-500/25 bg-[#0D0A1A] px-3 py-2 text-xs text-purple-100 focus:border-sky-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={addingTask || !newTaskTitle.trim()}
                  className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-sky-500 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-45"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {addingTask ? 'Saving...' : 'Add Task'}
                </button>
              </form>

              {/* Course Filter Pills */}
              {enrolledCourses.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-semibold text-purple-200/60">
                    Course:
                  </span>
                  {['ALL', ...enrolledCourses].map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setTaskCourseFilter(code)}
                      className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition-all ${
                        taskCourseFilter === code
                          ? 'border border-sky-400/45 bg-sky-500/20 text-sky-200'
                          : 'bg-[#120E22] text-purple-200/65 hover:text-white'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-2.5">
                {tasksViewItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-purple-500/25 bg-[#120E22]/70 p-10 text-center">
                    <p className="text-xs text-purple-200/70">
                      No tasks match this filter.
                    </p>
                  </div>
                ) : (
                  tasksViewItems.map((item, idx) =>
                    renderDeadlineRow(item, idx, true)
                  )
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 4: CALENDAR                                                */}
          {/* ============================================================== */}
          {activeNav === 'calendar' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-5 lg:col-span-8">
                <div className="flex items-center justify-between pb-4">
                  <h2 className="text-lg font-bold text-white">
                    {fullMonthCalendar.monthLabel}
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCalendarMonthOffset((m) => m - 1)}
                      className="rounded-xl border border-purple-500/20 bg-[#19132E] p-2 text-purple-200 hover:text-white"
                      aria-label="Previous month"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCalendarMonthOffset(0);
                        setSelectedCalendarDate(getMYTDateKey());
                      }}
                      className="rounded-xl border border-purple-500/20 bg-[#19132E] px-3 py-1.5 text-xs font-medium text-purple-200 hover:text-white"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalendarMonthOffset((m) => m + 1)}
                      className="rounded-xl border border-purple-500/20 bg-[#19132E] p-2 text-purple-200 hover:text-white"
                      aria-label="Next month"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1.5 pb-2 text-center text-[11px] font-semibold text-purple-200/60">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
                    (d) => (
                      <div key={d}>{d}</div>
                    )
                  )}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {fullMonthCalendar.cells.map((cell) => {
                    if (!cell.dayNum) {
                      return (
                        <div
                          key={cell.key}
                          className="h-20 rounded-xl border border-purple-500/5 bg-[#0D0A1A]/40"
                        />
                      );
                    }

                    const isSelected = selectedCalendarDate === cell.key;
                    return (
                      <button
                        key={cell.key}
                        type="button"
                        onClick={() => setSelectedCalendarDate(cell.key)}
                        className={`flex h-20 flex-col items-start justify-between rounded-xl border p-2 text-left transition-all ${
                          isSelected
                            ? 'border-pink-400/60 bg-purple-500/20'
                            : cell.isToday
                              ? 'border-sky-400/50 bg-sky-500/10'
                              : 'border-purple-500/15 bg-[#151026]/80 hover:border-purple-400/35'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold ${
                            cell.isToday
                              ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white'
                              : 'text-slate-200'
                          }`}
                        >
                          {cell.dayNum}
                        </span>

                        <div className="w-full space-y-0.5 overflow-hidden">
                          {cell.items.slice(0, 2).map((ev) => (
                            <div
                              key={ev.id}
                              className={`truncate rounded px-1 py-0.2 text-[9px] font-semibold ${
                                isDone(ev)
                                  ? 'bg-emerald-500/20 text-emerald-300 line-through'
                                  : 'bg-pink-500/25 text-pink-200'
                              }`}
                            >
                              {ev.course_code || ev.title}
                            </div>
                          ))}
                          {cell.items.length > 2 && (
                            <div className="text-[9px] font-medium text-sky-300">
                              +{cell.items.length - 2} more
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-5 lg:col-span-4 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Schedule for {selectedCalendarDate}
                  </h3>
                  <p className="mt-0.5 text-xs text-purple-200/65">
                    {fullMonthCalendar.selectedItems.length} item
                    {fullMonthCalendar.selectedItems.length === 1 ? '' : 's'}{' '}
                    scheduled
                  </p>
                </div>

                {fullMonthCalendar.selectedItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-purple-500/20 bg-[#0D0A1A]/60 p-6 text-center">
                    <p className="text-xs text-purple-200/65">
                      No deadlines due on this date.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {fullMonthCalendar.selectedItems.map((item, idx) =>
                      renderDeadlineRow(item, idx, true)
                    )}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 5: FILES & RESOURCES                                       */}
          {/* ============================================================== */}
          {activeNav === 'files' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-white">
                    Files & Study Resources
                  </h2>
                  <p className="mt-1 text-xs text-purple-200/70">
                    Quick-launch Spectrum submission links, bookmark course
                    drives/notes, or export your calendar.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportIcs}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export .ics
                  </button>
                  <button
                    type="button"
                    onClick={openSyncModal}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Import .ics
                  </button>
                </div>
              </div>

              {/* Add Study Bookmark Form */}
              <form
                onSubmit={handleAddResource}
                className="grid grid-cols-1 gap-3 rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-4 sm:grid-cols-12"
              >
                <input
                  type="text"
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  placeholder="Resource title (e.g. WIA2001 Lecture Slides)"
                  className="sm:col-span-4 rounded-xl border border-purple-500/25 bg-[#0D0A1A] px-3.5 py-2 text-xs text-white placeholder-purple-300/45 focus:border-sky-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={resCourse}
                  onChange={(e) => setResCourse(e.target.value)}
                  placeholder="Course (WIA2001)"
                  className="sm:col-span-2 rounded-xl border border-purple-500/25 bg-[#0D0A1A] px-3 py-2 font-mono text-xs text-white placeholder-purple-300/45 focus:border-sky-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="sm:col-span-3 rounded-xl border border-purple-500/25 bg-[#0D0A1A] px-3 py-2 text-xs text-white placeholder-purple-300/45 focus:border-sky-400 focus:outline-none"
                />
                <select
                  value={resCategory}
                  onChange={(e) =>
                    setResCategory(e.target.value as StudyResource['category'])
                  }
                  className="sm:col-span-1 rounded-xl border border-purple-500/25 bg-[#0D0A1A] px-2 py-2 text-xs text-purple-100 focus:outline-none"
                >
                  <option value="Notes">Notes</option>
                  <option value="Drive">Drive</option>
                  <option value="Repo">Repo</option>
                  <option value="Link">Link</option>
                </select>
                <button
                  type="submit"
                  disabled={!resTitle.trim() || !resUrl.trim()}
                  className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-500/35 px-3 py-2 text-xs font-semibold text-white hover:bg-purple-500/50 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Save Link
                </button>
              </form>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white">
                    Pinned Study Links ({filteredStudyResources.length})
                  </h3>

                  {filteredStudyResources.length === 0 ? (
                    <p className="py-6 text-center text-xs text-purple-200/60">
                      Save Google Drive folders, GitHub repos, or Notion pages
                      above for 1-click access.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {filteredStudyResources.map((res) => (
                        <div
                          key={res.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-purple-500/15 bg-[#161129] px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-purple-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-purple-200">
                                {res.courseCode}
                              </span>
                              <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-300">
                                {res.category}
                              </span>
                            </div>
                            <a
                              href={res.url}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 flex items-center gap-1.5 truncate text-xs font-semibold text-white hover:text-sky-300"
                            >
                              <span className="truncate">{res.title}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              saveResources(
                                studyResources.filter((r) => r.id !== res.id)
                              )
                            }
                            className="text-purple-300/50 hover:text-pink-400"
                            title="Remove link"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-purple-500/20 bg-[#120E22]/90 p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white">
                    UM Spectrum Activity Links ({spectrumLinks.length})
                  </h3>

                  {spectrumLinks.length === 0 ? (
                    <p className="py-6 text-center text-xs text-purple-200/60">
                      Synced Spectrum assignments and quizzes with direct URLs
                      will appear here automatically.
                    </p>
                  ) : (
                    <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
                      {spectrumLinks.map((item) => (
                        <a
                          key={item.id}
                          href={item.url || '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-between gap-3 rounded-xl border border-purple-500/15 bg-[#161129] px-3.5 py-2.5 transition-all hover:border-sky-400/40"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <FileText className="h-4 w-4 shrink-0 text-sky-400" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-white">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-purple-200/60">
                                {item.course_code || 'UM Spectrum'} •{' '}
                                {formatDue(getDueValue(item))}
                              </p>
                            </div>
                          </div>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                        </a>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 6: AI ASSISTANT                                            */}
          {/* ============================================================== */}
          {activeNav === 'assistant' && (
            <div className="mx-auto max-w-4xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-pink-400" />
                    <h2 className="text-2xl font-bold text-white">
                      Syncra Study Copilot
                    </h2>
                    <span className="rounded-md border border-purple-400/35 bg-purple-500/20 px-2 py-0.5 text-[10px] font-semibold text-purple-200">
                      Beta
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-purple-200/70">
                    Ask about your deadlines, generate a study schedule, or
                    break tasks into Pomodoro blocks.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  'What should I prioritize first today?',
                  'Build a 3-day study schedule for my upcoming deadlines',
                  'Which courses have the heaviest workload right now?',
                  'Break down my nearest deadline into 25-min Pomodoro sessions',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSendChat(prompt)}
                    className="rounded-xl border border-purple-500/25 bg-[#120E22] px-3 py-1.5 text-xs text-purple-200 hover:border-sky-400/45 hover:text-white transition-all"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="flex h-[440px] flex-col justify-between rounded-2xl border border-purple-500/25 bg-[#120E22]/95 p-5">
                <div className="flex-1 space-y-3 overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-purple-500/30">
                  {chatMessages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <SleepingCatIllustration />
                      <p className="mt-2 text-sm font-semibold text-white">
                        Ready when you are, {displayName}!
                      </p>
                      <p className="mt-1 max-w-sm text-xs text-purple-200/65">
                        Click one of the prompts above or ask anything about
                        your {activeDeadlines.length} active UM Spectrum
                        deadlines.
                      </p>
                    </div>
                  ) : (
                    chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${
                          msg.role === 'user' ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                            msg.role === 'user'
                              ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                              : 'border border-purple-500/20 bg-[#18122E] text-slate-100'
                          }`}
                        >
                          <div>{formatInlineMarkdown(msg.content)}</div>
                          <div className="mt-1.5 text-right text-[10px] opacity-60">
                            {msg.timestamp}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendChat();
                  }}
                  className="mt-4 flex items-center gap-2.5 border-t border-purple-500/15 pt-3.5"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask Syncra Copilot to plan your study session..."
                    className="flex-1 rounded-xl border border-purple-500/25 bg-[#0D0A1A] px-4 py-2.5 text-xs text-white placeholder-purple-300/45 focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading || !chatInput.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-sky-500 px-4 py-2.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-45"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CAMPUS LMS CALENDAR SYNC MODAL */}
      {showSyncModal && (
        <div
          onClick={() => setShowSyncModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-pop-in w-full max-w-md space-y-4 rounded-2xl border border-purple-400/30 bg-[#141026] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                Sync UM Spectrum Calendar
              </h3>
              <button
                type="button"
                onClick={() => setShowSyncModal(false)}
                className="rounded-lg p-1 text-purple-300 hover:bg-purple-500/20 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-purple-200/70 leading-relaxed">
              Copy your Workspace Key for the UM Spectrum Chrome/Edge extension,
              paste a Spectrum calendar export link, or upload an{' '}
              <code className="text-sky-300">.ics</code> file.
            </p>

            {effectiveWorkspaceKey && (
              <div className="rounded-xl border border-purple-500/25 bg-[#0D0A1A] p-3">
                <p className="text-[11px] font-semibold text-purple-200">
                  Extension Workspace Key
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <code className="truncate font-mono text-xs text-sky-300">
                    {effectiveWorkspaceKey}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopySidebarKey}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/25"
                  >
                    {copiedSidebarKey ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy Key
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {syncError && (
              <p className="rounded-xl border border-pink-500/35 bg-pink-500/10 px-3 py-2 text-xs text-pink-300">
                {syncError}
              </p>
            )}

            <div className="space-y-3">
              <input
                type="text"
                value={calendarUrl}
                onChange={(e) => setCalendarUrl(e.target.value)}
                placeholder="https://spectrum.um.edu.my/calendar/export_execute.php..."
                className="w-full rounded-xl border border-purple-500/25 bg-[#0D0A1A] px-3.5 py-2.5 text-xs text-slate-200 placeholder-purple-300/40 focus:border-sky-400 focus:outline-none"
              />

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSyncUrl}
                  disabled={syncing}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-sky-500 px-4 py-2.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`}
                  />
                  {syncing ? 'Syncing...' : 'Sync URL'}
                </button>

                <input
                  ref={fileRef}
                  type="file"
                  accept=".ics"
                  onChange={handleUploadIcs}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={syncing}
                  className="flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3.5 py-2.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25 disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload .ics
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}