import 'dart:typed_data';
import 'supabase_client.dart';

/// Ports lib/storage.ts — direct Supabase Storage / table access for
/// documents, mirroring the web dashboard's upload-on-behalf-of-customer flow.
class StorageService {
  static Future<String?> signDocumentUrl(String path) async {
    try {
      final url = await supabase.storage.from('client-docs').createSignedUrl(path, 3600);
      return url;
    } catch (_) {
      return null;
    }
  }

  /// Mirrors getOrCreateGeneralServiceRequest(): every admin-uploaded file
  /// with no specific target request is logged under an auto-provisioned
  /// "General Document Upload" service request.
  static Future<String?> getOrCreateGeneralServiceRequest(String customerId) async {
    final existing = await supabase
        .from('service_request')
        .select('id, service:serviceId(name)')
        .eq('customerId', customerId)
        .eq('status', 'PENDING')
        .order('createdAt', ascending: false);

    for (final row in (existing as List)) {
      final service = row['service'];
      if (service != null && service['name'] == 'General Document Upload') {
        return row['id'] as String;
      }
    }

    final service = await supabase
        .from('service')
        .select('id')
        .eq('name', 'General Document Upload')
        .maybeSingle();
    if (service == null) return null;

    final created = await supabase
        .from('service_request')
        .insert({
          'customerId': customerId,
          'serviceId': service['id'],
          'status': 'PENDING',
          'notes': 'Auto-created for a staff document upload — no specific service request existed.',
        })
        .select('id')
        .single();
    return created['id'] as String;
  }

  static Future<({bool ok, String? error})> uploadCustomerDocument({
    required String customerId,
    required String serviceRequestId,
    required Uint8List bytes,
    required String fileName,
    required String mimeType,
  }) async {
    final docType = await supabase
        .from('document_type')
        .select('id')
        .eq('name', 'Admin Upload')
        .maybeSingle();
    if (docType == null) {
      return (ok: false, error: '"Admin Upload" document type is not set up.');
    }
    final field = await supabase
        .from('document_field')
        .select('id')
        .eq('documentTypeId', docType['id'])
        .eq('name', 'admin_document')
        .maybeSingle();
    if (field == null) {
      return (ok: false, error: '"admin_document" field is not set up.');
    }

    final safeName = fileName.replaceAll(RegExp(r'[^\w.\-]+'), '_');
    final objectPath = '$customerId/${DateTime.now().millisecondsSinceEpoch}_$safeName';

    try {
      await supabase.storage.from('client-docs').uploadBinary(
            objectPath,
            bytes,
            fileOptions: FileOptions(contentType: mimeType, upsert: false),
          );
    } catch (e) {
      return (ok: false, error: e.toString());
    }

    Map<String, dynamic> srd;
    try {
      srd = await supabase
          .from('service_request_document')
          .insert({
            'serviceRequestId': serviceRequestId,
            'documentTypeId': docType['id'],
            'status': 'SUBMITTED',
            'submittedAt': DateTime.now().toIso8601String(),
          })
          .select('id')
          .single();
    } catch (e) {
      return (ok: false, error: 'Could not log the document: $e');
    }

    try {
      await supabase.from('document_field_value').insert({
        'serviceRequestDocumentId': srd['id'],
        'fieldId': field['id'],
        'fileUrl': objectPath,
        'fileName': fileName,
        'mimeType': mimeType,
      });
    } catch (e) {
      return (ok: false, error: e.toString());
    }

    return (ok: true, error: null);
  }

  static Future<bool> renameDocument(String fieldValueId, String newName) async {
    try {
      await supabase.from('document_field_value').update({'fileName': newName}).eq('id', fieldValueId);
      return true;
    } catch (_) {
      return false;
    }
  }
}
