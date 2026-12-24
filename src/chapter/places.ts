import barracks from './art/camp-hall.webp'

// 探索与战斗共用同一处远景；主城内的房间共享公会的木梁、灯火与窗光。
const locations=import.meta.glob<string>('./art/places/*.webp',{eager:true,import:'default'})
const rooms:Record<string,string>={inn:'hall',bake:'hall',shop:'hall',black:'lost',home:'f4',garden:'hall',stars:'f8',lion:'hall',jewel:'ring',circus:'hall',mill:'hall'}

export function scenery(scene:string) {
  const place=rooms[scene]??scene
  const backdrop=place==='f2'?barracks:locations['./art/places/'+place+'.webp']
  return { '--landscape':'url('+backdrop+')' }
}
