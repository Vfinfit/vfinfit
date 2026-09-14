// Send only active server settings over stdin; never shell-interpolate secrets.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),{parseEnv}=require('node:util');
const env=parseEnv(fs.readFileSync(path.resolve(__dirname,'../extra.env'),'utf8'));
require('../ai-agent/server/server/runtime-config').loadRuntimeConfig({env:{...env,VERCEL:'1'}});
env.PUBLIC_SITE_URL=env.PUBLIC_SITE_URL||env.PRODUCTION_URL;
env.UPI_PAYEE_VPA=env.UPI_PAYEE_VPA||env.BUSINESS_UPI_ID;
env.UPI_PAYEE_NAME=env.UPI_PAYEE_NAME||env.BUSINESS_UPI_PAYEE_NAME;
const cli=path.join(process.env.APPDATA,'npm/node_modules/vercel/dist/index.js');
const args=process.argv.slice(2);
const targetArg=args.find(value=>value.startsWith('--target='));
const targets=(targetArg?.slice(9)||'production').split(',').map(value=>value.trim()).filter(Boolean);
const requestedKeys=args.filter(value=>!value.startsWith('--'));
const keys=[
 'SUPABASE_URL','SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY','SUPABASE_SERVICE_KEY',
 'PUBLIC_SITE_URL','TRUSTED_ORIGINS','RESEND_API_KEY','EMAIL_FROM','RESEND_WEBHOOK_SECRET',
 'CRON_SECRET','NOTIFICATIONS_DRY_RUN','TEST_DELIVERY_EMAIL','UPI_PAYEE_VPA','UPI_PAYEE_NAME',
 'META_WHATSAPP_CLOUD_API_TOKEN','META_WHATSAPP_PHONE_NUMBER_ID','META_WHATSAPP_BUSINESS_ACCOUNT_ID',
 'META_GRAPH_API_VERSION','WHATSAPP_TEMPLATE_LANGUAGE','WHATSAPP_INVOICE_TEMPLATE_NAME',
 'WHATSAPP_INVOICE_TEMPLATE_LANGUAGE','WHATSAPP_RECEIPT_TEMPLATE_NAME','WHATSAPP_RECEIPT_TEMPLATE_LANGUAGE',
 'CALLBACK_ADVISOR_PHONE','CALLBACK_WHATSAPP_TEMPLATE','CALLBACK_WHATSAPP_TEMPLATE_LANGUAGE',
 'OPENAI_API_KEY','N8N_CALLBACK_WEBHOOK_URL','GOOGLE_SHEET_WEBHOOK_URL'
];
for(const key of keys){
 if(requestedKeys.length&&!requestedKeys.includes(key))continue;
 if(!env[key])continue;
 for(const target of targets){
  const result=spawnSync(process.execPath,[cli,'env','add',key,target,'--force','--yes','--sensitive'],{input:env[key],encoding:'utf8',timeout:45000});
  console.log(`${key} (${target}): ${result.status===0?'configured':'failed'}`);
  if(result.status!==0){process.exitCode=1;break;}
 }
 if(process.exitCode)break;
}
