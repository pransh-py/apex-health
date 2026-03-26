import React, { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { 
  Hospital, 
  AlertCircle, 
  CheckCircle2, 
  ChevronRight, 
  Clock, 
  FileText, 
  Heart, 
  Languages, 
  LayoutDashboard, 
  Mic, 
  Stethoscope, 
  Users, 
  Menu, 
  X, 
  MapPin, 
  Brain, 
  BarChart3, 
  ArrowUpRight, 
  Star, 
  Microscope, 
  Dna, 
  Ambulance, 
  BriefcaseMedical, 
  ClipboardList, 
  HeartPulse, 
  BellRing, 
  UserPlus, 
  FileEdit, 
  UserCheck, 
  Building2, 
  Bed, 
  Navigation,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Decorative Components ---

const ECGDivider = () => (
  <div className="w-full flex justify-center items-center py-16 opacity-30 overflow-hidden">
    <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-[#0084FF] to-[#0084FF]"></div>
    <svg width="200" height="40" viewBox="0 0 200 40" fill="none" className="shrink-0">
      <path 
        d="M0 20 H 40 C 45 20, 50 10, 55 20 L 65 20 L 75 35 L 90 5 L 100 35 L 110 20 L 120 20 C 130 20, 135 10, 145 20 H 200" 
        stroke="#0084FF" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
    </svg>
    <div className="w-full h-[1px] bg-gradient-to-l from-transparent via-[#0084FF] to-[#0084FF]"></div>
  </div>
);

const FloatingParticles = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {[...Array(8)].map((_, i) => {
        const size = Math.random() * 20 + 10;
        const left = Math.random() * 100;
        const top = Math.random() * 100;
        const duration = Math.random() * 10 + 15;
        const delay = Math.random() * 5;
        return (
          <motion.div
            key={i}
            className="absolute rounded-full bg-white/20 backdrop-blur-md border border-white/30 shadow-[0_0_15px_rgba(255,255,255,0.2)]"
            style={{
              width: size,
              height: size,
              left: `${left}%`,
              top: `${top}%`,
            }}
            animate={{
              y: [0, -60, 0],
              x: [0, 40, 0],
              opacity: [0.1, 0.4, 0.1],
            }}
            transition={{
              duration,
              repeat: Infinity,
              ease: "easeInOut",
              delay,
            }}
          />
        );
      })}
    </div>
  );
};

const GradientOrb = ({ className }: { className?: string }) => (
  <div className={`absolute rounded-full blur-[120px] pointer-events-none -z-10 opacity-20 ${className}`} />
);

const InteractiveECG = () => {
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.5, 4));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.5, 1));

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setStartX(e.pageX - (containerRef.current?.offsetLeft || 0));
    setScrollLeft(containerRef.current?.scrollLeft || 0);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    e.preventDefault();
    const x = e.pageX - (containerRef.current?.offsetLeft || 0);
    const walk = (x - startX) * 2;
    if (containerRef.current) {
      containerRef.current.scrollLeft = scrollLeft - walk;
    }
  };

  const patternWidth = 100;
  const repetitions = 20;
  let path = `M 0 50`;
  for (let i = 0; i < repetitions; i++) {
    const offset = i * patternWidth;
    path += ` L ${offset + 10} 50`;
    path += ` Q ${offset + 15} 40, ${offset + 20} 50`;
    path += ` L ${offset + 30} 50`;
    path += ` L ${offset + 35} 60`;
    path += ` L ${offset + 45} 10`;
    path += ` L ${offset + 55} 70`;
    path += ` L ${offset + 65} 50`;
    path += ` Q ${offset + 80} 30, ${offset + 95} 50`;
    path += ` L ${offset + 100} 50`;
  }

  return (
    <div className="relative w-full h-40 bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden group mt-6 mb-2">
      <div className="absolute top-3 right-3 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={handleZoomOut} className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-lg flex items-center justify-center text-white backdrop-blur-sm transition-colors">
          <ZoomOut className="w-4 h-4" />
        </button>
        <button onClick={handleZoomIn} className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-lg flex items-center justify-center text-white backdrop-blur-sm transition-colors">
          <ZoomIn className="w-4 h-4" />
        </button>
      </div>
      
      <div 
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseLeave={handleMouseLeave}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMouseMove}
        className={`w-full h-full overflow-x-auto overflow-y-hidden scrollbar-hide ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      >
        <div style={{ width: `${100 * zoom}%`, height: '100%', minWidth: '100%' }} className="relative transition-all duration-300 ease-out">
          <div className="absolute inset-0" style={{
            backgroundImage: `
              linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)
            `,
            backgroundSize: `${20 * zoom}px 20px`
          }} />
          
          <svg 
            width="100%" 
            height="100%" 
            viewBox={`0 0 ${patternWidth * repetitions} 100`} 
            preserveAspectRatio="none"
            className="absolute inset-0"
          >
            <path 
              d={path} 
              fill="none" 
              stroke="#10b981" 
              strokeWidth={2 / zoom} 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]"
            />
          </svg>
        </div>
      </div>
      
      <div className="absolute bottom-3 left-3 flex items-center gap-2 pointer-events-none">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="text-emerald-500 text-xs font-bold tracking-widest uppercase">Live ECG</span>
      </div>
    </div>
  );
};

// --- Components ---

const SectionTitle = ({ title, subtitle, centered = true }: { title: string, subtitle?: string, centered?: boolean }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    className={`mb-16 ${centered ? 'text-center' : ''}`}
  >
    <h2 className="text-3xl md:text-5xl font-fustat font-bold mb-6 text-slate-900 leading-tight tracking-tight">{title}</h2>
    {subtitle && <p className="text-slate-500 text-lg max-w-2xl mx-auto leading-relaxed">{subtitle}</p>}
  </motion.div>
);

const GlassCard = ({ children, className = "" }: { children: ReactNode, className?: string, key?: React.Key }) => (
  <motion.div 
    whileHover={{ y: -5 }}
    className={`bg-white/40 backdrop-blur-xl border border-black/5 rounded-[24px] p-8 shadow-sm transition-all duration-300 ${className}`}
  >
    {children}
  </motion.div>
);

// --- Main App ---

const navLinks = [
  { name: 'Home', id: 'home' },
  { name: 'Features', id: 'features' },
  { name: 'Process', id: 'how-it-works' },
  { name: 'AI Models', id: 'ml-pipeline' },
  { name: 'Use Cases', id: 'use-cases' },
];

export default function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  useEffect(() => {
    const handleScroll = () => {
      const sectionIds = navLinks.map(link => link.id);
      const passedSections = sectionIds.filter(id => {
        const el = document.getElementById(id);
        return el && el.getBoundingClientRect().top <= 300;
      });
      
      if (passedSections.length > 0) {
        setActiveSection(passedSections[passedSections.length - 1]);
      }
    };
    
    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Check on mount
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="relative min-h-screen bg-white selection:bg-[#0084FF]/20 selection:text-[#0084FF]">
      {/* Background Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-[#60B1FF]/20 blur-[120px] rounded-full" />
        <div className="absolute top-[5%] left-[5%] w-[40%] h-[40%] bg-[#319AFF]/15 blur-[100px] rounded-full" />
      </div>

      {/* Navigation */}
      <div className="fixed top-[30px] left-0 right-0 z-50 flex justify-center px-6">
        <nav className="glass-navbar flex items-center gap-8 px-6 py-3 w-fit">
          <div className="flex items-center gap-2 pr-4 border-r border-black/5">
            <Hospital className="text-[#0084FF] w-6 h-6" />
            <span className="text-xl font-fustat font-bold tracking-tight text-slate-900">Apex Health</span>
          </div>

          <div className="hidden md:flex items-center gap-6">
            {navLinks.map(link => (
              <a 
                key={link.id}
                href={`#${link.id}`}
                className={`text-sm font-medium transition-all relative py-1 group ${
                  activeSection === link.id ? 'text-[#0084FF] font-bold' : 'text-slate-500 hover:text-[#00b4d8]'
                }`}
              >
                {link.name}
                {activeSection === link.id ? (
                  <motion.div 
                    layoutId="activeNav"
                    className="absolute -bottom-1 left-0 right-0 h-0.5 bg-[#0084FF] rounded-full"
                  />
                ) : (
                  <div className="absolute -bottom-1 left-0 right-0 h-0.5 bg-[#00b4d8] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-center" />
                )}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-4 pl-4 border-l border-black/5">
            <button className="glass-cta px-5 py-2 text-sm font-bold flex items-center gap-2">
              SignUp
              <ArrowUpRight className="w-4 h-4" />
            </button>
            <button 
              className="md:hidden text-slate-900"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 z-40 bg-white/95 backdrop-blur-xl pt-32 px-6 md:hidden"
          >
            <div className="flex flex-col gap-6">
              {navLinks.map(link => (
                <a 
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={() => setIsMenuOpen(false)}
                  className={`text-2xl font-fustat font-bold border-b border-black/5 pb-4 transition-colors ${
                    activeSection === link.id ? 'text-[#0084FF]' : 'text-slate-900'
                  }`}
                >
                  {link.name}
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Section */}
      <section id="home" className="relative min-h-screen flex items-center pt-32 overflow-hidden">
        <FloatingParticles />
        <GradientOrb className="w-[500px] h-[500px] bg-[#0084FF] top-[-100px] right-[-100px]" />
        <div className="max-w-[1600px] mx-auto px-6 w-full grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="z-10"
          >
            {/* Social Proof */}
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-slate-50 border border-slate-100 mb-8">
              <div className="flex gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-[#FF801E] text-[#FF801E]" />
                ))}
              </div>
              <span className="text-sm font-medium text-slate-600">
                Rated 4.9/5 by 2700+ customers
              </span>
            </div>

            <h1 className="text-5xl md:text-[75px] font-fustat font-bold leading-[1.05] tracking-[-2px] text-slate-900 mb-8">
              AI-Powered Triage. <br />
              Smarter Care. <br />
              Faster Decisions.
            </h1>
            
            <p className="text-lg md:text-[18px] text-slate-500 mb-10 max-w-xl leading-relaxed tracking-[-1px]">
              Effortlessly manage your triage workflows, collaborate with clinical teams, and achieve better patient outcomes with our intuitive AI-powered hospital triage management system.
            </p>

            <div className="flex flex-wrap gap-4">
              <button className="glass-cta px-10 py-5 rounded-[16px] font-bold text-lg flex items-center gap-3 group">
                Get Started Now
                <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
                  <ChevronRight className="w-4 h-4 text-[#0084FF]" />
                </div>
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="relative flex justify-center lg:justify-end"
          >
            {/* Glassy Orb Video */}
            <div className="relative w-full aspect-square max-w-[700px] scale-125 translate-x-[10%]">
              <video 
                autoPlay 
                loop 
                muted 
                playsInline
                className="w-full h-full object-contain mix-blend-screen"
                style={{ 
                  filter: 'hue-rotate(-55deg) saturate(250%) brightness(1.2) contrast(1.1)' 
                }}
              >
                <source src="https://future.co/images/homepage/glassy-orb/orb-purple.webm" type="video/webm" />
              </video>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer Logos */}
      <section className="py-20">
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="max-w-[1600px] mx-auto px-6"
        >
          <p className="text-center text-sm font-medium text-slate-400 mb-12 uppercase tracking-widest">
            Trusted by Leading Medical Institutions
          </p>
          <div className="flex flex-wrap justify-center items-center gap-[100px] opacity-40 grayscale">
            {[
              "Mayo Clinic",
              "Cleveland Clinic",
              "Johns Hopkins",
              "Mass General",
              "Stanford Health"
            ].map((name, i) => (
              <div key={i} className="flex items-center gap-2">
                <Hospital className="w-6 h-6 text-slate-900" />
                <span className="font-fustat font-bold text-xl uppercase tracking-tighter">{name}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      <ECGDivider />

      {/* Problem Statement */}
      <section id="problem" className="py-32 relative overflow-hidden bg-slate-50/50">
        <GradientOrb className="w-[600px] h-[600px] bg-[#FF801E] top-[10%] left-[-200px]" />
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="max-w-[1600px] mx-auto px-6"
        >
          <SectionTitle 
            title="Emergency Departments Are Overwhelmed" 
            subtitle="Manual triage is slow, error-prone, and puts lives at risk. Apex Health automates clinical decision-making so your team can focus on what matters — patient care."
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { val: "4.5 hrs", label: "Average ER wait time in India", icon: <Clock className="w-6 h-6 text-[#FF801E]" /> },
              { val: "30%", label: "Misrouted patients due to manual triage", icon: <Users className="w-6 h-6 text-[#0084FF]" /> },
              { val: "68%", label: "Nurses report documentation burden", icon: <FileText className="w-6 h-6 text-emerald-500" /> },
            ].map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-white border border-black/5 p-10 rounded-[32px] text-center shadow-sm"
              >
                <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  {stat.icon}
                </div>
                <div className="text-5xl font-fustat font-bold mb-2 text-slate-900">{stat.val}</div>
                <p className="text-slate-500 font-medium">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      <ECGDivider />

      {/* Key Features */}
      <section id="features" className="py-32 relative overflow-hidden">
        <GradientOrb className="w-[500px] h-[500px] bg-[#0084FF] bottom-[-100px] right-[-100px]" />
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="max-w-[1600px] mx-auto px-6"
        >
          <SectionTitle 
            title="Intelligent Clinical Features" 
            subtitle="Precision-engineered tools to enhance every step of the triage process."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: "ML Risk Prediction", desc: "Random Forest model analyzes 49 clinical features to predict High/Moderate/Low risk with confidence scores.", icon: <Brain className="w-6 h-6" /> },
              { title: "Smart Routing", desc: "AI recommends the right department using semantic embeddings + critical keyword safety override.", icon: <Navigation className="w-6 h-6" /> },
              { title: "Multi-Modal Input", desc: "Voice (18 languages via Whisper), PDF medical reports, and manual entry — nurses choose the fastest path.", icon: <ClipboardList className="w-6 h-6" /> },
              { title: "Real-Time ECG", desc: "Live WebSocket streaming of 6 ECG patterns with QRS/ST/PR analysis and anomaly detection.", icon: <HeartPulse className="w-6 h-6" /> },
              { title: "Vital Alert System", desc: "Threshold-based alerts with severity levels, doctor acknowledgment, and 30-second auto-refresh.", icon: <BellRing className="w-6 h-6" /> },
              { title: "Condition Prediction", desc: "39 clinical rules across 10 departments predict likely conditions (ACS, Stroke, DKA, etc.) with confidence bars.", icon: <Stethoscope className="w-6 h-6" /> },
            ].map((feature, i) => (
              <GlassCard key={i} className="group hover:border-[#0084FF]/20">
                <div className="w-14 h-14 bg-[#0084FF]/5 rounded-2xl flex items-center justify-center mb-6 text-[#0084FF] group-hover:bg-[#0084FF] group-hover:text-white transition-all duration-500">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-fustat font-bold mb-4 text-slate-900">{feature.title}</h3>
                <p className="text-slate-500 leading-relaxed text-sm">{feature.desc}</p>
              </GlassCard>
            ))}
          </div>
        </motion.div>
      </section>

      <ECGDivider />

      {/* How It Works */}
      <section id="how-it-works" className="py-32 bg-slate-50/50 relative overflow-hidden">
        <GradientOrb className="w-[400px] h-[400px] bg-[#FF801E] top-[20%] right-[10%]" />
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="max-w-[1600px] mx-auto px-6"
        >
          <SectionTitle title="How It Works" subtitle="A seamless end-to-end workflow designed for high-pressure environments." />

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            {[
              { step: "01", title: "Patient Arrives", desc: "Nurse searches or registers patient in seconds.", icon: <UserPlus className="w-6 h-6" /> },
              { step: "02", title: "Capture Symptoms", desc: "Voice recording, PDF upload, or manual entry.", icon: <FileEdit className="w-6 h-6" /> },
              { step: "03", title: "AI Analysis", desc: "ML models predict risk level and recommend department.", icon: <Microscope className="w-6 h-6" /> },
              { step: "04", title: "Smart Assignment", desc: "Least-loaded doctor in department is auto-assigned.", icon: <UserCheck className="w-6 h-6" /> },
              { step: "05", title: "Doctor Reviews", icon: <Stethoscope className="w-6 h-6" />, desc: "Interactive dashboard with body heat map and vital trends." },
            ].map((item, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="relative"
              >
                <div className="bg-white border border-black/5 p-8 rounded-[32px] h-full flex flex-col items-center text-center group hover:border-[#0084FF]/30 transition-colors shadow-sm">
                  <div className="w-12 h-12 bg-[#0084FF] text-white rounded-full flex items-center justify-center font-bold mb-6 shadow-lg shadow-[#0084FF]/20">
                    {item.step}
                  </div>
                  <div className="text-[#0084FF] mb-4">{item.icon}</div>
                  <h4 className="font-fustat font-bold mb-2 text-slate-900">{item.title}</h4>
                  <p className="text-slate-500 text-xs leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      <ECGDivider />

      {/* Dashboard Showcase */}
      <section id="showcase" className="py-32 overflow-hidden relative">
        <GradientOrb className="w-[600px] h-[600px] bg-[#0084FF] top-[10%] left-[-200px]" />
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="max-w-[1600px] mx-auto px-6"
        >
          <SectionTitle title="Command Center Dashboards" subtitle="Tailored interfaces for every clinical role." />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Nurse Dashboard */}
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="bg-white border border-black/5 p-10 rounded-[40px] border-l-4 border-l-[#0084FF] shadow-sm"
            >
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 bg-[#0084FF]/10 rounded-2xl flex items-center justify-center text-[#0084FF]">
                  <LayoutDashboard className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-2xl font-fustat font-bold text-slate-900">Nurse Dashboard</h3>
                  <p className="text-slate-500 text-sm">Triage & Intake Management</p>
                </div>
              </div>
              <ul className="space-y-4">
                {[
                  "Triage request management with color-coded risk badges",
                  "Department load visualization (stacked bar chart)",
                  "Risk distribution donut chart",
                  "One-click emergency case creation with voice input",
                  "CSV bulk vital analysis"
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-slate-600 text-sm">
                    <CheckCircle2 className="w-5 h-5 text-[#0084FF] shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-10 p-6 bg-slate-50 rounded-2xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400 font-bold uppercase">Department Load</span>
                  <span className="text-xs text-[#0084FF] font-bold">84% Capacity</span>
                </div>
                <div className="flex gap-1 h-8">
                  <div className="flex-[4] bg-[#0084FF] rounded-l-md" />
                  <div className="flex-[3] bg-[#0084FF]/40" />
                  <div className="flex-[2] bg-slate-200 rounded-r-md" />
                </div>
              </div>
            </motion.div>

            {/* Doctor Dashboard */}
            <motion.div 
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="bg-white border border-black/5 p-10 rounded-[40px] border-l-4 border-l-[#FF801E] shadow-sm"
            >
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 bg-[#FF801E]/10 rounded-2xl flex items-center justify-center text-[#FF801E]">
                  <Stethoscope className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-2xl font-fustat font-bold text-slate-900">Doctor Dashboard</h3>
                  <p className="text-slate-500 text-sm">Clinical Decision Support</p>
                </div>
              </div>
              <ul className="space-y-4">
                {[
                  "Interactive human body SVG with symptom heat mapping",
                  "Live vital gauges (HR, SpO2, Temp, BP) with status colors",
                  "Vital trend charts with clinical reference bands",
                  "ML Prediction vs Medical Report comparison",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-slate-600 text-sm">
                    <CheckCircle2 className="w-5 h-5 text-[#FF801E] shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              
              <InteractiveECG />

              <div className="mt-6 p-6 bg-slate-50 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#FF801E]/20 flex items-center justify-center">
                    <Heart className="w-5 h-5 text-[#FF801E]" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">ECG Anomaly</div>
                    <div className="text-[10px] text-slate-500 font-bold uppercase">ST Elevation Detected</div>
                  </div>
                </div>
                <button className="bg-[#FF801E] text-white text-[10px] font-bold px-4 py-2 rounded-lg shadow-lg shadow-[#FF801E]/20">ACKNOWLEDGE</button>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </section>

      <ECGDivider />

      {/* ML Pipeline */}
      <section id="ml-pipeline" className="py-32 bg-slate-50/50 relative overflow-hidden">
        <GradientOrb className="w-[500px] h-[500px] bg-[#FF801E] bottom-[-100px] right-[-100px]" />
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="max-w-[1600px] mx-auto px-6"
        >
          <SectionTitle title="Clinical AI You Can Trust" subtitle="Our multi-layered ML pipeline ensures high-precision clinical decision support." />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { title: "Risk Model", tech: "Random Forest", output: "High/Moderate/Low", desc: "Analyzes 49 clinical features including vitals and history." },
              { title: "Department Model", tech: "Semantic Embeddings", output: "10 Departments", desc: "Classifies patient needs for optimal hospital routing." },
              { title: "Condition Model", tech: "Rule-Based Engine", output: "39 Predictions", desc: "Predicts conditions like ACS, Stroke, and Pneumonia." },
            ].map((model, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="bg-white border border-black/5 p-8 rounded-[32px] relative overflow-hidden group shadow-sm"
              >
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                  <Microscope className="w-20 h-20" />
                </div>
                <div className="text-[#0084FF] text-xs font-bold uppercase tracking-widest mb-4">{model.tech}</div>
                <h4 className="text-2xl font-fustat font-bold mb-4 text-slate-900">{model.title}</h4>
                <div className="inline-block px-3 py-1 bg-slate-50 rounded-lg text-slate-500 text-xs mb-6 border border-black/5">
                  Output: {model.output}
                </div>
                <p className="text-slate-500 text-sm leading-relaxed">{model.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      <ECGDivider />

      {/* Multi-Language */}
      <section id="languages" className="py-32 relative overflow-hidden">
        <GradientOrb className="w-[400px] h-[400px] bg-[#0084FF] top-[20%] left-[10%]" />
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="max-w-[1600px] mx-auto px-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <SectionTitle 
                centered={false}
                title="Built for India's Linguistic Diversity" 
                subtitle="Nurses speak in their preferred language. Whisper AI transcribes and translates to English for consistent clinical processing."
              />
              <div className="flex flex-wrap gap-3">
                {[
                  "Tamil", "Hindi", "Telugu", "Kannada", "Malayalam", "Marathi", 
                  "Bengali", "Gujarati", "Urdu", "Punjabi", "English", "Spanish", 
                  "French", "Arabic", "Chinese", "Japanese", "Korean", "Portuguese"
                ].map((lang, i) => (
                  <span key={i} className="px-4 py-2 bg-slate-50 border border-black/5 rounded-xl text-sm font-medium hover:text-[#0084FF] hover:border-[#0084FF]/50 transition-all cursor-default text-slate-600">
                    {lang}
                  </span>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="bg-white border border-black/5 p-10 rounded-[40px] shadow-xl relative z-10">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 bg-[#0084FF]/10 rounded-2xl flex items-center justify-center text-[#0084FF]">
                    <Languages className="w-6 h-6" />
                  </div>
                  <div className="text-xl font-fustat font-bold text-slate-900">Whisper AI Translation</div>
                </div>
                <div className="space-y-6">
                  <div className="bg-slate-50 p-6 rounded-2xl">
                    <div className="text-[10px] text-slate-400 uppercase font-bold mb-2">Input (Tamil)</div>
                    <p className="text-sm italic text-slate-600">"நோயாளிக்கு கடுமையான நெஞ்சு வலி உள்ளது, சுவாசிக்க சிரமப்படுகிறார்."</p>
                  </div>
                  <div className="flex justify-center">
                    <ChevronRight className="rotate-90 text-[#0084FF]" />
                  </div>
                  <div className="bg-slate-50 p-6 rounded-2xl border-l-4 border-l-[#0084FF]">
                    <div className="text-[10px] text-[#0084FF] uppercase font-bold mb-2">Clinical Output (English)</div>
                    <p className="text-sm text-slate-900 font-medium">"Patient reports severe chest pain and difficulty breathing (Dyspnea)."</p>
                  </div>
                </div>
              </div>
              <div className="absolute -top-10 -right-10 w-64 h-64 bg-[#0084FF]/10 rounded-full blur-3xl -z-10" />
            </div>
          </div>
        </motion.div>
      </section>

      {/* Tech Stack */}
      <section className="py-20 border-y border-black/5">
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="max-w-[1600px] mx-auto px-6 overflow-hidden"
        >
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-30 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-700">
            {["React 19", "Django 6", "scikit-learn", "OpenAI Whisper", "SentenceTransformers", "WebSocket", "SQLite", "REST API"].map((tech, i) => (
              <span key={i} className="text-sm font-bold tracking-widest uppercase whitespace-nowrap text-slate-900">{tech}</span>
            ))}
          </div>
        </motion.div>
      </section>

      <ECGDivider />

      {/* Use Cases */}
      <section id="use-cases" className="py-32 bg-slate-50/50 relative overflow-hidden">
        <GradientOrb className="w-[500px] h-[500px] bg-[#FF801E] top-[10%] left-[-100px]" />
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="max-w-[1600px] mx-auto px-6"
        >
          <SectionTitle title="Who It's For" subtitle="Optimized solutions for every hospital department." />
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { title: "Emergency Departments", icon: <Ambulance className="w-8 h-8" />, desc: "Rapid triage with ML-backed risk scoring and auto-assignment for critical care." },
              { title: "Inpatient Wards", icon: <Bed className="w-8 h-8" />, desc: "PDF report analysis, condition tracking, and continuous vital trend monitoring." },
              { title: "Hospital Admin", icon: <Building2 className="w-8 h-8" />, desc: "Department load balancing, risk distribution analytics, and staff optimization." },
            ].map((useCase, i) => (
              <GlassCard key={i} className="text-center">
                <div className="w-16 h-16 bg-[#0084FF]/5 rounded-3xl flex items-center justify-center mx-auto mb-8 text-[#0084FF]">
                  {useCase.icon}
                </div>
                <h4 className="text-2xl font-fustat font-bold mb-4 text-slate-900">{useCase.title}</h4>
                <p className="text-slate-500 text-sm leading-relaxed">{useCase.desc}</p>
              </GlassCard>
            ))}
          </div>
        </motion.div>
      </section>

      <ECGDivider />

      {/* Footer */}
      <footer className="py-20 bg-white">
        <div className="max-w-[1600px] mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-2">
              <Hospital className="text-[#0084FF] w-6 h-6" />
              <span className="text-xl font-fustat font-bold tracking-tight text-slate-900">Apex Health</span>
            </div>
            <div className="flex gap-8">
              {navLinks.map(link => (
                <a key={link.id} href={`#${link.id}`} className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">
                  {link.name}
                </a>
              ))}
            </div>
            <p className="text-sm text-slate-400">
              © 2026 Apex Health. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
