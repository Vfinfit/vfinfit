import 'package:go_router/go_router.dart';
import 'state/auth_provider.dart';
import 'screens/login_screen.dart';
import 'screens/splash_screen.dart';
import 'screens/admin/admin_shell.dart';
import 'screens/admin/overview_screen.dart';
import 'screens/admin/requests_screen.dart';
import 'screens/admin/customers_screen.dart';
import 'screens/admin/more_screen.dart';
import 'screens/admin/users_screen.dart';
import 'screens/admin/kiosks_screen.dart';
import 'screens/admin/services_screen.dart';
import 'screens/admin/schemas_screen.dart';
import 'screens/admin/taxes_offers_screen.dart';
import 'screens/admin/commissions_screen.dart';
import 'screens/admin/tasks_screen.dart';
import 'screens/shared/chat_tab_screen.dart';
import 'screens/shared/customer_detail_screen.dart';
import 'screens/shared/invoice_preview_screen.dart';
import 'screens/kiosk/kiosk_shell.dart';
import 'screens/kiosk/overview_screen.dart';
import 'screens/kiosk/tasks_screen.dart';
import 'screens/kiosk/customers_screen.dart';
import 'screens/customer/customer_shell.dart';
import 'screens/customer/overview_screen.dart';
import 'screens/customer/requests_screen.dart';
import 'screens/customer/vault_screen.dart';
import 'screens/customer/feeds_screen.dart';
import 'data/profile.dart';
import 'theme/tokens.dart';

GoRouter buildRouter(AuthProvider auth) {
  return GoRouter(
    initialLocation: '/login',
    refreshListenable: auth,
    redirect: (context, state) {
      if (auth.loading) return null;
      final isLoggingIn = state.uri.path == '/login' || state.uri.path == '/';

      if (auth.profile == null || auth.session == null) {
        return isLoggingIn ? null : '/login';
      }

      if (isLoggingIn) {
        switch (auth.profile!.role) {
          case Role.admin:
            return '/admin/overview';
          case Role.agent:
            return '/kiosk/overview';
          case Role.customer:
            return '/customer/overview';
        }
      }

      return null;
    },
    routes: [
      GoRoute(path: '/', builder: (context, state) => const SplashScreen()),
      GoRoute(path: '/login', builder: (context, state) => const LoginScreen()),

      // Admin shell
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => AdminShell(shell: shell),
        branches: [
          StatefulShellBranch(routes: [GoRoute(path: '/admin/overview', builder: (c, s) => const AdminOverviewScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/admin/requests', builder: (c, s) => const AdminRequestsScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/admin/chat', builder: (c, s) => const ChatTabScreen(role: AppRole.admin))]),
          StatefulShellBranch(routes: [
            GoRoute(
              path: '/admin/customers',
              builder: (c, s) => const AdminCustomersScreen(),
              routes: [
                GoRoute(
                  path: ':id',
                  builder: (c, s) => CustomerDetailScreen(
                    role: AppRole.admin,
                    customerId: s.pathParameters['id']!,
                    name: s.uri.queryParameters['name'],
                  ),
                  routes: [
                    GoRoute(
                      path: 'invoice',
                      builder: (c, s) {
                        final extra = s.extra as Map<String, dynamic>;
                        return InvoicePreviewScreen(
                          customerName: extra['name'],
                          customerEmail: extra['email'],
                          customerPhone: extra['phone'],
                          invoiceNo: extra['invoiceNo'],
                          items: extra['items'],
                          paidAmount: extra['paidAmount'],
                        );
                      },
                    ),
                  ],
                ),
              ],
            ),
          ]),
          StatefulShellBranch(routes: [GoRoute(path: '/admin/more', builder: (c, s) => const AdminMoreScreen())]),
        ],
      ),
      GoRoute(path: '/admin/users', builder: (c, s) => const AdminUsersScreen()),
      GoRoute(path: '/admin/kiosks', builder: (c, s) => const AdminKiosksScreen()),
      GoRoute(path: '/admin/services', builder: (c, s) => const AdminServicesScreen()),
      GoRoute(path: '/admin/schemas', builder: (c, s) => const AdminSchemasScreen()),
      GoRoute(path: '/admin/taxes-offers', builder: (c, s) => const AdminTaxesOffersScreen()),
      GoRoute(path: '/admin/commissions', builder: (c, s) => const AdminCommissionsScreen()),
      GoRoute(path: '/admin/tasks', builder: (c, s) => const AdminTasksScreen()),

      // Kiosk shell
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => KioskShell(shell: shell),
        branches: [
          StatefulShellBranch(routes: [GoRoute(path: '/kiosk/overview', builder: (c, s) => const KioskOverviewScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/kiosk/tasks', builder: (c, s) => const KioskTasksScreen())]),
          StatefulShellBranch(routes: [
            GoRoute(
              path: '/kiosk/customers',
              builder: (c, s) => const KioskCustomersScreen(),
              routes: [
                GoRoute(
                  path: ':id',
                  builder: (c, s) => CustomerDetailScreen(
                    role: AppRole.kiosk,
                    customerId: s.pathParameters['id']!,
                    name: s.uri.queryParameters['name'],
                  ),
                ),
              ],
            ),
          ]),
          StatefulShellBranch(routes: [GoRoute(path: '/kiosk/chat', builder: (c, s) => const ChatTabScreen(role: AppRole.kiosk))]),
        ],
      ),

      // Customer shell
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => CustomerShell(shell: shell),
        branches: [
          StatefulShellBranch(routes: [GoRoute(path: '/customer/overview', builder: (c, s) => const CustomerOverviewScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/customer/requests', builder: (c, s) => const CustomerRequestsScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/customer/vault', builder: (c, s) => const CustomerVaultScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/customer/feeds', builder: (c, s) => const CustomerFeedsScreen())]),
        ],
      ),
    ],
  );
}
