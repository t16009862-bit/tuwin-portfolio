import {ledgerMoney, type ClientData, type ClientProfile, type PaymentReceipt, type SquashPackage, type SquashPayment, squashPackageStats} from './portal-types';

export const receiptNumber=(payment:SquashPayment)=>'TH-'+payment.id.toUpperCase();
export function receiptSnapshot(client:ClientProfile,p:SquashPackage,data:ClientData):PaymentReceipt{
 const totals=squashPackageStats(data,p);
 return {issuedAt:new Date().toISOString(),clientName:client.name,packageName:p.name,packageFeeMinor:p.feeMinor,paidMinor:totals.paid,balanceMinor:totals.due,delivery:'pending'};
}
function issueDate(receipt:PaymentReceipt){return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Colombo',day:'numeric',month:'long',year:'numeric'}).format(new Date(receipt.issuedAt));}
const money=(n:number)=>ledgerMoney(n);
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c));
function details(payment:SquashPayment,r:PaymentReceipt):[string,string][]{
 return [
  ['Receipt no.',receiptNumber(payment)],['Issued',issueDate(r)],['Received from',r.clientName],['Coaching package',r.packageName],
  ['Payment date',payment.date],['Payment method',payment.method],...(payment.reference?[['Payment reference',payment.reference] as [string,string]]:[]),
  ['Agreed package fee',money(r.packageFeeMinor)],['Total recorded payments at issuance',money(r.paidMinor)],['Outstanding balance at issuance',money(r.balanceMinor)]
 ];
}
export function receiptText(payment:SquashPayment,r:PaymentReceipt){
 return ['TUWIN HERATH COACHING','PAYMENT RECEIPT',payment.voided?'VOIDED — this record was cancelled':'Payment received: '+money(payment.amountMinor),...details(payment,r).map(([k,v])=>k+': '+v),payment.voided?'This receipt is no longer valid.':'Thank you. Your coach has confirmed receipt of this payment. This is not a payment request.','Your private sessions & payment history: https://tuwinh.com/coaching/portal','Contact: tuwinosanda@gmail.com'].join('\n');
}
export function receiptHtml(payment:SquashPayment,r:PaymentReceipt,standalone=false){
 const rows=details(payment,r).map(([k,v])=>'<tr><td style="padding:9px 0;color:#475569;vertical-align:top;width:43%;border-bottom:1px solid #e2e8f0">'+esc(k)+'</td><td style="padding:9px 0;color:#111827;font-weight:600;border-bottom:1px solid #e2e8f0;overflow-wrap:anywhere">'+esc(v)+'</td></tr>').join('');
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Payment receipt '+esc(receiptNumber(payment))+'</title></head><body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#111827"><div style="max-width:620px;margin:20px auto;padding:12px"><div style="background:#101923;color:#fff;padding:24px;border-radius:12px 12px 0 0"><div style="font-size:13px;letter-spacing:2px;font-weight:bold;color:#67e8f9">TUWIN HERATH COACHING</div><h1 style="font-size:28px;margin:12px 0 4px">Payment receipt</h1><p style="margin:0;color:#cbd5e1">Private coaching · Sri Lanka</p></div><div style="padding:24px;background:#fff;border-radius:0 0 12px 12px"><p style="color:'+(payment.voided?'#b91c1c':'#047857')+';font-weight:bold;margin:0">'+(payment.voided?'VOIDED — PAYMENT RECORD CANCELLED':'PAYMENT CONFIRMED')+'</p><p style="font-size:30px;font-weight:bold;margin:8px 0 20px">'+esc(money(payment.amountMinor))+'</p><table role="presentation" style="width:100%;border-collapse:collapse;font-size:14px">'+rows+'</table><p style="line-height:1.6;color:#475569">'+(payment.voided?'This receipt is no longer valid. Please contact your coach for assistance.':'Thank you for your payment. This receipt confirms funds recorded as received by Tuwin Herath Coaching. No further payment is requested by this receipt.')+'</p><p style="font-size:13px;color:#475569">View your current payment history in your <a href="https://tuwinh.com/coaching/portal" style="color:#0369a1">private coaching portal</a>.'+(standalone?' Use your browser’s Print option to save a PDF copy.':'')+'</p><p style="font-size:13px;color:#64748b;margin-bottom:0">Tuwin Herath · tuwinh.com · tuwinosanda@gmail.com</p></div></div></body></html>';
}
export function whatsAppReceiptUrl(phone:string|undefined,payment:SquashPayment){
 if(!phone||!payment.receipt||payment.voided)return '';
 // Require an unambiguous international number; avoid guessing the client's country.
 const compact=phone.trim().replace(/[\s().-]/g,'');
 const digits=compact.startsWith('+')?compact.slice(1):compact.startsWith('00')?compact.slice(2):compact;
 if(!/^[1-9]\d{7,14}$/.test(digits))return '';
 return 'https://wa.me/'+digits+'?text='+encodeURIComponent(receiptText(payment,payment.receipt));
}
