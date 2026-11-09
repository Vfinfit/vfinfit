# Storage Migration Guide: Buckets, Files & Policies

## 1. Storage Buckets Overview

The vFINFIT platform relies on **3 private storage buckets**:

| Bucket Name | Access Setting | File Count | Total Size | Typical Contents |
|---|---|---|---|---|
| `client-docs` | **Private** (`public=false`) | 13 files | 4,960,334 Bytes (~4.96 MB) | Signed invoices (PDF), signatures (PNG), medical certificates, PAN/Aadhaar scans |
| `documents` | **Private** (`public=false`) | 10 files | 6,825,998 Bytes (~6.83 MB) | Client uploaded identity documents (PAN, Aadhaar, HEIC mobile photos, signatures) |
| `progress-reports` | **Private** (`public=false`) | 0 files | 0 Bytes | Generated compliance and progress reports |

---

## 2. Inventory of All 23 Files to Migrate

### Bucket: `client-docs` (13 Files)
1. `434bfc24-c8d7-4c46-8960-f17ca45d8fdb/1784925240775-signature.png` (840,803 B, `image/png`)
2. `434bfc24-c8d7-4c46-8960-f17ca45d8fdb/1787311609965-Invoice_INV-2026-783.pdf` (264,113 B, `application/pdf`)
3. `434bfc24-c8d7-4c46-8960-f17ca45d8fdb/1787312014738-Invoice_INV-2026-775.pdf` (264,150 B, `application/pdf`)
4. `434bfc24-c8d7-4c46-8960-f17ca45d8fdb/1787316247909-Invoice_INV-2026-154.pdf` (264,146 B, `application/pdf`)
5. `434bfc24-c8d7-4c46-8960-f17ca45d8fdb/1787327385183-Invoice_INV-2026-761.pdf` (289,187 B, `application/pdf`)
6. `434bfc24-c8d7-4c46-8960-f17ca45d8fdb/1787328304840-Invoice_INV-2026-145.pdf` (282,545 B, `application/pdf`)
7. `622a547a-0bb2-41be-b4b8-5e26be13b1d1/1784584470057-medical.jpg` (216,500 B, `image/jpeg`)
8. `8d7a6bc7-1d15-4270-8c99-6fdd5bdd9a33/1784584214677-medical.jpg` (216,500 B, `image/jpeg`)
9. `8d7a6bc7-1d15-4270-8c99-6fdd5bdd9a33/1787291135823-Invoice_INV-2026-471.pdf` (265,111 B, `application/pdf`)
10. `8d7a6bc7-1d15-4270-8c99-6fdd5bdd9a33/1787316276499-Invoice_INV-2026-320.pdf` (265,191 B, `application/pdf`)
11. `8d7a6bc7-1d15-4270-8c99-6fdd5bdd9a33/1787560681197-aadhar.jpg` (1,254,008 B, `image/jpeg`)
12. `c0000000-0000-0000-0000-000000000001/1784583679045-rohit-pan-test.png` (70 B, `image/png`)
13. `unsorted/1784583654058-jarvis-test.png` (70 B, `image/png`)

### Bucket: `documents` (10 Files)
1. `179c1386-67e2-498a-bb64-5bb8150e94fd/1784975856314_dummy-id.pdf` (24 B, `application/pdf`)
2. `4a3f60ee-483f-4830-a074-d3a253f7d5ee/1787560930351-pan.jpg` (1,402,788 B, `image/jpeg`)
3. `8fc68e6c-6f67-403a-be7f-c0cc33c83f70/1785011264189_screen39.png` (403,943 B, `text/plain`)
4. `9df65b29-9524-4367-9b14-d1658b31675b/1784984483815_signature.png` (840,803 B, `image/png`)
5. `b3b101a0-c337-4148-8646-21c6101a921e/1785595371473_IMG_1418.PNG` (249,638 B, `image/png`)
6. `cc3fb45e-e6d0-4ee2-87f2-c06a6d8f3b3b/1786336734409_IMG_1543.heic` (1,722,180 B, `application/octet-stream`)
7. `cc3fb45e-e6d0-4ee2-87f2-c06a6d8f3b3b/1786336749965_IMG_1542.heic` (1,877,270 B, `application/octet-stream`)
8. `cd62971e-2d82-4386-af6f-5c1a5843121b/1785384329292_signature_compressed_page-0001 (1).jpg` (100,489 B, `image/jpeg`)
9. `cd62971e-2d82-4386-af6f-5c1a5843121b/1785384359862_signature_compressed_page-0001 (1).jpg` (100,489 B, `image/jpeg`)
10. `cd62971e-2d82-4386-af6f-5c1a5843121b/1785384378104_signature_compressed_page-0001 (1).jpg` (100,489 B, `image/jpeg`)

---

## 3. Automated Storage Migration Script (`migrate_storage.cjs`)

This automated script creates the 3 buckets on the new Supabase project, streams each file directly from the old project, and uploads it to the identical object path:

```javascript
// scratch/migrate_storage.cjs
const { createClient } = require('@supabase/supabase-js');

const sourceClient = createClient(process.env.OLD_SUPABASE_URL, process.env.OLD_SUPABASE_SERVICE_KEY);
const targetClient = createClient(process.env.NEW_SUPABASE_URL, process.env.NEW_SUPABASE_SERVICE_KEY);

const BUCKETS = ['client-docs', 'documents', 'progress-reports'];

async function ensureBuckets() {
  for (const b of BUCKETS) {
    const { data: existing } = await targetClient.storage.getBucket(b);
    if (!existing) {
      console.log(`Creating private bucket: ${b}...`);
      await targetClient.storage.createBucket(b, { public: false });
    }
  }
}

async function listFiles(bucket, prefix = '') {
  const { data: items, error } = await sourceClient.storage.from(bucket).list(prefix, { limit: 100 });
  if (error) throw error;
  let files = [];
  for (const item of items) {
    const p = prefix ? `${prefix}/${item.name}` : item.name;
    if (item.id === null) {
      const sub = await listFiles(bucket, p);
      files = files.concat(sub);
    } else {
      files.push({ bucket, path: p, mimetype: item.metadata?.mimetype });
    }
  }
  return files;
}

async function migrateFiles() {
  await ensureBuckets();

  for (const b of ['client-docs', 'documents']) {
    const files = await listFiles(b);
    console.log(`Migrating ${files.length} files from bucket "${b}"...`);
    for (const f of files) {
      console.log(`  Downloading ${f.path}...`);
      const { data: blob, error: dlErr } = await sourceClient.storage.from(b).download(f.path);
      if (dlErr) throw new Error(`Download failed for ${f.path}: ${dlErr.message}`);

      const buffer = Buffer.from(await blob.arrayBuffer());
      console.log(`  Uploading ${f.path} (${buffer.length} bytes)...`);
      const { error: ulErr } = await targetClient.storage.from(b).upload(f.path, buffer, {
        contentType: f.mimetype,
        upsert: true
      });
      if (ulErr) throw new Error(`Upload failed for ${f.path}: ${ulErr.message}`);
    }
  }
  console.log('ALL STORAGE FILES MIGRATED SUCCESSFULLY!');
}

migrateFiles().catch(console.error);
```
