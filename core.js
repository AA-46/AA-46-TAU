(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TauCore=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  function number(value){
    const text=String(value??'').trim().replace(/\s/g,'').replace(/,/g,'.').replace(/−/g,'-');
    if(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text))return Number(text);
    const fraction=text.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\/([+-]?(?:\d+(?:\.\d*)?|\.\d+))$/);
    return fraction&&Number(fraction[2])!==0?Number(fraction[1])/Number(fraction[2]):NaN;
  }
  function metrics(T,d){
    const sigma=d>=1?0:100*Math.exp(-Math.PI*d/Math.sqrt(1-d*d));
    const bound=d<1?T/d*Math.log(1/(.05*Math.sqrt(1-d*d))):Infinity;
    return {sigma,bound};
  }
  function response(T,d,t){
    if(Math.abs(d-1)<1e-7)return 1-(1+t/T)*Math.exp(-t/T);
    if(d<1){const b=Math.sqrt(1-d*d);return 1-Math.exp(-d*t/T)*(Math.cos(b*t/T)+d/b*Math.sin(b*t/T));}
    const b=Math.sqrt(d*d-1),r1=(-d+b)/T,r2=(-d-b)/T;
    return 1+(r2*Math.exp(r1*t)-r1*Math.exp(r2*t))/(r1-r2);
  }
  function grade(task,answer={}){
    let checks=[],complete=true;
    switch(task.type){
      case 'number':checks=task.fields.map((f,i)=>{const v=number(answer.values?.[i]);if(!Number.isFinite(v))complete=false;return Number.isFinite(v)&&Math.abs(v-f.answer)<=f.tol+1e-10;});break;
      case 'choice':{const v=answer.selected||[];complete=v.length>0;checks=[v.length===task.correct.length&&task.correct.every(x=>v.includes(x))];break;}
      case 'slots':checks=task.slots.map((s,i)=>{if(answer.values?.[i]===undefined||answer.values[i]==='')complete=false;return String(answer.values?.[i])===String(s.answer);});break;
      case 'order':{const a=answer.order||[];complete=a.length===task.items.length;checks=[complete&&a.every((x,i)=>x===i)];break;}
      case 'diagram':checks=task.blocks.map((b,i)=>answer.blocks?.[i]===b);checks.push(answer.feedback===task.feedback,answer.sign==='−');complete=task.blocks.every((_,i)=>Boolean(answer.blocks?.[i]))&&Boolean(answer.feedback)&&Boolean(answer.sign);break;
      case 'tune':{const T=number(answer.T),d=number(answer.d);complete=Number.isFinite(T)&&Number.isFinite(d)&&T>=.05&&T<=.8&&d>=.1&&d<=.95;const m=metrics(T,d);checks=[complete&&m.sigma<=10,complete&&m.bound<=2];break;}
      case 'roots':{const x=number(answer.x),y=number(answer.y);complete=Number.isFinite(x)&&Number.isFinite(y);checks=[complete&&x<=-1+1e-6&&x>=-5,complete&&Math.abs(y)>=.3&&Math.abs(y)<=-x+1e-6];break;}
      case 'draw':checks=task.criteria.map((_,i)=>answer.criteria?.includes(i));complete=Boolean(answer.hasDrawing)&&checks.every(Boolean);checks.push(Boolean(answer.hasDrawing));break;
      default:throw new Error('Unknown task type: '+task.type);
    }
    return {passed:complete&&checks.every(Boolean),complete,checks,self:task.type==='draw'};
  }
  return {number,metrics,response,grade};
});
