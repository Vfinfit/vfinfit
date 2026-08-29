import React from 'react';
import { Calendar, User, ArrowRight, BookOpen, Clock, Tag } from 'lucide-react';

export default function BlogPage() {
  const blogs = [
    {
      title: "Key Income Tax Return (ITR) Deadlines & Penalties for FY 2024-25",
      excerpt: "Everything you need to know about ITR filing due dates, late fees under Section 234F, and choosing between New vs Old Tax Regimes.",
      category: "Income Tax",
      date: "Aug 20, 2026",
      author: "CA Team Mr Finfit",
      readTime: "5 min read",
      image: "/images/itr-filing.jpg"
    },
    {
      title: "Step-by-Step Guide to GST Registration for Small Business & Freelancers",
      excerpt: "Learn when GST registration becomes mandatory in India, mandatory documents required, and how to avoid registration rejections.",
      category: "GST & Business",
      date: "Aug 15, 2026",
      author: "Tax Expert Desk",
      readTime: "7 min read",
      image: "/images/hero-bg.jpg"
    },
    {
      title: "Why MSME Udyam Registration is Essential for Small Business Loans & Subsidies",
      excerpt: "Unlock government collateral-free bank credit, interest subsidies, and priority MSME tender access through free Udyam registration.",
      category: "MSME",
      date: "Aug 10, 2026",
      author: "Business Advisor",
      readTime: "4 min read",
      image: "/images/team-working.jpg"
    },
    {
      title: "Pvt Ltd vs LLP vs OPC: Which Business Structure Should You Choose?",
      excerpt: "Detailed comparison of Private Limited Company, Limited Liability Partnership, and One Person Company for Indian startups.",
      category: "Incorporation",
      date: "Aug 02, 2026",
      author: "Legal Compliance Desk",
      readTime: "8 min read",
      image: "/images/team-working.jpg"
    }
  ];

  return (
    <div className="bg-slate-950 text-slate-100 min-h-screen">
      
      {/* Blog Hero Banner */}
      <section className="py-20 lg:py-24 bg-slate-950 border-b border-slate-800 text-center space-y-4">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1 text-xs font-semibold text-blue-300">
            <BookOpen className="w-3.5 h-3.5" />
            <span>KNOWLEDGE &amp; TAX INSIGHTS</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold font-heading text-white tracking-tight">
            Mr Finfit <span className="text-gradient-accent">Blog &amp; Updates</span>
          </h1>
          <p className="max-w-2xl mx-auto text-base text-slate-300">
            Stay updated with the latest Indian tax laws, GST guidelines, business compliance tips, and financial news.
          </p>
        </div>
      </section>

      {/* Blog Grid */}
      <section className="py-20 bg-slate-950">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {blogs.map((blog, idx) => (
              <article key={idx} className="glass-card rounded-3xl overflow-hidden flex flex-col justify-between group">
                <div>
                  <div className="relative h-56 overflow-hidden">
                    <img 
                      src={blog.image} 
                      alt={blog.title} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-4 left-4 bg-blue-600 text-white font-mono text-[11px] font-bold px-3 py-1 rounded-full shadow">
                      {blog.category}
                    </div>
                  </div>

                  <div className="p-6 sm:p-8 space-y-3">
                    <div className="flex items-center gap-4 text-xs text-slate-400 font-mono">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-blue-400" />
                        {blog.date}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-blue-400" />
                        {blog.readTime}
                      </span>
                    </div>

                    <h2 className="text-xl font-bold font-heading text-white group-hover:text-blue-400 transition-colors leading-snug">
                      {blog.title}
                    </h2>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      {blog.excerpt}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 sm:px-8 sm:pb-8 pt-2 flex items-center justify-between border-t border-slate-800/80">
                  <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-blue-500" />
                    {blog.author}
                  </span>

                  <button className="inline-flex items-center gap-1 text-xs font-bold text-blue-400 hover:text-blue-300">
                    <span>Read Article</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}
