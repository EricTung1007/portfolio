export function platformExtension(ua:string,platform:string,touchPoints=0){
 const s=ua+' '+platform;
 if(/iPhone|iPad|iPod/i.test(s)||(/Mac/i.test(platform)&&touchPoints>1))return '.ipa';
 if(/Android/i.test(s))return '.apk';
 if(/Windows|Win32|Win64/i.test(s))return '.exe';
 if(/Macintosh|MacIntel|Mac OS X/i.test(s))return '.app';
 if(/CrOS/i.test(s))return '.web';
 if(/Linux|X11/i.test(s))return '.elf';
 return '.web';
}
export function deviceFilename(){
 return 'eric'+(typeof navigator==='undefined'?'.web':platformExtension(navigator.userAgent,navigator.platform,navigator.maxTouchPoints));
}
