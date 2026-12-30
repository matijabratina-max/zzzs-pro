// One current state and up to 50 undo steps, including coalesced typing.
function createExamHistory(){
 const states=[]
 let cursor=0,lastGroup='',lastTime=0
 function reset(initial){
  states.splice(0,states.length,initial)
  cursor=0
  lastGroup=''
 }
 function record(value,group='',now=Date.now()){
  if(value===states[cursor])return false
  states.length=cursor+1
  if(group&&group===lastGroup&&now-lastTime<1200)states[cursor]=value
  else states.push(value)
  if(states.length>51)states.shift()
  cursor=states.length-1
  lastGroup=group
  lastTime=now
  return true
 }
 function move(step){
  if(Math.abs(step)!==1||cursor+step<0||cursor+step>=states.length)return
  lastGroup=''
  cursor+=step
  return states[cursor]
 }
 return Object.freeze({reset,record,move,get current(){return states[cursor]},
  get canUndo(){return cursor>0},get canRedo(){return cursor<states.length-1}})
}
