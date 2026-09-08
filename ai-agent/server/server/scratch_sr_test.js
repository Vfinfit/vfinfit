const { createClient } = require('c:/Users/variz/Desktop/INTERSHIP/finfit/node_modules/@supabase/supabase-js');

const url = 'https://soxsxeubcnmkmilgkhus.supabase.co';
const serviceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNveHN4ZXViY25ta21pbGdraHVzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NDExNDA2NCwiZXhwIjoyMDk5NjkwMDY0fQ.PHp-5QWlbI8N5xshje6tXCFXH3L2s35fHhAYAhZs2fc';
const sbAdmin = createClient(url, serviceKey);

async function checkLegacy() {
  const { data: profs } = await sbAdmin.from('profiles').select('*').limit(3);
  console.log("profiles rows:", profs);

  const { data: clients } = await sbAdmin.from('clients').select('*').limit(3);
  console.log("clients rows:", clients);
}

checkLegacy().catch(console.error);
