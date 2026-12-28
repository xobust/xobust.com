import { SITE } from './site';

export interface Project {
  name: string;
  year: number | string;
  summary: string;
  tags: string[];
  links: { label: string; href: string }[];
  featured?: boolean;
}

const repo = (name: string) => ({ label: 'Repository', href: `${SITE.github}/${name}` });

export const projects: Project[] = [
  {
    name: 'CoreRCON',
    year: 'Since 2018',
    summary: 'A .NET library for controlling game servers over the Source RCON protocol and reading their logs. Works with Counter-Strike 2, Team Fortress 2, Minecraft and others. I took over as maintainer, and it has passed 100,000 downloads on NuGet.',
    tags: ['C#', '.NET', 'Open source'],
    links: [
      { label: 'Repository', href: 'https://github.com/Challengermode/CoreRcon' },
      { label: 'NuGet', href: 'https://www.nuget.org/packages/CoreRCON' },
    ],
    featured: true,
  },
  {
    name: 'cs2-log-proxy',
    year: 2026,
    summary: 'A failover-safe proxy for Counter-Strike 2 HTTP logs. Stateless Go instances on Postgres forward to any number of receivers, with a live UI and a chaos test that kills proxies without losing a byte.',
    tags: ['Go', 'PostgreSQL', 'TypeScript'],
    links: [repo('cs2-log-proxy')],
    featured: true,
  },
  {
    name: 'QNAP TR-002 research',
    year: 2026,
    summary: 'Reverse-engineering notes for a USB RAID enclosure (JMicron JMS580/JMS562), plus a Python tool that reads SMART from its drives on macOS.',
    tags: ['Python', 'Reverse engineering', 'USB'],
    links: [repo('qnap-tr002-research')],
    featured: true,
  },
  {
    name: 'CS2CalloutExtractor',
    year: 2025,
    summary: 'Extracts map callouts from Counter-Strike 2 .vpk files using ValveResourceFormat. A CLI with JSON and CSV output, and a NuGet library.',
    tags: ['C#', '.NET', 'NuGet'],
    links: [repo('CS2CalloutExtractor'), { label: 'NuGet', href: 'https://www.nuget.org/packages/CS2CalloutExtractor' }],
    featured: true,
  },
  {
    name: 'Hitta RAM',
    year: 2025,
    summary: 'Finds and compares RAM prices from Swedish retailers. Upload a CSV of modules, filter by speed, capacity, die type and rank, then look up current prices through Prisjakt.',
    tags: ['Next.js', 'Bun', 'Cloudflare Workers'],
    links: [repo('hitta-ram')],
  },
  {
    name: 'Distraction-free blocklist',
    year: 2025,
    summary: 'A uBlock Origin filter list that hides social media feeds and infinite scroll, while keeping messages, single posts, search and profiles usable.',
    tags: ['uBlock Origin', 'Filter list'],
    links: [repo('distraction-free-blocklist')],
  },
  {
    name: 'Project Broban',
    year: 2016,
    summary: 'An isometric 2D game about killing monsters and beating the boss as fast as possible, with an online scoreboard. Made for a project course at KTH.',
    tags: ['C#', 'MonoGame', 'KTH'],
    links: [repo('Project-Broban')],
  },
  {
    name: 'Road Runner',
    year: 2011,
    summary: 'A small SDL game I made for Ludum Dare 21 when I was 14. No documentation whatsoever.',
    tags: ['C++', 'SDL', 'Game jam'],
    links: [repo('Road-Runner')],
  },
];
