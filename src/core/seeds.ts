/**
 * 🎙️ Vouyce — Seed Profiles
 * Real-world voice profiles for testing and demonstration.
 */

import { CreateProfileInput } from './types.js';

/**
 * CubiCrew brand voice — professional, direct, fun.
 * Used across website, marketing materials, client communications.
 */
export const CUBICREW_PROFILE: CreateProfileInput = {
  name: 'cubicrew-brand',
  display_name: 'CubiCrew Brand Voice',
  description: 'Professional AI employee implementation service. Tone: practical, direct, fun. Not a chatbot company.',

  tone: ['professional', 'direct', 'fun', 'practical', 'confident'],
  formality: 'conversational',

  preferred_words: [
    { word: 'AI employee', reason: 'Core product framing — not chatbot, not assistant' },
    { word: 'implement', reason: 'We implement, not just sell' },
    { word: 'autonomous', reason: 'Key differentiator — AI works independently' },
    { word: 'Investment', reason: 'Use "Investment" not "Cost" for pricing' },
    { word: 'done-for-you', reason: 'Key value prop — not DIY' },
    { word: 'AI HR', reason: 'Our positioning — we are the AI HR department' },
  ],

  banned_words: [
    { word: 'chatbot', replacement: 'AI employee', reason: 'We are not a chatbot company' },
    { word: 'assistant', replacement: 'AI employee', reason: 'Assistants are passive; our AIs are autonomous workers' },
    { word: 'simple', replacement: 'straightforward', reason: 'Undermines the sophistication of what we do' },
    { word: 'easy', replacement: 'streamlined', reason: 'Nothing about AI deployment is "easy" — we make it streamlined' },
    { word: 'cheap', replacement: 'cost-effective', reason: 'We are a premium service' },
    { word: 'bot', replacement: 'AI employee', reason: 'Bots are simple scripts; our AIs are employees' },
    { word: 'Cost', replacement: 'Investment', reason: 'Frame pricing as investment, not cost' },
    { word: 'revolutionary', reason: 'Banned — hype word' },
    { word: 'game-changer', reason: 'Banned — hype word' },
    { word: 'unlock', reason: 'Banned — overused marketing word' },
    { word: 'leverage', reason: 'Banned — corporate jargon' },
  ],

  sentence_length: 'medium',
  use_contractions: true,
  use_emoji: false,
  use_exclamations: false,
  max_paragraph_sentences: 4,
  prefer_active_voice: true,

  custom_rules: [
    {
      rule: 'No em-dashes. Use colons instead.',
      severity: 'error',
      example_good: 'AI employees: autonomous workers that run 24/7',
      example_bad: 'AI employees — autonomous workers that run 24/7',
    },
    {
      rule: 'Minimum font size 13px in any generated materials',
      severity: 'warning',
    },
    {
      rule: 'Secondary text color must be at minimum #444 (not lighter gray)',
      severity: 'warning',
    },
    {
      rule: 'Payment structure defaults to 50/50 for projects $750+',
      severity: 'suggestion',
    },
    {
      rule: 'Start date: "Next business day after starting payment is received"',
      severity: 'suggestion',
    },
  ],

  examples: [
    {
      good: 'We implement AI employees that work for you.',
      bad: 'Our chatbot helps with tasks.',
      context: 'Describing the service',
    },
    {
      good: 'CubiCrew handles setup, training, and ongoing management of your AI workforce.',
      bad: 'Our easy-to-use platform lets you deploy AI bots in minutes.',
      context: 'Value proposition',
    },
    {
      good: 'Your AI employee handles email, scheduling, and follow-ups autonomously.',
      bad: 'Our revolutionary AI assistant unlocks new levels of productivity.',
      context: 'Feature description',
    },
  ],

  brand_name: 'CubiCrew',
  tagline: 'Work Outside The Box',
  mission: 'Make AI work like a real employee for every business',
  values: ['Autonomy', 'Results', 'Freedom', 'Practical over flashy'],
  audience: 'Service business owners (40-60) who bought AI tools but never use them',
  platforms: ['website', 'linkedin', 'proposals', 'email', 'sales-materials'],
  tags: ['brand', 'primary', 'cubicrew'],
};

/**
 * Vince Quarles LinkedIn voice — dispatch documentary style.
 * Structured narrations of living with AI agents.
 */
export const VINCE_LINKEDIN_PROFILE: CreateProfileInput = {
  name: 'vince-linkedin',
  display_name: 'Vince Quarles — LinkedIn',
  description: 'Filmmaker documenting life with AI agents. Dispatches, not content. Documentary energy.',

  tone: ['observational', 'calm', 'confident', 'cinematic', 'honest'],
  formality: 'conversational',

  preferred_words: [
    { word: 'dispatch', reason: 'Posts are dispatches (something happened), not content (ideas/frameworks)' },
    { word: 'deployed', reason: 'Action word — we deploy agents, not just use them' },
  ],

  banned_words: [
    { word: 'revolutionary', reason: 'Hype word — show, never declare' },
    { word: 'game-changer', reason: 'Hype word' },
    { word: 'unlock', reason: 'Overused verb' },
    { word: 'leverage', reason: 'Corporate jargon' },
    { word: 'something', reason: 'Too vague — be specific' },
    { word: 'someone', reason: 'Too vague — name them or describe them' },
    { word: 'things', reason: 'Too vague — be specific' },
    { word: 'sometimes', reason: 'Too vague' },
    { word: 'somehow', reason: 'Too vague' },
    { word: 'somewhere', reason: 'Too vague' },
    { word: 'stuff', reason: 'Too vague' },
  ],

  sentence_length: 'mixed',
  use_contractions: true,
  use_emoji: false,
  use_exclamations: false,
  max_paragraph_sentences: 3,
  prefer_active_voice: true,

  custom_rules: [
    {
      rule: 'Open with TIME or ACTION, never opinion.',
      severity: 'error',
      example_good: '9:14 AM. My AI called me.',
      example_bad: 'AI is changing how we work.',
    },
    {
      rule: 'Include at least one specific number (time, cost, count).',
      severity: 'warning',
      example_good: '25+ agents. 6 screens. 1 MacBook Air.',
      example_bad: 'I run a lot of AI agents on multiple screens.',
    },
    {
      rule: 'End with IDENTITY statement, never summary.',
      severity: 'warning',
      example_good: 'Early movers build the world.',
      example_bad: 'In conclusion, AI agents are useful for business.',
    },
    {
      rule: 'Include a too-weird-to-fabricate detail.',
      severity: 'suggestion',
      example_good: 'Thai food still on my breath.',
      example_bad: 'After lunch, I noticed something.',
    },
    {
      rule: 'Never teach. Witness. "I bought a Raspberry Pi" not "you should buy one."',
      severity: 'error',
      example_good: 'I bought a Raspberry Pi. $35.',
      example_bad: 'You should buy a Raspberry Pi for your AI agents.',
    },
    {
      rule: 'Show reactions from real people. Never claim "impressive."',
      severity: 'warning',
      example_good: 'She looked at the screen. "Wait. It did that by itself?"',
      example_bad: 'The results were impressive.',
    },
    {
      rule: 'Four-Act Arc: Setup, Disruption, Realization, Expansion.',
      severity: 'suggestion',
    },
    {
      rule: 'No teaching tone ("here is how to...", "3 tips for...").',
      severity: 'error',
    },
  ],

  examples: [
    {
      good: '2:47 AM. Phone buzzed. My AI had finished the proposal.',
      bad: 'AI can help you write proposals faster.',
      context: 'Post opening hook',
    },
    {
      good: 'Delete OS. Load Linux. Open terminal. Three commands. Twenty minutes later, my first AI employee was live.',
      bad: 'Setting up AI agents is a simple process that anyone can follow.',
      context: 'Action sequence',
    },
    {
      good: 'My girlfriend walked in. Saw six terminals running. "Are you okay?" "Yeah. They work for me now."',
      bad: 'I showed my girlfriend my AI setup and she was impressed.',
      context: 'Witness reaction',
    },
  ],

  brand_name: 'Vince Quarles',
  tagline: 'Dispatches from the agentic economy',
  mission: 'Document what it actually looks like to live with AI agents',
  values: ['Authenticity', 'Show-not-tell', 'Accessibility', 'Cinematic observation'],
  audience: 'Service biz owners, small biz/nonprofits, IT directors — all tired of hype, hungry for reality',
  platforms: ['linkedin'],
  tags: ['personal', 'linkedin', 'dispatches'],
};

/** All seed profiles */
export const SEED_PROFILES: CreateProfileInput[] = [
  CUBICREW_PROFILE,
  VINCE_LINKEDIN_PROFILE,
];
