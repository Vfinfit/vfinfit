// Send only active server settings over stdin; never shell-interpolate secrets.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),{parseEnv}=require('node:util');
const env=parseEnv(fs.readFileSync(path.resolve(__dirname,'../extra.env'),'utf8'));
require('../ai-agent/server/server/runtime-config').loadRuntimeConfig({env:{...env,VERCEL:'1'}});
env.PUBLIC_SITE_URL=env.PUBLIC_SITE_URL||env.PRODUCTION_URL;
env.UPI_PAYEE_VPA=env.UPI_PAYEE_VPA||env.BUSINESS_UPI_ID;
env.UPI_PAYEE_NAME=env.UPI_PAYEE_NAME||env.BUSINESS_UPI_PAYEE_NAME;
const cli=path.join(process.env.APPDATA,'npm/node_modules/vercel/dist/index.js');
const keys=['SUPABASE_URL','SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY','PUBLIC_SITE_URL','RESEND_API_KEY','EMAIL_FROM','RESEND_WEBHOOK_SECRET','CRON_SECRET','UPI_PAYEE_VPA','UPI_PAYEE_NAME','META_WHATSAPP_CLOUD_API_TOKEN','META_WHATSAPP_PHONE_NUMBER_ID','WHATSAPP_INVOICE_TEMPLATE_NAME','OPENAI_API_KEY','N8N_CALLBACK_WEBHOOK_URL','GOOGLE_SHEET_WEBHOOK_URL'];
for(const key of keys){
 if(process.argv.length>2&&!process.argv.slice(2).includes(key))continue;
 if(!env[key])continue;
 const result=spawnSync(process.execPath,[cli,'env','add',key,'production','--force','--yes','--sensitive'],{input:env[key],encoding:'utf8',timeout:45000});
 console.log(key+': '+(result.status===0?'configured':'failed'));
 if(result.status!==0){process.exitCode=1;break;}
}
