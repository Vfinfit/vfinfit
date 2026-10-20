import React, { useState, useEffect } from 'react';
import { X, LogIn, Lock, Mail, Shield, User, ArrowLeft, KeyRound } from 'lucide-react';
import { authService } from '../services/supabaseAuth';

export default function StaffLoginModal({ isOpen, onClose, onSwitchToClient }) {
  const [role, setRole] = useState('ADMIN'); // 'ADMIN' or 'AGENT'
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [otpMode, setOtpMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  // Keyboard Escape listener
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isAdmin = role === 'ADMIN';
  const emailPlaceholder = isAdmin ? 'admin@finfit.io' : 'kiosk_delhi@finfit.io';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const emailToUse = (userId && userId.includes('@')) ? userId : userId.trim();

    if (otpMode && !otpSent) {
      const sent = await authService.sendOTP(emailToUse);
      setLoading(false);
      if (!sent.success) { setError(sent.error); return; }
      setOtpSent(true); setPassword(''); setSuccess('If this account is eligible, a sign-in code will arrive by email.'); return;
    }
    const res = otpMode ? await authService.verifyOTP(emailToUse, password) : await authService.signIn({
      email: emailToUse,
      password: password,
      roleHint: role,
    });

    setLoading(false);
    if (!res.success) {
      setError(res.error || 'Authentication failed. Please check credentials.');
      return;
    }

    // Server-verified authoritative role & workspace routing: credentials -> authenticated identity -> server-verified role -> authorized workspace
    const serverRole = res.user?.role;
    const dest = res.targetWorkspace || ({ ADMIN: '/admin', AGENT: '/kiosk', EMPLOYEE: '/employee', CUSTOMER: '/client' }[serverRole] || '/client');

    let msg = `✓ Authenticated as ${serverRole}. Redirecting to workspace…`;
    if (serverRole === 'CUSTOMER') {
      msg = '✓ Client credentials recognized. Redirecting to Client Portal…';
    } else if (serverRole === 'ADMIN') {
      msg = '✓ Administrator credentials recognized. Redirecting to Company OS…';
    } else if (serverRole === 'AGENT') {
      msg = '✓ Agent credentials recognized. Redirecting to Kiosk Workspace…';
    } else if (serverRole === 'EMPLOYEE') {
      msg = '✓ Staff credentials recognized. Redirecting to Employee Workspace…';
    }

    setSuccess(msg);
    setTimeout(() => {
      onClose();
      window.location.href = dest;
    }, 550);
