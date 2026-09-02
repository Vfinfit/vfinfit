import React, { useState, useRef, useEffect } from "react";
import { Volume2, VolumeX, Play, Pause } from "lucide-react";
import "./VfinfitPhones.css";

const Logo = () => (
  <div className="vf-logo">
    <div className="vf-logo-mark">
      <span>fin</span>
      <span className="vf-arrow">↙</span>
    </div>

    <div className="vf-logo-text">
      <strong>VFINFIT</strong>
      <small>TAX CONSULTANT</small>
    </div>
  </div>
);

const Icon = ({ type }) => {
  const paths = {
    document:
      "M7 2.5h7l3 3v16H7a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2Zm7 0v4h4M9 11h6M9 15h6M9 19h4",
    gst:
      "M5 3h14v18H5zM8 7h8M8 11h8M8 15h4M15 15h1",
    chart:
      "M4 19V5M4 19h17M8 15l3-4 3 2 5-6",
    business:
      "M4 20h16M6 20V7h12v13M9 7V4h6v3M9 11h2M13 11h2M9 15h2M13 15h2",
    shield:
      "M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3ZM8.5 12l2.2 2.2 4.8-5",
    headset:
      "M4 13v-2a8 8 0 0 1 16 0v2M4 13h3v5H5a1 1 0 0 1-1-1v-4ZM20 13h-3v5h2a1 1 0 0 0 1-1v-4ZM17 19c-1 1-2.5 1.5-4 1.5",
  };

  return (
    <svg viewBox="0 0 24 24" className="vf-icon" fill="none">
      <path
        d={paths[type]}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const Service = ({ icon, title }) => (
  <div className="vf-service">
    <div className="vf-service-icon">
      <Icon type={icon} />
    </div>
    <span>{title}</span>
  </div>
);

const BottomNav = ({ active = "home" }) => (
  <div className="vf-bottom-nav">
    <div className={active === "home" ? "active" : ""}>
      <span className="nav-symbol">⌂</span>
      <small>Home</small>
    </div>

    <div className={active === "services" ? "active" : ""}>
      <span className="nav-symbol">⊞</span>
      <small>Services</small>
    </div>

    <div className="nav-consult">
      <span>⌕</span>
      <small>Consult</small>
    </div>

    <div>
      <span className="nav-symbol">▱</span>
      <small>Documents</small>
    </div>

    <div>
      <span className="nav-symbol">♙</span>
      <small>Profile</small>
    </div>
  </div>
);

/* -------------------------------------------------------
   FRONT IPHONE — 19.5:9 SCREEN WITH HERO.MP4 VIDEO
------------------------------------------------------- */

const FrontPhone = () => {
  const videoRef = useRef(null);
  const [canLoadVideo, setCanLoadVideo] = useState(false);

  useEffect(() => {
    // Defer loading large video stream until after initial LCP paint
    const timer = setTimeout(() => {
      setCanLoadVideo(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="vf-phone vf-phone-front">
      <div className="vf-phone-frame">
        <div className="vf-screen vf-screen-video-mode">

          {/* Dynamic Island */}
          <div className="vf-dynamic-island">
            <span />
          </div>

          {/* 19.5:9 Ratio Zoomed Hero Video with Poster Image */}
          <video
            ref={videoRef}
            src={canLoadVideo ? "/hero.mp4" : undefined}
            poster="/hero-poster.webp"
            autoPlay
            loop
            muted
            playsInline
            preload="none"
            className="vf-screen-video"
            aria-label="Vfinfit App Demo Video"
          />

          {/* iOS Home Indicator Bar */}
          <div className="vf-home-bar" />

        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------
   BACK IPHONE — APP DASHBOARD PERSPECTIVE
------------------------------------------------------- */

const BackPhone = () => (
  <div className="vf-phone vf-phone-back">
    <div className="vf-phone-frame">
      <div className="vf-screen">

        <div className="vf-dynamic-island">
          <span />
        </div>

        <div className="vf-status">
          <span>9:41</span>
          <div>
            <span>◉</span>
            <span>⌁</span>
            <span>▰</span>
          </div>
        </div>

        <div className="vf-header">
          <Logo />

          <div className="vf-menu">
            <span />
            <span />
            <span />
          </div>
        </div>

        <div className="vf-welcome">
          <h2>
            Welcome back,
            <br />
            <i>Let's simplify taxes for you.</i>
          </h2>
        </div>

        <div className="vf-overview">
          <span className="overview-label">Your Overview</span>

          <div className="overview-grid">
            <div>
              <small>Upcoming Due</small>
              <strong>02</strong>
              <span>Tasks</span>
            </div>

            <div>
              <small>Documents</small>
              <strong>12</strong>
              <span>Uploaded</span>
            </div>

            <div>
              <small>Refund Status</small>
              <b>In Progress</b>
            </div>
          </div>
        </div>

        <div className="vf-activity-header">
          <h3>Recent Activity</h3>
          <span>View All</span>
        </div>

        <div className="vf-activity">

          <div className="activity-row">
            <div className="activity-icon">
              <Icon type="document" />
            </div>

            <div className="activity-info">
              <strong>ITR Filing AY 2024-25</strong>
              <small>10 May 2024</small>
            </div>

            <em className="success">Submitted</em>
          </div>

          <div className="activity-row">
            <div className="activity-icon">
              <Icon type="document" />
            </div>

            <div className="activity-info">
              <strong>GST Return - April 2024</strong>
              <small>08 May 2024</small>
            </div>

            <em className="success">Filed</em>
          </div>

          <div className="activity-row">
            <div className="activity-icon">
              <Icon type="document" />
            </div>

            <div className="activity-info">
              <strong>TDS Return Q4</strong>
              <small>05 May 2024</small>
            </div>

            <em className="pending">Pending</em>
          </div>

        </div>

        <div className="vf-question-card">
          <div>
            <strong>Have Questions?</strong>
            <p>Talk to our tax expert now.</p>
            <button>Book Consultation</button>
          </div>

          <div className="vf-question-image">
            <div className="fake-laptop" />
          </div>
        </div>

        <BottomNav />
      </div>
    </div>
  </div>
);

/* -------------------------------------------------------
   MAIN COMPONENT
------------------------------------------------------- */

export default function VfinfitPhones() {
  return (
    <section className="vfinfit-showcase">

      <div className="vf-glow vf-glow-one" />
      <div className="vf-glow vf-glow-two" />

      <div className="vf-floating-stage">

        <div className="vf-phone-shadow shadow-front" />
        <div className="vf-phone-shadow shadow-back" />

        <BackPhone />
        <FrontPhone />

      </div>

    </section>
  );
}
