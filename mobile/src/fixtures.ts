import type { Answer, Run, Sources, Space } from './catalog.ts'

const knowledge: Record<Space, Answer[]> = {
  Engineering: [
    {
      id: 'copilot-setup',
      kind: 'guide',
      title: 'GitHub Copilot access',
      question: 'How do I get access to GitHub Copilot?',
      keywords: ['github', 'copilot', 'sso', 'onboarding', 'seat', 'catalog', 'editor'],
      summary: 'Request a seat through the IT service catalog.',
      passages: [
        {
          claim: 'Choose Engineering Tools → GitHub Copilot and submit the request to your manager.',
          title: 'Software access',
          location: 'Confluence · IT · Revision 6',
          excerpt:
            'In the IT service catalog, open Engineering Tools and select GitHub Copilot. Seat requests go to your manager for approval.',
        },
        {
          claim:
            'Once approved, sign in to your editor with your company GitHub account and authorize SSO.',
          title: 'Developer onboarding',
          location: 'Confluence · Engineering · Revision 12',
          excerpt:
            'Authorize the organization using SSO when you first sign in to your editor. Use your company GitHub account.',
        },
      ],
    },
    {
      id: 'inc248-04',
      kind: 'incident',
      title: 'Checkout latency',
      question: 'What happened at checkout?',
      keywords: [
        'checkout',
        'payments',
        'timeout',
        '504',
        '8fa21d',
        'pool',
        'gateway',
        'latency',
        'trace',
        '248',
      ],
      summary: 'The payments pool filled 377 ms before the gateway timed out. The cause is still open.',
      passages: [
        {
          claim: 'Payments reported all 40 connections in use.',
          title: 'Payments service',
          location: 'INC-248 · Snapshot #04 · Trace 8fa21d',
          excerpt: '14:32:02.104 UTC · Pool saturated. Active connections 40/40.',
        },
        {
          claim: 'The API gateway returned a 504 on the same trace.',
          title: 'API gateway',
          location: 'INC-248 · Snapshot #04 · Trace 8fa21d',
          excerpt: '14:32:02.481 UTC · POST /checkout · Upstream timeout · HTTP 504.',
        },
      ],
    },
  ],
  Personal: [
    {
      id: 'train-friday',
      kind: 'travel',
      title: 'Weekend away',
      question: 'When should I leave for the train?',
      keywords: ['train', 'leave', 'departure', 'depart', 'station', 'trip', 'friday', 'itinerary'],
      summary: 'Leave by 7:55 AM for Friday’s 8:40 train.',
      passages: [
        {
          title: 'Train reservation',
          claim: 'Allow 25 minutes to reach Union Station.',
          location: 'Travel · Friday.pdf · Page 1',
          excerpt:
            'Northbound express departs Union Station at 8:40 AM. The walk to the station takes about 25 minutes.',
        },
        {
          title: 'Weekend itinerary',
          claim: 'Arrive by 8:20 AM to leave 20 minutes for boarding.',
          location: 'Travel · Itinerary · Friday',
          excerpt: 'Aim to be on the platform 20 minutes before departure to allow time to board.',
        },
      ],
    },
    {
      id: 'packing',
      kind: 'note',
      title: 'Packing list',
      question: 'What should I pack for the weekend?',
      keywords: ['packing', 'pack', 'weekend', 'bring', 'charger', 'jacket'],
      summary: 'Pack a rain jacket, a charger and a refillable water bottle.',
      passages: [
        {
          title: 'Trail notes',
          claim: 'Bring a rain jacket and fill your bottle before the hike.',
          location: 'Personal notes · Saturday',
          excerpt:
            'There are no water stops after the trailhead. A light rain jacket will fit in the side pocket.',
        },
        {
          title: 'Travel checklist',
          claim: 'Remember the phone charger.',
          location: 'Personal notes · Essentials',
          excerpt: 'Add the phone charger to my bag after charging overnight.',
        },
      ],
    },
  ],
}

const runs: Record<Space, Run[]> = {
  Engineering: [
    {
      agent: 'Atlas',
      id: 184,
      title: 'Checkout regression test',
      state: 'Paused',
      summary: 'Atlas prepared a test. The run is paused for desktop review.',
      steps: [
        { label: 'Read evidence snapshot #04', time: '14:35' },
        { label: 'Prepare a regression test', time: '14:38' },
        { label: 'Run isolated tests' },
        { label: 'Report results' },
      ],
    },
    {
      agent: 'Vega',
      id: 183,
      title: 'Release summary',
      state: 'Complete',
      summary: 'Vega summarized the changes in v2.18.4.',
      steps: [
        { label: 'Read release notes', time: '14:29' },
        { label: 'Compare with v2.18.3', time: '14:30' },
        { label: 'Summarize changes', time: '14:31' },
      ],
    },
  ],
  Personal: [
    {
      agent: 'Piper',
      id: 12,
      title: 'Weekend itinerary',
      state: 'Complete',
      summary: 'Piper prepared your departure plan for Friday.',
      steps: [
        { label: 'Read the train reservation', time: '07:03' },
        { label: 'Check travel time', time: '07:04' },
        { label: 'Prepare departure plan', time: '07:06' },
      ],
    },
  ],
}

export const fixtures: Sources = {
  desk: (space) => ({
    version: 1,
    space,
    host: space === 'Engineering' ? 'work-01' : 'travel-laptop',
    items: knowledge[space],
  }),
  agent: (space) => ({
    version: 1,
    space,
    host: space === 'Engineering' ? 'studio-01' : 'home-01',
    items: runs[space],
  }),
}
