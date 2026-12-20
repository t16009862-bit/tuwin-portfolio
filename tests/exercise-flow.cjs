const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server')
const typeCode=ts.transpileModule(fs.readFileSync('src/lib/portal-types.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText
const exportsObj={};new Function('exports',typeCode)(exportsObj)
const src=fs.readFileSync('src/app/coaching/portal/Portal.tsx','utf8')
const code=ts.transpileModule(src.slice(src.indexOf('const blankMove')),{fileName:'test.tsx',compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText
function build(hooks){
 return new Function('require','exports','Fragment','useState','useEffect','useRef','Label','values','types','const {blankWorkoutMove,decodeWorkoutPlan,plannedSetCount,exerciseResultFor,exerciseProgress,MAX_LOGGED_SETS,portalDate,clientService}=types;const field="",panel="",primary="",secondary="";'+code+';return {Programme,WorkoutExercises,WorkoutFinish}')(require,{},React.Fragment,hooks.useState,hooks.useEffect,hooks.useRef,'label',e=>e.fields,exportsObj)
}
function walk(tree){let nodes=[];function visit(x){if(Array.isArray(x))x.forEach(visit);else if(x?.props){nodes.push(x);visit(x.props.children)}}visit(tree);return nodes}
function text(x){if(x==null||x===false)return '';if(Array.isArray(x))return x.map(text).join('');if(x.props)return text(x.props.children);return String(x)}
function fakeHooks(){
 let slots=[],cursor=0
 return {reset:()=>{cursor=0},useState(v){const j=cursor++;if(!(j in slots))slots[j]=typeof v==='function'?v():v;return [slots[j],x=>slots[j]=typeof x==='function'?x(slots[j]):x]},useRef(v){const j=cursor++;if(!(j in slots))slots[j]={current:v};return slots[j]},useEffect(){}}
}
const move={exercise:'Goblet squat',sets:'3',reps:'8',tempo:'3-1-1-0',weight:'RIR 2',rest:'90 sec',paired:false}
const plan={version:1,name:'Strength',weeks:4,count:2,week:1,slot:0,notes:'Warm up',moves:[move,{...move,exercise:'Bench press',sets:'2'}]}
const w={id:'w1',date:'2026-12-21',title:'Workout A',details:JSON.stringify(plan),archived:false}
let log,dirty=false,advanced=0,actions=[]
const mutate=async(action,b)=>{
 actions.push(action)
 log=log||{workoutId:w.id,status:'in_progress',duration:0,effort:0,results:'',exerciseResults:[]}
 if(action==='log-exercise'){log.exerciseResults=[...log.exerciseResults.filter(r=>r.exerciseIndex!==b.exerciseIndex),{...b,updatedAt:'2026-12-21',loggedBy:'client'}]}
 else if(action==='complete-workout')log.status='completed'
 else if(action==='reopen-workout')log.status='in_progress'
 return true
}
;(async()=>{
 const h=fakeHooks(),{WorkoutExercises}=build(h)
 function ex(){h.reset();return walk(WorkoutExercises({workout:w,plan,log,busy:false,mutate,onDirty:v=>dirty=v}))}
 let v=ex();assert(v.some(n=>n.props['aria-label']==='Set 3 weight'))
 for(let i=1;i<=3;i++){
  ex().find(n=>n.props['aria-label']==='Set '+i+' weight').props.onChange({target:{value:String(15+5*i)}})
  ex().find(n=>n.props['aria-label']==='Set '+i+' reps or time').props.onChange({target:{value:String(9-i)}})
 }
 assert(dirty)
 await ex().find(n=>n.type==='button'&&text(n)==='Save progress').props.onClick()
 assert(!dirty);assert.equal(log.exerciseResults[0].sets[2].weight,'30')
 assert.equal(ex().find(n=>n.props['aria-label']==='Set 2 weight').props.value,'25')
 await ex().find(n=>n.type==='button'&&text(n)==='✓ Complete exercise & next').props.onClick()
 assert(log.exerciseResults[0].completed)
 v=ex();assert(v.find(n=>n.type==='button'&&text(n).includes('Bench press')).props['aria-expanded'])
 assert.equal(v.filter(n=>n.props['aria-label']?.match(/^Set \d weight$/)).length,2)
 await ex().find(n=>n.type==='button'&&text(n)==='✓ Complete exercise & next').props.onClick()
 assert(log.exerciseResults.every(x=>x.completed));assert.equal(log.exerciseResults.length,2)
 const finishHooks=fakeHooks(),{WorkoutFinish}=build(finishHooks)
 function finish(unsaved=false){finishHooks.reset();return walk(WorkoutFinish({workout:w,plan,log,busy:false,mutate,hasNext:true,goNext:()=>advanced++,unsaved}))}
 assert(finish(true).find(n=>n.type==='button'&&text(n).includes('Complete workout')).props.disabled)
 await finish().find(n=>n.type==='button'&&text(n).includes('Complete workout')).props.onClick()
 assert.equal(log.status,'completed');assert.equal(advanced,1);assert(finish().some(n=>text(n)==='✓ Workout completed'))
 console.log('PASS set editing, saved draft, exercise tick, auto-advance, session tick and next callback')
 const fresh=build({useState:React.useState,useRef:React.useRef,useEffect:React.useEffect})
 const w2={...w,id:'w2',title:'Workout B',date:'2026-12-24',details:JSON.stringify({...plan,slot:1})}
 const props={client:{id:'test',service:'online',weeks:4,startDate:'2026-12-21'},data:{workouts:[w,w2],logs:[log],attachments:[],squashPackages:[]},busy:false,mutate,editing:null,setEditing(){},upload(){}}
 for(const coach of [true,false]){
  const html=renderToStaticMarkup(React.createElement(fresh.Programme,{...props,coach}))
  assert(html.includes('Showing 2 of 2 workouts'));assert(html.includes('Set 1:'));assert(html.includes('✓ Completed'));assert.equal(html.includes('Edit workout'),coach);assert(html.includes('Weight (kg / BW)'));assert(html.includes('aria-label="Set 3 weight"'));assert(html.includes('min-h-12'))
 }
 console.log('PASS both role renderings, saved weights, mobile input classes and coach-only edit')
})().catch(e=>{console.error(e);process.exitCode=1})
