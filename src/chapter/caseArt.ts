// 按台本段号和段内台词序号定位，续播从半段开始时仍能取到当前镜头。
const pictures=import.meta.glob<string>('./art/case/story/*.webp',{eager:true,import:'default'})
function still(cue:string,start:number,end:number,file:string,name:string) {
  return {cue,start,end,name,url:pictures['./art/case/story/'+file+'.webp']}
}
export interface Still {
  cue:string;start:number;end:number;name:string;url:string
}
export const stills:Still[]=[
  still('file1.end',1,4,'cats','床单下的一家子'),
  still('file2.open',1,4,'timer','御坂美琴'),
  still('file3.open',1,4,'drawer','黄蓉'),
  still('file4.open',1,4,'coin','露西亚'),
  still('file5.open',1,4,'root','厉先生'),
  still('file6.open',3,4,'monkey','孙悟空'),
  still('002',5,9,'debt','赊三串'),
  still('005',1,7,'will','纸鸟与飞剑'),
  still('015',2,6,'reflection','铜冠里的倒影'),
  still('016',1,3,'pupil','还给我'),
  still('016',4,6,'release','松剑的次序'),
  still('030-2',5,7,'sleeve','墙上的剑影'),
  still('044',2,6,'pearl','砖缝里的珍珠'),
  still('049',2,4,'bet','堵住传声管'),
  still('058',1,4,'claim','我的金币呢'),
  still('066',2,6,'groove','木头人的无名指'),
  still('077',2,5,'disconnect','拉下白闸'),
  still('077',6,7,'sleep','她松手了'),
  still('083',1,3,'trio','十七年前的合影'),
  still('091-2',2,4,'cold','隔着铁皮'),
  still('101-2',6,9,'trap','钉与线'),
  still('117',6,8,'ledger','签个名'),
  still('119',2,4,'umbrella','蓝伞下的宁宁'),
  still('121',1,10,'box','白玉京的木盒'),
]

function clue(cue:string,line:number,id:string,name:string) {
  return {cue,line,icon:'case.'+id,name}
}
export const evidence=[
  clue('003',1,'badge','冒险者证'),
  clue('004',2,'seal','红色官印'),
  clue('005',1,'flyingSword','沾糖的飞剑'),
  clue('005',4,'will','陆长生的遗嘱'),
  clue('009',1,'camera','留影匣'),
  clue('009',2,'crown','倒扣的铜冠'),
  clue('015',1,'target','草靶'),
  clue('016',7,'withdrawal','退课申请页'),
  clue('018',3,'warrant','封存令'),
  clue('030-2',6,'plate','教习铜片'),
  clue('040-2',3,'manual','第三版剑术教材'),
  clue('049',4,'plug','传声管塞'),
  clue('049-2',2,'coin','打赌的金币'),
  clue('050',1,'lantern','留影灯'),
  clue('064',3,'coil','官印铜环'),
  clue('066',3,'finger','木偶的手'),
  clue('076',3,'record','记忆留声片'),
  clue('077',2,'breaker','白色分离闸'),
  clue('083',1,'photo','三人合影'),
  clue('085',1,'blade','断剑刻款'),
  clue('099',1,'thread','褪色红线'),
  clue('101-2',7,'pin','空心钉'),
  clue('121',1,'box','白玉京木盒'),
  clue('121',3,'hawthorn','三串糖葫芦'),
]

export function caseFrame(cue:string|undefined,line:number) {
  const picture=stills.find(s=>s.cue===cue && line>=s.start && line<=s.end)
  const item=evidence.find(e=>e.cue===cue && e.line===line)
  const evidenceIcon=cue==='040-2' && line===4?'pipe':item?.icon
  return {picture,item,evidenceIcon}
}
