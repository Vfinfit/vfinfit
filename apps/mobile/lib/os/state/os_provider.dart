import 'package:flutter/material.dart';
import '../models/models.dart';
import '../models/seed_data.dart';

class OSProvider extends ChangeNotifier {
  Organization organization = seedOrganization;
  List<UserProfile> users = List.from(seedUsers);
  String currentUserId = 'usr_ceo_01';
  String activeRole = 'CEO'; // 'CEO', 'CTO', 'MARKETING', 'OPERATIONS', 'KIOSK', 'CLIENT', 'SYSTEM_ADMIN'

  // Entities
  List<Customer> customers = List.from(seedCustomers);
  List<Lead> leads = List.from(seedLeads);
  List<ServiceItem> services = List.from(seedServices);
  List<ServiceApplication> applications = List.from(seedApplications);
  List<TaskItem> tasks = List.from(seedTasks);
  List<TechProject> projects = List.from(seedProjects);
  List<TechBug> bugs = List.from(seedBugs);
  List<ApprovalItem> approvals = List.from(seedApprovals);
  List<MarketingCampaign> campaigns = List.from(seedMarketingCampaigns);
  List<SEOKeyword> keywords = List.from(seedSEOKeywords);
  List<GoogleReview> reviews = List.from(seedGoogleReviews);
  List<MarketingAlert> alerts = List.from(seedMarketingAlerts);
  List<InvoiceItem> invoices = List.from(seedInvoices);
  List<NotificationItem> notifications = List.from(seedNotifications);
  List<ActivityLogItem> activityLogs = List.from(seedActivityLogs);
  List<AuditLogItem> auditLogs = List.from(seedAuditLogs);

  UserProfile get currentUser =>
      users.firstWhere((u) => u.id == currentUserId, orElse: () => users.first);

  void setActiveRole(String newRole) {
    activeRole = newRole;
    // Switch currentUser context matching role
    if (newRole == 'CEO') currentUserId = 'usr_ceo_01';
    if (newRole == 'CTO') currentUserId = 'usr_cto_01';
    if (newRole == 'MARKETING') currentUserId = 'usr_mktg_01';
    if (newRole == 'OPERATIONS') currentUserId = 'usr_ops_01';
    if (newRole == 'KIOSK') currentUserId = 'usr_kiosk_01';
    if (newRole == 'CLIENT') currentUserId = 'usr_client_01';
    if (newRole == 'SYSTEM_ADMIN') currentUserId = 'usr_admin_01';

    logActivity('role.switched', 'User', currentUserId, 'Switched active workspace viewport to $newRole.');
    notifyListeners();
  }

  // ─── Central Event Bus ───
  void dispatchEvent(String eventType, Map<String, dynamic> payload) {
    final now = DateTime.now().toString().substring(0, 16);

    switch (eventType) {
      case 'task.created':
        logActivity('task.created', 'Task', payload['taskId'] ?? '', 'Created: ${payload['title']}');
        logAudit('TASK_CREATE', 'Task', payload['taskId'] ?? '', 'Task created by ${currentUser.name}');
        addNotification('New Task Assigned', 'Task "${payload['title']}" was assigned to ${payload['assignedTo']}');
        break;

      case 'approval.decided':
        final apprId = payload['approvalId'] as String;
        final decision = payload['decision'] as String;
        final item = approvals.firstWhere((a) => a.id == apprId);
        item.status = decision;
        item.approvedBy = currentUser.name;
        logActivity('approval.decided', 'Approval', apprId, 'Executive decision: $decision by ${currentUser.name}');
        logAudit('APPROVAL_DECIDED', 'Approval', apprId, 'Status updated to $decision');
        addNotification('Approval Signed Off', 'Approval $apprId was $decision by ${currentUser.name}');
        break;

      case 'application.stage_advanced':
        final appId = payload['appId'] as String;
        final app = applications.firstWhere((a) => a.id == appId);
        app.currentStageNumber = payload['nextStageNumber'] ?? (app.currentStageNumber + 1);
        app.currentStageName = payload['nextStageName'] ?? 'Next Stage';
        app.stageProgressPercent = payload['progressPercent'] ?? 100;
        if (app.stageProgressPercent >= 100) {
          app.status = 'COMPLETED';
          app.slaStatus = 'ON_TIME';
        }
        logActivity('application.stage_advanced', 'Application', appId, 'Stage advanced to ${app.currentStageName}');
        logAudit('APP_STAGE_ADVANCE', 'Application', appId, 'Progress set to ${app.stageProgressPercent}%');
        addNotification('Application Milestone Reached', '${app.customerName} - ${app.currentStageName}');
        break;

      case 'payment.received':
        final appId = payload['appId'] as String;
        final amount = payload['amount'] as double;
        final app = applications.firstWhere((a) => a.id == appId, orElse: () => applications.first);
        app.paymentStatus = 'PAID';
        invoices.insert(
          0,
          InvoiceItem(
            id: 'inv_${DateTime.now().millisecondsSinceEpoch}',
            invoiceNumber: 'VF/INV/2026/${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}',
            customerName: app.customerName,
            customerEmail: app.customerEmail,
            serviceName: app.serviceName,
            totalAmount: amount,
            status: 'PAID',
            issueDate: now,
            pdfUrl: 'https://vfinfit.com/invoices/receipt.pdf',
          ),
        );
        logActivity('payment.received', 'Invoice', appId, 'Payment of ₹$amount confirmed via ${payload['method']}');
        logAudit('PAYMENT_CONFIRMED', 'Invoice', appId, 'Amount ₹$amount received');
        addNotification('Payment Confirmed', 'Received ₹$amount for ${app.customerName}');
        break;

      case 'review.approved':
        final revId = payload['reviewId'] as String;
        final rev = reviews.firstWhere((r) => r.id == revId);
        rev.status = 'PUBLISHED';
        logActivity('review.published', 'Review', revId, 'Published AI response to Google Profile');
        break;
    }
    notifyListeners();
  }

  // ─── Actions ───
  void createTask({
    required String title,
    required String description,
    required String department,
    required String priority,
    required String assignedTo,
    required String dueDate,
    String? relatedEntityType,
    String? relatedEntityId,
  }) {
    final newTask = TaskItem(
      id: 'TSK-${1000 + tasks.length + 1}',
      title: title,
      description: description,
      department: department,
      priority: priority,
      status: 'TODO',
      assignedTo: assignedTo,
      createdBy: currentUser.name,
      dueDate: dueDate,
      relatedEntityType: relatedEntityType,
      relatedEntityId: relatedEntityId,
      comments: ['Task assigned by ${currentUser.name}'],
    );
    tasks.insert(0, newTask);
    dispatchEvent('task.created', {
      'taskId': newTask.id,
      'title': title,
      'assignedTo': assignedTo,
    });
  }

  void registerCustomer({
    required String name,
    required String phone,
    required String email,
    required String panNumber,
    String referralSource = 'Kiosk Walk-in',
  }) {
    final newCust = Customer(
      id: 'cust_${DateTime.now().millisecondsSinceEpoch}',
      name: name,
      email: email,
      phone: phone,
      panNumber: panNumber.toUpperCase(),
      aadharNumber: 'XXXX-XXXX-XXXX',
      kycStatus: 'VERIFIED',
      referralSource: referralSource,
      totalSpent: 0.0,
      activeApplicationsCount: 0,
      createdAt: DateTime.now().toString().substring(0, 10),
    );
    customers.insert(0, newCust);
    logActivity('customer.registered', 'Customer', newCust.id, 'Registered new customer: $name');
    notifyListeners();
  }

  void createApplication({
    required String customerId,
    required String customerName,
    required String customerEmail,
    required String customerPhone,
    required String serviceId,
  }) {
    final srv = services.firstWhere((s) => s.id == serviceId, orElse: () => services.first);
    final newApp = ServiceApplication(
      id: 'VF-APP-${1020 + applications.length + 1}',
      customerId: customerId,
      customerName: customerName,
      customerEmail: customerEmail,
      customerPhone: customerPhone,
      serviceId: serviceId,
      serviceName: srv.name,
      status: 'INTAKE',
      currentStageNumber: 1,
      currentStageName: 'Document Verification',
      stageProgressPercent: 20,
      slaStatus: 'ON_TIME',
      slaDeadline: DateTime.now().add(Duration(days: srv.turnaroundDays)).toString().substring(0, 16),
      assignedEmployeeId: 'usr_ops_01',
      assignedEmployeeName: 'Priya Sharma, FCA',
      kioskId: 'ksk_patna_01',
      kioskName: 'Maurya Lok Main Kiosk (Patna)',
      feeAmount: srv.basePrice,
      paymentStatus: 'PAID',
      documents: [
        ApplicationDocument(id: 'doc_${DateTime.now().millisecondsSinceEpoch}', name: 'PAN & Intake Form', fileUrl: 'https://vfinfit.com/docs/pan.pdf', status: 'VERIFIED'),
      ],
      createdAt: DateTime.now().toString().substring(0, 16),
    );
    applications.insert(0, newApp);
    logActivity('application.created', 'Application', newApp.id, 'Created new application for $customerName');
    notifyListeners();
  }

  void logActivity(String action, String entity, String entityId, String details) {
    activityLogs.insert(
      0,
      ActivityLogItem(
        id: 'act_${DateTime.now().millisecondsSinceEpoch}',
        timestamp: DateTime.now().toString().substring(0, 16),
        actor: currentUser.name,
        actorRole: activeRole,
        action: action,
        entity: entity,
        entityId: entityId,
        details: details,
      ),
    );
  }

  void logAudit(String action, String entity, String entityId, String details) {
    auditLogs.insert(
      0,
      AuditLogItem(
        id: 'aud_${DateTime.now().millisecondsSinceEpoch}',
        timestamp: DateTime.now().toString().substring(0, 16),
        actor: currentUser.email,
        actorRole: activeRole,
        action: action,
        entity: entity,
        entityId: entityId,
        ip: '103.212.144.18',
        details: details,
      ),
    );
  }

  void addNotification(String title, String message) {
    notifications.insert(
      0,
      NotificationItem(
        id: 'notif_${DateTime.now().millisecondsSinceEpoch}',
        title: title,
        message: message,
        timestamp: 'Just now',
        isRead: false,
      ),
    );
  }

  // ─── FinBot AI Engine (Role-Gated) ───
  String askFinBot(String prompt) {
    final lower = prompt.toLowerCase();
    switch (activeRole) {
      case 'CEO':
        if (lower.contains('attention') || lower.contains('risk')) {
          return 'Executive Summary: 1 application (Sunita Agarwal - GST) is AT_RISK on SLA. 2 high-priority approvals are pending your sign-off (₹25k Meta budget & ₹3.7k MSME volume discount). Marketing ROAS is running strong at 6.8x.';
        }
        return 'Executive Overview: Company revenue inflow is ₹18,48,200 with 142 converted clients across Patna & Kolkata. Overall operations turnaround is 28.4 hours against the 48-hour SLA target.';

      case 'CTO':
        return 'Tech Health Report: Supabase connection pool latency is healthy at 42ms. All CI workflows passing. 1 high severity bug (GSTR-2B batch parser) assigned to Vikram Malhotra.';

      case 'MARKETING':
        return 'Growth Briefing: Meta Ads campaign "FY25 ITR Deadline" generated 620 leads with ₹67.74 CPL. Organic position for "CA for ITR filing Patna" reached Rank #1 on Google Search.';

      case 'OPERATIONS':
        return 'Operations Pipeline: 2 active applications in queue. VF-APP-1025 requires GSTR-2B reconciliation before 20:00 SLA deadline.';

      case 'KIOSK':
        return 'Kiosk Counter Stats: Maurya Lok Hub generated ₹34,140 in withdrawable commissions this month with 4 walk-ins served today.';

      case 'CLIENT':
        return 'Your Tax Status: Your ITR-2 filing (VF-APP-1024) is in Stage 2 (AIS & 26AS Computation). Estimated completion: Tomorrow 18:00. Official ITR-V will be delivered to your vault.';

      case 'SYSTEM_ADMIN':
        return 'Security Posture: Strict Supabase RLS enforced. 7 active staff roles with 100% audit logging coverage.';

      default:
        return 'FinBot is ready to assist your workspace workflow.';
    }
  }
}
