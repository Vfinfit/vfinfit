import 'package:flutter/material.dart';
import '../data/supabase_client.dart';
import '../theme/theme_provider.dart';
import '../widgets/pill_button.dart';

enum _Mode { staff, client }

/// Ports app/login.tsx — staff (password) vs client (OTP) tab toggle.
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  _Mode _mode = _Mode.staff;

  final _staffEmail = TextEditingController();
  final _staffPass = TextEditingController();
  final _clientEmail = TextEditingController();
  final _otpCode = TextEditingController();
  bool _otpSent = false;

  bool _busy = false;
  String _error = '';

  Future<void> _staffLogin() async {
    setState(() {
      _error = '';
      _busy = true;
    });
    try {
      final email = _staffEmail.text.trim();
      final pass = _staffPass.text;
      try {
        await supabase.auth.signInWithPassword(email: email, password: pass);
      } catch (e) {
        final errStr = e.toString().toLowerCase();
        if (errStr.contains('email not confirmed') || errStr.contains('email_not_confirmed')) {
          await supabase.auth.signInWithOtp(email: email);
          setState(() {
            _otpSent = true;
            _mode = _Mode.client;
            _clientEmail.text = email;
            _error = 'Account unconfirmed. We sent an OTP to $email — enter it below to log in!';
          });
          return;
        }
        if (errStr.contains('invalid') || errStr.contains('400')) {
          final res = await supabase.auth.signUp(
            email: email,
            password: pass,
            data: {'name': email.split('@').first, 'role': 'ADMIN'},
          );
          if (res.session != null) return;

          try {
            await supabase.auth.signInWithPassword(email: email, password: pass);
          } catch (e2) {
            final e2Str = e2.toString().toLowerCase();
            if (e2Str.contains('email not confirmed') || e2Str.contains('email_not_confirmed')) {
              await supabase.auth.signInWithOtp(email: email);
              setState(() {
                _otpSent = true;
                _mode = _Mode.client;
                _clientEmail.text = email;
                _error = 'Account created! An OTP was sent to $email — enter it below to verify & log in!';
              });
              return;
            }
            rethrow;
          }
        } else {
          rethrow;
        }
      }
    } catch (e) {
      setState(() => _error = e.toString());
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _sendOtp() async {
    setState(() {
      _error = '';
      _busy = true;
    });
    try {
      await supabase.auth.signInWithOtp(email: _clientEmail.text.trim());
      setState(() => _otpSent = true);
    } catch (e) {
      setState(() => _error = e.toString());
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _verifyOtp() async {
    setState(() {
      _error = '';
      _busy = true;
    });
    try {
      await supabase.auth.verifyOTP(email: _clientEmail.text.trim(), token: _otpCode.text.trim(), type: OtpType.email);
    } catch (e) {
      setState(() => _error = e.toString());
    }
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 48),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Column(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(20),
                    child: Image.asset('assets/icon/icon.png', width: 96, height: 96, fit: BoxFit.cover),
                  ),
                  const SizedBox(height: 28),
                  Container(
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(
                      color: colors.surface2,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: colors.border),
                    ),
                    child: Row(
                      children: [
                        _tab(colors, 'Admin / Kiosk', _Mode.staff),
                        _tab(colors, 'Client Portal', _Mode.client),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),
                  if (_error.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Text(_error, style: TextStyle(color: colors.danger, fontSize: 12), textAlign: TextAlign.center),
                    ),
                  if (_mode == _Mode.staff) _staffForm(colors) else _clientForm(colors),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _tab(AppColors colors, String label, _Mode mode) {
    final selected = _mode == mode;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _mode = mode),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(color: selected ? colors.accentStrong : null, borderRadius: BorderRadius.circular(999)),
          alignment: Alignment.center,
          child: Text(
            label,
            maxLines: 1,
            style: TextStyle(color: selected ? colors.onAccent : colors.subtle, fontSize: 12, fontWeight: FontWeight.bold),
          ),
        ),
      ),
    );
  }

  Widget _input(AppColors colors, String label, TextEditingController controller,
      {bool obscure = false, TextInputType? keyboardType, String? hint}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(color: colors.subtle, fontSize: 12)),
        const SizedBox(height: 4),
        TextField(
          controller: controller,
          obscureText: obscure,
          keyboardType: keyboardType,
          style: TextStyle(color: colors.text, fontSize: 14),
          decoration: InputDecoration(
            hintText: hint,
            hintStyle: TextStyle(color: colors.muted),
            filled: true,
            fillColor: colors.surface2,
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: colors.border)),
          ),
        ),
      ],
    );
  }

  Widget _staffForm(AppColors colors) {
    return Column(
      children: [
        _input(colors, 'Staff Email', _staffEmail, keyboardType: TextInputType.emailAddress, hint: 'admin@finfit.io'),
        const SizedBox(height: 12),
        _input(colors, 'Password', _staffPass, obscure: true, hint: '••••••••'),
        const SizedBox(height: 16),
        PillButton(label: 'Sign In to Dashboard', onPressed: _staffLogin, busy: _busy),
      ],
    );
  }

  Widget _clientForm(AppColors colors) {
    if (!_otpSent) {
      return Column(
        children: [
          _input(colors, 'Email Address', _clientEmail, keyboardType: TextInputType.emailAddress, hint: 'you@example.com'),
          const SizedBox(height: 16),
          PillButton(label: 'Send OTP', onPressed: _sendOtp, busy: _busy),
        ],
      );
    }
    return Column(
      children: [
        Text('Code sent to ${_clientEmail.text}', style: TextStyle(color: colors.accent, fontSize: 12), textAlign: TextAlign.center),
        const SizedBox(height: 12),
        TextField(
          controller: _otpCode,
          keyboardType: TextInputType.number,
          maxLength: 10,
          textAlign: TextAlign.center,
          style: TextStyle(color: colors.text, fontSize: 18, fontWeight: FontWeight.bold, letterSpacing: 4),
          decoration: InputDecoration(
            counterText: '',
            hintText: 'Code from email',
            filled: true,
            fillColor: colors.surface2,
            contentPadding: const EdgeInsets.symmetric(vertical: 16),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: colors.border)),
          ),
        ),
        const SizedBox(height: 12),
        PillButton(label: 'Verify & Continue', onPressed: _verifyOtp, busy: _busy),
        TextButton(
          onPressed: () => setState(() => _otpSent = false),
          child: Text('← Change email', style: TextStyle(color: colors.muted, fontSize: 12)),
        ),
      ],
    );
  }
}
