const fs=require('fs'),{model}=require('./ships.js');
const dest=process.argv[2];
for(const id of ['player','0','0-alt','1','1-alt','2','2-alt']){
 const t=model(id);
 fs.writeFileSync(dest+'/'+id+'.json',JSON.stringify(t));
 console.log(id,t.length);
}
