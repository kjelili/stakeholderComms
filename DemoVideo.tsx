// Remotion Demo Video for Stakeholder Comms Planner
// --------------------------------------------------
// To render: npx remotion render src/index.tsx DemoVideo out/demo.mp4
//
// Prerequisites:
//   npm create video@latest stakeholder-demo
//   cd stakeholder-demo
//   npm install
//   Copy this file to src/DemoVideo.tsx
//   Update src/Root.tsx to import and register this composition

import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  Sequence,
  Easing,
} from 'remotion';

// ============================================================================
// CONFIG
// ============================================================================
const COLORS = {
  bg: '#0F172A',       // slate-950
  surface: '#1E293B',  // slate-800
  border: '#334155',   // slate-700
  amber: '#F59E0B',
  amberLight: '#FCD34D',
  white: '#FFFFFF',
  slate300: '#CBD5E1',
  slate400: '#94A3B8',
  slate500: '#64748B',
  emerald: '#34D399',
  red: '#F87171',
  blue: '#60A5FA',
};

const FONT = `'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif`;

// ============================================================================
// HELPER COMPONENTS
// ============================================================================
const FadeIn: React.FC<{
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
}> = ({ children, delay = 0, duration = 20, direction = 'up' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  
  const opacity = interpolate(frame - delay, [0, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const dirMap = { up: [30, 0], down: [-30, 0], left: [30, 0], right: [-30, 0], none: [0, 0] };
  const [from, to] = dirMap[direction];
  const translate = interpolate(frame - delay, [0, duration], [from, to], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const transform = direction === 'left' || direction === 'right'
    ? `translateX(${translate}px)`
    : `translateY(${translate}px)`;

  return <div style={{ opacity, transform }}>{children}</div>;
};

const GlowOrb: React.FC<{ x: string; y: string; color: string; size: number }> = ({ x, y, color, size }) => {
  const frame = useCurrentFrame();
  const pulse = interpolate(Math.sin(frame * 0.02), [-1, 1], [0.6, 1]);
  return (
    <div style={{
      position: 'absolute', left: x, top: y,
      width: size, height: size, borderRadius: '50%',
      background: color, filter: `blur(${size * 0.4}px)`, opacity: 0.15 * pulse,
    }} />
  );
};

// ============================================================================
// SCENE 1: INTRO / LOGO REVEAL
// ============================================================================
const Scene1_Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoScale = spring({ frame, fps, config: { damping: 12, stiffness: 80 } });
  const taglineOpacity = interpolate(frame, [30, 50], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const subtitleOpacity = interpolate(frame, [50, 70], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ background: COLORS.bg, fontFamily: FONT, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <GlowOrb x="-10%" y="-10%" color={COLORS.amber} size={400} />
      <GlowOrb x="70%" y="60%" color={COLORS.blue} size={300} />
      
      <div style={{ textAlign: 'center', transform: `scale(${logoScale})` }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16,
            background: `linear-gradient(135deg, ${COLORS.amber}, ${COLORS.amberLight})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={COLORS.bg} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
            </svg>
          </div>
          <span style={{ fontSize: 48, fontWeight: 700, color: COLORS.white, letterSpacing: -1 }}>StakeComms</span>
        </div>
        
        <div style={{ opacity: taglineOpacity }}>
          <p style={{ fontSize: 28, fontWeight: 600, color: COLORS.white, marginBottom: 8 }}>
            Strategic stakeholder communications,{' '}
            <span style={{ color: COLORS.amber }}>simplified.</span>
          </p>
        </div>
        
        <div style={{ opacity: subtitleOpacity }}>
          <p style={{ fontSize: 18, color: COLORS.slate400, maxWidth: 500, margin: '0 auto' }}>
            Plan, manage, and optimize every stakeholder conversation with AI-powered intelligence.
          </p>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ============================================================================
// SCENE 2: FEATURE SHOWCASE
// ============================================================================
const FeatureCard: React.FC<{
  icon: string; title: string; desc: string; delay: number; color: string;
}> = ({ icon, title, desc, delay, color }) => {
  const frame = useCurrentFrame();
  const scale = spring({ frame: frame - delay, fps: 30, config: { damping: 12, stiffness: 100 } });
  const opacity = interpolate(frame - delay, [0, 15], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <div style={{
      background: COLORS.surface, border: `1px solid ${COLORS.border}`,
      borderRadius: 16, padding: '24px 20px', transform: `scale(${Math.max(0, scale)})`, opacity,
      width: 200,
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: 12, marginBottom: 12,
        background: `${color}15`, border: `1px solid ${color}30`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 20,
      }}>{icon}</div>
      <p style={{ fontSize: 14, fontWeight: 600, color: COLORS.white, marginBottom: 4 }}>{title}</p>
      <p style={{ fontSize: 11, color: COLORS.slate500, lineHeight: 1.4 }}>{desc}</p>
    </div>
  );
};

const Scene2_Features: React.FC = () => {
  const features = [
    { icon: '👥', title: 'Stakeholder Registry', desc: 'Map every stakeholder with profiles', color: COLORS.amber },
    { icon: '📊', title: 'Power/Interest Matrix', desc: 'Interactive quadrant visualisation', color: COLORS.blue },
    { icon: '💬', title: 'Comms Plan Builder', desc: 'Targeted communication strategies', color: COLORS.emerald },
    { icon: '🤖', title: 'AI-Powered Planning', desc: 'Claude AI generates strategies', color: COLORS.amberLight },
    { icon: '🛡️', title: 'Risk Assessment', desc: 'Identify and mitigate engagement risks', color: COLORS.red },
    { icon: '📅', title: 'Timeline & Schedule', desc: 'Track all upcoming communications', color: COLORS.blue },
  ];

  return (
    <AbsoluteFill style={{ background: COLORS.bg, fontFamily: FONT, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <GlowOrb x="80%" y="-10%" color={COLORS.amber} size={300} />
      <FadeIn delay={0} direction="up">
        <p style={{ fontSize: 14, fontWeight: 600, color: COLORS.amber, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 8 }}>Everything You Need</p>
        <h2 style={{ fontSize: 36, fontWeight: 700, color: COLORS.white, textAlign: 'center', marginBottom: 40 }}>Six Powerful Modules</h2>
      </FadeIn>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'center', maxWidth: 700 }}>
        {features.map((f, i) => <FeatureCard key={i} {...f} delay={10 + i * 8} />)}
      </div>
    </AbsoluteFill>
  );
};

// ============================================================================
// SCENE 3: MATRIX DEMO
// ============================================================================
const Scene3_Matrix: React.FC = () => {
  const frame = useCurrentFrame();
  const quadrants = [
    { label: 'Manage Closely', color: COLORS.amber, x: 1, y: 0, people: ['CEO', 'VP Eng'] },
    { label: 'Keep Satisfied', color: COLORS.blue, x: 0, y: 0, people: ['Board'] },
    { label: 'Keep Informed', color: COLORS.emerald, x: 1, y: 1, people: ['Dev Team', 'QA'] },
    { label: 'Monitor', color: COLORS.slate500, x: 0, y: 1, people: ['Vendors'] },
  ];

  return (
    <AbsoluteFill style={{ background: COLORS.bg, fontFamily: FONT, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <GlowOrb x="-5%" y="50%" color={COLORS.blue} size={250} />
      <div>
        <FadeIn delay={0}>
          <h2 style={{ fontSize: 32, fontWeight: 700, color: COLORS.white, textAlign: 'center', marginBottom: 8 }}>Stakeholder Matrix</h2>
          <p style={{ fontSize: 16, color: COLORS.slate400, textAlign: 'center', marginBottom: 32 }}>Interactive Power/Interest Grid</p>
        </FadeIn>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, width: 500 }}>
          {quadrants.map((q, i) => {
            const delay = 15 + i * 10;
            const opacity = interpolate(frame - delay, [0, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div key={i} style={{
                opacity, background: `${q.color}08`, border: `1px solid ${q.color}30`,
                borderRadius: 12, padding: 20, minHeight: 100,
              }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: COLORS.white, marginBottom: 8 }}>{q.label}</p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {q.people.map(p => (
                    <span key={p} style={{
                      fontSize: 11, padding: '4px 10px', borderRadius: 8,
                      background: `${COLORS.bg}cc`, border: `1px solid ${COLORS.border}`,
                      color: COLORS.white,
                    }}>{p}</span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ============================================================================
// SCENE 4: AI GENERATION
// ============================================================================
const Scene4_AI: React.FC = () => {
  const frame = useCurrentFrame();
  const typingLength = Math.min(Math.floor((frame - 20) * 1.5), 120);
  const text = "Generating targeted communication strategy for VP Engineering... Analyzing influence level, interest patterns, and preferred channels...";
  const displayText = typingLength > 0 ? text.slice(0, typingLength) : '';
  const cursorBlink = Math.floor(frame / 15) % 2 === 0;

  return (
    <AbsoluteFill style={{ background: COLORS.bg, fontFamily: FONT, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <GlowOrb x="50%" y="20%" color={COLORS.amber} size={350} />
      <div style={{ width: 550, textAlign: 'center' }}>
        <FadeIn delay={0}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '6px 16px', borderRadius: 20,
            background: `${COLORS.amber}15`, border: `1px solid ${COLORS.amber}30`,
            marginBottom: 24,
          }}>
            <span style={{ fontSize: 14 }}>⚡</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: COLORS.amber, textTransform: 'uppercase', letterSpacing: 1 }}>AI-Powered</span>
          </div>
          <h2 style={{ fontSize: 32, fontWeight: 700, color: COLORS.white, marginBottom: 32 }}>
            Intelligent Plan Generation
          </h2>
        </FadeIn>
        
        {/* Terminal-style card */}
        <FadeIn delay={15} direction="up">
          <div style={{
            background: COLORS.surface, border: `1px solid ${COLORS.border}`,
            borderRadius: 16, overflow: 'hidden', textAlign: 'left',
          }}>
            <div style={{ padding: '10px 16px', background: `${COLORS.bg}`, borderBottom: `1px solid ${COLORS.border}`, display: 'flex', gap: 6 }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#EF4444' }} />
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#F59E0B' }} />
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#22C55E' }} />
            </div>
            <div style={{ padding: 20 }}>
              <p style={{ fontSize: 13, color: COLORS.emerald, fontFamily: "'JetBrains Mono', monospace", lineHeight: 1.6 }}>
                {displayText}{cursorBlink ? '█' : ' '}
              </p>
            </div>
          </div>
        </FadeIn>
      </div>
    </AbsoluteFill>
  );
};

// ============================================================================
// SCENE 5: CTA / OUTRO
// ============================================================================
const Scene5_CTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scale = spring({ frame, fps, config: { damping: 10, stiffness: 60 } });

  return (
    <AbsoluteFill style={{ background: COLORS.bg, fontFamily: FONT, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <GlowOrb x="30%" y="30%" color={COLORS.amber} size={500} />
      <GlowOrb x="60%" y="60%" color={COLORS.blue} size={300} />
      
      <div style={{ textAlign: 'center', transform: `scale(${scale})` }}>
        <div style={{
          width: 72, height: 72, borderRadius: 20, margin: '0 auto 24px',
          background: `linear-gradient(135deg, ${COLORS.amber}, ${COLORS.amberLight})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={COLORS.bg} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
          </svg>
        </div>
        
        <h2 style={{ fontSize: 44, fontWeight: 700, color: COLORS.white, marginBottom: 12, letterSpacing: -1 }}>
          Start Planning Today
        </h2>
        <p style={{ fontSize: 18, color: COLORS.slate400, marginBottom: 32, maxWidth: 400, margin: '0 auto 32px' }}>
          Strategic stakeholder communications, simplified with AI.
        </p>
        
        <FadeIn delay={20}>
          <div style={{
            display: 'inline-flex', padding: '14px 32px', borderRadius: 12,
            background: COLORS.amber, color: COLORS.bg,
            fontSize: 16, fontWeight: 600,
          }}>
            Get Started — It's Free
          </div>
        </FadeIn>
      </div>
    </AbsoluteFill>
  );
};

// ============================================================================
// MAIN COMPOSITION
// ============================================================================
// Scene durations (in frames at 30fps):
// Scene 1 (Intro):    0 - 90     (3 seconds)
// Scene 2 (Features): 90 - 210   (4 seconds)
// Scene 3 (Matrix):   210 - 310  (3.3 seconds)
// Scene 4 (AI):       310 - 430  (4 seconds)
// Scene 5 (CTA):      430 - 540  (3.7 seconds)
// Total: 540 frames = 18 seconds at 30fps

export const DemoVideo: React.FC = () => {
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={90}>
        <Scene1_Intro />
      </Sequence>
      <Sequence from={90} durationInFrames={120}>
        <Scene2_Features />
      </Sequence>
      <Sequence from={210} durationInFrames={100}>
        <Scene3_Matrix />
      </Sequence>
      <Sequence from={310} durationInFrames={120}>
        <Scene4_AI />
      </Sequence>
      <Sequence from={430} durationInFrames={110}>
        <Scene5_CTA />
      </Sequence>
    </AbsoluteFill>
  );
};

// ============================================================================
// ROOT REGISTRATION (paste into src/Root.tsx)
// ============================================================================
/*
import { Composition } from 'remotion';
import { DemoVideo } from './DemoVideo';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="DemoVideo"
        component={DemoVideo}
        durationInFrames={540}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
*/
