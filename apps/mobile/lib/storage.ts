import { supabase } from "./supabase";

export async function signDocumentUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from("documents").createSignedUrl(path, 3600);
  if (error || !data) return null;
  return data.signedUrl;
}

// Mirrors the web dashboard's "Upload Document on Customer's Behalf" flow:
// every admin-uploaded file is logged under the seeded "Admin Upload"
// document type / "admin_document" field, against either a chosen open
// service request or an auto-provisioned "General Document Upload" one.
export async function getOrCreateGeneralServiceRequest(customerId: string): Promise<{ id: string } | null> {
  const { data: existing } = await supabase
    .from("service_request")
    .select("id, service:serviceId(name)")
    .eq("customerId", customerId)
    .eq("status", "PENDING")
    .order("createdAt", { ascending: false });
  const found = (existing as any[] | null)?.find((r) => r.service?.name === "General Document Upload");
  if (found) return { id: found.id };

  const { data: service } = await supabase.from("service").select("id").eq("name", "General Document Upload").maybeSingle();
  if (!service) return null;

  const { data: created, error } = await supabase
    .from("service_request")
    .insert({
      customerId,
      serviceId: service.id,
      status: "PENDING",
      notes: "Auto-created for a staff document upload — no specific service request existed.",
    })
    .select("id")
    .single();
  if (error || !created) return null;
  return { id: created.id };
}

export async function uploadCustomerDocument(params: {
  customerId: string;
  serviceRequestId: string;
  uri: string;
  fileName: string;
  mimeType: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { customerId, serviceRequestId, uri, fileName, mimeType } = params;

  const { data: docType } = await supabase.from("document_type").select("id").eq("name", "Admin Upload").maybeSingle();
  if (!docType) return { ok: false, error: `"Admin Upload" document type is not set up.` };
  const { data: field } = await supabase
    .from("document_field")
    .select("id")
    .eq("documentTypeId", docType.id)
    .eq("name", "admin_document")
    .maybeSingle();
  if (!field) return { ok: false, error: `"admin_document" field is not set up.` };

  const safeName = fileName.replace(/[^\w.\-]+/g, "_");
  const objectPath = `${customerId}/${Date.now()}_${safeName}`;
  const res = await fetch(uri);
  const blob = await res.blob();
  const { error: upErr } = await supabase.storage.from("documents").upload(objectPath, blob, { contentType: mimeType, upsert: false });
  if (upErr) return { ok: false, error: upErr.message };

  const { data: srd, error: srdErr } = await supabase
    .from("service_request_document")
    .insert({ serviceRequestId, documentTypeId: docType.id, status: "SUBMITTED", submittedAt: new Date().toISOString() })
    .select("id")
    .single();
  if (srdErr || !srd) return { ok: false, error: srdErr?.message || "Could not log the document." };

  const { error: fvErr } = await supabase.from("document_field_value").insert({
    serviceRequestDocumentId: srd.id,
    fieldId: field.id,
    fileUrl: objectPath,
    fileName,
    mimeType,
  });
  if (fvErr) return { ok: false, error: fvErr.message };

  return { ok: true };
}

export async function renameDocument(fieldValueId: string, newName: string): Promise<boolean> {
  const { error } = await supabase.from("document_field_value").update({ fileName: newName }).eq("id", fieldValueId);
  return !error;
}
