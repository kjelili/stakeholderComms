import { useState, useEffect, useReducer } from "react";

// ============================================================================
// CONSTANTS
// ============================================================================
const STORAGE_KEY = "scp-app-data-v2";
const CHANNELS = ["Email", "Slack", "Meeting", "Report", "Dashboard", "Newsletter", "Town Hall", "1:1", "Presentation"];
const TIMELINE_TYPES = [...CHANNELS, "Update", "Feedback Session", "Escalation", "Review"];
const FREQUENCIES = ["Daily", "Weekly", "Bi-weekly", "Monthly", "Quarterly", "As needed"];
const FORMATS = ["Written Report", "Verbal Briefing", "Dashboard", "Email Update", "Presentation", "Video Call"];
const INDUSTRIES = ["Technology", "Healthcare", "Finance", "Construction", "Education", "Government", "Retail", "Manufacturing", "Consulting", "Other"];
const RISK_TYPES = ["Resistance", "Disengagement", "Miscommunication", "Scope Creep", "Trust Deficit", "Information Overload", "Political Conflict"];

// ============================================================================
// DEMO DATA
// ============================================================================
const DEMO_PROJECT = {
  id: "demo-1", name: "Cloud Migration Initiative", description: "Enterprise migration from on-premise infrastructure to AWS cloud platform, affecting all business units.", industry: "Technology", objectives: "Minimise downtime during migration, ensure all stakeholders are informed of timelines and impacts, secure buy-in from resistant teams.", teamSize: "51-200", createdAt: new Date().toISOString(),
  stakeholders: [
    { id: "s1", name: "Sarah Chen", role: "CTO", organization: "Executive Team", influence: "High", interest: "High", attitude: "Supporter", channel: "Meeting", frequency: "Weekly", format: "Verbal Briefing", notes: "Key sponsor, wants weekly progress." },
    { id: "s2", name: "James Rodriguez", role: "VP Engineering", organization: "Engineering", influence: "High", interest: "High", attitude: "Supporter", channel: "Slack", frequency: "Daily", format: "Dashboard", notes: "Hands-on, needs granular updates." },
    { id: "s3", name: "Patricia Wells", role: "CFO", organization: "Finance", influence: "High", interest: "Medium", attitude: "Neutral", channel: "Email", frequency: "Monthly", format: "Written Report", notes: "Focused on budget. Keep updates cost-centric." },
    { id: "s4", name: "David Kim", role: "Head of Security", organization: "InfoSec", influence: "Medium", interest: "High", attitude: "Resistant", channel: "Meeting", frequency: "Bi-weekly", format: "Presentation", notes: "Concerned about data security in the cloud." },
    { id: "s5", name: "Maria Santos", role: "HR Director", organization: "People Ops", influence: "Medium", interest: "Low", attitude: "Neutral", channel: "Email", frequency: "Monthly", format: "Email Update", notes: "Needs to know about team impact and training." },
    { id: "s6", name: "Tom Bradley", role: "Customer Success Lead", organization: "Customer Ops", influence: "Low", interest: "High", attitude: "Supporter", channel: "Slack", frequency: "Weekly", format: "Dashboard", notes: "Wants to ensure no customer-facing downtime." },
  ],
  commsPlans: [
    { stakeholderId: "s1", keyMessages: ["Migration remains on schedule and within budget", "Risk mitigation strategies are in place for each phase", "Executive dashboard available for real-time tracking"], communicationGoal: "Keep Sarah informed as the key sponsor with high-level progress and risk updates to maintain executive confidence.", successMetrics: ["Sponsor satisfaction score above 8/10", "No surprise escalations to board level", "Weekly meeting attendance maintained"], escalationTriggers: ["Budget overrun exceeding 10%", "Timeline slip of more than one week"], toneGuidance: "Confident, concise, and strategic. Lead with outcomes, not technical details.", generatedAt: new Date().toISOString() },
    { stakeholderId: "s4", keyMessages: ["All security protocols exceed current on-premise standards", "Compliance certifications are being transferred and verified", "Dedicated security review gate before each migration phase"], communicationGoal: "Address David's security concerns proactively with evidence-based assurance and involvement in review processes.", successMetrics: ["Security sign-off obtained for each phase", "Zero critical security findings post-migration", "Active participation in review sessions"], escalationTriggers: ["Unresolved security concern for more than 48 hours", "Missed security review session"], toneGuidance: "Empathetic and evidence-based. Acknowledge concerns directly, provide data-driven reassurance, and invite collaboration.", generatedAt: new Date().toISOString() },
  ],
  risks: [
    { id: "r1", stakeholderId: "s4", riskType: "Resistance", severity: "High", description: "Head of Security may block or delay migration phases due to unresolved security concerns about cloud data residency.", mitigation: "Schedule dedicated security deep-dives, include InfoSec team in architecture reviews, provide independent security audit results." },
    { id: "r2", stakeholderId: "s3", riskType: "Disengagement", severity: "Medium", description: "CFO may disengage if costs appear to be escalating without clear ROI justification.", mitigation: "Provide monthly cost-benefit analysis, show projected savings trajectory, flag budget variances early with context." },
    { id: "r3", stakeholderId: "", riskType: "Miscommunication", severity: "Medium", description: "Multiple channels and stakeholder groups risk information inconsistency across teams.", mitigation: "Centralise communications through a single source of truth dashboard, establish a comms calendar, designate comms owners per group." },
  ],
  timeline: [
    { id: "t1", stakeholderId: "s1", type: "Meeting", date: "2026-03-20", notes: "Weekly sponsor update - Phase 1 kickoff review", status: "Planned" },
    { id: "t2", stakeholderId: "s4", type: "Presentation", date: "2026-03-22", notes: "Security architecture review for Phase 1 workloads", status: "Planned" },
    { id: "t3", stakeholderId: "s3", type: "Report", date: "2026-03-31", notes: "Monthly cost report with migration ROI projections", status: "Planned" },
    { id: "t4", stakeholderId: "", type: "Newsletter", date: "2026-03-25", notes: "All-hands migration update with timeline and FAQs", status: "In Progress" },
    { id: "t5", stakeholderId: "s2", type: "Update", date: "2026-03-18", notes: "Daily engineering standup - migration blockers", status: "Completed" },
  ],
};

// ============================================================================
// STORAGE
// ============================================================================
async function loadData() {
  try {
    if (typeof window !== "undefined" && window.storage?.get) {
      const r = await window.storage.get(STORAGE_KEY);
      return r ? JSON.parse(r.value) : null;
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
async function saveData(data) {
  try {
    if (typeof window !== "undefined" && window.storage?.set) {
      await window.storage.set(STORAGE_KEY, JSON.stringify(data));
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Save:", e);
  }
}

// ============================================================================
// REDUCER
// ============================================================================
const INIT = { projects: [], activeProjectId: null, currentView: "landing" };

function reducer(state, action) {
  const ap = state.activeProjectId;
  const mapP = fn => ({ ...state, projects: state.projects.map(p => p.id === ap ? fn(p) : p) });
  switch (action.type) {
    case "LOAD": return { ...action.payload };
    case "VIEW": return { ...state, currentView: action.payload };
    case "ADD_PROJECT": {
      const p = { id: Date.now().toString(), ...action.payload, stakeholders: [], commsPlans: [], risks: [], timeline: [], createdAt: new Date().toISOString() };
      return { ...state, projects: [...state.projects, p], activeProjectId: p.id, currentView: "dashboard" };
    }
    case "LOAD_DEMO": {
      const exists = state.projects.find(p => p.id === "demo-1");
      if (exists) return { ...state, activeProjectId: "demo-1", currentView: "dashboard" };
      return { ...state, projects: [...state.projects, DEMO_PROJECT], activeProjectId: "demo-1", currentView: "dashboard" };
    }
    case "SELECT_PROJECT": return { ...state, activeProjectId: action.payload, currentView: "dashboard" };
    case "DELETE_PROJECT": {
      const ps = state.projects.filter(p => p.id !== action.payload);
      return { ...state, projects: ps, activeProjectId: ps.length ? ps[0].id : null, currentView: ps.length ? "dashboard" : "landing" };
    }
    case "ADD_STAKEHOLDER": return mapP(p => ({ ...p, stakeholders: [...p.stakeholders, { id: Date.now().toString(), ...action.payload }] }));
    case "UPDATE_STAKEHOLDER": return mapP(p => ({ ...p, stakeholders: p.stakeholders.map(s => s.id === action.payload.id ? { ...s, ...action.payload } : s) }));
    case "DELETE_STAKEHOLDER": return mapP(p => ({ ...p, stakeholders: p.stakeholders.filter(s => s.id !== action.payload), commsPlans: p.commsPlans.filter(c => c.stakeholderId !== action.payload) }));
    case "SET_COMMS": return mapP(p => ({ ...p, commsPlans: action.payload }));
    case "ADD_RISK": return mapP(p => ({ ...p, risks: [...p.risks, { id: Date.now().toString(), ...action.payload }] }));
    case "DELETE_RISK": return mapP(p => ({ ...p, risks: p.risks.filter(r => r.id !== action.payload) }));
    case "SET_TIMELINE": return mapP(p => ({ ...p, timeline: action.payload }));
    default: return state;
  }
}

// ============================================================================
// SVG ICONS (each path is a separate element for correct rendering)
// ============================================================================
const I = ({ paths, size = 20, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {paths.map((d, i) => <path key={i} d={d} />)}
  </svg>
);
const Ic = {
  Home: (p) => <I {...p} paths={["M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z","M9 22V12h6v10"]} />,
  Users: (p) => <svg width={p?.size||20} height={p?.size||20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p?.className||""}><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>,
  Grid: (p) => <I {...p} paths={["M3 3h7v7H3z","M14 3h7v7h-7z","M14 14h7v7h-7z","M3 14h7v7H3z"]} />,
  Msg: (p) => <I {...p} paths={["M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"]} />,
  Shield: (p) => <I {...p} paths={["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"]} />,
  Cal: (p) => <svg width={p?.size||20} height={p?.size||20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p?.className||""}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  Down: (p) => <I {...p} paths={["M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4","M7 10l5 5 5-5","M12 15V3"]} />,
  Plus: (p) => <I {...p} paths={["M12 5v14","M5 12h14"]} />,
  X: (p) => <I {...p} paths={["M18 6L6 18","M6 6l12 12"]} />,
  Trash: (p) => <I {...p} paths={["M3 6h18","M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"]} />,
  Edit: (p) => <I {...p} paths={["M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7","M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"]} />,
  Star: (p) => <I {...p} paths={["M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"]} />,
  Menu: (p) => <I {...p} paths={["M3 12h18","M3 6h18","M3 18h18"]} />,
  ChevR: (p) => <I {...p} paths={["M9 18l6-6-6-6"]} />,
  Check: (p) => <I {...p} paths={["M20 6L9 17l-5-5"]} />,
  Warn: (p) => <I {...p} paths={["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z","M12 9v4","M12 17h.01"]} />,
  Target: (p) => <svg width={p?.size||20} height={p?.size||20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p?.className||""}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>,
  Zap: (p) => <I {...p} paths={["M13 2L3 14h9l-1 8 10-12h-9l1-8z"]} />,
  Dash: (p) => <I {...p} paths={["M3 3h18v18H3z","M3 9h18","M9 21V9"]} />,
};

// ============================================================================
// UI PRIMITIVES
// ============================================================================
const cn = (...c) => c.filter(Boolean).join(" ");

const Btn = ({ children, v = "primary", sz = "md", className = "", ...props }) => {
  const base = "inline-flex items-center justify-center min-h-11 font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-offset-slate-950 disabled:opacity-40 disabled:pointer-events-none select-none";
  const vs = {
    primary: "bg-amber-500 text-slate-900 hover:bg-amber-400 focus:ring-amber-500 shadow-sm hover:shadow-md",
    secondary: "bg-slate-800 text-slate-100 hover:bg-slate-700 focus:ring-slate-600 border border-slate-700",
    ghost: "text-slate-400 hover:bg-slate-800/80 hover:text-white focus:ring-slate-600",
    danger: "bg-red-600/90 text-white hover:bg-red-500 focus:ring-red-500",
    outline: "border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white hover:border-slate-600 focus:ring-slate-600",
  };
  const szs = { sm: "px-3 py-1.5 text-xs rounded-md gap-1.5", md: "px-4 py-2 text-sm rounded-lg gap-2", lg: "px-6 py-3 text-base rounded-xl gap-2.5" };
  return <button className={cn(base, vs[v], szs[sz], className)} {...props}>{children}</button>;
};

const Badge = ({ children, c = "slate", className = "" }) => {
  const cs = { slate:"bg-slate-700/60 text-slate-300", amber:"bg-amber-500/15 text-amber-400 border border-amber-500/25", green:"bg-emerald-500/15 text-emerald-400 border border-emerald-500/25", red:"bg-red-500/15 text-red-400 border border-red-500/25", blue:"bg-blue-500/15 text-blue-400 border border-blue-500/25", purple:"bg-violet-500/15 text-violet-400 border border-violet-500/25" };
  return <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium leading-tight", cs[c], className)}>{children}</span>;
};

const Card = ({ children, className = "", onClick, ...props }) => (
  <div className={cn("bg-slate-800/40 border border-slate-700/40 rounded-xl", onClick && "cursor-pointer hover:border-slate-600 hover:bg-slate-800/60 transition-all duration-200", className)} onClick={onClick} {...props}>{children}</div>
);

const Inp = ({ label, error, className = "", ...props }) => (
  <div className={cn("space-y-1.5", className)}>
    {label && <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</label>}
    <input className={cn("w-full px-3 py-2.5 bg-slate-900/60 border rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500/40 transition-all", error ? "border-red-500/60" : "border-slate-700/60")} {...props} />
    {error && <p className="text-[11px] text-red-400">{error}</p>}
  </div>
);

const Sel = ({ label, options, className = "", ...props }) => (
  <div className={cn("space-y-1.5", className)}>
    {label && <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</label>}
    <select className="w-full px-3 py-2.5 bg-slate-900/60 border border-slate-700/60 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500/40 transition-all" style={{appearance:"none",backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,backgroundRepeat:"no-repeat",backgroundPosition:"right 12px center",paddingRight:"36px"}} {...props}>
      {options.map(o => <option key={typeof o==="string"?o:o.value} value={typeof o==="string"?o:o.value}>{typeof o==="string"?o:o.label}</option>)}
    </select>
  </div>
);

const Txt = ({ label, className = "", ...props }) => (
  <div className={cn("space-y-1.5", className)}>
    {label && <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</label>}
    <textarea className="w-full px-3 py-2.5 bg-slate-900/60 border border-slate-700/60 rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500/40 transition-all resize-none" rows={3} {...props} />
  </div>
);

const Modal = ({ open, onClose, title, children, wide }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title} className={cn("relative bg-[#1a2236] border border-slate-700/60 rounded-2xl shadow-2xl w-full max-h-[85vh] overflow-y-auto", wide ? "max-w-2xl" : "max-w-lg")} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/40">
          <h3 className="text-base font-semibold text-white">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close modal" className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-slate-700/60 transition-colors"><Ic.X size={16} /></button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
};

const Empty = ({ icon: IC, title, desc, action }) => (
  <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
    <div className="w-14 h-14 rounded-2xl bg-slate-800/60 border border-slate-700/40 flex items-center justify-center mb-4"><IC size={24} className="text-slate-600" /></div>
    <h3 className="text-base font-medium text-slate-300 mb-1">{title}</h3>
    <p className="text-sm text-slate-500 mb-6 max-w-xs">{desc}</p>
    {action}
  </div>
);

// ============================================================================
// LANDING
// ============================================================================
const Landing = ({ onStart, onDemo }) => {
  const [vis, setVis] = useState(false);
  useEffect(() => { const t = setTimeout(() => setVis(true), 80); return () => clearTimeout(t); }, []);
  const feats = [
    { ic: Ic.Users, t: "Stakeholder Registry", d: "Map every stakeholder with influence, interest, and engagement profiles." },
    { ic: Ic.Grid, t: "Power/Interest Matrix", d: "Visualise stakeholder positions on an interactive quadrant grid." },
    { ic: Ic.Msg, t: "Comms Plan Builder", d: "Build targeted communication strategies for each stakeholder group." },
    { ic: Ic.Star, t: "AI-Powered Planning", d: "Generate tailored comms strategies powered by Claude AI analysis." },
    { ic: Ic.Shield, t: "Risk Assessment", d: "Identify and mitigate stakeholder engagement risks proactively." },
    { ic: Ic.Cal, t: "Timeline & Schedule", d: "Track upcoming communications with a clear timeline overview." },
  ];
  return (
    <div className="min-h-screen bg-slate-950 overflow-hidden">
      <div className="fixed inset-0 pointer-events-none"><div className="absolute -top-32 -left-32 w-[500px] h-[500px] bg-amber-500/[0.04] rounded-full blur-[100px]" /><div className="absolute -bottom-32 -right-32 w-[400px] h-[400px] bg-sky-500/[0.03] rounded-full blur-[100px]" /></div>
      <nav className={cn("relative z-10 flex items-center justify-between px-6 md:px-12 py-5 transition-all duration-700", vis ? "opacity-100" : "opacity-0 -translate-y-3")}>
        <div className="flex items-center gap-2.5"><div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20"><Ic.Target size={16} className="text-slate-900" /></div><span className="text-lg font-bold text-white tracking-tight">StakeComms</span></div>
        <Btn onClick={onStart} sz="sm">Get Started</Btn>
      </nav>
      <section className={cn("relative z-10 px-6 md:px-12 pt-16 md:pt-24 pb-14 max-w-6xl mx-auto transition-all duration-1000", vis ? "opacity-100" : "opacity-0 translate-y-6")} style={{transitionDelay:"150ms"}}>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 mb-6"><Ic.Zap size={13} className="text-amber-400" /><span className="text-[11px] font-semibold text-amber-400 tracking-widest uppercase">AI-Powered Communications Planning</span></div>
        <h1 className="text-4xl md:text-6xl lg:text-[4.5rem] font-bold text-white leading-[1.05] tracking-tight mb-6">Strategic stakeholder<br /><span className="bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 bg-clip-text text-transparent">communications,</span><br />simplified.</h1>
        <p className="text-lg md:text-xl text-slate-400 max-w-2xl mb-10 leading-relaxed">Map stakeholders, build targeted communication plans, assess engagement risks, and keep every conversation on track — all in one intelligent workspace.</p>
        <div className="flex flex-wrap gap-3"><Btn onClick={onStart} sz="lg"><Ic.Plus size={18} /> Create Your First Plan</Btn><Btn v="outline" sz="lg" onClick={onDemo}>View Demo Project</Btn></div>
        <div className="grid grid-cols-3 gap-2.5 mt-8 max-w-md">
          {[["6","Core modules"],["1","Unified workspace"],["100%","Responsive"]].map(([v,t])=>(
            <Card key={t} className="p-3 text-center bg-slate-900/35">
              <p className="text-base font-semibold text-amber-400">{v}</p>
              <p className="text-[11px] text-slate-500">{t}</p>
            </Card>
          ))}
        </div>
      </section>
      <section className={cn("relative z-10 px-6 md:px-12 pb-28 max-w-6xl mx-auto transition-all duration-1000", vis ? "opacity-100" : "opacity-0 translate-y-6")} style={{transitionDelay:"400ms"}}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {feats.map((f, i) => (
            <div key={i} className="group p-5 rounded-2xl bg-slate-900/30 border border-slate-800/60 hover:border-slate-700 transition-all duration-300">
              <div className="w-9 h-9 rounded-xl bg-slate-800/60 border border-slate-700/40 flex items-center justify-center mb-3 group-hover:border-amber-500/30 group-hover:bg-amber-500/10 transition-colors"><f.ic size={18} className="text-slate-500 group-hover:text-amber-400 transition-colors" /></div>
              <h3 className="text-sm font-semibold text-white mb-1">{f.t}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{f.d}</p>
            </div>
          ))}
        </div>
      </section>
      <footer className="relative z-10 px-6 md:px-12 py-6 border-t border-slate-800/30"><div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3"><p className="text-xs text-slate-600">Built with precision. Powered by Claude AI.</p><p className="text-xs text-slate-700">StakeComms v2.0</p></div></footer>
    </div>
  );
};

// ============================================================================
// SETUP
// ============================================================================
const Setup = ({ onSubmit, onCancel }) => {
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ name: "", description: "", industry: "Technology", objectives: "", teamSize: "1-10" });
  const u = (k, v) => setF(p => ({ ...p, [k]: v }));
  return (
    <div className="max-w-md mx-auto w-full">
      <div className="mb-8"><h2 className="text-2xl font-bold text-white mb-3">New Project</h2><div className="flex gap-2">{[0,1].map(i => <div key={i} className={cn("h-1 flex-1 rounded-full transition-colors duration-300", i<=step?"bg-amber-500":"bg-slate-800")} />)}</div></div>
      <Card className="p-6">
        <p className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-4">{step===0?"Project Details":"Goals & Context"}</p>
        {step===0 ? (
          <div className="space-y-4">
            <Inp label="Project Name" placeholder="e.g., Cloud Migration Initiative" value={f.name} onChange={e=>u("name",e.target.value)} />
            <Txt label="Description" placeholder="Brief project overview..." value={f.description} onChange={e=>u("description",e.target.value)} />
            <Sel label="Industry" options={INDUSTRIES} value={f.industry} onChange={e=>u("industry",e.target.value)} />
          </div>
        ) : (
          <div className="space-y-4">
            <Txt label="Key Objectives" placeholder="What are the main communication goals?" value={f.objectives} onChange={e=>u("objectives",e.target.value)} />
            <Sel label="Team Size" options={["1-10","11-50","51-200","200+"]} value={f.teamSize} onChange={e=>u("teamSize",e.target.value)} />
          </div>
        )}
        <div className="flex justify-between mt-6">
          {step>0?<Btn v="ghost" onClick={()=>setStep(0)}>Back</Btn>:<Btn v="ghost" onClick={onCancel}>Cancel</Btn>}
          {step<1?<Btn onClick={()=>setStep(1)} disabled={!f.name.trim()}>Continue</Btn>:<Btn onClick={()=>onSubmit(f)} disabled={!f.name.trim()}>Create Project</Btn>}
        </div>
      </Card>
    </div>
  );
};

// ============================================================================
// DASHBOARD
// ============================================================================
const Dashboard = ({ project, dispatch }) => {
  const { stakeholders=[], commsPlans=[], risks=[], timeline=[] } = project;
  const hi = risks.filter(r=>r.severity==="High").length;
  const up = timeline.filter(t=>t.status!=="Completed").length;
  const att = {Supporter:0,Neutral:0,Resistant:0}; stakeholders.forEach(s=>{att[s.attitude]++});
  const inf = {High:0,Medium:0,Low:0}; stakeholders.forEach(s=>{inf[s.influence]++});
  const Bar = ({label,val,total,bg}) => (<div><div className="flex justify-between text-xs mb-1"><span className="text-slate-400">{label}</span><span className="text-white font-medium">{val}</span></div><div className="h-2 bg-slate-900 rounded-full overflow-hidden"><div className={cn("h-full rounded-full transition-all duration-500",bg)} style={{width:`${total?(val/total)*100:0}%`}}/></div></div>);
  return (
    <div>
      <div className="mb-6"><h2 className="text-xl font-bold text-white mb-1">Dashboard</h2><p className="text-sm text-slate-500">{project.description||"Project overview."}</p></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        {[[`${stakeholders.length}`, "Stakeholders", Ic.Users, "text-amber-400"],[`${commsPlans.length}`, "Comms Plans", Ic.Msg, "text-blue-400"],[`${hi}`, "High Risks", Ic.Warn, hi>0?"text-red-400":"text-emerald-400"],[`${up}`, "Upcoming", Ic.Cal, "text-violet-400"]].map(([val,label,IC,col])=>(
          <Card key={label} className="p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</span><IC size={16} className="text-slate-600"/></div><p className={cn("text-2xl font-bold",col)}>{val}</p></Card>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Card className="p-5"><h3 className="text-sm font-semibold text-white mb-4">Stakeholder Attitudes</h3>{stakeholders.length===0?<p className="text-xs text-slate-600">No stakeholders yet.</p>:<div className="space-y-3"><Bar label="Supporter" val={att.Supporter} total={stakeholders.length} bg="bg-emerald-500"/><Bar label="Neutral" val={att.Neutral} total={stakeholders.length} bg="bg-slate-500"/><Bar label="Resistant" val={att.Resistant} total={stakeholders.length} bg="bg-red-500"/></div>}</Card>
        <Card className="p-5"><h3 className="text-sm font-semibold text-white mb-4">Influence Distribution</h3>{stakeholders.length===0?<p className="text-xs text-slate-600">No stakeholders yet.</p>:<div className="space-y-3"><Bar label="High" val={inf.High} total={stakeholders.length} bg="bg-amber-500"/><Bar label="Medium" val={inf.Medium} total={stakeholders.length} bg="bg-blue-500"/><Bar label="Low" val={inf.Low} total={stakeholders.length} bg="bg-slate-500"/></div>}</Card>
      </div>
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4"><h3 className="text-sm font-semibold text-white">Upcoming Communications</h3>{timeline.length>0&&<Btn v="ghost" sz="sm" onClick={()=>dispatch({type:"VIEW",payload:"timeline"})}>View All <Ic.ChevR size={14}/></Btn>}</div>
        {up===0?<p className="text-xs text-slate-600 py-4 text-center">No upcoming communications.</p>:(
          <div className="space-y-2">{timeline.filter(t=>t.status!=="Completed").sort((a,b)=>new Date(a.date)-new Date(b.date)).slice(0,4).map(t=>{
            const nm=stakeholders.find(s=>s.id===t.stakeholderId)?.name||"All";
            return <div key={t.id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-slate-900/40 border border-slate-800/40"><div className={cn("w-2 h-2 rounded-full shrink-0",t.status==="In Progress"?"bg-amber-400":"bg-blue-400")}/><div className="flex-1 min-w-0"><p className="text-xs font-medium text-white truncate">{t.type} — {nm}</p><p className="text-[11px] text-slate-500">{t.date?new Date(t.date).toLocaleDateString("en-GB",{day:"numeric",month:"short"}):"TBD"}</p></div><Badge c={t.status==="In Progress"?"amber":"blue"}>{t.status}</Badge></div>;
          })}</div>
        )}
      </Card>
    </div>
  );
};

// ============================================================================
// STAKEHOLDERS
// ============================================================================
const SForm = ({ initial, onSubmit, onCancel }) => {
  const [f,setF]=useState(initial||{name:"",role:"",organization:"",influence:"Medium",interest:"Medium",attitude:"Neutral",channel:"Email",frequency:"Monthly",format:"Email Update",notes:""});
  const u=(k,v)=>setF(p=>({...p,[k]:v}));
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><Inp label="Name" placeholder="Jane Smith" value={f.name} onChange={e=>u("name",e.target.value)}/><Inp label="Role" placeholder="VP Engineering" value={f.role} onChange={e=>u("role",e.target.value)}/></div>
      <Inp label="Organisation" placeholder="Acme Corp" value={f.organization} onChange={e=>u("organization",e.target.value)}/>
      <div className="grid grid-cols-3 gap-3"><Sel label="Influence" options={["High","Medium","Low"]} value={f.influence} onChange={e=>u("influence",e.target.value)}/><Sel label="Interest" options={["High","Medium","Low"]} value={f.interest} onChange={e=>u("interest",e.target.value)}/><Sel label="Attitude" options={["Supporter","Neutral","Resistant"]} value={f.attitude} onChange={e=>u("attitude",e.target.value)}/></div>
      <div className="grid grid-cols-3 gap-3"><Sel label="Channel" options={CHANNELS} value={f.channel} onChange={e=>u("channel",e.target.value)}/><Sel label="Frequency" options={FREQUENCIES} value={f.frequency} onChange={e=>u("frequency",e.target.value)}/><Sel label="Format" options={FORMATS} value={f.format} onChange={e=>u("format",e.target.value)}/></div>
      <Txt label="Notes" placeholder="Additional context..." value={f.notes} onChange={e=>u("notes",e.target.value)}/>
      <div className="flex justify-end gap-3 pt-2"><Btn v="ghost" onClick={onCancel}>Cancel</Btn><Btn onClick={()=>onSubmit(f)} disabled={!f.name.trim()}>{initial?"Update":"Add Stakeholder"}</Btn></div>
    </div>
  );
};

const attC=a=>a==="Supporter"?"green":a==="Resistant"?"red":"slate";
const infC=i=>i==="High"?"amber":i==="Medium"?"blue":"slate";

const Stakeholders = ({ stakeholders, dispatch }) => {
  const [show,setShow]=useState(false); const [ed,setEd]=useState(null); const [q,setQ]=useState("");
  const fl=stakeholders.filter(s=>`${s.name} ${s.role} ${s.organization}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6"><div><h2 className="text-xl font-bold text-white">Stakeholders</h2><p className="text-sm text-slate-500">{stakeholders.length} registered</p></div><div className="flex gap-2 w-full sm:w-auto"><Inp placeholder="Search..." value={q} onChange={e=>setQ(e.target.value)} className="flex-1 sm:w-48"/><Btn onClick={()=>setShow(true)}><Ic.Plus size={15}/> Add</Btn></div></div>
      {stakeholders.length===0?<Empty icon={Ic.Users} title="No stakeholders yet" desc="Add your first stakeholder to start building communication plans." action={<Btn onClick={()=>setShow(true)}><Ic.Plus size={15}/> Add Stakeholder</Btn>}/>:(
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">{fl.map(s=>(
          <Card key={s.id} className="p-4 group">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2.5"><div className={cn("w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0",s.attitude==="Supporter"?"bg-emerald-500/15 text-emerald-400 border border-emerald-500/20":s.attitude==="Resistant"?"bg-red-500/15 text-red-400 border border-red-500/20":"bg-slate-700/40 text-slate-300 border border-slate-600/30")}>{s.name.charAt(0)}</div><div className="min-w-0"><h3 className="text-sm font-semibold text-white truncate">{s.name}</h3><p className="text-[11px] text-slate-500 truncate">{s.role}{s.organization?` · ${s.organization}`:""}</p></div></div>
              <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"><button onClick={()=>{setEd(s);setShow(true)}} className="p-1.5 rounded-md text-slate-500 hover:text-white hover:bg-slate-700/60 transition-colors"><Ic.Edit size={13}/></button><button onClick={()=>dispatch({type:"DELETE_STAKEHOLDER",payload:s.id})} className="p-1.5 rounded-md text-slate-500 hover:text-red-400 hover:bg-slate-700/60 transition-colors"><Ic.Trash size={13}/></button></div>
            </div>
            <div className="flex flex-wrap gap-1 mb-2.5"><Badge c={infC(s.influence)}>{s.influence} Infl.</Badge><Badge c={s.interest==="High"?"purple":"slate"}>{s.interest} Int.</Badge><Badge c={attC(s.attitude)}>{s.attitude}</Badge></div>
            <p className="text-[11px] text-slate-600">{s.channel} · {s.frequency} · {s.format}</p>
          </Card>
        ))}</div>
      )}
      <Modal open={show} onClose={()=>{setShow(false);setEd(null)}} title={ed?"Edit Stakeholder":"Add Stakeholder"} wide>
        <SForm initial={ed} onSubmit={d=>{if(ed)dispatch({type:"UPDATE_STAKEHOLDER",payload:{...d,id:ed.id}});else dispatch({type:"ADD_STAKEHOLDER",payload:d});setShow(false);setEd(null)}} onCancel={()=>{setShow(false);setEd(null)}}/>
      </Modal>
    </div>
  );
};

// ============================================================================
// MATRIX
// ============================================================================
const MatrixView = ({ stakeholders }) => {
  const toN=l=>l==="High"?3:l==="Medium"?2:1;
  const qs=[{l:"Manage Closely",d:"High Power · High Interest",bg:"from-amber-500/8 to-transparent",br:"border-amber-500/20"},{l:"Keep Satisfied",d:"High Power · Low Interest",bg:"from-blue-500/8 to-transparent",br:"border-blue-500/20"},{l:"Keep Informed",d:"Low Power · High Interest",bg:"from-emerald-500/8 to-transparent",br:"border-emerald-500/20"},{l:"Monitor",d:"Low Power · Low Interest",bg:"from-slate-500/8 to-transparent",br:"border-slate-500/20"}];
  const getQ=s=>{const inf=toN(s.influence),int=toN(s.interest);if(inf>=2&&int>=2)return 0;if(inf>=2&&int<2)return 1;if(inf<2&&int>=2)return 2;return 3};
  const g=[[],[],[],[]]; stakeholders.forEach(s=>g[getQ(s)].push(s));
  const order=[1,0,3,2];
  return (
    <div>
      <div className="mb-6"><h2 className="text-xl font-bold text-white">Stakeholder Matrix</h2><p className="text-sm text-slate-500">Power/Interest grid</p></div>
      {stakeholders.length===0?<Empty icon={Ic.Grid} title="No data" desc="Add stakeholders to see them on the matrix."/>:(
        <div>
          <div className="text-center mb-2"><span className="text-[10px] font-semibold text-slate-600 uppercase tracking-widest">← Low Interest &nbsp;&nbsp;&nbsp; High Interest →</span></div>
          <div className="flex"><div className="flex items-center pr-2" style={{writingMode:"vertical-rl",transform:"rotate(180deg)"}}><span className="text-[10px] font-semibold text-slate-600 uppercase tracking-widest">← Low Power &nbsp;&nbsp;&nbsp; High Power →</span></div>
            <div className="flex-1 grid grid-cols-2 gap-2">{order.map(qi=>(
              <Card key={qi} className={cn("p-4 min-h-[160px] bg-gradient-to-br",qs[qi].bg,qs[qi].br)}>
                <h4 className="text-xs font-semibold text-white mb-0.5">{qs[qi].l}</h4><p className="text-[10px] text-slate-600 mb-3">{qs[qi].d}</p>
                <div className="flex flex-wrap gap-1.5">{g[qi].map(s=><div key={s.id} className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-900/50 border border-slate-700/40"><div className={cn("w-1.5 h-1.5 rounded-full",s.attitude==="Supporter"?"bg-emerald-400":s.attitude==="Resistant"?"bg-red-400":"bg-slate-400")}/><span className="text-[11px] font-medium text-slate-200">{s.name}</span></div>)}{g[qi].length===0&&<p className="text-[11px] text-slate-700 italic">Empty</p>}</div>
              </Card>
            ))}</div>
          </div>
          <div className="flex items-center gap-5 mt-3 justify-center">{[["Supporter","bg-emerald-400"],["Neutral","bg-slate-400"],["Resistant","bg-red-400"]].map(([l,c])=><div key={l} className="flex items-center gap-1.5"><div className={cn("w-2 h-2 rounded-full",c)}/><span className="text-[11px] text-slate-500">{l}</span></div>)}</div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// COMMS + RISKS + TIMELINE + EXPORT (compact implementations)
// ============================================================================
const Comms = ({ project, dispatch }) => {
  const {stakeholders,commsPlans=[]}=project; const [busy,setBusy]=useState(false); const [ep,setEp]=useState(null); const [msg,setMsg]=useState("");
  const gp=sid=>commsPlans.find(p=>p.stakeholderId===sid);
  const gen=async s=>{setBusy(true);setMsg("");let plan;try{const configuredProxy=import.meta.env.VITE_ANTHROPIC_PROXY_URL;const apiKey=import.meta.env.VITE_ANTHROPIC_API_KEY;const endpoint=configuredProxy||(!apiKey?"/api/anthropic/messages":"https://api.anthropic.com/v1/messages");const usingProxy=endpoint.startsWith("/")||endpoint.includes("/api/anthropic/messages");const headers={"Content-Type":"application/json",...(usingProxy?{}:{"x-api-key":apiKey,"anthropic-version":"2023-06-01"})};if(!usingProxy&&!apiKey)throw new Error("Missing VITE_ANTHROPIC_API_KEY");const r=await fetch(endpoint,{method:"POST",headers,body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,messages:[{role:"user",content:`Generate a stakeholder communication plan. Return ONLY valid JSON: {"keyMessages":["..."],"communicationGoal":"...","successMetrics":["..."],"escalationTriggers":["..."],"toneGuidance":"..."}\n\nStakeholder: ${s.name}, Role: ${s.role}, Org: ${s.organization}, Influence: ${s.influence}, Interest: ${s.interest}, Attitude: ${s.attitude}, Channel: ${s.channel}, Freq: ${s.frequency}\nProject: ${project.name} — ${project.description}\nIndustry: ${project.industry}\nObjectives: ${project.objectives}`}]})});if(!r.ok)throw new Error(`Anthropic request failed: ${r.status}`);const d=await r.json();const t=d.content?.map(i=>i.text||"").join("")||"";plan=JSON.parse(t.replace(/```json|```/g,"").trim())}catch{plan={keyMessages:["Project progress and milestone updates","Impact on their area of responsibility","Opportunities for input and feedback"],communicationGoal:`Keep ${s.name} informed via ${s.frequency.toLowerCase()} ${s.channel.toLowerCase()} communications.`,successMetrics:["Response rate to updates","Engagement in feedback","Alignment with goals"],escalationTriggers:["Missed two consecutive communications","Expressed concerns"],toneGuidance:s.attitude==="Resistant"?"Empathetic, solution-focused.":"Collaborative, transparent."};setMsg("AI request unavailable. Generated a high-quality fallback plan instead. Configure Vercel/server proxy or API key for live AI output.")}finally{dispatch({type:"SET_COMMS",payload:[...commsPlans.filter(p=>p.stakeholderId!==s.id),{stakeholderId:s.id,...plan,generatedAt:new Date().toISOString()}]});setBusy(false)}};
  const genAll=async()=>{for(const s of stakeholders){if(!gp(s.id))await gen(s)}};
  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6"><div><h2 className="text-xl font-bold text-white">Communications Plan</h2><p className="text-sm text-slate-500">{commsPlans.length}/{stakeholders.length} plans</p></div>{stakeholders.length>0&&<Btn onClick={genAll} disabled={busy}><Ic.Star size={15}/> {busy?"Generating...":"Auto-Generate All"}</Btn>}</div>
      {msg&&<div className="mb-4 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-300">{msg}</div>}
      {stakeholders.length===0?<Empty icon={Ic.Msg} title="Add stakeholders first" desc="Plans are generated per stakeholder."/>:(
        <div className="space-y-3">{stakeholders.map(s=>{const plan=gp(s.id);return(
          <Card key={s.id} className="p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5"><div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0",s.attitude==="Supporter"?"bg-emerald-500/15 text-emerald-400":"bg-slate-700/40 text-slate-300")}>{s.name.charAt(0)}</div><div><h3 className="text-sm font-semibold text-white">{s.name}</h3><p className="text-[11px] text-slate-500">{s.role} · {s.channel} · {s.frequency}</p></div></div>
              <div className="flex gap-2">{plan&&<Btn v="ghost" sz="sm" onClick={()=>setEp(plan)}><Ic.Edit size={13}/> Edit</Btn>}<Btn v="secondary" sz="sm" onClick={()=>gen(s)} disabled={busy}><Ic.Star size={13}/> {plan?"Regen":"Generate"}</Btn></div>
            </div>
            {plan?(<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3"><div><h4 className="text-[10px] font-semibold text-amber-400 uppercase tracking-widest mb-1.5">Key Messages</h4><ul className="space-y-1">{plan.keyMessages?.map((m,i)=><li key={i} className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed"><span className="text-amber-500 mt-px shrink-0">•</span>{m}</li>)}</ul></div><div><h4 className="text-[10px] font-semibold text-amber-400 uppercase tracking-widest mb-1.5">Goal</h4><p className="text-xs text-slate-300 leading-relaxed">{plan.communicationGoal}</p></div></div>
              <div className="space-y-3"><div><h4 className="text-[10px] font-semibold text-emerald-400 uppercase tracking-widest mb-1.5">Success Metrics</h4><ul className="space-y-1">{plan.successMetrics?.map((m,i)=><li key={i} className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed"><Ic.Check size={12} className="text-emerald-500 mt-0.5 shrink-0"/>{m}</li>)}</ul></div><div><h4 className="text-[10px] font-semibold text-red-400 uppercase tracking-widest mb-1.5">Escalation Triggers</h4><ul className="space-y-1">{plan.escalationTriggers?.map((t,i)=><li key={i} className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed"><Ic.Warn size={12} className="text-red-400 mt-0.5 shrink-0"/>{t}</li>)}</ul></div><div><h4 className="text-[10px] font-semibold text-blue-400 uppercase tracking-widest mb-1.5">Tone</h4><p className="text-xs text-slate-400 italic leading-relaxed">{plan.toneGuidance}</p></div></div>
            </div>):<div className="py-6 text-center text-xs text-slate-600">No plan generated yet.</div>}
          </Card>
        )})}</div>
      )}
      <Modal open={!!ep} onClose={()=>setEp(null)} title="Edit Plan" wide>
        {ep&&<PlanEdit plan={ep} onSave={p=>{dispatch({type:"SET_COMMS",payload:[...commsPlans.filter(x=>x.stakeholderId!==p.stakeholderId),p]});setEp(null)}} onCancel={()=>setEp(null)}/>}
      </Modal>
    </div>
  );
};

const PlanEdit = ({plan,onSave,onCancel}) => {
  const [f,setF]=useState({...plan}); const uA=(k,i,v)=>{const a=[...(f[k]||[])];a[i]=v;setF(p=>({...p,[k]:a}))}; const addA=k=>setF(p=>({...p,[k]:[...(p[k]||[]),""]})); const rmA=(k,i)=>setF(p=>({...p,[k]:(p[k]||[]).filter((_,j)=>j!==i)}));
  return (
    <div className="space-y-4">
      <Txt label="Goal" value={f.communicationGoal||""} onChange={e=>setF(p=>({...p,communicationGoal:e.target.value}))}/>
      <div><label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Key Messages</label>{f.keyMessages?.map((m,i)=><div key={i} className="flex gap-2 mb-2"><input className="flex-1 px-3 py-2 bg-slate-900/60 border border-slate-700/60 rounded-lg text-xs text-white" value={m} onChange={e=>uA("keyMessages",i,e.target.value)}/><button onClick={()=>rmA("keyMessages",i)} className="p-1.5 text-slate-500 hover:text-red-400"><Ic.X size={13}/></button></div>)}<Btn v="ghost" sz="sm" onClick={()=>addA("keyMessages")}><Ic.Plus size={13}/> Add</Btn></div>
      <div><label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Success Metrics</label>{f.successMetrics?.map((m,i)=><div key={i} className="flex gap-2 mb-2"><input className="flex-1 px-3 py-2 bg-slate-900/60 border border-slate-700/60 rounded-lg text-xs text-white" value={m} onChange={e=>uA("successMetrics",i,e.target.value)}/><button onClick={()=>rmA("successMetrics",i)} className="p-1.5 text-slate-500 hover:text-red-400"><Ic.X size={13}/></button></div>)}<Btn v="ghost" sz="sm" onClick={()=>addA("successMetrics")}><Ic.Plus size={13}/> Add</Btn></div>
      <Txt label="Tone" value={f.toneGuidance||""} onChange={e=>setF(p=>({...p,toneGuidance:e.target.value}))}/>
      <div className="flex justify-end gap-3 pt-2"><Btn v="ghost" onClick={onCancel}>Cancel</Btn><Btn onClick={()=>onSave(f)}>Save</Btn></div>
    </div>
  );
};

const Risks = ({project,dispatch}) => {
  const {stakeholders,risks=[]}=project; const [show,setShow]=useState(false); const [form,setForm]=useState({stakeholderId:"",riskType:"Resistance",severity:"Medium",description:"",mitigation:""});
  const u=(k,v)=>setForm(p=>({...p,[k]:v})); const sN=id=>stakeholders.find(s=>s.id===id)?.name||"General"; const svC=s=>s==="High"?"red":s==="Medium"?"amber":"green";
  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6"><div><h2 className="text-xl font-bold text-white">Risk Assessment</h2><p className="text-sm text-slate-500">{risks.length} risks</p></div><Btn onClick={()=>setShow(true)}><Ic.Plus size={15}/> Add Risk</Btn></div>
      {risks.length===0?<Empty icon={Ic.Shield} title="No risks" desc="Identify engagement risks proactively." action={<Btn onClick={()=>setShow(true)}><Ic.Plus size={15}/> Add Risk</Btn>}/>:(
        <div className="space-y-2">{risks.map(r=>(
          <Card key={r.id} className="p-4 group"><div className="flex items-start justify-between"><div className="flex items-start gap-2.5 flex-1 min-w-0"><div className={cn("w-2 h-2 rounded-full mt-1.5 shrink-0",r.severity==="High"?"bg-red-400":r.severity==="Medium"?"bg-amber-400":"bg-emerald-400")}/><div className="flex-1 min-w-0"><div className="flex items-center gap-1.5 mb-1 flex-wrap"><h3 className="text-sm font-semibold text-white">{r.riskType}</h3><Badge c={svC(r.severity)}>{r.severity}</Badge><Badge c="slate">{sN(r.stakeholderId)}</Badge></div><p className="text-xs text-slate-400 mb-2 leading-relaxed">{r.description}</p>{r.mitigation&&<div className="px-3 py-2 rounded-lg bg-slate-900/40 border border-slate-800/40"><p className="text-[11px] text-slate-500"><span className="text-emerald-400 font-medium">Mitigation:</span> {r.mitigation}</p></div>}</div></div><button onClick={()=>dispatch({type:"DELETE_RISK",payload:r.id})} className="p-1.5 rounded-md text-slate-600 hover:text-red-400 hover:bg-slate-700/60 transition-colors opacity-0 group-hover:opacity-100 shrink-0"><Ic.Trash size={13}/></button></div></Card>
        ))}</div>
      )}
      <Modal open={show} onClose={()=>setShow(false)} title="Identify Risk" wide>
        <div className="space-y-4"><Sel label="Stakeholder" options={[{value:"",label:"General / All"},...stakeholders.map(s=>({value:s.id,label:s.name}))]} value={form.stakeholderId} onChange={e=>u("stakeholderId",e.target.value)}/><div className="grid grid-cols-2 gap-3"><Sel label="Type" options={RISK_TYPES} value={form.riskType} onChange={e=>u("riskType",e.target.value)}/><Sel label="Severity" options={["High","Medium","Low"]} value={form.severity} onChange={e=>u("severity",e.target.value)}/></div><Txt label="Description" placeholder="Describe the risk..." value={form.description} onChange={e=>u("description",e.target.value)}/><Txt label="Mitigation" placeholder="How will you mitigate?" value={form.mitigation} onChange={e=>u("mitigation",e.target.value)}/><div className="flex justify-end gap-3 pt-2"><Btn v="ghost" onClick={()=>setShow(false)}>Cancel</Btn><Btn onClick={()=>{dispatch({type:"ADD_RISK",payload:form});setForm({stakeholderId:"",riskType:"Resistance",severity:"Medium",description:"",mitigation:""});setShow(false)}} disabled={!form.description.trim()}>Add Risk</Btn></div></div>
      </Modal>
    </div>
  );
};

const TimelineView = ({project,dispatch}) => {
  const {stakeholders,timeline=[]}=project; const [show,setShow]=useState(false); const [form,setForm]=useState({stakeholderId:"",type:"Update",date:"",notes:"",status:"Planned"});
  const u=(k,v)=>setForm(p=>({...p,[k]:v})); const sN=id=>stakeholders.find(s=>s.id===id)?.name||"All"; const stC=s=>s==="Completed"?"green":s==="In Progress"?"amber":"blue";
  const toggle=id=>{const ss=["Planned","In Progress","Completed"];dispatch({type:"SET_TIMELINE",payload:timeline.map(t=>t.id===id?{...t,status:ss[(ss.indexOf(t.status)+1)%ss.length]}:t)})};
  const sorted=[...timeline].sort((a,b)=>new Date(a.date)-new Date(b.date));
  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6"><div><h2 className="text-xl font-bold text-white">Timeline</h2><p className="text-sm text-slate-500">{timeline.length} scheduled</p></div><Btn onClick={()=>setShow(true)}><Ic.Plus size={15}/> Schedule</Btn></div>
      {timeline.length===0?<Empty icon={Ic.Cal} title="Nothing scheduled" desc="Plan your communication timeline." action={<Btn onClick={()=>setShow(true)}><Ic.Plus size={15}/> Schedule</Btn>}/>:(
        <div className="relative"><div className="absolute left-[17px] top-2 bottom-2 w-px bg-slate-800/60"/>
          <div className="space-y-3">{sorted.map(t=>(
            <div key={t.id} className="relative flex gap-3 group">
              <button onClick={()=>toggle(t.id)} className={cn("relative z-10 w-9 h-9 rounded-full flex items-center justify-center shrink-0 border-2 transition-colors hover:scale-105",t.status==="Completed"?"bg-emerald-500/15 border-emerald-500":t.status==="In Progress"?"bg-amber-500/15 border-amber-500":"bg-slate-800 border-slate-700")} title="Toggle status">{t.status==="Completed"?<Ic.Check size={14} className="text-emerald-400"/>:<Ic.Cal size={14} className={t.status==="In Progress"?"text-amber-400":"text-slate-500"}/>}</button>
              <Card className="flex-1 p-3.5"><div className="flex items-start justify-between"><div className="min-w-0"><div className="flex items-center gap-1.5 mb-0.5 flex-wrap"><h3 className="text-sm font-semibold text-white">{t.type}</h3><Badge c={stC(t.status)}>{t.status}</Badge><Badge c="slate">{sN(t.stakeholderId)}</Badge></div><p className="text-[11px] text-slate-600 mb-0.5">{t.date?new Date(t.date).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"}):"No date"}</p>{t.notes&&<p className="text-xs text-slate-400 leading-relaxed">{t.notes}</p>}</div><button onClick={()=>dispatch({type:"SET_TIMELINE",payload:timeline.filter(x=>x.id!==t.id)})} className="p-1.5 rounded-md text-slate-600 hover:text-red-400 hover:bg-slate-700/60 transition-colors opacity-0 group-hover:opacity-100 shrink-0"><Ic.Trash size={13}/></button></div></Card>
            </div>
          ))}</div>
        </div>
      )}
      <Modal open={show} onClose={()=>setShow(false)} title="Schedule Communication">
        <div className="space-y-4"><Sel label="Stakeholder" options={[{value:"",label:"General / All"},...stakeholders.map(s=>({value:s.id,label:s.name}))]} value={form.stakeholderId} onChange={e=>u("stakeholderId",e.target.value)}/><Sel label="Type" options={TIMELINE_TYPES} value={form.type} onChange={e=>u("type",e.target.value)}/><Inp label="Date" type="date" value={form.date} onChange={e=>u("date",e.target.value)}/><Txt label="Notes" placeholder="Details..." value={form.notes} onChange={e=>u("notes",e.target.value)}/><div className="flex justify-end gap-3 pt-2"><Btn v="ghost" onClick={()=>setShow(false)}>Cancel</Btn><Btn onClick={()=>{dispatch({type:"SET_TIMELINE",payload:[...timeline,{id:Date.now().toString(),...form}]});setForm({stakeholderId:"",type:TIMELINE_TYPES[0],date:"",notes:"",status:"Planned"});setShow(false)}} disabled={!form.date}>Schedule</Btn></div></div>
      </Modal>
    </div>
  );
};

const Export = ({project}) => {
  const dl=(c,n,t)=>{const b=new Blob([c],{type:t});const u=URL.createObjectURL(b);const a=document.createElement("a");a.href=u;a.download=n;a.click();URL.revokeObjectURL(u)};
  return (
    <div>
      <h2 className="text-xl font-bold text-white mb-1">Export</h2><p className="text-sm text-slate-500 mb-6">Download your plan data.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
        <Card className="p-5 cursor-pointer hover:border-amber-500/30" onClick={()=>dl(JSON.stringify(project,null,2),`${project.name.replace(/\s+/g,"_")}_plan.json`,"application/json")}><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center"><Ic.Down size={16} className="text-amber-400"/></div><div><h3 className="text-sm font-semibold text-white">Full Plan (JSON)</h3><p className="text-[11px] text-slate-500">All data inc. plans & risks</p></div></div></Card>
        <Card className="p-5 cursor-pointer hover:border-blue-500/30" onClick={()=>{const h=["Name","Role","Organisation","Influence","Interest","Attitude","Channel","Frequency","Format"];const rs=project.stakeholders.map(s=>[s.name,s.role,s.organization,s.influence,s.interest,s.attitude,s.channel,s.frequency,s.format].map(v=>`"${(v||"").replace(/"/g,'""')}"`));dl([h.join(","),...rs.map(r=>r.join(","))].join("\n"),`${project.name.replace(/\s+/g,"_")}_stakeholders.csv`,"text/csv")}}><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center"><Ic.Down size={16} className="text-blue-400"/></div><div><h3 className="text-sm font-semibold text-white">Stakeholders (CSV)</h3><p className="text-[11px] text-slate-500">Spreadsheet format</p></div></div></Card>
      </div>
      <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl">
        {[{l:"Stakeholders",v:project.stakeholders.length,c:"text-amber-400"},{l:"Plans",v:(project.commsPlans||[]).length,c:"text-blue-400"},{l:"Risks",v:(project.risks||[]).length,c:"text-red-400"},{l:"Scheduled",v:(project.timeline||[]).length,c:"text-emerald-400"}].map(s=><Card key={s.l} className="p-3 text-center"><p className={cn("text-xl font-bold",s.c)}>{s.v}</p><p className="text-[10px] text-slate-500 mt-0.5">{s.l}</p></Card>)}
      </div>
    </div>
  );
};

// ============================================================================
// SIDEBAR
// ============================================================================
const Side = ({state,dispatch,mobOpen,setMob}) => {
  const [showNew,setShowNew]=useState(false);
  const nav=[{id:"dashboard",label:"Dashboard",ic:Ic.Dash},{id:"stakeholders",label:"Stakeholders",ic:Ic.Users},{id:"matrix",label:"Matrix",ic:Ic.Grid},{id:"commsplan",label:"Comms Plan",ic:Ic.Msg},{id:"risks",label:"Risks",ic:Ic.Shield},{id:"timeline",label:"Timeline",ic:Ic.Cal},{id:"export",label:"Export",ic:Ic.Down}];
  const go=v=>{dispatch({type:"VIEW",payload:v});setMob(false)};
  return (
    <>{mobOpen&&<div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={()=>setMob(false)}/>}
      <aside className={cn("fixed top-0 left-0 z-40 h-full w-60 bg-[#0c1322] border-r border-slate-800/40 flex flex-col transition-transform duration-300 lg:translate-x-0",mobOpen?"translate-x-0":"-translate-x-full")}>
        <div className="flex items-center gap-2.5 px-4 py-4 border-b border-slate-800/30"><div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-sm"><Ic.Target size={14} className="text-slate-900"/></div><span className="text-sm font-bold text-white tracking-tight">StakeComms</span></div>
        <div className="px-3 py-2.5 border-b border-slate-800/30"><select className="w-full px-2.5 py-2 bg-slate-900/40 border border-slate-800/40 rounded-lg text-xs text-white focus:outline-none focus:ring-1 focus:ring-amber-500/30" style={{appearance:"none"}} value={state.activeProjectId||""} onChange={e=>{if(e.target.value==="__new__")setShowNew(true);else dispatch({type:"SELECT_PROJECT",payload:e.target.value})}}>{state.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}<option value="__new__">+ New Project</option></select></div>
        <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">{nav.map(item=><button key={item.id} onClick={()=>go(item.id)} className={cn("w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors",state.currentView===item.id?"bg-amber-500/10 text-amber-400":"text-slate-500 hover:text-slate-200 hover:bg-slate-800/40")}><item.ic size={16}/>{item.label}</button>)}</nav>
        <div className="px-3 py-3 border-t border-slate-800/30"><Btn v="ghost" sz="sm" className="w-full justify-start text-red-500/70 hover:text-red-400 text-[11px]" onClick={()=>{if(state.activeProjectId&&confirm("Delete this project permanently?"))dispatch({type:"DELETE_PROJECT",payload:state.activeProjectId})}}><Ic.Trash size={14}/> Delete Project</Btn></div>
        <Modal open={showNew} onClose={()=>setShowNew(false)} title="New Project"><Setup onSubmit={d=>{dispatch({type:"ADD_PROJECT",payload:d});setShowNew(false)}} onCancel={()=>setShowNew(false)}/></Modal>
      </aside>
    </>
  );
};

// ============================================================================
// APP
// ============================================================================
export default function App() {
  const [state,dispatch]=useReducer(reducer,INIT); const [loaded,setLoaded]=useState(false); const [mob,setMob]=useState(false);
  useEffect(()=>{loadData().then(d=>{if(d?.projects?.length>0)dispatch({type:"LOAD",payload:{...INIT,...d,currentView:d.currentView||"dashboard"}});setLoaded(true)})}, []);
  useEffect(()=>{if(loaded)saveData({projects:state.projects,activeProjectId:state.activeProjectId,currentView:state.currentView})}, [state,loaded]);
  useEffect(()=>{if(!document.querySelector('link[href*="DM+Sans"]')){const l=document.createElement("link");l.href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300..800;1,9..40,300..800&display=swap";l.rel="stylesheet";document.head.appendChild(l)}}, []);

  const project=state.projects.find(p=>p.id===state.activeProjectId);
  const isLanding=state.currentView==="landing"||(!state.activeProjectId&&state.projects.length===0);

  if(!loaded) return <div className="min-h-screen bg-slate-950 flex items-center justify-center"><div className="w-7 h-7 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"/></div>;
  if(isLanding&&state.currentView!=="setup") return <div style={{fontFamily:"'DM Sans',system-ui,sans-serif"}}><Landing onStart={()=>dispatch({type:"VIEW",payload:"setup"})} onDemo={()=>dispatch({type:"LOAD_DEMO"})}/></div>;
  if(state.currentView==="setup") return <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6" style={{fontFamily:"'DM Sans',system-ui,sans-serif"}}><Setup onSubmit={d=>dispatch({type:"ADD_PROJECT",payload:d})} onCancel={()=>dispatch({type:"VIEW",payload:"landing"})}/></div>;

  const V={dashboard:()=><Dashboard project={project} dispatch={dispatch}/>,stakeholders:()=><Stakeholders stakeholders={project.stakeholders} dispatch={dispatch}/>,matrix:()=><MatrixView stakeholders={project.stakeholders}/>,commsplan:()=><Comms project={project} dispatch={dispatch}/>,risks:()=><Risks project={project} dispatch={dispatch}/>,timeline:()=><TimelineView project={project} dispatch={dispatch}/>,export:()=><Export project={project}/>};

  return (
    <div className="min-h-screen bg-slate-950 text-white" style={{fontFamily:"'DM Sans',system-ui,sans-serif"}}>
      <Side state={state} dispatch={dispatch} mobOpen={mob} setMob={setMob}/>
      <div className="lg:ml-60">
        <header className="sticky top-0 z-20 flex items-center justify-between px-4 md:px-6 py-3 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/30">
          <div className="flex items-center gap-3"><button onClick={()=>setMob(true)} className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-white hover:bg-slate-800/60 transition-colors"><Ic.Menu size={18}/></button><div><h1 className="text-sm font-semibold text-white">{project?.name||"Project"}</h1><p className="text-[11px] text-slate-600">{project?.industry} · {project?.stakeholders?.length||0} stakeholders</p></div></div>
          <Btn v="ghost" sz="sm" onClick={()=>dispatch({type:"VIEW",payload:"landing"})}><Ic.Home size={15}/></Btn>
        </header>
        <main className="p-4 md:p-6 lg:p-8 max-w-6xl">{project&&(V[state.currentView]||V.dashboard)()}</main>
      </div>
    </div>
  );
}
