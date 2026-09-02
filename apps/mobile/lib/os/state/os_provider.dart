import 'dart:async';
import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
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
  List<CallbackLead> callbackLeads = [];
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

  // Real-time synchronization
  SupabaseClient? _supabase;
  RealtimeChannel? _realtimeChannel;
  final Set<String> _processedEventIds = {};
  bool _isConnected = false;
  bool get isConnected => _isConnected;

  int get unreadNotificationCount => notifications.where((n) => !n.isRead).length;

  List<NotificationItem> get roleNotifications {
    // Filter notifications based on role relevance
    return notifications.where((n) {
      if (n.type == 'CALLBACK_REQUEST') return true; // Visible across executive & operational feeds
      if (activeRole == 'CEO') return true;
      if (activeRole == 'OPERATIONS' && (n.type == 'APPLICATION_STATUS_CHANGED' || n.type == 'TASK_ASSIGNED' || n.relatedEntityType == 'application')) return true;
      if (activeRole == 'KIOSK' && (n.type == 'PAYMENT_RECEIVED' || n.type == 'CALLBACK_REQUEST')) return true;
      if (activeRole == 'MARKETING' && (n.type == 'LEAD_CREATED' || n.type == 'CALLBACK_REQUEST')) return true;
      if (activeRole == 'CTO' && (n.type == 'SYSTEM_ALERT' || n.type == 'BUG_REPORTED')) return true;
      return true;
    }).toList();
  }

  UserProfile get currentUser =>
      users.firstWhere((u) => u.id == currentUserId, orElse: () => users.first);

  void setActiveRole(String newRole) {
    activeRole = newRole;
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

  // ─── Real-Time 2-Way Synchronization Engine ───
  Future<void> initRealtimeSync() async {
    try {
      _supabase = Supabase.instance.client;
      _isConnected = true;
      debugPrint('[VFinFit Sync] Supabase Client connected. Fetching server state...');

      // 1. Initial State Fetch from Supabase
      await _fetchInitialServerState();

      // 2. Subscribe to Postgres Realtime CDC on all authoritative tables
      _realtimeChannel = _supabase!.channel('public:realtime_sync');

      _realtimeChannel!
        // Notification changes
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'notification',
          callback: _handleNotificationCDC,
        )
        // Callback Request changes
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'callback_requests',
          callback: _handleCallbackCDC,
        )
        // Task changes
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'task',
          callback: _handleTaskCDC,
        )
        // Service Request / Application changes
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'service_request',
          callback: _handleServiceRequestCDC,
        )
        // Payment changes
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'payment',
          callback: _handlePaymentCDC,
        )
        // Customer changes
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'customer',
          callback: _handleCustomerCDC,
        )
        // Audit log changes
        .onPostgresChanges(
          event: PostgresChangeEvent.insert,
          schema: 'public',
          table: 'audit_log',
          callback: _handleAuditCDC,
        )
        .subscribe((status, [error]) {
          debugPrint('[VFinFit Sync] Realtime channel status: $status ${error != null ? "- Error: $error" : ""}');
        });

    } catch (e) {
      _isConnected = false;
      debugPrint('[VFinFit Sync] Error connecting Supabase Realtime: $e');
    }
  }

  Future<void> _fetchInitialServerState() async {
    if (_supabase == null) return;
    try {
      // Fetch recent notifications
      final notifRes = await _supabase!
          .from('notification')
          .select('*')
          .order('created_at', ascending: false)
          .limit(30);

      if (notifRes.isNotEmpty) {
        final serverNotifs = (notifRes as List).map((row) {
          final id = row['id']?.toString() ?? '';
          _processedEventIds.add(id);
          return NotificationItem(
            id: id,
            title: row['title'] ?? 'Notification',
            message: row['message'] ?? '',
            type: row['type'] ?? 'SYSTEM',
            relatedEntityType: row['entity'] ?? row['type']?.toString().toLowerCase(),
            relatedEntityId: row['task_id']?.toString() ?? row['entity_id']?.toString(),
            destination: row['destination'] ?? (row['task_id'] != null ? '/tasks/${row['task_id']}' : null),
            priority: row['priority'] ?? 'MEDIUM',
            timestamp: row['created_at'] != null ? row['created_at'].toString().substring(0, 16) : 'Recently',
            isRead: row['is_read'] == true,
            userId: row['user_id']?.toString(),
            employeeId: row['employee_id']?.toString(),
          );
        }).toList();

        // Merge with seed notifications without duplicates
        for (final sn in serverNotifs) {
          final idx = notifications.indexWhere((n) => n.id == sn.id);
          if (idx >= 0) {
            notifications[idx] = sn;
          } else {
            notifications.insert(0, sn);
          }
        }
      }

      // Fetch pending callback requests
      try {
        final callbackRes = await _supabase!
            .from('callback_requests')
            .select('*')
            .order('created_at', ascending: false)
            .limit(20);

        if (callbackRes.isNotEmpty) {
          for (final row in (callbackRes as List)) {
            final id = row['id']?.toString() ?? '';
            _processedEventIds.add(id);
            callbackLeads.add(CallbackLead(
              id: id,
              name: row['name'] ?? 'Anonymous Lead',
              phone: row['phone'] ?? '',
              topic: row['topic'] ?? 'General Inquiry',
              preferredTime: row['preferredTime'] ?? row['preferred_time'] ?? 'Anytime',
              status: row['status'] ?? 'PENDING',
              assignedTo: row['assigned_to'] ?? row['assignedTo'],
              createdAt: row['created_at']?.toString().substring(0, 16) ?? 'Today',
            ));
          }
        }
      } catch (_) {
        // Table might not exist or empty
      }

      notifyListeners();
    } catch (e) {
      debugPrint('[VFinFit Sync] _fetchInitialServerState non-fatal error: $e');
    }
  }

  // ─── Realtime CDC Handlers (Idempotent) ───

  void _handleNotificationCDC(PostgresChangePayload payload) {
    debugPrint('[VFinFit CDC] Notification event: ${payload.eventType}');
    final record = payload.newRecord;
    if (record.isEmpty) return;

    final id = record['id']?.toString() ?? '';
    final eventKey = 'notif_${id}_${record['updated_at'] ?? record['created_at']}';
    if (_processedEventIds.contains(eventKey)) return;
    _processedEventIds.add(eventKey);

    final notif = NotificationItem(
      id: id,
      title: record['title'] ?? 'Notification',
      message: record['message'] ?? '',
      type: record['type'] ?? 'SYSTEM',
      relatedEntityType: record['entity'] ?? (record['task_id'] != null ? 'task' : null),
      relatedEntityId: record['task_id']?.toString() ?? record['entity_id']?.toString(),
      destination: record['destination'] ?? (record['task_id'] != null ? '/tasks/${record['task_id']}' : null),
      priority: record['priority'] ?? 'MEDIUM',
      timestamp: record['created_at'] != null ? record['created_at'].toString().substring(0, 16) : 'Just now',
      isRead: record['is_read'] == true,
      userId: record['user_id']?.toString(),
      employeeId: record['employee_id']?.toString(),
    );

    final existingIndex = notifications.indexWhere((n) => n.id == id);
    if (existingIndex >= 0) {
      notifications[existingIndex] = notif;
    } else {
      notifications.insert(0, notif);
    }
    notifyListeners();
  }

  void _handleCallbackCDC(PostgresChangePayload payload) {
    debugPrint('[VFinFit CDC] Callback event: ${payload.eventType}');
    final record = payload.newRecord;
    if (record.isEmpty) return;

    final id = record['id']?.toString() ?? '';
    final eventKey = 'cb_${id}_${payload.eventType}';
    if (_processedEventIds.contains(eventKey)) return;
    _processedEventIds.add(eventKey);

    final name = record['name'] ?? 'Website Visitor';
    final phone = record['phone'] ?? '';
    final topic = record['topic'] ?? 'Service Inquiry';
    final time = record['preferredTime'] ?? record['preferred_time'] ?? 'ASAP';

    final callback = CallbackLead(
      id: id,
      name: name,
      phone: phone,
      topic: topic,
      preferredTime: time,
      status: record['status'] ?? 'PENDING',
      assignedTo: record['assigned_to'] ?? record['assignedTo'],
      createdAt: DateTime.now().toString().substring(0, 16),
    );

    final existingIdx = callbackLeads.indexWhere((c) => c.id == id);
    if (existingIdx >= 0) {
      callbackLeads[existingIdx] = callback;
    } else {
      callbackLeads.insert(0, callback);
    }

    // Auto-create in-app notification with bell icon alert
    if (payload.eventType == PostgresChangeEvent.insert) {
      addNotification(
        'New Callback Request',
        'From $name ($phone) for "$topic"',
        type: 'CALLBACK_REQUEST',
        relatedEntityType: 'callback',
        relatedEntityId: id,
        destination: '/callbacks/$id',
        priority: 'HIGH',
      );
    }
    notifyListeners();
  }

  void _handleTaskCDC(PostgresChangePayload payload) {
    debugPrint('[VFinFit CDC] Task event: ${payload.eventType}');
    final record = payload.newRecord;
    if (record.isEmpty) return;

    final id = record['id']?.toString() ?? '';
    final title = record['title'] ?? 'Task';
    final desc = record['description'] ?? '';
    final status = (record['status'] ?? 'TODO').toString().toUpperCase();

    final existingIdx = tasks.indexWhere((t) => t.id == id);
    if (existingIdx >= 0) {
      tasks[existingIdx].status = status;
    } else {
      tasks.insert(
        0,
        TaskItem(
          id: id,
          title: title,
          description: desc,
          department: record['department'] ?? 'OPERATIONS',
          priority: (record['priority'] ?? 'MEDIUM').toString().toUpperCase(),
          status: status,
          assignedTo: record['assignedToUserId'] ?? 'Team',
          createdBy: record['assignedByUserId'] ?? 'Admin',
          dueDate: record['dueDate'] ?? 'May 30, 2025',
          comments: [],
        ),
      );
    }

    if (payload.eventType == PostgresChangeEvent.insert) {
      addNotification(
        'New Task Assigned',
        'Task "$title" was created from Dashboard',
        type: 'TASK_ASSIGNED',
        relatedEntityType: 'task',
        relatedEntityId: id,
        destination: '/tasks/$id',
      );
    }
    notifyListeners();
  }

  void _handleServiceRequestCDC(PostgresChangePayload payload) {
    debugPrint('[VFinFit CDC] ServiceRequest event: ${payload.eventType}');
    final record = payload.newRecord;
    if (record.isEmpty) return;

    final id = record['id']?.toString() ?? '';
    final status = record['status']?.toString() ?? 'INTAKE';

    final existing = applications.where((a) => a.id == id).toList();
    if (existing.isNotEmpty) {
      existing.first.status = status;
      addNotification(
        'Application Status Changed',
        'Application $id status updated to $status',
        type: 'APPLICATION_STATUS_CHANGED',
        relatedEntityType: 'application',
        relatedEntityId: id,
        destination: '/applications/$id',
      );
    }
    notifyListeners();
  }

  void _handlePaymentCDC(PostgresChangePayload payload) {
    debugPrint('[VFinFit CDC] Payment event: ${payload.eventType}');
    final record = payload.newRecord;
    if (record.isEmpty) return;

    final id = record['id']?.toString() ?? '';
    final amount = (record['totalAmount'] ?? record['amount'] ?? 0.0).toDouble();
    final status = record['status']?.toString() ?? 'COMPLETED';

    addNotification(
      'Payment Update',
      'Payment #$id status: $status (₹${amount.toStringAsFixed(0)})',
      type: 'PAYMENT_RECEIVED',
      relatedEntityType: 'payment',
      relatedEntityId: id,
      priority: 'HIGH',
    );
    notifyListeners();
  }

  void _handleCustomerCDC(PostgresChangePayload payload) {
    debugPrint('[VFinFit CDC] Customer event: ${payload.eventType}');
    final record = payload.newRecord;
    if (record.isEmpty) return;

    final id = record['id']?.toString() ?? '';
    final name = record['name'] ?? 'New Customer';
    final existing = customers.where((c) => c.id == id).toList();
    if (existing.isEmpty) {
      customers.insert(
        0,
        Customer(
          id: id,
          name: name,
          email: record['email'] ?? '',
          phone: record['phone'] ?? '',
          panNumber: record['panNumber'] ?? 'PENDING',
          aadharNumber: 'XXXX-XXXX-XXXX',
          kycStatus: record['kycStatus'] ?? 'VERIFIED',
          referralSource: record['referralSource'] ?? 'Dashboard',
          totalSpent: 0.0,
          activeApplicationsCount: 0,
          createdAt: DateTime.now().toString().substring(0, 10),
        ),
      );
      notifyListeners();
    }
  }

  void _handleAuditCDC(PostgresChangePayload payload) {
    final record = payload.newRecord;
    if (record.isEmpty) return;

    auditLogs.insert(
      0,
      AuditLogItem(
        id: record['id']?.toString() ?? 'aud_${DateTime.now().millisecondsSinceEpoch}',
        timestamp: record['createdAt']?.toString().substring(0, 16) ?? DateTime.now().toString().substring(0, 16),
        actor: record['actorId'] ?? 'System',
        actorRole: record['actorRole'] ?? 'SYSTEM',
        action: record['action'] ?? 'MUTATION',
        entity: record['entity'] ?? 'Record',
        entityId: record['entityId'] ?? '',
        ip: '103.212.144.18',
        details: record['metadata']?.toString() ?? 'Central state update',
      ),
    );
    notifyListeners();
  }

  // ─── Notification Actions ───

  Future<void> markNotificationRead(String id) async {
    final idx = notifications.indexWhere((n) => n.id == id);
    if (idx >= 0) {
      notifications[idx].isRead = true;
      notifyListeners();
    }
    if (_supabase != null) {
      try {
        await _supabase!.from('notification').update({'is_read': true}).eq('id', id);
      } catch (e) {
        debugPrint('[VFinFit Sync] markNotificationRead sync non-fatal: $e');
      }
    }
  }

  Future<void> markAllNotificationsRead() async {
    final unreadIds = notifications.where((n) => !n.isRead).map((n) => n.id).toList();
    for (var n in notifications) {
      n.isRead = true;
    }
    notifyListeners();

    if (_supabase != null && unreadIds.isNotEmpty) {
      try {
        await _supabase!.from('notification').update({'is_read': true}).inFilter('id', unreadIds);
      } catch (e) {
        debugPrint('[VFinFit Sync] markAllNotificationsRead sync non-fatal: $e');
      }
    }
  }

  void addNotification(
    String title,
    String message, {
    String type = 'SYSTEM',
    String? relatedEntityType,
    String? relatedEntityId,
    String? destination,
    String priority = 'MEDIUM',
  }) {
    final newNotif = NotificationItem(
      id: 'notif_${DateTime.now().millisecondsSinceEpoch}',
      title: title,
      message: message,
      type: type,
      relatedEntityType: relatedEntityType,
      relatedEntityId: relatedEntityId,
      destination: destination,
      priority: priority,
      timestamp: 'Just now',
      isRead: false,
    );
    notifications.insert(0, newNotif);
    notifyListeners();

    // Persist to central Supabase table
    if (_supabase != null) {
      _supabase!.from('notification').insert({
        'title': title,
        'message': message,
        'type': type,
        'is_read': false,
        'created_at': DateTime.now().toIso8601String(),
      }).catchError((e) {
        debugPrint('[VFinFit Sync] Notification insert error: $e');
      });
    }
  }

  // ─── Central Event Bus & 2-Way State Mutations ───
  void dispatchEvent(String eventType, Map<String, dynamic> payload) {
    final now = DateTime.now().toString().substring(0, 16);

    switch (eventType) {
      case 'task.created':
        logActivity('task.created', 'Task', payload['taskId'] ?? '', 'Created: ${payload['title']}');
        logAudit('TASK_CREATE', 'Task', payload['taskId'] ?? '', 'Task created by ${currentUser.name}');
        addNotification('New Task Assigned', 'Task "${payload['title']}" was assigned to ${payload['assignedTo']}', type: 'TASK_ASSIGNED');
        break;

      case 'approval.decided':
        final apprId = payload['approvalId'] as String;
        final decision = payload['decision'] as String;
        final item = approvals.firstWhere((a) => a.id == apprId);
        item.status = decision;
        item.approvedBy = currentUser.name;
        logActivity('approval.decided', 'Approval', apprId, 'Executive decision: $decision by ${currentUser.name}');
        logAudit('APPROVAL_DECIDED', 'Approval', apprId, 'Status updated to $decision');
        addNotification('Approval Signed Off', 'Approval $apprId was $decision by ${currentUser.name}', type: 'APPROVAL_REQUIRED');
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
        addNotification('Application Milestone Reached', '${app.customerName} - ${app.currentStageName}', type: 'APPLICATION_STATUS_CHANGED');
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
        addNotification('Payment Confirmed', 'Received ₹$amount for ${app.customerName}', type: 'PAYMENT_RECEIVED');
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

  // ─── Actions with Central Writes ───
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

    // Write to central Supabase DB
    if (_supabase != null) {
      _supabase!.from('task').insert({
        'title': title,
        'description': description,
        'status': 'todo',
        'assignedToUserId': currentUserId,
        'assignedByUserId': currentUserId,
        'created_at': DateTime.now().toIso8601String(),
      }).catchError((e) {
        debugPrint('[VFinFit Sync] Supabase Task insert error: $e');
      });
    }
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

    // Central Supabase Insert
    if (_supabase != null) {
      _supabase!.from('customer').insert({
        'name': name,
        'phone': phone,
        'email': email,
        'panNumber': panNumber.toUpperCase(),
        'referralSource': referralSource,
        'createdAt': DateTime.now().toIso8601String(),
      }).catchError((e) {
        debugPrint('[VFinFit Sync] Supabase customer insert error: $e');
      });
    }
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

    // Central Supabase Insert
    if (_supabase != null) {
      _supabase!.from('service_request').insert({
        'customerId': customerId,
        'serviceId': serviceId,
        'status': 'PENDING',
        'createdAt': DateTime.now().toIso8601String(),
      }).catchError((e) {
        debugPrint('[VFinFit Sync] Supabase service_request insert error: $e');
      });
    }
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

    // Insert into Supabase audit_log table
    if (_supabase != null) {
      _supabase!.from('audit_log').insert({
        'action': action,
        'entity': entity,
        'entityId': entityId,
        'actorId': currentUser.email,
        'actorRole': activeRole,
        'metadata': {'details': details, 'client': 'Flutter Android'},
        'createdAt': DateTime.now().toIso8601String(),
      }).catchError((e) {
        debugPrint('[VFinFit Sync] Supabase audit log insert error: $e');
      });
    }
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

  @override
  void dispose() {
    _realtimeChannel?.unsubscribe();
    super.dispose();
  }
}
