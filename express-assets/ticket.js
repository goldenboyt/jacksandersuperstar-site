import {goal} from './route.js';
const qr=new Image();
qr.src='/express-assets/express-qr.png';
export function createTicket(score,best,points){
  const ticket=document.createElement('canvas');
  ticket.width=1440;ticket.height=780;
  const c=ticket.getContext('2d'),ink='#55230d';
  const gradient=c.createLinearGradient(0,80,1270,870);
  ['#d58623','#ffdc76','#fff0b6','#edaf39','#ffd67d'].forEach((col,i)=>gradient.addColorStop(i/4,col));
  c.fillStyle=gradient;c.fillRect(0,0,1440,780);
  c.fillStyle=ink;c.strokeStyle=ink;
  c.lineWidth=6;c.strokeRect(28,28,1384,724);
  c.lineWidth=2;c.strokeRect(42,42,1356,696);
  c.setLineDash([10,14]);c.lineWidth=4;c.beginPath();c.moveTo(1024,0);c.lineTo(1024,780);c.stroke();c.setLineDash([]);
  c.globalCompositeOperation='destination-out';
  for(const x of [0,1440,1024])for(const y of x===1024?[0,780]:[390]){
    c.beginPath();c.arc(x,y,38,0,Math.PI*2);c.fill();
  }
  c.globalCompositeOperation='source-over';c.textAlign='center';
  function label(str,x,y,size,font='bold SIZEpx Arial'){
    c.font=font.replace('SIZE',size);c.fillText(str,x,y);
  }
  label('★    G O L D E N   T I C K E T    ★',534,116,34);
  c.fillStyle='#a11b21';label('Hot Chocolate Express',530,250,73,'SIZEpx Cooper, serif');
  c.fillStyle=ink;label(String(score),530,510,242,'SIZEpx Cooper, serif');
  label('CUPS SERVED',530,578,40);
  c.fillRect(122,620,820,3);
  label(points+' points    •    Goal '+goal+'    •    Best streak '+best,530,692,34);
  label('PLAY THE',1210,153,33);label('ROUTE',1210,196,33);
  if(qr.naturalWidth)c.drawImage(qr,1062,243,296,296);
  label('#jacksander',1210,618,40);label('superstar®',1210,664,42,'SIZEpx Arial');
  return ticket;
}
