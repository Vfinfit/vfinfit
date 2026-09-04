import 'package:go_router/go_router.dart';

import 'state/auth_provider.dart';

// Auth screens
import 'screens/auth/welcome_screen.dart';
import 'screens/auth/client_login_screen.dart';

// Client portal shells & screens
import 'screens/client/client_shell.dart';
import 'screens/client/client_services_screen.dart';
import 'screens/client/client_applications_screen.dart';
import 'screens/client/client_new_application_screen.dart';
import 'screens/client/client_vault_screen.dart';
import 'screens/client/client_invoices_screen.dart';

// Shared screens
import 'screens/shared/invoice_preview_screen.dart';

/// Dedicated Client-Only Mobile Router.
///
/// Security rules:
///  - Unauthenticated users → /welcome or /login
///  - Authenticated users → /client/services
GoRouter buildRouter(AuthProvider auth) {
  return GoRouter(
    refreshListenable: auth,
    initialLocation: '/welcome',
    redirect: (context, state) {
      final loading = auth.loading;
      final session = auth.session;
      final profile = auth.profile;
      final path = state.uri.path;

      // Still loading
      if (loading) return null;

      // Not authenticated and no fallback profile → allow /welcome and /login
      if (session == null && profile == null) {
        if (path == '/welcome' || path.startsWith('/login')) return null;
        return '/welcome';
      }

      // Authenticated at welcome or login screen — route directly to client services
      if (path == '/welcome' || path.startsWith('/login')) {
        return '/client/services';
      }

      return null;
    },
    routes: [
      // ─── Authentication & Onboarding ──────────────────────────────────────
      GoRoute(
        path: '/welcome',
        name: 'welcome',
        builder: (_, __) => const WelcomeScreen(),
      ),
      GoRoute(
        path: '/login',
        name: 'client-login',
        builder: (_, __) => const ClientLoginScreen(),
      ),

      // ─── Client Portal Shell & Tabs ────────────────────────────────────────
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => ClientShell(shell: shell),
        branches: [
          // Tab 1: Explore & Order Services
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/client/services',
                name: 'client-services',
                builder: (_, __) => const ClientServicesScreen(),
                routes: [
                  GoRoute(
                    path: 'new-application',
                    name: 'client-new-application',
                    builder: (context, state) {
                      final extra = state.extra as Map<String, dynamic>?;
                      return ClientNewApplicationScreen(initialService: extra);
                    },
                  ),
                ],
              ),
            ],
          ),

          // Tab 2: Active Applications Tracker
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/client/applications',
                name: 'client-applications',
                builder: (_, __) => const ClientApplicationsScreen(),
                routes: [
                  GoRoute(
                    path: 'new',
                    builder: (context, state) {
                      final extra = state.extra as Map<String, dynamic>?;
                      return ClientNewApplicationScreen(initialService: extra);
                    },
                  ),
                ],
              ),
            ],
          ),

          // Tab 3: Encrypted Document Vault
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/client/vault',
                name: 'client-vault',
                builder: (_, __) => const ClientVaultScreen(),
              ),
            ],
          ),

          // Tab 4: Invoices & Receipts
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/client/invoices',
                name: 'client-invoices',
                builder: (_, __) => const ClientInvoicesScreen(),
                routes: [
                  GoRoute(
                    path: 'preview',
                    builder: (context, state) {
                      final extra = state.extra as Map<String, dynamic>? ?? {};
                      return InvoicePreviewScreen(
                        invoice: extra,
                        customerName: extra['customerName'] ?? '',
                      );
                    },
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    ],
  );
}
