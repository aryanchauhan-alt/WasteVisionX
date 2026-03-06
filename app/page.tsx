"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ScanLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, useScroll, useTransform, Variants } from 'framer-motion';
import Navbar from '@/components/Navbar';

export default function Home() {
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  const heroOpacity = useTransform(scrollY, [0, 500], [1, 0]);
  const heroY = useTransform(scrollY, [0, 500], [0, 100]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const fadeInUp: Variants = {
    hidden: { opacity: 0, y: 60 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } }
  };

  const stagger: Variants = {
    visible: { transition: { staggerChildren: 0.2 } }
  };

  return (
    <div className="min-h-screen bg-[#1a2e1a] text-[#f0e6d2] font-sans selection:bg-[#f0e6d2] selection:text-[#1a2e1a] overflow-x-hidden">

      {/* Sticky Blurred Navbar */}
      <Navbar />

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center pt-20 overflow-hidden">
        {/* Background Image / 3D Asset */}
        <div className="absolute top-0 right-0 w-full h-full md:w-[60%] md:h-full z-0 pointer-events-none opacity-80 mix-blend-lighten">
          <img
            src="/assets/3d/saapro_hero_3d_1768486959220.png"
            alt="3D Abstract Waste Art"
            className="w-full h-full object-cover animate-pulse-slow mask-image-gradient"
            style={{ animationDuration: '10s' }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1a2e1a] via-[#1a2e1a]/80 to-transparent"></div>
        </div>

        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 relative z-10 w-full">
          <motion.div
            style={{ opacity: heroOpacity, y: heroY }}
            initial="hidden"
            animate="visible"
            variants={stagger}
          >
            <motion.div variants={fadeInUp} className="flex items-center gap-3 mb-8 border border-[#f0e6d2]/30 rounded-full w-fit px-4 py-2 bg-[#f0e6d2]/5 backdrop-blur-sm">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-ping"></div>
              <span className="text-xs font-bold tracking-widest uppercase text-[#f0e6d2]">AI-Powered Recycling</span>
            </motion.div>

            <motion.h1 variants={fadeInUp} className="text-6xl md:text-7xl lg:text-9xl font-bold leading-[0.9] text-[#f0e6d2] mb-8 tracking-tighter">
              Recover <br /> <span className="text-white/40">Value.</span>
            </motion.h1>

            <motion.p variants={fadeInUp} className="text-lg md:text-xl text-[#f0e6d2]/70 max-w-lg mb-12 leading-relaxed font-light border-l border-[#f0e6d2]/20 pl-6">
              Transforming global waste management through intelligent segregation and circular economy analytics.
            </motion.p>

            <motion.div variants={fadeInUp} className="flex flex-wrap gap-4">
              <Link href="/segregate">
                <Button className="h-16 px-10 rounded-full bg-[#f0e6d2] text-[#1a2e1a] text-lg font-bold hover:scale-105 transition-transform flex items-center gap-2 group">
                  Start Analysis <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="/collect">
                <Button variant="outline" className="h-16 px-10 rounded-full border-2 border-[#f0e6d2] bg-transparent text-[#f0e6d2] text-lg font-bold hover:bg-[#f0e6d2] hover:text-[#1a2e1a] transition-all">
                  View Collection Map
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Scrolling Text Marquee */}
      <div className="bg-[#f0e6d2] py-4 overflow-hidden -rotate-1 scale-110 mb-20 origin-left border-y-4 border-[#1a2e1a]">
        <div className="flex gap-12 animate-marquee whitespace-nowrap text-[#1a2e1a] font-black text-4xl uppercase tracking-widest">
          <span>Reduce</span> <span>—</span> <span>Reuse</span> <span>—</span> <span>Recycle</span> <span>—</span>
          <span>Recover</span> <span>—</span> <span>Regenerate</span> <span>—</span> <span>Circular Economy</span> <span>—</span>
          <span>Reduce</span> <span>—</span> <span>Reuse</span> <span>—</span> <span>Recycle</span>
        </div>
      </div>

      {/* Stats Section */}
      <section className="py-24 bg-[#152515] relative">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center"
          >
            <div>
              <h2 className="text-5xl md:text-8xl font-bold text-white leading-none mb-8">
                2.1 <br /> <span className="opacity-30">Billion Tons.</span>
              </h2>
              <p className="text-xl text-[#f0e6d2]/60 font-light leading-relaxed max-w-md">
                The volume of municipal solid waste generated globally each year. We help stakeholders recover value from this resource.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-6">
              {[
                { val: "98%", label: "Accuracy", sub: "In Waste ID" },
                { val: "<3s", label: "Latency", sub: "Real-time Analysis" },
                { val: "50+", label: "Materials", sub: "Automatically Detected" },
                { val: "24/7", label: "Monitoring", sub: "Smart Dashboard" }
              ].map((stat, i) => (
                <div key={i} className="p-8 border border-[#f0e6d2]/10 rounded-3xl bg-[#1a2e1a] hover:bg-[#1f361f] transition-all group">
                  <div className="text-4xl md:text-5xl font-bold text-[#f0e6d2] mb-2 group-hover:scale-110 transition-transform origin-left">{stat.val}</div>
                  <div className="text-sm font-bold uppercase tracking-widest text-white/40">{stat.label}</div>
                  <div className="text-xs text-[#f0e6d2]/30 mt-1">{stat.sub}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Effects Grid Section */}
      <section className="py-32 px-6 max-w-7xl mx-auto" id="impact">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-20 text-center"
        >
          <h2 className="text-4xl md:text-6xl font-bold mb-6">Environmental Impact</h2>
          <div className="w-24 h-1 bg-[#f0e6d2] mx-auto rounded-full"></div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { title: 'Soil Integrity', img: "/assets/3d/saapro_soil_pollution_1768487069752.png", desc: 'E-waste leaches toxic heavy metals like Lead and Mercury into the soil. Our segregated recovery ensures these toxins never reach the ground.' },
            { title: 'Water Purity', img: "/assets/3d/saapro_water_pollution_1768487086795.png", desc: 'Leachate from open dumps contaminates groundwater. We divert recyclables to proper facilities, keeping local water tables pristine.' },
            { title: 'Air Quality', img: "/assets/3d/saapro_air_pollution_1768487104199.png", desc: 'Decomposing organic waste releases potent methane gas. Segregating compostables at source drastically cuts these emissions.' },
            { title: 'Ocean Life', img: "/assets/3d/saapro_ocean_pollution_1768487129494.png", desc: 'Microplastics devastate marine ecosystems. By catching plastics early, we prevent them from allowing into ocean-bound waterways.' }
          ].map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              viewport={{ once: true }}
              className="bg-[#1a2e1a] h-96 rounded-[2rem] border border-[#f0e6d2]/5 hover:border-[#f0e6d2]/30 transition-all group relative overflow-hidden flex flex-col justify-end shadow-2xl"
            >
              {/* Full Background Image */}
              <div className="absolute inset-0 z-0 bg-black">
                <img
                  src={item.img}
                  alt={item.title}
                  className={`w-full h-full object-cover object-center opacity-50 group-hover:opacity-70 transition-all duration-700 group-hover:scale-110 transform ${item.title === 'Air Quality' ? 'scale-125' : ''}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1a2e1a] to-transparent"></div>
              </div>

              <div className="relative z-10 p-8">
                <h3 className="text-3xl font-bold mb-3 leading-tight">{item.title}</h3>
                <p className="opacity-70 text-sm leading-relaxed border-t border-[#f0e6d2]/10 pt-4 text-[#f0e6d2]">{item.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Urban Climate Digital Twin Section */}
      <section className="py-24 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-black/20 z-0"></div>
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="order-2 lg:order-1"
            >
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-[#f0e6d2]/20 group">
                <img
                  src="/assets/climate_preview.png"
                  alt="Climate Digital Twin Interface"
                  className="w-full h-auto object-cover transform group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-8">
                  <div className="flex gap-4">
                    <div className="bg-black/50 backdrop-blur-md px-4 py-2 rounded-lg border border-white/10">
                      <div className="text-xs text-green-400 font-bold uppercase">Temp Reduction</div>
                      <div className="text-xl font-mono text-white">-2.4°C</div>
                    </div>
                    <div className="bg-black/50 backdrop-blur-md px-4 py-2 rounded-lg border border-white/10">
                      <div className="text-xs text-blue-400 font-bold uppercase">AQI Improved</div>
                      <div className="text-xl font-mono text-white">+15%</div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="order-1 lg:order-2"
            >
              <div className="flex items-center gap-3 mb-6">
                <span className="w-12 h-[2px] bg-[#f0e6d2]"></span>
                <span className="text-[#f0e6d2] uppercase tracking-widest font-bold text-sm">New Feature</span>
              </div>
              <h2 className="text-5xl md:text-6xl font-bold mb-6 text-[#f0e6d2]">
                Urban Climate <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600">Digital Twin.</span>
              </h2>
              <p className="text-xl text-[#f0e6d2]/70 leading-relaxed mb-8">
                Go beyond waste. Visualize the environmental impact of green infrastructure in your city.
                Simulate <strong className="text-white">real-time temperature drops</strong> and air quality improvements by planting virtual trees and installing green roofs.
              </p>

              <ul className="space-y-4 mb-10">
                {['Live Weather Data Integration', '3D City Visualization', 'Heatmap Impact Analysis'].map((item, i) => (
                  <div key={i} className="flex items-center gap-3 text-[#f0e6d2]/80">
                    <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    </div>
                    {item}
                  </div>
                ))}
              </ul>

              <Link href="/climate">
                <Button className="h-16 px-10 rounded-full bg-[#f0e6d2] text-[#1a2e1a] text-lg font-bold hover:bg-white hover:scale-105 transition-all shadow-[0_0_20px_rgba(240,230,210,0.3)]">
                  Enter Simulation
                </Button>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-32 bg-[#f0e6d2] text-[#1a2e1a] rounded-t-[3rem] mt-10">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <motion.h2
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            className="text-5xl md:text-7xl font-bold mb-8 tracking-tighter"
          >
            Ready to optimize?
          </motion.h2>
          <p className="text-xl md:text-2xl opacity-70 mb-12 font-medium max-w-2xl mx-auto">
            Join the next generation of waste management systems.
          </p>
          <Link href="/segregate">
            <Button className="h-20 px-16 rounded-full bg-[#1a2e1a] text-white text-xl font-bold hover:bg-black hover:scale-105 transition-all shadow-xl">
              Launch Platform
            </Button>
          </Link>
        </div>
      </section>

    </div>
  );
}