import type { Script, StudioSettings } from '../types/reed';

export const ANDROID_CAMERA_SCENE = '/src/assets/images/android_camera_scene_1798054217540.jpg';
export const CREATOR_STUDIO_PORTRAIT = '/src/assets/images/creator_studio_portrait_1798054220363.jpg';

export const DEFAULT_SETTINGS: StudioSettings = {
  wpm: 145,
  fontSize: 32,
  fontWeight: 500,
  fontFamily: 'Plus Jakarta Sans',
  textAlign: 'left',
  lineSpacing: 1.5,
  textColor: 'white',
  readingWidth: 85,
  countdown: 3,
  rememberPosition: true,
  mirrorText: false,
  bgTransparency: 75,
  positioning: 'Top-center (near lens)',
  autoStartAfterCountdown: true,
  defaultWindowSize: 'Compact (Android)',
  appearance: 'light',
  hapticFeedback: true,
};

const now = Date.now();
const day = 86_400_000;

export const SEED_SCRIPTS: Script[] = [
  {
    id: 'q4-product-keynote',
    title: 'Q4 Product Keynote',
    updatedAtLabel: 'Today',
    updatedAtTs: now - 3_600_000,
    isRecent: true,
    lastProgress: 0.34,
    body: `Good morning everyone. Today we are sharing three milestones from our engineering team that change how creators record on mobile.

First, we rebuilt our scrolling engine from the ground up so every word glides at a steady, predictable cadence.

Second, we placed your script right beside the camera lens—eliminating eye drift so your delivery feels natural and direct.

Finally, you can adjust your reading pace, font weight, and countdown in seconds before every take.

Over the past quarter, thousands of filmmakers, educators, and founders recorded their launches with REED without needing a second monitor or external glass rig.

Let's walk through what's new in the studio today, starting with adaptive line focus and one-tap overlay positioning.`,
  },
  {
    id: 'weekly-camera-rig',
    title: 'Weekly Camera Rig Breakdown',
    updatedAtLabel: 'Dec 21',
    updatedAtTs: now - 2 * day,
    isRecent: true,
    lastProgress: 0,
    body: `Welcome back to the channel. Before we look at lens focal lengths, let's walk through key light placement and why a single softbox beats three harsh panels every time.

Position your main source roughly forty-five degrees off axis and slightly above eye level. That gentle downward angle creates clean separation along the jawline while keeping catchlights crisp in both eyes.

Next, check your audio distance. Even a modest directional microphone sounds broadcast-ready when placed just out of frame at eighteen inches from your mouth.

Once your framing feels balanced, dock your teleprompter script directly under the front lens so you never lose eye contact with the viewer.`,
  },
  {
    id: 'course-module-03',
    title: 'Course Module 03: Pacing',
    updatedAtLabel: 'Dec 18',
    updatedAtTs: now - 5 * day,
    isRecent: false,
    lastProgress: 0,
    body: `Speaking at 140 words per minute gives your audience room to absorb each point without feeling rushed.

When presenters memorize a dense slide deck, tempo spikes naturally whenever stress rises. A calibrated reading band acts as a quiet metronome that anchors your breathing between clauses.

Try reading your next lesson at 135 WPM first. Notice how deliberate pauses at paragraph breaks carry far more authority than filling silence with rushed transitions.

Your voice should sound like a conversation across a quiet table, not a race against a countdown clock.`,
  },
  {
    id: 'investor-update-dec',
    title: 'Investor Update — December',
    updatedAtLabel: 'Dec 14',
    updatedAtTs: now - 9 * day,
    isRecent: false,
    lastProgress: 0,
    body: `Hi team, here is our concise December update covering growth, product velocity, and Q1 priorities.

Monthly active creators grew thirty-two percent quarter over quarter, led by organic adoption from course instructors and solo product marketers.

Our retention curve improved across every cohort following the launch of saved reading positions and distraction-free scripting.

Looking into Q1, our focus remains on low-latency floating overlays, custom typography presets, and effortless local take reviews.`,
  },
  {
    id: 'podcast-intro-42',
    title: 'Podcast Intro — Episode 42',
    updatedAtLabel: 'Dec 09',
    updatedAtTs: now - 14 * day,
    isRecent: false,
    lastProgress: 0,
    body: `You are listening to Studio Craft, the weekly show about building thoughtful software and clear creative workflows.

In episode forty-two, we sit down with documentary editor Maya Lin to unpack how small pacing adjustments transform viewer retention in the first sixty seconds.

Grab your coffee, settle in, and let's dive right in.`,
  },
  {
    id: 'design-systems-workshop',
    title: 'Design Systems Workshop Welcome',
    updatedAtLabel: 'Dec 02',
    updatedAtTs: now - 21 * day,
    isRecent: false,
    lastProgress: 0,
    body: `Hello everyone and welcome to our live design systems workshop. Over the next ninety minutes, we will audit spacing rhythm, typographic hierarchy, and component ergonomics across mobile and desktop screens.

Every exercise today works directly with real layout tokens so you can apply the exact patterns to your own product teams immediately after we wrap.

Open your starter workbook, keep your notes handy, and feel free to drop questions as we move into section one.`,
  },
];
