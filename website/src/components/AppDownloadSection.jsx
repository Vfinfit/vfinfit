import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import VfinfitPhones from './VfinfitPhones';

export default function AppDownloadSection() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 my-8">
      
      {/* Container Box - Whitish modern card */}
      <div className="relative rounded-3xl bg-white border border-slate-200 shadow-xl overflow-hidden p-8 sm:p-12 lg:p-16">
        
        {/* Subtle Ambient Glows */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#1D24AB]/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-blue-50/80 rounded-full blur-3xl pointer-events-none"></div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          
          {/* Left Column: Download Info & CTAs */}
          <div className="lg:col-span-7 space-y-6 text-left">

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-bai tracking-[-0.02em] leading-tight text-slate-900">
              Your Compliance &amp; Tax Partner, <br />
              <span className="text-[#1D24AB]">Right in Your Pocket.</span>
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl font-normal">
              File taxes, track GST returns, upload documents to your encrypted vault, and receive proactive compliance deadline alerts directly on iOS &amp; Android.
            </p>

            {/* Feature Pills */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-[#1D24AB] flex-shrink-0" />
                <span>Instant ITR &amp; GST Filing</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-[#1D24AB] flex-shrink-0" />
                <span>AES-256 Document Vault</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-[#1D24AB] flex-shrink-0" />
                <span>Advance Deadline Reminders</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-[#1D24AB] flex-shrink-0" />
                <span>Zero Hidden Fees Guarantee</span>
              </div>
            </div>

            {/* Store Download Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-4">
              
              {/* Apple App Store */}
              <a
                href="https://apps.apple.com"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3.5 px-5 py-3 bg-black text-white rounded-xl border border-slate-800 font-bold hover:bg-slate-900 transition-all shadow-md hover:shadow-lg hover:scale-105 active:scale-95 h-14 min-w-[190px] justify-center"
              >
                <svg className="w-7 h-7 fill-current text-white flex-shrink-0" viewBox="0 0 384 512">
                  <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
                </svg>
                <div className="text-left leading-tight">
                  <div className="text-[9px] text-slate-300 uppercase tracking-widest font-sans font-medium">Download on the</div>
                  <div className="text-sm sm:text-base font-bold tracking-tight text-white font-sans">App Store</div>
                </div>
              </a>

              {/* Google Play Store */}
              <a
                href="/vfinfit-release.apk"
                download="vfinfit-release.apk"
                className="flex items-center gap-3.5 px-5 py-3 bg-black text-white rounded-xl border border-slate-800 font-bold hover:bg-slate-900 transition-all shadow-md hover:shadow-lg hover:scale-105 active:scale-95 h-14 min-w-[190px] justify-center"
              >
                <svg className="w-7 h-7 flex-shrink-0" viewBox="0 0 24 24" fill="none">
                  <path d="M3.6 1.8L13.8 12L3.6 22.2C3.2 21.8 3 21.2 3 20.4V3.6C3 2.8 3.2 2.2 3.6 1.8Z" fill="#00E676"/>
                  <path d="M17.2 8.6L13.8 12L3.6 1.8C4.1 1.4 4.8 1.4 5.5 1.8L17.2 8.6Z" fill="#00B0FF"/>
                  <path d="M17.2 15.4L5.5 22.2C4.8 22.6 4.1 22.6 3.6 22.2L13.8 12L17.2 15.4Z" fill="#FF3D00"/>
                  <path d="M21.5 11.1L17.2 8.6L13.8 12L17.2 15.4L21.5 12.9C22.2 12.5 22.2 11.5 21.5 11.1Z" fill="#FFC400"/>
                </svg>
                <div className="text-left leading-tight">
                  <div className="text-[9px] text-slate-300 uppercase tracking-widest font-sans font-medium">GET IT ON</div>
                  <div className="text-sm sm:text-base font-bold tracking-tight text-white font-sans">Google Play</div>
                </div>
              </a>

            </div>

          </div>

          {/* Right Column: 3D Phones Showcase */}
          <div className="lg:col-span-5 flex justify-center items-center overflow-visible">
            <div className="w-full max-w-sm sm:max-w-md scale-90 sm:scale-100 transform-gpu">
              <VfinfitPhones />
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}

