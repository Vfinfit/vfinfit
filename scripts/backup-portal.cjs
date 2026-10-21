const fs = require('node:fs'), path = require('node:path');
require('../ai-agent/server/server/runtime-config').loadRuntimeConfig();
const { createStore } = require('../ai-agent/server/server/store');
async function main() {
    const destination = path.resolve(__dirname, '../scratch/portal-backup-20260911');
    fs.mkdirSync(destination, { recursive: true });
    const store = createStore();
    for (const table of ['user', 'customer', 'kiosk', 'service_request', 'service_request_document', 'document_field_value', 'service_deliverable', 'payment', 'service_document', 'document_type', 'document_field']) {
        const rows = await store.rows(table + '?select=*&order=' + (table === 'service_document' ? 'serviceId,documentTypeId' : 'id'));
        fs.writeFileSync(path.join(destination, table + '.json'), JSON.stringify(rows));
        console.log(table + ': backed up ' + rows.length + ' rows');
    }
    fs.writeFileSync(path.join(destination, 'manifest.json'), JSON.stringify({ createdAt: new Date().toISOString(), purpose: 'Pre-migration portal data snapshot; private, do not commit or deploy.' }));
}
main().catch(() => { console.error('Backup failed; migration must not proceed.'); process.exitCode = 1; });
