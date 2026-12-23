// compte les visites et les clics sur « acheter », sans cookie ni identifiant ; l'appareil qui a ouvert /stats/ n'est pas compté
(()=>{
 try{if(localStorage.statsCle)return}catch{}
 if(navigator.webdriver||!/^(www\.)?motionia\.fr$/.test(location.hostname))return
 const page=location.pathname.split('/')[1]||'accueil',de=document.referrer?new URL(document.referrer).hostname:'',tout=de+' '+navigator.userAgent
 const source=de===location.hostname?'interne':(Object.entries({tiktok:/tiktok|musical_ly|bytedance/i,instagram:/instagram/i,youtube:/youtu/i,facebook:/facebook|FBAN|FBAV/i,snapchat:/snapchat/i,google:/google\./i}).find(([,r])=>r.test(tout))||[de?'autre':'direct'])[0]
 const envoyer=quoi=>navigator.sendBeacon('https://methode-animation-livraison.lilianederochefort.workers.dev/compte',[page,quoi,source].join('|'))
 envoyer('vue')
 let clic=false
 document.addEventListener('click',e=>{if(!clic&&e.target.closest('[data-pay]')){clic=true;envoyer('clic')}},true)
})()
