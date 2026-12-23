export function checkInMessage(name:string){
  const first=name.trim().split(/\s+/)[0]||'there';
  return [
    'Hey '+first+', nice work finishing your session! 💪',
    'How did it go? On a scale of 1–10, how hard did it feel (1 = very easy, 10 = all-out)? Which exercise felt best, and was there anything you struggled with?',
    'A quick reply helps me adjust your next session. Every time you show up, you build consistency. Keep it going!',
    'Tuwin'
  ].join('\n\n');
}

export function whatsappLink(phone:string|undefined,name:string){
  const digits=(phone||'').replace(/[\s().-]/g,'').replace(/^(\+|00)/,'');
  const number=/^07\d{8}$/.test(digits)?'94'+digits.slice(1):digits;
  return /^[1-9]\d{7,14}$/.test(number)?'https://wa.me/'+number+'?text='+encodeURIComponent(checkInMessage(name)):'';
}
