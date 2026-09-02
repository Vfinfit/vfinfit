import React, { useState } from 'react';
import { useOS } from '../context/OSContext';
import {
  Megaphone,
  TrendingUp,
  Search,
  Star,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  Plus,
  ArrowUpRight,
  MessageSquare,
} from 'lucide-react';

export default function MarketingWorkspace() {
  const {
    marketingCampaigns,
    seoKeywords,
    googleReviews,
    marketingAlerts,
    dispatchEvent,
    setIsTaskModalOpen,
    setSelectedTaskForEdit,
  } = useOS();

  const [activeTab, setActiveTab] = useState('campaigns'); // 'campaigns', 'seo', 'reviews', 'alerts'

  const totalSpend = marketingCampaigns.reduce((acc, c) => acc + c.spend, 0);
  const totalLeads = marketingCampaigns.reduce((acc, c) => acc + c.leads, 0);
  const totalCustomers = marketingCampaigns.reduce((acc, c) => acc + c.customers, 0);
  const totalAttributedRevenue = marketingCampaigns.reduce((acc, c) => acc + c.revenueAttributed, 0);
  const overallROAS = (totalAttributedRevenue / (totalSpend || 1)).toFixed(2);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* ─── Top Marketing Growth Banner ─── */}
      <div className="bg-gradient-to-r from-slate-900 via-purple-950 to-blue-950 rounded-2xl p-6 text-white shadow-xl border border-purple-900/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5 mb-1.5">
              <span className="px-2.5 py-0.5 text-[10px] font-bold tracking-widest uppercase bg-purple-500/20 text-purple-300 border border-purple-400/30 rounded-full">
                Marketing & Growth Command Center
              </span>
              <span className="text-xs text-slate-400">• GA4 + GSC + Meta Ads Connected</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Customer Acquisition & SEO Intelligence
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Connect marketing spend directly to revenue attribution, organic search rankings, and local Google Business reviews.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => {
                setSelectedTaskForEdit(null);
                setIsTaskModalOpen(true);
              }}
              className="flex items-center space-x-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-purple-600/30 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create Growth Task</span>
            </button>
          </div>
        </div>

        {/* Growth KPI Radar Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-purple-900/40">
          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Total Ad Spend</span>
            <span className="text-lg font-extrabold text-white mt-1 block">₹{totalSpend.toLocaleString()}</span>
            <span className="text-[10px] text-slate-400">Meta + Google Ads</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Acquired Leads</span>
            <span className="text-lg font-extrabold text-white mt-1 block">{totalLeads}</span>
            <span className="text-[10px] text-emerald-400 font-semibold">Avg CPL: ₹{(totalSpend / (totalLeads || 1)).toFixed(0)}</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Paid Customers</span>
            <span className="text-lg font-extrabold text-emerald-400 mt-1 block">{totalCustomers}</span>
            <span className="text-[10px] text-emerald-400 font-semibold">{((totalCustomers / (totalLeads || 1)) * 100).toFixed(1)}% Conversion</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Attributed Revenue</span>
            <span className="text-lg font-extrabold text-white mt-1 block">₹{(totalAttributedRevenue / 1000).toFixed(0)}k</span>
            <span className="text-[10px] text-emerald-400 font-semibold">{overallROAS}x ROAS</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Organic Impressions</span>
            <span className="text-lg font-extrabold text-white mt-1 block">540k</span>
            <span className="text-[10px] text-purple-300 font-semibold">CTR: 4.55%</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
            <span className="text-[11px] text-slate-400 font-medium block">Google Reviews</span>
            <span className="text-lg font-extrabold text-amber-300 mt-1 block">5.0 ★</span>
            <span className="text-[10px] text-slate-400">Patna & Kolkata Hubs</span>
          </div>
        </div>
      </div>

      {/* ─── Navigation Tabs ─── */}
      <div className="flex border-b border-slate-200 space-x-6 text-sm font-bold">
        <button
          onClick={() => setActiveTab('campaigns')}
          className={`pb-3 border-b-2 transition-all ${
            activeTab === 'campaigns' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Paid Campaigns & ROAS ({marketingCampaigns.length})
        </button>
        <button
          onClick={() => setActiveTab('seo')}
          className={`pb-3 border-b-2 transition-all ${
            activeTab === 'seo' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Google Search Console Keywords ({seoKeywords.length})
        </button>
        <button
          onClick={() => setActiveTab('reviews')}
          className={`pb-3 border-b-2 transition-all ${
            activeTab === 'reviews' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Local Google Reviews ({googleReviews.length})
        </button>
        <button
          onClick={() => setActiveTab('alerts')}
          className={`pb-3 border-b-2 transition-all ${
            activeTab === 'alerts' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Anomaly Alerts ({marketingAlerts.length})
        </button>
      </div>

      {/* ─── Tab 1: Paid Campaigns & ROAS ─── */}
      {activeTab === 'campaigns' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {marketingCampaigns.map((cmp) => (
              <div key={cmp.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-purple-50 text-purple-700">
                      {cmp.platform}
                    </span>
                    <span className="px-2 py-0.5 text-xs font-bold rounded-md bg-emerald-100 text-emerald-800">
                      {cmp.status}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-2">{cmp.name}</h3>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl">
                  <div>
                    <span className="text-slate-500 block">Spend</span>
                    <span className="font-bold text-slate-900">₹{cmp.spend.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Leads</span>
                    <span className="font-bold text-blue-600">{cmp.leads} (CPL: ₹{cmp.cpl})</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Customers</span>
                    <span className="font-bold text-emerald-600">{cmp.customers}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ROAS</span>
                    <span className="font-extrabold text-purple-700">{cmp.roas}x</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-mono">Revenue: ₹{cmp.revenueAttributed.toLocaleString()}</span>
                  <button
                    onClick={() => {
                      setSelectedTaskForEdit(null);
                      setIsTaskModalOpen(true);
                    }}
                    className="text-purple-600 hover:text-purple-700 font-bold"
                  >
                    Adjust Budget →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Tab 2: SEO Keywords ─── */}
      {activeTab === 'seo' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Google Search Console Keyword Rankings
            </h3>
            <span className="text-xs text-slate-500">Auto-synced daily via GSC Connector</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase">
                  <th className="px-6 py-3">Tracked Query</th>
                  <th className="py-3">Search Volume</th>
                  <th className="py-3">Current Rank</th>
                  <th className="py-3">WoW Change</th>
                  <th className="py-3">Keyword Difficulty</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {seoKeywords.map((kw) => (
                  <tr key={kw.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3.5 font-bold text-slate-900">{kw.keyword}</td>
                    <td className="py-3.5 font-mono text-slate-700">{kw.searchVolume.toLocaleString()} /mo</td>
                    <td className="py-3.5 font-mono font-bold text-purple-700">Position #{kw.currentPosition}</td>
                    <td className="py-3.5">
                      <span className={`font-bold ${kw.change.startsWith('+') ? 'text-emerald-600' : 'text-slate-500'}`}>
                        {kw.change}
                      </span>
                    </td>
                    <td className="py-3.5 text-slate-600">{kw.difficulty}</td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        onClick={() => {
                          setSelectedTaskForEdit(null);
                          setIsTaskModalOpen(true);
                        }}
                        className="px-3 py-1 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-lg font-semibold"
                      >
                        Create SEO Task
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Tab 3: Local Google Reviews & AI Responses ─── */}
      {activeTab === 'reviews' && (
        <div className="space-y-4">
          {googleReviews.map((rev) => (
            <div key={rev.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-900 text-sm">{rev.author}</span>
                  <div className="flex text-amber-400">
                    {[...Array(rev.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs text-slate-500">• {rev.location} ({rev.date})</span>
                </div>
                <span
                  className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                    rev.status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {rev.status}
                </span>
              </div>

              <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                "{rev.comment}"
              </p>

              {/* AI Response Box */}
              <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-900 flex items-center">
                    <Sparkles className="w-3.5 h-3.5 mr-1 text-purple-600" />
                    FinBot AI Suggested Review Response
                  </span>
                  <span className="text-[10px] text-purple-700 font-semibold">Requires Human Sign-off</span>
                </div>
                <p className="text-xs text-slate-800 leading-relaxed">
                  {rev.aiDraftResponse}
                </p>
                {rev.status !== 'PUBLISHED' && (
                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() =>
                        dispatchEvent('review.response_approved', {
                          reviewId: rev.id,
                          responseText: rev.aiDraftResponse,
                        })
                      }
                      className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg shadow-sm"
                    >
                      Approve & Publish to Google Profile
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ─── Tab 4: Marketing Anomaly Alerts ─── */}
      {activeTab === 'alerts' && (
        <div className="space-y-4">
          {marketingAlerts.map((alrt) => (
            <div key={alrt.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex items-start justify-between">
              <div className="flex items-start space-x-3">
                <div className="p-2 bg-amber-100 text-amber-700 rounded-xl mt-0.5">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">{alrt.title}</h4>
                  <p className="text-xs text-slate-600 mt-1">{alrt.description}</p>
                  <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                    <span className="font-semibold text-purple-700">Recommended Action: </span>
                    <span className="text-slate-700">{alrt.suggestedAction}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedTaskForEdit(null);
                  setIsTaskModalOpen(true);
                }}
                className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shrink-0 ml-4 shadow-sm"
              >
                Create Remediating Task
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
