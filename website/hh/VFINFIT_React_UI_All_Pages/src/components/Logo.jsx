import React from "react";

export default function Logo({ light = false }) {
  return (
    <div className={"logo " + (light ? "logo-light" : "")}>
      <div className="logo-mark"><span>fin</span><b>↙</b></div>
      <div>
        <strong>VFINFIT</strong>
        <small>TAX CONSULTANT</small>
      </div>
    </div>
  );
}