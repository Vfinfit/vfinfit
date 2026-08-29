import React,{useState} from "react";
import {useNavigate} from "react-router-dom";
import Logo from "../components/Logo";

export default function OTPPage(){
 const [otp,setOtp]=useState(["","","","","",""]); const nav=useNavigate();
 const change=(i,v)=>{const n=[...otp];n[i]=v.slice(-1);setOtp(n)};
 return <div className="auth-page"><div className="otp-card"><Logo/><div className="eyebrow">SECURE VERIFICATION</div><h1>Enter OTP</h1><p>We sent a 6-digit code to your registered mobile number.</p><div className="otp-inputs">{otp.map((v,i)=><input key={i} value={v} onChange={e=>change(i,e.target.value)} maxLength="1"/>)}</div><small>Resend OTP in 00:45</small><button className="primary-btn" onClick={()=>nav("/")}>Verify & Continue</button><div className="security-note">For your security, never share your OTP with anyone.</div></div></div>;
}