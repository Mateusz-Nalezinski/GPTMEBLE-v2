'use strict';
// GPTMEBLE Lite · source CAD by GTV Poland S.A. · visual geometry only. Static same-origin files, never a project URL.
const GtvLibrary=(()=>{
 const assets=new Map([
   ['PD-MD-ZB-01-PO',['0d55da859c',239800,142692]],
   ['PD-MD-ZB-01-PZ',['e79f288583',236980,141102]],
   ['PD-MDLIFT-P1-D-PO',['c4b94a8870',159396,95738]],
   ['PD-MDLIFT-P1-D-PZ',['9d2f08ccfe',158784,95636]],
   ['PD-MDLIFT-P2-D-PO',['b340387d4d',184632,110772]],
   ['PD-MDLIFT-P2-D-PZ',['56e2b35163',184680,110780]],
   ['ZP-SKR-00-80',['5b3a9e5bea',150056,93892]],
   ['PD-H',['552327090b',3831620,2474002]],
   ['MP-054350-10',['c48ae1854f',624900,395258]],
   ['MP-054400-10',['61f31d6947',633648,400348]],
   ['MP-054450-10',['dcb975cbef',624816,395244]],
   ['MP-054500-10',['d546840483',659784,415568]],
   ['MP-086270-10',['e181afe317',625560,395640]],
   ['MP-086300-10',['02e43d5dd1',625608,395648]],
   ['MP-086350-10',['22aa9f5fe4',651744,410868]],
   ['MP-086400-10',['3556070acc',660408,415944]],
   ['MP-086450-10',['60b54adf9a',651684,410858]],
   ['MP-086500-10',['ab914db670',686556,431166]],
   ['MP-086550-10',['dec313ea82',695256,436248]],
   ['MP-150270-10',['b8102d6cec',626016,395876]],
   ['MP-150300-10',['24bb4029a6',626088,395888]],
   ['MP-150350-10',['d28b6c1319',652224,411108]],
   ['MP-150400-10',['e612a7a808',660888,416184]],
   ['MP-150450-10',['ab4fcee736',652140,411094]],
   ['MP-150500-10',['8f3b1b0be4',687012,431402]],
   ['MP-150550-10',['a211f934a8',695748,436490]],
   ['PB-3D0FPO18-300-PRO',['434c687e2d',1613208,976840]],
   ['PB-3D0FPO18-350-PRO',['ce6d3ad226',1613208,976840]],
   ['PB-3D0FPO18-400-PRO',['7ecebcf636',1672056,1012056]],
   ['PB-3D0FPO18-450-PRO',['f652b6b447',1674720,1013620]],
   ['PB-3D0FPO18-500-PRO',['9d4aa06463',1674864,1013644]],
   ['PB-3D0FPO18-550-PRO',['a5c1412ab5',1704216,1031240]],
   ['PB-3D0SHX18-300-PRO',['ac092e54f8',748864,452164]],
   ['PB-3D0SHX18-350-PRO',['06bfed6606',748864,452164]],
   ['PB-3D0SHX18-400-PRO',['038f0c11c5',748864,452164]],
   ['PB-3D0SHX18-450-PRO',['11a667e918',748864,452164]],
   ['PB-3D0SHX18-500-PRO',['9d1d6b3bb6',748864,452164]],
   ['PB-AXISPRO-KPL250A',['18dd1147c9',848780,494898]],
   ['PB-AXISPRO-KPL250B',['0ee655f440',893580,520986]],
   ['PB-AXISPRO-KPL250C',['9b9e271afb',991308,578290]],
   ['PB-AXISPRO-KPL250D',['152a2c0bc4',991488,576560]],
   ['PB-AXISPRO-KPL300A',['2bf82b829f',953892,558846]],
   ['PB-AXISPRO-KPL300B',['8d23162efd',996148,585518]],
   ['PB-AXISPRO-KPL300C',['e3788fe5e9',1094248,643044]],
   ['PB-AXISPRO-KPL300D',['d2c0abfd3c',1094188,641154]],
   ['PB-AXISPRO-KPL350A',['8f3e67f3db',953952,558896]],
   ['PB-AXISPRO-KPL350B',['7d277c32ad',996232,585572]],
   ['PB-AXISPRO-KPL350C',['22023d8848',1094344,643100]],
   ['PB-AXISPRO-KPL350D',['a136752c06',1094236,641202]],
   ['PB-AXISPRO-KPL400A',['37ec1b3280',953952,558876]],
   ['PB-AXISPRO-KPL400B',['506b39e573',996256,585556]],
   ['PB-AXISPRO-KPL400C',['0a7cc83634',1094332,643078]],
   ['PB-AXISPRO-KPL400D',['59763fda6d',1094212,641178]],
   ['PB-AXISPRO-KPL450A',['ef60d5aeae',953952,558856]],
   ['PB-AXISPRO-KPL450B',['c642475b2c',996220,585530]],
   ['PB-AXISPRO-KPL450C',['a644696358',1094320,643056]],
   ['PB-AXISPRO-KPL450D',['5dacdef543',1094248,641164]],
   ['PB-AXISPRO-KPL500A',['cb8fb583fc',955332,563206]],
   ['PB-AXISPRO-KPL500B',['587f4e624f',996016,585416]],
   ['PB-AXISPRO-KPL500C',['6fe9cc4739',1094212,642998]],
   ['PB-AXISPRO-KPL550A',['44d889fdbf',954720,561084]],
   ['PB-AXISPRO-KPL550B',['6e166c16b3',997072,589572]],
   ['PB-AXISPRO-KPL550C',['0eeb21bfad',1095076,645282]],
   ['PB-AXISPRO-KPL550D',['911cdacbbb',1095676,645542]],
   ['PB-AXISPRO-KPL600A',['99b3747451',1157488,682280]],
   ['PB-AXISPRO-KPL600B',['153d5ab5c4',1202432,710232]],
   ['PB-AXISPRO-KPL600C',['a6a3f68e68',1237752,728876]],
   ['PB-AXISPRO-KPL600D',['e631110a1e',1342192,792320]],
   ['PB-AXISPRO-KPL69-450-10',['ff59f02e7d',1016152,597452]],
   ['PB-AXISPRO-KPL69-500-10',['18c49f795f',1014340,596550]],
   ['PB-AXISPRO-P2O-KPL300A',['1127482d96',1075120,640072]],
   ['PB-AXISPRO-P2O-KPL300B',['dff0136698',1116236,664314]],
   ['PB-AXISPRO-P2O-KPL300C',['6c40cc55f9',1278184,757780]],
   ['PB-AXISPRO-P2O-KPL300D',['1ca4b2ea3e',1278328,756044]],
   ['PB-AXISPRO-P2O-KPL350A',['6076243cbb',1075084,640066]],
   ['PB-AXISPRO-P2O-KPL350B',['9171d7922c',1116248,664316]],
   ['PB-AXISPRO-P2O-KPL350C',['7b53c8dcbd',1278196,757782]],
   ['PB-AXISPRO-P2O-KPL350D',['5fccf51f95',1278340,756046]],
   ['PB-AXISPRO-P2O-KPL400A',['e9d8db1b72',1075192,640084]],
   ['PB-AXISPRO-P2O-KPL400B',['6555f7c882',1116308,664326]],
   ['PB-AXISPRO-P2O-KPL400C',['e1137fbaff',1278268,757794]],
   ['PB-AXISPRO-P2O-KPL400D',['9136c8b656',1278460,756066]],
   ['PB-AXISPRO-P2O-KPL450A',['92460184be',1075216,640088]],
   ['PB-AXISPRO-P2O-KPL450B',['320ed1cb52',1116368,664336]],
   ['PB-AXISPRO-P2O-KPL450C',['8b53a5eb38',1278256,757792]],
   ['PB-AXISPRO-P2O-KPL450D',['f826ece15c',1278448,756064]],
   ['PB-AXISPRO-P2O-KPL500A',['7883e5595d',1075984,642336]],
   ['PB-AXISPRO-P2O-KPL500B',['b41e95775f',1116332,664330]],
   ['PB-AXISPRO-P2O-KPL500C',['6852b67ba0',1278352,757888]],
   ['PB-AXISPRO-P2O-KPL500D',['fc8af820c4',1278556,756162]],
   ['PB-AXISPRO-P2O-KPL550A',['e26a92dee1',1075192,640084]],
   ['PB-AXISPRO-P2O-KPL550B',['b619bbbf86',1116344,664332]],
   ['PB-AXISPRO-P2O-KPL550C',['ba6d2f24b7',1278820,759886]],
   ['PB-AXISPRO-P2O-KPL550D',['fbaadb59f0',1278916,758102]],
   ['PB-D-KPL350A',['93875222a7',1259188,821130]],
   ['PB-D-KPL350B',['2c1b2e00a9',1342184,872296]],
   ['PB-D-KPL350C',['967f58b78b',1368788,887706]],
   ['PB-D-KPL400A',['239834ef06',1259176,821128]],
   ['PB-D-KPL400B',['9341ea4789',1342172,872294]],
   ['PB-D-KPL400C',['e8df591955',1368776,887704]],
   ['PB-D-KPL450A',['9ba9bb8eaf',1259284,821146]],
   ['PB-D-KPL450B',['bd2ceb5019',1342280,872312]],
   ['PB-D-KPL450C',['f1ca01e964',1368884,887722]],
   ['PB-D-KPL500A',['0711b87918',1259248,821140]],
   ['PB-D-KPL500B',['a58e6e839c',1342244,872306]],
   ['PB-D-KPL500C',['16aae049f1',1368848,887716]],
   ['PB-D-P2O350A',['34c01b9fbd',1234128,806644]],
   ['PB-D-P2O350C',['48f4fd9221',1343728,873220]],
   ['PB-D-P2O400A',['08a738bf0d',1234164,806650]],
   ['PB-D-P2O400C',['6447ed27b1',1343764,873226]],
   ['PB-D-P2O450A',['bb039dc114',1234116,806642]],
   ['PB-D-P2O450C',['718e140892',1343716,873218]],
   ['PB-D-P2O500A',['3331bc2970',1234164,806650]],
   ['PB-D-P2O500C',['158f5db94f',1343764,873226]],
   ['PB-KW-KPL250A',['03fe41af00',1259440,821252]],
   ['PB-KW-KPL250B',['5c095f93d5',1344128,873340]],
   ['PB-KW-KPL250C',['8e554249f4',1370732,888750]],
   ['PB-KW-KPL300A',['c922c3f8d0',1259524,821266]],
   ['PB-KW-KPL300B',['804df78ab4',1344248,873360]],
   ['PB-KW-KPL300C',['d664270821',1370852,888770]],
   ['PB-KW-KPL350A',['8c2898f2da',1259476,821258]],
   ['PB-KW-KPL350B',['b75b97966e',1344200,873352]],
   ['PB-KW-KPL350C',['d011e86d23',1370804,888762]],
   ['PB-KW-KPL400A',['33bd4104b7',1259464,821256]],
   ['PB-KW-KPL400B',['22474893c3',1344188,873350]],
   ['PB-KW-KPL400C',['765e40b2fc',1370792,888760]],
   ['PB-KW-KPL450A',['ca6f9f6a12',1259572,821274]],
   ['PB-KW-KPL450B',['1c791abd4c',1344296,873368]],
   ['PB-KW-KPL450C',['bcf0142d33',1370900,888778]],
   ['PB-KW-KPL500A',['5ae26d43fa',1259536,821268]],
   ['PB-KW-KPL500B',['f7c71b4fce',1344260,873362]],
   ['PB-KW-KPL500C',['922aa08555',1370864,888772]],
   ['PB-KW-KPL550A',['5ef16b87ec',1259548,821270]],
   ['PB-KW-KPL550B',['9be5ffe2e5',1344260,873362]],
   ['PB-KW-KPL550C',['b4ea521f18',1370876,888774]],
   ['PB-MBPRO-KPL300A',['56ecee5991',3734020,2270886]],
   ['PB-MBPRO-KPL300B',['97360c7599',5225160,3203284]],
   ['PB-MBPRO-KPL300C',['41427db066',5111136,3136344]],
   ['PB-MBPRO-KPL350A',['58403088b7',3753076,2282094]],
   ['PB-MBPRO-KPL350B',['951a4e1a8c',5244228,3214494]],
   ['PB-MBPRO-KPL350C',['088557962e',5130120,3147540]],
   ['PB-MBPRO-KPL400A',['deca29a7c8',3831504,2331684]],
   ['PB-MBPRO-KPL400C',['89f67d1ae7',5137668,3152430]],
   ['PB-MBPRO-KPL450A',['6103bea37c',3780544,2297764]],
   ['PB-MBPRO-KPL450B',['f4e873c8ac',5271720,3230168]],
   ['PB-MBPRO-KPL450C',['e4885719c6',5157612,3163214]],
   ['PB-MBPRO-KPL500A',['8e1975309b',3795892,2306846]],
   ['PB-MBPRO-KPL500C',['04b11d49fc',5172948,3172294]],
   ['PB-MBPRO-KPL550A',['1415f5e65e',3827848,2325580]],
   ['PB-MBPRO-KPL550B',['d147a93701',5318976,3257976]],
   ['PB-MBPRO-KPL550C',['e4a8ea4f0e',5204868,3191022]],
   ['PD-G0_-N02_full_extension',['facb40fc2a',603996,415070]],
   ['PD-PD000-001',['6ad0a9fa8c',244380,157350]],
   ['PK-0-H45-250',['5e518afa4b',360264,209632]],
   ['PK-0-H45-300',['8f05b1fee9',396360,230656]],
   ['PK-0-H45-350',['d73c375e0c',396360,230656]],
   ['PK-0-H45-400',['652fd11a4a',451176,262592]],
   ['PK-0-H45-450',['8fc0c1f19d',451176,262592]],
   ['PK-0-H45-500',['2cd2702972',451176,262592]],
   ['PK-0-H45-550',['6965df2e65',505992,294528]],
   ['PK-0-H45-600',['43210108c2',505992,294528]],
   ['PK-0-H45-700',['d83674d606',560808,326464]],
   ['PK-0-H53-1000',['9daac1ddbd',360936,213208]],
   ['PK-0-H53-1050',['59765d5998',369672,218296]],
   ['PK-0-H53-1100',['89734a6396',369672,218296]],
   ['PK-0-H53-1200',['852d9f3f9a',381168,224756]],
   ['PK-0-H53-300',['fe9686f27d',211512,124768]],
   ['PK-0-H53-350',['f505837937',211512,124768]],
   ['PK-0-H53-400',['12fca48303',220248,129856]],
   ['PK-0-H53-450',['e79b4ee238',220248,129856]],
   ['PK-0-H53-500',['282f3f9073',228984,134944]],
   ['PK-0-H53-550',['1513d87f43',228984,134944]],
   ['PK-0-H53-600',['4baa19e1da',267144,157640]],
   ['PK-0-H53-650',['da6ffd3ee7',252432,148836]],
   ['PK-0-H53-700',['126c1d1975',269904,159012]],
   ['PK-0-H53-750',['e243d99ad7',299328,176620]],
   ['PK-0-H53-800',['8e70c7d4c4',314040,185424]],
   ['PK-0-H53-850',['617389a7a2',322776,190512]],
   ['PK-0-H53-900',['90dfc22b3c',322776,190512]],
   ['PK-0-H53-950',['3eb4ce1a9e',346224,204404]],
   ['PK-L-H45-250-B',['5a3da009cc',471000,271656]],
   ['PK-L-H45-300-B',['eded3c8832',489624,282504]],
   ['PK-L-H45-350-B',['3f39e03c5e',516984,298440]],
   ['PK-L-H45-400-B',['9d7f907c1e',518712,299496]],
   ['PK-L-H45-450-B',['29ced9eaf4',612312,353736]],
   ['PK-L-H45-500-B',['665f802a13',592728,342616]],
   ['PK-L-H45-550-B',['9dd2e2c4c7',592728,342616]],
   ['PK-L-H45-600-B',['06bf42a877',648120,374888]],
   ['PK-L-P2O-H45-300',['91f6870652',568192,331764]],
   ['PK-L-P2O-H45-350',['ab90823666',614272,358612]],
   ['PK-L-P2O-H45-400',['fd5d9ae1a1',625792,365652]],
   ['PK-L-P2O-H45-450',['aa7ce5a7d2',638368,372900]],
   ['PK-L-P2O-H45-500',['700e25f598',699232,408436]],
   ['PK-L-P2O-H45-550',['78dcfeea95',699232,408436]],
   ['PK-L-P2O-H45-600',['88e284a2d4',707968,413524]],
   ['PK-P-H45-300-GX',['8718f80846',401496,232440]],
   ['PK-P-H45-350-GX',['77e4e5a65d',419544,242936]],
   ['PK-P-H45-400-GX',['2e8570374a',428856,248376]],
   ['PK-P-H45-450-GX',['d98e33d093',465816,269896]],
   ['PK-P-H45-500-GX',['5e58e4e409',475128,275320]],
   ['PK-P-H45-550-GX',['5539cd8e5e',512472,297080]],
   ['PK-P-H45-600-GX',['1caf597322',521784,302504]],
   ['PK-PRO-H45-250',['6cd45d4474',353976,205952]],
   ['PK-PRO-H45-300',['e5153e3708',390648,227312]],
   ['PK-PRO-H45-350',['f7e02c6af1',399480,232456]],
   ['PK-PRO-H45-400',['579afca483',428088,249128]],
   ['PK-PRO-H45-450',['40cbaea213',437400,254552]],
   ['PK-PRO-H45-500',['a8b1f92748',446712,259976]],
   ['PK-PRO-H45-550',['d1d125d443',492984,286936]],
   ['PK-PRO-H45-600',['b8ca88b430',502296,292360]],
   ['PK-PRO-H45-650',['2743b93911',502296,292360]],
   ['PK-PRO-H45-700',['4cc0071dc4',501336,291800]],
   ['PK-PRO-H45-750',['5065f31e4d',501336,291800]],
   ['ZM-HCKT165BE-S',['05a449bdc7',2286564,1527062]],
   ['ZM-INHC07BEO',['db89be7728',1142808,759812]],
   ['ZM-INHC08BEO',['17d130ba16',1007220,662622]],
   ['ZM-INHC09BEO',['9b7738dcad',1005792,660880]],
   ['ZP-BIDI07-3DBEO',['7ac384781e',1060656,705720]],
   ['ZP-BIDI08-3DBEO',['51add7ca56',1057200,703704]],
   ['ZP-BIDI09-3DBEO',['6ce81967f8',959500,636786]],
   ['ZP-COCA450-BE',['498e7eab78',1151656,756928]],
   ['ZP-COCA7450-BE',['68b737e4e0',1111660,727258]]
 ]);
 // GML1 stores each distinct XYZ once per solid. Rebuild split normals at sharp edges.
 // Coordinates are copied as float32 bit patterns without rounding or rescaling.
 function unpack(bytes,size){
   const view=new DataView(bytes.buffer),out=new DataView(new ArrayBuffer(size));
   const bad=()=>{throw Error('Niepoprawna geometria Lite.')};
   if(bytes.length<8||view.getUint32(0)!==0x474d4c31)bad();
   const parts=view.getUint32(4,true);
   if(parts<1||parts>8192)bad();
   out.setUint32(0,0x47545631);
   out.setUint32(4,parts,true);
   let pos=8,at=8;
   function planes(count,stride){
     const n=count*stride;
     if(!count||pos+n>bytes.length)bad();
     const a=new Uint8Array(n);
     for(let j=0;j<stride;j++)for(let i=j;i<n;i+=stride)a[i]=bytes[pos++];
     return a.buffer;
   }
   function indices(count,limit){
     const Index=limit<=65536?Uint16Array:Uint32Array;
     const a=new Index(planes(count,Index.BYTES_PER_ELEMENT));
     for(let i=0;i<count;i++){
       if(i)a[i]+=a[i-1];
       if(a[i]>=limit)bad();
     }
     return a;
   }
   for(let p=0;p<parts;p++){
     if(pos+12>bytes.length)bad();
     const v=view.getUint32(pos,true),t=view.getUint32(pos+4,true),k=view.getUint32(pos+8,true);
     pos+=12;
     if(k>v||!k||!t||at+8+12*(v+t)>size)bad();
     out.setUint32(at,v,true);out.setUint32(at+4,t,true);at+=8;
     const pool=new Uint32Array(planes(k,12)),map=indices(v,k);
     const points=new Uint32Array(out.buffer,at,v*3);
     for(let i=0;i<v;i++){
       const src=map[i]*3;
       for(let j=0;j<3;j++)points[i*3+j]=pool[src+j];
     }
     at+=12*v;
     new Uint32Array(out.buffer,at,3*t).set(indices(t*3,v));at+=12*t;
   }
   if(at!==size||pos!==bytes.length)bad();
   return out.buffer;
 }
 function file(key){
   const spec=assets.get(key);
   if(!spec||typeof fetch!=='function'||location.protocol==='file:')return;
   const [hash,size,packed]=spec;
   return {name:key+'.gtv',size,builtin:true,async arrayBuffer(){
     const response=await fetch('gtv/'+key+'-'+hash+'.bin',{mode:'same-origin',credentials:'omit'});
     if(!response.ok||!response.body)throw Error('Brak pliku GTV.');
     const source=response.body.pipeThrough(new DecompressionStream('gzip')).getReader();
     const bytes=new Uint8Array(packed);
     let n=0;
     for(;;){
       const {done,value}=await source.read();
       if(done)break;
       if(n+value.length>packed){await source.cancel();throw Error('Błąd długości modelu.')}
       bytes.set(value,n);n+=value.length;
     }
     if(n!==packed)throw Error('Niepełny plik GTV.');
     return unpack(bytes,size);
   }};
 }
 return {file};
})();
