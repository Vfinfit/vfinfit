import 'package:go_router/go_router.dart';

import 'data/profile.dart';
import 'state/auth_provider.dart';

// Auth screens
import 'screens/auth/client_login_screen.dart';
import 'screens/auth/kiosk_login_screen.dart';

// Client portal shells & screens
import 'screens/client/client_shell.dart';
import 'screens/client/client_services_screen.dart';
import 'screens/client/client_applications_screen.dart';
import 'screens/client/client_new_application_screen.dart';
import 'screens/client/client_vault_screen.dart';
import 'screens/client/client_invoices_screen.dart';

// Kiosk panel shells & screens
import 'screens/kiosk/kiosk_shell.dart';
import 'screens/kiosk/kiosk_workstation_screen.dart';
import 'screens/kiosk/kiosk_clients_screen.dart';
import 'screens/kiosk/kiosk_new_request_screen.dart';
import 'screens/kiosk/kiosk_wallet_screen.dart';
import 'screens/kiosk/kiosk_tasks_screen.dart';

// Shared screens
import 'screens/shared/invoice_preview_screen.dart';

/// Builds the GoRouter with strict CLIENT / KIOSK-EMPLOYEE role guards.
///
/// Security rules:
///  - Unauthenticated users → always sent to /login (ClientLoginScreen)
///  - CUSTOMER role           → /client/* only; /kiosk/* blocked → redirect /client/services
///  - AGENT or ADMIN role     → /kiosk/* only; /client/* blocked → redirect /kiosk/workstation
///  - Backend is the authority; client-side state merely reflects it.
GoRouter buildRouter(AuthProvider auth) {
  return GoRouter(
    refreshListenable: auth,
    initialLocation: '/login',
    redirect: (context, state) {
      final loading = auth.loading;
      final session = auth.session;
      final profile = auth.profile;
      final path = state.uri.path;

      // Still loading — show nothing yet
      if (loading) return null;

      // Not authenticated and no fallback profile → go to login
      if (session == null && profile == null) {
        if (path.startsWith('/login')) return null;
        return '/login';
      }

      // Authenticated but profile not yet resolved → wait
      if (profile == null) return null;

      final isClient = profile.role == Role.customer;
      final isKiosk = profile.role == Role.agent || profile.role == Role.admin;

      // A CLIENT must not access /kiosk routes
      if (isClient && path.startsWith('/kiosk')) {
        return '/client/services';
      }

      // A KIOSK / EMPLOYEE must not access /client routes
      if (isKiosk && path.startsWith('/client')) {
        return '/kiosk/workstation';
      }

      // Authenticated at login screen — route based on role
      if (path.startsWith('/login')) {
        if (isClient) return '/client/services';
        if (isKiosk) return '/kiosk/workstation';
      }

      return null;
    },
    routes: [
      // ─── Authentication ────────────────────────────────────────────────────
      GoRoute(
        path: '/login',
        name: 'client-login',
        builder: (_, __) => const ClientLoginScreen(),
        routes: [
          GoRoute(
            path: 'kiosk',
            name: 'kiosk-login',
            builder: (_, __) => const KioskLoginScreen(),
          ),
        ],
      ),

      // ─── Client Portal (CUSTOMER role only) ───────────────────────────────
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => ClientShell(shell: shell),
        branches: [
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
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/client/vault',
                name: 'client-vault',
                builder: (_, __) => const ClientVaultScreen(),
              ),
            ],
          ),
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
                      return InvoicePreviewScreen(invoice: extra, customerName: extra['customerName'] ?? '');
                    },
                  ),
                ],
              ),
            ],
          ),
        ],
      ),

      // ─── Kiosk / Employee Panel (AGENT + ADMIN roles) ─────────────────────
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => KioskShell(shell: shell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/kiosk/workstation',
                name: 'kiosk-workstation',
                builder: (_, __) => const KioskWorkstationScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/kiosk/clients',
                name: 'kiosk-clients',
                builder: (_, __) => const KioskClientsScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/kiosk/new-request',
                name: 'kiosk-new-request',
                builder: (_, __) => const KioskNewRequestScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/kiosk/wallet',
                name: 'kiosk-wallet',
                builder: (_, __) => const KioskWalletScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/kiosk/tasks',
                name: 'kiosk-tasks',
                builder: (_, __) => const KioskTasksScreen(),
              ),
            ],
          ),
        ],
      ),
    ],
  );
}
