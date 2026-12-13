(()=>{
'use strict';
// ================= CONSTANTS =================
const COLS=59, ROWS=21;            // map length (top-bottom on screen) 59, width 21
const HALF=29;                      // cols 0..28 = blue half, col 29 = centre line
const BACK=Math.floor((HALF+1)*.25); // bases appear in the back 25% of each half
const BX=tm=>G.bases[tm].cx,BYt=tm=>G.bases[tm].cy; // base centre (only once revealed)
const E=0, BR=1, ST=2, WA=3, BU=4, SH=5, BASE=9;
const DX=[0,1,0,-1], DY=[-1,0,1,0];
const TEAM_COL=['#22d3ee','#ff3b5c'];
const TEAM_NAME=['BLUE','RED'];
// Challenge: the player's own team can carry a custom name (Settings is per device; other Wi-Fi players see BLUE/RED)
const teamLabel=tm=>tm===0&&G&&G.cfg.mode==='mp'&&save.teamName?save.teamName:TEAM_NAME[tm];
const $=id=>document.getElementById(id);

// ================= SAVE =================
let save={cleared:0,stars:{},sound:true,ai:'veteran',inv:{air:0,mine:0}};
try{const s=JSON.parse(localStorage.getItem('tankcity_v1'));if(s)save=Object.assign(save,s);}catch(e){}
save.coins=save.coins||0;save.diamonds=save.diamonds||0;if(!save.gift0){save.gift0=1;save.coins+=100;save.diamonds+=5;} // welcome gift: 100 coins + 5 diamonds
if(!save.aiSet){save.ai='elite';} /* Elite is the default bot level until the player picks one */
save.name=save.name||'Commander';if(save.nickOk==null&&save.name!=='Commander')save.nickOk=1;save.avatar=save.avatar||'t01';save.tup=save.tup||{}; // every upgrade belongs to one tank: save.tup[tankId][key]=level
function persist(){try{localStorage.setItem('tankcity_v1',JSON.stringify(save));}catch(e){}}

// ================= TANKS =================
// weapon kinds: shell, rail, rocket, flame, toxic, shock
// 50 tanks from the Clash of Crawlers card sheets: [no, name, cardHP, cardPower, cardSpeed, weapon, AI role, extras]
// weapons: shell, rail (fast, pierces), rocket (splash), flame (short range), toxic (splash + slow), shock (stun), ice (slow)
// extras: s = breaks steel, h = stealth, x<n> = splash radius
const RAW=[
 [1,'Falcon',730,1230,2515,'shell','kill',''],[2,'Bastion',2260,1170,400,'shell','def',''],[3,'Longshot',620,1670,659,'rail','kill',''],
 [4,'Scrapjaw',1580,1460,530,'shell','kill','s'],[5,'Dune Strike',1210,1360,1405,'shell','base',''],[6,'Skylance',880,1540,698,'rail','kill',''],
 [7,'Thundermaul',1410,1600,616,'shock','def','x1.1'],[8,'Venom Drill',1270,1620,871,'toxic','base','s x1'],[9,'Nightshade',870,1420,1735,'shell','kill','h'],
 [10,'Colossus',1850,1570,221,'shell','base','s x.7'],[11,'Copperhead',1040,1560,1464,'toxic','kill','x.8'],[12,'Tidepool',1590,1180,1375,'ice','def',''],
 [13,'Kilnback',1620,1510,380,'flame','def',''],[14,'Snowcap',1570,1310,1015,'ice','def',''],[15,'Relay',980,1280,2265,'shock','kill','x.8'],
 [16,'Hourglass',1190,1540,895,'shell','def',''],[17,'Inkjet',940,1400,2054,'toxic','kill','x.8'],[18,'Rivet King',1970,1300,425,'shell','base','s'],
 [19,'Sunspoke',910,1470,884,'rail','kill',''],[20,'Switchback',1020,1330,1780,'shell','base',''],[21,'Glasswing',720,1410,1990,'shell','kill',''],
 [22,'Bellfounder',1720,1540,372,'rocket','base','s x1.2'],[23,'Undertow',1350,1430,985,'ice','def',''],[24,'Jackknife',840,1480,1600,'shell','kill',''],
 [25,'Beacon',1290,1140,1403,'rail','def',''],[26,'Mothlight',770,1460,1765,'shell','kill','h'],[27,'Redoubt',2110,1260,355,'shell','def',''],
 [28,'Geode',1440,1580,637,'rocket','base','x1.3'],[29,'Stampede',1680,1340,740,'shell','base','s'],[30,'Slipstream',800,1220,2440,'shell','kill',''],
 [31,'Marigold',1250,1370,1315,'shell','def',''],[32,'Cathedral',1950,1440,312,'rocket','def','x1.2'],[33,'Pinwheel',960,1310,1930,'shell','kill',''],
 [34,'Locksmith',1250,1480,965,'shell','base','s'],[35,'Iceblink',760,1580,746,'rail','kill',''],[36,'Kettle',1690,1320,845,'flame','def',''],
 [37,'Firecrest',950,1590,1145,'flame','kill',''],[38,'Monolith',1840,1420,260,'shell','base','s'],[39,'Atlas',1670,1460,712,'rocket','def','x1.1'],
 [40,'Needlefish',580,1490,1313,'rail','kill',''],[41,'Carousel',1380,1360,1410,'shock','kill','x.9'],[42,'Anvil',1790,1560,339,'shell','base','s x.7'],
 [43,'Kingfisher',660,1440,1358,'rail','kill',''],[44,'Moonwell',1410,1500,938,'shock','def','x1'],[45,'Rustleaf',1250,1370,1672,'toxic','base','x.8'],
 [46,'Resonator',1390,1590,634,'shock','def','x1.2'],[47,'Tortoise',2290,1190,295,'shell','def',''],[48,'Comet Tail',710,1390,2386,'rocket','base','x1'],
 [49,'Clocksmith',1350,1410,1045,'shell','kill',''],[50,'Starwarden',1650,1590,426,'shell','def','s x.8'],
 // ---- tanks 51-100: unlocked in Valtoria + Ferraxia (Levels 101-297, one every 4 levels), same X = 7,500 balance
 [51,'Verdigris Bell',1900,1422,420,'shock','def','x1'],[52,'Blood Orange',1300,1533,1100,'rocket','base','x1'],[53,'Glacier Step',1800,1333,600,'ice','def',''],
 [54,'Velvet Ant',900,1514,1800,'toxic','kill','x.8'],[55,'Tealwing',700,1333,1650,'rail','kill',''],[56,'Moon Gate',1700,1467,520,'shock','def','x1.2'],
 [57,'Magpie',850,1325,2050,'shell','kill','h'],[58,'Scarab Vault',2050,1275,380,'shell','def','s'],[59,'Brickhouse',2250,1198,330,'shell','def',''],
 [60,'Silver Needle',650,1402,1500,'rail','kill','s'],[61,'Amber Reel',1350,1506,1050,'shock','base','x.9'],[62,'Cobalt Crab',1850,1462,480,'shell','def','s x.8'],
 [63,'Lanternfish',950,1422,1650,'flame','kill',''],[64,'Salt Flats',1350,1292,1400,'shell','base',''],[65,'Amethyst Crown',1500,1282,620,'rail','def','h'],
 [66,'Verdant Fan',1400,1513,900,'toxic','base','x1.2'],[67,'Rose Rivet',1450,1385,950,'shell','base','s'],[68,'Polar Tusk',1500,1400,850,'ice','base','s'],
 [69,'Sidewinder Rail',720,1294,1750,'rail','kill',''],[70,'Night Organ',1750,1473,480,'rocket','def','x1.3'],[71,'Sun Dial',1850,1372,450,'flame','def','s'],
 [72,'Koi Current',850,1358,1950,'ice','kill','h'],[73,'Iron Accordion',1900,1430,400,'shock','def','s x1'],[74,'Blue Hour',800,1283,2250,'shell','kill','s h'],
 [75,'Jade Domino',1450,1522,750,'rocket','base','x1.4'],[76,'Rust Cicada',850,1501,1850,'shock','kill','h x.8'],[77,'Snowshoe',1800,1408,650,'ice','def','x1'],
 [78,'Cinder Kiln',1650,1372,750,'flame','base','s'],[79,'Orchid Blade',680,1388,1500,'rail','kill','h'],[80,'Nautilus',1950,1429,380,'rocket','def','s x1.1'],
 [81,'Red Kite',700,1394,1450,'rail','kill','s'],[82,'Boreal Glass',900,1367,1850,'ice','kill','s h'],[83,'Quarry King',1600,1523,600,'rocket','base','s x1.2'],
 [84,'Chess Rook',1950,1312,420,'shell','def','s h'],[85,'Firefly',950,1338,1900,'flame','kill','h'],[86,'Bronze Compass',1300,1318,800,'rail','base','s'],
 [87,'Black Pearl',800,1267,2300,'shell','kill','s h'],[88,'Coral Fork',2050,1307,480,'toxic','def','x1.3'],[89,'Alpine Cable',1400,1527,800,'shock','base','s x1.2'],
 [90,'Blue Marlin',650,1341,1700,'rail','kill','h'],[91,'Honeycomb',1800,1447,560,'toxic','def','s x1'],[92,'Plum Beetle',1300,1393,1150,'shell','base','s h'],
 [93,'Dune Sail',1000,1398,1750,'rocket','kill','x1.5'],[94,'Mint Circuit',2000,1311,450,'shock','def','s x1.4'],[95,'Red Ox',1550,1472,900,'shell','base','s x.8'],
 [96,'Porcelain Wave',1800,1408,650,'ice','def','s x1'],[97,'Magnetar',850,1487,1700,'shock','kill','s h x1.3'],[98,'Golden Loom',1450,1456,950,'toxic','base','s h x1.3'],
 [99,'Axolotl',900,1469,1850,'toxic','kill','s h x1'],[100,'Eclipse Engine',1050,1188,2200,'flame','kill','s h']];
const TANKS=RAW.map(([no,name,hp,pow,spd,kind,role,ex])=>{const sp=(ex.match(/x([\d.]+)/)||[])[1];
  return{id:'t'+String(no).padStart(2,'0'),no,name,hp,pow,spd,kind,roleKey:role,steel:ex.includes('s'),stealth:ex.includes('h'),splash:sp?+sp:0};});
const TBY={};TANKS.forEach(t=>TBY[t.id]=t);
// progression: tanks 01-04 from the start, then one more every 2 levels (all 50 by level 92)
// 3 free starter tanks; the rest unlock one every 2 levels, then must be BOUGHT (permanent) or rented with a rewarded ad (1 battle)
const STARTERS=['t01','t02','t04'];
// unlock order = weakest special ability first: Tier 1 plain cannon/flame (3,000) · Tier 2 stealth/steel-breaker/ice (5,000)
// · Tier 3 splash/toxic/shock/rockets (8,000) · Tier 4 rail snipers + strongest rockets (12,000)
const ORDER=STARTERS.concat(['t13','t36','t37','t05','t16','t20','t21','t24','t27','t30','t31','t33','t47','t49','t09','t18','t26','t29','t34','t38','t12','t14','t23','t10','t42','t50','t11','t17','t45','t15','t41','t44','t07','t46','t48','t39','t08','t32','t28','t03','t06','t19','t25','t35','t40','t43','t22']);
ORDER.forEach((id,i)=>{const t=TBY[id];t.unlock=i<3?0:(i-2)*2;const j=i-3;t.price=i<3?0:j<12?3000:j<24?5000:j<36?8000:12000;});
// tanks 51-100 (Valtoria + Ferraxia): one every 4 levels from Level 101; Tier 5 = 15,000 coins, Tier 6 = 20,000 coins
const ORDER2=['t59', 't64', 't53', 't57', 't58', 't63', 't67', 't62', 't68', 't71', 't72', 't74', 't77', 't78', 't84', 't85', 't87', 't92', 't95', 't51', 't54', 't55', 't56', 't61', 't66', 't69', 't82', 't96', 't100', 't88', 't52', 't60', 't65', 't73', 't76', 't79', 't81', 't86', 't89', 't90', 't91', 't70', 't75', 't93', 't94', 't80', 't83', 't99', 't97', 't98'];
ORDER2.forEach((id,j)=>{const t=TBY[id];t.unlock=100+j*4;t.price=j<25?15000:20000;});ORDER.push(...ORDER2);
save.owned=Array.from(new Set(STARTERS.concat(save.owned||[])));
const isOwned=t=>save.owned.includes(t.id);
const diaPrice=t=>({3000:50,5000:80,8000:120,12000:200,15000:250,20000:330})[t.price]||0; // 💎 unlock-now price (skips the level requirement)
const NT=TANKS.length;
const isUnlocked=t=>save.cleared>=t.unlock;
const battleImages=new Map();
function battleImage(url){
  if(!url)return null;
  let image=battleImages.get(url);
  if(!image){
    image=new Image();
    image.src=url;
    battleImages.set(url,image);
  }
  return image;
}
function warmBattleArt(tanks,wave){
  const ids=new Set(tanks.map(t=>t.def.id));
  if(wave)for(const type of wave.types)ids.add(type.id);
  battleImages.clear();
  for(const id of ids){
    for(const url of [SPRITES[id].top,SPRITES[id].side,ASSETS['fx_b_'+id],ASSETS['fx_p_'+id]]){
      const image=battleImage(url);
      if(image&&image.decode)image.decode().catch(()=>{});
    }
  }
}

// ---- BALANCE (owner's formula):  X = Speed + 1.5*HP + 3*Power(incl. secondary damage) + 20*shell speed  -> every tank starts at X = 7,500 (+/-10)
//      secondary damage is 20%: rail pierce = Power x1.10 (20% to a 2nd tank, ~half the time); splash = Power x(.85 + .85*.2*min(1,radius/2)); shell speed: shell 10, heavy 11, rail 20, rocket 7.5, flame 8, shock 12, toxic 9, ice 10
//  card stats drive the game directly, so upgrades that raise a stat raise X:
//  speed (tiles/s) = 1.7 + cardSpeed/2590*2.2      HP = cardHP*0.755      DPS = cardPower*0.222
//  shots/s by class: fast 2, normal 2, heavy 1.2, flame 8.3;  damage per shot = DPS * cooldown
const balX=d=>d.spd+1.5*d.hp+3*d.pow;
function derive(d,cls){
  d.gSpd=Math.min(3.2,1.7+d.spd/2590*2.2); // 1.9 .. 3.2 tiles/s: same as before, only the fastest tanks are capped at 3.2
  d.gHP=Math.round(d.hp*.755);d.gDPS=d.pow*.222;
  d.cls=cls||(d.kind==='flame'?'flame':d.spd>=1400?'fast':(d.kind==='rail'||d.kind==='rocket'||d.steel)?'heavy':'normal');
  return d;}
for(const d of TANKS)derive(d);
// the player's own tank with its +Speed/+HP/+Power upgrades (+1% of the card stat per level); weapon class never changes
function upDef(d){return upDefT(d,save.tup[d.id]||{});}
function upDefT(d,u){u=u||{};if(!u.spd&&!u.hp&&!u.pow)return d;
  return derive(Object.assign({},d,{spd:Math.round(d.spd*(1+.01*(u.spd||0))),hp:Math.round(d.hp*(1+.01*(u.hp||0))),pow:Math.round(d.pow*(1+.01*(u.pow||0))),base:d}),d.cls);}
// ================= UPGRADES =================
const BOT_TIER=()=>({rookie:1,veteran:2,elite:3}[save.ai]||1);
const lvOf=(id,k)=>{const u=save.tup[id];return u&&u[k]!=null?u[k]:(UPG[k].base||0);};
const realMatch=()=>G&&G.cfg&&G.cfg.mode!=='sp';
const LV_TIER={rookie:1,veteran:2,elite:3};
const botTier=t=>LV_TIER[t.botLv]||BOT_TIER();
const remoteLv=(t,k)=>{const v=t.tup&&t.tup[k];return v!=null?v:(UPG[k].base||0);};
// every mode (story, Challenge, Wi-Fi): a human only gets the upgrades unlocked on that tank; bots get their level's tier
const capOf=(t,k)=>t.isPlayer?lvOf(t.def.id,k):t.remote?remoteLv(t,k):botTier(t); // holders: calls, mine, invis, star; and airstrike planes
const durMul=t=>t.isPlayer?1+.1*lvOf(t.def.id,'dur'):t.remote?1+.1*remoteLv(t,'dur'):1; // power-up duration
const respawnOf=t=>t.isPlayer?5-.5*lvOf(t.def.id,'resp'):t.remote?5-.5*((t.tup&&t.tup.resp)||0):5;
const UPG={
  spd:{n:'+Speed',max:10,cost:[50,75,100,125,150,175,200,225,250,275],fx:l=>`+${l}% Speed`},
  hp:{n:'+HP',max:10,cost:[50,75,100,125,150,175,200,225,250,275],fx:l=>`+${l}% HP`},
  pow:{n:'+Power',max:10,cost:[50,75,100,125,150,175,200,225,250,275],fx:l=>`+${l}% Power`},
  air:{n:'Airstrike',base:1,max:3,cost:[600,1600],fx:l=>l>=3?'3 planes · both enemies anywhere on the map':l===2?'2 planes · both enemies on screen':'1 plane · 1 enemy on screen'},
  calls:{n:'+Airstrike calls',base:1,max:3,cost:[400,1000],fx:l=>`Carry ${l} airstrike${l>1?'s':''}`},
  mine:{n:'+Mine bomb holder',base:1,max:3,cost:[400,1000],fx:l=>`Carry ${l} mine${l>1?'s':''}`},
  invis:{n:'+Invisibility holder',base:1,max:3,cost:[400,1000],fx:l=>`Carry ${l} invisibility`},
  star:{n:'+Star holder',base:1,max:3,cost:[500,1200],fx:l=>`Hold up to ${l} star${l>1?'s':''}`},
  dur:{n:'+Power-up duration',base:0,max:5,cost:[150,300,500,800,1200],fx:l=>l?`+${10*l}% longer`:'Normal'},
  resp:{n:'+Respawn time',base:0,max:4,cost:[200,400,800,1400],fx:l=>`Respawn in ${5-.5*l}s`},
};
const upIcon=(k,l)=>ASSETS['up_'+(k==='air'?'air'+Math.max(1,Math.min(3,l)):k)];
function weapon(d){
  const cd={fast:.5,normal:.5,heavy:.8,flame:.12}[d.cls]; // max 2 shots per second for any gun (flame is a continuous stream); damage per second unchanged
  const w={dmg:d.gDPS*cd,cd,bs:10,range:40,splash:d.splash||0,steel:!!d.steel,brick:d.pow>=1200?2:1,kind:d.kind};
  if(d.cls==='heavy')w.bs=11;
  if(d.kind==='rail'){w.bs=20;}
  if(d.kind==='rocket'){w.bs=7.5;}
  if(d.kind==='flame'){w.bs=8;w.range=3.6;w.brick=.34;}
  if(d.kind==='shock'){w.bs=12;}
  if(d.kind==='toxic'){w.bs=9;}
  if(d.kind==='ice'){w.bs=10;}
  if(w.splash)w.dmg*=.85; // splash also hits nearby targets
  w.bs*=.7;
  return w;
}
const tankSpeed=d=>d.gSpd;


// ================= WORLD MAP (made-up world for the 100 campaign levels) =================
const WORLD=[
 ['Varnhelm',['Mossbridge','Pinwheel Hollow','Greenhallow','Thistledown','Brambleford','Clovermere','Fernwick','Oakhaven Ford','Willowmarch','Hedgeport']],
 ['Korvessa',['Taffy Bay','Gumdrop Key','Caramello','Sprinkleport','Lollipop Point','Nougatine','Marzipan Cove','Toffeeton','Fudgewater','Bonbon Reef']],
 ['Aurevik',['Sandral','Port Helio','Dunemouth','Saltbrine','Coralis Bay','Shellhaven','Tidecrest','Sunreach','Driftwood Pier','Golden Shoal']],
 ['Drakora',['Icenwick','Glaciera','Snowmantle','Rimeholt','Kaldheim','Frostgate','Polaris Ridge','Winterfold','Hailstead','Cryo Harbor']],
 ['Solmara',['Copperleaf','Rustvale','Maplecrown','Harvestfall','Ashbourne','Amberwood','Cindermoor','Kindlebrook','Pumpkin Ridge','Ochre Pass']],
 ['Nembara',['Violetta','Moonpetal','Plumhaven','Mistwhisper','Orchidea','Velvetton','Dreamspire','Lavendel','Amethyst Bay','Twilight Glen']],
 ['Zarqen',['Citrona','Limewick','Zingtown','Kiwi Crossing','Sourbridge','Jadefield','Pickleport','Greenspark','Fizzwater','Tangleroot']],
 ['Velkrad',['Pearlmouth','Reefhold','Urchin Bay','Anemone Isle','Kelpwick','Seashell Sands','Lagoona','Conchport','Starfish Key','Abyssal Gate']],
 ['Oshikai',['Cloudrest','Windmere','Aeroburg','Nimbus Peak','Featherfall','Galecrest','Zephyr Hold','Stormwatch','Highspire','Skyreach']],
 ['Pyranth',['Emberdusk','Crimson Mesa','Sundown Fort','Twilight Keep','Scarlet Basin','Last Light','Nightfall Gate','Duskmoor','Obsidian Throne','Ironcrown Citadel']],
];
WORLD.push(
 ['Glenmarrow',['Rookfield','Ashgrove','Bellmere','Thornwick','Larkspire','Elderholt','Wrenford','Mossgate','Briarcrest','Kingsmoor']],
 ['Goldmere',['Harvestmoor','Wheatcross','Sunfield','Barleybrook','Haybridge','Millstone','Goldenrod','Cornwall Keep','Grainspire','Crown Meadow']],
 ['Thornvale',['Briarwood','Hollowfen','Deepbough','Ivyreach','Rootmere','Mossdeep','Fernhold','Canopy Rise','Wildtangle','Verdant Throne']],
 ['Sunmarch',['Dunecastle','Sandspire','Mirage Wells','Palmhaven','Scorchfield','Oasis Gate','Cinderdune','Sunbaked Hold','Amber Sands','Sultan Rock']],
 ['Isleguard',['Seawatch','Gullrock','Reefward','Saltmarsh','Tidemoor','Breakwater','Cliffholm','Wavecrest','Isle Bastion','Harbor Crown']],
 ['Frostmere',['Greystone','Slatepeak','Granite Hall','Shalecross','Cobblecrag','Ironpeak','Stonewatch','Cragmoor','Basalt Gate','Silverspire']],
 ['Mystral',['Starbloom','Runefall','Moonveil','Arcane Glade','Wisperwood','Crystal Hollow','Spellmere','Lumen Falls','Halo Keep','Astral Spire']],
 ['Emberfell',['Ashmark','Cinderhold','Magmaw','Scorchpeak','Lavafall','Brimstone','Smoulder Gate','Pyre Rock','Flamecrown','Inferno Keep']],
 ['Amethra',['Violet Pass','Shadowpeak','Duskvale','Nightcrag','Plum Ridge','Gloomhold','Twilight Fang','Umber Gate','Raven Spire','Dread Citadel']],
 ['Crownhold',['Heraldry','Lionsgate','Regal Point','Valor Hill','Banner Rock','Knightsreach','Throneward','High Bastion','Royal Ascent','Valtoria Crown']],
 ['Greenhaze',['Smogfield','Pipeworks','Chimney Row','Coalbank','Ventmouth','Sludgewater','Tarpit','Ironmoss','Gasworks','Refinery Nine']],
 ['Rustcanyon',['Rivetgorge','Oxide Mesa','Scrapcliff','Copper Rift','Rustwater','Boltcrag','Gearfall','Slag Bluff','Cog Canyon','Foundry Rim']],
 ['Verdigris',['Pistonvale','Steamhill','Bellows','Valvehold','Pressure Flats','Turbine Field','Boilerton','Crankshaft','Exhaust Ridge','Steamforge']],
 ['Cryoforge',['Coldsteel','Icemill','Frostworks','Chillgate','Frozen Rig','Glacial Plant','Snowstack','Rime Foundry','Hailworks','Polar Forge']],
 ['Bridgeport',['Girder Bay','Span Point','Cablestay','Trestle Isle','Rivet Strait','Pier Nine','Dockside','Crane Harbor','Suspension Key','Steel Arch']],
 ['Oilreach',['Derrick Point','Wellhead','Pumpjack','Crude Isle','Rigwatch','Pipeline Bay','Drill Shoal','Tanker Reach','Flare Stack','Black Gold']],
 ['Ashgrey',['Cinder Flats','Soot Hill','Smokestack','Ash Quarry','Grimeworks','Charcoal Pit','Dustbowl','Furnace Row','Clinker Hill','Ashen Works']],
 ['Scarlethaze',['Redsmelt','Rubycoke','Crimson Mill','Ember Yard','Hotplate','Glowworks','Scarlet Forge','Kiln Valley','Searing Flats','Red Crucible']],
 ['Vulkhan',['Lava Mill','Magma Works','Caldera Gate','Pyroclast','Obsidian Pit','Sulfur Springs','Firebreak','Ember Crown','Volcan Forge','Mount Vulkhan']],
 ['Ironheart',['Steelgate','Anvil Square','Hammerfall','Molten Core','Crucible Hall','Forge Throne','Iron Bastion','Titan Works','Overseer Tower','Ferraxia Core']]);
const cityOf=L=>WORLD[Math.floor((L-1)/10)][1][(L-1)%10];
const regionOf=L=>WORLD[Math.floor((L-1)/10)][0];
// ================= THEMES (bright) =================
const THEMES=[
 {n:'Meadow',g:'#8be36b',g2:'#7fd760',b:'#ff7a45',b2:'#e85d2a',m:'#ffd8b8',s:'#c9d4e6',w:'#38bdf8',w2:'#7dd3fc',u:'#16a34a',u2:'#22c55e'},
 {n:'Candy',g:'#ffc6e5',g2:'#ffb6dc',b:'#a855f7',b2:'#8b3fe0',m:'#f3e8ff',s:'#d1d9e8',w:'#22d3ee',w2:'#a5f3fc',u:'#ec4899',u2:'#f472b6'},
 {n:'Beach',g:'#ffe38f',g2:'#ffd970',b:'#ff8c42',b2:'#e86f22',m:'#fff1c9',s:'#cfd8e3',w:'#0ea5e9',w2:'#67e8f9',u:'#22c55e',u2:'#4ade80'},
 {n:'Frost',g:'#dff7ff',g2:'#cdefff',b:'#3b82f6',b2:'#2563eb',m:'#e0edff',s:'#a8b5c8',w:'#06b6d4',w2:'#a5f3fc',u:'#10b981',u2:'#34d399'},
 {n:'Autumn',g:'#ffbf5e',g2:'#ffb245',b:'#a16207',b2:'#854d0e',m:'#ffd7a8',s:'#cfd5de',w:'#38bdf8',w2:'#bae6fd',u:'#ea580c',u2:'#f97316'},
 {n:'Lavender',g:'#dcc8ff',g2:'#d0b8ff',b:'#f97316',b2:'#ea580c',m:'#ffe4cc',s:'#cbd5e1',w:'#22d3ee',w2:'#a5f3fc',u:'#65a30d',u2:'#84cc16'},
 {n:'Lime',g:'#d4f75a',g2:'#c8f03f',b:'#7c3aed',b2:'#6d28d9',m:'#ede4ff',s:'#cbd5e1',w:'#06b6d4',w2:'#67e8f9',u:'#15803d',u2:'#16a34a'},
 {n:'Coral',g:'#ffaf9e',g2:'#ffa08c',b:'#facc15',b2:'#eab308',m:'#fff7c2',s:'#d6dde8',w:'#0284c7',w2:'#7dd3fc',u:'#059669',u2:'#10b981'},
 {n:'Sky',g:'#a8ecff',g2:'#95e5ff',b:'#f59e0b',b2:'#d97706',m:'#fff1d6',s:'#c4cdda',w:'#4f46e5',w2:'#a5b4fc',u:'#059669',u2:'#34d399'},
 {n:'Sunset',g:'#ffd77a',g2:'#ffcd5c',b:'#c026d3',b2:'#a21caf',m:'#fae8ff',s:'#cdd5e0',w:'#118ab2',w2:'#7fd6f0',u:'#06a77d',u2:'#06d6a0'},
];

// ================= MAPS =================
const MP_MAPS=[
['Crossroads',[
'.............','.BB.BB.BB.B..','.BB.BB.BB.B..','.....S.......','.BB.....BBB..','....BBB......','....BSB..SS..',
'....BSB..SS..','....BBB......','.BB.....BBB..','.....S.......','.BB.BB.BB.B..','.BB.BB.BB.B..','.............']],
['River Run',[
'.............','..BB...W.....','..BB...W..BB.','.......W..BB.','..SS...W.....','.......B..G..','....BB.B..GG.',
'....BB.B..GG.','.......B..G..','..SS...W.....','.......W..BB.','..BB...W..BB.','..BB...W.....','.............']],
['Jungle',[
'...GGG...GGG.','.B.GGG.B.GGG.','.B.....B.....','...BBB...SS..','GG.....GG....','GG.B.G.GG.B..','...B.GGG..B.G',
'...B.GGG..B.G','GG.B.G.GG.B..','GG.....GG....','...BBB...SS..','.B.....B.....','.B.GGG.B.GGG.','...GGG...GGG.']],
['Steel Maze',[
'.............','.SS.BBB.SS...','.S....B...S..','...SS.B.S.S..','.B..S...S....','.B..S.BBBB.S.','....S.B..B.S.',
'....S.B..B...','.B..S.BBBB.S.','.B..S...S....','...SS.B.S.S..','.S....B...S..','.SS.BBB.SS...','.............']],
['Islands',[
'.............','....W..BB....','....W..BB.WW.','.......BB.WW.','.BB..WW......','.BB..WW..BBB.','.....WW..BSB.',
'.....WW..BSB.','.BB..WW..BBB.','.BB..WW......','.......BB.WW.','....W..BB.WW.','....W..BB....','.............']],
['Fortress',[
'.............','..BBBBB...S..','..B...B...S..','..B.G.B......','..B...BB.BB..','.....SS......','.BB..S..BBB..',
'.BB..S..BBB..','.....SS......','..B...BB.BB..','..B.G.B......','..B...B...S..','..BBBBB...S..','.............']],
['Zigzag',[
'.............','.BBB....BBB..','...BB....BB..','....BB....B..','.....BB......','..S...BB..SS.','..S....BB....',
'..S....BB....','..S...BB..SS.','.....BB......','....BB....B..','...BB....BB..','.BBB....BBB..','.............']],
['Open Field',[
'.............','.....G.......','..B......B...','.......S.....','....GG.......','.........BB..','..B..B.......',
'..B..B.......','.........BB..','....GG.......','.......S.....','..B......B...','.....G.......','.............']],
['Checkers',[
'.............','.B.S.B.S.B.S.','.............','.S.B.S.B.S.B.','.............','.B.S.B.S.B.S.','.............',
'.............','.B.S.B.S.B.S.','.............','.S.B.S.B.S.B.','.............','.B.S.B.S.B.S.','.............']],
['Twin Lakes',[
'.............','..GG....BB...','..GG.WWWBB...','.....WWW.....','.BB..WWW..S..','.BB.......S..','.....BBGG....',
'.....BBGG....','.BB.......S..','.BB..WWW..S..','.....WWW.....','..GG.WWWBB...','..GG....BB...','.............']],
// ---- 20 more arenas (Dec 2026)
['Canyon',[
'.............','.SSS....SSS..','.....BB......','.B...BB...B..','.B.SSSSSS.B..','.B........B..','...GG...GG...','...GG...GG...','.B........B..','.B.SSSSSS.B..','.B...BB...B..','.....BB......','.SSS....SSS..','.............']],
['Crossfire',[
'.............','.B.B.B.B.B.B.','.............','..S.......S..','..S.BBBBB.S..','..S.B...B....','....B.G.B....','....B.G.B....','..S.B...B....','..S.BBBBB.S..','..S.......S..','.............','.B.B.B.B.B.B.','.............']],
['Delta',[
'.............','..WW....WW...','..WW.BB.WW...','.....BB......','.BB.......WW.','.BB..SS...WW.','.....SS......','.....SS......','.BB..SS...WW.','.BB.......WW.','.....BB......','..WW.BB.WW...','..WW....WW...','.............']],
['Forest Run',[
'..GGG...GGG..','..GGG.B.GGG..','......B......','.GG.BBBBB.GG.','.GG.......GG.','....GG.GG....','.B..GG.GG..B.','.B..GG.GG..B.','....GG.GG....','.GG.......GG.','.GG.BBBBB.GG.','......B......','..GGG.B.GGG..','..GGG...GGG..']],
['Bunkers',[
'.............','.BBB..BBB....','.B.B..B.B..S.','...........S.','..BBB..BBB...','..B.B..B.B...','.............','.............','..B.B..B.B...','..BBB..BBB...','...........S.','.B.B..B.B..S.','.BBB..BBB....','.............']],
['Moat',[
'.............','....WWWWW....','....W...W....','..B.W.S.W.B..','..B.......B..','..B.BBBBB.B..','.............','.............','..B.BBBBB.B..','..B.......B..','..B.W.S.W.B..','....W...W....','....WWWWW....','.............']],
['Pillars',[
'.............','..S..S..S..S.','.............','.B..B..B..B..','.............','..S..S..S..S.','.............','.............','..S..S..S..S.','.............','.B..B..B..B..','.............','..S..S..S..S.','.............']],
['Labyrinth',[
'.............','.BBBBB.BBBBB.','.B.........B.','.B.BBB.BBB.B.','.....B.B.....','.SSS.B.B.SSS.','.............','.............','.SSS.B.B.SSS.','.....B.B.....','.B.BBB.BBB.B.','.B.........B.','.BBBBB.BBBBB.','.............']],
['Oasis',[
'.............','.GG.......GG.','.GG..WWW..GG.','....WWWWW....','..B.WWWWW.B..','..B..WWW..B..','.............','.............','..B..WWW..B..','..B.WWWWW.B..','....WWWWW....','.GG..WWW..GG.','.GG.......GG.','.............']],
['Railway',[
'.............','.SSSSSS.SSSS.','.............','.BBBBBB.BBBB.','.............','.GGGGGG.GGGG.','.............','.............','.GGGGGG.GGGG.','.............','.BBBBBB.BBBB.','.............','.SSSSSS.SSSS.','.............']],
['Swamp',[
'...WW...WW...','.G.WW.G.WW.G.','.G....G....G.','...BB...BB...','.W.BB.W.BB.W.','.W....W....W.','.....GGG.....','.....GGG.....','.W....W....W.','.W.BB.W.BB.W.','...BB...BB...','.G....G....G.','.G.WW.G.WW.G.','...WW...WW...']],
['Citadel',[
'.............','.......BBBB..','.......B..B..','..SS...B..B..','..SS.......S.','......BBB..S.','......B......','......B......','......BBB..S.','..SS.......S.','..SS...B..B..','.......B..B..','.......BBBB..','.............']],
['Spiral',[
'.............','.BBBBBBBB....','........B....','.SSSSS..B.BB.','.S...S..B..B.','.S.B.S.....B.','...B....BBBB.','...B....BBBB.','.S.B.S.....B.','.S...S..B..B.','.SSSSS..B.BB.','........B....','.BBBBBBBB....','.............']],
['Archipelago',[
'.............','.WW...WW...W.','.WW.B.WW.B.W.','.....B...B...','...WW...WW...','.B.WW.B.WW.B.','.............','.............','.B.WW.B.WW.B.','...WW...WW...','.....B...B...','.WW.B.WW.B.W.','.WW...WW...W.','.............']],
['Gauntlet',[
'.............','.SSSSSSSSSS..','.............','..BB..BB..BB.','..BB..BB..BB.','.............','.GG..GG..GG..','.GG..GG..GG..','.............','..BB..BB..BB.','..BB..BB..BB.','.............','.SSSSSSSSSS..','.............']],
['Fork',[
'.............','......B......','.....BBB.....','.B..BB.BB..B.','.B.BB...BB.B.','...B.....B...','.............','.............','...B.....B...','.B.BB...BB.B.','.B..BB.BB..B.','.....BBB.....','......B......','.............']],
['Hedgerow',[
'.............','.GGGGG.GGGGG.','.............','..BBB.S.BBB..','.............','.GGGGG.GGGGG.','.............','.............','.GGGGG.GGGGG.','.............','..BBB.S.BBB..','.............','.GGGGG.GGGGG.','.............']],
['Quarry',[
'.............','..SS..BB..SS.','..SS..BB..SS.','.............','.BB..SS..BB..','.BB..SS..BB..','.............','.............','.BB..SS..BB..','.BB..SS..BB..','.............','..SS..BB..SS.','..SS..BB..SS.','.............']],
['Twin Towers',[
'.............','..BBB...BBB..','..BSB...BSB..','..BBB...BBB..','.............','....GG.GG....','....GG.GG....','....GG.GG....','....GG.GG....','.............','..BBB...BBB..','..BSB...BSB..','..BBB...BBB..','.............']],
['Last Stand',[
'.............','.S.S.S.......','.......BB.WW.','.B.B...BB.WW.','.B.B.........','.......SS.GG.','.......SS.GG.','.......SS.GG.','.......SS.GG.','.B.B.........','.B.B...BB.WW.','.......BB.WW.','.S.S.S.......','.............']],
];
const CH={'.':E,'B':BR,'S':ST,'W':WA,'G':BU};

function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

function blankMap(){return{g:new Uint8Array(COLS*ROWS),h:new Uint8Array(COLS*ROWS)};}
const idx=(c,r)=>r*COLS+c;
const terrainSection=8;
const sectionColumns=Math.ceil(COLS/terrainSection);
function markTerrain(m,c,r){
  if(!m.changedSections)return;
  // Include neighbouring tile outlines and the shadow extending past their edges.
  for(let y=Math.max(0,r-2);y<=Math.min(ROWS-1,r+2);y+=1){
    for(let x=Math.max(0,c-2);x<=Math.min(COLS-1,c+2);x+=1){
      m.changedSections.add(Math.floor(y/terrainSection)*sectionColumns+Math.floor(x/terrainSection));
    }
  }
}
function setT(m,c,r,v){if(c<0||r<0||c>=COLS||r>=ROWS)return;markTerrain(m,c,r);m.g[idx(c,r)]=v;m.h[idx(c,r)]=v===BR||v===ST?2:0;}
function mirror(m){for(let r=0;r<ROWS;r++)for(let c=0;c<HALF;c++)setT(m,COLS-1-c,r,m.g[idx(c,r)]);}
function finishMap(m){
  // spawns clear
  for(const [sc,sr] of [[1,1],[1,19]])for(let r=sr-1;r<=sr+1;r++)for(let c=0;c<=4;c++)setT(m,c,r,E);
  for(let r=9;r<=11;r++)for(let c=8;c<=10;c++)setT(m,c,r,E);
  mirror(m); // bases are not on the map yet: they appear when revealed
}
function reachable(m){ // can the blue spawns reach the red spawns and the back zones (bricks passable)?
  const seen=new Uint8Array(COLS*ROWS);const q=[[1,1],[1,19]];q.forEach(([c,r])=>seen[idx(c,r)]=1);
  while(q.length){const [c,r]=q.shift();
    for(let d=0;d<4;d++){const nc=c+DX[d],nr=r+DY[d];if(nc<0||nr<0||nc>=COLS||nr>=ROWS)continue;const i=idx(nc,nr);if(seen[i])continue;const v=m.g[i];
      if(v===ST||v===WA||v===BASE||v===SH)continue;seen[i]=1;q.push([nc,nr]);}}
  return seen[idx(1,19)]&&seen[idx(COLS-2,1)]&&seen[idx(COLS-2,19)]&&seen[idx(COLS-10,10)];
}
function buildMP(i){
  const m=blankMap();const rows=MP_MAPS[i][1];
  for(let r=0;r<ROWS;r++)for(let c=0;c<=HALF;c++)setT(m,c,r,CH[rows[Math.min(13,Math.floor(r/1.5))][Math.min(12,Math.floor(c*13/(HALF+1)))]]||E);
  finishMap(m);m.theme=THEMES[i%THEMES.length];m.name=MP_MAPS[i][0];return m;
}
function buildSP(L){
  for(let attempt=0;attempt<40;attempt++){
    const R=rng(L*7919+attempt*104729+13);const m=blankMap();
    const k=Math.min(1,(L-1)/70);
    const n=Math.round((10+Math.floor(k*10)+Math.floor(R()*5))*3.3);
    const style=(L*3)%7;
    for(let p=0;p<n;p++){
      const t=R();let c=4+Math.floor(R()*(HALF-4)),r=Math.floor(R()*ROWS);
      if(t<.34){const w=1+Math.floor(R()*2),h=1+Math.floor(R()*2);for(let y=0;y<h;y++)for(let x=0;x<w;x++)setT(m,c+x,r+y,BR);}
      else if(t<.52){const len=2+Math.floor(R()*4);const hz=R()<.5;for(let s=0;s<len;s++)setT(m,c+(hz?s:0),r+(hz?0:s),BR);}
      else if(t<.52+.12+k*.14){const len=1+Math.floor(R()*2);const hz=R()<.5;for(let s=0;s<len;s++)setT(m,c+(hz?s:0),r+(hz?0:s),ST);}
      else if(t<.84+ (style===2?.04:0)){if(style%2===0){const w=1+Math.floor(R()*2),h=1+Math.floor(R()*3);for(let y=0;y<h;y++)for(let x=0;x<w;x++)setT(m,c+x,r+y,WA);}else{for(let y=0;y<2;y++)for(let x=0;x<2;x++)setT(m,c+x,r+y,BR);}}
      else{const w=2+Math.floor(R()*2),h=1+Math.floor(R()*2);for(let y=0;y<h;y++)for(let x=0;x<w;x++)setT(m,c+x,r+y,BU);}
    }
    // a few bits in the home zone (not on base/ring)
    for(let p=0;p<5+Math.floor(k*4);p++){const c=Math.floor(R()*4),r=R()<.5?3+Math.floor(R()*4):14+Math.floor(R()*4);setT(m,c,r,R()<.7?BR:BU);}
    // keep col 12 mostly open so halves join nicely
    for(let r=0;r<ROWS;r++)for(const c of [HALF-1,HALF])if(m.g[idx(c,r)]===WA&&R()<.5)setT(m,c,r,E);
    finishMap(m);
    if(reachable(m)){m.theme=THEMES[(L-1)%THEMES.length];m.name=cityOf(L);return m;}
  }
  const m=buildMP(7);m.theme=THEMES[(L-1)%THEMES.length];return m;
}

// ================= CANVAS =================
const cv=$('game'),ctx=cv.getContext('2d');
let W=0,H=0,DPR=1,T=32;
// Layout: map is shown rotated (your base at the bottom), camera follows the player, square view of VT x VT tiles
let AIRB={x:0,y:0,r:28},MINEB={x:0,y:0,r:28},INVB={x:0,y:0,r:26},JR=80,VX=0,VY=0,VW=300,VT=7,camU=7,camV=19,portrait=false,JOY={x:0,y:0},FIRE={x:0,y:0,r:40};
let SAFE_T=null,CMPL=false,MMR={x:0,y:0,w:0,h:0};
let SAFE_LR=null;function safeLR(){if(SAFE_LR===null){const d=document.createElement('div');d.style.cssText='position:fixed;top:0;height:0;padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)';document.body.appendChild(d);const cs=getComputedStyle(d);SAFE_LR=[parseFloat(cs.paddingLeft)||0,parseFloat(cs.paddingRight)||0];d.remove();}return SAFE_LR;}
function safeTop(){if(SAFE_T===null){const d=document.createElement('div');d.style.cssText='position:fixed;top:0;height:0;padding-top:env(safe-area-inset-top)';document.body.appendChild(d);const v=parseFloat(getComputedStyle(d).paddingTop)||0;d.remove();if(!v)return 0;SAFE_T=v;}return SAFE_T;}
let lowGraphics=false;
let sampleMs=0,sampleFrames=0,slowWindows=0;
function trackFrame(ms){
  if(!G||G.paused||G.over||document.hidden||ms>250){
    sampleMs=0;sampleFrames=0;slowWindows=0;return;
  }
  if(lowGraphics)return;
  sampleMs+=ms;sampleFrames++;
  if(sampleMs<1000)return;
  slowWindows=sampleMs/sampleFrames>23?slowWindows+1:0;
  sampleMs=0;sampleFrames=0;
  if(slowWindows>=3){
    lowGraphics=true;
    resize();
  }
}
function resize(){
  DPR=Math.min(window.devicePixelRatio||1,lowGraphics?1.5:2.5);W=innerWidth;H=innerHeight;
  cv.width=W*DPR;cv.height=H*DPR;cv.style.width=W+'px';cv.style.height=H+'px';
  portrait=H>W;CMPL=false;SAFE_LR=null;SAFE_T=null;const hud=$('hud'),pb=$('pauseBtn');
  // split screen / small window = not enough room for battlefield + scoreboard + controls: hide the scoreboard, give the room to the battle
  const compact=false; // (small-window layout switched off)
  document.body.classList.toggle('compact',compact);
  if(portrait){ // battlefield on top (nothing covers it); scoreboard + player icons + pause just under it; controls below that
    const top=safeTop()+4,HUDH=compact?36:66;VW=Math.floor(Math.min(W,(H-top-HUDH)*.6));VX=Math.floor((W-VW)/2);VY=top; // full width: no side margins
    hud.style.top=(VY+VW+4)+'px';pb.style.top=(VY+VW+6)+'px';
    const ctop=VY+VW+HUDH+6,cy=ctop+(H-ctop)*.5;JR=Math.min(80,W*.2);JOY={x:Math.max(JR+16,W*.26),y:cy};FIRE={x:W*.8,y:cy,r:Math.min(44,W*.11)};GTOP=ctop;placeGroup();}
  else if(compact){ // small landscape window (split screen): battlefield as big as the window, controls float over its corners
    hud.style.top='';pb.style.top='';CMPL=true;
    VW=Math.min(H,W);VX=Math.floor((W-VW)/2);VY=Math.floor((H-VW)/2);
    JR=Math.min(54,W*.13);JOY={x:JR+10,y:H-JR-10};FIRE={x:W-42,y:H-42,r:Math.min(34,W*.08)};ringButtons(0,H-6,W-6);}
  else{ // landscape: battle area runs the full screen height; left side = joystick, right side = FIRE + power-ups
    hud.style.top='';pb.style.top='';
    VW=Math.floor(Math.min(H,W-2*Math.max(130,W*.17)));VX=Math.floor((W-VW)/2);VY=Math.floor((H-VW)/2);
    const side=VX;JR=Math.min(78,Math.max(56,side*.34));JOY={x:Math.max(JR+12+safeLR()[0],side/2),y:Math.min(H-JR-12,H*.64)};FIRE={x:W-Math.max(60,side/2),y:0,r:Math.min(44,Math.max(36,side*.18))};JOY.y=Math.min(H-JR-12,H*.64);placeGroup();fitJoy();}
  setViewTiles();
}
// landscape: keep the joystick below the scoreboard (never under the player icons)
function placeHudR(){const r=$('hudR');if(!r||portrait)return;
  const left=Math.max(VX+VW+8,MMR.x+MMR.w+8),top=8;r.style.left=left+'px';r.style.top=top+'px';const w=W-left-8-safeLR()[1];r.style.width=w+'px';r.style.transform='';r.style.transformOrigin='top center';
  const need=Math.max(...[...r.children].map(c=>c.scrollWidth));if(need>w)r.style.transform='scale('+(w/need).toFixed(3)+')';}
// landscape: the whole FIRE + power-up group is centred in the right panel, its middle level with the joystick's middle
let GTOP=0;
function placeGroup(){if(CMPL)return;const r=FIRE.r,br=r*.5,d=r*2.13,pl=portrait?JOY.x+JR+8:VX+VW,side=W-pl;
  FIRE.x=Math.min(W-r-10-safeLR()[1],pl+side/2-(r-d-br)/2);FIRE.y=Math.min(H-r-10,JOY.y-(r-d-br)/2);ringButtons(portrait?GTOP:VY,H-6,W-6-safeLR()[1],pl+6);}
function fitJoy(){placeHudR();if(portrait||!JOY)return;const h=$('hud');if(!h||getComputedStyle(h).display==='none')return;
  const hb=h.getBoundingClientRect().bottom;if(!hb)return;const room=H-hb-8;
  JR=Math.max(42,Math.min(JR,(room-12)/2));JOY.y=Math.max(hb+JR+6,Math.min(H-JR-10,JOY.y));placeGroup();}
// the three power-up buttons sit on an arc around FIRE (left, up-left, up), kept inside the controls area
function ringButtons(top,bottom,right,left){
  const br=FIRE.r*.5,d=FIRE.r*2.13; // equal gaps: FIRE<->each button and button<->button (gap = .63 x FIRE radius)
  const at=a=>({x:FIRE.x+Math.cos(a)*d,y:FIRE.y+Math.sin(a)*d,r:br});
  MINEB=at(Math.PI);INVB=at(Math.PI*1.25);AIRB=at(Math.PI*1.5);
  for(const b of [MINEB,INVB,AIRB]){b.y=Math.max(top+br,Math.min(bottom-br,b.y));b.x=Math.min(right-br,b.x);if(left)b.x=Math.max(left+br,b.x);}
}
function setViewTiles(){VT=9; // same 9x9 view for every tank (rail no longer sees further)
const nT=VW/VT;if(nT!==T){T=nT;if(G)G.dirty=1;}}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,200));
if(window.visualViewport)visualViewport.addEventListener('resize',resize);
setInterval(()=>{if(innerWidth!==W||innerHeight!==H)resize();},500); // some phones don't send resize when entering split screen

// ================= AUDIO =================
let AC=null;
function audioInit(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(AC&&AC.state!=='running')AC.resume();loadClips();}
// ---- MUSIC: Garage/Upgrades = Industrial Cinematic, World map = Crossing the Chasm, Battle = genzbeats
const MUSIC={garage:'music/garage.mp3',map:'music/map.mp3',battle:'music/battle.mp3'},MVOL={garage:.45,map:.45,battle:.16}; // battle music sits low so power-ups, shots and explosions stay clear
let musicEl=null,musicKey=null,musicWant=null;
function fadeAudio(el,to,ms,done){const from=el.volume,t0=performance.now();const step=()=>{const k=Math.min(1,(performance.now()-t0)/ms);el.volume=Math.max(0,Math.min(1,from+(to-from)*k));if(k<1)requestAnimationFrame(step);else if(done)done();};step();}
function playMusic(k){
  if(k)musicWant=k;k=musicWant;if(!k)return;
  if(save.music===false||document.hidden){if(musicEl){const o=musicEl;fadeAudio(o,0,300,()=>o.pause());}return;}
  if(musicKey===k&&musicEl){if(musicEl.paused){musicEl.play().catch(()=>{});fadeAudio(musicEl,MVOL[k],600);}return;}
  if(musicEl){const o=musicEl;fadeAudio(o,0,500,()=>{o.pause();o.src='';});}
  const a=new Audio(MUSIC[k]);a.loop=true;a.volume=0;musicEl=a;musicKey=k;a.play().then(()=>fadeAudio(a,MVOL[k],900)).catch(()=>{});
}
addEventListener('pointerdown',()=>{if(musicEl&&musicEl.paused&&save.music!==false&&!document.hidden)playMusic();}); // browsers only start audio after a tap
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(musicEl)musicEl.pause();}else playMusic();});
// INCOMING!!! warning: first 3 seconds of the tactical-nuke clip (falls back to the synth siren)
const CLIPS={incoming:new Audio('music/incoming.mp3'),rollout:new Audio('music/roundstart.mp3'),reveal:new Audio('music/v_reveal.mp3'),win:new Audio('music/v_win.mp3'),attack:new Audio('music/v_attack.mp3'),lose:new Audio('music/v_lose.mp3'),timelose:new Audio('music/v_timelose.mp3'),champion:new Audio('music/v_champion.mp3'),champion2:new Audio('music/v_champion2.mp3'),champion3:new Audio('music/v_champion3.mp3'),oneminute:new Audio('music/v_oneminute.mp3'),victory:new Audio('music/v_victory.mp3')}; // <audio> fallback uses the real files (data: audio can be blocked by the page's security policy)for(const k in CLIPS)CLIPS[k].preload='auto';
// clips are also decoded into WebAudio: an <audio> element started from game code (not from a tap) is blocked on phones,
// but the WebAudio context, once unlocked by a tap, can play any time (bot airstrikes, end of the intro, ...)
const CLIPBUF={},CLIPURL={incoming:ASSETS.clip_incoming,rollout:ASSETS.clip_rollout,reveal:ASSETS.clip_reveal,win:ASSETS.clip_win,attack:ASSETS.clip_attack,lose:ASSETS.clip_lose,timelose:ASSETS.clip_timelose,champion:ASSETS.clip_champion,champion2:ASSETS.clip_champion2,champion3:ASSETS.clip_champion3,oneminute:ASSETS.clip_oneminute,victory:ASSETS.clip_victory};
function loadClips(){if(!AC)return;for(const k in CLIPURL){if(CLIPBUF[k])continue;CLIPBUF[k]=1;
  fetch(CLIPURL[k]).then(response=>{
    if(!response.ok)throw Error('Audio unavailable');
    return response.arrayBuffer();
  }).then(bytes=>AC.decodeAudioData(bytes)).then(buf=>{CLIPBUF[k]=buf;}).catch(()=>{delete CLIPBUF[k];});
}}
let clipsPrimed=false;
addEventListener('pointerdown',()=>{if(clipsPrimed)return;clipsPrimed=true;for(const k in CLIPS){const a=CLIPS[k];a.muted=true;const pr=a.play();if(pr)pr.then(()=>{a.pause();a.currentTime=0;a.muted=false;}).catch(()=>{a.muted=false;});}},{capture:true});
function playClip(k,fallback){if(!save.sound)return;
  if(AC&&CLIPBUF[k]&&CLIPBUF[k].duration){if(AC.state!=='running')AC.resume();const src=AC.createBufferSource(),g=AC.createGain();g.gain.value=1;src.buffer=CLIPBUF[k];src.connect(g);g.connect(AC.destination);src.start();return;}
  const a=CLIPS[k];try{a.currentTime=0;a.volume=1;const pr=a.play();if(pr&&fallback)pr.catch(()=>sfx(fallback));}catch(e){if(fallback)sfx(fallback);}}
function playIncoming(){playClip('incoming','siren');}
// tiny synth: tone(wave, from Hz, to Hz, volume, duration, delay) and noise(volume, duration, delay, filter Hz)
function tone(w,f0,f1,v,d,dl){const t=AC.currentTime+(dl||0);const o=AC.createOscillator(),g=AC.createGain();o.type=w;o.connect(g);g.connect(AC.destination);
  o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+d);o.start(t);o.stop(t+d+.03);}

// ---- metallic "clank" for menu buttons (everything outside the battlefield)
function uiClank(){if(save.sound===false)return;audioInit();if(!AC)return;
  const f=820*(.97+Math.random()*.06);
  [[1,.06,.22],[1.52,.045,.16],[2.37,.035,.11],[3.11,.025,.08],[4.2,.015,.05]].forEach(([r,v,d])=>tone('sine',f*r,f*r*.995,v,d)); // inharmonic partials = struck metal
  tone('triangle',190,120,.05,.05);noise(.05,.025,0,7000);} // body thud + strike transient
function uiTarget(el){for(;el&&el!==document.body;el=el.parentElement){
  if(el.id==='pauseBtn')return null; // battlefield controls keep their own sounds
  if(el.tagName==='BUTTON'||el.tagName==='SELECT'||el.tagName==='LABEL'||el.onclick||el.getAttribute('role')==='button'||(el.tagName==='INPUT'&&/checkbox|radio/.test(el.type)))return el;}return null;}
addEventListener('click',e=>{const el=uiTarget(e.target);if(!el||el.disabled)return;if(!el.closest('.screen,.overlay,.modal'))return;uiClank();},true);
let NOISE=null;
function noise(v,d,dl,fq){const t=AC.currentTime+(dl||0);if(!NOISE){NOISE=AC.createBuffer(1,AC.sampleRate*.5,AC.sampleRate);const a=NOISE.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}
  const src=AC.createBufferSource();src.buffer=NOISE;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=fq||1200;const g=AC.createGain();src.connect(f);f.connect(g);g.connect(AC.destination);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);src.start(t);src.stop(t+d+.02);}
// ---- shot sounds: every tank's shell has its own voice; bigger shell = deeper sound, charged release = heavier blast
const SHOT_SZ={};
function shellSize(tid){ // ~0.7 (tiny bullet) .. ~1.6 (huge shell), from the shell art's size and the gun class
  if(SHOT_SZ[tid])return SHOT_SZ[tid];const d=TBY[tid];if(!d)return 1;
  const im=battleImage(ASSETS['fx_b_'+tid]);const ok=im&&im.complete&&im.naturalWidth>0;
  const hf=(d.kind==='rocket'||d.kind==='rail')?1.15:.95,ratio=ok?im.naturalWidth/im.naturalHeight:.39;
  let sz=Math.sqrt(hf*hf*ratio/(.95*.95*.39))*({fast:.8,normal:1,heavy:1.3,flame:1}[d.cls]||1);
  sz=Math.max(.65,Math.min(1.7,sz));if(ok)SHOT_SZ[tid]=sz;return sz;}
function shotVol(x,y,mine){if(mine)return 1;const p=G&&G.player;if(!p)return .5;const d=Math.hypot(x-p.x,y-p.y);return d>10?0:.55*(1-d/10);}
function shotSfx(tid,kind,c,x,y,mine){
  if(!save.sound||!AC)return;const v=shotVol(x,y,mine);if(v<.04)return;
  const sz=shellSize(tid)*(c>0?1+.5*c:1),p=Math.pow(1/sz,1.4); // p: pitch multiplier, lower for big shells
  const now=AC.currentTime;if(!mine&&!c){shotSfx.n=(shotSfx.t>now-.05)?(shotSfx.n||0)+1:0;shotSfx.t=now;if(shotSfx.n>2)return;} // don't let a crowd of bots machine-gun the speakers
  const a=1.5*v*Math.min(1.3,.75+.35*sz); // big guns are a bit louder too
  switch(kind){
    case 'rocket':noise(.09*a,.24,0,1100*p);tone('sawtooth',160*p,460*p,.035*a,.2);tone('sine',90*p,45*p,.07*a,.16);break;
    case 'rail':tone('sawtooth',1900*p,260*p,.05*a,.13);tone('sine',3400*p,700*p,.03*a,.11);noise(.04*a,.06,0,5000);break;
    case 'shock':for(let i=0;i<3;i++)tone('square',(700+Math.random()*700)*p,(300+Math.random()*300)*p,.035*a,.035,i*.03);noise(.05*a,.09,0,4000*p);break;
    case 'ice':tone('triangle',1500*p,2300*p,.04*a,.08);tone('sine',2500*p,1700*p,.03*a,.12,.02);noise(.03*a,.06,0,6000);break;
    case 'toxic':tone('sine',260*p,680*p,.05*a,.09);tone('sine',520*p,220*p,.04*a,.1,.05);noise(.03*a,.08,0,900*p);break;
    case 'flame':noise(.06*a,.14,0,2600*p);tone('sawtooth',110*p,80*p,.02*a,.12);break;
    default:noise(.10*a,.1,0,2000*p);tone('square',250*p,85*p,.05*a,.08);tone('sine',125*p,48*p,.09*a,.13);} // shell / cannon
  if(c>0){ // released energy: deeper the bigger the shell and the fuller the charge
    const q=p*(1-.35*c);
    tone('sawtooth',210*q,38,(.09+.08*c)*a,.3+.3*c);noise((.11+.1*c)*a,.28+.25*c,0,1300*q);tone('square',820*q,240*q,.05*a,.16);
    tone('sine',95*q,28,(.12+.1*c)*a,.4+.3*c,.02);
    if(c>=1){tone('triangle',1600,3200,.04*a,.25);noise(.08*a,.5,.08,600*q);} // full charge: extra crack + rumble
  }}
function sfx(type){
  if(!save.sound||!AC)return;
  switch(type){
    case 'shoot':tone('square',520,180,.05,.07);break;
    case 'tick':tone('sine',880,880,.16,.09);tone('square',1760,1760,.03,.04);break;      // countdown: clock beep
    case 'tickHi':tone('sine',1320,1320,.2,.12);tone('square',2640,2640,.04,.05);break;
    case 'hit':tone('triangle',220,90,.035,.08);break;                                   // someone else got hit (quiet)
    case 'hurt':tone('sawtooth',190,55,.13,.22);noise(.14,.16,0,700);tone('square',95,60,.08,.18,.04);break; // YOU got hit: heavy crunch
    case 'hitEnemy':tone('square',880,1320,.07,.06);tone('triangle',1760,1760,.05,.08,.045);break;      // your shot landed: bright ping
    case 'boom':tone('sawtooth',120,30,.13,.35);noise(.12,.3,0,900);break;
    case 'brick':tone('square',160,80,.04,.06);break;
    case 'steel':tone('square',900,700,.03,.05);break;
    case 'spawn':[392,523,659,784].forEach((f,i)=>tone('triangle',f,f*1.01,.09,.14,i*.07));tone('sine',200,1200,.05,.35);break;
    case 'pw_shield':[660,880,1100,1320].forEach((f,i)=>tone('sine',f,f*1.02,.08,.18,i*.05));tone('triangle',2200,2600,.03,.4,.1);break;
    case 'pw_repair':tone('sine',523,523,.1,.16);tone('sine',659,659,.1,.16,.12);tone('sine',784,1046,.1,.3,.24);break;
    case 'pw_rapid':for(let i=0;i<6;i++)tone('square',700+i*120,900+i*120,.05,.045,i*.05);break;
    case 'pw_fort':tone('square',140,110,.1,.12);tone('square',140,110,.1,.12,.14);tone('triangle',420,380,.07,.25,.28);noise(.05,.1,.0,2500);break;
    case 'pw_bomb':tone('sine',1400,300,.07,.45);tone('sawtooth',110,28,.16,.6,.45);noise(.2,.5,.45,800);break;
    case 'pw_star':[784,988,1175,1568,1976].forEach((f,i)=>tone('triangle',f,f*1.02,.09,.2,i*.06));tone('sine',2400,3200,.04,.5,.2);break;
    case 'pw_clock':for(let i=0;i<4;i++)tone('square',i%2?900:1200,i%2?900:1200,.06,.05,i*.15);break;
    case 'pw_speed':tone('sawtooth',200,1400,.06,.3);noise(.08,.3,0,3000);break;
    case 'jets':noise(.18,1.6,0,1800);tone('sawtooth',90,60,.06,1.5);tone('sine',600,300,.04,1.2,.2);break;
    case 'siren':for(let i=0;i<4;i++){tone('sawtooth',600,1000,.05,.24,i*.5);tone('sawtooth',1000,600,.05,.24,i*.5+.25);}break;
    case 'pw_invis':tone('sine',900,300,.07,.35);tone('triangle',1400,500,.04,.35,.05);break;
    case 'pw_sight':tone('sine',500,1500,.07,.3);tone('triangle',1500,1500,.05,.25,.25);tone('sine',2000,2400,.03,.4,.3);break;
    case 'mine':tone('square',300,300,.06,.06);tone('square',220,220,.06,.08,.08);break;
    case 'bombUse':tone('sine',1600,200,.07,.3);tone('sawtooth',90,25,.18,.7,.25);noise(.25,.6,.25,700);break;
    case 'bigshot':tone('sawtooth',300,70,.12,.25);noise(.12,.2,0,1500);tone('square',900,300,.05,.15);break;
    case 'win':[523,659,784,1046].forEach((f,i)=>tone('triangle',f,f,.1,.25,i*.12));break;
    case 'lose':tone('sawtooth',300,60,.1,.7);break;
  }
}

// ================= GAME STATE =================
let G=null;
const SPAWN0=[[1.5,1.5],[1.5,19.5],[3.5,1.5],[3.5,19.5],[9.5,10.5]];
const SPAWN=[SPAWN0,SPAWN0.map(([x,y])=>[COLS-x,y])];
function makeTank(def,team,slot,opts){
  const w=weapon(def);
  return Object.assign({def,w,team,slot,x:SPAWN[team][slot][0],y:SPAWN[team][slot][1],dir:team?3:1,hp:def.gHP,maxHp:def.gHP,stars:0,lives:Infinity,alive:true,respawnT:0,cool:.5,
    shieldT:3,rapidT:0,slowT:0,stunT:0,frozenT:0,speedT:0,air:0,mines:0,invis:0,invisT:0,bigShield:0,flash:0,isPlayer:false,wantDir:-1,wantFire:false,kills:0,deaths:0,ai:{plan:0,path:[],role:'attack',react:0,stuckT:0,lx:0,ly:0,wander:0,wdir:0}},opts||{});
}
function makeWave(cfg){
  const R=rng(cfg.mode==='sp'?cfg.level*977+5:(Date.now()&0xffffff));
  const used=new Set();
  const pick=(a,b)=>{for(let k=0;k<30;k++){const i=Math.max(0,Math.min(NT-1,a+Math.floor(R()*(b-a+1))));if(!used.has(i)){used.add(i);return i;}}
    for(let d=0;d<NT;d++)for(const i of [a+d,a-d])if(i>=0&&i<NT&&!used.has(i)){used.add(i);return i;}};
  let ix;
  if(cfg.mode==='sp'){const L=cfg.level,t=L>100?Math.min(NT-1,50+Math.floor((L-101)/4)):Math.round((L-1)/99*49); /* Levels 1-100: tanks 1-50 in unlock order; past 100: the new tanks around the ones unlocking there */ix=[pick(t-6,t-1),pick(t-3,t+2),pick(t-1,t+4)].sort((a,b)=>a-b);}
  else ix=[pick(0,NT-1),pick(0,NT-1),pick(0,NT-1)].sort((a,b)=>a-b);
  const counts=[10,5,5];const list=[];
  ix.forEach((i,k)=>{for(let n=0;n<counts[k];n++)list.push({id:ORDER[i],w:k*.45+R()});});
  list.sort((a,b)=>a.w-b.w); // mostly weaker type first, stronger ones show up later
  return{queue:list.map(o=>o.id),types:ix.map((i,k)=>({id:ORDER[i],n:counts[k]}))};
}
function startGame(cfg){if(cfg&&!cfg.lan&&!cfg.client&&nameDue()){nameWindow(()=>startGame(cfg));return;}
  playMusic('battle');
  const m=cfg.mode==='sp'?buildSP(cfg.level):buildMP(cfg.map);
  const tanks=[];
  const L=cfg.level||30;
  const skill=cfg.mode==='sp'?Math.min(.95,.05+L/115):.45;
  let pl;
  if(cfg.lan){ // Wi-Fi battle: the 4 tanks come from the lobby slots (humans + bots)
    cfg.lan.slots.forEach((sl,i)=>{const me=i===cfg.lan.me;
      const t=makeTank(sl.human?upDefT(TBY[sl.tank],sl.tup):TBY[sl.tank],sl.team,sl.slot,{isPlayer:me,pname:sl.human?sl.name:null});
      if(!me&&sl.human&&NET.role==='host'){t.remote=true;t.cid=sl.cid;t.tup=sl.tup||{};t.rin={d:-1,keep:-1,queued:-1,qT:0,shot:null,charging:false,chargeT:0};}
      if(me)pl=t;if(!sl.human){t.ai.role=sl.slot?'hunt':'attack';t.botLv=LV_TIER[sl.lv]?sl.lv:(save.ai||'rookie');}tanks.push(t);});
  }else{
  pl=makeTank(upDef(TBY[cfg.tank]),0,0,{isPlayer:true}); // unlimited lives: the battle is won only by destroying a base
  const unlockedIds=TANKS.filter(isUnlocked).map(t=>t.id);
  const allyId=cfg.mode==='sp'?unlockedIds[Math.floor(Math.random()*unlockedIds.length)]:TANKS[Math.floor(Math.random()*NT)].id;
  const ally=makeTank(TBY[allyId],0,1,{});ally.ai.role='hunt';
  tanks.push(pl,ally);}
  // Humans vs AI: enemy side is a wave of 20 bots (3 tank types), max 2 on the field.
  // Enemy bots keep coming in the wave's 3 tank types; everyone respawns until a base falls.
  const botWave=cfg.botWave!==false;
  const wave=botWave?makeWave(cfg):null;
  const maxAtOnce=cfg.lan?0:2; // always 2 vs 2
  for(let s=0;s<maxAtOnce;s++){
    const id=wave?wave.queue.shift():ORDER[Math.floor(Math.random()*NT)];
    const e=makeTank(TBY[id],1,s,{});
    e.ai.role=cfg.mode==='sp'&&L<30?'attack':(s===0?'attack':'hunt');
    tanks.push(e);
  }
  warmBattleArt(tanks,wave);
  battleImage(ASSETS.incoming_anim);
  const AIL={rookie:{sk:.7,add:0,dmg:.75},veteran:{sk:1,add:.1,dmg:1.05},elite:{sk:1,add:.2,dmg:1.15}}[save.ai]||{sk:.7,add:0,dmg:.75};
  const foeSkill=save.ai==='elite'?Math.max(.9,Math.min(1,skill*AIL.sk+AIL.add)):Math.min(1,skill*AIL.sk+AIL.add);
  for(const t of tanks)if(!t.isPlayer){
    if(t.team===1){t.ai.skill=foeSkill;if(save.ai==='elite')t.ai.elite=true;} // Elite: sharp from Level 1, plus dodging, lining up shots and grabbing power-ups
    else{t.ai.skill=Math.max(.55,skill,foeSkill-.25);if(save.ai==='elite')t.ai.elite=true;}}
  for(const t of tanks)if(t.botLv){ // Wi-Fi battle: every bot has the level the host picked for it in the lobby
    const A={rookie:{sk:.7,add:0,dmg:.75},veteran:{sk:1,add:.1,dmg:1.05},elite:{sk:1,add:.2,dmg:1.15}}[t.botLv];
    t.ai.skill=t.botLv==='elite'?Math.max(.9,Math.min(1,skill*A.sk+A.add)):Math.min(1,skill*A.sk+A.add);t.ai.elite=t.botLv==='elite';
    t.aiDmg=A.dmg;t.botCharge={rookie:0,veteran:.35,elite:.55}[t.botLv];} // ally: Elite tricks on Elite, but aims clearly worse than the enemy bots // Elite: sharp from Level 1, plus dodging, lining up shots and grabbing power-ups
  // enemy HP/damage: eased in over the first 30 levels (60% -> 100%), then +0.5% per level
  const eMul=cfg.mode==='sp'?(L<30?.6+.4*(L-1)/29:1)*(1+.005*(Math.min(L,100)-1))*(L>200?1.2:L>100?1.1:1):1; // Valtoria +10%, Ferraxia +20% enemy HP & damage
  for(const t of tanks)if(t.team===1){t.maxHp=t.hp=Math.round(t.def.gHP*eMul);}
  G={cfg,m,tanks,player:pl,aiDmg:AIL.dmg,botCharge:{rookie:0,veteran:.35,elite:.55}[save.ai]||0,eMul,queue:wave?wave.queue:null,waveTotal:wave?20:0,waveRefill:()=>{const q=[];for(const tp of wave.types)for(let n=0;n<tp.n;n++)q.push(tp.id);for(let i=q.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[q[i],q[j]]=[q[j],q[i]];}return q;},waveTypes:wave?wave.types:null,bullets:[],parts:[],powers:[],pwT:5.5,revealed:false,bases:[0,1].map(tm=>({hp:5000,max:5000,team:tm,sh:0,shMax:0,lastHit:-99,hits:[],defUntil:0,flash:0})),fort:[0,0],sight:[0,0],
     shieldHit:[],beams:[],bolts:[],strikes:[],mines:[],over:false,paused:false,time:0,shake:0,dirty:1,layer:null,top:null,msgT:0,msg:''};
  m.changedSections=new Set();
  input.queued=-1;pl.vel=0;
  if(cfg.mode==='sp'&&save.inv){pl.air=Math.min(capOf(pl,'calls'),save.inv.air||0);pl.mines=Math.min(capOf(pl,'mine'),save.inv.mine||0);pl.invis=Math.min(capOf(pl,'invis'),save.inv.invis||0);}
  setViewTiles();G.dirty=1;{const h=VT/2;camU=Math.min(ROWS-h,Math.max(h,pl.y));camV=Math.min(COLS-h,Math.max(h,COLS-pl.x));}
  startCut('Bases are hidden until 10 tanks are destroyed or 3 minutes pass',()=>{sfx('spawn');playClip('rollout');},true); // "Tanks roll out" plays right after the diagonal intro // "Tanks roll out!" at the start of every round
  showScreen(null);$('hud').style.display='flex';$('pauseBtn').style.display='block';resize();
  const AIN={rookie:'Rookie',veteran:'Veteran',elite:'Elite'}[save.ai]||'Rookie';
  toast((cfg.mode==='sp'?`Lv ${L} · ${cityOf(L)}, ${regionOf(L)}`:`${m.name}`)+(cfg.lan?' · 📶 Wi-Fi battle':` · AI: ${AIN}`));
}
function tileAt(c,r){if(c<0||r<0||c>=COLS||r>=ROWS)return ST;return G.m.g[idx(c,r)];}
const solidForTank=v=>v===BR||v===ST||v===WA||v===BASE||v===SH;
function tankBlocked(t,x,y){
  const h=.42;
  const c0=Math.floor(x-h),c1=Math.floor(x+h-1e-4),r0=Math.floor(y-h),r1=Math.floor(y+h-1e-4);
  if(x-h<0||y-h<0||x+h>COLS||y+h>ROWS)return true;
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)if(solidForTank(tileAt(c,r)))return true;
  for(const o of G.tanks){if(o===t||!o.alive)continue;
    if(o.team!==t.team&&(!sees(t.team,o)||!sees(o.team,t)))continue; // an unseen enemy (bush / invisible) can be driven through
    if(Math.abs(o.x-x)<.84&&Math.abs(o.y-y)<.84){ if(!(Math.abs(o.x-t.x)<.84&&Math.abs(o.y-t.y)<.84))return true; // allow separating if already overlapping
      const d0=Math.hypot(o.x-t.x,o.y-t.y),d1=Math.hypot(o.x-x,o.y-y);if(d1<d0)return true;}}
  return false;
}
function tryMove(t,mx,my){
  if(!mx&&!my)return 0;
  if(!tankBlocked(t,t.x+mx,t.y+my)){t.x+=mx;t.y+=my;return 1;}
  let f=.5,done=0;for(let i=0;i<4;i++){if(!tankBlocked(t,t.x+mx*f,t.y+my*f)){t.x+=mx*f;t.y+=my*f;done=1;mx*=1-f;my*=1-f;}else{mx*=f;my*=f;}}
  return done?.5:0;
}
function moveTank(t,dir,dist){
  t.dir=dir;const horiz=DX[dir]!==0;
  // pick the lane to slide into: nearest lane centre, unless it's blocked ahead and the neighbouring lane is open (corner assist)
  const p=horiz?t.y:t.x,a=horiz?t.x:t.y;let lane=Math.round(p-.5)+.5;
  const aheadFree=l=>{const c=horiz?Math.floor(a+DX[dir]*.6):Math.floor(l),r=horiz?Math.floor(l):Math.floor(a+DY[dir]*.6);return !solidForTank(tileAt(c,r));};
  if(!aheadFree(lane)){const other=lane+(p>lane?1:-1);if(Math.abs(p-other)<.8&&aheadFree(other))lane=other;}
  const d=lane-p;if(Math.abs(d)>.001){const st=Math.sign(d)*Math.min(Math.abs(d),dist*2.2);if(horiz)tryMove(t,0,st);else tryMove(t,st,0);}
  return tryMove(t,DX[dir]*dist,DY[dir]*dist);
}
function fire(t,charge){
  const w=t.w;let ox=0,oy=0;const c=charge||0;
  if(!t.isPlayer&&t.team===1&&Math.random()<(t.ai.elite?.03:.08+.35*(1-t.ai.skill))){t.cool=w.cd*.6;return;} // bots 'miss' by hesitating; every shell leaves from the middle of the barrel
  const b={x:t.x+DX[t.dir]*.5+ox,y:t.y+DY[t.dir]*.5+oy,dir:t.dir,spd:w.bs,dmg:w.dmg,team:t.team,owner:t,range:w.range,trav:0,
    splash:w.splash,steel:w.steel,brick:w.brick,kind:w.kind,life:0,tid:t.def.id};
  if(!t.isPlayer&&!t.remote&&(t.team===1||t.botLv))b.dmg*=(t.aiDmg||G.aiDmg)*G.eMul;
  if(t.stars){b.dmg*=1+.2*t.stars;b.spd*=1+.1*t.stars;}
  if(w.kind==='flame'&&!c){b.spd*=.9+Math.random()*.2;}
  if(c>0){ // charged shot: up to 3x damage, bigger, smashes bricks; a full charge also breaks steel
    b.charge=c;b.dmg*=1+2*c;b.big=1+1.2*c;b.brick=Math.max(b.brick,2);if(c>=1)b.steel=true;
    if(w.kind==='flame'){b.range=6;b.spd=9;}
    G.shake=Math.max(G.shake,.15+.2*c);
  }
  G.bullets.push(b);
  if(c>0||w.kind!=='flame'||Math.random()<.35)shotSfx(t.def.id,w.kind,c,t.x,t.y,t.isPlayer);
  t.revealT=1.5;
  t.puff=w.kind==='flame'&&!c?Math.max(t.puff||0,.5):1;
  if(c>0)t.puff=1;
  t.cool=w.cd*(t.rapidT>0?.5:1)*(!t.isPlayer&&t.team===1?1+.6*(1-t.ai.skill):1);
  // muzzle flash
  for(let i=0;i<(lowGraphics?1:3);i++)G.parts.push({x:b.x,y:b.y,vx:DX[t.dir]*2+(Math.random()-.5)*2,vy:DY[t.dir]*2+(Math.random()-.5)*2,life:.15,max:.15,c:'#fff3b0',s:.18});
}
function boom(x,y,size,color){
  for(let i=0;i<(lowGraphics?6:14)*size;i++){const a=Math.random()*6.28,s=Math.random()*3*size;G.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.3+Math.random()*.4,max:.7,c:color||['#ffd34d','#ff7a1a','#ff3b3b','#fff'][i%4],s:.12+Math.random()*.2*size});}
}
function isCharging(t){if(NET.role==='client'&&G&&G.cfg.lan&&!t.isPlayer)return !!t.netCharge;return t.isPlayer?(input.charging&&input.chargeT>.25):t.remote?!!t.rin.charging:(t.ai.chargeGoal>0&&t.ai.chargeT>.25);}
function damageTank(o,dmg,src){
  if(!o.alive||o.shieldT>0)return;
  if(isCharging(o))dmg*=2; // holding a charge leaves you exposed: double damage taken
  if(G.revealed&&inHomeShield(o)){dmg*=.4; // 🛡 inside its own base's shield ring a tank takes 60% less damage
    const by=src&&src.owner;if(by&&by.isPlayer&&!(G.homeNoteT>G.time)){G.homeNoteT=G.time+4;toastGame('🛡 Enemy armor is boosted near their base (-60% damage)!','C');}}
  o.hp-=dmg;o.flash=.12;
  sfx(o.isPlayer?'hurt':(src&&src.owner&&src.owner.isPlayer)?'hitEnemy':'hit');
  if(src&&src.kind==='toxic')o.slowT=2;
  if(src&&src.kind==='ice')o.slowT=2.5;
  if(src&&src.kind==='shock')o.stunT=.35;
  if(o.hp<=0){o.diedAt=G.time;if(o.isPlayer){boom(o.x,o.y,2.6);boom(o.x,o.y,1.6,'#fff');addWave(o.x,o.y,2.4,'255,170,60');addWave(o.x,o.y,1.4,'255,255,255');G.shake=.6;
      for(let i=0;i<(lowGraphics?10:24);i++)G.parts.push({x:o.x+(Math.random()-.5)*.8,y:o.y+(Math.random()-.5)*.8,vx:(Math.random()-.5)*1.2,vy:(Math.random()-.5)*1.2,life:1.4+Math.random()*.4,max:1.8,c:i%3?'rgba(60,60,70,.55)':'rgba(255,140,40,.7)',s:.25+Math.random()*.3});}
    o.alive=false;o.stars=0;o.ai.chargeGoal=0;o.lives--;o.deaths++;o.respawnT=respawnOf(o); // 5s, the player can upgrade it down to 3s
    if(o.team===1&&G.queue){if(!G.queue.length)G.queue=G.waveRefill();o.nextDef=TBY[G.queue.shift()];}
    boom(o.x,o.y,1.6);sfx('boom');G.shake=.35;if(G.sudden&&!G.over)finishMatch(o.team===0?1:0,'sudden'); // ⚡ sudden death: first kill wins
    if(src&&src.owner){src.owner.kills++;if(src.owner.isPlayer&&o.team!==0){dmTrack('kill');if(src.charge)dmTrack('ckill');}}}
}
function hitBrick(c,r,amount){
  const i=idx(c,r);G.m.h[i]=Math.max(0,G.m.h[i]-amount);
  if(G.m.h[i]<=0){G.m.g[i]=E;for(let k=0;k<6;k++)G.parts.push({x:c+.5,y:r+.5,vx:(Math.random()-.5)*4,vy:(Math.random()-.5)*4,life:.4,max:.4,c:G.m.theme.b,s:.16});}
  markTerrain(G.m,c,r);G.dirty=1;
}
function baseTeamAt(c){return c<COLS/2?0:1;}
// ---- HIDDEN BASES: revealed after 10 kills (both teams together) or 3 minutes.
// The team with more kills gets its base deeper (further from the enemy); a tie gives mirrored spots.
const REVEAL_T=180; // seconds before the bases appear (unless 10 kills come first)
const BASE_T=180; // once the bases appear there are 3 minutes to destroy one (so a round is at most 6 minutes)
const matchLeft=()=>G.revealed&&G.endT!==undefined?G.endT-G.time:Infinity;
const teamKills=tm=>G.tanks.filter(t=>t.team===tm).reduce((a,t)=>a+t.kills,0);
function revealBases(){
  if(G.revealed)return;G.revealed=true;G.endT=G.time+BASE_T;
  const k0=teamKills(0),k1=teamKills(1),R=Math.random;
  const far=()=>1+Math.floor(R()*2),near=()=>BACK-3+Math.floor(R()*2),mid=()=>2+Math.floor(R()*(BACK-4));
  const row=()=>4+Math.floor(R()*(ROWS-10)); // keeps the top/bottom shields on the map
  let bx0,bx1,by0=row(),by1=row();
  if(k0===k1){bx0=bx1=mid();by1=by0;}else if(k0>k1){bx0=far();bx1=near();}else{bx0=near();bx1=far();}
  placeBase(0,bx0,by0);placeBase(1,bx1,by1);
  for(const o of G.tanks)if(o.alive&&tileStuck(o.x,o.y))unstick(o); // safety: nobody may end up inside a wall or shield
  // the team ahead on kills gets 50% more base HP; a tie keeps them equal
  for(const bs of G.bases){const lead=bs.team===0?k0>k1:k1>k0;bs.max=bs.hp=lead?7500:5000;}
  G.dirty=1;sfx('pw_star');G.shake=.4;
  note('🎯 Bases revealed · '+(k0===k1?'tied on kills, mirrored spots':k0>k1?'you lead: deeper base, +50% HP':'enemy leads: deeper base, +50% HP'),'C');
}
// is any wall/base/shield tile under this tank's hull?
function tileStuck(x,y){const h=.42;if(x-h<0||y-h<0||x+h>COLS||y+h>ROWS)return true;
  for(let r=Math.floor(y-h);r<=Math.floor(y+h-1e-4);r++)for(let c=Math.floor(x-h);c<=Math.floor(x+h-1e-4);c++)if(solidForTank(tileAt(c,r)))return true;return false;}
// move a tank to the nearest free tile (BFS outward from where it is); skip(c,r) marks tiles it must not end up on
function unstick(o,skip){
  const c0=Math.floor(o.x),r0=Math.floor(o.y),seen=new Set([c0+','+r0]),q=[[c0,r0]];
  for(let i=0;i<q.length&&i<900;i++){const [c,r]=q[i];
    if(!(skip&&skip(c,r))&&!tileStuck(c+.5,r+.5)&&!tankBlocked(o,c+.5,r+.5)){o.x=c+.5;o.y=r+.5;o.vel=0;if(o.ai)o.ai.path=[];o.shieldT=Math.max(o.shieldT||0,1.5);return true;}
    for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dc,nr=r+dr,k=nc+','+nr;if(nc<0||nr<0||nc>=COLS||nr>=ROWS||seen.has(k))continue;seen.add(k);q.push([nc,nr]);}}
  return false;}
function placeBase(team,bx,by){ // bx,by = top-left of the 2x2 base on the blue side; mirrored for red
  const X=c=>team?COLS-1-c:c,bs=G.bases[team];
  const L=team?COLS-1-(bx+1):bx; // absolute left column of the base
  bs.bx=L;bs.by=by;bs.cx=L+1;bs.cy=by+1;bs.ring=[];bs.shield=[];
  const occupied=(c,r)=>G.tanks.some(o=>o.alive&&Math.abs(o.x-(c+.5))<.92&&Math.abs(o.y-(r+.5))<.92);
  // anyone parked on the base or its brick ring is nudged to the nearest open spot just outside (not sent home)
  const box=(c,r)=>c>=L-1&&c<=L+2&&r>=by-1&&r<=by+2,slot=(c,r)=>((r===by-3||r===by+4)&&c>=L&&c<=L+1)||((c===L-3||c===L+4)&&r>=by&&r<=by+1);
  for(const o of G.tanks)if(o.alive&&o.x>L-1.4&&o.x<L+3.4&&o.y>by-1.4&&o.y<by+3.4)unstick(o,(c,r)=>box(c,r)||slot(c,r));
  for(let r=by-3;r<=by+4;r++)for(let c=L-3;c<=L+4;c++){if(c<0||r<0||c>=COLS||r>=ROWS)continue;
    const inBase=c>=L&&c<=L+1&&r>=by&&r<=by+1,ring=c>=L-1&&c<=L+2&&r>=by-1&&r<=by+2&&!inBase;
    // shield: 2 tiles per side, 3 tiles out; a side whose spot falls off the map (base against the edge) gets none
    const side=((r===by-3||r===by+4)&&c>=L&&c<=L+1)||((c===L-3||c===L+4)&&r>=by&&r<=by+1);
    if(inBase)setT(G.m,c,r,BASE);
    else if(ring){bs.ring.push([c,r]);if(!occupied(c,r))setT(G.m,c,r,BR);else setT(G.m,c,r,E);}
    else if(side){bs.shield.push([c,r]);if(!occupied(c,r))setT(G.m,c,r,SH);else setT(G.m,c,r,E);}
    else setT(G.m,c,r,E); // open corners
  }
  // make sure the enemy can reach it: open a lane just outside the box toward the centre
  const lane=by-4>=0?by-4:by+5;for(let c=0;c<COLS;c++){const v=G.m.g[idx(c,lane)];if(v===ST||v===WA)setT(G.m,c,lane,E);}
}
// ---- big base explosion: chain of blasts, shockwaves, debris, white flash, then smoke
function startBaseBoom(team){G.baseBoom={team,t:0,next:0,big:false};G.waves=[];G.flash=0;sfx('boom');G.shake=.6;}
function updateBaseBoom(dt){
  const B=G.baseBoom;if(!B)return;B.t+=dt;const cx=BX(B.team),cy=BYt(B.team);
  if(B.t<1.1){B.next-=dt;if(B.next<=0){B.next=.09+Math.random()*.06;const x=cx+(Math.random()-.5)*2.4,y=cy+(Math.random()-.5)*2.4;
    boom(x,y,1.2+Math.random()*.8);G.waves.push({x,y,r:.2,max:1.3,a:.7});sfx('boom');G.shake=Math.max(G.shake,.35);}}
  if(!B.big&&B.t>=1.1){B.big=true;sfx('boom');G.shake=1.1;G.flash=.9;
    boom(cx,cy,4.5);boom(cx,cy,3,'#ffffff');
    for(let i=0;i<(lowGraphics?20:46);i++){const a=Math.random()*6.28,sp=3+Math.random()*7;G.parts.push({x:cx,y:cy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:.8+Math.random()*.7,max:1.5,c:['#3b2f2f','#5b4636','#7c6a58',G.m.theme.b][i%4],s:.1+Math.random()*.14});}
    G.waves.push({x:cx,y:cy,r:.3,max:5.5,a:1},{x:cx,y:cy,r:.1,max:3.5,a:.9});
    for(const [c,r] of G.bases[B.team].ring){if(G.m.g[idx(c,r)]===BR)setT(G.m,c,r,E);}G.dirty=1;}
  if(B.t>1.1&&Math.random()<dt*14)G.parts.push({x:cx+(Math.random()-.5)*1.6,y:cy+(Math.random()-.5)*1.6,vx:(Math.random()-.5)*.6+.8,vy:(Math.random()-.5)*.6,life:1.4,max:1.4,c:'rgba(70,70,80,.55)',s:.3+Math.random()*.25});
}
function updateFx(dt){
  for(const b of G.beams)b.life-=dt;G.beams=G.beams.filter(b=>b.life>0);for(const b of G.bolts)b.life-=dt;G.bolts=G.bolts.filter(b=>b.life>0);
  if(G.waves){for(const w of G.waves){w.r+=(w.max-w.r)*Math.min(1,dt*6)+dt;w.a-=dt*1.4;}G.waves=G.waves.filter(w=>w.a>0);}
  G.flash=Math.max(0,(G.flash||0)-dt*1.8);G.alert=Math.max(0,(G.alert||0)-dt);
}
// energy bubble soaks damage first, recharges after 6s without hits.
// 5+ hits within 6s puts that team's AI into defensive mode until 3s after the last hit.
// 🛡 a base can't be damaged while one of its own tanks is near it (inside one screen, 9x9 tiles): kill the defenders first
const GUARD_R=4.5;
const guardsOf=tm=>{const b=G.bases[tm];return G.tanks.filter(o=>o.alive&&o.team===tm&&Math.abs(o.x-b.cx)<=GUARD_R&&Math.abs(o.y-b.cy)<=GUARD_R);};
const baseGuarded=tm=>false; // (base guard removed: tanks inside their own base shield get a spawn-style shield instead)
function guardedHit(b){ // shot bounced off the guard shield
  sfx('steel');const o=b.owner;
  if(o&&o.isPlayer&&!(G.guardNoteT>G.time)){G.guardNoteT=G.time+3;toastGame('🛡 Kill nearby enemy tanks first!','C');}}
// the area inside a base's impenetrable shield ring (the shield tiles stand 3 tiles out from the 2x2 base)
function inHomeShield(t){const b=G.bases[t.team];if(!b||b.hp<=0)return false;return t.x>=b.bx-3&&t.x<b.bx+5&&t.y>=b.by-3&&t.y<b.by+5;}
function hitBase(bs,dmg){
  bs.hp=Math.max(0,bs.hp-dmg);bs.flash=.2; // no bubble, no healing (never below 0)
  if(bs.team===0){G.alert=.9;if(!G.over&&!(G.attackVoiceT>G.time)){G.attackVoiceT=G.time+15;playClip('attack');}} // voice warning, max once per 15 s
  bs.lastHit=G.time;bs.hits.push(G.time);bs.hits=bs.hits.filter(h=>G.time-h<6);
  if(bs.hits.length>=5){const was=bs.defUntil>G.time;bs.defUntil=G.time+3;
    if(!was){for(const t of G.tanks)if(t.team===bs.team&&!t.isPlayer){t.ai.plan=0;t.ai.defRoll=Math.random()<.75;}
      toastGame(bs.team===0?'⚠️ Your base is under attack':'🛡 Enemies rushing back to defend',bs.team===0?'L':'R');}}
}
const defMode=t=>G.bases[t.team].defUntil>G.time&&t.ai.defRoll; // only ~75% of the AI answer the call
const roleOf=t=>defMode(t)?'def':ROLE[t.def.id];
function explodeSplash(b,x,y){
  const R=b.splash;boom(x,y,.6+R*.5,b.kind==='toxic'?'#84ff3a':b.kind==='shock'?'#7dd3fc':null);
  for(const o of G.tanks)if(o.alive&&o.team!==b.team){const d=Math.hypot(o.x-x,o.y-y);if(d<R+.4)damageTank(o,b.dmg*(d<.5?1:.2),b);} /* splash: 20% to tanks around the hit */
  const c0=Math.floor(x-R),c1=Math.floor(x+R),r0=Math.floor(y-R),r1=Math.floor(y+R);
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){if(Math.hypot(c+.5-x,r+.5-y)>R+.2)continue;const v=tileAt(c,r);if(c<0||r<0||c>=COLS||r>=ROWS)continue;
    if(v===BR)hitBrick(c,r,1);else if(v===ST&&b.steel)hitBrick(c,r,1);}
}
function updateBullets(dt){
  const B=G.bullets;
  for(const b of B){
    if(b.dead)continue;
    const dist=b.spd*dt;const steps=Math.ceil(dist/.15);const st=dist/steps;b.life+=dt;
    for(let s=0;s<steps&&!b.dead;s++){
      b.x+=DX[b.dir]*st;b.y+=DY[b.dir]*st;b.trav+=st;
      if(b.trav>b.range){b.dead=1;if(b.kind!=='flame')boom(b.x,b.y,.3);break;}
      const c=Math.floor(b.x),r=Math.floor(b.y);
      if(c<0||r<0||c>=COLS||r>=ROWS){b.dead=1;break;}
      // check two points across the shell width (like classic half-bricks)
      const px=DX[b.dir]===0?[.22,-.22]:[0],py=DY[b.dir]===0?[.22,-.22]:[0];
      let hitWall=false;
      for(const ox of px)for(const oy of py){
        const cc=Math.floor(b.x+ox),rr=Math.floor(b.y+oy);const v=tileAt(cc,rr);
        if(cc<0||rr<0||cc>=COLS||rr>=ROWS)continue;
        if(v===BR){hitBrick(cc,rr,b.brick);hitWall=true;sfx('brick');}
        else if(v===ST){if(b.steel){hitBrick(cc,rr,1);}else sfx('steel');hitWall=true;}
        else if(v===SH){sfx('steel');hitWall=true;G.shieldHit.push({c:cc,r:rr,t:.25});}
        else if(v===BASE){const bt=baseTeamAt(cc);hitWall=true;if(bt!==b.team&&baseGuarded(bt)){guardedHit(b);}else if(bt!==b.team){const bs=G.bases[bt];if(b.owner)b.owner.baseDmg=(b.owner.baseDmg||0)+Math.min(Math.max(0,bs.hp),b.dmg*.4);hitBase(bs,b.dmg*.4);G.shake=.25;boom(b.x,b.y,.6);if(bs.hp<=0&&!G.over){bs.hp=0;bs.sh=0;startBaseBoom(bt);endGame(1-bt,'base');}}}
      }
      if(hitWall){b.dead=1;if(b.splash)explodeSplash(b,b.x,b.y);else if(b.kind!=='flame')boom(b.x,b.y,.3);break;}
      for(const o of G.tanks){if(!o.alive||o.team===b.team)continue;
        if(Math.abs(o.x-b.x)<.45&&Math.abs(o.y-b.y)<.45){
          if(b.splash){b.dead=1;explodeSplash(b,b.x,b.y);}
          else if(b.kind==='rail'){b.hitSet=b.hitSet||new Set();if(b.hitSet.has(o))continue;b.hitSet.add(o);damageTank(o,b.dmg,b);b.dmg*=.2;} /* pierce: next tank takes 20% */
          else{damageTank(o,b.dmg,b);b.dead=1;}
          if(b.dead)break;}}
      if(b.dead)break;
      if(b.kind!=='flame')for(const q of B){if(q===b||q.dead||q.team===b.team||q.kind==='flame')continue;if(Math.abs(q.x-b.x)<.3&&Math.abs(q.y-b.y)<.3){q.dead=b.dead=1;boom(b.x,b.y,.3);break;}}
    }
    if(b.kind==='rocket'&&Math.random()<.6)G.parts.push({x:b.x-DX[b.dir]*.2,y:b.y-DY[b.dir]*.2,vx:0,vy:0,life:.3,max:.3,c:'#cbd5e1',s:.14});
  }
  G.bullets=B.filter(b=>!b.dead);
}

// ================= POWER-UPS =================
const PW=[
 {k:'shield',e:'🛡️',c:'#38bdf8',n:'SHIELD',d:'invincible for 5s'},
 {k:'repair',e:'❤️',c:'#ff4d6d',n:'REPAIR',d:'+50% HP'},
 {k:'rapid',e:'⚡',c:'#facc15',n:'RAPID FIRE',d:'2x fire rate for 8s'},
 {k:'homefix',e:'🏠',c:'#22c55e',n:'HOME REPAIR',d:'repairs your base by 25%'},
 {k:'fort',e:'🧱',c:'#f97316',n:'FORTIFY',d:'steel walls around base for 15s'},
 {k:'air',e:'✈️',c:'#0284c7',n:'AIRSTRIKE',d:'+1 airstrike (max 3) - jets bomb every enemy on your screen'},
 {k:'mine',e:'🧨',c:'#dc2626',n:'MINE',d:'+1 mine (max 3) - plant it; enemies who drive over it explode'},
 {k:'clock',e:'⏰',c:'#64748b',n:'CLOCK',d:'enemies freeze for 3s'},
 {k:'speed',e:'💨',c:'#06b6d4',n:'SPEED',d:'move faster for 3s'},
 {k:'invis',e:'👻',c:'#475569',n:'INVISIBLE',d:'+1 invisibility (max 3) - 3s unseen, airstrike-proof (Radar sees through it)'},
 {k:'sight',e:'📡',c:'#a855f7',n:'RADAR',d:'see every enemy on the whole map for 5s, even in bushes or invisible'},
 {k:'star',e:'⭐',c:'#f59e0b',n:'STAR',d:'+20% damage, +10% HP (up to 3)'}];
const PW_W={homefix:1,shield:1,repair:1,rapid:1,speed:1,clock:1,mine:1,fort:1,air:1,invis:1,sight:1}; // all non-star power-ups equally likely
function spawnPower(){
  if(G.powers.length>=6)return;
  for(let i=0;i<30;i++){const c=5+Math.floor(Math.random()*(COLS-10)),r=Math.floor(Math.random()*ROWS);if(tileAt(c,r)===E&&!G.powers.some(p=>Math.abs(p.x-c-.5)<2&&Math.abs(p.y-r-.5)<2)){
    const others=PW.filter(q=>q.k!=='star'&&((q.k!=='fort'&&q.k!=='homefix')||G.revealed)); // no Fortify while bases are hidden
    // 20% star; the rest is weighted so strong power-ups (airstrike, invisibility) are rarer than everyday ones
    let p;if(Math.random()<.2)p=PW.find(q=>q.k==='star');else{const tot=others.reduce((a,q)=>a+PW_W[q.k],0);let r=Math.random()*tot;p=others.find(q=>(r-=PW_W[q.k])<0)||others[0];}
    G.powers.push({x:c+.5,y:r+.5,p,t:20,born:G.time});return;}}
}
function applyPower(t,p){
  t.pups=(t.pups||0)+1; // counts toward MVP
  if(t.isPlayer){sfx('pw_'+p.k);dmTrack('pw');}
  toastGame(`${p.e} ${tn(t)} got ${p.n}`,t.team===0?'R':'L');
  if(p.k==='shield'){t.shieldT=t.bigShield=5*durMul(t);}
  else if(p.k==='repair')t.hp=Math.min(t.maxHp,t.hp+t.maxHp*.5);
  else if(p.k==='homefix'){const bs=G.bases[t.team];bs.hp=Math.min(bs.max,bs.hp+bs.max*.25);addWave(bs.cx,bs.cy,2.2,'74,222,128');} // partial base repair: +25% of max
  else if(p.k==='rapid')t.rapidT=8*durMul(t);
  else if(p.k==='star'){if(t.stars<capOf(t,'star')){t.stars++;const add=Math.round(t.def.gHP*.1);t.maxHp+=add;t.hp+=add;}else t.hp=t.maxHp;}
  else if(p.k==='fort'){G.fort[t.team]=15;setRing(t.team,ST);} // wall is rebuilt (steel now, full brick again when it ends)
  else if(p.k==='air'){t.air=Math.min(capOf(t,'calls'),t.air+1);syncInv();}
  else if(p.k==='mine'){t.mines=Math.min(capOf(t,'mine'),t.mines+1);syncInv();}
  else if(p.k==='invis'){t.invis=Math.min(capOf(t,'invis'),(t.invis||0)+1);syncInv();}
  else if(p.k==='clock'){for(const o of G.tanks)if(o.team!==t.team)o.frozenT=3*durMul(t);} // 3s base, longer with the duration upgrade
  else if(p.k==='speed')t.speedT=3*durMul(t);
  else if(p.k==='sight'){G.sight[t.team]=Math.max(G.sight[t.team],5*durMul(t));if(t.team===1)note('📡 Enemy Radar: they can see you everywhere!','C');}
}
// ---- BOMBS: carried (max 3), used on demand; blows up every enemy on the user's screen, styled by the user's weapon
// a tank whose centre is in trees/grass is hidden: enemies can't see or target it, and bombs can't touch it
// firing from a bush gives you away for 1.5s
const tn=t=>t.isPlayer?'You':(t.pname||t.def.name); // name used in notifications
const hidden=o=>o.invisT>0||(!(o.revealT>0)&&G.m.g[idx(Math.floor(o.x),Math.floor(o.y))]===BU); // 👻 invisibility or hiding in a bush
const sees=(team,o)=>!hidden(o)||G.sight[team]>0; // 📡 Radar: that team sees (and can target) hidden enemies
function onScreenOf(u,o){
  if(u.isPlayer){const [sx,sy]=W2S(o.x,o.y);return inView(sx,sy,-T*.2);}
  const h=VT/2;return Math.abs(o.x-u.x)<=h&&Math.abs(o.y-u.y)<=h;
}
// single player keeps your airstrikes/mines between rounds (not in multiplayer)
function syncInv(){if(G&&G.cfg.mode==='sp'){save.inv={air:G.player.air,mine:G.player.mines,invis:G.player.invis||0};persist();}}
// ---- 👻 INVISIBILITY: carried (max 3); 5s unseen by enemies and untouchable by airstrikes
function useInvis(t){if(!G||!t.alive||!(t.invis>0)||t.invisT>0||G.over)return;t.invis--;t.invisT=3*durMul(t);syncInv();if(t.isPlayer)sfx('pw_invis');toastGame(`👻 ${tn(t)} went invisible`,t.team===0?'R':'L');}
// ---- ✈️ AIRSTRIKE: jets fly over for 3s; every enemy visible on the caller's screen during the run is blown up
function useAir(t){
  // no new airstrike while one is already running (either team), or while a cutscene is showing
  if(!G||!t.alive||t.air<=0||G.over||G.cut||G.strikes.length)return;
  t.air--;syncInv();if(t.isPlayer)dmTrack('air');
  playIncoming();toastGame(`✈️ ${tn(t)} called an airstrike`,t.team===0?'R':'L');
  // 3s warning cutscene (game paused, horizontal split, the caller's tank + INCOMING!!!), then the jets arrive
  G.cut={kind:'air',team:t.team,tank:t.def.id,t:0,dur:3,snap:null,onEnd:()=>{
    const c=t.isPlayer?[COLS-camV,camU]:[t.x,t.y];const pl=capOf(t,'air');G.strikes.push({u:t,team:t.team,t:0,next:1.5,cx:c[0],cy:c[1],planes:pl,left:pl>=3?99:pl});sfx('jets');
    if(t.alive)t.shieldT=Math.max(t.shieldT,1.5);}}; // the caller can't be hurt for 1.5s while the jets come in
  // bombs only start 1.5s after the jets arrive (next:1.5), so targets get a moment to duck into a bush
  input.charging=false;input.joy=null;input.tfire=false;
}
function updateStrikes(dt){
  for(const s of G.strikes){
    s.t+=dt;if(s.u.isPlayer){s.cx=COLS-camV;s.cy=camU;}else if(s.u.alive){s.cx=s.u.x;s.cy=s.u.y;}
    if(s.t>=0&&s.t>=s.next&&s.t<3){s.next+=.3;
      const x=s.cx+(Math.random()-.5)*7,y=s.cy+(Math.random()-.5)*7;boom(x,y,1.1,`rgb(${BOMBCOL[s.u.w.kind]})`);addWave(x,y,1.4,BOMBCOL[s.u.w.kind]);sfx('boom');G.shake=Math.max(G.shake,.25);
      const tg=G.tanks.filter(o=>o.alive&&o.team!==s.team&&sees(s.team,o)&&(s.planes>=3||onScreenOf(s.u,o))) /* Lv3 reaches the whole map */.sort((a,b)=>Math.hypot(a.x-s.cx,a.y-s.cy)-Math.hypot(b.x-s.cx,b.y-s.cy)).slice(0,s.left);
      for(const o of tg){s.left--;
        bombFx(s.u,o);const sh=o.shieldT;o.shieldT=0;damageTank(o,o.hp+1,{owner:s.u,kind:'air'});if(o.alive)o.shieldT=sh;}}
  }
  for(const s of G.strikes)if(s.t>=3.4)flyOut(s);
  G.strikes=G.strikes.filter(s=>s.t<3.4);
  updateFlyout(dt);
}
// after the bombing the jets keep flying until they leave the map (visual only)
function flyOut(s){(G.flyout=G.flyout||[]).push({cx:s.cx,cy:s.cy,t:s.t,team:s.team,planes:s.planes,tid:s.tid||(s.u&&s.u.def.id)});}
function updateFlyout(dt){if(!G.flyout)return;for(const f of G.flyout)f.t+=dt;G.flyout=G.flyout.filter(f=>f.cx-13+18*f.t/3<COLS+6&&f.t<15);}
function drawJets(){
  for(const s of G.strikes.concat(G.flyout||[])){if(s.t<0)continue;const p=s.t/3;
    for(const [off,lead] of [[[0,0]],[[-1.8,-.6],[1.8,-.6]],[[-3.2,-1.2],[0,0],[3.2,-1.2]]][(s.planes||3)-1]){
      const jx=(s.cx-9+18*p+lead)*T,jy=(s.cy+off)*T,L=T*2.6; // jets are 2x bigger
      const art=battleImage(ASSETS['fx_p_'+(s.tid||(s.u&&s.u.def.id))]);
      if(fxOk(art)){const h=L*1.15,w=h*art.naturalWidth/art.naturalHeight; // the caller tank's own plane, nose pointing the way it flies
        ctx.save();ctx.translate(jx-T*.9,jy+T*.7);ctx.rotate(Math.PI/2);ctx.globalAlpha=.25;ctx.filter='brightness(0)';ctx.drawImage(art,-w/2,-h/2,w,h);ctx.restore(); // shadow
        ctx.save();ctx.translate(jx,jy);ctx.rotate(Math.PI/2);ctx.drawImage(art,-w/2,-h/2,w,h);ctx.restore();continue;}
      ctx.save();ctx.fillStyle='rgba(0,0,0,.22)';ctx.translate(jx-T*.9,jy+T*.7);jetPath(L);ctx.fill();ctx.restore(); // shadow
      ctx.save();ctx.translate(jx,jy);ctx.fillStyle=s.team?'#9f1239':'#1e3a8a';jetPath(L);ctx.fill();ctx.strokeStyle='#e2e8f0';ctx.lineWidth=Math.max(1,T*.04);ctx.stroke();
      ctx.fillStyle='#7dd3fc';ctx.beginPath();ctx.ellipse(L*.18,0,L*.12,L*.05,0,0,6.3);ctx.fill();
      ctx.fillStyle='rgba(255,170,60,.85)';ctx.beginPath();ctx.ellipse(-L*.52,0,L*.12*(1+Math.random()*.5),L*.05,0,0,6.3);ctx.fill();ctx.restore();}}
}
function jetPath(L){ctx.beginPath();ctx.moveTo(L*.5,0);ctx.lineTo(L*.1,L*.08);ctx.lineTo(-L*.1,L*.45);ctx.lineTo(-L*.25,L*.45);ctx.lineTo(-L*.18,L*.08);ctx.lineTo(-L*.42,L*.07);ctx.lineTo(-L*.5,L*.22);ctx.lineTo(-L*.55,L*.22);ctx.lineTo(-L*.5,0);
  ctx.lineTo(-L*.55,-L*.22);ctx.lineTo(-L*.5,-L*.22);ctx.lineTo(-L*.42,-L*.07);ctx.lineTo(-L*.18,-L*.08);ctx.lineTo(-L*.25,-L*.45);ctx.lineTo(-L*.1,-L*.45);ctx.lineTo(L*.1,-L*.08);ctx.closePath();}
// ---- 🧨 MINES: plant anywhere; an enemy driving over one explodes instantly. Only your own team can see your mines.
function plantMine(t){
  if(!G||!t.alive||t.mines<=0||G.over)return;
  const x=Math.floor(t.x)+.5,y=Math.floor(t.y)+.5;if(G.mines.some(m=>Math.hypot(m.x-x,m.y-y)<.9))return;
  t.mines--;syncInv();if(t.isPlayer)dmTrack('mine');G.mineShout=2;sfx('mine');G.mines.push({x,y,team:t.team,owner:t,arm:.8});

}
function updateMines(dt){
  for(const m of G.mines){m.arm-=dt;if(m.arm>0||m.dead)continue;
    for(const o of G.tanks)if(o.alive&&o.team!==m.team&&Math.abs(o.x-m.x)<.6&&Math.abs(o.y-m.y)<.6){
      m.dead=1;boom(m.x,m.y,2.4);boom(m.x,m.y,1.4,'#fff');addWave(m.x,m.y,2.2,'255,90,60');sfx('boom');G.shake=.5;
      const sh=o.shieldT;o.shieldT=0;damageTank(o,o.hp+1,{owner:m.owner,kind:'mine'});if(o.alive)o.shieldT=sh;
      const msg=o.isPlayer?'💥 You drove over an enemy mine':m.team===0?`💥 ${o.def.name} hit ${m.owner.isPlayer?'your':"your ally's"} mine`:`💥 ${o.def.name} hit an enemy mine`;
      toastGame(msg,m.team===0?'R':'L');if(o.isPlayer)G.flash=.4;break;}}
  G.mines=G.mines.filter(m=>!m.dead);
}
function drawMines(){
  for(const m of G.mines){if(m.team!==0&&m.arm<=-.2)continue; // a new mine shows to everyone for 1 s after it is dropped (arm starts at .8), then enemy mines go invisible
    const x=m.x*T,y=m.y*T,r=T*.24;ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.arc(x-T*.04,y+T*.03,r,0,6.3);ctx.fill();
    ctx.fillStyle='#374151';ctx.beginPath();ctx.arc(x,y,r,0,6.3);ctx.fill();ctx.strokeStyle='#9ca3af';ctx.lineWidth=Math.max(1,T*.04);ctx.stroke();
    for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.fillStyle='#4b5563';ctx.fillRect(x+Math.cos(a)*r-T*.03,y+Math.sin(a)*r-T*.03,T*.06,T*.06);}
    ctx.fillStyle=Math.sin(G.time*8)>0?'#ef4444':'#7f1d1d';ctx.beginPath();ctx.arc(x,y,T*.07,0,6.3);ctx.fill();}
}
const BOMBCOL={shell:'255,170,60',rail:'103,232,249',rocket:'255,120,60',flame:'255,80,30',toxic:'132,255,58',shock:'147,197,253',ice:'224,242,254'};
function addWave(x,y,max,c){G.waves=G.waves||[];G.waves.push({x,y,r:.2,max,a:1,c});}
function bombFx(u,o){
  const k=u.w.kind,P=G.parts,R=Math.random;
  addWave(o.x,o.y,2.4,BOMBCOL[k]);
  if(k==='rail'){G.beams.push({x:o.x,y:o.y,life:.6});boom(o.x,o.y,1.6,'#a5f3fc');}
  else if(k==='rocket'){for(let i=0;i<6;i++)boom(o.x+(R()-.5)*2.2,o.y+(R()-.5)*2.2,1+R());for(let i=0;i<14;i++)P.push({x:o.x,y:o.y,vx:(R()-.5)*2,vy:(R()-.5)*2,life:1.2,max:1.2,c:'rgba(90,90,100,.6)',s:.3+R()*.3});}
  else if(k==='flame'){for(let i=0;i<46;i++){const a=R()*6.28,sp=2+R()*5;P.push({x:o.x,y:o.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:.7,max:.7,c:['#ff3b1f','#ff8a00','#ffd000'][i%3],s:.2+R()*.25});}}
  else if(k==='toxic'){for(let i=0;i<30;i++){const a=R()*6.28,sp=R()*1.8;P.push({x:o.x,y:o.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1.4,max:1.4,c:['rgba(132,255,58,.6)','rgba(77,200,40,.6)'][i%2],s:.35+R()*.35});}boom(o.x,o.y,1,'#84ff3a');}
  else if(k==='shock'){G.bolts.push({x1:u.x,y1:u.y,x2:o.x,y2:o.y,life:.6});boom(o.x,o.y,1.4,'#bfdbfe');}
  else if(k==='ice'){for(let i=0;i<36;i++){const a=R()*6.28,sp=2+R()*4;P.push({x:o.x,y:o.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:.8,max:.8,c:['#ffffff','#bae6fd','#7dd3fc'][i%3],s:.1+R()*.15});}boom(o.x,o.y,1,'#e0f2fe');}
  else{boom(o.x,o.y,2.4);boom(o.x,o.y,1.4,'#fff');}
}
function setRing(team,v){if(!G.revealed)return;for(const [cc,r] of G.bases[team].ring){if(G.m.g[idx(cc,r)]!==BASE){
  // don't wall in a tank standing there
  let occ=false;for(const o of G.tanks)if(o.alive&&Math.abs(o.x-(cc+.5))<.92&&Math.abs(o.y-(r+.5))<.92)occ=true;if(!occ)setT(G.m,cc,r,v);}}G.dirty=1;}

// ================= BOT AI =================
function dijkstra(t,goals){
  const N=COLS*ROWS,dist=new Float32Array(N).fill(1e9),prev=new Int32Array(N).fill(-1),done=new Uint8Array(N);
  const s=idx(Math.floor(t.x),Math.floor(t.y));dist[s]=0;
  const goal=new Set(goals.map(([c,r])=>idx(c,r)));let end=-1;
  const hk=[],hv=[];
  const push=(k,v)=>{hk.push(k);hv.push(v);let i=hk.length-1;while(i>0){const p=(i-1)>>1;if(hk[p]<=hk[i])break;[hk[p],hk[i]]=[hk[i],hk[p]];[hv[p],hv[i]]=[hv[i],hv[p]];i=p;}};
  const pop=()=>{const v=hv[0];const lk=hk.pop(),lv=hv.pop();if(hk.length){hk[0]=lk;hv[0]=lv;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<hk.length&&hk[l]<hk[m])m=l;if(r<hk.length&&hk[r]<hk[m])m=r;if(m===i)break;[hk[m],hk[i]]=[hk[i],hk[m]];[hv[m],hv[i]]=[hv[i],hv[m]];i=m;}}return v;};
  push(0,s);
  while(hk.length){
    const u=pop();if(done[u])continue;done[u]=1;
    if(goal.has(u)){end=u;break;}
    const uc=u%COLS,ur=(u/COLS)|0;
    for(let d=0;d<4;d++){const nc=uc+DX[d],nr=ur+DY[d];if(nc<0||nr<0||nc>=COLS||nr>=ROWS)continue;const v=nr*COLS+nc;if(done[v])continue;
      const tv=G.m.g[v];let cost=1;
      if(goal.has(v))cost=1;
      else if(tv===BR)cost=3.5;else if(tv===ST)cost=t.w.steel?7:1e9;else if(tv===WA||tv===BASE||tv===SH)cost=1e9;
      if(cost>=1e9)continue;const nd=dist[u]+cost;if(nd<dist[v]){dist[v]=nd;prev[v]=u;push(nd,v);}}
  }
  if(end<0)return[];
  const path=[];let u=end;while(u!==s&&u>=0){path.push([u%COLS,(u/COLS)|0]);u=prev[u];}
  return path.reverse();
}
function lineClear(x0,y0,x1,y1,canSteel){ // aligned line check for shooting
  const c0=Math.floor(x0),r0=Math.floor(y0),c1=Math.floor(x1),r1=Math.floor(y1);
  let bricks=0;
  if(r0===r1){const a=Math.min(c0,c1),b=Math.max(c0,c1);for(let c=a+1;c<b;c++){const v=tileAt(c,r0);if(v===ST&&!canSteel)return -1;if(v===BR||v===ST)bricks++;if(v===BASE||v===SH)return -1;}}
  else{const a=Math.min(r0,r1),b=Math.max(r0,r1);for(let r=a+1;r<b;r++){const v=tileAt(c0,r);if(v===ST&&!canSteel)return -1;if(v===BR||v===ST)bricks++;if(v===BASE||v===SH)return -1;}}
  return bricks;
}
const ROLE={};TANKS.forEach(t=>ROLE[t.id]=t.roleKey);
const PRIO={def:['def','kill','base'],kill:['kill','def','base'],base:['base','kill','def']};
const ROLE_ICON={def:'🛡',kill:'⚔',base:'💥'};
function botUpdate(t,dt){
  const ai=t.ai;ai.plan-=dt;ai.react-=dt;ai.aimHold=(ai.aimHold||0)-dt;ai.bombCd=(ai.bombCd||1.5)-dt;ai.mineCd=(ai.mineCd||3)-dt;
  if(t.mines>0&&ai.mineCd<=0){ai.mineCd=2.5+Math.random()*3; // plant near home to guard it, or when an enemy is close
    const hx=G.revealed?BX(t.team):SPAWN[t.team][0][0],hy=G.revealed?BYt(t.team):10;
    const home=Math.hypot(t.x-hx,t.y-hy)<8,chased=G.tanks.some(o=>o.alive&&o.team!==t.team&&!hidden(o)&&Math.hypot(o.x-t.x,o.y-t.y)<3.5);
    if((home&&Math.random()<.5)||(chased&&Math.random()<.5)||Math.random()<.12)plantMine(t);}
  if(t.invis>0&&!(t.invisT>0)&&(ai.invCd=(ai.invCd||2)-dt)<=0){ai.invCd=1+Math.random();
    const danger=G.strikes.some(s=>s.team!==t.team&&onScreenOf(s.u,t)),near=G.tanks.some(o=>o.alive&&o.team!==t.team&&Math.hypot(o.x-t.x,o.y-t.y)<5);
    if(danger||(near&&t.hp<t.maxHp*.45))useInvis(t);}
  if(t.air>0&&ai.bombCd<=0){ai.bombCd=1+Math.random();
    const near=G.tanks.filter(o=>o.alive&&o.team!==t.team&&o.shieldT<=0&&sees(t.team,o)&&onScreenOf(t,o)).length;
    if(near>=2||(near>=1&&(ai.elite||G.bases[t.team].defUntil>G.time||t.hp<t.maxHp*.35))){useAir(t);ai.bombCd=4;}}
  t.wantFire=false;t.wantDir=-1;
  const foes=G.tanks.filter(o=>o.alive&&o.team!==t.team&&sees(t.team,o));
  if(ai.elite){ // ---- ELITE extras
    const free=d=>!tankBlocked(t,t.x+DX[d]*.55,t.y+DY[d]*.55);
    // a) sidestep incoming shells (not every time, so it is beatable)
    ai.dodgeT=(ai.dodgeT||0)-dt;
    if(ai.dodgeT>0&&ai.dodgeDir>=0){t.wantDir=ai.dodgeDir;return;}
    if((ai.dodgeCd=(ai.dodgeCd||0)-dt)<=0)for(const b of G.bullets){if(b.team===t.team||b.dead)continue;
      const dx=t.x-b.x,dy=t.y-b.y,along=DX[b.dir]*dx+DY[b.dir]*dy,side=Math.abs(DX[b.dir]?dy:dx);
      if(along>.3&&along<4.5&&side<.6){ai.dodgeCd=.5;if(Math.random()<.65){const opts=[(b.dir+1)%4,(b.dir+3)%4].filter(free);
        if(opts.length){ai.dodgeDir=opts[Math.floor(Math.random()*opts.length)];ai.dodgeT=.32;t.wantDir=ai.dodgeDir;return;}}break;}}
    // b) line up with a nearby enemy instead of waiting for it to cross its line of fire
    const near=foes.filter(o=>Math.hypot(o.x-t.x,o.y-t.y)<Math.min(7,t.w.range)).sort((a,b)=>Math.hypot(a.x-t.x,a.y-t.y)-Math.hypot(b.x-t.x,b.y-t.y))[0];
    if(near&&roleOf(t)!=='base'||near&&Math.hypot(near.x-t.x,near.y-t.y)<3.5){
      const ox=Math.abs(near.x-t.x),oy=Math.abs(near.y-t.y);
      ai.lineCd=(ai.lineCd||0)-dt;
      // only worth lining up when the shot would actually get through from there (not through the base / a wall)
      const ax=ox<oy?near.x:t.x,ay=ox<oy?t.y:near.y,lc=lineClear(ax,ay,near.x,near.y,t.w.steel),clear=lc>=0&&lc<=1;
      if(ox>=.4&&oy>=.4&&clear&&ai.lineCd<=0&&!(ai.aimHold>0)){ // not while still aiming at someone
        if(!(ai.lineT>0)||ai.lineDir==null)ai.lineDir=ox<oy?(near.x>t.x?1:3):(near.y>t.y?2:0); // pick the side-step once and stick to it (no zig-zag)
        const d=ai.lineDir;if(Math.min(ox,oy)<2.5&&free(d)){t.wantDir=d;ai.lineT=(ai.lineT||0)+dt;if(ai.lineT<1.5)return;ai.lineT=0;ai.lineCd=2;ai.lineDir=null;}else{ai.lineDir=null;ai.lineT=0;ai.lineCd=1.2;}} // blocked: follow the path for a while instead of twitching
      else if(ox<.4||oy<.4){if(ai.lineT>0)ai.lineCd=Math.max(ai.lineCd,1);ai.lineT=0;ai.lineDir=null;}} // lined up: give the shot / the path a moment before trying again
  }
  const baseTiles=tm=>{const b=G.bases[tm];return[[b.bx,b.by],[b.bx+1,b.by],[b.bx,b.by+1],[b.bx+1,b.by+1]];};
  // before the bases are revealed, "attack the base" means pushing into enemy territory
  if(!G.revealed&&(!ai.wp||Math.hypot(t.x-ai.wp[0]-.5,t.y-ai.wp[1]-.5)<1.5||G.m.g[idx(ai.wp[0],ai.wp[1])]!==E)){
    for(let k=0;k<20;k++){const c=t.team?3+Math.floor(Math.random()*(HALF-3)):COLS-1-(3+Math.floor(Math.random()*(HALF-3))),r=Math.floor(Math.random()*ROWS);if(G.m.g[idx(c,r)]===E){ai.wp=[c,r];break;}}}
  const enemyBase=G.revealed?baseTiles(1-t.team):[ai.wp||[HALF,10]];
  const ebx=G.revealed?BX(1-t.team):-99,eby=G.revealed?BYt(1-t.team):-99;
  const eGuard=baseGuarded(1-t.team); // enemy base shielded by a nearby defender: go for the defenders, not the base
  // 1) shoot at aligned enemies
  const detect=3.5+ai.skill*2+(t.w.kind==='rail'?2:0);
  let seen=false;ai.ignoreT=(ai.ignoreT||0)-dt;
  if(ai.ignoreT<=0)for(const o of foes){
    const dd=Math.hypot(o.x-t.x,o.y-t.y);
    if(dd>(o.def.stealth?3:detect)||dd>t.w.range+.5)continue;
    if(roleOf(t)==='base'&&dd>3.2&&!eGuard)continue;
    let dir=-1;const al=ai.tgt===o&&ai.aimHold>0?.6:.4; // keep aiming a moment at the same target (no shaking on the edge of the line)
    if(Math.abs(o.y-t.y)<al)dir=o.x>t.x?1:3;else if(Math.abs(o.x-t.x)<al)dir=o.y>t.y?2:0;
    if(dir<0)continue;
    const lc=lineClear(t.x,t.y,o.x,o.y,t.w.steel);if(lc<0||lc>1)continue;
    seen=true;ai.seeT=(ai.seeT||0)+dt;t.dir=dir;ai.aimHold=.35;
    if(ai.tgt!==o||o.hp<ai.tgtHp-1){ai.tgt=o;ai.focusT=0;}ai.tgtHp=o.hp;ai.focusT=(ai.focusT||0)+dt;
    if(ai.focusT>2.5){ai.focusT=0;ai.ignoreT=1.5+Math.random();}
    if(ai.seeT>=(ai.need||.3))t.wantFire=true;
    return;
  }
  if(!seen){ai.seeT=0;ai.need=.25+(1-ai.skill)*(.6+.4*Math.random());}
  // 2) shoot at enemy base if aligned
  if(!eGuard){if(Math.abs(t.y-eby)<1.0&&Math.abs(t.x-ebx)<9&&lineClear(t.x,t.y,ebx+(ebx>t.x?-.5:1.5),t.y,t.w.steel)>=0&&lineClear(t.x,t.y,ebx+(ebx>t.x?-.5:1.5),t.y,t.w.steel)<=2){t.dir=ebx>t.x?1:3;t.wantFire=true;return;}}
  // stuck / wander
  if(ai.wander>0){ai.wander-=dt;t.wantDir=ai.wdir;if(Math.random()<.04)t.wantFire=true;return;}
  // 3) plan
  if(ai.plan<=0||!ai.path.length){
    ai.plan=ai.elite?.25+Math.random()*.15:.45+Math.random()*.3;
    let goals=enemyBase;
    const dist=(a,x,y)=>Math.hypot(a.x-x,a.y-y);
    const threats=!G.revealed?[]:foes.filter(o=>dist(o,BX(t.team),BYt(t.team))<7).sort((a,b)=>dist(a,t.x,t.y)-dist(b,t.x,t.y));
    const mates=G.tanks.filter(f=>f.team===t.team&&f.alive);
    const known=foes.filter(o=>{const r=o.def.stealth?3:detect+2;return mates.some(f=>dist(f,o.x,o.y)<r)||(ROLE[t.def.id]==='kill'&&dist(t,o.x,o.y)<9);}).sort((a,b)=>dist(a,t.x,t.y)-dist(b,t.x,t.y));
    // priority order by tank type; falls through to the next job when there's nothing to do
    const myRole=roleOf(t);
    if(myRole==='def'&&defMode(t)&&!threats.length){goals=[[Math.floor(BX(t.team)+(t.team?-4:3)),Math.floor(BYt(t.team))]];}else
    for(const job of PRIO[myRole]){
      if(job==='def'&&threats.length){goals=[[Math.floor(threats[0].x),Math.floor(threats[0].y)]];break;}
      if(job==='kill'&&known.length){goals=[[Math.floor(known[0].x),Math.floor(known[0].y)]];break;}
      if(job==='base'){if(eGuard){const gs=guardsOf(1-t.team).sort((a,b)=>dist(a,t.x,t.y)-dist(b,t.x,t.y));goals=[[Math.floor(gs[0].x),Math.floor(gs[0].y)]];}else goals=enemyBase;break;}
    }
    if(ai.elite&&(goals===enemyBase||ai.lowHp)){ // Elite detours for a close power-up (repair first when hurt)
      const full=k=>(k==='air'&&t.air>=capOf(t,'calls'))||(k==='invis'&&(t.invis||0)>=capOf(t,'invis'))||(k==='mine'&&t.mines>=capOf(t,'mine'))||(k==='star'&&t.stars>=capOf(t,'star'))||(k==='fort'&&!G.revealed)||(k==='homefix'&&(!G.revealed||G.bases[t.team].hp>=G.bases[t.team].max*.9));
      const hurt=t.hp<t.maxHp*.45;ai.lowHp=hurt;
      const pw=G.powers.filter(p=>!p.taken&&!full(p.p.k)&&Math.hypot(p.x-t.x,p.y-t.y)<(hurt&&p.p.k==='repair'?12:6)).sort((a,b)=>(b.p.k==='repair'&&hurt)-(a.p.k==='repair'&&hurt)||Math.hypot(a.x-t.x,a.y-t.y)-Math.hypot(b.x-t.x,b.y-t.y))[0];
      if(pw)goals=[[Math.floor(pw.x),Math.floor(pw.y)]];}
    ai.job=goals===enemyBase?'base':'fight';
    ai.path=dijkstra(t,goals);
  }
  // 4) follow path
  while(ai.path.length){
    const [nc,nr]=ai.path[0];const cx=nc+.5,cy=nr+.5;
    if(Math.abs(cx-t.x)<.12&&Math.abs(cy-t.y)<.12){ai.path.shift();continue;}
    const v=tileAt(nc,nr);
    let dir;const ddx=cx-t.x,ddy=cy-t.y;
    if(Math.abs(ddx)>Math.abs(ddy))dir=ddx>0?1:3;else dir=ddy>0?2:0;
    { // both off by a lot (corner): keep going the way we already go instead of flip-flopping
      const hx=Math.abs(ddx)>.15?(ddx>0?1:3):-1,vy=Math.abs(ddy)>.15?(ddy>0?2:0):-1;
      if(hx>=0&&vy>=0&&(ai.lastDir===hx||ai.lastDir===vy))dir=ai.lastDir;}
    ai.lastDir=dir;
    const adjacent=Math.abs(ddx)+Math.abs(ddy)<1.25;
    if(adjacent&&(v===BR||(v===ST&&t.w.steel)||(v===BASE&&baseTeamAt(nc)!==t.team&&!eGuard))){t.dir=dir;t.wantFire=true;return;}
    if(v===BASE){ai.path=[];break;}
    t.wantDir=dir;break;
  }
  // standing around with nothing to do (no path, not shooting) -> get moving again
  if(t.wantDir<0&&!t.wantFire){ai.idleT=(ai.idleT||0)+dt;
    if(ai.idleT>.8){ai.idleT=0;const fr=[0,1,2,3].filter(d=>!tankBlocked(t,t.x+DX[d]*.5,t.y+DY[d]*.5));
      if(fr.length){ai.wdir=fr[Math.floor(Math.random()*fr.length)];ai.wander=.45;}ai.path=[];ai.plan=0;ai.wp=null;}}
  else ai.idleT=0;
  // stuck detection
  if(t.wantDir>=0){
    if(Math.hypot(t.x-ai.lx,t.y-ai.ly)<.01){ai.stuckT+=dt;if(ai.stuckT>.6){ai.stuckT=0;ai.wander=.4+Math.random()*.4;const fr=[0,1,2,3].filter(d=>d!==t.wantDir&&!tankBlocked(t,t.x+DX[d]*.5,t.y+DY[d]*.5));ai.wdir=fr.length?fr[Math.floor(Math.random()*fr.length)]:Math.floor(Math.random()*4);ai.path=[];}}
    else ai.stuckT=0;
  }
  ai.lx=t.x;ai.ly=t.y;
}

// ================= INPUT =================
const input={dir:-1,fire:false,keys:[],joy:null,fireId:null,queued:-1,qT:0};
const KEYDIR={ArrowUp:0,KeyW:0,ArrowRight:1,KeyD:1,ArrowDown:2,KeyS:2,ArrowLeft:3,KeyA:3};
addEventListener('keydown',e=>{
  if(!G)return;
  if(e.code in KEYDIR){const d=KEYDIR[e.code];input.keys=input.keys.filter(k=>k!==d);input.keys.push(d);input.queued=(d+1)%4;input.qT=1.5;e.preventDefault();}
  if(e.code==='Space'||e.code==='KeyJ'||e.code==='KeyK'){if(!e.repeat)fireDown();e.preventDefault();}
  if(e.code==='Escape'||e.code==='KeyP')togglePause();
  if(e.code==='KeyB'&&!e.repeat)act('air');
  if(e.code==='KeyM'&&!e.repeat)act('mine');
  if(e.code==='KeyI'&&!e.repeat)act('invis');
});
addEventListener('keyup',e=>{
  if(e.code in KEYDIR){const d=KEYDIR[e.code];input.keys=input.keys.filter(k=>k!==d);}
  if(e.code==='Space'||e.code==='KeyJ'||e.code==='KeyK')fireUp();
});
function fireBtn(){return FIRE;}
cv.addEventListener('touchstart',e=>{audioInit();if(!G||G.paused||G.over)return;e.preventDefault();
  for(const tc of e.changedTouches){const fb=fireBtn();
    if(G.cut){if(Math.hypot(tc.clientX-INVB.x,tc.clientY-INVB.y)<INVB.r+10)act('invis');continue;} // only 👻 works during a cutscene
    if(tc.clientX>=VX&&tc.clientX<=VX+VW&&tc.clientY>=VY&&tc.clientY<=VY+VW){togglePause();$('pRetry').style.display=G.cfg.lan?'none':'';return;} // tap on the battlefield = pause
    if(Math.hypot(tc.clientX-AIRB.x,tc.clientY-AIRB.y)<AIRB.r+8){act('air');}
    else if(Math.hypot(tc.clientX-MINEB.x,tc.clientY-MINEB.y)<MINEB.r+8){act('mine');}
    else if(Math.hypot(tc.clientX-INVB.x,tc.clientY-INVB.y)<INVB.r+8){act('invis');}
    else if(tc.clientX>splitX()){input.fireId=tc.identifier;fireDown();}
    else if(!input.joy&&tc.clientX<=splitX()){input.joy={id:tc.identifier,ox:JOY.x,oy:JOY.y,x:tc.clientX,y:tc.clientY};joyFollow(input.joy,true);const d=readPlayer().d;if(d>=0){input.queued=d;input.qT=1.5;}}}
},{passive:false});
cv.addEventListener('touchmove',e=>{e.preventDefault();for(const tc of e.changedTouches){if(input.joy&&tc.identifier===input.joy.id){input.joy.x=tc.clientX;input.joy.y=tc.clientY;joyFollow(input.joy);{const d=readPlayer().d;if(d>=0){input.queued=d;input.qT=1.5;}}}}},{passive:false});
function tend(e){for(const tc of e.changedTouches){if(input.joy&&tc.identifier===input.joy.id)input.joy=null;if(tc.identifier===input.fireId){input.fireId=null;fireUp();}}}
cv.addEventListener('touchend',tend);cv.addEventListener('touchcancel',tend);
// mouse (desktop testing)
cv.addEventListener('mousedown',e=>{audioInit();if(!G||G.paused||G.over)return;if(!G.cut&&e.clientX>=VX&&e.clientX<=VX+VW&&e.clientY>=VY&&e.clientY<=VY+VW){togglePause();$('pRetry').style.display=G.cfg.lan?'none':'';return;}if(e.clientX>splitX())fireDown();else input.joy={id:'m',ox:JOY.x,oy:JOY.y,x:e.clientX,y:e.clientY};});
addEventListener('mousemove',e=>{if(input.joy&&input.joy.id==='m'){input.joy.x=e.clientX;input.joy.y=e.clientY;}});
addEventListener('mouseup',()=>{if(input.charging)fireUp();if(input.joy&&input.joy.id==='m')input.joy=null;});
// the joystick follows the thumb a little: its centre may drift up to 40% of its radius from home,
// so a thumb that lands off-centre or slides past the rim still steers cleanly (it never wanders off)
function joyFollow(j,start){const lim=JR*.4,hx=JOY.x,hy=JOY.y;
  if(start){const dx=j.x-hx,dy=j.y-hy,L=Math.hypot(dx,dy),k=L>lim?lim/L:1;j.ox=hx+dx*k;j.oy=hy+dy*k;return;}
  const dx=j.x-j.ox,dy=j.y-j.oy,L=Math.hypot(dx,dy);if(L<=JR)return; // finger past the rim: pull the centre along behind it
  j.ox+=dx*(1-JR/L);j.oy+=dy*(1-JR/L);const ex=j.ox-hx,ey=j.oy-hy,E=Math.hypot(ex,ey);if(E>lim){j.ox=hx+ex*lim/E;j.oy=hy+ey*lim/E;}}
function readPlayer(){
  let d=-1,keep=-1;
  if(input.joy){const dx=input.joy.x-input.joy.ox,dy=input.joy.y-input.joy.oy,ax=Math.abs(dx),ay=Math.abs(dy);
    if(Math.hypot(dx,dy)>JR*.12){const H_=dx>0?1:3,V_=dy>0?2:0,lo=Math.min(ax,ay),hi=Math.max(ax,ay);
      if(lo<hi*.45){d=ax>ay?H_:V_;input.diag=null;} // clearly one direction
      else{ // diagonal: predictive turn -> head for the NEW direction, keep rolling the old one until the turn opens
        const D=input.diag;
        if(!D||!((D.want===H_&&D.keep===V_)||(D.want===V_&&D.keep===H_))){
          const cur=G&&G.player?(G.player.dir+3)%4:-1; // world -> screen
          let want,kp;if(cur===H_){want=V_;kp=H_;}else if(cur===V_){want=H_;kp=V_;}else{want=ax>ay?H_:V_;kp=want===H_?V_:H_;}
          input.diag={want,keep:kp};}
        d=input.diag.want;keep=input.diag.keep;}}
    else input.diag=null;
    input.lastD=d;}
  if(d<0&&input.keys.length){d=input.keys[input.keys.length-1];
    if(input.keys.length>1){const o=input.keys[input.keys.length-2];if(o%2!==d%2)keep=o;}} // keyboard: two keys = predictive turn too
  if(d>=0)d=(d+1)%4; // screen -> world (map is rotated)
  if(keep>=0)keep=(keep+1)%4;
  return{d,keep,f:false};
}

// ================= PLAYER DRIVING =================
// Hold the joystick to drive. Turns are buffered and taken at the next opening; short taps turn in place.
function canTurn(t,q){
  const horiz=t.dir===1||t.dir===3;
  const cx=horiz?Math.round(t.x-.5)+.5:t.x, cy=horiz?t.y:Math.round(t.y-.5)+.5;
  if(Math.abs(horiz?t.x-cx:t.y-cy)>.42)return false;
  const v=tileAt(Math.floor(cx)+DX[q],Math.floor(cy)+DY[q]);
  return !solidForTank(v);
}
// manual fire: tap = 1 shot; hold to charge (0.25s..1.25s) and release for a big shot
function splitX(){return (JOY.x+JR+FIRE.x-FIRE.r)/2;}
function fireDown(){input.charging=true;input.chargeT=0;input.tfire=true;}
function fireUp(){if(!input.charging)return;input.charging=false;input.tfire=false;const c=Math.max(0,Math.min(1,(input.chargeT-.25)/1));input.shot={c,ttl:.35};}
function playerControl(t,dt,inp,p){
  inp=inp||input;p=p||readPlayer();t.wantFire=false;t.wantDir=-1;
  if(inp.charging)inp.chargeT+=dt;
  if(inp.shot){inp.shot.ttl-=dt;if(t.cool<=0&&t.frozenT<=0&&t.stunT<=0){
      if(t.w.kind==='flame'&&!inp.shot.c){t.burst=6;}else fire(t,inp.shot.c);inp.shot=null;}
    else if(inp.shot.ttl<=0)inp.shot=null;}
  if(t.burst>0&&t.cool<=0){fire(t);t.burst--;}
  if(p.keep>=0&&p.d!==t.dir&&t.dir===p.keep&&!canTurn(t,p.d)&&!t.stuck)p.d=p.keep; // diagonal: keep going until the turn opens
  if(p.d>=0){inp.queued=p.d;inp.qT=1.5;}
  inp.qT-=dt;if(inp.qT<=0)inp.queued=-1;
  const driving=p.d>=0; // moves only while the joystick/keys are held
  const q=inp.queued;
  if(q>=0&&q!==t.dir){
    // always face where the joystick points; if that way is blocked the tank stops there facing it
    t.dir=q;t.vel=(t.vel||0)*(canTurn(t,q)||q===(t.dir+2)%4?.85:.4);inp.queued=-1;
  }else if(q===t.dir)inp.queued=-1;
  if(t.stunT>0||t.frozenT>0){t.vel=0;t.wantFire=false;return;}
  const target=driving?tankSpeed(t.def)*(t.slowT>0?.5:1)*(t.speedT>0?1.6:1):0;
  t.vel=t.vel||0;t.vel+=(target-t.vel)*Math.min(1,dt*(target>t.vel?8:16));
  if(t.vel>.03){const mv=moveTank(t,t.dir,t.vel*dt);t.movingNow=mv>0;t.stuck=!mv;if(!mv)t.vel*=.3;}
  else t.movingNow=false;
  t.moving=t.movingNow;
}
// ================= UPDATE =================
// ---- split-screen cutscene: game pauses, screen splits diagonally, message on black, closes, game resumes (5s)
function startCut(text,onEnd,quiet){G.cut={text,t:0,dur:5,onEnd,snap:null};input.charging=false;input.joy=null;input.tfire=false;if(!quiet)sfx('jets');}
function update(dt){
  if(!G||G.paused)return;
  if(G.cut){G.cut.t+=dt;if(G.cut.t>=G.cut.dur){const f=G.cut.onEnd;G.cut=null;if(f)f();}return;}
  G.time+=dt;G.shake=Math.max(0,G.shake-dt);
  for(const t of G.tanks){
    if(!t.alive){if(t.lives>0){t.respawnT-=dt;if(t.respawnT<=0){const sp=SPAWN[t.team][t.slot];t.x=sp[0];t.y=sp[1];
      if(tankBlocked(t,t.x,t.y)){ /* spawn point covered (shield blocks, base wall, a tank): use the nearest free spot */
        let best=null;for(let r=1;r<=6&&!best;r++)for(let dx=-r;dx<=r&&!best;dx++)for(let dy=-r;dy<=r;dy++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
          const nx=sp[0]+dx,ny=sp[1]+dy;if(!tankBlocked(t,nx,ny)){best=[nx,ny];break;}}
        if(best){t.x=best[0];t.y=best[1];}}
      if(tankBlocked(t,t.x,t.y)){ /* nowhere free yet: try again shortly */ t.respawnT=.3;} else {if(t.nextDef){t.def=t.nextDef;t.w=weapon(t.def);t.nextDef=null;t.ai.path=[];}t.stars=0;t.maxHp=Math.round(t.def.gHP*(t.team===1?G.eMul:1));if(t.isPlayer)sfx('spawn');t.ai.defRoll=Math.random()<.75;t.alive=true;t.hp=t.maxHp;t.shieldT=3;t.dir=t.team?3:1;t.ang=t.dir*Math.PI/2;t.vel=0;t.ai.path=[];}}}continue;}
    {const tg=t.dir*Math.PI/2;t.ang=t.ang===undefined?tg:t.ang;let df=((tg-t.ang)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI;t.ang+=df*Math.min(1,dt*22);}
    if(t.puff>0)t.puff=Math.max(0,t.puff-dt*5.5);
    t.cool-=dt;t.shieldT-=dt;t.rapidT-=dt;t.slowT-=dt;t.stunT-=dt;t.frozenT-=dt;t.speedT-=dt;t.invisT-=dt;t.bigShield-=dt;t.revealT=(t.revealT||0)-dt;t.flash-=dt;
    if(tileStuck(t.x,t.y)){t.stuckT=(t.stuckT||0)+dt;if(t.stuckT>.4){unstick(t);t.stuckT=0;}}else t.stuckT=0; // never stay trapped inside a wall/shield
    if(t.speedT>0&&t.moving&&Math.random()<.5)G.parts.push({x:t.x-DX[t.dir]*.45,y:t.y-DY[t.dir]*.45,vx:0,vy:0,life:.3,max:.3,c:'rgba(103,232,249,.55)',s:.18});
    if(t.isPlayer){playerControl(t,dt);}else if(t.remote)playerControl(t,dt,t.rin,{d:t.rin.d,keep:t.rin.keep});else botUpdate(t,dt); // remote = Wi-Fi player driven by the network
    if(t.stunT>0||t.frozenT>0)continue;
    if(t.wantDir>=0){const sp=tankSpeed(t.def)*(t.slowT>0?.5:1)*(t.speedT>0?1.6:1);moveTank(t,t.wantDir,sp*dt);t.moving=true;}else t.moving=false;
    if(t.isPlayer||t.remote){}
    else if(t.ai.chargeGoal>0){ // AI holding a charged shot (Veteran / Elite)
      t.ai.chargeT+=dt;if(t.ai.chargeT>=t.ai.chargeGoal){fire(t,Math.max(0,Math.min(1,(t.ai.chargeT-.25)/1)));t.ai.chargeGoal=0;t.ai.chargeT=0;}}
    else if(t.wantFire&&t.cool<=0){
      if(t.w.kind!=='flame'&&Math.random()<(t.botCharge!=null?t.botCharge:G.botCharge)){t.ai.chargeGoal=.6+Math.random()*.65;t.ai.chargeT=0;}else fire(t);}
    // powerups
    for(const p of G.powers)if(!p.taken&&Math.abs(p.x-t.x)<.7&&Math.abs(p.y-t.y)<.7){
      const k=p.p.k,full=(k==='air'&&t.air>=capOf(t,'calls'))||(k==='invis'&&(t.invis||0)>=capOf(t,'invis'))||(k==='mine'&&t.mines>=capOf(t,'mine'))||(k==='star'&&t.stars>=capOf(t,'star'));
      if(!full){p.taken=1;applyPower(t,p.p);}
      else if(t.isPlayer&&!(p.fullT>G.time)){p.fullT=G.time+3;const ic=({air:'✈️',invis:'👻',mine:'🧨',star:'⭐'})[k],uk=k==='air'?'calls':k,canUp=lvOf(t.def.id,uk)<UPG[uk].max;note(canUp?`Upgrade your tank to carry more ${ic}`:`You can't hold any more ${ic}!`,'R');}}
  }
  updateBullets(dt);
  G.powers=G.powers.filter(p=>!p.taken&&(p.t-=dt)>0);
  G.pwT-=dt;if(G.pwT<=0){G.pwT=5.5;spawnPower();} // one power-up every 5.5 seconds
  // ---- 3-minute base limit (starts when the bases appear): warning at 1:00, countdown from 0:15, then the team with more kills wins (tie: more damage on the enemy base; still tied: draw)
  if(!G.over){const left=matchLeft();
    if(left<=60&&!G.warn60){G.warn60=1;note('⏱️ 1 minute left!','C');playClip('oneminute','siren');}
    if(left<=15&&left>0){const n=Math.ceil(left);if(n!==G.cdN){G.cdN=n;note(`⏱️ ${n}`,'C');sfx(n<=5?'tickHi':'tick');}} // countdown beep every second, higher for the last 5
    if(left<=0&&!G.sudden){const k0=teamKills(0),k1=teamKills(1),d0=1-G.bases[1].hp/G.bases[1].max,d1=1-G.bases[0].hp/G.bases[0].max;
      const w=k0!==k1?(k0>k1?0:1):Math.abs(d0-d1)>1e-6?(d0>d1?0:1):-1;
      if(w>=0)finishMatch(w,'time');
      else{G.sudden=true;note('⚡ SUDDEN DEATH! First kill wins','C');sfx('siren');}}} // still tied: sudden death
  if(!G.revealed&&!G.revealPending&&(teamKills(0)+teamKills(1)>=10||G.time>=REVEAL_T)){G.revealPending=true;startCut('Bases are now visible.\nYou have 3 minutes to destroy the enemy!',revealBases);playClip('reveal');}
  if(G.mineShout>0)G.mineShout-=dt;
  updateBaseBoom(dt);updateFx(dt);updateStrikes(dt);updateMines(dt);
  for(const bs of G.bases){bs.flash=Math.max(0,bs.flash-dt);}
  for(let tm=0;tm<2;tm++)if(G.fort[tm]>0){G.fort[tm]-=dt;if(G.fort[tm]<=0)setRing(tm,BR);}
  for(let tm=0;tm<2;tm++)if(G.sight[tm]>0)G.sight[tm]-=dt;
  for(const h of G.shieldHit)h.t-=dt;G.shieldHit=G.shieldHit.filter(h=>h.t>0);
  for(const p of G.parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.92;p.vy*=.92;p.life-=dt;}
  G.parts=G.parts.filter(p=>p.life>0);
  if(G.msgT>0)G.msgT-=dt;
}

// ================= RENDER =================
// ---- cartoon tiles: rounded outer corners, outlines only on exposed edges, merged with same-type neighbours
function rpath(c,x0,y0,x1,y1,r,tl,tr,br,bl){
  c.beginPath();c.moveTo(x0+(tl?r:0),y0);c.lineTo(x1-(tr?r:0),y0);if(tr)c.arcTo(x1,y0,x1,y0+r,r);else c.lineTo(x1,y0);
  c.lineTo(x1,y1-(br?r:0));if(br)c.arcTo(x1,y1,x1-r,y1,r);else c.lineTo(x1,y1);
  c.lineTo(x0+(bl?r:0),y1);if(bl)c.arcTo(x0,y1,x0,y1-r,r);else c.lineTo(x0,y1);
  c.lineTo(x0,y0+(tl?r:0));if(tl)c.arcTo(x0,y0,x0+r,y0,r);else c.lineTo(x0,y0);c.closePath();
}
function rr(c,x,y,w,h,r){rpath(c,x,y,x+w,y+h,Math.min(r,w/2,h/2),1,1,1,1);}
function tileShape(c2,x,y,s,nb,inset){
  const o=inset,r=s*.3;
  rpath(c2,x+(nb.l?0:o),y+(nb.u?0:o),x+s-(nb.r?0:o),y+s-(nb.d?0:o),Math.max(1,r-o*.5),!nb.u&&!nb.l,!nb.u&&!nb.r,!nb.d&&!nb.r,!nb.d&&!nb.l);
}
function drawTile(c2,v,hp,x,y,s,th,nb){
  const ol=Math.max(2,s*.07);
  // soft drop shadow (towards the bottom of the rotated screen)
  if(v!==WA){c2.fillStyle='rgba(0,0,0,.16)';tileShape(c2,x-s*.07,y,s,nb,0);c2.fill();}
  // outline
  c2.fillStyle=v===WA?'rgba(255,255,255,.75)':'rgba(30,20,40,.6)';tileShape(c2,x,y,s,nb,0);c2.fill();
  c2.save();tileShape(c2,x,y,s,nb,ol);c2.clip();
  if(v===BR){
    c2.fillStyle=th.m;c2.fillRect(x,y,s,s);
    const gap=Math.max(1.2,s*.045),bh=s/2;
    for(let i=0;i<2;i++){
      const xs=i===0?[0,.5]:[-.25,.25,.75];
      for(const f of xs){const bx=x+f*s+gap/2,by=y+i*bh+gap/2,bw=s/2-gap,bhh=bh-gap;
        c2.fillStyle=th.b;rr(c2,bx,by,bw,bhh,s*.08);c2.fill();
        c2.fillStyle='rgba(255,255,255,.28)';rr(c2,bx+bw*.08,by+bhh*.1,bw*.84,bhh*.28,s*.05);c2.fill();
        c2.fillStyle='rgba(0,0,0,.12)';c2.fillRect(bx,by+bhh*.78,bw,bhh*.22);}
    }
    if(hp===1){c2.strokeStyle='rgba(40,20,20,.65)';c2.lineWidth=Math.max(1.5,s*.05);c2.lineCap='round';c2.beginPath();c2.moveTo(x+s*.25,y+s*.1);c2.lineTo(x+s*.45,y+s*.4);c2.lineTo(x+s*.32,y+s*.58);c2.lineTo(x+s*.6,y+s*.9);c2.stroke();}
  }else if(v===ST){
    const g=c2.createLinearGradient(x,y,x+s,y+s);g.addColorStop(0,'#ffffff');g.addColorStop(1,th.s);c2.fillStyle=g;c2.fillRect(x,y,s,s);
    c2.fillStyle='rgba(255,255,255,.7)';rr(c2,x+s*.16,y+s*.14,s*.68,s*.18,s*.09);c2.fill();
    c2.fillStyle='#94a3b8';for(const [a,b] of [[.24,.26],[.76,.26],[.24,.76],[.76,.76]]){c2.beginPath();c2.arc(x+s*a,y+s*b,s*.065,0,6.3);c2.fill();}
    c2.fillStyle='#fff';for(const [a,b] of [[.22,.24],[.74,.24],[.22,.74],[.74,.74]]){c2.beginPath();c2.arc(x+s*a,y+s*b,s*.025,0,6.3);c2.fill();}
    if(hp===1){c2.strokeStyle='#334155';c2.lineWidth=Math.max(1.5,s*.05);c2.lineCap='round';c2.beginPath();c2.moveTo(x+s*.15,y+s*.35);c2.lineTo(x+s*.45,y+s*.55);c2.lineTo(x+s*.8,y+s*.42);c2.stroke();}
  }else if(v===WA){
    c2.fillStyle=th.w;c2.fillRect(x,y,s,s);
    c2.fillStyle='rgba(255,255,255,.18)';c2.beginPath();c2.arc(x+s*.3,y+s*.3,s*.14,0,6.3);c2.fill();
  }else if(v===SH){
    const g=c2.createRadialGradient(x+s/2,y+s/2,s*.1,x+s/2,y+s/2,s*.75);g.addColorStop(0,'#7cc4ff');g.addColorStop(1,'#1e40af');c2.fillStyle=g;c2.fillRect(x,y,s,s);
    c2.strokeStyle='rgba(219,234,254,.75)';c2.lineWidth=Math.max(1,s*.045);
    for(let k=0;k<2;k++)for(let j=0;j<2;j++){const cx=x+s*(.27+.46*j),cy=y+s*(.27+.46*k),R=s*.19;c2.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;c2.lineTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);}c2.closePath();c2.stroke();}
    c2.fillStyle='rgba(255,255,255,.35)';rr(c2,x+s*.15,y+s*.1,s*.7,s*.14,s*.07);c2.fill();
  }
  c2.restore();
}
function renderLayer(){
  const m=G.m,th=m.theme;
  if(!G.layer){G.layer=document.createElement('canvas');}
  const ls=Math.min(DPR,6000/(T*COLS)); // keep under iOS canvas limits
  const L=G.layer,w=Math.round(T*COLS*ls),h=Math.round(T*ROWS*ls);
  const full=G.layerTile!==T||G.layerScale!==ls||L.width!==w||L.height!==h;
  if(full){L.width=w;L.height=h;G.layerTile=T;G.layerScale=ls;}
  const c2=L.getContext('2d');
  function paint(c0,r0,c1,r1){
    c2.save();
    // Clip in backing pixels so adjacent updates meet at exactly the same edge.
    c2.setTransform(1,0,0,1,0,0);
    const px=n=>Math.round(n*T*ls);
    c2.beginPath();c2.rect(px(c0),px(r0),px(c1)-px(c0),px(r1)-px(r0));c2.clip();
    c2.setTransform(ls,0,0,ls,0,0);
    c0=Math.max(0,c0-1);r0=Math.max(0,r0-1);
    c1=Math.min(COLS,c1+1);r1=Math.min(ROWS,r1+1);
    for(let r=r0;r<r1;r++)for(let c=c0;c<c1;c++){c2.fillStyle=(r+c)%2?th.g:th.g2;c2.fillRect(c*T,r*T,T+.5,T+.5);}
    const R=rng(7);c2.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<120;i++){c2.beginPath();c2.arc(R()*COLS*T,R()*ROWS*T,T*.04+R()*T*.04,0,6.3);c2.fill();}
    const grp=v=>v===BR?1:v===ST?2:v===WA?3:v===SH?4:0;
    const same=(c,r,g)=>c>=0&&r>=0&&c<COLS&&r<ROWS&&grp(m.g[idx(c,r)])===g;
    // draw water first, then solid blocks (so shadows fall on ground/water)
    for(const pass of [3,1,2,4])for(let r=r0;r<r1;r++)for(let c=c0;c<c1;c++){const v=m.g[idx(c,r)];const g=grp(v);if(g!==pass)continue;
      drawTile(c2,v,m.h[idx(c,r)],c*T,r*T,T,th,{u:same(c,r-1,g),d:same(c,r+1,g),l:same(c-1,r,g),r:same(c+1,r,g)});}
    c2.restore();
  }
  if(full){
    for(let r=0;r<ROWS;r+=terrainSection)for(let c=0;c<COLS;c+=terrainSection){
      m.changedSections.add(Math.floor(r/terrainSection)*sectionColumns+Math.floor(c/terrainSection));
    }
  }
  for(const key of m.changedSections){
    const c=(key%sectionColumns)*terrainSection,r=Math.floor(key/sectionColumns)*terrainSection;
    paint(c,r,Math.min(COLS,c+terrainSection),Math.min(ROWS,r+terrainSection));
  }
  m.changedSections.clear();
  G.dirty=0;
}
function drawBase(team){
  const bs=G.bases[team];if(!G.revealed)return;const x=bs.bx*T,y=bs.by*T,s=2*T;
  ctx.save();
  if(bs.hp<=0&&G.baseBoom&&G.baseBoom.t>1.1){ctx.fillStyle='rgba(30,25,25,.85)';ctx.beginPath();ctx.ellipse(x+s/2,y+s/2,s*.62,s*.55,0,0,6.3);ctx.fill();
    ctx.fillStyle='#4b4038';for(const [a,b,r] of [[.3,.35,.14],[.68,.3,.1],[.55,.7,.16],[.25,.7,.09]]){ctx.beginPath();ctx.arc(x+s*a,y+s*b,s*r,0,6.3);ctx.fill();}ctx.restore();return;}
  ctx.fillStyle=bs.hp>0?'#1f2a44':'#333';roundRect(x+2,y+2,s-4,s-4,T*.3);ctx.fill();
  ctx.fillStyle=bs.hp>0?TEAM_COL[team]:'#555';roundRect(x+T*.18,y+T*.18,s-T*.36,s-T*.36,T*.25);ctx.fill();
  // star emblem
  ctx.fillStyle=bs.hp>0?'#fff':'#777';ctx.beginPath();const cx=x+s/2,cy=y+s/2,R1=T*.62,R2=T*.26;
  for(let i=0;i<10;i++){const a=i*Math.PI/5,rr=i%2?R2:R1;ctx.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}ctx.fill();
  ctx.restore();
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function zap(x1,y1,x2,y2,a){ // jagged lightning line
  const n=Math.max(4,Math.round(Math.hypot(x2-x1,y2-y1)/(T*.35)));ctx.save();ctx.shadowColor='#60a5fa';ctx.shadowBlur=12;
  for(const [w,c] of [[T*.12,`rgba(96,165,250,${a})`],[T*.04,`rgba(255,255,255,${a})`]]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);
    for(let i=1;i<n;i++){const k=i/n;ctx.lineTo(x1+(x2-x1)*k+(Math.random()-.5)*T*.35,y1+(y2-y1)*k+(Math.random()-.5)*T*.35);}ctx.lineTo(x2,y2);ctx.stroke();}
  ctx.restore();
}
const roleCol=t=>t.isPlayer?'#facc15':t.team?'#ff3b5c':'#22d3ee';
function drawElecShield(x,y,R,big){const pulse=.5+.5*Math.sin(G.time*18);ctx.save();
    const g=ctx.createRadialGradient(x,y,R*.4,x,y,R*1.25);g.addColorStop(0,'rgba(59,130,246,0)');g.addColorStop(.7,`rgba(59,130,246,${(big?.35:.22)+.12*pulse})`);g.addColorStop(1,'rgba(147,197,253,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,R*1.25,0,6.3);ctx.fill();
    ctx.shadowColor='#3b82f6';ctx.shadowBlur=big?22:14;ctx.strokeStyle=`rgba(191,219,254,${.55+.35*pulse})`;ctx.lineWidth=Math.max(2,T*(big?.07:.05));ctx.beginPath();ctx.arc(x,y,R,0,6.3);ctx.stroke();
    for(let k=0;k<(big?7:5);k++){const a0=Math.random()*6.28,len=.7+Math.random()*1.3;ctx.strokeStyle=k%2?'#ffffff':'#60a5fa';ctx.lineWidth=Math.max(1.5,T*(big?.06:.045));ctx.beginPath();
      for(let i=0;i<=8;i++){const a=a0+len*i/8,rr=R+(Math.random()-.5)*T*.22;ctx.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}ctx.stroke();}
    for(let k=0;k<(big?3:1);k++)if(Math.random()<.6){const a=Math.random()*6.28;ctx.strokeStyle='#e0f2fe';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*R,y+Math.sin(a)*R);
      ctx.lineTo(x+Math.cos(a)*(R+T*.3)+(Math.random()-.5)*T*.25,y+Math.sin(a)*(R+T*.3)+(Math.random()-.5)*T*.25);ctx.stroke();}
    ctx.restore();}
function drawTank(t){
  const x=t.x*T,y=t.y*T,s=T*1.3;
  ctx.save();ctx.translate(x,y);
  // team ring
  const rc=roleCol(t);
  ctx.fillStyle=rc+'66';ctx.beginPath();ctx.arc(0,0,T*.56,0,6.3);ctx.fill();
  ctx.strokeStyle=rc;ctx.lineWidth=Math.max(2,T*.07);ctx.stroke();
  if(t.team===1){ctx.setLineDash([T*.12,T*.08]);ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(1,T*.03);ctx.beginPath();ctx.arc(0,0,T*.64,0,6.3);ctx.stroke();ctx.setLineDash([]);}
  ctx.rotate(t.ang===undefined?t.dir*Math.PI/2:t.ang);
  if(t.puff>0){const k=Math.sin(t.puff*Math.PI);const sc=1+.16*k;ctx.scale(sc,sc*(1+.04*k));}
  if(t.def.stealth)ctx.globalAlpha=t.team===0?.8:.55;
  if(t.invisT>0)ctx.globalAlpha=.4+.1*Math.sin(G.time*12);
  const im=battleImage(SPRITES[t.def.id].top);if(fxOk(im)){ctx.shadowColor=rc;ctx.shadowBlur=lowGraphics?0:T*.35;const S=s*(im.naturalWidth>128?im.naturalWidth/128:1);ctx.drawImage(im,-S/2,-S/2,S,S);ctx.shadowBlur=0;} /* tanks 51-100: bigger canvas so the hull matches the others */
  if(t.flash>0&&fxOk(im)){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.6;ctx.drawImage(im,-s/2,-s/2,s,s);}
  ctx.restore();
  if(G.revealed&&t.alive&&inHomeShield(t)&&!(t.shieldT>0)){ctx.save();ctx.strokeStyle=`rgba(147,197,253,${.45+.2*Math.sin(G.time*5)})`;ctx.lineWidth=Math.max(2,T*.06);ctx.beginPath();ctx.arc(x,y,T*.62,0,6.3);ctx.stroke();ctx.restore();} // 🛡 home armor (-60% damage)
  if(t.shieldT>0){const big=t.bigShield>0;drawElecShield(x,y,T*(big?.74:.66),big);} // glowing blue electric shield (stronger when it comes from the power-up)
  if(isCharging(t)){ctx.save();ctx.strokeStyle=`rgba(239,68,68,${.55+.4*Math.sin(G.time*18)})`;ctx.lineWidth=Math.max(2,T*.07);ctx.setLineDash([T*.1,T*.07]);ctx.beginPath();ctx.arc(x,y,T*.7,0,6.3);ctx.stroke();ctx.restore();}
  if(t.frozenT>0){ctx.fillStyle='rgba(148,163,184,.5)';ctx.beginPath();ctx.arc(x,y,T*.55,0,6.3);ctx.fill();ctx.strokeStyle='#e2e8f0';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.stroke();ctx.setLineDash([]);}
  if(t.stunT>0){ctx.strokeStyle='#bae6fd';ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<6;i++){ctx.lineTo(x+(Math.random()-.5)*T,y+(Math.random()-.5)*T);}ctx.stroke();}
  if(t.slowT>0){ctx.fillStyle='rgba(132,255,58,.35)';ctx.beginPath();ctx.arc(x,y,T*.5,0,6.3);ctx.fill();}
}
// each tank's own shell + airstrike plane art (fx_b_tXX / fx_p_tXX); tanks without art keep the drawn look
const fxOk=im=>im&&im.complete&&im.naturalWidth>0;
function drawBulletArt(b,im){ // art points up (nose at the top, flame trail below); turn it to the travel direction
  const big=b.big||1,h=T*(b.kind==='rocket'||b.kind==='rail'?1.15:.95)*big,w=h*im.naturalWidth/im.naturalHeight;
  ctx.save();ctx.translate(b.x*T,b.y*T);ctx.rotate(Math.atan2(DX[b.dir],-DY[b.dir]));
  if(b.charge){ctx.shadowColor='#fbbf24';ctx.shadowBlur=18;}
  ctx.drawImage(im,-w/2,-h*.22,w,h);ctx.restore();
  if(b.charge&&Math.random()<.7)G.parts.push({x:b.x,y:b.y,vx:0,vy:0,life:.25,max:.25,c:'#fdba74',s:.1*b.big});}
function drawBullet(b){
  const x=b.x*T,y=b.y*T;
  const art=b.kind!=='flame'&&battleImage(ASSETS['fx_b_'+b.tid]);
  if(fxOk(art))return drawBulletArt(b,art);
  if(b.charge){const r=T*.13*b.big;ctx.save();ctx.shadowColor='#fbbf24';ctx.shadowBlur=18;const g=ctx.createRadialGradient(x,y,0,x,y,r*1.4);g.addColorStop(0,'#fff');g.addColorStop(.45,'#fde047');g.addColorStop(1,'rgba(249,115,22,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*1.4,0,6.3);ctx.fill();ctx.restore();
    if(Math.random()<.7)G.parts.push({x:b.x,y:b.y,vx:0,vy:0,life:.25,max:.25,c:'#fdba74',s:.1*b.big});return;}
  if(b.kind==='flame'){const k=b.trav/b.range;ctx.fillStyle=`rgba(255,${Math.floor(200-150*k)},40,${.85-.6*k})`;ctx.beginPath();ctx.arc(x,y,T*(.14+.28*k),0,6.3);ctx.fill();return;}
  ctx.save();
  if(b.kind==='rail'){ctx.strokeStyle='#67e8f9';ctx.lineWidth=T*.14;ctx.shadowColor='#22d3ee';ctx.shadowBlur=10;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-DX[b.dir]*T*.9,y-DY[b.dir]*T*.9);ctx.stroke();}
  else{const col={shell:'#fff36b',rocket:'#ff8a3d',toxic:'#84ff3a',shock:'#7dd3fc',ice:'#e0f2fe'}[b.kind]||'#fff';
    ctx.fillStyle=col;ctx.shadowColor=col;ctx.shadowBlur=8;ctx.beginPath();ctx.arc(x,y,T*(b.kind==='rocket'?.16:.12),0,6.3);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,T*.05,0,6.3);ctx.fill();}
  ctx.restore();
}
function drawBushes(){
  const th=G.m.theme;
  const half=VT/2+1;
  const c0=Math.max(0,Math.floor(COLS-camV-half)),c1=Math.min(COLS,Math.ceil(COLS-camV+half));
  const r0=Math.max(0,Math.floor(camU-half)),r1=Math.min(ROWS,Math.ceil(camU+half));
  for(let r=r0;r<r1;r++)for(let c=c0;c<c1;c++)if(G.m.g[idx(c,r)]===BU){
    const x=c*T,y=r*T;
    ctx.fillStyle='rgba(20,40,20,.35)';for(const [a,b,rr2] of [[.25,.25,.3],[.75,.25,.3],[.25,.75,.3],[.75,.75,.3]]){ctx.beginPath();ctx.arc(x+a*T,y+b*T,rr2*T,0,6.3);ctx.fill();}
    ctx.fillStyle=th.u;for(const [a,b,rr2] of [[.25,.25,.27],[.75,.25,.27],[.25,.75,.27],[.75,.75,.27],[.5,.5,.3]]){ctx.beginPath();ctx.arc(x+a*T,y+b*T,rr2*T,0,6.3);ctx.fill();}
    ctx.fillStyle=th.u2;for(const [a,b,rr] of [[.25,.25,.24],[.75,.3,.22],[.3,.75,.22],[.72,.72,.25],[.5,.5,.2]]){ctx.beginPath();ctx.arc(x+a*T,y+b*T,rr*T,0,6.3);ctx.fill();}
    ctx.fillStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.arc(x+.3*T,y+.2*T,.08*T,0,6.3);ctx.fill();
  }
}
function drawWater(){
  const th=G.m.theme;ctx.strokeStyle=th.w2;ctx.lineWidth=Math.max(1,T*.06);
  const half=VT/2+1;
  const c0=Math.max(0,Math.floor(COLS-camV-half)),c1=Math.min(COLS,Math.ceil(COLS-camV+half));
  const r0=Math.max(0,Math.floor(camU-half)),r1=Math.min(ROWS,Math.ceil(camU+half));
  for(let r=r0;r<r1;r++)for(let c=c0;c<c1;c++)if(G.m.g[idx(c,r)]===WA){
    const x=c*T,y=r*T;const ph=G.time*2+c*.9+r*.6;
    for(let k=0;k<2;k++){const yy=y+T*(.3+.4*k)+Math.sin(ph+k)*T*.05;ctx.beginPath();ctx.moveTo(x+T*.15,yy);ctx.quadraticCurveTo(x+T*.35,yy-T*.1,x+T*.5,yy);ctx.quadraticCurveTo(x+T*.65,yy+T*.1,x+T*.85,yy);ctx.stroke();}
  }
}
function drawBulletIcon(x,y,r){ // brass cartridge with a copper tip, pointing up
  const w=r*.42,h=r*1.25;ctx.save();ctx.globalAlpha=1;ctx.translate(x,y+h*.06);
  const g=ctx.createLinearGradient(-w/2,0,w/2,0);g.addColorStop(0,'#a16207');g.addColorStop(.45,'#fde68a');g.addColorStop(1,'#92400e');
  ctx.fillStyle=g;ctx.beginPath();ctx.rect(-w/2,-h*.1,w,h*.55);ctx.fill();
  ctx.fillStyle='#78350f';ctx.fillRect(-w*.58,h*.43,w*1.16,h*.08);
  const g2=ctx.createLinearGradient(-w/2,0,w/2,0);g2.addColorStop(0,'#9a3412');g2.addColorStop(.45,'#fdba74');g2.addColorStop(1,'#7c2d12');
  ctx.fillStyle=g2;ctx.beginPath();ctx.moveTo(-w/2,-h*.1);ctx.quadraticCurveTo(-w/2,-h*.5,0,-h*.56);ctx.quadraticCurveTo(w/2,-h*.5,w/2,-h*.1);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=1.5;ctx.strokeRect(-w/2,-h*.1,w,h*.55);
  ctx.restore();
}
function drawControls(){
  if(!('ontouchstart' in window)&&!input.joy)return;
  ctx.save();ctx.globalAlpha=.6;
  const j=input.joy;const jx=j?j.ox:JOY.x,jy=j?j.oy:JOY.y;
  ctx.fillStyle='#ffffff18';ctx.beginPath();ctx.arc(jx,jy,JR,0,6.3);ctx.fill();ctx.strokeStyle='#fff8';ctx.lineWidth=2;ctx.stroke();
  let kx=jx,ky=jy;if(j){const dx=j.x-j.ox,dy=j.y-j.oy,L=Math.hypot(dx,dy);const k=Math.min(1,JR/(L||1));kx=jx+dx*k;ky=jy+dy*k;}
  // direction arrows
  ctx.fillStyle='#fff9';for(let i=0;i<4;i++){const a=i*Math.PI/2-Math.PI/2;ctx.save();ctx.translate(jx+Math.cos(a)*JR*.78,jy+Math.sin(a)*JR*.78);ctx.rotate(a);ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-8);ctx.lineTo(-5,8);ctx.fill();ctx.restore();}
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(kx,ky,JR*.42,0,6.3);ctx.fill();
  const fb=FIRE;ctx.globalAlpha=.85;ctx.fillStyle=input.tfire?'#7f1d1d':'#1f2937';ctx.beginPath();ctx.arc(fb.x,fb.y,fb.r,0,6.3);ctx.fill();ctx.strokeStyle='#f59e0b';ctx.lineWidth=3;ctx.stroke();
  if(input.charging){const c=Math.max(0,Math.min(1,(input.chargeT-.25)/1));ctx.globalAlpha=1;ctx.strokeStyle='#0006';ctx.lineWidth=7;ctx.beginPath();ctx.arc(fb.x,fb.y,fb.r+7,0,6.3);ctx.stroke();
    ctx.strokeStyle=c>=1?(Math.sin(G.time*30)>0?'#fff':'#fde047'):'#fde047';ctx.beginPath();ctx.arc(fb.x,fb.y,fb.r+7,-Math.PI/2,-Math.PI/2+6.283*c);ctx.stroke();ctx.globalAlpha=.85;}
  drawBulletIcon(fb.x,fb.y,fb.r);
  ctx.textAlign='center';ctx.textBaseline='middle';
  const btn=(b,n,emo,col)=>{ctx.globalAlpha=n?.92:.4;ctx.fillStyle=col;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,6.3);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
    ctx.font=`${b.r*.85}px sans-serif`;ctx.fillStyle='#fff';ctx.fillText(emo,b.x,b.y+1);
    ctx.globalAlpha=1;ctx.fillStyle=n?'#facc15':'#64748b';ctx.beginPath();ctx.arc(b.x+b.r*.72,b.y-b.r*.72,10,0,6.3);ctx.fill();ctx.fillStyle='#111';ctx.font='900 12px sans-serif';ctx.fillText(n,b.x+b.r*.72,b.y-b.r*.72+1);};
  btn(AIRB,G.player.air,'✈️','#0369a1');btn(MINEB,G.player.mines,'🧨','#991b1b');btn(INVB,G.player.invis||0,'👻','#334155');
  ctx.restore();
}
// world tile coords (x 0..26, y 0..14) -> screen px
function W2S(x,y){return[VX+VW/2+(y-camU)*T,VY+VW/2+((COLS-x)-camV)*T];}
function updateCamera(){
  const p=G.player;let u=p.y,v=COLS-p.x;
  if(G.baseBoom){u=BYt(G.baseBoom.team);v=COLS-BX(G.baseBoom.team);const h=VT/2;camU+=(Math.min(ROWS-h,Math.max(h,u))-camU)*.12;camV+=(Math.min(COLS-h,Math.max(h,v))-camV)*.12;return;}
  if(!p.alive&&G.time-(p.diedAt||0)>1.6){const sp=SPAWN[0][p.slot];u=sp[1];v=COLS-sp[0];} // linger on the explosion, then go to spawn
  const h=VT/2;camU+=(Math.min(ROWS-h,Math.max(h,u))-camU)*.25;camV+=(Math.min(COLS-h,Math.max(h,v))-camV)*.25;
}
function bar(x,y,w,h,f,c){ctx.fillStyle='#000a';ctx.fillRect(x-w/2,y,w,h);ctx.fillStyle=c;ctx.fillRect(x-w/2,y,w*Math.max(0,Math.min(1,f)),h);}
function inView(sx,sy,m){return sx>VX-m&&sx<VX+VW+m&&sy>VY-m&&sy<VY+VW+m;}
function teamSees(o){return !hidden(o)&&G.tanks.some(t=>t.team===0&&t.alive&&Math.hypot(t.x-o.x,t.y-o.y)<7);}
let mini=null,miniT=0;
function drawMinimap(){
  let m,mx,my;
  if(portrait||CMPL)m=Math.max(2,Math.floor(Math.min(VW*.3/COLS,VW*.2/ROWS)));
  else{const side=W-VX-VW-10,top=2,bot=Math.min(AIRB.y-AIRB.r,INVB.y-INVB.r)-10;m=Math.max(1.5,Math.min((side-16)/ROWS,(bot-top)/COLS,6));}
  const mw=Math.round(ROWS*m),mh=Math.round(COLS*m);
  MMR={x:0,y:0,w:0,h:0};
  if(CMPL){mx=VX+6;my=VY+6;}else if(portrait){mx=VX+VW-mw-6;my=VY+6;}else{mx=VX+VW+2;my=2;} // landscape: right beside the battle area, flush with the top edge
  MMR={x:mx,y:my,w:mw,h:mh};
  if(!mini||G.dirty2||miniT<=0){miniT=.3;G.dirty2=0;mini=mini||document.createElement('canvas');const cm=4;mini.width=ROWS*cm;mini.height=COLS*cm;const c=mini.getContext('2d');const th=G.m.theme;
    const col={[E]:th.g,[BR]:th.b,[ST]:'#64748b',[WA]:th.w,[BU]:th.u,[SH]:'#1e3a8a',[BASE]:'#fff'};
    for(let r=0;r<ROWS;r++)for(let x=0;x<COLS;x++){const v=G.m.g[idx(x,r)];c.fillStyle=v===BASE?TEAM_COL[x<COLS/2?0:1]:col[v];c.fillRect(r*cm,(COLS-1-x)*cm,cm,cm);}}
  ctx.save();ctx.globalAlpha=.6;ctx.fillStyle='#000';ctx.fillRect(mx-2,my-2,mw+4,mh+4);ctx.drawImage(mini,mx,my,mw,mh);ctx.globalAlpha=.9;
  const dot=(t,c,r)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(mx+t.y*m,my+(COLS-t.x)*m,r,0,6.3);ctx.fill();};
  for(const p of G.powers){const x=mx+p.y*m,y=my+(COLS-p.x)*m,r=Math.max(6,m*2.2);const blink=Math.sin(G.time*8)>-.3;
    ctx.globalAlpha=blink?1:.55;ctx.fillStyle=p.p.c;ctx.beginPath();ctx.arc(x,y,r,0,6.3);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();
    ctx.font=`${r*1.25}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.p.e,x,y+1);ctx.globalAlpha=.9;}
  ctx.fillStyle='#ef4444';for(const mn of G.mines)if(mn.team===0)ctx.fillRect(mx+mn.y*m-1.5,my+(COLS-mn.x)*m-1.5,3,3);
  for(const t of G.tanks)if(t.alive){if(t.team===1&&!teamSees(t)&&!(G.sight[0]>0))continue;dot(t,roleCol(t),t.isPlayer?m*.95+1:m*.75+1);}
  ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.strokeRect(mx+(camU-VT/2)*m,my+(camV-VT/2)*m,VT*m,VT*m);
  ctx.restore();
}
function slashedEye(x,y){ // "hidden" signal
  const w=Math.max(11,T*.3),h=w*.55;ctx.save();ctx.translate(x,y);
  ctx.fillStyle='rgba(15,23,42,.8)';ctx.beginPath();ctx.arc(0,0,w*1.05,0,6.3);ctx.fill();
  ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(1.6,w*.13);ctx.beginPath();ctx.moveTo(-w*.75,0);ctx.quadraticCurveTo(0,-h*1.3,w*.75,0);ctx.quadraticCurveTo(0,h*1.3,-w*.75,0);ctx.stroke();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,w*.22,0,6.3);ctx.fill();
  ctx.strokeStyle='#f43f5e';ctx.lineWidth=Math.max(2,w*.16);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-w*.62,-w*.62);ctx.lineTo(w*.62,w*.62);ctx.stroke();
  ctx.restore();
}
function drawArrow(sx,sy,ang,c){ctx.save();ctx.translate(sx,sy);ctx.rotate(ang);ctx.fillStyle=c;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(-8,-9);ctx.lineTo(-4,0);ctx.lineTo(-8,9);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
function render(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle='#141a2e';ctx.fillRect(0,0,W,H);
  if(!G)return;
  updateCamera();
  if(G.dirty||!G.layer||G.layerScale!==Math.min(DPR,6000/(T*COLS))){renderLayer();G.dirty2=1;}
  // frame
  if(!portrait){ctx.fillStyle='#0b1022';roundRect(VX-6,VY-6,VW+12,VW+12,10);ctx.fill();}
  ctx.save();ctx.beginPath();ctx.rect(VX,VY,VW,VW);ctx.clip();
  ctx.fillStyle='#0b1022';ctx.fillRect(VX,VY,VW,VW);
  let shx=0,shy=0;if(G.shake>0){shx=(Math.random()-.5)*G.shake*14;shy=(Math.random()-.5)*G.shake*14;}
  if(G.strikes.some(s=>s.t>=0)){shx+=(Math.random()*2-1)*3;shy+=(Math.random()*2-1)*3;} // 3px rumble while jets are overhead
  ctx.save();
  ctx.translate(VX+VW/2-camU*T+shx,VY+VW/2-camV*T+shy);
  ctx.transform(0,-1,1,0,0,COLS*T); // rotate world so your base is at the bottom
  ctx.drawImage(G.layer,0,0,T*COLS,T*ROWS);
  drawWater();
  drawBase(0);drawBase(1);
  if(G.revealed)for(const bs of G.bases){if(bs.sh<=0)continue;const cx=bs.cx*T,cy=bs.cy*T,R=T*1.45;const k=bs.sh/bs.shMax;
    const g=ctx.createRadialGradient(cx,cy,R*.55,cx,cy,R);const col=bs.team?'255,120,150':'120,210,255';
    g.addColorStop(0,`rgba(${col},0)`);g.addColorStop(.75,`rgba(${col},${.2+.2*k+bs.flash})`);g.addColorStop(1,`rgba(255,255,255,${.35+.3*k+bs.flash*2})`);
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,R,0,6.3);ctx.fill();
    ctx.strokeStyle=`rgba(255,255,255,${.3+.4*k})`;ctx.lineWidth=Math.max(1,T*.04);ctx.beginPath();ctx.arc(cx,cy,R-T*.02,0,6.3);ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.ellipse(cx+R*.35,cy-R*.35,R*.22,R*.1,-.8,0,6.3);ctx.fill();}
  {const pulse=.25+.2*Math.sin(G.time*4);ctx.strokeStyle=`rgba(147,197,253,${pulse})`;ctx.lineWidth=T*.08;if(G.revealed)for(let tm=0;tm<2;tm++)for(const [cc,r] of G.bases[tm].shield){ctx.strokeRect(cc*T+T*.08,r*T+T*.08,T*.84,T*.84);}
   for(const h of G.shieldHit){ctx.fillStyle=`rgba(191,219,254,${h.t*3})`;ctx.fillRect(h.c*T,h.r*T,T,T);}}
  for(const p of G.powers){const bob=Math.sin(G.time*5)*T*.06;ctx.fillStyle=p.p.c;ctx.globalAlpha=p.t<3&&Math.sin(G.time*20)>0?.4:1;ctx.beginPath();ctx.arc(p.x*T+bob,p.y*T,T*.42,0,6.3);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.globalAlpha=1;}
  drawMines();
  for(const t of G.tanks)if(t.alive&&!(t.team===1&&!sees(0,t)))drawTank(t); // enemies in bushes stay invisible
  for(const b of G.bullets)drawBullet(b);
  drawBushes();
  if(G.sight[0]>0)for(const t of G.tanks)if(t.alive&&t.team===1&&hidden(t)){ // 📡 Radar: hidden enemies glow through bushes / invisibility
    ctx.save();ctx.globalAlpha=.65;drawTank(t);ctx.restore();
    const pu=.5+.5*Math.sin(G.time*10);ctx.save();ctx.strokeStyle=`rgba(192,132,252,${.6+.4*pu})`;ctx.shadowColor='#a855f7';ctx.shadowBlur=14;ctx.lineWidth=Math.max(2,T*.08);ctx.setLineDash([T*.14,T*.08]);ctx.beginPath();ctx.arc(t.x*T,t.y*T,T*(.7+.06*pu),0,6.3);ctx.stroke();ctx.restore();}
  for(const p of G.parts){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x*T,p.y*T,p.s*T,0,6.3);ctx.fill();}
  ctx.globalAlpha=1;
  drawJets();
  for(const b of G.beams){ctx.save();ctx.shadowColor='#22d3ee';ctx.shadowBlur=20;ctx.strokeStyle=`rgba(165,243,252,${b.life/.6})`;ctx.lineWidth=T*.55*b.life;ctx.beginPath();ctx.moveTo(b.x*T,b.y*T);ctx.lineTo((b.x+9)*T,b.y*T);ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=T*.15*b.life;ctx.stroke();ctx.restore();}
  for(const b of G.bolts)zap(b.x1*T,b.y1*T,b.x2*T,b.y2*T,b.life/.6);
  if(G.waves)for(const w of G.waves){ctx.strokeStyle=`rgba(${w.c||'255,240,200'},${Math.max(0,w.a)})`;ctx.lineWidth=T*.22*Math.max(.2,w.a);ctx.beginPath();ctx.arc(w.x*T,w.y*T,w.r*T,0,6.3);ctx.stroke();}
  ctx.restore();
  if(G.flash>0){ctx.fillStyle=`rgba(255,250,235,${G.flash*.8})`;ctx.fillRect(VX,VY,VW,VW);}
  // screen-space labels
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const p of G.powers){const [sx,sy]=W2S(p.x,p.y);ctx.globalAlpha=p.t<3&&Math.sin(G.time*20)>0?.4:1;ctx.font=`${T*.48}px sans-serif`;ctx.fillText(p.p.e,sx,sy-Math.sin(G.time*5)*T*.06+1);
    ctx.font=`900 ${Math.max(9,T*.2)}px sans-serif`;const tw=ctx.measureText(p.p.n).width+8,ty=sy+T*.62;ctx.fillStyle=p.p.c;roundRect(sx-tw/2,ty-T*.13,tw,T*.26,T*.13);ctx.fill();ctx.fillStyle='#fff';ctx.fillText(p.p.n,sx,ty+1);ctx.globalAlpha=1;}
  if(G.revealed)for(let tm=0;tm<2;tm++){const bs=G.bases[tm];const [sx,sy]=W2S(bs.cx,bs.cy);bar(sx,sy-T*1.26,T*1.6,T*.14,bs.hp/bs.max,TEAM_COL[tm]);}
  for(const t of G.tanks){
    if(t.alive&&t.team===1&&!sees(0,t))continue; // enemy in the bushes: no tag, no HP bar (unless Radar)
    if(t.alive&&hidden(t)){const [ex,ey]=W2S(t.x,t.y);if(t.team===1){ctx.font=`${Math.max(14,T*.38)}px sans-serif`;ctx.fillText('📡',ex,ey-T*1.42);}else slashedEye(ex,ey-T*1.42);}
    if(t.alive){const [sx,sy]=W2S(t.x,t.y);if(sx<VX-T*.3||sx>VX+VW+T*.3||sy<VY-T*.3||sy>VY+VW+T*.3)continue; /* off-screen tank: no name tag at the edge */const rc=roleCol(t);
      const nm=(t.isPlayer?save.name:t.pname?(t.team?'▼ ':'')+'👤 '+t.pname:(t.team?'▼ ':'')+ROLE_ICON[roleOf(t)]+' '+t.def.name)+(t.stars?' '+'★'.repeat(t.stars):'')+(!t.isPlayer&&t.air?' ✈'+t.air:'')+(t.frozenT>0?' ⏰':'');ctx.font=`900 ${Math.max(10,T*.24)}px sans-serif`;
      const tw=ctx.measureText(nm).width+10,th=Math.max(14,T*.32);
      // keep the name tag inside the battlefield: slide it sideways at the edges, flip it under the tank at the top
      const below=sy-T*1.02-th/2<VY+2,ty=below?sy+T*.95:sy-T*1.02,lx=Math.max(VX+tw/2+2,Math.min(VX+VW-tw/2-2,sx));
      ctx.fillStyle=t.isPlayer?'#facc15':t.team?'#e11d48':'#0891b2';roundRect(lx-tw/2,ty-th/2,tw,th,th/2);ctx.fill();
      const px=Math.max(lx-tw/2+8,Math.min(lx+tw/2-8,sx));ctx.beginPath();
      if(below){ctx.moveTo(px-5,ty-th/2+1);ctx.lineTo(px+5,ty-th/2+1);ctx.lineTo(px,ty-th/2-5);}else{ctx.moveTo(px-5,ty+th/2-1);ctx.lineTo(px+5,ty+th/2-1);ctx.lineTo(px,ty+th/2+5);}ctx.fill();
      ctx.fillStyle=t.isPlayer?'#1f1300':'#fff';ctx.fillText(nm,lx,ty+1);
      bar(sx,sy-T*.72,T*.9,T*.11,t.hp/t.maxHp,t.team?'#ff4d6d':(t.hp/t.maxHp>.35?'#4ade80':'#facc15'));}
    else if(t.lives>0){const sp=SPAWN[t.team][t.slot];const [sx,sy]=W2S(sp[0],sp[1]);ctx.font=`900 ${T*.5}px sans-serif`;ctx.lineWidth=Math.max(2,T*.07);ctx.strokeStyle='#fff';ctx.strokeText(Math.ceil(t.respawnT),sx,sy);ctx.fillStyle='#ef4444';ctx.fillText(Math.ceil(t.respawnT),sx,sy);}
  }
  // arrows for nearby enemies that are off-screen
  const p=G.player;
  for(const o of G.tanks){if(!o.alive||o.team===0||!sees(0,o))continue;
    const near=G.sight[0]>0||(p.alive&&Math.hypot(o.x-p.x,o.y-p.y)<10);if(!near)continue;
    const [sx,sy]=W2S(o.x,o.y);if(inView(sx,sy,-T*.3))continue;
    const cx=VX+VW/2,cy=VY+VW/2,ang=Math.atan2(sy-cy,sx-cx);const k=Math.min((VW/2-16)/Math.abs(Math.cos(ang)||1e-6),(VW/2-16)/Math.abs(Math.sin(ang)||1e-6));
    drawArrow(cx+Math.cos(ang)*k,cy+Math.sin(ang)*k,ang,'#ff3b5c');}
  for(const pw of G.powers){const [sx,sy]=W2S(pw.x,pw.y);if(inView(sx,sy,-T*.3))continue;
    const cx=VX+VW/2,cy=VY+VW/2,ang=Math.atan2(sy-cy,sx-cx);const k=Math.min((VW/2-30)/Math.abs(Math.cos(ang)||1e-6),(VW/2-30)/Math.abs(Math.sin(ang)||1e-6));
    const ax=cx+Math.cos(ang)*k,ay=cy+Math.sin(ang)*k;ctx.globalAlpha=.9;ctx.fillStyle=pw.p.c;ctx.beginPath();ctx.arc(ax,ay,14,0,6.3);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
    ctx.font='15px sans-serif';ctx.fillText(pw.p.e,ax,ay+1);drawArrow(ax+Math.cos(ang)*20,ay+Math.sin(ang)*20,ang,pw.p.c);ctx.globalAlpha=1;}
  {let k=0;for(const [tm,lab,col] of [[0,'📡 RADAR','#7e22ce'],[1,'📡 ENEMY RADAR ON YOU','#be123c']]){if(!(G.sight[tm]>0))continue;
    const txt=`${lab} ${G.sight[tm].toFixed(1)}s`;ctx.font=`900 ${Math.max(12,T*.28)}px sans-serif`;const w=ctx.measureText(txt).width+22,h=Math.max(20,T*.42),y=VY+VW-T*1.3-k*(h+6);
    ctx.globalAlpha=.88;ctx.fillStyle=col;roundRect(VX+VW/2-w/2,y-h/2,w,h,h/2);ctx.fill();ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.fillText(txt,VX+VW/2,y+1);k++;}}
  if(G.msgT>0){ctx.fillStyle='#000a';ctx.font=`900 ${Math.max(13,T*.32)}px sans-serif`;const w=ctx.measureText(G.msg).width;ctx.fillRect(VX+VW/2-w/2-12,VY+VW-T*.75,w+24,T*.55);ctx.fillStyle='#fff';ctx.fillText(G.msg,VX+VW/2,VY+VW-T*.47);}
  ctx.restore();
  if(G.alert>0){const a=Math.min(1,G.alert)*(.55+.45*Math.sin(G.time*18));const e=Math.min(W,H)*.16;
    const grd=(x0,y0,x1,y1)=>{const g=ctx.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,`rgba(255,30,50,${.75*a})`);g.addColorStop(1,'rgba(255,30,50,0)');return g;};
    ctx.fillStyle=grd(0,0,0,e);ctx.fillRect(0,0,W,e);ctx.fillStyle=grd(0,H,0,H-e);ctx.fillRect(0,H-e,W,e);
    ctx.fillStyle=grd(0,0,e,0);ctx.fillRect(0,0,e,H);ctx.fillStyle=grd(W,0,W-e,0);ctx.fillRect(W-e,0,e,H);}
  drawMinimap();
  drawControls();
  if(G.cut)drawCut();
}
// comic 'shout' bursts: INCOMING!!! (right) while jets are overhead, Mine has been planted! (left) when a mine goes down
function burst(cx,cy,r,rot,text,col,bg,fs0){
  ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);
  const pts=18;ctx.beginPath();for(let i=0;i<=pts*2;i++){const a=i/(pts*2)*Math.PI*2,rr=(i%2?r*.74:r)*(1+(i%4===0?.12:0));ctx.lineTo(Math.cos(a)*rr*1.22,Math.sin(a)*rr*.82);}ctx.closePath();
  ctx.fillStyle=bg;ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=10;ctx.fill();ctx.shadowBlur=0;ctx.lineWidth=4;ctx.strokeStyle='#111';ctx.stroke();
  let fs=fs0||r*.3;ctx.font=`italic 900 ${fs}px Impact,"Arial Black",sans-serif`;const mw=ctx.measureText(text).width;if(mw>r*1.42){fs*=r*1.42/mw;ctx.font=`italic 900 ${fs}px Impact,"Arial Black",sans-serif`;}
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=col;ctx.fillText(text,0,2);ctx.restore();
}
function drawShout(text,side,age,col,bg){
  const k=Math.min(1,age/.2),jit=()=>(Math.random()-.5)*3;
  const r=Math.min(VW*.19,88)*(.7+.3*k)*(1+.04*Math.sin(G.time*30));
  const cx=(side==='R'?VX+VW-r*1.32:VX+r*1.32)+jit(),cy=VY+46+r*.82+jit(); // upper corners of the view, just under the notification pills
  ctx.save();ctx.translate(cx,cy);ctx.rotate(side==='R'?-.12:.1);
  const pts=18;ctx.beginPath();for(let i=0;i<=pts*2;i++){const a=i/(pts*2)*Math.PI*2,rr=(i%2?r*.74:r)*(1+(i%4===0?.12:0));ctx.lineTo(Math.cos(a)*rr*1.22,Math.sin(a)*rr*.82);}ctx.closePath();
  ctx.fillStyle=bg||'#fde047';ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=10;ctx.fill();ctx.shadowBlur=0;ctx.lineWidth=4;ctx.strokeStyle='#111';ctx.stroke();
  ctx.fillStyle='#f97316';for(const [bx,by,sc] of [[-r*1.02,-r*.5,1],[r*.92,r*.45,-1]]){ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx+8*sc,by+12);ctx.lineTo(bx+2*sc,by+12);ctx.lineTo(bx+10*sc,by+26);ctx.lineTo(bx-4*sc,by+8);ctx.lineTo(bx+2*sc,by+8);ctx.closePath();ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=2;ctx.stroke();}
  const lines=text.split('\n');let fs=r*.34;ctx.font=`italic 900 ${fs}px Impact,"Arial Black",sans-serif`;
  const mw=Math.max(...lines.map(l=>ctx.measureText(l).width));if(mw>r*1.9){fs*=r*1.9/mw;ctx.font=`italic 900 ${fs}px Impact,"Arial Black",sans-serif`;}
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=col; // black text on the yellow burst
  lines.forEach((l,i)=>{const y=(i-(lines.length-1)/2)*fs*1.05+2;ctx.fillText(l,0,y);});
  ctx.restore();
}
const INC_FW=279,INC_FH=112,INC_N=93; // animated crosshair (93 frames, 30ms each, 10 per row)
// layout of the INCOMING scene, computed on the fully-open band so nothing moves while it opens
function airLayout(C,im){
  const gF=Math.min(H*.42,300),ar=im.complete&&im.naturalWidth?im.naturalHeight/im.naturalWidth:.6,L={ar};
  if(W/gF>3.2){ // wide (landscape): tank | crosshair | burst
    L.sz=Math.min(gF*.7/ar,W*.24);L.tx=W*.03+L.sz/2;L.ty=H/2-gF*.06;
    L.ch=gF*.88;L.cw=L.ch*INC_FW/INC_FH;const room=W-(L.tx+L.sz/2)-W*.02;if(L.cw>room*.62){L.cw=room*.62;L.ch=L.cw*INC_FH/INC_FW;}
    L.cx=L.tx+L.sz/2+W*.01+L.cw/2;L.cy=H/2;
    const Rr=C.team===1&&'ontouchstart' in window&&INVB&&INVB.x>W/2?Math.min(W,INVB.x-INVB.r-6):W; // keep the 👻 escape button clear
    if(Rr-(L.cx+L.cw/2)<gF*.6){L.cw=Math.max(L.cw*.7,L.cw-(gF*.6-(Rr-(L.cx+L.cw/2))));L.ch=L.cw*INC_FH/INC_FW;L.cx=L.tx+L.sz/2+W*.01+L.cw/2;}
    L.rMax=Math.min((Rr-(L.cx+L.cw/2))/2.5,gF*.42);L.bx=Rr-L.rMax*1.25;L.by=H/2-gF*.12;
  }else{ // tall (portrait): burst on top, tank + crosshair side by side below
    L.sz=Math.min(gF*.5/ar,W*.4);L.tx=W*.03+L.sz/2;L.ty=H/2+gF*.12;
    const room=W-(L.tx+L.sz/2)-W*.02;L.cw=Math.min(room,gF*.62*INC_FW/INC_FH);L.ch=L.cw*INC_FH/INC_FW;
    L.cx=W-W*.02-room/2;L.cy=L.ty;
    L.rMax=Math.min(W*.3,gF*.2);L.bx=W*.6;L.by=H/2-gF*.3;
  }
  return L;}
function drawAirCut(C){
  if(!C.snap){C.snap=document.createElement('canvas');C.snap.width=cv.width;C.snap.height=cv.height;C.snap.getContext('2d').drawImage(cv,0,0);}
  const t=C.t,open=t<.35?t/.35:t>C.dur-.35?(C.dur-t)/.35:1,e=open<.5?2*open*open:1-Math.pow(-2*open+2,2)/2;
  const gap=Math.min(H*.42,300)*e;ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  const im=battleImage(SPRITES[C.tank].side),Lo=airLayout(C,im);
  // animated crosshair, always whole, right beside the tank
  const drawSight=lighten=>{const INC_AN=battleImage(ASSETS.incoming_anim);if(!fxOk(INC_AN))return;const f=Math.floor(t/.03)%INC_N;ctx.save();if(lighten)ctx.globalCompositeOperation='lighten';if(C.team)ctx.filter='sepia(1) saturate(6) hue-rotate(-50deg)';
    ctx.drawImage(INC_AN,(f%10)*INC_FW,Math.floor(f/10)*INC_FH,INC_FW,INC_FH,Lo.cx-Lo.cw/2,Lo.cy-Lo.ch/2,Lo.cw,Lo.ch);ctx.restore();};
  drawSight(false);
  // top half slides up, bottom half slides down
  for(const [sy,dy] of [[0,-gap/2],[H/2,gap/2]]){ctx.save();ctx.beginPath();ctx.rect(0,sy+dy,W,H/2);ctx.clip();ctx.drawImage(C.snap,0,dy,W,H);ctx.fillStyle=`rgba(0,0,0,${.35*e})`;ctx.fillRect(0,0,W,H);ctx.restore();
    ctx.fillStyle=C.team?'#dc2626':'#facc15';ctx.fillRect(0,sy===0?H/2+dy-3:H/2+dy,W,3);}
  if(e<.4)return;
  const a=Math.min(1,(e-.4)/.4);ctx.globalAlpha=a;
  // the caller's tank (side view) with a speech burst coming out of it
  const ar0=Lo.ar,sz=Lo.sz,tx=Lo.tx,ty=Lo.ty,slide=(1-a)*-60;
  if(fxOk(im)){ctx.save();ctx.shadowColor=C.team?'#ef4444':'#38bdf8';ctx.shadowBlur=24;ctx.drawImage(im,tx-sz/2+slide,ty-sz*ar0/2,sz,sz*ar0);ctx.restore();}
  ctx.fillStyle='#fff';ctx.font=`900 ${Math.max(11,Math.min(16,sz*.08))}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(TBY[C.tank].name.toUpperCase(),tx,Math.min(ty+sz*ar0/2+Math.max(9,sz*.05),H/2+gap/2-10));
  // speech burst sized to fit INCOMING!!! (text stays inside the spikes), kept clear of the crosshair
  let fs=46;ctx.font=`italic 900 ${fs}px Impact,"Arial Black",sans-serif`;let tw=ctx.measureText('INCOMING!!!').width;
  let r=tw*.78;if(r>Lo.rMax){fs*=Lo.rMax/r;r=Lo.rMax;}
  r*=(1+.04*Math.sin(G.time*30));const jit=()=>(Math.random()-.5)*3,bx=Lo.bx+jit(),by=Lo.by+jit();
  // tail from the tank to the burst
  ctx.fillStyle=C.team?'#dc2626':'#fde047';ctx.strokeStyle='#111';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(tx+sz*.18,ty-sz*ar0*.2);ctx.lineTo(bx-r*.9,by-r*.12);ctx.lineTo(bx-r*.75,by+r*.32);ctx.closePath();ctx.fill();ctx.stroke();
  drawSight(true); // crosshair lines stay on top of the tail so the whole sight is always visible
  burst(bx,by,r,-.1,'INCOMING!!!',C.team?'#fff':'#111',C.team?'#dc2626':'#fde047',fs);
  ctx.globalAlpha=1;if(C.team===1&&'ontouchstart' in window){const n=G.player.invis||0,b=INVB;ctx.fillStyle=n?'#334155':'#1e293b';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,6.3);ctx.fill();ctx.strokeStyle=G.player.invisT>0?'#22d3ee':'#fff';ctx.lineWidth=3;ctx.stroke();ctx.font=`${b.r*.85}px sans-serif`;ctx.fillStyle='#fff';ctx.fillText('👻',b.x,b.y+1);ctx.fillStyle=n?'#facc15':'#64748b';ctx.beginPath();ctx.arc(b.x+b.r*.72,b.y-b.r*.72,10,0,6.3);ctx.fill();ctx.fillStyle='#111';ctx.font='900 12px sans-serif';ctx.fillText(n,b.x+b.r*.72,b.y-b.r*.72+1);}
  ctx.globalAlpha=1;
}
function drawCut(){
  const C=G.cut;if(C.kind==='air')return drawAirCut(C);
  if(!C.snap){C.snap=document.createElement('canvas');C.snap.width=cv.width;C.snap.height=cv.height;C.snap.getContext('2d').drawImage(cv,0,0);}
  const t=C.t,open=t<.6?t/.6:t>C.dur-.6?(C.dur-t)/.6:1,e=open<.5?2*open*open:1-Math.pow(-2*open+2,2)/2; // ease in-out
  const dg=Math.hypot(W,H),D=dg*.17*e,nx=H/dg,ny=-W/dg; // halves slide apart, perpendicular to the top-left -> bottom-right diagonal
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  for(const [sgn,tri] of [[1,[[0,0],[W,0],[W,H]]],[-1,[[0,0],[0,H],[W,H]]]]){
    ctx.save();ctx.translate(nx*D*sgn,ny*D*sgn);ctx.beginPath();ctx.moveTo(...tri[0]);ctx.lineTo(...tri[1]);ctx.lineTo(...tri[2]);ctx.closePath();ctx.clip();
    ctx.drawImage(C.snap,0,0,W,H);ctx.fillStyle=`rgba(0,0,0,${.35*e})`;ctx.fillRect(0,0,W,H);ctx.restore();
    ctx.save();ctx.translate(nx*D*sgn,ny*D*sgn);ctx.strokeStyle='#facc15';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W,H);ctx.stroke();ctx.restore();
  }
  // message on black, in the middle of the gap
  if(e>.3){const a=Math.min(1,(e-.3)/.4);const fs=Math.max(18,Math.min(W,H)*.064);ctx.font=`900 ${fs}px "Trebuchet MS",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    const lines=[];for(const para of C.text.split('\n')){let cur='';for(const w of para.split(' ')){const tst=cur?cur+' '+w:w;if(ctx.measureText(tst).width>W*.78&&cur){lines.push(cur);cur=w;}else cur=tst;}lines.push(cur);} // \n = forced line break
    const bw=Math.min(W*.9,Math.max(...lines.map(l=>ctx.measureText(l).width))+fs*1.6),bh=lines.length*fs*1.25+fs*1.2;
    ctx.globalAlpha=a;ctx.fillStyle='#000';roundRect(W/2-bw/2,H/2-bh/2,bw,bh,14);ctx.fill();ctx.strokeStyle='#facc15';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#facc15';ctx.shadowColor='rgba(250,204,21,.5)';ctx.shadowBlur=16;lines.forEach((ln,i)=>ctx.fillText(ln,W/2,H/2+(i-(lines.length-1)/2)*fs*1.25));ctx.shadowBlur=0;ctx.globalAlpha=1;}
}
let hudT=0;
function updateHud(){
  if(!G)return;
  const lives=tm=>G.tanks.filter(t=>t.team===tm).reduce((a,t)=>a+Math.max(0,t.lives),0);
  const bar=tm=>`<span class="hb"><u style="width:${Math.max(0,G.bases[tm].hp/G.bases[tm].max*100)}%;background:${TEAM_COL[tm]}"></u></span>`;
  const title=(G.cfg.mode==='sp'?`LV ${G.cfg.level}`:G.m.name)+(G.bases[0].defUntil>G.time?' ⚠':'');
  const kills=tm=>G.tanks.filter(t=>t.team===tm).reduce((a,t)=>a+t.kills,0);
  const ml=Math.max(0,Math.min(BASE_T,matchLeft())),clock=`${Math.floor(ml/60)}:${String(Math.floor(ml%60)).padStart(2,'0')}`;
  const mid=G.sudden?'⚡ SUDDEN DEATH':G.revealed?`${title} · ⏱${clock}`:`🎯 ${Math.max(0,10-kills(0)-kills(1))} kills / ${Math.floor(Math.max(0,REVEAL_T-G.time)/60)}:${String(Math.floor(Math.max(0,REVEAL_T-G.time)%60)).padStart(2,'0')}`;
  const H=$('hud');
  if(H._g!==G||H._p!==portrait){H._g=G;setTimeout(fitJoy,50); // build once per battle; tank pictures are set once, only the badges change
    H.innerHTML=portrait?`<span class="hs0" id="hs0"></span><span class="hmid" id="hmid"></span><span class="hs1" id="hs1"></span><i class="hbrk"></i><span class="hpl hp0" id="hpl0"></span><span class="hpl hp1" id="hpl1"></span>`
      :`<span class="hs0" id="hs0"></span><span class="hpl hp0" id="hpl0"></span><span class="hmid" id="hmid"></span><div id="hudR"><span class="hs1" id="hs1"></span><span class="hpl hp1" id="hpl1"></span></div>`; // landscape: RED goes to the right side
    H._p=portrait;
    for(const tm of [0,1])$('hpl'+tm).innerHTML=G.tanks.map((t,i)=>t.team!==tm?'':`<i class="pc" id="pc${i}" style="border-color:${TEAM_COL[tm]}"><img src="${SPRITES[t.def.id].top}" alt=""><b id="pb${i}"></b><s class="php"><u id="ph${i}"></u></s></i>`).join('');
    }
  $('hs0').innerHTML=`<span style="color:${TEAM_COL[0]}">${esc(teamLabel(0))} ${bar(0)} 💀${kills(0)}</span>`;$('hmid').textContent=mid;
  $('hs1').innerHTML=`<span style="color:${TEAM_COL[1]}">💀${kills(1)} ${bar(1)} ${teamLabel(1)}</span>`;
  G.tanks.forEach((t,i)=>{const el=$('pc'+i);if(!el)return;
    el.classList.toggle('dead',!t.alive);el.classList.toggle('me',!!t.isPlayer);
    const img=el.firstChild;if(img.dataset.id!==t.def.id){img.src=SPRITES[t.def.id].top;img.dataset.id=t.def.id;}
    $('pb'+i).textContent=playerBadges(t);el.title=pName(t);
    const f=t.alive?Math.max(0,Math.min(1,t.hp/t.maxHp)):0,hb=$('ph'+i);hb.style.width=(f*100)+'%';hb.style.background=f>.6?'#4ade80':f>.3?'#facc15':'#ef4444';});
  if($('ovPause').classList.contains('show'))renderPauseScore();
}
// little power-up badges next to each player's icon on the scoreboard
function playerBadges(t){
  if(!t.alive)return '⏳'+Math.max(1,Math.ceil(t.respawnT));
  let b='';if(t.shieldT>0)b+='🛡️';if(t.invisT>0)b+='👻';if(t.rapidT>0)b+='⚡';if(t.speedT>0)b+='💨';if(t.frozenT>0)b+='❄️';
  if(G.sight[t.team]>0)b+='📡';if(G.fort[t.team]>0)b+='🧱';if(t.stars)b+='⭐'.repeat(t.stars);return b;}
const pName=t=>t.isPlayer?save.name:t.pname||'🤖 Bot';
// pause screen: big score per team and per player
function renderPauseScore(){
  if(!G)return;const el=$('pScore');
  const kills=tm=>G.tanks.filter(t=>t.team===tm).reduce((a,t)=>a+t.kills,0);
  el.innerHTML=[0,1].map(tm=>{const bs=G.bases[tm];
    return `<div class="psT" style="border-color:${TEAM_COL[tm]}"><div class="psH" style="color:${TEAM_COL[tm]}">${esc(teamLabel(tm))} <b>${kills(tm)}</b><small>${G.revealed?`Base ${Math.max(0,Math.round(bs.hp/bs.max*100))}%`:'Base hidden'}</small></div>`+
      G.tanks.filter(t=>t.team===tm).map(t=>`<div class="psR ${t.isPlayer?'me':''}"><img src="${SPRITES[t.def.id].top}" alt=""><span><b>${esc(pName(t))}</b><small>${esc(t.def.name)} ${playerBadges(t)}</small></span><em>${t.kills}<small>K</small> ${t.deaths}<small>D</small></em></div>`).join('')+'</div>';}).join('');
}

// ================= FLOW =================
let lastEarned=0;
// time-up / sudden-death win: the losing team's base still blows up
function finishMatch(w,why){if(G.over)return;if(!G.revealed){G.revealPending=true;revealBases();}const bs=G.bases[1-w];bs.hp=0;bs.sh=0;startBaseBoom(1-w);endGame(w,why);}
function endGame(winner,why){
  if(G.over)return;G.over=true;
  const g0=G;
  // a win: after the enemy base blows up, a big VICTORY!!! with its voice line, then the result screen
  setTimeout(()=>{if(G!==g0)return;if(winner===0){showVictory(()=>{if(G===g0)showResult();});}else showResult();},why==='base'?2900:1100);
  function showResult(){
    const sp=G.cfg.mode==='sp';const won=winner===0,draw=winner===-1;G.won=won;
    if(won)playClip('win');else if(!draw)playClip(why==='time'?'timelose':'lose');else sfx('lose'); // lost on time: its own voice line
    $('endTitle').textContent=won?'VICTORY!':draw?'DRAW':'DEFEAT';
    $('endTitle').style.color=won?'#4ade80':draw?'#facc15':'#ff4d6d';
    let stars=0;
    if(won){const b=G.bases[0].hp/G.bases[0].max;stars=b>.7?3:b>.35?2:1;}
    $('endStars').textContent=won?'★'.repeat(stars)+'☆'.repeat(3-stars):'';
    const mvp=draw?null:mvpOf(winner),mvpMe=mvp&&mvp.isPlayer;
    if(mvpMe){save.coins+=100;persist();}
    renderEndScore(mvp);
    const kk=`${teamKills(0)} – ${teamKills(1)}`;
    let msg=why==='sudden'?(won?'⚡ Sudden death: your team got the first kill!':'⚡ Sudden death: the enemy got the first kill.'):why==='time'?(won?`Time's up! You win on ${teamKills(0)!==teamKills(1)?'kills ('+kk+')':'base damage'}.`:draw?`Time's up! Same kills (${kk}) and same base damage.`:`Time's up! The enemy wins on ${teamKills(0)!==teamKills(1)?'kills ('+kk+')':'base damage'}.`):why==='base'?(won?'Enemy base destroyed!':'Your base was destroyed.'):(won?(G.queue?'All 20 enemy tanks destroyed!':'All enemy tanks eliminated!'):'Your team ran out of tanks.');
    let dia=0;const prevStars=sp?(save.stars[G.cfg.level]||0):0,replay=sp&&save.cleared>=G.cfg.level;
    if(sp&&won){const L=G.cfg.level;const before=save.cleared;if(stars===3&&(save.stars[L]||0)<3)dia+=1; // first 3★ on a level: +1 💎
      save.cleared=Math.max(save.cleared,L);save.stars[L]=Math.max(save.stars[L]||0,stars);
      for(let k=10;k<=300;k+=10)if(before<k&&save.cleared>=k)dia+=5; // every 10 levels cleared: +5 💎
      save.diamonds+=dia;persist();
      const nu=TANKS.filter(t=>t.unlock>before&&t.unlock<=save.cleared);G.newTanks=nu;if(nu.length)msg+=`<br><b style="color:#ffd34d">NEW TANK UNLOCKED: ${nu.map(t=>t.name).join(', ')}!</b>`;}
    dmTrack('play');if(won)dmTrack('win');if(sp&&won)dmTrack('star',stars);
    const L0=sp?G.cfg.level:0;
    // pay: win 60+Level, +10 per NEW star (only the first time you earn it), replays of a cleared level pay half; loss 10+Level/10; Challenge 100 / 20
    let earned=sp?(won?60+L0+10*Math.max(0,stars-prevStars):10+Math.floor(L0/10)):(won?100:20);
    if(sp&&won&&replay)earned=Math.round(earned/2);
    const aiMul=sp&&won?({rookie:1,veteran:1.25,elite:1.5}[save.ai]||1):1; // harder bots pay more (wins only)
    if(aiMul>1)earned=Math.round(earned*aiMul);
    save.coins+=earned;persist();
    lastEarned=earned;$('eDouble').style.display='inline-block';$('eDouble').disabled=false;$('eDouble').textContent=`📺 Watch ad · 2x coins (+${earned})`;
    $('endMsg').innerHTML=msg+`<br><b class="coinWin">🪙 +${earned} coins</b>${aiMul>1?` <small>(${save.ai==='elite'?'Elite':'Veteran'} bonus ×${aiMul})</small>`:''}${mvpMe?' <b class="coinWin">· 🏅 MVP +100</b>':''}${dia?` <b class="diaWin">💎 +${dia}</b>`:''}`;
    $('eNext').style.display=sp&&won&&G.cfg.level<300?'inline-block':'none';
    $('eRetry').textContent=G.cfg.lan?'📶 Lobby':'Retry';$('eRetry').style.display=won&&!G.cfg.lan?'none':'';$('eUp').style.display=G.cfg.lan?'none':'';
    $('ovEnd').classList.add('show');playMusic('map'); // result screen: back to the map music
    if(G.newTanks&&G.newTanks.length){save.pendNew=[...new Set([...(save.pendNew||[]),...G.newTanks.map(t=>t.id)])];persist();} // shown on the next Choose Your Tank screen
  }
}
function showVictory(next){
  const v=$('ovVictory');v.classList.remove('show');void v.offsetWidth;v.classList.add('show');playClip('victory','win');
  setTimeout(()=>{v.classList.remove('show');next();},3000);
}
// NEW TANK UNLOCKED: the card zooms out from full screen into place
// NEW TANK UNLOCKED: shown on Choose Your Tank; "Awesome!" flies the card into its spot in the tank list (one popup per tank)
function showNewTanks(list){
  let i=0;const m=$('ovNewTank');if(!list.length)return;
  const one=()=>{const t=list[i];$('ntCard').innerHTML=tankCard(t);const c=$('ntCard');c.style.visibility='';
    c.classList.remove('zoom');void c.offsetWidth;c.classList.add('zoom');m.classList.remove('merging');
    $('ntNext').textContent='Awesome!';$('ntNext').disabled=false;m.classList.add('show');sfx('pw_star');};
  const done=id=>{save.pendNew=(save.pendNew||[]).filter(x=>x!==id);persist();};
  $('ntNext').onclick=()=>{const t=list[i];$('ntNext').disabled=true;
    mergeCard(t.id,()=>{done(t.id);i++;if(i<list.length)setTimeout(one,250);});};
  $('ntCard').onclick=null;
  one();
}
function mergeCard(id,after){
  const m=$('ovNewTank'),src=$('ntCard').querySelector('.card')||$('ntCard'),tgt=document.querySelector(`#tankGrid .card[data-id="${id}"]`);
  if(!tgt){m.classList.remove('show');after();return;}
  tgt.scrollIntoView({block:'center',behavior:'instant'});
  const a=src.getBoundingClientRect(),b=tgt.getBoundingClientRect();
  const cl=src.cloneNode(true);Object.assign(cl.style,{position:'fixed',left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px',margin:0,zIndex:60,
    transformOrigin:'0 0',transition:'transform .65s cubic-bezier(.55,0,.25,1), opacity .2s .55s',pointerEvents:'none',boxShadow:'0 0 30px #facc15'});
  document.body.appendChild(cl);$('ntCard').style.visibility='hidden';m.classList.add('merging');
  sfx('pw_star');
  requestAnimationFrame(()=>requestAnimationFrame(()=>{cl.style.transform=`translate(${b.left-a.left}px,${b.top-a.top}px) scale(${b.width/a.width},${b.height/a.height})`;}));
  setTimeout(()=>{m.classList.remove('show','merging');cl.style.opacity='0';tgt.classList.remove('justNew');void tgt.offsetWidth;tgt.classList.add('justNew');
    setTimeout(()=>{cl.remove();after();},300);},680);
}
// MVP of the winning team: 10 pts per kill, 0.5 pt per 1% of the enemy base destroyed, 3 pts per power-up picked up
function mvpPts(t){const eb=G.bases[1-t.team];return t.kills*10+Math.round((t.baseDmg||0)/(eb.max||1)*100)*.5+(t.pups||0)*3;}
function mvpOf(team){let best=null;for(const t of G.tanks)if(t.team===team&&(!best||mvpPts(t)>mvpPts(best)||(mvpPts(t)===mvpPts(best)&&t.kills>best.kills)))best=t;return best&&mvpPts(best)>0?best:null;}
function renderEndScore(mvp){
  const kills=tm=>G.tanks.filter(t=>t.team===tm).reduce((a,t)=>a+t.kills,0);
  const pct=t=>Math.round((t.baseDmg||0)/(G.bases[1-t.team].max||1)*100);
  $('eScore').innerHTML=[0,1].map(tm=>{const bs=G.bases[tm];
    return `<div class="psT" style="border-color:${TEAM_COL[tm]}"><div class="psH" style="color:${TEAM_COL[tm]}">${esc(teamLabel(tm))} <b>${kills(tm)}</b><small>Base ${Math.max(0,Math.round(bs.hp/bs.max*100))}% left</small></div>`+
      `<div class="psC"><span></span><i>K</i><i>D</i><i>🏰</i><i>⚡</i></div>`+
      G.tanks.filter(t=>t.team===tm).map(t=>`<div class="psR ${t.isPlayer?'me':''} ${t===mvp?'mvp':''}"><img src="${SPRITES[t.def.id].top}" alt=""><span><b>${t===mvp?'🏅 ':''}${esc(pName(t))}</b><small>${esc(t.def.name)}${t===mvp?' · MVP':''}</small></span><i>${t.kills}</i><i>${t.deaths}</i><i>${pct(t)}%</i><i>${t.pups||0}</i></div>`).join('')+'</div>';}).join('')
    +`<div class="psNote">🏰 enemy base destroyed · ⚡ power-ups · 🏅 MVP of the winning team: kills ×10 + base% ×0.5 + power-ups ×3 · real-player MVP +100 coins</div>`;
}
function togglePause(){if(G&&G.cfg.lan&&!G.over){$('ovPause').classList.toggle('show');renderPauseScore();return;} // Wi-Fi: the battle keeps running for everyone
  if(!G||G.over||G.cut)return;G.paused=!G.paused;$('ovPause').classList.toggle('show',G.paused);if(G.paused)renderPauseScore();}
function quitToMenu(){if(cloudPend){const c=cloudPend;cloudPend=null;setTimeout(()=>cloudNewer(c),300);}G=null;$('hud').style.display='none';$('pauseBtn').style.display='none';$('ovPause').classList.remove('show');$('ovEnd').classList.remove('show');showScreen('scrMenu');}
function toast(s){note(s,'C');}
// notifications: one at a time per side - RIGHT = your team's news, LEFT = enemy news, centre = match info
function note(msg,side){
  side=side||'C';const box=$('note'+side);
  const m=msg.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*/u);
  box.innerHTML='';const el=document.createElement('div');el.className='note';
  if(m){const ie=document.createElement('b');ie.textContent=m[1];el.append(ie);}
  const te=document.createElement('span');te.textContent=m?msg.slice(m[0].length):msg;el.append(te);box.append(el);
  clearTimeout(box._t);box._t=setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),250);},side==='C'?3200:2400);
}
function toastGame(s,side){note(s,side);}

// ================= MENUS =================
function showScreen(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('show',s.id===id));if(id==='scrMenu')renderHome();if(id==='scrLevels')renderLevels();
  if(['scrMenu','scrGarage','scrUpgrade','scrStore','scrSettings'].includes(id))playMusic('garage');else if(id==='scrLevels')playMusic('map');} // Home + Garage/Upgrades/Store/Settings: Industrial Cinematic
let pending=null,selTank=null,selMap=0;
const WNAME={shell:'Cannon',rail:'Railgun · pierces',rocket:'Rockets · splash',flame:'Flamethrower · short range',toxic:'Toxic shells · splash + slow',shock:'Shock cannon · stuns',ice:'Ice shells · slows'};
const RNAME={def:'🛡 Defense first',kill:'⚔ Kill first',base:'💥 Destroy base first'};
const CNAME={fast:'Fast',normal:'Balanced',heavy:'Heavy',flame:'Close-range'};
function tankCard(t,_l,sel){
  // one uniform card for every tank: art (tank only), name, the REAL battle stats, then lock / price / upgrade
  const locked=!isUnlocked(t)&&!isOwned(t),own=isOwned(t),avail=!locked&&!own,u=upDef(t),w=weapon(u);
  const foot=locked?`<div class="cft lk">🔒 Level ${t.unlock}</div>`:avail?`<div class="cft buy">🪙 ${t.price.toLocaleString()} <small>· 📺</small></div>`:`<button class="cft cup" data-up="${t.id}">⬆ UPGRADE</button>`;
  return `<div class="card ${locked?'locked':''} ${avail?'avail':''} ${sel?'sel':''}" data-id="${t.id}"><div class="cimg"><img src="${SPRITES[t.id].thumb}" alt="${t.name}" loading="lazy"></div><div class="cnm"${t.name.length>12?' style="font-size:8.5px"':t.name.length>9?' style="font-size:9.5px"':''}>${t.name}</div><div class="cst"><span><i>❤</i>${u.gHP}</span><span><i>💥</i>${Math.round(w.dmg)}</span><span><i>»</i>${u.gSpd.toFixed(1)}</span></div><div class="cwp">${WNAME[t.kind].split(' · ')[0]}</div>${foot}</div>`;
}
// ⬆ UPGRADE on a card: open that tank's upgrades, Back returns to the screen the card was on
function openUpgradeFor(id,back){upTank=id;renderUpgrades();const bk=$('scrUpgrade').querySelector('[data-back]');if(bk)bk.dataset.back=back;showScreen('scrUpgrade');}
// tap a card -> big card with details, then OK / Cancel
function openTankModal(t0,mode){
  const t=upDef(t0),w=weapon(t),locked=!isUnlocked(t0)&&!isOwned(t0);
  $('tmImg').src=SPRITES[t0.id].thumb;
  const row=(k,v)=>`<div><span>${k}</span><b>${v}</b></div>`;
  $('tmInfo').innerHTML=`<div class="tmName">${t0.name}</div>${isOwned(t0)?'':'<div class="tmNoUp">⬆ Buy this tank to unlock upgrades</div>'}<div class="tmTags"><span>${RNAME[t.roleKey]}</span><span>${CNAME[t.cls]}</span>${t.steel?'<span>Breaks steel</span>':''}${t.stealth?'<span>Stealth</span>':''}</div>
    <div class="tmW">${WNAME[t.kind]}</div>
    <div class="tmStats">${row('HP in battle',t.gHP)}${row('Damage / shot',Math.round(w.dmg))}${row('Shots / sec',(1/w.cd).toFixed(1))}${row('Speed',t.gSpd.toFixed(1)+' tiles/s')}</div>
    ${locked?`<div class="tmLock">🔒 Clear Level ${t.unlock} to unlock, or unlock it now with 💎</div>`:!isOwned(t0)?`<div class="tmBuyInfo">Unlocked! Buy it to keep it forever, or watch an ad to use it for 1 battle.</div>`:''}`;
  const own=isOwned(t0),avail=!locked&&!own,short=t0.price-save.coins;
  $('tmOk').style.display=mode==='pick'&&own?'inline-block':'none';
  $('tmBuy').style.display=avail?'inline-block':'none';
  $('tmBuy').disabled=short>0;$('tmBuy').innerHTML=`🪙 Buy · ${t0.price.toLocaleString()}`+(short>0?`<small>need ${short.toLocaleString()} more</small>`:'');
  $('tmAd').style.display=avail&&mode==='pick'?'inline-block':'none';$('tmAd').textContent='📺 Watch ad · 1 battle';
  const dp=diaPrice(t0);$('tmDia').style.display=locked&&dp?'inline-block':'none';$('tmDia').disabled=save.diamonds<dp;$('tmDia').innerHTML=`💎 Unlock now · ${dp}`+(save.diamonds<dp?`<small>need ${dp-save.diamonds} more</small>`:'');
  $('tmDia').onclick=()=>{if(save.diamonds<dp||isOwned(t0))return;save.diamonds-=dp;save.owned.push(t0.id);persist();sfx('pw_star');toast(`🎉 ${t0.name} is yours!`);
    if($('scrTank').classList.contains('show'))$('tankSearch').oninput();renderGarage();if($('scrStore').classList.contains('show'))renderStore();if($('scrUpgrade').classList.contains('show'))renderUpgrades();openTankModal(t0,mode);};
  $('tmCancel').textContent=mode==='pick'&&!locked?'Cancel':'Close';
  // ⬆ Upgrade straight from the big card (Garage, Store, pre-round picker); Back returns to that screen
  const scr=document.querySelector('.screen.show'),back=scr?scr.id:'scrMenu';
  $('tmUp').style.display=$('ovEnd').classList.contains('show')||!isOwned(t0)?'none':'inline-block'; // only tanks you own can be upgraded
  $('tmUp').onclick=()=>{$('tankModal').classList.remove('show');openUpgradeFor(t0.id,back);};
  $('tmBuy').onclick=()=>{if(save.coins<t0.price||own)return;save.coins-=t0.price;save.owned.push(t0.id);persist();sfx('pw_star');toast(`🎉 ${t0.name} is yours!`);
    if($('scrTank').classList.contains('show'))$('tankSearch').oninput();renderGarage();if($('scrUpgrade').classList.contains('show'))renderUpgrades();openTankModal(t0,mode);};
  $('tmAd').onclick=()=>showRewardedAd(ok=>{if(!ok)return;selTank=t0.id;$('tankModal').classList.remove('show');audioInit();if(pending.mode==='lanpick'){lanSetTank(t0.id);return;}startGame(Object.assign({},pending,{tank:t0.id}));});
  $('tmOk').onclick=()=>{selTank=t0.id;$('tankModal').classList.remove('show');audioInit();if(pending.mode==='lanpick'){lanSetTank(t0.id);return;}startGame(Object.assign({},pending,{tank:t.id}));};
  $('tankModal').classList.add('show');
}
$('tmCancel').onclick=()=>$('tankModal').classList.remove('show');
$('tankModal').onclick=e=>{if(e.target.id==='tankModal')$('tankModal').classList.remove('show');};
const WM_SEQ=[[258, 142, 0, 0], [212, 124, 0, 0], [162, 136, 0, 0], [118, 164, 0, 0], [76, 204, 0, 0], [96, 248, 0, 0], [148, 282, 0, 0], [212, 296, 0, 0], [264, 286, 0, 0], [291, 182, 0, 0], [596, 202, 0, 1], [542, 164, 1, 0], [394, 160, 0, 0], [364, 194, 0, 0], [364, 238, 0, 0], [386, 278, 0, 0], [430, 308, 0, 0], [480, 314, 0, 0], [526, 300, 0, 0], [576, 294, 0, 0], [612, 284, 0, 0], [502, 402, 0, 1], [556, 374, 0, 0], [628, 362, 0, 0], [704, 378, 0, 0], [758, 410, 0, 0], [782, 454, 0, 0], [756, 492, 0, 0], [686, 508, 0, 0], [600, 512, 1, 0], [522, 502, 0, 0], [478, 463, 0, 0], [154, 606, 0, 1], [214, 620, 1, 0], [278, 616, 0, 0], [330, 602, 0, 0], [364, 558, 0, 0], [340, 498, 0, 0], [290, 456, 0, 0], [226, 444, 0, 0], [154, 454, 0, 0], [110, 482, 0, 0], [97, 578, 0, 0], [138, 698, 0, 1], [198, 678, 0, 0], [280, 686, 0, 0], [344, 708, 0, 0], [388, 750, 0, 0], [404, 802, 0, 0], [350, 838, 0, 0], [278, 844, 0, 0], [198, 832, 1, 0], [132, 810, 0, 0], [94, 761, 0, 0], [650, 756, 0, 1], [734, 738, 0, 0], [824, 738, 0, 0], [898, 762, 0, 0], [948, 818, 0, 0], [902, 870, 0, 0], [824, 888, 0, 0], [730, 888, 0, 0], [658, 872, 0, 0], [607, 838, 0, 0], [700, 676, 0, 1], [774, 690, 1, 0], [866, 684, 0, 0], [940, 664, 0, 0], [988, 624, 0, 0], [962, 570, 0, 0], [900, 534, 0, 0], [820, 522, 0, 0], [744, 536, 0, 0], [682, 568, 0, 0], [637, 649, 0, 0], [1080, 302, 0, 1], [1020, 314, 0, 0], [954, 312, 0, 0], [894, 296, 0, 0], [854, 254, 0, 0], [864, 206, 0, 0], [910, 166, 0, 0], [966, 154, 0, 0], [1026, 170, 0, 0], [1128, 284, 0, 0], [1234, 222, 0, 1], [1272, 178, 0, 0], [1338, 166, 0, 0], [1410, 178, 0, 0], [1466, 214, 0, 0], [1484, 272, 0, 0], [1466, 322, 0, 0], [1396, 350, 0, 0], [1318, 352, 0, 0], [1254, 328, 1, 0], [1216, 283, 0, 0], [1198, 632, 0, 1], [1270, 620, 0, 0], [1350, 626, 0, 0], [1428, 670, 0, 0], [1442, 736, 0, 0], [1402, 778, 0, 0], [1324, 796, 0, 0], [1230, 794, 0, 0], [1158, 770, 1, 0], [1114, 726, 0, 0], [1137, 680, 0, 0]]; // [x,y,waypoint,jumpFromPrevRegion] along the road, on the world map art (1536x1024)
const WM_NODES=WM_SEQ.filter(p=>!p[2]),WM_COVER=WM_SEQ.filter(p=>p[2]);
// maps 2 & 3: 10 regions each, 9 stops ringed around the region's castle + the boss level at the castle
function ringSeq(anchors){const seq=[];let prev=null;
  anchors.forEach(([ax,ay,rx,ry],ri)=>{const a0=prev?Math.atan2(prev[1]-ay,prev[0]-ax):Math.PI*.8;
    for(let i=0;i<9;i++){const a=a0+i*(5.0/8);seq.push([Math.round(ax+Math.cos(a)*rx),Math.round(ay+Math.sin(a)*ry),0,i===0&&ri>0?1:0]);}
    seq.push([ax,ay+26,0,0]);prev=[ax,ay];});return seq;}
const WMAPS=[
 {name:'Terravex',img:()=>window.WORLDMAP,w:1536,h:1024,seq:WM_SEQ,nodes:WM_NODES,cover:WM_COVER},
 {name:'Valtoria',img:()=>ASSETS.worldmap2,w:1448,h:1086,seq:ringSeq([[395,735,105,75],[230,530,120,80],[265,325,130,68],[705,330,130,80],[955,540,120,70],[670,715,125,80],[1110,760,120,60],[1260,560,95,80],[1250,315,110,80],[370,152,165,40]])},
 {name:'Ferraxia',img:()=>ASSETS.worldmap3,w:1448,h:1086,seq:ringSeq([[235,748,125,52],[290,560,130,65],[240,370,120,70],[300,180,130,70],[650,790,120,55],[1080,790,130,60],[740,610,130,75],[1200,540,120,80],[1200,240,120,80],[790,430,120,70]])}];
WMAPS.forEach(m=>{if(!m.nodes){m.nodes=m.seq;m.cover=[];}});
let mapView=null; // which world map the level screen shows
function renderLevels(){
  const next=Math.min(300,save.cleared+1),maxMap=Math.min(2,Math.floor(save.cleared/100));
  if(mapView===null||mapView>maxMap)mapView=Math.min(maxMap,save.mapView||0); // a new map is only shown after tapping "Move to the next map"
  const M=WMAPS[mapView],off=mapView*100;let total=0;
  const star=(r)=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.48:r;d+=(i?'L':'M')+(Math.cos(a)*q).toFixed(1)+','+(Math.sin(a)*q).toFixed(1);}return d+'Z';};
  let road='',done='',lvAt=off;const lvl=[];for(const p of M.seq){lvAt+=p[2]?0:1;lvl.push(p[2]?lvAt+1:lvAt);}
  for(let i=1;i<M.seq.length;i++){const [x0,y0]=M.seq[i-1],[x1,y1,,jump]=M.seq[i];let d;
    if(jump){const mx=(x0+x1)/2,my=(y0+y1)/2,dx=x1-x0,dy=y1-y0,k=.22;d=`M${x0},${y0}Q${mx-dy*k},${my+dx*k} ${x1},${y1}`;}else d=`M${x0},${y0}L${x1},${y1}`;
    if(lvl[i]<=next)done+=d;else road+=`<path d="${d}" class="rd${jump?' sea':''}"/>`;}
  let nodes=`${road}<path d="${done}" class="rdd"/>`;
  for(const [x,y] of M.cover)nodes+=`<g transform="translate(${x},${y})"><circle r="14" fill="#3b2412" stroke="#d4a017" stroke-width="2.5"/><circle r="4" fill="#facc15"/></g>`;
  for(let i=1;i<=100;i++){const L=off+i,[x,y]=M.nodes[i-1],st=save.stars[L]||0;total+=st;const locked=L>next,done=L<next,boss=L%10===0;
    const fill=locked?'#3b2412':done?'#f59e0b':'#dc2626',stroke=locked?'#a16207':'#fff7d6';
    nodes+=`<g class="wnode${locked?' locked':''}" data-l="${L}" transform="translate(${x},${y})">`+(boss?`<path d="${star(22)}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`:`<circle r="14" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>`)+
      `<text y="${boss?6:5}" class="nn${locked?' lk':''}"${L>99?' style="font-size:10px"':''}>${L}</text>`+(st?`<text y="${boss?34:27}" class="cs">${'★'.repeat(st)}</text>`:'')+`</g>`;}
  const onMap=next>off&&next<=off+100,[cx,cy]=onMap?M.nodes[next-off-1]:M.nodes[99];
  const xh=onMap?`<g transform="translate(${cx},${cy})" pointer-events="none"><g class="xh"><circle r="30" class="xr"/><circle r="19" class="xr thin"/>
    <path d="M0,-44V-22M0,22V44M-44,0H-22M22,0H44" class="xl"/><path d="M-30,-30l8,0M-30,-30l0,8M30,-30l-8,0M30,-30l0,8M-30,30l8,0M-30,30l0,-8M30,30l-8,0M30,30l0,-8" class="xl thin"/></g>
    <g transform="translate(0,${-52})"><rect x="-90" y="-15" width="180" height="26" rx="13" fill="#0f172ae6" stroke="#ef4444" stroke-width="2"/><text y="4" class="xt">Lv ${next} · ${cityOf(next)}</text></g></g>`:'';
  const g=$('levelGrid'),ar=M.w/M.h;
  g.innerHTML=`<svg viewBox="0 0 ${M.w} ${M.h}" class="wsvg"><image href="${M.img()}" width="${M.w}" height="${M.h}"/>${nodes}${xh}</svg>`;
  $('starCount').textContent=`★ ${total}/300`;
  // map switching: "Move to the next map" once the last level of this map is cleared
  $('mapNext').style.display=mapView<2&&save.cleared>=(mapView+1)*100?'':'none';
  $('mapNext').textContent=`${mapView<2?WMAPS[mapView+1].name:''} ▶`;$('mapNext').title='Move to the next map';
  $('mapPrev').style.display=mapView>0?'':'none';$('mapPrev').textContent=`◀ ${mapView>0?WMAPS[mapView-1].name:''}`;
  const sv=g.firstChild,fit=()=>{const h=g.clientHeight,w=Math.max(g.clientWidth,h*ar,1100);sv.style.width=w+'px';sv.style.height=w/ar+'px';
    const k=w/M.w;g.scrollLeft=cx*k-g.clientWidth/2;g.scrollTop=cy*k-g.clientHeight/2;};
  requestAnimationFrame(fit);
  g.onclick=e=>{const el=e.target.closest('.wnode');if(!el||el.classList.contains('locked'))return;pending={mode:'sp',level:+el.dataset.l};openTankSelect();};
}
function goMap(i){mapView=i;save.mapView=i;persist();renderLevels();}
$('mapNext').onclick=()=>goMap(mapView+1);
$('mapPrev').onclick=()=>goMap(mapView-1);
function openTankSelect(){
  const avail=TANKS.filter(isOwned);
  if(!selTank||!TBY[selTank]||!isOwned(TBY[selTank]))selTank=avail[avail.length-1].id;
  $('tankTitle').textContent=pending.mode==='sp'?`Lv ${pending.level} · ${cityOf(pending.level)}`:`${MP_MAPS[pending.map][0]} · Choose Tank`;
  const g=$('tankGrid'),q=$('tankSearch');q.value='';
  const draw=()=>{const f=q.value.trim().toLowerCase();
    const list=ORDER.filter(id=>{const t=TBY[id];return !f||t.name.toLowerCase().includes(f)||String(t.no).padStart(2,'0').includes(f)||WNAME[t.kind].toLowerCase().includes(f)||RNAME[t.roleKey].toLowerCase().includes(f);});
    g.innerHTML=list.length?list.map(id=>tankCard(TBY[id],!isUnlocked(TBY[id]),id===selTank)).join(''):'<div style="opacity:.7;padding:20px">No tank matches "'+f.replace(/[<>&"]/g,'')+'"</div>';};
  q.oninput=draw;draw();
  g.onclick=e=>{const up=e.target.closest('[data-up]');if(up){openUpgradeFor(up.dataset.up,'scrTank');return;}const c=e.target.closest('.card');if(!c)return;openTankModal(TBY[c.dataset.id],'pick');};
  showScreen('scrTank');
  const nu=(save.pendNew||[]).map(id=>TBY[id]).filter(Boolean);if(nu.length)setTimeout(()=>{if($('scrTank').classList.contains('show'))showNewTanks(nu);},450);
}
function drawMini(cv2,m){
  const s=6;cv2.width=ROWS*s;cv2.height=COLS*s;const c=cv2.getContext('2d');const th=m.theme;
  const col={[E]:th.g,[BR]:th.b,[ST]:'#64748b',[WA]:th.w,[BU]:th.u,[SH]:'#1e3a8a',[BASE]:'#fff'};
  for(let r=0;r<ROWS;r++)for(let x=0;x<COLS;x++){const v=m.g[idx(x,r)];c.fillStyle=v===BASE?TEAM_COL[x<COLS/2?0:1]:col[v];c.fillRect(r*s,(COLS-1-x)*s,s,s);}
}
function renderMaps(){
  const g=$('mapGrid');g.innerHTML=MP_MAPS.map((mp,i)=>`<div class="mapc ${i===selMap?'sel':''}" data-i="${i}"><canvas></canvas>${mp[0]}</div>`).join('');
  g.querySelectorAll('.mapc').forEach((el,i)=>drawMini(el.querySelector('canvas'),buildMP(i)));
  g.onclick=e=>{const el=e.target.closest('.mapc');if(!el)return;selMap=+el.dataset.i;g.querySelectorAll('.mapc').forEach(x=>x.classList.toggle('sel',+x.dataset.i===selMap));};
}
function renderGarage(){
  $('garageGrid').innerHTML=ORDER.map(id=>tankCard(TBY[id],!isUnlocked(TBY[id]),false)).join('');
  $('garageGrid').onclick=e=>{const up=e.target.closest('[data-up]');if(up){openUpgradeFor(up.dataset.up,'scrGarage');return;}const c=e.target.closest('.card');if(c)openTankModal(TBY[c.dataset.id],'view');};
  $('garageCount').textContent=`${TANKS.filter(isOwned).length}/${NT} owned`;
}
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>{const to=b.dataset.back;showScreen(to);if(to==='scrGarage')renderGarage();else if(to==='scrTank'&&$('tankSearch').oninput)$('tankSearch').oninput();});
// ================= DAILY REWARD + DAILY MISSIONS =================
const today=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();};
const dayNum=n=>{const y=Math.floor(n/10000),m=Math.floor(n/100)%100,d=n%100;return Math.round(Date.UTC(y,m-1,d)/864e5);};
// 7-day login calendar; missing a day starts it over at Day 1
const DAILY=[{c:50},{c:75},{d:1},{c:100},{c:150},{c:200},{d:3}];
// 3 missions a day from this pool; finishing all 3 gives +1 💎
const DM_POOL=[
  {k:'win',n:'Win 2 battles',goal:2,c:100},{k:'kill',n:'Destroy 10 enemy tanks',goal:10,c:100},{k:'pw',n:'Pick up 8 power-ups',goal:8,c:75},
  {k:'air',n:'Call 2 airstrikes',goal:2,c:75},{k:'mine',n:'Plant 3 mines',goal:3,c:75},{k:'star',n:'Earn 6 ★ in Missions',goal:6,c:100},
  {k:'play',n:'Play 3 battles',goal:3,c:75},{k:'ckill',n:'Destroy 3 tanks with a charged shot',goal:3,c:100}];
function dailyState(){
  const t=today();save.daily=save.daily||{streak:0,last:0};save.dm=save.dm||{day:0,list:[]};
  if(save.dm.day!==t){const R=rng(t),pool=DM_POOL.slice(),list=[];while(list.length<3){const i=Math.floor(R()*pool.length);list.push({k:pool[i].k,p:0,done:0});pool.splice(i,1);}
    save.dm={day:t,list,bonus:0};persist();}
  const gap=save.daily.last?dayNum(t)-dayNum(save.daily.last):99;
  return{canClaim:gap>=1,nextDay:gap===1?save.daily.streak%7:0};}
function dmTrack(k,n){const st=dailyState();let ch=0;
  for(const m of save.dm.list){if(m.k!==k||m.done)continue;const def=DM_POOL.find(d=>d.k===k);m.p=Math.min(def.goal,m.p+(n||1));if(m.p>=def.goal){m.done=1;note(`✅ Daily mission done: ${def.n}`,'C');}ch=1;}
  if(ch)persist();}
function claimDaily(){const st=dailyState();if(!st.canClaim)return;const r=DAILY[st.nextDay];
  save.daily={streak:st.nextDay+1,last:today()};if(r.c)save.coins+=r.c;if(r.d)save.diamonds+=r.d;persist();sfx('win');toast(`🎁 Day ${st.nextDay+1}: ${r.c?'🪙 +'+r.c:'💎 +'+r.d}`);renderDaily();renderHome();}
function claimMission(i){const m=save.dm.list[i],def=DM_POOL.find(d=>d.k===m.k);if(!m.done||m.got)return;m.got=1;save.coins+=def.c;
  if(save.dm.list.every(x=>x.got)&&!save.dm.bonus){save.dm.bonus=1;save.diamonds+=1;toast('🏆 All daily missions done: 💎 +1');}else toast(`🪙 +${def.c}`);
  persist();sfx('pw_star');renderDaily();renderHome();}
function renderDaily(){const st=dailyState();
  const cur=st.canClaim?st.nextDay:(save.daily.streak-1+7)%7;
  $('dlyCal').innerHTML=DAILY.map((r,i)=>{const got=st.canClaim?i<st.nextDay:i<=cur,now=st.canClaim&&i===st.nextDay;
    return `<div class="dday${got?' got':''}${now?' now':''}"><small>Day ${i+1}</small><b>${r.c?'🪙':'💎'}</b><span>${r.c||r.d}</span>${got?'<i>✓</i>':''}</div>`;}).join('');
  $('dlyClaim').disabled=!st.canClaim;$('dlyClaim').textContent=st.canClaim?`🎁 Claim Day ${st.nextDay+1}`:'Come back tomorrow!';
  $('dlyMis').innerHTML=save.dm.list.map((m,i)=>{const d=DM_POOL.find(x=>x.k===m.k);
    return `<div class="dmrow"><div class="dmt"><b>${d.n}</b><span class="dmbar"><u style="width:${m.p/d.goal*100}%"></u></span><small>${m.p}/${d.goal}</small></div>
      <button class="upbuy" data-dm="${i}" ${m.done&&!m.got?'':'disabled'}>${m.got?'✓ Claimed':'🪙 '+d.c}</button></div>`;}).join('')+
    `<div class="upnote">${save.dm.bonus?'🏆 All done today! 💎 +1 claimed':'Finish all 3 for a bonus 💎 +1'} · new missions every day</div>`;
  const dot=st.canClaim||save.dm.list.some(m=>m.done&&!m.got);$('bDaily').classList.toggle('dot',dot);$('bStore').classList.toggle('dot',dot);}
$('bDaily').onclick=()=>{renderDaily();$('dailyModal').classList.add('show');};
$('dlyClaim').onclick=claimDaily;
$('dlyMis').onclick=e=>{const b=e.target.closest('[data-dm]');if(b&&!b.disabled)claimMission(+b.dataset.dm);};
$('dlyClose').onclick=()=>$('dailyModal').classList.remove('show');
// ---- HOME: profile (name + icon), coin & diamond balances, store
function renderHome(){if($('bDaily'))renderDaily();$('profName').textContent=profLabel();$('profAv').src=SPRITES[save.avatar].top;
  $('balCoins').textContent='🪙 '+save.coins.toLocaleString();$('balDia').textContent='💎 '+save.diamonds.toLocaleString();}

// ===== PLAYER NAME (same rules as Flower Fever) =====
// Home shows "Profile" until a name is picked. After Level 10 everyone needs a name before the next battle:
// signed in with Google/Apple -> their first name is used by itself (no window); otherwise they type one once (no skip). Rude names are refused.
const NICK_BAD=["fuck","fuk","fck","shit","bitch","cunt","asshole","bastard","whore","slut","nigg","faggot","retard","rapist","porn","penis","vagina","boob","puta","putang","tangina","tanginamo","gago","ulol","tarantado","kantot","kupal","pakyu","pakshet","burat","pokpok","hindot","punyeta","pucha","jakol","bilat","kingina","inamo","motherf","dickhead","pussy"];
const NICK_BAD_WORD=["sex","dick","cock","tanga","bobo","titi","puke","suso","tae","leche","shet","inutil","kiki","nazi","hitler","kill","die"];
function nickProblem(v){const t=String(v||'').replace(/\s+/g,' ').trim();
  if(t.length<2)return 'Please use at least 2 letters.';if(t.length>16)return 'Please use 16 letters or fewer.';
  if(/https?:|www\.|\.com|@/i.test(t))return "Please don't use links or emails in your name.";
  const leet=t.toLowerCase().replace(/[4@]/g,'a').replace(/3/g,'e').replace(/[1!|]/g,'i').replace(/0/g,'o').replace(/[5$]/g,'s').replace(/7/g,'t');
  const joined=leet.replace(/[^a-z]/g,''),words=leet.split(/[^a-z]+/).filter(Boolean);
  if(NICK_BAD.some(w=>joined.includes(w))||words.some(w=>NICK_BAD_WORD.includes(w)))return 'Please choose a different name.';
  if(/^commander$/i.test(t))return 'Please type your own name.';return '';}
function firstName(n){return String(n||'').trim().split(/\s+/)[0]||'';}
const cleanNick=v=>String(v||'').replace(/[<>&"]/g,'').replace(/\s+/g,' ').trim().slice(0,16);
function profLabel(){return save.nickOk?save.name:'Profile';}
function autoName(){if(save.nickOk)return true;const fn=cleanNick(firstName(acct&&acct.name));
  if(!fn||nickProblem(fn))return false;save.name=fn;save.nickOk=1;persist();return true;}
function nameDue(){return save.cleared>=10&&!save.nickOk&&!autoName();}
function nameWindow(then){const m=$('nameModal'),inp=$('nmIn'),msg=$('nmMsg');
  const fn=cleanNick(firstName(acct&&acct.name));inp.value=fn||(save.name!=='Commander'?save.name:'');msg.textContent='';
  const box=$('nmSign');box.innerHTML=FA()&&!acct?`<div class="nmOr">or sign in, and your first name is used</div>${isIOS()?'<button class="btn asign" id="nmApple"> Sign in with Apple</button>':''}<button class="btn gsign" id="nmGoogle">G&nbsp; Sign in with Google</button>`:'';
  const reopen=()=>{if(nameDue())nameWindow(then);else{m.classList.remove('show');renderHome();then();}};
  if($('nmGoogle'))$('nmGoogle').onclick=()=>signIn('google',reopen);if($('nmApple'))$('nmApple').onclick=()=>signIn('apple',reopen);
  const ok=()=>{const v=cleanNick(inp.value),bad=nickProblem(v);if(bad){msg.textContent=bad;return;}
    save.name=v;save.nickOk=1;persist();m.classList.remove('show');renderHome();then();};
  $('nmOk').onclick=ok;inp.onkeydown=e=>{if(e.key==='Enter')ok();};
  m.classList.add('show');if(!inp.value)setTimeout(()=>{try{inp.focus();}catch(e){}},250);}
function renderProfAcct(){const b=$('profAcct');if(!b)return;if(!FA()){b.innerHTML='';return;}
  if(acct){b.innerHTML=`<div class="paIn">✅ Signed in${acct.prov==='apple.com'?' with Apple':' with Google'}${acct.name?' · '+esc(firstName(acct.name)):''}<small>Progress is saved to your account</small></div>`;return;}
  b.innerHTML=`<div class="paTxt">Sign in to save your progress and use your first name</div>${isIOS()?'<button class="btn asign" id="paApple"> Sign in with Apple</button>':''}<button class="btn gsign" id="paGoogle">G&nbsp; Sign in with Google</button>`;
  const back=()=>{if(save.nickOk&&!$('profIn').dataset.typed)$('profIn').value=save.name;renderProfAcct();};
  if($('paGoogle'))$('paGoogle').onclick=()=>signIn('google',back);if($('paApple'))$('paApple').onclick=()=>signIn('apple',back);}

// ===== FORCED UPDATE: when the store has a newer version, it must be installed before playing (same as Flower Fever) =====
// Android: Google Play's own full-screen update. iPhone: compares with the App Store version and opens the App Store.
// Not installed from a store (test builds): nothing happens. Never interrupts a battle: checked again after it ends.
(()=>{const C=window.Capacitor;const AU=C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.AppUpdate;if(!AU)return;
  const ios=C.getPlatform&&C.getPlatform()==='ios',APPSTORE_ID='6841827428';
  const newer=(a,b)=>{const x=String(a||'').split('.').map(Number),y=String(b||'').split('.').map(Number);
    for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0;}return false;};
  let shown=false;
  const goStore=async()=>{try{if(!ios){const i=await AU.getAppUpdateInfo();
      if(i.immediateUpdateAllowed&&(i.updateAvailability===2||i.updateAvailability===3)){await AU.performImmediateUpdate();return;}
      await AU.openAppStore();}else await AU.openAppStore({appId:APPSTORE_ID});}catch(e){}};
  const block=()=>{if(shown)return;shown=true;const d=document.createElement('div');d.id='forceUpd';
    d.innerHTML='<div class="fuBox"><div class="fuT">UPDATE AVAILABLE</div><div class="fuP">A new version of Clash of Crawlers is ready. Please update to keep playing.</div><button class="btn green" id="fuBtn">Update now</button></div>';
    ['pointerdown','touchstart','click','keydown'].forEach(ev=>d.addEventListener(ev,e=>{if(e.target.id!=='fuBtn')e.stopPropagation();},true));
    document.body.appendChild(d);$('fuBtn').onclick=goStore;};
  const check=async()=>{if(shown)return;if(G&&!G.over){setTimeout(check,20000);return;} // wait until the battle is over
    try{const i=await AU.getAppUpdateInfo();
      const has=ios?newer(i.availableVersionName,i.currentVersionName):(i.updateAvailability===2||i.updateAvailability===3);
      if(!has)return;block();if(!ios&&i.immediateUpdateAllowed){try{await AU.performImmediateUpdate();}catch(e){}}}catch(e){}};
  setTimeout(check,1500);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(check,1000);});})();
let avPick=null;
$('bProfile').onclick=()=>{avPick=save.avatar;$('profIn').value=save.nickOk?save.name:'';delete $('profIn').dataset.typed;$('profIn').oninput=()=>{$('profIn').dataset.typed=1;$('profErr').textContent='';};$('profErr').textContent='';renderProfAcct();
  $('avGrid').innerHTML=TANKS.map(t=>`<button data-id="${t.id}" class="${t.id===avPick?'sel':''}"><img src="${SPRITES[t.id].top}" alt="${t.name}"></button>`).join('');
  const st=Object.values(save.stars).reduce((a,b)=>a+b,0);$('profStats').textContent=`Missions cleared: ${save.cleared}/300 · ★ ${st} · Tanks owned: ${save.owned.length}/${NT}`;
  $('profModal').classList.add('show');};
$('avGrid').onclick=e=>{const b=e.target.closest('button');if(!b)return;avPick=b.dataset.id;$('avGrid').querySelectorAll('button').forEach(x=>x.classList.toggle('sel',x===b));};
$('profSave').onclick=()=>{const n=cleanNick($('profIn').value);if(n&&n!==save.name){const bad=nickProblem(n);if(bad){$('profErr').textContent=bad;return;}save.name=n;save.nickOk=1;}if(avPick)save.avatar=avPick;persist();renderHome();$('profModal').classList.remove('show');};
$('profCancel').onclick=()=>$('profModal').classList.remove('show');
// ---- STORE: 💎 packs (real money, in the app), coins for 💎, unlock tanks early with 💎
// prices are placeholders: the app stores show each player's local price
const DIA_PACKS=[{id:'dia_50',d:50,p:'$0.99'},{id:'dia_120',d:120,p:'$1.99',tag:'+20%'},{id:'dia_300',d:300,p:'$4.99',tag:'+20%'},{id:'dia_700',d:700,p:'$9.99',tag:'BEST'}];
const COIN_PACKS=[{d:10,c:1000},{d:45,c:5000,tag:'+10%'},{d:80,c:10000,tag:'+25%'}];
const IAP_PRICES={};const priceOf=(id,fb)=>IAP_PRICES[id]||fb;
function buyIAP(id,onOk){ // hook for the in-app purchase plugin (see README); the browser build cannot take payments
  const C=window.Capacitor;if(C&&C.isNativePlatform&&C.isNativePlatform()&&window.ccBuy){window.ccBuy(id,ok=>{if(ok){onOk();persist();sfx('win');renderStore();}});return;}
  toast('🛒 Purchases work in the mobile app');}
// tank bundles: one-time purchases (non-consumable) that own every tank of a price tier, or all of them
const BUNDLES=[{id:'tanks_tier1',n:'Tier 1 Tanks',tier:3000,p:'$2.99'},{id:'tanks_tier2',n:'Tier 2 Tanks',tier:5000,p:'$4.99'},
  {id:'tanks_tier3',n:'Tier 3 Tanks',tier:8000,p:'$6.99'},{id:'tanks_tier4',n:'Tier 4 Tanks',tier:12000,p:'$8.99'},
  {id:'tanks_tier5',n:'Tier 5 Tanks',tier:15000,p:'$9.99'},{id:'tanks_tier6',n:'Tier 6 Tanks',tier:20000,p:'$12.99'},{id:'tanks_all',n:'ALL Tanks',tier:0,p:'$29.99',tag:'BEST'}];
const bundleTanks=b=>TANKS.filter(t=>t.price>0&&(!b.tier||t.price===b.tier));
function grantBundle(b){save.bundles=save.bundles||[];if(!save.bundles.includes(b.id))save.bundles.push(b.id);
  for(const t of bundleTanks(b))if(!save.owned.includes(t.id))save.owned.push(t.id);}
function buyBundle(b){buyIAP(b.id,()=>{grantBundle(b);toast(`🛡 ${b.n} unlocked!`);});}
function restoreBuys(){ // App Store rule: bought bundles must come back on a new phone
  const C=window.Capacitor;if(!(C&&C.isNativePlatform&&C.isNativePlatform()&&window.ccRestore)){toast('🛒 Restore works in the mobile app');return;}
  window.ccRestore(ids=>{let n=0;ids=ids||[];for(const b of BUNDLES)if(ids.includes(b.id)){grantBundle(b);n++;}
    for(const i of ids)if(/^fullup_/.test(i)&&TBY[i.slice(7)]){grantFullUp(i.slice(7));n++;}persist();renderStore();toast(n?'✅ Purchases restored':'Nothing to restore');});}
function buyDiamonds(pk){buyIAP(pk.id,()=>{save.diamonds+=pk.d;toast(`💎 +${pk.d} diamonds`);});}
function renderStore(){
  $('storeBal').textContent=`🪙 ${save.coins.toLocaleString()}  💎 ${save.diamonds.toLocaleString()}`;renderHome();
  const card=(ic,title,sub,btn,dis,data,tag)=>`<div class="stc">${tag?`<i class="sttag">${tag}</i>`:''}<div class="stic">${ic}</div><b>${title}</b><small>${sub}</small><button class="upbuy" ${data} ${dis?'disabled':''}>${btn}</button></div>`;
  $('stDia').innerHTML=DIA_PACKS.map((p,i)=>card('💎',`${p.d} Diamonds`,'',priceOf(p.id,p.p),false,`data-dia="${i}"`,p.tag)).join('');
  $('stCoin').innerHTML=COIN_PACKS.map((p,i)=>card('🪙',`${p.c.toLocaleString()} Coins`,'',`💎 ${p.d}`,save.diamonds<p.d,`data-coin="${i}"`,p.tag)).join('');
  $('stBundle').innerHTML=BUNDLES.map((b,i)=>{const ts=bundleTanks(b),own=ts.every(isOwned),worth=ts.reduce((a,t)=>a+diaPrice(t),0);
    const pics=ts.slice(-3).map(t=>`<img src="${SPRITES[t.id].side}" alt="">`).join('');
    return `<div class="stc bnd">${b.tag&&!own?`<i class="sttag">${b.tag}</i>`:''}<div class="bpics">${pics}</div><b>${b.n}</b><small>${ts.length} tanks · worth 💎${worth.toLocaleString()}</small><button class="upbuy" data-bundle="${i}" ${own?'disabled':''}>${own?'✔ Owned':priceOf(b.id,b.p)}</button></div>`;}).join('')
    +`<div class="upnote"><button class="btn gray small" id="stRestore">Restore purchases</button></div>`;
  $('stRestore').onclick=restoreBuys;
  const early=ORDER.map(id=>TBY[id]).filter(t=>!isOwned(t)&&!isUnlocked(t)).slice(0,8);
  $('stTank').innerHTML=early.length?early.map(t=>`<div class="stc tk" data-spec="${t.id}"><img src="${SPRITES[t.id].side}" alt=""><b>${t.name}</b><small>Level ${t.unlock} · or now</small><button class="upbuy" data-tank="${t.id}" ${save.diamonds<diaPrice(t)?'disabled':''}>💎 ${diaPrice(t)}</button></div>`).join(''):'<div class="upnote">Every tank is already unlocked.</div>';
}
$('scrStore').addEventListener('click',e=>{const sp=e.target.closest('[data-spec]');if(sp)return openTankModal(TBY[sp.dataset.spec],'view'); // tap a tank card: full specs + 💎 unlock
  const b=e.target.closest('button.upbuy');if(!b||b.disabled)return;
  if(b.dataset.dia)return buyDiamonds(DIA_PACKS[+b.dataset.dia]);
  if(b.dataset.bundle)return buyBundle(BUNDLES[+b.dataset.bundle]);
  if(b.dataset.coin){const p=COIN_PACKS[+b.dataset.coin];if(save.diamonds<p.d)return;save.diamonds-=p.d;save.coins+=p.c;persist();sfx('pw_star');toast(`🪙 +${p.c.toLocaleString()} coins`);return renderStore();}
  if(b.dataset.tank)return openTankModal(TBY[b.dataset.tank],'view');
});
$('bStore').onclick=()=>{renderStore();showScreen('scrStore');};
$('balC').onclick=$('balD').onclick=()=>$('bStore').onclick();
playMusic('garage'); // Home music (starts on the first tap where the browser requires it)
if(dailyState().canClaim)setTimeout(()=>{renderDaily();$('dailyModal').classList.add('show');},600); // greet with the daily reward
renderHome();
{const m=$('scrMenu');m.querySelector('.hm-bg').style.backgroundImage=`url(${ASSETS.home})`;m.querySelector('.hm-logo').src=ASSETS.homelogo;m.querySelector('.hm-hero').src=ASSETS.homehero;}
$('bPlay').onclick=()=>{audioInit();$('playModal').classList.add('show');}; // PLAY -> Missions (single player) or Challenge (multiplayer)
$('pmCancel').onclick=()=>$('playModal').classList.remove('show');
$('playModal').onclick=e=>{if(e.target.id==='playModal')$('playModal').classList.remove('show');};
$('bPlaySP').onclick=()=>{$('playModal').classList.remove('show');audioInit();renderLevels();showScreen('scrLevels');};
$('bUpgrade').onclick=()=>{{const bk=$('scrUpgrade').querySelector('[data-back]');if(bk)bk.dataset.back='scrMenu';}upTank=upTank||selTank||'t01';renderUpgrades();showScreen('scrUpgrade');};
$('bMulti').onclick=()=>{$('playModal').classList.remove('show');audioInit();renderMaps();showScreen('scrMulti');};
$('teamName').value=save.teamName||'';$('teamName').oninput=()=>{const v=$('teamName').value.toUpperCase().replace(/[^A-Z0-9 _-]/g,'').slice(0,12);if($('teamName').value!==v)$('teamName').value=v;save.teamName=v.trim();persist();};
$('bGarage').onclick=()=>{renderGarage();showScreen('scrGarage');};

// ================= ACCOUNT + CLOUD SAVE =================
// Google sign-in (Android + iOS) / Apple sign-in (iOS) through @capacitor-firebase/authentication;
// the whole save lives in Firestore (REST) at saves/{uid}, readable and writable only by that player.
const FB_PROJECT='clash-of-crawlers',FS_DOC=uid=>`https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents/saves/${uid}`;
const FA=()=>{const C=window.Capacitor;return C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.FirebaseAuthentication||null;};
const isIOS=()=>{const C=window.Capacitor;return !!(C&&C.getPlatform&&C.getPlatform()==='ios');};
let acct=null,cloudT=null,cloudBusy=false,cloudLast=0;
// ONE ACTIVE DEVICE PER ACCOUNT: the cloud doc names the device that is signed in; another device can't use the account until it logs out there
const MYDEV=(()=>{try{let d=localStorage.getItem('coc_dev');if(!d){d=Date.now().toString(36)+Math.random().toString(36).slice(2,10);localStorage.setItem('coc_dev',d);}return d;}catch(e){return 'x';}})();
const LOCK_DAYS=7; // a device not seen for 7 days (lost / broken phone) no longer holds the account
const otherDev=c=>!!(c&&c.device&&c.device!==MYDEV&&Date.now()-(c.seen||c.updated||0)<LOCK_DAYS*864e5);
async function fbToken(){const r=await FA().getIdToken({forceRefresh:false});return r&&r.token;}
async function cloudGet(){const tk=await fbToken();const r=await fetch(FS_DOC(acct.uid),{headers:{Authorization:'Bearer '+tk}});
  if(r.status===404)return null;if(!r.ok)throw Error('cloud '+r.status);const j=await r.json();const f=j.fields||{};
  return f.data?{data:JSON.parse(f.data.stringValue),updated:+(f.updated&&f.updated.integerValue||0),device:f.device&&f.device.stringValue||'',seen:+(f.seen&&f.seen.integerValue||0)}:null;}
async function cloudPut(release){if(!acct||cloudBusy)return;cloudBusy=true;try{const tk=await fbToken();
  try{const c=await cloudGet();if(otherDev(c)){cloudBusy=false;return kicked();}if(c&&c.updated>(save.cloudAt||0)){cloudBusy=false;return cloudNewer(c);}}catch(e){} // another device saved since our last sync: merge instead of overwriting it
  const now=Date.now();
  const r=await fetch(FS_DOC(acct.uid),{method:'PATCH',headers:{Authorization:'Bearer '+tk,'Content-Type':'application/json'},
    body:JSON.stringify({fields:{data:{stringValue:JSON.stringify(save)},updated:{integerValue:String(now)},level:{integerValue:String(save.cleared||0)},device:{stringValue:release?'':MYDEV},seen:{integerValue:String(now)}}})});
  if(r.ok){cloudLast=now;save.cloudAt=now;save.localAt=now;try{localStorage.setItem('tankcity_v1',JSON.stringify(save));}catch(e){}}}catch(e){console.log('cloud save',e);}finally{cloudBusy=false;}
  if($('scrSettings').classList.contains('show'))renderAccount();}
function cloudSoon(){if(!acct)return;clearTimeout(cloudT);cloudT=setTimeout(cloudPut,15000);} // every save change reaches the cloud within ~15 s
const _persist=persist;persist=function(){if(acct)save.localAt=Date.now();_persist();cloudSoon();};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&acct&&cloudT){clearTimeout(cloudT);cloudT=null;cloudPut();}});
const fmtSave=s=>`Level ${s.cleared||0} · 🪙 ${(s.coins||0).toLocaleString()} · 💎 ${s.diamonds||0} · ${(s.owned||[]).length} tanks`;
// a save from another device is newer than what this phone last synced
function cloudNewer(c){
  if(G&&!G.over){cloudPend=c;return;} // never swap progress in the middle of a battle: done when the battle ends
  const dirty=(save.localAt||0)>(save.cloudAt||0);
  if(!dirty){applyCloud(c.data);save.cloudAt=c.updated;save.localAt=c.updated;_persist();toast('☁ Synced with your other device');try{renderAccount();}catch(e){}refreshScreens();return;}
  // both devices changed since the last sync: keep the best of both
  const m=mergeSaves(save,c.data);applyCloud(m);save.cloudAt=c.updated;save.localAt=Date.now();_persist();refreshScreens();
  clearTimeout(cloudT);cloudT=setTimeout(cloudPut,500);toast('☁ Progress merged from your other device');}
function mergeSaves(a,b){ // progress only goes up: highest level, best stars, every tank owned, highest upgrades; wallet from the newer save
  const newer=(b.localAt||0)>=(a.localAt||0)?b:a,older=newer===a?b:a;const o=Object.assign({},older,newer);
  o.cleared=Math.max(a.cleared||0,b.cleared||0);if(a.level!=null||b.level!=null)o.level=Math.max(a.level||0,b.level||0);
  o.coins=newer.coins;o.diamonds=newer.diamonds;
  for(const k of ['owned','fullups','bundles'])o[k]=[...new Set([...(a[k]||[]),...(b[k]||[])])]; // bought on either phone = owned
  o.stars={...(a.stars||{})};for(const k in b.stars||{})o.stars[k]=Math.max(o.stars[k]||0,b.stars[k]);
  o.tup={};for(const src of [a.tup||{},b.tup||{}])for(const id in src){o.tup[id]=o.tup[id]||{};for(const k in src[id]){const v=src[id][k];o.tup[id][k]=typeof v==='number'?Math.max(o.tup[id][k]||0,v):v;}}
  for(const k of ['xp','wins','kills','games','best','bestWave','ach'])if(typeof a[k]==='number'||typeof b[k]==='number')o[k]=Math.max(a[k]||0,b[k]||0);
  return o;}
let cloudPend=null,pullBusy=false;
async function cloudPull(){if(!acct||pullBusy||cloudBusy||(G&&!G.over))return;pullBusy=true;
  try{const c=await cloudGet();if(otherDev(c)){kicked();return;}if(c&&(c.device!==MYDEV||Date.now()-c.seen>6*36e5))cloudClaim(); // keep this phone marked as the active one
  if(!c){cloudSoon();}else if(c.updated>(save.cloudAt||0))cloudNewer(c);else if((save.localAt||0)>(save.cloudAt||0))cloudSoon();}catch(e){}finally{pullBusy=false;}}
function refreshScreens(){try{const on=document.querySelector('.screen.show');if(on)showScreen(on.id);}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(cloudPull,800);});
setInterval(()=>{if(!document.hidden)cloudPull();},60000);
function applyCloud(d){const keep={sound:save.sound,music:save.music};for(const k of Object.keys(save))delete save[k];Object.assign(save,{cleared:0,stars:{},inv:{air:0,mine:0},tup:{},owned:[]},d,keep);_persist();try{renderHome();}catch(e){}} // same object, so every reference sees the loaded progress
function inUseModal(){$('cloudModal').querySelector('.pmt').textContent='🔒 ACCOUNT IN USE';
  $('cmBody').innerHTML='This account is signed in on another device.<br><br><b>Log out on that device first</b> (Options → Sign out), then sign in here.<br><br><small>Your progress on this phone is kept. Lost that phone? The account frees up after 7 days without use.</small>';
  $('cmCloud').textContent='OK';$('cmLocal').style.display='none';$('cmCloud').onclick=()=>{$('cloudModal').classList.remove('show');};$('cloudModal').classList.add('show');}
async function cloudClaim(){try{const tk=await fbToken();await fetch(FS_DOC(acct.uid)+'?updateMask.fieldPaths=device&updateMask.fieldPaths=seen',{method:'PATCH',headers:{Authorization:'Bearer '+tk,'Content-Type':'application/json'},body:JSON.stringify({fields:{device:{stringValue:MYDEV},seen:{integerValue:String(Date.now())}}})});}catch(e){}}
async function kicked(){clearTimeout(cloudT);cloudT=null;const P=FA();try{if(P)await P.signOut();}catch(e){}setAcct(null);try{renderAccount();}catch(e){}inUseModal();}
async function afterSignIn(){
  $('cloudModal').querySelector('.pmt').textContent='☁ CLOUD SAVE FOUND';$('cmCloud').textContent='Use cloud save';$('cmLocal').style.display='';
  try{const c=await cloudGet();if(otherDev(c)){await kicked();return;}if(c)await cloudClaim(); // this device now holds the account
    if(!c){save.cloudAt=0;await cloudPut();toast('☁ Progress saved to your account');return;}
    const local=save,cd=c.data;
    if((cd.cleared||0)===(local.cleared||0)&&(cd.coins||0)===(local.coins||0)&&(cd.diamonds||0)===(local.diamonds||0)){save.cloudAt=c.updated;await cloudPut();toast('☁ Cloud save is up to date');return;}
    $('cmBody').innerHTML=`<b>Cloud:</b> ${fmtSave(cd)}<br><small>saved ${new Date(c.updated).toLocaleString()}</small><br><br><b>This phone:</b> ${fmtSave(local)}`;
    $('cloudModal').classList.add('show');
    $('cmCloud').onclick=()=>{$('cloudModal').classList.remove('show');applyCloud(cd);save.cloudAt=c.updated;save.localAt=c.updated;_persist();toast('☁ Cloud progress loaded');renderAccount();refreshScreens();};
    $('cmLocal').onclick=async()=>{$('cloudModal').classList.remove('show');save.cloudAt=c.updated;await cloudPut();toast('☁ This phone\'s progress saved to your account');};
  }catch(e){toast('☁ Could not reach the cloud save, try again later');}}
function setAcct(u,prov){acct=u?{uid:u.uid,name:u.displayName||'',email:u.email||'',prov:prov||(u.providerData&&u.providerData[0]&&u.providerData[0].providerId)||''}:null;}
let signing=false;
async function signIn(which,after){const P=FA();if(!P){toast('Sign-in works in the phone app');return;}if(signing)return;signing=true;
  toast(which==='apple'?'Opening Apple sign-in…':'Opening Google sign-in…');
  const slow=setTimeout(()=>{if(signing)toast('Still waiting for sign-in… check your internet');},20000);
  try{let r;
    if(which==='apple')r=await P.signInWithApple();
    else if(!isIOS()){ // Android: the classic account picker always shows a window; Credential Manager only as a fallback
      try{r=await P.signInWithGoogle({useCredentialManager:false});}
      catch(e){if(/cancel/i.test(String(e&&e.message)))throw e;r=await P.signInWithGoogle();}}
    else r=await P.signInWithGoogle();
    if(!r||!r.user){toast('Sign-in did not finish. Please try again.');return;}
    setAcct(r.user,which==='apple'?'apple.com':'google.com');autoName();renderAccount();renderHome();await afterSignIn();
    if(acct)toast('✅ Signed in'+(acct.name?' as '+firstName(acct.name):''));}
  catch(e){const m=String(e&&e.message||e);if(/cancel/i.test(m))toast('Sign-in cancelled');else toast('Sign-in failed: '+m.slice(0,80));}
  finally{clearTimeout(slow);signing=false;renderAccount();if(after)after();}}
async function signOut(){const P=FA();if(acct){clearTimeout(cloudT);for(let i=0;i<25&&cloudBusy;i++)await new Promise(r=>setTimeout(r,200));await cloudPut(true);}try{await P.signOut();}catch(e){}setAcct(null);renderAccount();toast('Signed out · your progress stays on this phone');}
async function deleteAcct(){if(!acct)return;if(!confirmDel){confirmDel=true;renderAccount();return;}
  try{const tk=await fbToken();await fetch(FS_DOC(acct.uid),{method:'DELETE',headers:{Authorization:'Bearer '+tk}});await FA().deleteUser();}
  catch(e){toast('Could not delete right now: please sign in again, then retry');confirmDel=false;renderAccount();return;}
  confirmDel=false;setAcct(null);renderAccount();toast('🗑 Account and cloud save deleted');}
let confirmDel=false;
function renderAccount(){try{renderProfAcct();}catch(e){}const b=$('acctBox');if(!b)return;
  if(!FA()){b.innerHTML='<div class="note">☁ Sign in to keep your progress safe and move it to a new phone. Available in the mobile app.</div>';return;}
  if(!acct){b.innerHTML=`<div class="note">Sign in to save your progress (levels, coins, 💎, tanks, upgrades) in the cloud and get it back on a new phone.</div>
      ${isIOS()?'<button class="btn asign" id="acApple"> Sign in with Apple</button>':''}<button class="btn gsign" id="acGoogle">G&nbsp; Sign in with Google</button>
      <button class="btn gray small" id="acRestore">Restore purchases</button>`;
    if($('acApple'))$('acApple').onclick=()=>signIn('apple');$('acGoogle').onclick=()=>signIn('google');$('acRestore').onclick=restoreBuys;return;}
  const when=save.cloudAt?new Date(save.cloudAt).toLocaleString():'not yet';
  b.innerHTML=`<div class="who">${acct.prov==='apple.com'?'':'G '}${esc(acct.name||acct.email||'Signed in')}<small>${esc(acct.email||'')}</small><small>☁ Last cloud save: ${when}</small></div>
    <button class="btn green" id="acSave">☁ Save to cloud now</button><button class="btn blue" id="acLoad">⬇ Load from cloud</button>
    <button class="btn gray small" id="acRestore">Restore purchases</button><button class="btn gray small" id="acOut">Sign out</button>
    <button class="btn ${confirmDel?'danger':'gray'} small" id="acDel">${confirmDel?'Tap again to DELETE account + cloud save':'Delete account'}</button>`;
  $('acSave').onclick=async()=>{clearTimeout(cloudT);await cloudPut();toast(save.cloudAt?'☁ Saved':'☁ Could not save, try again');};
  $('acLoad').onclick=afterSignIn;$('acRestore').onclick=restoreBuys;$('acOut').onclick=signOut;$('acDel').onclick=deleteAcct;}
(async()=>{const P=FA();if(!P)return;try{const r=await P.getCurrentUser();if(r&&r.user){setAcct(r.user);cloudPull();}}catch(e){}})();
function renderSettings(){
  document.querySelectorAll('#aiSeg button').forEach(b=>b.classList.toggle('on',b.dataset.ai===save.ai));
  document.querySelectorAll('#sndSeg button').forEach(b=>b.classList.toggle('on',(b.dataset.s==='1')===save.sound));
  document.querySelectorAll('#musSeg button').forEach(b=>b.classList.toggle('on',(b.dataset.m==='1')===(save.music!==false)));
  confirmDel=false;renderAccount();
}
$('bSettings').onclick=()=>{renderSettings();showScreen('scrSettings');};
document.querySelectorAll('#aiSeg button').forEach(b=>b.onclick=()=>{save.ai=b.dataset.ai;save.aiSet=true;persist();renderSettings();});
document.querySelectorAll('#musSeg button').forEach(b=>b.onclick=()=>{save.music=b.dataset.m==='1';persist();playMusic();renderSettings();});
document.querySelectorAll('#sndSeg button').forEach(b=>b.onclick=()=>{save.sound=b.dataset.s==='1';persist();audioInit();renderSettings();});
$('mBots').onclick=()=>toast('2 vs 2 with bots: you + 1 ally vs 2 enemies');
$('multiNext').onclick=()=>{pending={mode:'mp',map:selMap};openTankSelect();};
$('tankBack').onclick=()=>showScreen(pending&&pending.mode==='sp'?'scrLevels':pending&&pending.mode==='lanpick'?'scrLan':'scrMulti');
$('pauseBtn').onclick=togglePause;
$('pResume').onclick=togglePause;
$('pauseBtn').addEventListener('click',()=>{$('pRetry').style.display=G&&G.cfg.lan?'none':'';});
$('pRetry').onclick=()=>{if(G&&G.cfg.lan)return;$('ovPause').classList.remove('show');startGame(G.cfg);};
$('pQuit').onclick=()=>{if(G&&G.cfg.lan)lanLeave();quitToMenu();};
function toTankSelect(cfg){pending=Object.assign({},cfg);selTank=cfg.tank;G=null;$('hud').style.display='none';$('pauseBtn').style.display='none';$('ovEnd').classList.remove('show');openTankSelect();}
$('eRetry').onclick=()=>{if(G&&G.cfg.lan){lanBackToLobby();return;}toTankSelect(G.cfg);};
$('eMenu').onclick=()=>{if(G&&G.cfg.lan){lanLeave();quitToMenu();return;}const sp=G&&G.cfg.mode==='sp',champ=sp&&G.won&&{100:'champion',200:'champion2',300:'champion3'}[G.cfg.level];quitToMenu();if(sp){renderLevels();showScreen('scrLevels');if(champ)setTimeout(()=>playClip(champ),400);}}; // beat Level 100: victory voice on the map
$('eDouble').onclick=()=>{if(!lastEarned)return;$('eDouble').disabled=true;showRewardedAd(ok=>{if(!ok){$('eDouble').disabled=false;return;}save.coins+=lastEarned;persist();toast(`🪙 +${lastEarned} bonus coins`);lastEarned=0;$('eDouble').style.display='none';});};
$('eUp').onclick=()=>{if(!G)return;const id=G.player&&G.player.def?G.player.def.id:selTank,sp=G.cfg.mode==='sp',lan=G.cfg.lan; // upgrade the tank that was just used
  if(lan){lanLeave();}quitToMenu();upTank=TBY[id]?id:(selTank||'t01');renderUpgrades();showScreen('scrUpgrade');
  const bk=$('scrUpgrade').querySelector('[data-back]');if(bk)bk.dataset.back=sp?'scrLevels':'scrMenu';if(sp)renderLevels();};
$('eNext').onclick=()=>toTankSelect(Object.assign({},G.cfg,{level:G.cfg.level+1}));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!G.paused&&!G.over&&!G.cfg.lan)togglePause();});

// ================= LOOP =================
let last=performance.now();
function loop(now){
  const elapsed=now-last;last=now;
  trackFrame(elapsed);
  const dt=Math.min(.05,elapsed/1000);
  document.body.classList.toggle('incut',!!(G&&G.cut)); // hide the scoreboard during the diagonal split-screen scenes (round start, airstrike)
  if(NET.role==='client')clientUpdate(dt);else{update(dt);if(NET.role==='host')hostTick(dt);}
  render();
  hudT-=dt;if(hudT<=0){hudT=.2;updateHud();}
  requestAnimationFrame(loop);
}
resize();requestAnimationFrame(loop);[300,1000,2500].forEach(ms=>setTimeout(resize,ms));document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(resize,150);});
// test hooks
window.TC={isCharging:t=>isCharging(t),revealTest:()=>revealBases(),tileStuck:(x,y)=>tileStuck(x,y),get G(){return G},get clips(){return Object.fromEntries(Object.entries(CLIPBUF).map(([k,v])=>[k,!!(v&&v.duration)]))},get music(){return musicKey+(musicEl&&!musicEl.paused?":playing":":paused")},endGame,capOf,readPlayer,get input(){return input},startGame,sfx,uiClank,cloudPull,cloudPut,signOut:()=>signOut(),signInTest:async()=>{setAcct({uid:'u1'});await afterSignIn();},shotSfx,shellSize,setAC:a=>{AC=a;},TANKS,audioInit,useAirTest:(i)=>useAir(i===undefined?G.player:G.tanks[i]),plantTest:()=>plantMine(G.player),finishMatch:(w,why)=>finishMatch(w,why),damageTest:(o,d,s)=>damageTank(o,d,s),hitBrick:(c,r,a)=>hitBrick(c,r,a),render:()=>render(),showNewTanks:l=>showNewTanks(l),buildSP,buildMP,reachable,update,MP_MAPS,save};
// ================= REWARDED ADS =================
// In the app: AdMob rewarded ad via @capacitor-community/admob. Replace these Google TEST ids with your own Rewarded ad unit ids.
const ADMOB_REWARDED_ID={android:'ca-app-pub-3940256099942544/5224354917',ios:'ca-app-pub-3940256099942544/1712485313'};
let adReady=false;
async function showRewardedAd(done){
  const C=window.Capacitor,AdMob=C&&C.Plugins&&C.Plugins.AdMob;
  // "Loading ad" window while the ad is fetched; Cancel gives up (no reward, nothing starts)
  let cancelled=false;const L=$('adLoad');L.classList.add('show');$('adLoadCancel').onclick=()=>{cancelled=true;L.classList.remove('show');};
  if(AdMob&&C.isNativePlatform&&C.isNativePlatform()){
    let got=false,shown=false;const hs=[];
    try{if(!adReady){await AdMob.initialize({});
        try{const ci=await AdMob.requestConsentInfo();if(ci&&ci.isConsentFormAvailable&&ci.status==='REQUIRED')await AdMob.showConsentForm();}catch(e){} // Google consent form where the law requires it (EEA/UK/CH)
        adReady=true;}
      if(cancelled)return;
      // the reward can arrive while the ad is still on screen: only continue once the ad is CLOSED
      let closed;const closedP=new Promise(r=>closed=r);
      hs.push(await AdMob.addListener('onRewardedVideoAdReward',()=>{got=true;}));
      hs.push(await AdMob.addListener('onRewardedVideoAdDismissed',()=>closed()));
      hs.push(await AdMob.addListener('onRewardedVideoAdFailedToShow',()=>closed()));
      await AdMob.prepareRewardVideoAd({adId:ADMOB_REWARDED_ID[C.getPlatform()]||ADMOB_REWARDED_ID.android});
      if(cancelled){hs.forEach(h=>{try{h.remove()}catch(e){}});return;}
      L.classList.remove('show');shown=true;
      const r=await AdMob.showRewardVideoAd();if(r&&r.amount!=null)got=true;
      await closedP;
    }catch(e){L.classList.remove('show');if(!cancelled&&!shown)toast('📺 No ad available right now, try again later');}
    hs.forEach(h=>{try{h.remove()}catch(e){}});
    if(cancelled)return;
    if(!got&&shown)toast('📺 Watch the whole ad to get the reward');
    done(got);return;}
  // web / test build: a short "loading", then a 5-second stand-in ad
  await new Promise(r=>setTimeout(r,800));if(cancelled)return;L.classList.remove('show');
  const m=$('adModal');let n=5;$('adCount').textContent=n;$('adClaim').disabled=true;m.classList.add('show');
  const iv=setInterval(()=>{n--;$('adCount').textContent=Math.max(0,n);if(n<=0){clearInterval(iv);$('adClaim').disabled=false;}},1000);
  $('adClaim').onclick=()=>{m.classList.remove('show');done(true);};
  $('adSkip').onclick=()=>{clearInterval(iv);m.classList.remove('show');done(false);};
}
// ================= UPGRADE SCREEN =================
let upTank=null;
function upCost(k,l){const u=UPG[k];const i=l-(u.base||0);return i<u.cost.length?u.cost[i]:null;}
function upRow(k,l,tid,locked){const u=UPG[k],c=upCost(k,l),max=l>=u.max,can=!locked&&!max&&save.coins>=c,b=u.base||0;
  const pips=Array.from({length:u.max-b},(_,i)=>`<i class="${i<l-b?'on':''}"></i>`).join('');
  return `<div class="uprow"><img src="${upIcon(k,l)}" alt=""><div class="upt"><b>${u.n}</b><small>${u.fx(l)}${max?'':` → <em>${u.fx(l+1)}</em>`}</small><span class="pips">${pips}</span></div>
    <button class="upbuy" data-k="${k}"${tid?` data-t="${tid}"`:''} ${can?'':'disabled'}>${locked?'🔒':max?'MAX':'🪙 '+c.toLocaleString()}</button></div>`;}
// ⚡ Full upgrade: one-time purchase per tank (product id fullup_<tank id>) that maxes all 10 upgrades
const FULLUP_PRICE='$0.99';
const isMaxed=id=>Object.keys(UPG).every(k=>lvOf(id,k)>=UPG[k].max);
function grantFullUp(id){if(!TBY[id])return;const u=save.tup[id]=save.tup[id]||{};for(const k in UPG)u[k]=UPG[k].max;
  save.fullups=save.fullups||[];if(!save.fullups.includes(id))save.fullups.push(id);}
function buyFullUp(id){buyIAP('fullup_'+id,()=>{grantFullUp(id);toast(`⚡ ${TBY[id].name} is fully upgraded!`);renderUpgrades();});}
function renderUpgrades(){const scr=$('scrUpgrade'),keepY=scr.scrollTop;renderUpgrades0();scr.scrollTop=keepY;}
function renderUpgrades0(){
  $('upCoins').textContent='🪙 '+save.coins.toLocaleString();
  // every tank is listed (in unlock order); ones you don't own are shown locked with a way to unlock them
  const list=ORDER.map(id=>TBY[id]).sort((a,b)=>isOwned(b)-isOwned(a));if(!TBY[upTank])upTank=list[0].id;
  const d0=TBY[upTank],d=upDef(d0),mine=isOwned(d0);
  $('upTanks').innerHTML=list.map(t=>`<button class="upTk${t.id===upTank?' sel':''}${isOwned(t)?'':' lk'}" data-id="${t.id}"><img src="${SPRITES[t.id].top}" alt="${t.name}">${isOwned(t)?'':'<i>🔒</i>'}</button>`).join('');
  $('upTankInfo').innerHTML=`<img class="upSide" src="${SPRITES[d0.id].side}" alt=""><b>${d0.name}</b><span>❤ HP ${d.gHP} · 💥 Damage ${Math.round(weapon(d).dmg)} · » Speed ${d.gSpd.toFixed(1)}</span>`;
  if(!mine){const lv=isUnlocked(d0),dp=diaPrice(d0);
    $('upTankInfo').innerHTML+=`<div class="upLock">🔒 ${lv?'Unlocked at your level · buy it to upgrade':`Unlocks at Level ${d0.unlock}`}</div><div class="upLockBtns">
      <button class="btn small gray" data-upspec="1">Specs</button>${lv?`<button class="btn small tmbuy" data-upbuy="c" ${save.coins<d0.price?'disabled':''}>🪙 Buy · ${d0.price.toLocaleString()}</button>`:`<button class="btn small tmbuy dia" data-upbuy="d" ${save.diamonds<dp?'disabled':''}>💎 Unlock now · ${dp}</button>`}</div>`;}
  if(mine&&!isMaxed(upTank))$('upTankInfo').innerHTML+=`<div class="upLockBtns"><button class="btn small tmbuy dia" data-fullup="1">⚡ Full upgrade · ${FULLUP_PRICE}</button></div>`;
  $('upTankRows').innerHTML=['spd','hp','pow'].map(k=>upRow(k,lvOf(upTank,k),mine?upTank:null,!mine)).join('');
  $('upGearRows').innerHTML=['air','calls','mine','invis','star','dur','resp'].map(k=>upRow(k,lvOf(upTank,k),mine?upTank:null,!mine)).join('');
  {const row=$('upTanks'),sel=row.querySelector('.sel');if(sel){const r=row.getBoundingClientRect(),b=sel.getBoundingClientRect();row.scrollLeft+=b.left-r.left-(r.width-b.width)/2;}} // centre the chosen tank sideways only: buying never jumps the page back to the top
}
$('scrUpgrade').addEventListener('click',e=>{
  const tk=e.target.closest('.upTk');if(tk){upTank=tk.dataset.id;renderUpgrades();return;}
  if(e.target.closest('[data-upspec]'))return openTankModal(TBY[upTank],'view');
  if(e.target.closest('[data-fullup]'))return buyFullUp(upTank);
  const ub=e.target.closest('[data-upbuy]');if(ub&&!ub.disabled){const t=TBY[upTank];
    if(ub.dataset.upbuy==='c'){if(save.coins<t.price||isOwned(t))return;save.coins-=t.price;}else{const dp=diaPrice(t);if(save.diamonds<dp||isOwned(t))return;save.diamonds-=dp;}
    save.owned.push(t.id);persist();sfx('pw_star');toast(`🎉 ${t.name} is yours!`);renderUpgrades();return;}
  const b=e.target.closest('.upbuy');if(!b||b.disabled)return;const k=b.dataset.k;
  const id=b.dataset.t,l=lvOf(id,k),c=upCost(k,l);if(c==null||save.coins<c)return;
  save.coins-=c;(save.tup[id]=save.tup[id]||{})[k]=l+1;
  persist();sfx('pw_star');renderUpgrades();
});


// ================= WI-FI MULTIPLAYER (same Wi-Fi / LAN) =================
// One phone hosts: it runs the whole battle and streams snapshots ~15x/s to the others over a WebSocket.
// Guests only send their joystick / fire / power buttons and draw what the host sends.
// Needs the Cordova plugins cordova-plugin-websocket-server (host) + cordova-plugin-zeroconf (finding games).
// Guests see the map mirrored so they always drive from the left (blue) side like in every other mode.
// ?landev in the URL = test mode: two browser tabs talk through a BroadcastChannel instead of Wi-Fi.
const LAN_PORT=47777,LAN_SVC='_cocwars._tcp.';
const NET={role:null,peers:new Map(),lobby:null,me:0,ct:0,ev:[],seq:0,snapT:0,inT:0,cutSeq:0,bid:0,sent:null,ws:null,bc:null,myId:null,csend:null,found:new Map(),ip:'',adv:null,svc:null,quiet:false,joining:false,last:null};
const lanDev=()=>/[?&]landev/.test(location.search);
const zc=()=>window.cordova&&cordova.plugins&&cordova.plugins.zeroconf;
const wss=()=>window.cordova&&cordova.plugins&&cordova.plugins.wsserver;
const lanReady=()=>lanDev()||!!wss();
const r2=v=>Math.round((v||0)*100)/100;
const esc=s=>String(s==null?'':s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'})[c]);
const lanTup=id=>{const u=save.tup[id]||{},o={};for(const k in UPG)if(u[k]!=null)o[k]=u[k];return o;};
const cleanTup=u=>{const o={};if(u&&typeof u==='object')for(const k in UPG){const v=+u[k];if(v>=0)o[k]=Math.min(UPG[k].max,Math.floor(v));}return o;};
const randTank=()=>ORDER[Math.floor(Math.random()*ORDER.length)];
function bcast(m){const s=JSON.stringify(m);for(const f of NET.peers.values())try{f(s);}catch(e){}}
function sendTo(cid,m){const f=NET.peers.get(cid);if(f)try{f(JSON.stringify(m));}catch(e){}}
function pickIp(res){const all=[];for(const k in res){const a=res[k]&&res[k].ipv4Addresses;if(a)all.push(...a);}
  return all.find(ip=>/^(192\.168|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip))||all.find(ip=>ip&&ip!=='127.0.0.1')||'';}

// ---------- host side ----------
function hostOpen(ok,fail){
  NET.role='host';NET.peers.clear();
  if(lanDev()){const bc=NET.bc=new BroadcastChannel('coc-lan');
    bc.onmessage=e=>{const d=e.data;if(!d||d.to!=='host')return;
      if(d.open){NET.peers.set(d.from,s=>bc.postMessage({to:d.from,m:s}));return;}
      try{hostMsg(d.from,JSON.parse(d.m));}catch(err){console.error(err);}};
    NET.ip='dev';NET.adv=setInterval(()=>{if(NET.bc)NET.bc.postMessage({to:'*',adv:{name:save.name,ip:'dev'}});},600);ok();return;}
  const W=wss();if(!W){NET.role=null;fail('Wi-Fi battles work in the Android / iPhone app');return;}
  W.start(LAN_PORT,{
    onFailure:()=>{if(NET.role==='host'){toast('📶 Wi-Fi game stopped');lanLeave();showScreen('scrMulti');}},
    onOpen:conn=>{NET.peers.set(conn.uuid,s=>W.send(conn,s));},
    onMessage:(conn,msg)=>{try{hostMsg(conn.uuid,JSON.parse(msg));}catch(err){}},
    onClose:conn=>hostDrop(conn.uuid),
    tcpNoDelay:true},
    ()=>{W.getInterfaces(res=>{NET.ip=pickIp(res);zcRegister();ok();},()=>ok());},
    err=>{NET.role=null;fail('Could not start the Wi-Fi game ('+err+'). Check that Wi-Fi is on.');});
}
function zcRegister(){const Z=zc();if(!Z)return;NET.svc=(save.name+' '+Math.floor(Math.random()*9000+1000)).slice(0,30);
  try{Z.register(LAN_SVC,'local.',NET.svc,LAN_PORT,{ip:NET.ip,name:save.name},()=>{},()=>{});}catch(e){}}
function newLobby(){
  NET.lobby={map:selMap,slots:[0,1,2,3].map(i=>({team:i>>1,slot:i&1,human:false,cid:null,name:'',av:'',tank:randTank(),tup:{},lv:save.ai||'rookie'}))};
  Object.assign(NET.lobby.slots[0],{human:true,cid:'host',name:save.name,av:save.avatar,tank:selTank,tup:lanTup(selTank)});NET.me=0;
}
function lobbyFor(i){return{t:'lobby',map:NET.lobby.map,you:i,ip:NET.ip,slots:NET.lobby.slots.map(s=>({team:s.team,slot:s.slot,human:s.human,name:s.name,av:s.av,tank:s.tank,tup:s.tup,lv:s.lv}))};}
function pushLobby(){if(NET.role!=='host'||!NET.lobby)return;NET.lobby.slots.forEach((s,i)=>{if(s.human&&s.cid!=='host')sendTo(s.cid,lobbyFor(i));});
  NET.me=NET.lobby.slots.findIndex(s=>s.cid==='host');renderLan();}
const SWAP_F=['human','cid','name','av','tank','tup','lv'];
function swapSlots(a,b){const A=NET.lobby.slots[a],B=NET.lobby.slots[b];for(const f of SWAP_F){const v=A[f];A[f]=B[f];B[f]=v;}}
function switchSide(i){const L=NET.lobby;if(!L)return;const tm=L.slots[i].team,j=L.slots.findIndex(s=>s.team!==tm&&!s.human);
  if(j<0){if(NET.role==='host'&&i===NET.me)toast('The other team is full');return;}swapSlots(i,j);pushLobby();}
function hostMsg(cid,m){
  if(!m||!m.t)return;
  if(m.t==='in'){hostInput(cid,m);return;}
  const L=NET.lobby;
  if(m.t==='hello'){
    if(!L||(G&&G.cfg.lan&&!G.over)){sendTo(cid,{t:'full',why:'That battle already started'});return;}
    const j=[2,1,3].find(i=>!L.slots[i].human);if(j===undefined){sendTo(cid,{t:'full',why:'That game is full (4 players)'});return;}
    Object.assign(L.slots[j],{human:true,cid,name:String(m.name||'Player').replace(/[<>]/g,'').slice(0,16),av:TBY[m.av]?m.av:'t01',tank:TBY[m.tank]?m.tank:'t01',tup:cleanTup(m.tup)});
    sfx('pw_star');toast(`📶 ${L.slots[j].name} joined`);pushLobby();return;}
  const i=L?L.slots.findIndex(s=>s.cid===cid):-1;
  if(m.t==='tank'&&i>=0&&TBY[m.tank]){L.slots[i].tank=m.tank;L.slots[i].tup=cleanTup(m.tup);pushLobby();}
  else if(m.t==='side'&&i>=0)switchSide(i);
  else if(m.t==='bye')hostDrop(cid);
}
function hostDrop(cid){
  if(!NET.peers.has(cid)&&!(NET.lobby&&NET.lobby.slots.some(s=>s.cid===cid)))return;
  NET.peers.delete(cid);
  if(NET.lobby)for(const s of NET.lobby.slots)if(s.cid===cid){toast(`📶 ${s.name} left`);Object.assign(s,{human:false,cid:null,name:'',av:'',tup:{}});}
  if(G&&G.cfg.lan)for(const t of G.tanks)if(t.cid===cid){t.remote=false;t.cid=null;t.pname=null;t.ai.skill=.75;t.ai.role=t.slot?'hunt':'attack';t.ai.plan=0;}
  pushLobby();
}
function hostInput(cid,m){
  if(!G||!G.cfg.lan)return;const t=G.tanks.find(o=>o.remote&&o.cid===cid);if(!t)return;
  const md=d=>d>=0&&t.team&&d%2?4-d:d; // guests on the red team see a mirrored map
  if('d' in m){t.rin.d=md(+m.d);t.rin.keep=md(+m.k);t.rin.at=performance.now();
    if(m.ch&&!t.rin.charging)t.rin.chargeT=0;t.rin.charging=!!m.ch;}
  if(m.sh!=null)t.rin.shot={c:Math.max(0,Math.min(1,+m.sh||0)),ttl:.35};
  if(m.a==='air')useAir(t);else if(m.a==='mine')plantMine(t);else if(m.a==='invis')useInvis(t);
}
function lanStart(){
  if(NET.role!=='host'||!NET.lobby)return;
  const L=NET.lobby,slots=L.slots.map(s=>Object.assign({},s));
  slots.forEach((s,i)=>{if(s.human&&s.cid!=='host')sendTo(s.cid,{t:'start',map:L.map,you:i,slots:slots.map(x=>({team:x.team,slot:x.slot,human:x.human,name:x.name,tank:x.tank,tup:x.tup,lv:x.lv}))});});
  NET.sent=null;NET.seq=0;NET.ev=[];NET.cutSeq=0;NET.bid=0;NET.snapT=0;
  $('ovEnd').classList.remove('show');$('ovPause').classList.remove('show');audioInit();
  startGame({mode:'mp',map:L.map,botWave:false,lan:{slots,me:NET.me,ct:0}});
}
function hostTick(dt){
  if(!G||!G.cfg.lan)return;
  if(G.cut&&!G.cut.id)G.cut.id=++NET.cutSeq;
  for(const b of G.bullets)if(!b.id)b.id=++NET.bid;
  const now=performance.now();
  for(const t of G.tanks)if(t.remote&&t.rin.at&&now-t.rin.at>600){t.rin.d=-1;t.rin.keep=-1;} // lost touch: stop driving
  NET.snapT-=dt;if(NET.snapT>0)return;NET.snapT=1/15;
  if(!NET.peers.size){NET.ev=[];return;}
  const s=snapshot();NET.ev=[];bcast(s);
}
function snapshot(){
  const s={t:'s',n:NET.seq++,tm:r2(G.time),
    k:G.tanks.map(t=>[r2(t.x),r2(t.y),t.dir,Math.round(t.hp),Math.round(t.maxHp),t.alive?1:0,r2(t.respawnT),t.stars,r2(t.shieldT),r2(t.bigShield),r2(t.invisT),r2(t.frozenT),r2(t.stunT),r2(t.slowT),r2(t.speedT),r2(t.revealT),
      t.kills,t.deaths,t.air,t.mines,t.invis||0,t.def.id,t.moving?1:0,r2(t.puff),r2(t.rapidT),isCharging(t)?1:0,Math.round(t.baseDmg||0),t.pups||0]),
    b:G.bullets.map(b=>[b.id,r2(b.x),r2(b.y),b.dir,r2(b.spd),b.kind,r2(b.charge),r2(b.big),r2(b.trav),b.range,b.team,b.tid]),
    p:G.powers.map(p=>[p.x,p.y,p.p.k,r2(p.t)]),
    mi:G.mines.map(m=>[m.x,m.y,m.team,r2(m.arm)]),
    bs:G.bases.map(b=>[Math.round(b.hp),b.max,b.bx,b.by,b.cx,b.cy,r2(b.flash),b.defUntil>G.time?1:0]),
    st:G.strikes.map(x=>[r2(x.cx),r2(x.cy),r2(x.t),x.team,x.planes,x.u?x.u.def.id:'']),
    cut:G.cut?[G.cut.id,G.cut.kind||'',G.cut.team||0,G.cut.tank||'',G.cut.text||'',r2(G.cut.t),G.cut.dur]:null,
    si:G.sight.map(r2),fo:G.fort.map(r2),rv:G.revealed?1:0,et:G.endT===undefined?-1:r2(G.endT),rp:G.revealPending?1:0,sd:G.sudden?1:0,sh:r2(G.shake),fl:r2(G.flash),
    bb:G.baseBoom?[G.baseBoom.team,r2(G.baseBoom.t)]:null,
    wv:(G.waves||[]).map(w=>[r2(w.x),r2(w.y),r2(w.r),w.max,r2(w.a),w.c||'']),
    bm:G.beams.map(b=>[r2(b.x),r2(b.y),r2(b.life)]),bo:G.bolts.map(b=>[r2(b.x1),r2(b.y1),r2(b.x2),r2(b.y2),r2(b.life)]),
    shh:G.shieldHit.map(h=>[h.c,h.r,r2(h.t)]),ev:NET.ev};
  if(!NET.sent||s.n%45===0){s.tg=Array.from(G.m.g);s.th=Array.from(G.m.h);NET.sent={g:G.m.g.slice(),h:G.m.h.slice()};} // full map every 3 s, changes in between
  else{const d=[],g=G.m.g,h=G.m.h,o=NET.sent;for(let i=0;i<g.length;i++)if(g[i]!==o.g[i]||h[i]!==o.h[i]){d.push(i,g[i],h[i]);o.g[i]=g[i];o.h[i]=h[i];}if(d.length)s.td=d;}
  return s;
}
// the host records sounds / explosions / messages so the guests get them too
const lanRec=()=>NET.role==='host'&&G&&G.cfg&&G.cfg.lan;
{const _sfx=sfx;sfx=function(k){if(NET.quiet)return;_sfx(k);
  if(lanRec()&&k!=='spawn'&&!/^pw_/.test(k)&&k!=='win'&&k!=='lose'){const kk=k==='hurt'||k==='hitEnemy'?'hit':k;if(!NET.ev.some(e=>e[0]==='s'&&e[1]===kk))NET.ev.push(['s',kk]);}};}
{const _boom=boom;boom=function(x,y,size,color){_boom(x,y,size,color);if(lanRec()&&NET.ev.length<120)NET.ev.push(['b',r2(x),r2(y),r2(size),color||0]);};}
{const _note=note;note=function(msg,side){_note(msg,side);
  if(!lanRec()||G.over||/^✅|Bases revealed|Enemy Radar/.test(msg))return;
  const m=String(msg).replace(/^(\S+\s)You\b/u,'$1'+save.name);if(/\b(you|your)\b/i.test(m))return; // "you" lines only make sense on this phone
  NET.ev.push(['n',m,side||'C']);};}
{const _clip=playClip;playClip=function(k,fb){_clip(k,fb);if(lanRec()&&['incoming','reveal','rollout'].includes(k))NET.ev.push(['c',k]);};}
{const _end=endGame;endGame=function(w,why){if(lanRec()&&!G.over)bcast({t:'end',w,why});_end(w,why);};}

// ---------- guest side ----------
function scanStart(){
  NET.found.clear();
  if(lanDev()){if(!NET.bc){NET.bc=new BroadcastChannel('coc-lan');NET.bc.onmessage=clientBC;}return;}
  const Z=zc();if(!Z)return;
  try{Z.watch(LAN_SVC,'local.',r=>{const s=r&&r.service;if(!s)return;const tx=s.txtRecord||{},ip=tx.ip||(s.ipv4Addresses||[])[0];
    if(r.action==='removed'){for(const [k,v] of NET.found)if(v.svc===s.name)NET.found.delete(k);}
    else if(ip)NET.found.set(ip,{name:tx.name||s.name,ip,svc:s.name});
    if(NET.role===null)renderLan();},()=>{});}catch(e){}
}
function scanStop(){const Z=zc();if(Z)try{Z.unwatch(LAN_SVC,'local.');}catch(e){}}
function clientBC(e){const d=e.data;if(!d)return;
  if(d.adv){if(NET.role===null&&NET.lanView==='join'){const had=NET.found.has('dev');NET.found.set('dev',{name:d.adv.name,ip:'dev'});if(!had)renderLan();}return;}
  if(NET.role==='client'&&d.to===NET.myId)try{clientMsg(JSON.parse(d.m));}catch(err){console.error(err);}}
function lanJoin(ip){
  ip=String(ip||'').trim();if(!ip)return;
  NET.role='client';NET.lobby=null;NET.joining=true;renderLan();
  const hello=()=>NET.csend(JSON.stringify({t:'hello',name:save.name,av:save.avatar,tank:selTank,tup:lanTup(selTank)}));
  if(lanDev()){NET.myId='c'+Math.random().toString(36).slice(2,8);if(!NET.bc){NET.bc=new BroadcastChannel('coc-lan');}NET.bc.onmessage=clientBC;
    NET.csend=s=>NET.bc&&NET.bc.postMessage({to:'host',from:NET.myId,m:s});NET.bc.postMessage({to:'host',from:NET.myId,open:true});hello();
    setTimeout(()=>{if(NET.role==='client'&&!NET.lobby){toast('No answer from that game');lanLeave();renderLan();}},4000);return;}
  let ws;try{ws=NET.ws=new WebSocket(`ws://${ip}:${LAN_PORT}`);}catch(e){NET.role=null;toast('That code does not look right');renderLan();return;}
  NET.csend=s=>{if(ws.readyState===1)ws.send(s);};
  const to=setTimeout(()=>{if(ws.readyState!==1){ws.onclose=null;try{ws.close();}catch(e){}NET.role=null;NET.ws=null;toast('Could not reach that game. Same Wi-Fi?');renderLan();}},6000);
  ws.onopen=()=>{clearTimeout(to);hello();};
  ws.onmessage=e=>{try{clientMsg(JSON.parse(e.data));}catch(err){console.error(err);}};
  ws.onclose=()=>{clearTimeout(to);if(NET.role==='client'&&NET.ws===ws)clientLost('📶 Lost connection to the host');};
}
function clientLost(msg){toast(msg);lanLeave();if(G)quitToMenu();showScreen('scrMulti');}
function clientMsg(m){
  if(NET.role!=='client'||!m)return;
  if(m.t==='s'){applySnap(m);return;}
  if(m.t==='lobby'){NET.joining=false;NET.lobby=m;NET.me=m.you;if(!G)renderLan();return;}
  if(m.t==='full'){toast(m.why||'That game is full');lanLeave();renderLan();return;}
  if(m.t==='start'){NET.me=m.you;NET.ct=m.slots[m.you].team;NET.last=null;
    const slots=m.slots.map(s=>Object.assign({},s,{team:s.team^NET.ct}));
    $('ovEnd').classList.remove('show');$('ovPause').classList.remove('show');audioInit();NET.inT=0;
    startGame({mode:'mp',map:m.map,botWave:false,lan:{slots,me:m.you,ct:NET.ct}});return;}
  if(m.t==='end'){if(G&&!G.over)endGame(m.w<0?-1:m.w^NET.ct,m.why);return;}
  if(m.t==='bye'){clientLost('📶 The host closed the game');}
}
function applySnap(s){
  if(!G||!G.cfg.lan)return;
  const ct=NET.ct,MX=x=>ct?COLS-x:x,MD=d=>ct&&d%2?4-d:d,MI=i=>ct?i-i%COLS+(COLS-1-i%COLS):i,TM=tm=>tm^ct;
  // map
  const setTile=(i,g,h)=>{const j=MI(i);if(G.m.g[j]===g&&G.m.h[j]===h)return;
    if(G.m.g[j]===BR&&g===E){const c=j%COLS,r=(j-c)/COLS;for(let k=0;k<6;k++)G.parts.push({x:c+.5,y:r+.5,vx:(Math.random()-.5)*4,vy:(Math.random()-.5)*4,life:.4,max:.4,c:G.m.theme.b,s:.16});}
    G.m.g[j]=g;G.m.h[j]=h;markTerrain(G.m,j%COLS,Math.floor(j/COLS));G.dirty=1;};
  if(s.tg)for(let i=0;i<s.tg.length;i++)setTile(i,s.tg[i],s.th[i]);
  if(s.td)for(let i=0;i<s.td.length;i+=3)setTile(s.td[i],s.td[i+1],s.td[i+2]);
  // tanks
  s.k.forEach((a,i)=>{const t=G.tanks[i];if(!t)return;
    const [x,y,dir,hp,maxHp,alive,respawnT,stars,shieldT,bigShield,invisT,frozenT,stunT,slowT,speedT,revealT,kills,deaths,air,mines,invis,id,moving,puff,rapidT,chg,bd,pu]=a;t.baseDmg=bd||0;t.pups=pu||0;
    const X=MX(x),was=t.alive,oldHp=t.hp;
    if(!was&&alive||Math.hypot(X-t.x,y-t.y)>2.5){t.x=X;t.y=y;}
    t.tx=X;t.ty=y;t.dir=MD(dir);t.hp=hp;t.maxHp=maxHp;t.alive=!!alive;t.respawnT=respawnT;t.stars=stars;t.shieldT=shieldT;t.bigShield=bigShield;t.invisT=invisT;
    t.frozenT=frozenT;t.stunT=stunT;t.slowT=slowT;t.speedT=speedT;t.revealT=revealT;t.kills=kills;t.deaths=deaths;t.air=air;t.mines=mines;t.invis=invis;
    t.moving=!!moving;t.puff=Math.max(t.puff||0,puff);t.rapidT=rapidT;t.netCharge=!!chg;
    if(t.def.id!==id){t.def=TBY[id];t.w=weapon(t.def);}
    if(was&&!alive)t.diedAt=G.time;
    if(t.alive&&hp<oldHp-.5){t.flash=.12;if(t.isPlayer)sfx('hurt');}
    if(t.isPlayer&&!was&&alive&&NET.last)sfx('spawn');});
  // shells (moved forward locally between snapshots)
  const old=new Set(G.bullets.map(b=>b.id));
  G.bullets=s.b.map(([id,x,y,dir,spd,kind,charge,big,trav,range,team,tid])=>{const b={id,x:MX(x),y,dir:MD(dir),spd,kind,charge:charge||undefined,big:big||undefined,trav,range,team:TM(team),life:0,tid};
    if(!old.has(id)&&trav<1.5&&(kind!=='flame'||charge||Math.random()<.35)){const me=G.player;shotSfx(tid,kind,charge||0,b.x,b.y,!!(me&&me.def.id===tid&&Math.hypot(me.x-b.x,me.y-b.y)<1.6));}
    if(!old.has(id))for(let i=0;i<3;i++)G.parts.push({x:b.x,y:b.y,vx:DX[b.dir]*2+(Math.random()-.5)*2,vy:DY[b.dir]*2+(Math.random()-.5)*2,life:.15,max:.15,c:'#fff3b0',s:.18});
    return b;});
  G.powers=s.p.map(([x,y,k,t])=>({x:MX(x),y,p:PW.find(q=>q.k===k)||PW[0],t,born:0}));
  G.mines=s.mi.map(([x,y,team,arm])=>({x:MX(x),y,team:TM(team),arm}));
  s.bs.forEach(([hp,max,bx,by,cx,cy,flash,def],i)=>{const bs=G.bases[TM(i)],old=bs.hp;
    Object.assign(bs,{hp,max,bx:ct?COLS-2-bx:bx,by,cx:MX(cx),cy,flash,defUntil:def?G.time+1:0});
    if(bs.shKey!==bs.bx+','+by){bs.shKey=bs.bx+','+by;const L0=bs.bx;bs.shield=[[L0,by-3],[L0+1,by-3],[L0,by+4],[L0+1,by+4],[L0-3,by],[L0-3,by+1],[L0+4,by],[L0+4,by+1]].filter(([c,r])=>c>=0&&r>=0&&c<COLS&&r<ROWS);bs.ring=[];}
    if(TM(i)===0&&NET.last&&G.revealed&&hp<old){G.alert=.9;if(!G.over&&!(G.attackVoiceT>G.time)){G.attackVoiceT=G.time+15;playClip('attack');note('⚠️ Your base is under attack','L');}}});
  const ns=s.st.map(([cx,cy,t,team,planes,tid])=>({cx:MX(cx),cy,t,team:TM(team),planes,tid}));
  for(const o of G.strikes)if(o.t>2.9&&!ns.some(n=>n.tid===o.tid&&n.team===o.team))flyOut(o);
  G.strikes=ns;
  if(!s.cut)G.cut=null;
  else{const [id,kind,team,tank,text,t,dur]=s.cut;
    if(!G.cut||G.cut.id!==id){G.cut={id,kind:kind||undefined,team:TM(team),tank,text,t,dur,snap:null};input.charging=false;input.joy=null;input.tfire=false;}
    else if(Math.abs(G.cut.t-t)>.3)G.cut.t=t;}
  const wasRev=G.revealed,wasSight=G.sight[1]>0;
  G.sight=ct?[s.si[1],s.si[0]]:s.si.slice();G.fort=ct?[s.fo[1],s.fo[0]]:s.fo.slice();
  G.revealed=!!s.rv;if(s.et!==undefined&&s.et>=0)G.endT=s.et;G.revealPending=!!s.rp;G.sudden=!!s.sd;G.shake=Math.max(G.shake*.5,s.sh);G.flash=Math.max(G.flash||0,s.fl);
  if(!wasRev&&G.revealed&&NET.last)note('🎯 Bases revealed','C');
  if(!wasSight&&G.sight[1]>0&&NET.last)note('📡 Enemy Radar: they can see you everywhere!','C');
  if(s.bb){const tm=TM(s.bb[0]);if(!G.baseBoom||G.baseBoom.team!==tm)G.baseBoom={team:tm,t:s.bb[1],next:0,big:s.bb[1]>1.1};else G.baseBoom.t=s.bb[1];}else G.baseBoom=null;
  G.waves=s.wv.map(([x,y,r,max,a,c])=>({x:MX(x),y,r,max,a,c:c||undefined}));
  G.beams=s.bm.map(([x,y,life])=>({x:MX(x),y,life}));
  G.bolts=s.bo.map(([x1,y1,x2,y2,life])=>({x1:MX(x1),y1,x2:MX(x2),y2,life}));
  G.shieldHit=s.shh.map(([c,r,t])=>({c:ct?COLS-1-c:c,r,t}));
  if(Math.abs(G.time-s.tm)>.25)G.time=s.tm;
  for(const e of s.ev||[]){
    if(e[0]==='s')sfx(e[1]);
    else if(e[0]==='b')boom(MX(e[1]),e[2],e[3],e[4]||undefined);
    else if(e[0]==='c')playClip(e[1],e[1]==='incoming'?'siren':undefined);
    else if(e[0]==='n'){let side=e[2];if(ct&&side!=='C')side=side==='R'?'L':'R';note(String(e[1]).replace(new RegExp('^(\\S+\\s)'+save.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','u'),'$1You'),side);}
  }
  NET.last=s;
}
function clientUpdate(dt){
  if(!G)return;
  if(G.cut)G.cut.t=Math.min(G.cut.dur,G.cut.t+dt);else G.time+=dt;
  if(input.charging)input.chargeT+=dt;
  const k=Math.min(1,dt*14);
  for(const t of G.tanks){
    if(t.alive&&t.tx!==undefined){t.x+=(t.tx-t.x)*k;t.y+=(t.ty-t.y)*k;}
    const tg=t.dir*Math.PI/2;t.ang=t.ang===undefined?tg:t.ang;const df=((tg-t.ang)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI;t.ang+=df*Math.min(1,dt*22);
    if(t.puff>0)t.puff=Math.max(0,t.puff-dt*5.5);
    t.respawnT-=dt;t.shieldT-=dt;t.bigShield-=dt;t.invisT-=dt;t.revealT-=dt;t.flash=(t.flash||0)-dt;
    if(t.speedT>0&&t.moving&&t.alive&&Math.random()<.5)G.parts.push({x:t.x-DX[t.dir]*.45,y:t.y-DY[t.dir]*.45,vx:0,vy:0,life:.3,max:.3,c:'rgba(103,232,249,.55)',s:.18});}
  for(const b of G.bullets){const d=b.spd*dt;b.x+=DX[b.dir]*d;b.y+=DY[b.dir]*d;b.trav+=d;b.life+=dt;
    if(b.kind==='rocket'&&Math.random()<.6)G.parts.push({x:b.x-DX[b.dir]*.2,y:b.y-DY[b.dir]*.2,vx:0,vy:0,life:.3,max:.3,c:'#cbd5e1',s:.14});}
  G.bullets=G.bullets.filter(b=>b.trav<=b.range);
  for(const p of G.powers)p.t-=dt;for(const m of G.mines)m.arm-=dt;for(const s of G.strikes)s.t+=dt;updateFlyout(dt);
  if(G.baseBoom)G.baseBoom.t+=dt;
  G.shake=Math.max(0,G.shake-dt);
  NET.quiet=true;try{updateFx(dt);}finally{NET.quiet=false;}
  for(const bs of G.bases)bs.flash=Math.max(0,(bs.flash||0)-dt);
  for(const h of G.shieldHit)h.t-=dt;G.shieldHit=G.shieldHit.filter(h=>h.t>0);
  for(let tm=0;tm<2;tm++){G.sight[tm]-=dt;G.fort[tm]-=dt;}
  for(const p of G.parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.92;p.vy*=.92;p.life-=dt;}
  G.parts=G.parts.filter(p=>p.life>0);
  if(G.msgT>0)G.msgT-=dt;
  // send my controls ~20x per second (and every shot right away)
  NET.inT-=dt;
  if(NET.csend&&(NET.inT<=0||input.shot)){NET.inT=.05;const p=readPlayer(); // sent in my (mirrored) view; the host flips it back
    const m={t:'in',d:p.d,k:p.keep,ch:input.charging?1:0};if(input.shot){m.sh=r2(input.shot.c);input.shot=null;}
    NET.csend(JSON.stringify(m));}
}
// power buttons: a guest asks the host; everyone else uses them right away
function act(k){if(!G)return;
  if(NET.role==='client'&&G.cfg.lan){if(NET.csend)NET.csend(JSON.stringify({t:'in',a:k}));return;}
  const t=G.player;if(k==='air')useAir(t);else if(k==='mine')plantMine(t);else useInvis(t);}
function lanLeave(){
  if(NET.role==='host'){bcast({t:'bye'});const W=wss();if(W)try{W.stop(()=>{},()=>{});}catch(e){}
    const Z=zc();if(Z&&NET.svc)try{Z.unregister(LAN_SVC,'local.',NET.svc);}catch(e){}clearInterval(NET.adv);NET.adv=null;}
  if(NET.role==='client'){try{NET.csend&&NET.csend(JSON.stringify({t:'bye'}));}catch(e){}if(NET.ws){NET.ws.onclose=null;try{NET.ws.close();}catch(e){}}}
  scanStop();if(NET.bc){NET.bc.close();NET.bc=null;}
  Object.assign(NET,{role:null,lobby:null,ws:null,csend:null,joining:false,last:null,ct:0,me:0,svc:null});NET.peers.clear();NET.found.clear();
}

// ---------- lobby screen ----------
function openLan(view){
  NET.lanView=view;
  if(!lanReady()){toast('📶 Wi-Fi battles work in the Android / iPhone app');return;}
  if(!selTank||!TBY[selTank]||!isOwned(TBY[selTank]))selTank=TANKS.filter(isOwned).pop().id;
  if(view==='host'){hostOpen(()=>{newLobby();showScreen('scrLan');renderLan();},msg=>toast('📶 '+msg));}
  else{showScreen('scrLan');scanStart();renderLan();}
}
function slotCard(s,i){
  const me=i===NET.me,t=TBY[s.tank];
  const lvN={rookie:'Rookie',veteran:'Veteran',elite:'Elite'}[s.lv]||'Rookie',edit=!s.human&&NET.role==='host';
  return `<div class="lslot ${s.team?'red':'blue'} ${me?'me':''} ${edit?'botEdit':''}" ${edit?`data-bot="${i}"`:''}><img src="${SPRITES[s.human?(s.av||'t01'):s.tank].top}" alt="">
    <div><b>${s.human?(me?'YOU · ':'👤 ')+esc(s.name):'🤖 Bot'}</b><small>${t?esc(t.name):''}</small>${s.human?'':`<i class="botLv ${s.lv||'rookie'}">${lvN}${edit?' ▾':''}</i>`}</div></div>`;
}
function renderLan(){
  if(!$('scrLan').classList.contains('show'))return;
  const B=$('lanBody');let h='';
  if(NET.role===null){ // join: list of games found on this Wi-Fi
    $('lanTitle').textContent='Join a Wi-Fi battle';
    const list=[...NET.found.values()];
    h+=`<div class="section">Games on this Wi-Fi</div><div class="lanList">${list.length?list.map(g=>`<button class="btn blue" data-ip="${esc(g.ip)}">📶 ${esc(g.name)}<small>${esc(g.ip)}</small></button>`).join(''):'<div class="lanWait">🔎 Looking for games… Ask your friend to tap <b>Wi-Fi Host</b>.</div>'}</div>
      <div class="section">Or type the host's code</div>
      <div class="row lanCode"><input id="lanIp" inputmode="decimal" placeholder="e.g. 192.168.1.23" maxlength="40"><button class="btn green small" id="lanGo">Join</button></div>
      <p class="lanNote">All phones must be on the <b>same Wi-Fi</b>.</p>`;
    B.innerHTML=h;
    B.querySelectorAll('[data-ip]').forEach(b=>b.onclick=()=>lanJoin(b.dataset.ip));
    $('lanGo').onclick=()=>lanJoin($('lanIp').value);
    return;}
  if(NET.role==='client'&&!NET.lobby){$('lanTitle').textContent='Joining…';B.innerHTML='<div class="lanWait">📶 Connecting to the host…</div>';return;}
  const L=NET.lobby,host=NET.role==='host',mine=L.slots[NET.me]||{};
  $('lanTitle').textContent=host?'Wi-Fi Battle · Host':'Wi-Fi Battle';
  if(host)h+=`<div class="lanHost">📶 Your game: <b>${esc(save.name)}</b>${NET.ip&&NET.ip!=='dev'?` · Code <b class="lanIp">${esc(NET.ip)}</b>`:''}<small>Friends on the same Wi-Fi tap <b>Wi-Fi Join</b>. Empty seats are filled by bots.</small></div>`;
  h+=`<div class="lanTeams"><div><div class="section" style="color:${TEAM_COL[0]}">BLUE</div>${[0,1].map(i=>slotCard(L.slots[i],i)).join('')}</div>
    <div><div class="section" style="color:${TEAM_COL[1]}">RED</div>${[2,3].map(i=>slotCard(L.slots[i],i)).join('')}</div></div>`;
  h+=`<div class="row"><button class="btn gray small" id="lanTank">🛡 My tank: ${esc(TBY[mine.tank]?TBY[mine.tank].name:'')}</button><button class="btn gray small" id="lanSide">⇄ Switch team</button></div>`;
  if(host)h+=`<div class="section">Arena</div><div class="lanMaps">${MP_MAPS.map((mp,i)=>`<button class="btn small ${i===L.map?'blue':'gray'}" data-m="${i}">${esc(mp[0])}</button>`).join('')}</div>
    <div class="row" style="margin:14px 0 20px"><button class="btn green" id="lanStart">▶ Start battle</button></div>`;
  else h+=`<div class="section">Arena: ${esc(MP_MAPS[L.map]?MP_MAPS[L.map][0]:'')}</div><div class="lanWait">⏳ Waiting for the host to start…</div>`;
  B.innerHTML=h;
  $('lanTank').onclick=()=>{pending={mode:'lanpick',map:L.map};openTankSelect();};
  $('lanSide').onclick=()=>{if(host)switchSide(NET.me);else NET.csend(JSON.stringify({t:'side'}));};
  if(host){B.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{L.map=selMap=+b.dataset.m;pushLobby();});$('lanStart').onclick=lanStart;
    B.querySelectorAll('[data-bot]').forEach(c=>c.onclick=()=>openBotLv(+c.dataset.bot));}
}
function openBotLv(i){const L=NET.lobby;if(!L||!L.slots[i]||L.slots[i].human)return;const s=L.slots[i];
  $('blvTitle').textContent=`🤖 Bot level · ${TBY[s.tank]?TBY[s.tank].name:''}`;
  $('blvBtns').innerHTML=['rookie','veteran','elite'].map(k=>`<button class="btn ${s.lv===k?'blue':'gray'}" data-lv="${k}">${{rookie:'Rookie',veteran:'Veteran',elite:'Elite'}[k]}</button>`).join('');
  $('blvBtns').querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{s.lv=b.dataset.lv;$('botLvModal').classList.remove('show');sfx('pw_star');pushLobby();});
  $('botLvModal').classList.add('show');}
function lanSetTank(id){selTank=id;showScreen('scrLan');
  if(NET.role==='host'&&NET.lobby){const s=NET.lobby.slots[NET.me];s.tank=id;s.tup=lanTup(id);pushLobby();}
  else if(NET.role==='client'&&NET.csend){NET.csend(JSON.stringify({t:'tank',tank:id,tup:lanTup(id)}));}
  renderLan();}
function lanBackToLobby(){G=null;$('hud').style.display='none';$('pauseBtn').style.display='none';$('ovPause').classList.remove('show');$('ovEnd').classList.remove('show');
  if(NET.role){showScreen('scrLan');pushLobby();renderLan();}else showScreen('scrMulti');}
$('lanBack').onclick=()=>{lanLeave();showScreen('scrMulti');};
$('mHost').onclick=()=>{audioInit();openLan('host');};
$('mJoin').onclick=()=>{audioInit();openLan('join');};
window.addEventListener('beforeunload',()=>{if(NET.role)lanLeave();});
Object.assign(window.TC,{NET,lanStart,openLan,lanJoin,lanLeave,act,endGame,sfx,tankBlocked,useAir,updateStrikes,revealBases,save,TBY,ORDER,weapon});

// (native block below stays inside the main scope so it can see G, $, DIA_PACKS, togglePause…)

// ================= NATIVE: in-app purchases (cordova-plugin-purchase) + Android back button =================
(function(){
  const C=window.Capacitor;if(!(C&&C.isNativePlatform&&C.isNativePlatform()))return;
  const ios=C.getPlatform&&C.getPlatform()==='ios';
  // ---- Android back button: close a window, pause / resume the battle, go back a screen; on Home the app goes to the background
  const App=C.Plugins&&C.Plugins.App;
  if(App&&App.addListener)App.addListener('backButton',()=>{
    if($('adModal').classList.contains('show')||document.getElementById('ccPayWait'))return;
    if($('ovEnd').classList.contains('show')){$('eMenu').click();return;}
    if(G&&!G.over&&!$('ovEnd').classList.contains('show')&&$('hud').style.display!=='none'){if(!G.cut||G.paused)togglePause();return;}
    const ov=[...document.querySelectorAll('.overlay.show')].pop();if(ov){ov.classList.remove('show');return;}
    const scr=document.querySelector('.screen.show');
    if(scr&&scr.id!=='scrMenu'){const b=scr.querySelector('[data-back],#tankBack,#lanBack');if(b){b.click();return;}showScreen('scrMenu');return;}
    App.minimizeApp&&App.minimizeApp();});
  // ---- purchases
  const IDS={cons:DIA_PACKS.map(p=>p.id),non:[...BUNDLES.map(b=>b.id),...TANKS.map(t=>'fullup_'+t.id)]};
  const grant=id=>{const d=DIA_PACKS.find(p=>p.id===id);if(d){save.diamonds+=d.d;}else{const b=BUNDLES.find(x=>x.id===id);if(b)grantBundle(b);else if(/^fullup_/.test(id)&&TBY[id.slice(7)])grantFullUp(id.slice(7));else return false;}
    persist();try{renderStore();}catch(e){}return true;};
  const seen=id=>{try{return JSON.parse(localStorage.getItem('cc.tx')||'[]').includes(id);}catch(e){return false;}};
  const markSeen=id=>{try{const a=JSON.parse(localStorage.getItem('cc.tx')||'[]');a.push(id);localStorage.setItem('cc.tx',JSON.stringify(a.slice(-300)));}catch(e){}};
  function payWait(on){let d=document.getElementById('ccPayWait');if(!on){if(d)d.remove();return;}
    if(!d){d=document.createElement('div');d.id='ccPayWait';d.style.cssText='position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:#000a';
      d.innerHTML=`<div style="background:#1e293b;border:2px solid #475569;border-radius:16px;padding:22px 26px;text-align:center;font-weight:900;color:#fff;max-width:280px">🛒 Opening ${ios?'App Store':'Google Play'}…<div style="font-weight:600;opacity:.8;margin-top:6px">Please wait.</div><button class="btn gray small" id="ccPayClose" style="display:none;margin-top:12px">Close</button></div>`;
      document.body.appendChild(d);d.querySelector('#ccPayClose').onclick=()=>payWait(false);
      setTimeout(()=>{const b=document.getElementById('ccPayClose');if(b)b.style.display='inline-block';},20000);}}
  document.addEventListener('deviceready',()=>{
    const Cdv=window.CdvPurchase;if(!Cdv){console.log('no billing plugin');return;}
    const {store,ProductType,Platform}=Cdv,PF=ios?Platform.APPLE_APPSTORE:Platform.GOOGLE_PLAY,waiting={};
    store.register([...IDS.cons.map(id=>({id,type:ProductType.CONSUMABLE,platform:PF})),...IDS.non.map(id=>({id,type:ProductType.NON_CONSUMABLE,platform:PF}))]);
    store.when()
      .productUpdated(p=>{try{const pr=p.pricing&&p.pricing.price;if(pr)IAP_PRICES[p.id]=pr;}catch(e){}})
      .approved(t=>t.verify())
      .verified(r=>r.finish())
      .finished(t=>{(t.products||[]).forEach(p=>{
        if(waiting[p.id]){const res=waiting[p.id];delete waiting[p.id];markSeen(t.transactionId);res(true);}
        else if(!seen(t.transactionId)){ // paid earlier but not delivered (app closed during the purchase): deliver now
          if(grant(p.id))markSeen(t.transactionId);}});});
    store.error(e=>console.log('billing error',e&&e.message));
    store.initialize([PF]).catch(e=>console.log('billing init',e));
    const order=id=>new Promise(async res=>{const p=store.get(id,PF),offer=p&&p.getOffer();
      if(!offer||waiting[id]){toast(offer?'⏳ Purchase in progress':'🛒 This item is not available yet');res(false);return;}
      waiting[id]=res;const err=await Promise.resolve().then(()=>offer.order()).catch(()=>true);
      if(err){delete waiting[id];res(false);}
      setTimeout(()=>{if(waiting[id]===res){delete waiting[id];res(false);}},600000);});
    window.ccBuy=async(id,cb)=>{payWait(true);let ok=false;try{ok=await order(id);}finally{payWait(false);}cb(ok);};
    window.ccRestore=async cb=>{try{await store.restorePurchases();}catch(e){}cb(store.products.filter(p=>p.owned).map(p=>p.id));};
  },false);
})();
})(); // end of main scope
