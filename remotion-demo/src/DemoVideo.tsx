import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from "remotion";

const bg = "#0f172a";
const amber = "#f59e0b";
const slate = "#94a3b8";
const white = "#ffffff";

const FadeUp: React.FC<{ delay?: number; children: React.ReactNode }> = ({ delay = 0, children }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame - delay, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic)
  });
  const y = interpolate(frame - delay, [0, 20], [20, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic)
  });
  return <div style={{ opacity, transform: `translateY(${y}px)` }}>{children}</div>;
};

const SceneIntro: React.FC = () => (
  <AbsoluteFill style={{ background: bg, color: white, fontFamily: "'DM Sans', system-ui, sans-serif", alignItems: "center", justifyContent: "center" }}>
    <FadeUp>
      <div style={{ textAlign: "center" }}>
        <div style={{ marginBottom: 18, fontSize: 18, letterSpacing: 2, textTransform: "uppercase", color: amber }}>StakeComms</div>
        <h1 style={{ margin: 0, fontSize: 64, lineHeight: 1.05, letterSpacing: -1 }}>Stakeholder Comms Planner</h1>
        <p style={{ marginTop: 18, color: slate, fontSize: 24 }}>Simple at first glance. Powerful every day.</p>
      </div>
    </FadeUp>
  </AbsoluteFill>
);

const SceneFeatures: React.FC = () => {
  const frame = useCurrentFrame();
  const features = ["Stakeholder Registry", "Power/Interest Matrix", "AI Comms Plans", "Risk Assessment", "Timeline Scheduling", "Export JSON / CSV"];
  return (
    <AbsoluteFill style={{ background: bg, color: white, fontFamily: "'DM Sans', system-ui, sans-serif", padding: 120 }}>
      <FadeUp>
        <h2 style={{ margin: 0, fontSize: 50 }}>Built for communication clarity</h2>
      </FadeUp>
      <div style={{ marginTop: 36, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        {features.map((feature, index) => {
          const opacity = interpolate(frame - (8 * index), [0, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return (
            <div key={feature} style={{ opacity, border: `1px solid #334155`, borderRadius: 14, padding: "18px 20px", background: "rgba(30,41,59,0.65)" }}>
              <p style={{ margin: 0, color: "#e2e8f0", fontSize: 22 }}>{feature}</p>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const SceneOutro: React.FC = () => (
  <AbsoluteFill style={{ background: bg, color: white, fontFamily: "'DM Sans', system-ui, sans-serif", alignItems: "center", justifyContent: "center" }}>
    <FadeUp>
      <div style={{ textAlign: "center" }}>
        <h2 style={{ margin: 0, fontSize: 56, lineHeight: 1.05 }}>Plan smarter stakeholder communications</h2>
        <p style={{ marginTop: 16, color: slate, fontSize: 24 }}>Strategic communication, simplified.</p>
        <div style={{ marginTop: 30, display: "inline-block", borderRadius: 12, background: amber, color: bg, padding: "14px 24px", fontWeight: 700, fontSize: 20 }}>
          StakeComms
        </div>
      </div>
    </FadeUp>
  </AbsoluteFill>
);

export const DemoVideo: React.FC = () => (
  <AbsoluteFill>
    <Sequence from={0} durationInFrames={150}>
      <SceneIntro />
    </Sequence>
    <Sequence from={150} durationInFrames={210}>
      <SceneFeatures />
    </Sequence>
    <Sequence from={360} durationInFrames={180}>
      <SceneOutro />
    </Sequence>
  </AbsoluteFill>
);
