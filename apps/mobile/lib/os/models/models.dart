import 'package:flutter/material.dart';

// ─── 1. Organization & User ───
class Organization {
  final String id;
  final String name;
  final String legalEntityName;
  final String cin;
  final String pan;
  final String gstin;
  final String email;
  final String phone;
  final String whatsapp;
  final String address;
  final String website;

  Organization({
    required this.id,
    required this.name,
    required this.legalEntityName,
    required this.cin,
    required this.pan,
    required this.gstin,
    required this.email,
    required this.phone,
    required this.whatsapp,
    required this.address,
    required this.website,
  });
}

class UserProfile {
  final String id;
  final String name;
  final String email;
  final String phone;
  final String department;
  final List<String> roles;
  final String primaryRole;
  final String status;
  final String avatar;

  UserProfile({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.department,
    required this.roles,
    required this.primaryRole,
    required this.status,
    required this.avatar,
  });
}

// ─── 2. Customer & Lead ───
class Customer {
  final String id;
  final String name;
  final String email;
  final String phone;
  final String panNumber;
  final String aadharNumber;
  final String kycStatus;
  final String referralSource;
  final double totalSpent;
  final int activeApplicationsCount;
  final String createdAt;

  Customer({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.panNumber,
    required this.aadharNumber,
    required this.kycStatus,
    required this.referralSource,
    required this.totalSpent,
    required this.activeApplicationsCount,
    required this.createdAt,
  });
}

class Lead {
  final String id;
  final String name;
  final String email;
  final String phone;
  final String interestedService;
  final String source;
  final String campaignId;
  final String status; // 'NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED'
  final int qualificationScore;
  final String assignedTo;
  final String createdAt;

  Lead({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.interestedService,
    required this.source,
    required this.campaignId,
    required this.status,
    required this.qualificationScore,
    required this.assignedTo,
    required this.createdAt,
  });
}

// ─── 3. Services & Workflows ───
class ServiceItem {
  final String id;
  final String code;
  final String name;
  final String category;
  final double basePrice;
  final int turnaroundDays;
  final String slaDescription;
  final List<String> requiredDocuments;

  ServiceItem({
    required this.id,
    required this.code,
    required this.name,
    required this.category,
    required this.basePrice,
    required this.turnaroundDays,
    required this.slaDescription,
    required this.requiredDocuments,
  });
}

// ─── 4. Applications & Documents ───
class ApplicationDocument {
  final String id;
  final String name;
  final String fileUrl;
  final String status; // 'VERIFIED', 'PENDING', 'REJECTED'
  final String? reviewedBy;

  ApplicationDocument({
    required this.id,
    required this.name,
    required this.fileUrl,
    required this.status,
    this.reviewedBy,
  });
}

class ServiceApplication {
  final String id;
  final String customerId;
  final String customerName;
  final String customerEmail;
  final String customerPhone;
  final String serviceId;
  final String serviceName;
  String status; // 'INTAKE', 'IN_REVIEW', 'PROCESSING', 'COMPLETED'
  int currentStageNumber;
  String currentStageName;
  int stageProgressPercent;
  String slaStatus; // 'ON_TIME', 'AT_RISK', 'OVERDUE'
  final String slaDeadline;
  final String assignedEmployeeId;
  final String assignedEmployeeName;
  final String kioskId;
  final String kioskName;
  final double feeAmount;
  String paymentStatus; // 'PAID', 'PENDING'
  final List<ApplicationDocument> documents;
  final String createdAt;

  ServiceApplication({
    required this.id,
    required this.customerId,
    required this.customerName,
    required this.customerEmail,
    required this.customerPhone,
    required this.serviceId,
    required this.serviceName,
    required this.status,
    required this.currentStageNumber,
    required this.currentStageName,
    required this.stageProgressPercent,
    required this.slaStatus,
    required this.slaDeadline,
    required this.assignedEmployeeId,
    required this.assignedEmployeeName,
    required this.kioskId,
    required this.kioskName,
    required this.feeAmount,
    required this.paymentStatus,
    required this.documents,
    required this.createdAt,
  });
}

// ─── 5. Universal Tasks ───
class TaskItem {
  final String id;
  final String title;
  final String description;
  final String department; // 'TECH', 'MARKETING', 'OPERATIONS', 'FINANCE', 'KIOSK'
  final String priority; // 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
  String status; // 'TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE'
  final String assignedTo;
  final String createdBy;
  final String dueDate;
  final String? relatedEntityType;
  final String? relatedEntityId;
  final List<String> comments;

  TaskItem({
    required this.id,
    required this.title,
    required this.description,
    required this.department,
    required this.priority,
    required this.status,
    required this.assignedTo,
    required this.createdBy,
    required this.dueDate,
    this.relatedEntityType,
    this.relatedEntityId,
    required this.comments,
  });
}

// ─── 6. Tech Projects & Bugs ───
class TechProject {
  final String id;
  final String name;
  final String description;
  final String environment;
  final String status;
  final int progress;
  final String repoUrl;

  TechProject({
    required this.id,
    required this.name,
    required this.description,
    required this.environment,
    required this.status,
    required this.progress,
    required this.repoUrl,
  });
}

class TechBug {
  final String id;
  final String title;
  final String description;
  final String severity; // 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
  final String status; // 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'
  final String assignedTo;
  final String githubIssueUrl;

  TechBug({
    required this.id,
    required this.title,
    required this.description,
    required this.severity,
    required this.status,
    required this.assignedTo,
    required this.githubIssueUrl,
  });
}

// ─── 7. Approvals ───
class ApprovalItem {
  final String id;
  final String title;
  final String type; // 'BUDGET_INCREASE', 'FEE_WAIVER', 'REFUND', 'PROD_RELEASE'
  final String requester;
  final String requesterRole;
  final String requestedAt;
  final double amount;
  final String reason;
  String status; // 'PENDING', 'APPROVED', 'REJECTED'
  String? approvedBy;

  ApprovalItem({
    required this.id,
    required this.title,
    required this.type,
    required this.requester,
    required this.requesterRole,
    required this.requestedAt,
    required this.amount,
    required this.reason,
    required this.status,
    this.approvedBy,
  });
}

// ─── 8. Marketing, SEO & Reviews ───
class MarketingCampaign {
  final String id;
  final String name;
  final String platform;
  final double spend;
  final int leads;
  final int customers;
  final double revenueAttributed;
  final double cpl;
  final double roas;
  final String status;

  MarketingCampaign({
    required this.id,
    required this.name,
    required this.platform,
    required this.spend,
    required this.leads,
    required this.customers,
    required this.revenueAttributed,
    required this.cpl,
    required this.roas,
    required this.status,
  });
}

class SEOKeyword {
  final String id;
  final String keyword;
  final int searchVolume;
  final int currentPosition;
  final int previousPosition;
  final String change;
  final String difficulty;

  SEOKeyword({
    required this.id,
    required this.keyword,
    required this.searchVolume,
    required this.currentPosition,
    required this.previousPosition,
    required this.change,
    required this.difficulty,
  });
}

class GoogleReview {
  final String id;
  final String author;
  final int rating;
  final String location;
  final String comment;
  final String aiDraftResponse;
  String status; // 'NEEDS_REPLY', 'PUBLISHED'
  final String date;

  GoogleReview({
    required this.id,
    required this.author,
    required this.rating,
    required this.location,
    required this.comment,
    required this.aiDraftResponse,
    required this.status,
    required this.date,
  });
}

class MarketingAlert {
  final String id;
  final String title;
  final String description;
  final String suggestedAction;
  final String severity;

  MarketingAlert({
    required this.id,
    required this.title,
    required this.description,
    required this.suggestedAction,
    required this.severity,
  });
}

// ─── 9. Finance & Invoices ───
class InvoiceItem {
  final String id;
  final String invoiceNumber;
  final String customerName;
  final String customerEmail;
  final String serviceName;
  final double totalAmount;
  String status; // 'PAID', 'PENDING'
  final String issueDate;
  final String pdfUrl;

  InvoiceItem({
    required this.id,
    required this.invoiceNumber,
    required this.customerName,
    required this.customerEmail,
    required this.serviceName,
    required this.totalAmount,
    required this.status,
    required this.issueDate,
    required this.pdfUrl,
  });
}

// ─── 10. System, Activity, Callbacks & Audit ───
class CallbackLead {
  final String id;
  final String name;
  final String phone;
  final String topic;
  final String preferredTime;
  String status; // 'PENDING', 'SCHEDULED', 'ASSIGNED', 'COMPLETED', 'CANCELLED'
  String? assignedTo;
  final String createdAt;

  CallbackLead({
    required this.id,
    required this.name,
    required this.phone,
    required this.topic,
    required this.preferredTime,
    required this.status,
    this.assignedTo,
    required this.createdAt,
  });
}

class NotificationItem {
  final String id;
  final String title;
  final String message;
  final String type; // 'CALLBACK_REQUEST', 'TASK_ASSIGNED', 'APPROVAL_REQUIRED', 'PAYMENT_RECEIVED', 'APPLICATION_STATUS_CHANGED', 'SYSTEM'
  final String? relatedEntityType; // 'task', 'callback', 'application', 'payment', 'approval'
  final String? relatedEntityId;
  final String? destination; // e.g. '/tasks/123', '/callbacks/123'
  final String priority; // 'HIGH', 'MEDIUM', 'LOW'
  final String timestamp;
  final String? userId;
  final String? employeeId;
  bool isRead;

  NotificationItem({
    required this.id,
    required this.title,
    required this.message,
    this.type = 'SYSTEM',
    this.relatedEntityType,
    this.relatedEntityId,
    this.destination,
    this.priority = 'MEDIUM',
    required this.timestamp,
    this.userId,
    this.employeeId,
    required this.isRead,
  });
}

class ActivityLogItem {
  final String id;
  final String timestamp;
  final String actor;
  final String actorRole;
  final String action;
  final String entity;
  final String entityId;
  final String details;

  ActivityLogItem({
    required this.id,
    required this.timestamp,
    required this.actor,
    required this.actorRole,
    required this.action,
    required this.entity,
    required this.entityId,
    required this.details,
  });
}

class AuditLogItem {
  final String id;
  final String timestamp;
  final String actor;
  final String actorRole;
  final String action;
  final String entity;
  final String entityId;
  final String ip;
  final String details;

  AuditLogItem({
    required this.id,
    required this.timestamp,
    required this.actor,
    required this.actorRole,
    required this.action,
    required this.entity,
    required this.entityId,
    required this.ip,
    required this.details,
  });
}

