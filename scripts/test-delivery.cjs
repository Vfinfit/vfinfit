// Explicit opt-in sends one clearly labelled message to the configured test inbox.
require('../ai-agent/server/server/runtime-config').loadRuntimeConfig();
const {sendEmail}=require('../ai-agent/server/server/email');
async function main(){
 if(!process.argv.includes('--send'))throw new Error('Use --send to send a test to TEST_DELIVERY_EMAIL.');
 const to=process.env.TEST_DELIVERY_EMAIL;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to||''))throw new Error('Configure a valid test delivery email.');
 const result=await sendEmail(to,'VFinFit email delivery test','<h1>VFinFit email test</h1><p>This is the requested delivery test for your VFinFit setup. No payment was requested or account changed.</p>',undefined,'vfinfit-setup-delivery-test-20260911');
 if(!result.ok)throw new Error(result.error);
 const response=await fetch('https://api.resend.com/emails/'+encodeURIComponent(result.id),{headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY},signal:AbortSignal.timeout(12000)});
 const data=await response.json();
 console.log(JSON.stringify({accepted:true,providerStatus:response.ok?data.last_event:'status lookup unavailable'}));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
