// Exercise data and legal positions come from the same engine as the browser.
import {Training} from '../../src/training/training.js'
import {course} from '../../src/training/course.js'
const frames={}
const session=new Training()
const slug=i=>['learn','capture','jump','diagonal','straight','queen','safety','defend','castle','finish','opening'][i]
for(let i=0;i<course.length;i++){
 session.start(i)
 for(let j=0;j<(session.line?.length??1);j++){
 const base=j?'opening-'+(j+1):slug(i)
 const selected=['advance','take'][i]??(i===9?'aim':base+'-select')
 const done=['two','taken'][i]??(i===9?'complete':base+'-done')
 const [from,to]=session.example
 const common={step:i+1,total:course.length,exercise:course[i].title,base,title:session.task.title,body:session.task.goal,pos:session.position.board,hot:session.last,tip:session.instruction,warning:session.position.inCheck()?session.position.board.indexOf('K'):null}
 frames[base]={...common,focus:from,targets:{[from]:selected},next:selected}
 session.select(from)
 frames[selected]={...common,tip:session.instruction,hot:[from],targets:{[from]:base,[to]:done},next:done,ring:common.pos[to]!==' '?to:null}
 if(i===0){
 const alt=new Training()
 alt.select(52);alt.select(44)
 frames[selected].targets[44]='one'
 frames.one={...common,pos:alt.position.board,title:'Muito bem!',body:alt.feedback,tip:alt.task.success,hot:alt.last,done:true,next:'capture'}
 }
 session.select(to)
 frames[done]={...common,pos:session.position.board,title:session.awaitingReply?'Boa jogada!':i===9?'Xeque-mate!':i===10?'Abertura concluída!':'Muito bem!',body:session.feedback,tip:session.task.success,hot:session.last,warning:session.position.inCheck()?session.position.board.indexOf('k'):null,done:true,reply:session.awaitingReply,next:session.awaitingReply?'opening-'+(j+2):slug(i+1)??'home'}
 session.reply()
 }
}
console.log(JSON.stringify(frames))
