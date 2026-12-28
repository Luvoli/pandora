window.CFG={
  listId:"paris",
  localKey:"paris-a-deux-v2",
  groups:[], /* contenu chargé depuis la base après connexion */
  tagDefs:{free:{label:"Gratuit pour vous",excl:["pay"]},pay:{label:"Payant",excl:["free"]},out:{label:"Hors Navigo"},resa:{label:"Créneau à réserver"},id:{label:"Pièce d'identité"}},
  filters:[
    {id:"all",label:"Tout",test:()=>true},
    {id:"free",label:"Gratuit pour vous",test:it=>it.tags.includes("free")},
    {id:"pay",label:"Payant",test:it=>it.tags.includes("pay")},
  ],
  groupWordCap:"Catégorie",groupWordArt:"la catégorie",groupWordDe:"de la catégorie",
  itemWordArt:"une activité",
  removeGroupLabel:"Retirer la catégorie",
  addTitle:"Ajouter une activité",addGroupTitle:"Nouvelle catégorie",newGroupLabel:"Nouvelle catégorie…",
  namePh:"Ex. Musée de Montmartre",newGroupPh:"Ex. Restos à tester",notePh:"Comment y aller, quand y aller, prix…",
  emptyGroup:"Rien pour l'instant.",
  groupFilter:true,allGroups:"Tout Paris",
  extras:{weekend:true,map:"paris"},
  dates:true,prices:true,pricePh:"Ex. 10 € (-26 ans)",
};
CFG.decor=function(){
/* Décor : étoiles, lumières qui montent, toits de Paris */
(function(){
  var fx=document.getElementById('fx'),R=Math.random,NS='http://www.w3.org/2000/svg';
  for(var i=0;i<44;i++){var s=document.createElement('span');s.className='star';var z=.7+R()*1.8;
    s.style.cssText='left:'+(R()*100)+'%;top:'+(R()*55)+'%;width:'+z+'px;height:'+z+'px;--d:'+(2+R()*5)+'s;--dl:'+(-R()*7)+'s';fx.appendChild(s);}
  var cols=['rgba(242,196,109,.7)','rgba(255,143,163,.6)','rgba(255,223,158,.7)'];
  var nb=innerWidth<640?3:7;
  for(var k=0;k<nb;k++){var b=document.createElement('span');b.className='bokeh';var z2=3+R()*6;
    b.style.cssText='left:'+(R()*100)+'%;width:'+z2+'px;height:'+z2+'px;--c:'+cols[k%3]+';--o:'+(.25+R()*.45)+';--d:'+(16+R()*22)+'s;--dl:'+(-R()*38)+'s;--dx:'+(R()*120-60)+'px';fx.appendChild(b);}
  // ville : deux rangées d'immeubles haussmanniens (toits mansardés, cheminées) + une tour en treillis au loin
  var city=document.createElement('div');city.className='city';
  var svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 1000 300');svg.setAttribute('preserveAspectRatio','none');
  function P(d,fill,op){var p=document.createElementNS(NS,'path');p.setAttribute('d',d);p.setAttribute('fill',fill);if(op)p.setAttribute('opacity',op);svg.appendChild(p);return p;}
  // tour au loin
  var tx=570;P('M'+(tx-42)+' 300 L'+(tx-9)+' 130 L'+(tx-4)+' 40 L'+tx+' 8 L'+(tx+4)+' 40 L'+(tx+9)+' 130 L'+(tx+42)+' 300 Z M'+(tx-24)+' 300 Q'+tx+' 236 '+(tx+24)+' 300 Z','#3a2347','.85');
  var beam1=document.createElement('div'),beam2=document.createElement('div');
  function row(base,hmin,hmax,fill,windows){
    var x=0,d='M0 300';
    while(x<1000){var w=40+R()*70,hh=hmin+R()*(hmax-hmin),top=300-hh,roof=12+R()*14;
      d+=' L'+x+' '+top+' L'+(x+6)+' '+(top-roof)+' L'+(x+w-6)+' '+(top-roof)+' L'+(x+w)+' '+top;
      var cx=x+10+R()*(w-24);d+=' L'+(x+w)+' '+top;
      P('M'+cx+' '+(top-roof+1)+' h6 v-'+(8+R()*8)+' h-6 Z',fill);
      if(windows){for(var r=0;r<3;r++)for(var c=0;c<Math.floor(w/16);c++){if(R()<.24){var wy=top+10+r*22,wx=x+8+c*16;if(wy>292)continue;
        var rc=document.createElementNS(NS,'rect');rc.setAttribute('x',wx);rc.setAttribute('y',wy);rc.setAttribute('width',6);rc.setAttribute('height',10);rc.setAttribute('fill','#ffd98a');
        rc.setAttribute('class','win');rc.setAttribute('style','--d:'+(8+R()*16)+'s;--dl:'+(-R()*20)+'s');windows.push(rc);}}}
      x+=w;}
    d+=' L1000 300 Z';var p=P(d,fill);svg.insertBefore(p,svg.lastChild?null:null);
  }
  row(0,90,140,'#2b1b3e',null);
  var wins=[];row(0,40,95,'#160f26',wins);wins.forEach(function(w){svg.appendChild(w);});
  city.appendChild(svg);fx.appendChild(city);
  beam1.className='beam';beam2.className='beam b2';beam1.style.left=beam2.style.left=(tx/10)+'%';
  beam1.style.bottom=beam2.style.bottom='calc(118px * .95)';fx.insertBefore(beam1,city);fx.insertBefore(beam2,city);
})();
};
