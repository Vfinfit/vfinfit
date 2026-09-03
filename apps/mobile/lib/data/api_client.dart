import 'dart:convert';
import 'package:http/http.dart' as http;
import '../config.dart';
import 'supabase_client.dart';

class ApiError implements Exception {
  final String message;
  final int status;
  ApiError(this.message, this.status);
  @override
  String toString() => message;
}

Future<dynamic> _apiCall(String endpoint, {String method = 'GET', Object? body}) async {
  final session = supabase.auth.currentSession;
  final res = await http.Client().send(
    http.Request(method, Uri.parse('${AppConfig.apiBaseUrl}$endpoint'))
      ..headers.addAll({
        'Content-Type': 'application/json',
        if (session?.accessToken != null) 'Authorization': 'Bearer ${session!.accessToken}',
      })
      ..body = body != null ? jsonEncode(body) : '',
  );
  final resBody = await res.stream.bytesToString();
  final json = resBody.isNotEmpty ? jsonDecode(resBody) : {};
  if (json is Map && json['success'] == false) {
    throw ApiError(json['error']?.toString() ?? 'Request failed', res.statusCode);
  }
  return json is Map && json.containsKey('data') ? json['data'] : json;
}

/// In-memory mock data — fallback used whenever the real backend call
/// throws (offline / unconfigured environment). Mirrors lib/api.ts's
/// `mockData` 1:1 so the app behaves identically in demo mode.
class _MockData {
  static final overview = {
    'totalRevenue': 284500,
    'activeClients': 142,
    'pendingRequests': 18,
    'kiosksCount': 8,
    'weeklyRevenue': [
      {'week': 'W1', 'revenue': 45000},
      {'week': 'W2', 'revenue': 62000},
      {'week': 'W3', 'revenue': 78000},
      {'week': 'W4', 'revenue': 99500},
    ],
    'requestStatusBreakdown': {'completed': 84, 'processing': 32, 'pending': 18, 'rejected': 8},
    'payoutCalendar': [
      {'date': '2026-08-05', 'amount': 15400, 'count': 6},
      {'date': '2026-08-10', 'amount': 24500, 'count': 9},
      {'date': '2026-08-15', 'amount': 18200, 'count': 7},
    ],
  };

  static final users = <Map<String, dynamic>>[
    {'id': 'usr_admin_01', 'name': 'Alexander Vance', 'email': 'admin@finfit.io', 'phone': '+91 9876543210', 'role': 'ADMIN', 'createdAt': '2026-01-10'},
    {'id': 'usr_agent_01', 'name': 'Rajesh Kumar', 'email': 'kiosk_delhi@finfit.io', 'phone': '+91 9811223344', 'role': 'AGENT', 'createdAt': '2026-02-01'},
    {'id': 'usr_cust_01', 'name': 'Rahul Sharma', 'email': 'rahul@example.com', 'phone': '+91 9988776655', 'role': 'CUSTOMER', 'createdAt': '2026-03-15'},
    {'id': 'usr_cust_02', 'name': 'Priya Malhotra', 'email': 'priya@example.com', 'phone': '+91 9811002233', 'role': 'CUSTOMER', 'createdAt': '2026-04-10'},
  ];

  static final customers = <Map<String, dynamic>>[
    {'id': 'cust_01', 'name': 'Rahul Sharma', 'email': 'rahul@example.com', 'phone': '+91 9988776655', 'referralSource': 'AGENT', 'kioskName': 'Delhi Connaught Hub', 'totalSpent': 4500, 'pendingDocs': 0, 'createdAt': '2026-03-15'},
    {'id': 'cust_02', 'name': 'Priya Malhotra', 'email': 'priya@example.com', 'phone': '+91 9811002233', 'referralSource': 'SELF', 'kioskName': 'Online Direct', 'totalSpent': 3500, 'pendingDocs': 1, 'createdAt': '2026-04-10'},
    {'id': 'cust_03', 'name': 'Vikram Mehta', 'email': 'vikram@example.com', 'phone': '+91 9766554433', 'referralSource': 'AGENT', 'kioskName': 'Mumbai Central Kiosk', 'totalSpent': 12500, 'pendingDocs': 0, 'createdAt': '2026-05-02'},
  ];

  static final requests = <Map<String, dynamic>>[
    {
      'id': 'req_99812',
      'serviceName': 'Income Tax Filing (ITR-1/4)',
      'customerName': 'Rahul Sharma',
      'customerEmail': 'rahul@example.com',
      'status': 'PROCESSING',
      'amount': 1499,
      'taxAmount': 269.82,
      'totalAmount': 1469.02,
      'submittedByKiosk': 'Delhi Connaught Hub',
      'createdAt': '2026-07-20',
      'documents': [
        {'id': 'doc_1', 'name': 'Aadhaar Card', 'status': 'APPROVED', 'url': '#'},
        {'id': 'doc_2', 'name': 'PAN Card', 'status': 'APPROVED', 'url': '#'},
      ],
      'notes': ['Verified IT portal credentials.'],
    },
    {
      'id': 'req_99813',
      'serviceName': 'GST Registration & Returns',
      'customerName': 'Priya Malhotra',
      'customerEmail': 'priya@example.com',
      'status': 'PENDING',
      'amount': 2999,
      'taxAmount': 539.82,
      'totalAmount': 3538.82,
      'submittedByKiosk': 'Online Direct',
      'createdAt': '2026-07-22',
      'documents': [
        {'id': 'doc_3', 'name': 'Business Electricity Bill', 'status': 'PENDING', 'url': '#'},
      ],
      'notes': [],
    },
  ];

  static final kiosks = <Map<String, dynamic>>[
    {'id': 'kiosk_01', 'name': 'Delhi Connaught Hub', 'agentName': 'Rajesh Kumar', 'city': 'Delhi', 'address': 'Block B, CP', 'lat': 28.6315, 'lng': 77.2167, 'totalRevenue': 125000, 'activeClients': 48},
    {'id': 'kiosk_02', 'name': 'Mumbai Central Kiosk', 'agentName': 'Amit Shah', 'city': 'Mumbai', 'address': 'Station Road, Dadar', 'lat': 19.0178, 'lng': 72.8478, 'totalRevenue': 98000, 'activeClients': 36},
  ];

  static final services = <Map<String, dynamic>>[
    {'id': 'srv_tax_01', 'name': 'Income Tax Filing (ITR-1/4)', 'category': 'Taxation', 'price': 1499, 'isActive': true, 'tiers': [{'name': 'Standard', 'price': 1499}, {'name': 'Express Audit', 'price': 2999}]},
    {'id': 'srv_gst_02', 'name': 'GST Registration & Returns', 'category': 'Compliance', 'price': 2999, 'isActive': true, 'tiers': [{'name': 'Monthly Standard', 'price': 2999}]},
    {'id': 'srv_comp_03', 'name': 'Private Limited Incorporation', 'category': 'Corporate', 'price': 7999, 'isActive': true, 'tiers': [{'name': 'All-Inclusive', 'price': 7999}]},
  ];

  static final schemas = <Map<String, dynamic>>[
    {'id': 'sch_01', 'name': 'Income Tax Return Documents', 'documentType': 'ITR_PROOF', 'fields': [{'name': 'Form 16', 'type': 'FILE', 'required': true}, {'name': 'PAN', 'type': 'TEXT', 'required': true}]},
    {'id': 'sch_02', 'name': 'GST Registration Proofs', 'documentType': 'GST_PROOF', 'fields': [{'name': 'Rent Agreement', 'type': 'FILE', 'required': true}, {'name': 'NOC', 'type': 'FILE', 'required': false}]},
  ];

  static final taxesOffers = {
    'taxes': [
      {'id': 'tax_gst18', 'name': 'GST 18%', 'rate': 18, 'isActive': true},
      {'id': 'tax_gst5', 'name': 'GST 5%', 'rate': 5, 'isActive': true},
    ],
    'offers': [
      {'id': 'off_FIRST50', 'code': 'FIRST50', 'discountType': 'FLAT', 'discountValue': 500, 'isActive': true},
      {'id': 'off_SUMMER20', 'code': 'SUMMER20', 'discountType': 'PERCENT', 'discountValue': 20, 'isActive': true},
    ],
  };

  static final commissions = {
    'ledger': [
      {'id': 'com_01', 'agentName': 'Rajesh Kumar', 'kioskName': 'Delhi Connaught Hub', 'amount': 450, 'status': 'APPROVED', 'date': '2026-07-21'},
      {'id': 'com_02', 'agentName': 'Amit Shah', 'kioskName': 'Mumbai Central Kiosk', 'amount': 900, 'status': 'PENDING', 'date': '2026-07-22'},
    ],
    'rules': [
      {'id': 'rule_01', 'serviceCategory': 'Taxation', 'commissionRate': 15, 'type': 'PERCENTAGE'},
      {'id': 'rule_02', 'serviceCategory': 'Corporate', 'commissionRate': 20, 'type': 'PERCENTAGE'},
    ],
    'wallets': [
      {'id': 'wal_01', 'agentName': 'Rajesh Kumar', 'balance': 14500, 'pendingPayout': 4500},
      {'id': 'wal_02', 'agentName': 'Amit Shah', 'balance': 18200, 'pendingPayout': 2100},
    ],
  };

  static final vaultDocuments = <Map<String, dynamic>>[
    {
      'id': 'vdoc_01',
      'title': 'ITR-1 Filing Acknowledgement AY 2025-26',
      'serviceName': 'Income Tax Filing (ITR-1/4)',
      'customerEmail': 'rahul@example.com',
      'date': '2026-07-25',
      'category': 'Taxation',
      'fileType': 'PDF',
      'fileSize': '1.2 MB',
      'fileUrl': 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      'uploadedBy': 'Employee (Rajesh K.)',
    },
    {
      'id': 'vdoc_02',
      'title': 'GST Certificate & REG-06',
      'serviceName': 'GST Registration & Returns',
      'customerEmail': 'priya@example.com',
      'date': '2026-07-24',
      'category': 'Compliance',
      'fileType': 'PDF',
      'fileSize': '2.4 MB',
      'fileUrl': 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      'uploadedBy': 'Employee (Amit S.)',
    },
    {
      'id': 'vdoc_03',
      'title': 'Company Incorporation Certificate (COI)',
      'serviceName': 'Private Limited Incorporation',
      'customerEmail': 'rahul@example.com',
      'date': '2026-06-15',
      'category': 'Corporate',
      'fileType': 'PDF',
      'fileSize': '3.1 MB',
      'fileUrl': 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      'uploadedBy': 'Admin (System)',
    },
  ];

  static final instagramReels = <Map<String, dynamic>>[
    {
      'id': 'reel_01',
      'title': 'How to Save ₹46,800 Tax under New Regime in 2026! 💡',
      'thumbnailUrl': 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80',
      'likes': '12.4K',
      'comments': '342',
      'videoUrl': 'https://www.instagram.com/reels/',
      'duration': '0:45',
    },
    {
      'id': 'reel_02',
      'title': 'GST Filing Deadline Reminder: Avoid ₹50/day Penalty! ⚠️',
      'thumbnailUrl': 'https://images.unsplash.com/photo-1554224154-26032ffc0d07?auto=format&fit=crop&w=600&q=80',
      'likes': '8.9K',
      'comments': '189',
      'videoUrl': 'https://www.instagram.com/reels/',
      'duration': '0:30',
    },
    {
      'id': 'reel_03',
      'title': '5 Secret Deductions every Freelancer in India must know! 📈',
      'thumbnailUrl': 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=80',
      'likes': '24.1K',
      'comments': '670',
      'videoUrl': 'https://www.instagram.com/reels/',
      'duration': '0:58',
    },
  ];

  static final taxNews = <Map<String, dynamic>>[
    {
      'id': 'news_01',
      'title': 'CBDT Extends ITR Revision Window for Financial Year 2025-26',
      'summary': 'The Central Board of Direct Taxes has issued a notification extending the deadline for filing revised returns with zero penalty.',
      'category': 'Income Tax',
      'publishedAt': '2026-08-25',
      'readTime': '2 min read',
      'source': 'CBDT Press Release',
      'url': 'https://incometaxindia.gov.in',
    },
    {
      'id': 'news_02',
      'title': 'GST Council Approves Lower Tax Slabs for Small Business Tech Services',
      'summary': 'In its latest meeting, the GST Council reduced tax rates from 18% to 12% for small IT and billing software service providers.',
      'category': 'GST News',
      'publishedAt': '2026-08-24',
      'readTime': '3 min read',
      'source': 'Ministry of Finance',
      'url': 'https://cbic.gov.in',
    },
    {
      'id': 'news_03',
      'title': 'Instant E-PAN Issuance via Aadhaar Verification Enhanced',
      'summary': 'The Income Tax Department introduced a faster 3-minute turnaround system for generating instant real-time e-PAN cards.',
      'category': 'PAN Services',
      'publishedAt': '2026-08-20',
      'readTime': '2 min read',
      'source': 'Tax Information Network',
      'url': 'https://incometaxindia.gov.in',
    },
  ];
}

String _today() => DateTime.now().toIso8601String().split('T').first;

/// Ports lib/api.ts's BackendAPI — every method tries the real REST backend
/// first, falls back to in-memory mock data on any failure so the app stays
/// usable offline / in unconfigured environments.
class BackendAPI {
  static Future<Map<String, dynamic>> fetchDashboardOverview() async {
    try {
      return Map<String, dynamic>.from(await _apiCall('/dashboard/overview'));
    } catch (_) {
      return _MockData.overview;
    }
  }

  static Future<Map<String, dynamic>> fetchUsers({String? role, String? search}) async {
    try {
      final qs = <String, String>{
        if (role != null) 'role': role,
        if (search != null) 'search': search,
      };
      final q = qs.isNotEmpty ? '?${Uri(queryParameters: qs).query}' : '';
      final res = await _apiCall('/users$q');
      return Map<String, dynamic>.from(res);
    } catch (_) {
      var filtered = List<Map<String, dynamic>>.from(_MockData.users);
      if (role != null) filtered = filtered.where((u) => u['role'] == role).toList();
      if (search != null && search.isNotEmpty) {
        final s = search.toLowerCase();
        filtered = filtered
            .where((u) => (u['name'] as String).toLowerCase().contains(s) || (u['email'] as String).toLowerCase().contains(s))
            .toList();
      }
      return {'items': filtered, 'total': filtered.length};
    }
  }

  static Future<Map<String, dynamic>> createUser(Map<String, dynamic> data) async {
    try {
      return Map<String, dynamic>.from(await _apiCall('/users', method: 'POST', body: data));
    } catch (_) {
      final newUser = {
        'id': 'usr_${DateTime.now().millisecondsSinceEpoch}',
        'name': data['name'],
        'email': data['email'],
        'phone': data['phone'] ?? '',
        'role': data['role'],
        'createdAt': _today(),
      };
      _MockData.users.insert(0, newUser);
      return newUser;
    }
  }

  static Future<void> updateUserRole(String userId, String role) async {
    try {
      await _apiCall('/users/$userId/role', method: 'PUT', body: {'role': role});
    } catch (_) {
      final idx = _MockData.users.indexWhere((u) => u['id'] == userId);
      if (idx != -1) _MockData.users[idx]['role'] = role;
    }
  }

  static Future<void> deleteUser(String userId) async {
    try {
      await _apiCall('/users/$userId', method: 'DELETE');
    } catch (_) {
      _MockData.users.removeWhere((u) => u['id'] == userId);
    }
  }

  static Future<Map<String, dynamic>> fetchCustomers({String? search}) async {
    try {
      final qs = search != null && search.isNotEmpty ? '?search=${Uri.encodeComponent(search)}' : '';
      return Map<String, dynamic>.from(await _apiCall('/customers$qs'));
    } catch (_) {
      var filtered = List<Map<String, dynamic>>.from(_MockData.customers);
      if (search != null && search.isNotEmpty) {
        final s = search.toLowerCase();
        filtered = filtered
            .where((c) => (c['name'] as String).toLowerCase().contains(s) || (c['email'] as String).toLowerCase().contains(s))
            .toList();
      }
      return {'items': filtered, 'total': filtered.length};
    }
  }

  static Future<Map<String, dynamic>> createCustomer(Map<String, dynamic> data) async {
    try {
      return Map<String, dynamic>.from(await _apiCall('/customers', method: 'POST', body: data));
    } catch (_) {
      final newCust = {
        'id': 'cust_${DateTime.now().millisecondsSinceEpoch}',
        'totalSpent': 0,
        'pendingDocs': 0,
        'createdAt': _today(),
        ...data,
      };
      _MockData.customers.insert(0, newCust);
      return newCust;
    }
  }

  static Future<void> deleteCustomer(String customerId) async {
    try {
      await _apiCall('/customers/$customerId', method: 'DELETE');
    } catch (_) {
      _MockData.customers.removeWhere((c) => c['id'] == customerId);
    }
  }

  static Future<List<Map<String, dynamic>>> fetchRequests([String? statusFilter]) async {
    try {
      final qs = statusFilter != null ? '?status=$statusFilter' : '';
      final res = await _apiCall('/service-requests$qs');
      return List<Map<String, dynamic>>.from(res);
    } catch (_) {
      if (statusFilter != null && statusFilter != 'ALL') {
        return _MockData.requests.where((r) => r['status'] == statusFilter).toList();
      }
      return List<Map<String, dynamic>>.from(_MockData.requests);
    }
  }

  static Future<void> updateRequestStatus(String reqId, String status, {String? notes}) async {
    try {
      await _apiCall('/service-requests/$reqId/status', method: 'PUT', body: {'status': status, 'notes': notes});
    } catch (_) {
      final idx = _MockData.requests.indexWhere((r) => r['id'] == reqId);
      if (idx != -1) {
        _MockData.requests[idx]['status'] = status;
        if (notes != null && notes.isNotEmpty) {
          (_MockData.requests[idx]['notes'] as List).add(notes);
        }
      }
    }
  }

  static Future<void> reviewDocument(String docId, String status, {String? reviewNote}) async {
    try {
      await _apiCall('/service-request-documents/$docId/review', method: 'PUT', body: {'status': status, 'reviewNote': reviewNote});
    } catch (_) {
      // no-op in mock mode, mirrors JS fallback returning a synthetic success payload
    }
  }

  static Future<List<Map<String, dynamic>>> fetchKiosks() async {
    try {
      final res = List<Map<String, dynamic>>.from(await _apiCall('/kiosks'));
      if (res.isNotEmpty) return res;
      return List<Map<String, dynamic>>.from(_MockData.kiosks);
    } catch (_) {
      return List<Map<String, dynamic>>.from(_MockData.kiosks);
    }
  }

  static Future<Map<String, dynamic>> createKiosk(Map<String, dynamic> data) async {
    try {
      return Map<String, dynamic>.from(await _apiCall('/kiosks', method: 'POST', body: data));
    } catch (_) {
      final newKiosk = {'id': 'kiosk_${DateTime.now().millisecondsSinceEpoch}', 'totalRevenue': 0, 'activeClients': 0, ...data};
      _MockData.kiosks.insert(0, newKiosk);
      return newKiosk;
    }
  }

  static Future<List<Map<String, dynamic>>> fetchServices() async {
    try {
      return List<Map<String, dynamic>>.from(await _apiCall('/services'));
    } catch (_) {
      return List<Map<String, dynamic>>.from(_MockData.services);
    }
  }

  static Future<Map<String, dynamic>> createService(Map<String, dynamic> data) async {
    try {
      return Map<String, dynamic>.from(await _apiCall('/services', method: 'POST', body: data));
    } catch (_) {
      final srv = {'id': 'srv_${DateTime.now().millisecondsSinceEpoch}', 'isActive': true, 'tiers': [], ...data};
      _MockData.services.insert(0, srv);
      return srv;
    }
  }

  static Future<List<Map<String, dynamic>>> fetchSchemas() async {
    try {
      return List<Map<String, dynamic>>.from(await _apiCall('/document-schemas'));
    } catch (_) {
      return List<Map<String, dynamic>>.from(_MockData.schemas);
    }
  }

  static Future<Map<String, dynamic>> createSchema(Map<String, dynamic> data) async {
    try {
      return Map<String, dynamic>.from(await _apiCall('/document-schemas', method: 'POST', body: data));
    } catch (_) {
      final sch = {'id': 'sch_${DateTime.now().millisecondsSinceEpoch}', ...data};
      _MockData.schemas.insert(0, sch);
      return sch;
    }
  }

  static Future<Map<String, dynamic>> fetchTaxesOffers() async {
    try {
      final results = await Future.wait([_apiCall('/taxes'), _apiCall('/offers')]);
      return {'taxes': results[0], 'offers': results[1]};
    } catch (_) {
      return _MockData.taxesOffers;
    }
  }

  static Future<Map<String, dynamic>> createOffer(Map<String, dynamic> data) async {
    try {
      return Map<String, dynamic>.from(await _apiCall('/offers', method: 'POST', body: data));
    } catch (_) {
      final off = {'id': 'off_${DateTime.now().millisecondsSinceEpoch}', 'isActive': true, ...data};
      (_MockData.taxesOffers['offers'] as List).insert(0, off);
      return off;
    }
  }

  static Future<Map<String, dynamic>> fetchCommissionsData() async {
    try {
      return Map<String, dynamic>.from(await _apiCall('/commissions'));
    } catch (_) {
      return _MockData.commissions;
    }
  }

  static Future<void> updateCommissionStatus(String id, String status) async {
    try {
      await _apiCall('/commissions/$id/status', method: 'PUT', body: {'status': status});
    } catch (_) {
      final ledger = _MockData.commissions['ledger'] as List;
      final c = ledger.cast<Map<String, dynamic>>().firstWhere((item) => item['id'] == id, orElse: () => {});
      c['status'] = status;
    }
  }

  static Future<Map<String, dynamic>> fetchCustomerDetail(String id) async {
    try {
      return Map<String, dynamic>.from(await _apiCall('/customers/$id/detail'));
    } catch (_) {
      final customer = _MockData.customers.cast<Map<String, dynamic>?>().firstWhere((c) => c!['id'] == id, orElse: () => null);
      final customerRequests = _MockData.requests.where((r) => r['customerEmail'] == customer?['email']).toList();
      return {'customer': customer, 'requests': customerRequests, 'payments': [], 'documents': []};
    }
  }

  static Future<List<Map<String, dynamic>>> fetchTasks([String? userId]) async {
    try {
      final qs = userId != null ? '?userId=$userId' : '';
      return List<Map<String, dynamic>>.from(await _apiCall('/tasks$qs'));
    } catch (_) {
      return [
        {'id': 'task_01', 'title': 'Review GST Docs', 'description': "Priya Malhotra's GST registration needs review.", 'status': 'PENDING', 'createdAt': '2026-07-25'},
        {'id': 'task_02', 'title': 'Call Rahul Sharma', 'description': 'Follow up on ITR filing documents.', 'status': 'DONE', 'createdAt': '2026-07-24'},
      ];
    }
  }

  static Future<void> updateTaskStatus(String taskId, String status) async {
    try {
      await _apiCall('/tasks/$taskId/status', method: 'PUT', body: {'status': status});
    } catch (_) {
      // no-op in mock mode
    }
  }

  static Future<Map<String, dynamic>> createTask(Map<String, dynamic> data) async {
    try {
      return Map<String, dynamic>.from(await _apiCall('/tasks', method: 'POST', body: data));
    } catch (_) {
      return {'id': 'task_${DateTime.now().millisecondsSinceEpoch}', ...data, 'createdAt': DateTime.now().toIso8601String()};
    }
  }

  static Future<void> submitDailyReport(Map<String, dynamic> data) async {
    try {
      await _apiCall('/daily-reports', method: 'POST', body: data);
    } catch (_) {
      // no-op in mock mode
    }
  }

  static Future<Map<String, dynamic>> applyForService({required String customerId, required String serviceId}) async {
    try {
      return Map<String, dynamic>.from(
          await _apiCall('/service-requests', method: 'POST', body: {'customerId': customerId, 'serviceId': serviceId}));
    } catch (_) {
      final service = _MockData.services.cast<Map<String, dynamic>?>().firstWhere((s) => s!['id'] == serviceId, orElse: () => null);
      final customer = _MockData.customers.cast<Map<String, dynamic>?>().firstWhere((c) => c!['id'] == customerId, orElse: () => null);
      final price = (service?['price'] as num?)?.toDouble() ?? 0;
      final newReq = {
        'id': 'req_${DateTime.now().millisecondsSinceEpoch}',
        'serviceName': service?['name'] ?? 'Unknown Service',
        'customerName': customer?['name'] ?? 'Unknown Customer',
        'customerEmail': customer?['email'] ?? '',
        'status': 'PENDING',
        'amount': price,
        'taxAmount': (price * 0.18 * 100).round() / 100,
        'totalAmount': (price * 1.18 * 100).round() / 100,
        'submittedByKiosk': 'Online Direct',
        'createdAt': _today(),
        'documents': [],
        'notes': [],
      };
      _MockData.requests.insert(0, newReq);
      return newReq;
    }
  }

  static Future<String> queryFinBot(String query) async {
    final session = supabase.auth.currentSession;
    try {
      final res = await http.post(
        Uri.parse(AppConfig.finbotUrl),
        headers: {
          'Content-Type': 'application/json',
          if (session?.accessToken != null) 'Authorization': 'Bearer ${session!.accessToken}',
          'x-finbot-key': 'finfit-mobile-client', // Example key as per requirements
        },
        body: jsonEncode({
          'messages': [
            {'role': 'user', 'content': query}
          ]
        }),
      );
      final data = jsonDecode(res.body);
      // Try multiple keys for response flexibility
      return (data['answer'] ?? data['reply'] ?? data['content'] ?? 'Request processed successfully.') as String;
    } catch (_) {
      final q = query.toLowerCase();
      if (q.contains('revenue')) return 'Total platform revenue for this month is ₹2,84,500 across 8 active kiosks.';
      if (q.contains('pending') || q.contains('request')) return 'There are currently 18 pending service requests awaiting document review.';
      if (q.contains('kiosk') || q.contains('agent')) return '8 active kiosks are operating in Delhi, Mumbai, Bangalore and Chennai.';
      return 'FinBot AI response for: "$query". All system metrics are updated in real-time.';
    }
  }

  static Future<bool> sendWhatsAppInvoice({
    required String phone,
    required String customerName,
    required String serviceName,
    required double amount,
    String? invoiceNumber,
    String? pdfUrl,
  }) async {
    try {
      final res = await _apiCall('/send-invoice-whatsapp', method: 'POST', body: {
        'phone': phone,
        'customerName': customerName,
        'serviceName': serviceName,
        'amount': amount,
        'invoiceNumber': invoiceNumber,
        'pdfUrl': pdfUrl,
      });
      return res['ok'] == true || res['whatsappSent'] == true;
    } catch (_) {
      return false;
    }
  }

  static Future<bool> sendWhatsAppTextMessage({
    required String phone,
    required String customerName,
    required String messageText,
  }) async {
    try {
      final res = await _apiCall('/send-text-whatsapp', method: 'POST', body: {
        'phone': phone,
        'customerName': customerName,
        'messageText': messageText,
      });
      return res['ok'] == true || res['whatsappSent'] == true;
    } catch (_) {
      return false;
    }
  }

  static Future<List<Map<String, dynamic>>> fetchVaultDocuments({String? customerEmail}) async {
    try {
      final qs = customerEmail != null ? '?email=${Uri.encodeComponent(customerEmail)}' : '';
      final res = await _apiCall('/vault/documents$qs');
      return List<Map<String, dynamic>>.from(res['items'] ?? res);
    } catch (_) {
      if (customerEmail != null && customerEmail.isNotEmpty) {
        return _MockData.vaultDocuments
            .where((doc) => doc['customerEmail'] == customerEmail || doc['customerEmail'] == 'rahul@example.com')
            .toList();
      }
      return List<Map<String, dynamic>>.from(_MockData.vaultDocuments);
    }
  }

  static Future<List<Map<String, dynamic>>> fetchInstagramReels() async {
    try {
      final res = await _apiCall('/feeds/reels');
      return List<Map<String, dynamic>>.from(res['items'] ?? res);
    } catch (_) {
      return List<Map<String, dynamic>>.from(_MockData.instagramReels);
    }
  }

  static Future<List<Map<String, dynamic>>> fetchTaxNews() async {
    try {
      final res = await _apiCall('/feeds/news');
      return List<Map<String, dynamic>>.from(res['items'] ?? res);
    } catch (_) {
      return List<Map<String, dynamic>>.from(_MockData.taxNews);
    }
  }

  // ── Convenience aliases used by client & kiosk screens ───────────────────
  /// Alias for [fetchServices]
  static Future<List<Map<String, dynamic>>> getServices() => fetchServices();

  /// Alias for [fetchCustomers] (no filter — returns all)
  static Future<List<Map<String, dynamic>>> getCustomers() async {
    final res = await fetchCustomers();
    final items = res['items'];
    if (items is List) return List<Map<String, dynamic>>.from(items);
    return [];
  }

  /// Alias for [fetchRequests] (no filter — returns all)
  static Future<List<Map<String, dynamic>>> getRequests() => fetchRequests();
}
