import { TrainingController } from '../../src/training/controller.js'
import { View } from '../../src/ui/view.js'
const root=document.querySelector('main')
const trainer=new TrainingController(new View(root))
window.resetPractice=()=>trainer.reset()
window.showPractice=(step,key)=>{
 trainer.reset()
 trainer.action('learn')
 if(step>1)trainer.action('task-'+(step-1))
 const stage=Number(key.match(/^opening-(\d)/)?.[1]??1)
 for(let i=1;i<stage;i++){
   trainer.session.example.forEach(n=>trainer.select(n))
   trainer.action('reply')
 }
 if(key.endsWith('-select')||['take','advance','aim'].includes(key))trainer.select(trainer.session.example[0])
 if(key.endsWith('-done')||['one','two','taken','complete'].includes(key)){
   const [a,b]=trainer.session.example
   trainer.select(a);trainer.select(key==='one'?44:b)
 }
}
root.addEventListener('click',event=>{
 const cell=event.target.closest('button[data-index]')
 if(cell&&trainer.session)trainer.select(Number(cell.dataset.index))
 const action=event.target.closest('[data-action]')?.dataset.action
 if(action==='home'){trainer.reset();location.hash='home'}
 else if(action)trainer.action(action)
})

import { ComputerMatch } from '../../src/computer-match.js'
import { PlayController } from '../../src/play-controller.js'
let solo
window.stopSolo=()=>{solo?.close();solo=null}
window.startSolo=(side,guided)=>{
 const view=new View(root)
 view.solo=true
 solo=new PlayController(new ComputerMatch(side,guided),view)
 solo.render()
}
root.addEventListener('click',event=>{
 if(!solo)return
 const cell=event.target.closest('button[data-index]')
 const action=event.target.closest('[data-action]')?.dataset.action
 if(cell)solo.select(Number(cell.dataset.index))
 if(action&&action!=='home')solo.action(action)
})
