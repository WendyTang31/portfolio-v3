import { ViewportVideo } from "../src/components/ViewportVideo";
import { useState, useEffect, useRef, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDown, ArrowLeft } from 'lucide-react'
import data from './records.json'
import recordsUrl from './records.json?url'
import { StyleStudy, styleLabels } from './StyleStudy'
import '../src/index.css'
import '../src/alias.css'
import './report.css'

const base = '/projects/ALIAS/'
const media = base+'research/'
const messages = ['Mild frustration','Apology','Pay attention','Thank you','Going now','Yielding','Mild emergency']
const conditions = [
  'A driver cuts you off. You honk and gesture.',
  'The driver who cut you off waves in the mirror.',
  'You tap the horn before passing a cyclist.',
  'The cyclist makes room. You wave through the mirror.',
  'You honk to tell a runner you intend to cross.',
  'You nod and wave to let an older pedestrian cross.',
  'You weave through traffic to catch a flight. Other drivers cannot see why.'
]
const metrics = ['Clarity','Empathy','Aggression']
const cold = [1,1.7,1,2,0.9,1.7,1.3,1.6,1.9]
const graphicIDs = ['P03','G02','G03','G04','G05','G06','G07']
const graphicDates = ['Jul 7','Undated','Jul 8','Jul 8','Jul 8','Jul 9','Jul 9']
const sketches = ['P03.png','G02.png','G03.png','G04.jpg','G05.jpg','G06.png','G07.png']
// Viewports on the original sheets, indexed by printed number 01–09.
// Coordinates are in each sheet's reference width. P03 uses three uneven columns.
type Sheet = {width:number, height:number, boxes:([number,number,number,number] | null)[]}
const sheets: Record<string,Sheet> = {
  P03:{width:1000,height:768,boxes:[
    [44,30,137,78],[42,143,98,105],[48,288,211,112],
    [56,412,112,99],[60,548,134,129],[339,61,134,225],
    [359,320,123,163],[371,494,108,216],[598,27,88,224]
  ]},
  G02:{width:600,height:378,boxes:[
    [58,46,95,78],[267,30,137,75],[455,39,102,96],
    [51,179,125,86],[309,158,45,99],[456,155,81,83],
    [69,278,74,77],[281,292,104,53],[442,269,68,78]
  ]},
  G03:{width:600,height:461,boxes:[
    [16,2,189,163],[216,43,163,98],[442,52,117,84],
    [37,183,143,116],[216,141,165,162],[404,171,181,107],
    [60,337,99,73],[256,307,60,124],[419,307,113,89]
  ]},
  G04:{width:600,height:426,boxes:[
    [104,80,105,72],[281,84,64,68],[419,85,74,74],
    [123,203,75,37],[276,192,56,56],[426,199,57,44],
    null,[272,278,65,66],[415,282,85,72]
  ]},
  G05:{width:600,height:467,boxes:[
    [69,88,92,66],[240,77,59,68],[382,75,172,101],
    [76,196,51,52],[234,191,50,57],[386,183,62,63],
    [77,271,64,53],[241,262,96,60],[424,255,50,57]
  ]},
  G06:{width:600,height:378,boxes:[
    [39,45,163,50],[255,9,131,125],[458,25,126,99],
    [56,133,129,117],[255,165,112,86],[405,153,192,101],
    [52,256,147,104],[272,252,105,117],[452,272,110,56]
  ]},
  G07:{width:600,height:443,boxes:[
    [58,50,117,65],[255,45,69,70],[453,38,105,82],
    [55,178,87,78],[250,168,92,97],[465,175,86,83],
    [42,306,93,94],[225,313,145,92],[429,324,160,85]
  ]}
}
const people = [
 ['P01','Jul 7','Professional driver','Pay attention','A wave through an open window can help a driver merge in a hurry. A new signal would need to work without adding another manual task.','Pay attention · I’m here · Going now · Emergency · Something wrong with me · Stress · Confusion · Discomfort · Thank you'],
 ['P02','Jul 8','New driver / scooter user','Pay attention','A driver who followed the rules wanted to identify urgent situations and make other road users accountable for risky behavior.','Pay attention · Emergency · Thank you · Going now · Yielding · Stress · Something wrong with you · Mild frustration · Discomfort · Apology · Something wrong with me · Confusion'],
 ['P03','Jul 8','Driver / cyclist','Driving mode','A vehicle under human control might behave differently from an automated one. The speaker put mode first, then reconsidered emergency as equally urgent. Also joined the drawing exercise.','Human or automated · Emergency · Pay attention · Something wrong with me · Going now'],
 ['P04','Jul 8','Motorcyclist / driver','I’m here','Making others aware of the rider mattered most, especially when merging. The rider described a different experience on roads with dedicated lanes.','I’m here · Going now · Emergency · Pay attention · Merging · Discomfort · Something wrong with you · Mild frustration · Yielding'],
 ['P05','Jul 9','Runner / driver','Pay attention','Even at a marked crossing, the runner waited for an acknowledgment from the driver before stepping out.','Pay attention · Yielding · Thank you · Merging · Happiness'],
 ['P06','Jul 9','Suburban driver','Emergency','A medical emergency took priority. Showing confusion might also explain why a driver is moving slowly and ease irritation behind them.','Emergency · Something wrong with you · Pay attention · Confusion · Merging · Yielding · Discomfort · Mild frustration · Stress · Driving mode · Going now · Happiness and apology (tie) · I’m here and thank you (tie)'],
 ['P07','Jul 9','Older pedestrian','Pay attention','The pedestrian described having to anticipate both cars and bicycles, and questioned what expressing frustration would accomplish.','Pay attention only'],
 ['P08','Jul 9','Motorcyclist / driver','Pay attention','Riding made visibility feel essential. Driving made it obvious how easily a driver could overlook a motorcycle.','Pay attention · I’m here · Something wrong with me or you · Mild frustration']
]
const sources = {
  initial:'July fieldwork plan',guide:'Interview guide · 16 prompts',sketch:'Symbol exercise · 9 prompts',
  july:'July 21 presentation · slides 10–15',style:'Style survey plan',mid:'Mid-fellowship presentation · style ratings',
  comparison:'A/B study protocol',formA:'Form A · existing signals',formB:'Form B · ink display',
  final:'Final presentation · slides 14–23',outline:'Final outline · map development'
}
type Source = keyof typeof sources
function Sources({items}:{items:Source[]}) {
  return <small className="source-list">Sources　/　{items.map(id=>sources[id]).join('　·　')}</small>
}
function Figure({src,caption}:{src:string,caption:string}) {
  return <figure><a href={base+src} target="_blank" rel="noreferrer"><img src={base+src} alt={caption} loading="lazy"
    style={{aspectRatio:src==='test-2-graphics.png'?'1876 / 1160':'16 / 9'}}/></a><figcaption>{caption} ↗</figcaption></figure>
}
function Switch({labels,value,onChange}:{labels:string[],value:number,onChange:(value:number)=>void}){
  return <div className="switch">{labels.map((l,i)=><button key={l} aria-pressed={value===i} onClick={()=>onChange(i)}>{l}</button>)}</div>
}
const mean = (values:number[])=>values.reduce((a,b)=>a+b,0)/values.length
const sign = (n:number)=> (n>0?'+':'')+n.toFixed(1)
const num = (n:number)=>String(n).padStart(2,'0')

function LiquidMark(){
  return <svg className="ink-mark" viewBox="0 0 100 180" aria-hidden="true">
    <path d="M50 5 C9 5 1 56 29 72 C47 82 47 98 29 108 C1 124 9 175 50 175 C91 175 99 124 71 108 C53 98 53 82 71 72 C99 56 91 5 50 5Z"/>
    <circle cx="50" cy="43" r="38"/><circle cx="50" cy="137" r="38"/>
  </svg>
}

function Contents({list,slug}:{list:string[][],slug:string}){
  const [active,highlight]=useState(list[0][0])
  useEffect(()=>{
    function scroll(){
      const visible=list.filter(([id])=>(document.getElementById(id)?.getBoundingClientRect().top??Infinity)<=180)
      const end=window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4
      highlight((end?list.at(-1):visible.at(-1))?.[0]||list[0][0])
    }
    scroll()
    const resize=new ResizeObserver(scroll)
    resize.observe(document.body)
    window.addEventListener('scroll',scroll,{passive:true})
    return ()=>{resize.disconnect();window.removeEventListener('scroll',scroll)}
  },[list])
  const menu=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const node=menu.current!
    const current=node.querySelector<HTMLElement>('[aria-current]')!
    function place(){
      node.style.setProperty('--position',current.offsetTop+current.offsetHeight/2+'px')
    }
    const resize=new ResizeObserver(place)
    resize.observe(node)
    place()
    return ()=>resize.disconnect()
  },[active])
  return <aside aria-label="Section links">
    <div ref={menu}>
      <div className="ink-cursor" aria-hidden="true"><i/><i/></div>
      {list.map(([id,label],i)=><a key={id} aria-current={active===id?'location':undefined} href={'#'+slug+'/'+id}><span>{num(i+1)}</span>{label}</a>)}
    </div>
    <select aria-label="Jump to section" value={active} onChange={e=>{
      const key=e.target.value
      if(location.hash==='#'+slug+'/'+key) jumpTo(key)
      else location.hash=slug+'/'+key
    }}>{list.map(([id,label],i)=><option value={id} key={id}>{num(i+1)}　{label}</option>)}</select>
  </aside>
}
function Bars({values,max}:{values:[string,number][],max:number}){
  return <div className="bars">{values.map(([title,n])=><div key={title}><span>{title}</span><div><i style={{width:n/max*100+'%'}}/></div><b>{n.toFixed(1)}</b></div>)}</div>
}
function Comparison({version,setVersion}:{version:number,setVersion:(n:number)=>void}){
  const [metric,setMetric]=useState(0)
  const [choice,choose]=useState(6)
  const a=version?data.A:data.A.slice(0,6)
  const b=data.B
  const score=(rows:typeof a,i:number,m:number)=>mean(rows.map(r=>r.answers[i].ratings[m]))
  return <><VideoPair choice={choice} choose={choose}/>
    <h3 id="video-ratings">How did the two groups rate each exchange?</h3>
    <div className="panel">
    <Switch labels={['Deck reconstruction · 14','All returns · 15']} value={version} onChange={setVersion}/>
    <div className="metrics">{metrics.map((m,j)=>{
      const overall=(rows:typeof a)=>mean(messages.map((_,i)=>score(rows,i,j)))
      return <button key={m} aria-pressed={metric===j} onClick={()=>setMetric(j)}>{m} {j===2?'↓':'↑'}<strong>{sign(overall(b)-overall(a))}</strong><small>{overall(a).toFixed(2)} → {overall(b).toFixed(2)}</small></button>
    })}</div>
    <div className="legend"><span>A · Existing ({a.length})</span><span>B · ALIAS (8)</span></div>
    <div className="plot ticks"><span>{metrics[metric]}</span><div>{[1,2,3,4,5].map(v=><span key={v}>{v}</span>)}</div><span>B − A</span></div>
    {messages.map((name,i)=>{
      const x=score(a,i,metric),y=score(b,i,metric)
      return <button key={name} className="plot" aria-pressed={choice===i} onClick={()=>choose(i)}
      aria-label={name+', A '+x.toFixed(2)+', B '+y.toFixed(2)}>
        <span>{name}</span><div className="track"><i style={{left:(Math.min(x,y)-1)*25+'%',width:Math.abs(y-x)*25+'%'}}/>
        <em style={{left:(x-1)*25+'%'}}/><em style={{left:(y-1)*25+'%'}}/></div><b>{sign(y-x)}</b></button>
    })}
    <div className="readout" aria-live="polite"><h4>{messages[choice]} · {metrics[metric]} {score(a,choice,metric).toFixed(2)} → {score(b,choice,metric).toFixed(2)}</h4>
    <p>{conditions[choice]} Group B saw the corresponding ink animation.</p>
    <div className="sources"><a href="#results/clips">See this pair above ↑</a>{data.clips.map((clips,i)=><a key={i} target="_blank" rel="noreferrer" href={clips[choice]}>Watch clip {i?'B':'A'} ↗</a>)}<a href={'#materials/comparison/'+choice}>Read the responses →</a></div></div>
    <small>Mean agreement on a 1–5 scale. Lower aggression is preferable. Select a measure and a scenario to inspect the comparison. {version?'Includes the August 22 response.':'The first six A returns and all eight B returns reproduce the final slide to one decimal.'}</small>
  </div></>
}
function VideoPair({choice,choose}:{choice:number,choose:(i:number)=>void}){
  const ref=useRef<HTMLDivElement>(null)
  const [error,setError]=useState(false)
  async function replay(){
    const videos=Array.from(ref.current!.querySelectorAll('video'))
    setError(false)
    try{await Promise.all(videos.map(v=>{v.currentTime=0;v.muted=true;return v.play()}))}
    catch{videos.forEach(v=>v.pause());setError(true)}
  }
  return <div id="clips">
    <div className="clip-tabs" role="group" aria-label="Video scenarios">
      {messages.map((name,i)=><button key={name} aria-pressed={choice===i} onClick={()=>{choose(i);setError(false)}}>
        <span>{num(i+1)}</span>{name}</button>)}
    </div>
    <p aria-live="polite">{conditions[choice]}</p>
    <div className="duo films" ref={ref}>{data.clips.map((urls,i)=>{
      const url=urls[choice]
      const group=i?'B':'A'
      const label=group+' · '+(i?'ALIAS display':'Existing method')
      const title=messages[choice]+' / '+label
      return <figure key={url}>
        {choice===6?<ViewportVideo controls muted playsInline preload="metadata" aria-label={title} src={base+'emergency'+group+'.mp4#t=0.2'}/>
          :<iframe loading="lazy" title={title} src={'https://www.youtube-nocookie.com/embed/'+new URL(url).searchParams.get('v')+'?rel=0&playsinline=1'}
            allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>}
        <figcaption>{label}<a href={url} target="_blank" rel="noreferrer">Original clip ↗</a></figcaption>
      </figure>
    })}</div>
    {choice===6&&<button className="under" onClick={replay}>Replay both clips together ↻</button>}
    {error&&<p>Use the individual video controls to play each clip.</p>}
  </div>
}

function ParticipantQuote({id,scenario,excerpt}:{id:string,scenario:number,excerpt:string}){
  const original=data.B.find(row=>row.id===id)!.answers[scenario].comment
  return <blockquote>“{original.includes(excerpt)?excerpt:original}”<cite><a href={'#materials/comparison/'+scenario}>{id} · {messages[scenario]} ↗</a></cite></blockquote>
}
function Improvements(){
  return <div id="improvements">
    <h3>Areas for further improvement</h3>
    <p>Three problems came up in the display group’s comments. Each suggests a change we can test in the next prototype.</p>
    <div className="revision">
      <h4>01　Make the emotion easier to recognize</h4>
      <div className="quotes">
        <ParticipantQuote id="B03" scenario={0} excerpt="It felt like a blob of ink to me which conveyed nothing."/>
        <ParticipantQuote id="B07" scenario={1} excerpt="It’s inoffensive but doesn’t read as “apologies”"/>
      </div>
      <p>Try familiar expressions, such as a lowered brow or a bow, and ask people what they see before telling them the situation.</p>
    </div>
    <div className="revision">
      <h4>02　Make the display visible from the other person’s position</h4>
      <div className="quotes">
        <ParticipantQuote id="B01" scenario={5} excerpt="I like how straightforward it is. I don’t like how small the images are."/>
        <ParticipantQuote id="B04" scenario={6} excerpt="It shouldn’t be mounted on the sides. It should be on the front of the car and the back."/>
      </div>
      <p>Test larger marks on the front and rear of the vehicle. Check the view from a sidewalk, a bicycle and a rearview mirror.</p>
    </div>
    <div className="revision">
      <h4>03　Show what the driver will do</h4>
      <div className="quotes">
        <ParticipantQuote id="B08" scenario={5} excerpt="I appreciate the gesture but I’m not sure about singling out the elderly."/>
        <ParticipantQuote id="B07" scenario={5} excerpt="The character being a grandma could potentially cause problems because it could be read as an insult"/>
      </div>
      <p>The yielding display scored higher for both clarity and aggression. Try a neutral “I’ll wait” signal that leaves the pedestrian free to decide when to cross.</p>
    </div>
  </div>
}

function SystemMap({version}:{version:number}){
  const groups=[version?data.A:data.A.slice(0,6),data.B]
  const scores=messages.map((_,i)=>metrics.map((_,j)=>groups.map(rows=>mean(rows.map(row=>row.answers[i].ratings[j])))))
  const differences=scores.map(row=>row.map(([a,b])=>b-a))
  const avg=metrics.map((_,j)=>mean(differences.map(row=>row[j])))
  return <>
    <h2>How could a car make a driver’s feelings visible?</h2>
    <p>A horn can mean “I’m here” or “Get out of my way.” A driver who can also signal concern, thanks or regret gives the other person a clue about their intent. That can make it easier to see the situation from the driver’s perspective.</p>
    <figure className="model">
      <div className="kicker">01　/　Working hypothesis from interviews</div>
      <svg viewBox="0 0 640 328" role="img" aria-label="Hypothesis. Clarity supports empathy and safety. Perceived aggression can undermine empathy and safety. Safety was not measured.">
        <defs>{['positive','negative'].map((id,i)=><marker key={id} id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10Z" fill={i?'#635572':'#141416'}/></marker>)}</defs>
        {[1,-1].map(d=><g key={d} transform={d===1?'':'translate(0 328) scale(1 -1)'}>
          <path d="M94 130 Q94 49 218 49" markerEnd="url(#positive)" stroke="#141416" strokeWidth="3" fill="none"/>
          <path d="M546 130 Q546 49 422 49" markerEnd="url(#negative)" stroke="#635572" strokeWidth="3" strokeDasharray="7 5" fill="none"/>
        </g>)}
        {[30,310].map(y=><g key={y} className="map-verbs"><text x="127" y={y}>+ supports</text><text x="513" y={y} fill="#635572">− erodes</text></g>)}
        <rect x="225" y="17" width="190" height="64" rx="32" fill="#141416"/>
        <text x="320" y="57" fill="white">Empathy</text>
        <rect x="5" y="131" width="178" height="66" rx="33" fill="#dfe3ec"/>
        <text x="94" y="172">Clarity</text>
        <rect x="457" y="131" width="178" height="66" rx="33" fill="#e6dce8" stroke="#635572" strokeDasharray="5 4"/>
        <text x="546" y="172">Aggression</text>
        <rect x="225" y="247" width="190" height="64" rx="32" fill="#fff" stroke="#8e91a0" strokeWidth="1.5"/>
        <text x="320" y="276">Safety</text><text x="320" y="298" className="map-verbs">Not measured</text>
      </svg>
      <figcaption>We expected aggression to make perspective-taking harder and an encounter feel less safe.<a target="_blank" rel="noreferrer" href={base+'system-map-slide.png'}>Original map ↗</a></figcaption>
    </figure>
    <h3 id="findings">What did the video test show?</h3>
    <p>The ALIAS group gave higher empathy ratings in all seven scenarios. Aggression ratings fell in five and rose in two. A message could feel considerate even when its meaning was hard to read.</p>
    <div className="outcomes">
      <div className="kicker">02　/　Observed differences · ALIAS minus existing method</div>
      <table>
        <thead><tr><th scope="col">Scenario</th>{metrics.map(m=><th key={m} scope="col">{m}</th>)}</tr></thead>
        <tbody>{differences.map((row,i)=><tr key={i}><th scope="row">{messages[i]}</th>{row.map((v,j)=>
          <td key={j} data-direction={v>0?'up':'down'}><span>{v>0?'↑':'↓'} {sign(v)}</span></td>)}</tr>)}</tbody>
        <tfoot><tr><th scope="row">Overall</th>{avg.map((v,i)=><td key={i}>{sign(v)}</td>)}</tr></tfoot>
      </table>
      <small>Mean difference in points on a 1–5 scale · A = {groups[0].length}, B = {groups[1].length}. An upward arrow means a higher rating, including for aggression. <a href="#results/video-ratings">Compare the group means ↗</a></small>
    </div>
    <h3>Why the apology mattered</h3>
    <p>For the apology, clarity fell slightly ({sign(differences[1][0])}), yet empathy rose ({sign(differences[1][1])}). A visible attempt to make amends may have helped people recognize goodwill before they could name the emotion.</p>
    <ParticipantQuote id="B06" scenario={1} excerpt="I don't think many drivers are this considerate, but I would feel better if an apology was offered."/>
    <p>The study compared two ways of communicating on video. It did not isolate the effect of offering more emotions, or measure driving behavior or safety. To test that explanation, we would keep the display and sound fixed and vary only the range of emotions available.</p>
  </>
}

function Sketch({person,card}:{person:number,card:number}){
  const id=graphicIDs[person]
  const sheet=sheets[id]
  const box=sheet.boxes[card]
  if(!box) return <span className="sketch blank">Left blank</span>
  const [x,y,w,h]=box
  return <svg className="sketch" role="img" aria-label={id+' · '+num(card+1)+' · '+data.symbols[card].name}
    viewBox={`0 0 ${w} ${h}`}>
    <svg width={w} height={h} overflow="hidden">
      <image href={media+sketches[person]} x={-x} y={-y} width={sheet.width} height={sheet.height} preserveAspectRatio="none"/>
    </svg>
  </svg>
}

function ColdReading(){
  const [card,choose]=useState(2)
  const [revealed,reveal]=useState(location.hash==='#results/drawings')
  const [person,select]=useState(4)
  const [byPerson,setMode]=useState(1)
  const group=data.symbols[card]
  const coldNote=group.rows.find(r=>r.option==='Cold Read')!.notes[person]
  const drawingNote=group.rows.find(r=>r.option==='Drawing')!.notes[person]
  const options=group.rows.filter(r=>r.votes[person]).map(r=>r.option)
  return <div className="exercise" id="cold-reading">
    <div className="kicker">Field exercise　 /　Cold reading</div>
    <h3>What would you read on a passing car?</h3>
    <p>We showed each set on paper or over Zoom, keeping the intended message hidden. After the first guess, we named the message and asked which mark fit best and why. Then we handed the pen to the participant.</p>
    <div className="card-picker" role="group" aria-label="Original test cards">
      {data.symbols.map((g,i)=><button key={g.name} aria-pressed={i===card} onClick={()=>{choose(i);reveal(false)}}>{num(i+1)}</button>)}
    </div>
    <div className="exercise-pair">
      <figure><img src={media+'prompt'+(card+1)+'.png'} width="1920" height="1080" alt={'Original unlabeled test card '+(card+1)}/>
        <figcaption>Original stimulus · {num(card+1)} / 09</figcaption>
      </figure>
      <div className="reveal" aria-live="polite">
        <small>{revealed?'Intended message':'First impression'}</small>
        <h4>{revealed?group.name:'What do these shapes mean to you?'}</h4>
        {revealed&&<p>Average first reading <strong>{cold[card].toFixed(1)} / 4</strong> across seven people.</p>}
        <button onClick={()=>reveal(!revealed)}>{revealed?'Hide the message':'Reveal the message'} <span>↗</span></button>
      </div>
    </div>
    <h3 id="drawings">How did people draw each message?</h3>
    <p>Each participant drew their own set of symbols. The numbers stay the same across all seven sheets. Select a drawing to read the notes, or compare the same message across participants.</p>
    <div className="drawing-controls">
      <Switch labels={['By message','By participant']} value={byPerson} onChange={mode=>{setMode(mode);reveal(true)}}/>
      {byPerson
        ? <label>Participant <select value={person} onChange={e=>{select(+e.target.value);reveal(true)}}>
            {graphicIDs.map((id,i)=><option key={id} value={i}>{id}</option>)}
          </select></label>
        : <label>Message <select value={card} onChange={e=>{choose(+e.target.value);reveal(true)}}>
            {data.symbols.map((g,i)=><option key={g.name} value={i}>{num(i+1)} · {g.name}</option>)}
          </select></label>}
    </div>
    <div className="exercise-pair gallery">
      <div className="sketch-grid" role="group" aria-label={byPerson?'Drawings by '+graphicIDs[person]:'Drawings for '+group.name}>
        {(byPerson?data.symbols:graphicIDs).map((_,i)=>{
          const row=byPerson?person:i
          const col=byPerson?i:card
          const message=num(col+1)+' · '+data.symbols[col].name
          return <button key={i} aria-pressed={person===row&&card===col} aria-label={graphicIDs[row]+' · '+message}
            onClick={()=>{select(row);choose(col);reveal(true)}}>
            <Sketch person={row} card={col}/>
            <span>{byPerson?message:graphicIDs[row]}</span>
          </button>
        })}
      </div>
      <div className="fieldnotes" aria-live="polite">
        <small>{graphicIDs[person]}　 /　{graphicDates[person]}</small>
        <h4>{num(card+1)} · {group.name}</h4>
        <Sketch person={person} card={card}/>
        <a href={media+sketches[person]} target="_blank" rel="noreferrer">Open {graphicIDs[person]}’s full sheet ↗</a>
        <small>First reading</small>
        <p>{coldNote||'No first reading recorded.'}</p>
        <small>Drawing notes</small>
        <p>{drawingNote||'No drawing notes recorded.'}</p>
        <small>Selected symbols · {options.join(', ')||'None recorded'}</small>
      </div>
    </div>
    <small>Numbers 01–09 identify messages. P03 and G02–G07 identify participants. Notes preserve the interviewers’ shorthand.</small>
  </div>
}

const resultsIndex=[
  ['road','Interviews'],['cold-reading','Cold reading'],['drawings','User drawings'],
  ['style','Style survey'],['style-results','Style ratings'],['style-comparison','Correlation'],
  ['test','Video test'],['video-ratings','Video ratings'],['improvements','Improvements'],
  ['map','System map'],['findings','Key findings']
]
function Results(){
  const [version,setVersion]=useState(0)
  return <>
    <div className="hero">
      <div className="kicker">Hyundai Regeneration Studio　 /　Summer 2026</div>
      <h1>Can a car say <i>sorry?</i></h1>
      <div className="lead"><p>We asked drivers, riders and pedestrians how they read a car’s intentions. In our video study, an apology felt more empathetic even when people struggled to understand it.</p><a className="under" href="#results/road">Explore the findings <ArrowDown size={17}/></a></div>
      <figure><ViewportVideo src={media+"apology.mp4"} autoPlay muted loop playsInline controls aria-label="ALIAS apology animation on the rear of a car" poster={base+'hero-poster.jpg'}/><figcaption>Apology · animation study, rear display<span>Wendy Tang &amp; Ryan Lee</span></figcaption></figure>
    </div>
    <div className="results-layout">
    <Contents list={resultsIndex} slug="results"/>
    <div className="chapters">
      <section id="road"><div className="kicker">01　 /　July 7–9　 ·　Interviews and symbol exercises</div>
      <h2>What needs to get through?</h2>
      <p>At a crossing, a runner waits for a driver to look up. A motorcyclist wants to know the driver has seen them. We heard both sides of the exchange in eight interviews. Five participants put “Pay attention” first or called it their most important message.</p>
      <blockquote>“Until someone tells me to go, I yield”<cite>P05 · Runner and driver, July 9</cite></blockquote>
      <p>In parallel, seven people tried to interpret our abstract marks. Could a stranger tell what we meant without hearing the story first?</p>
      <ColdReading/>
      <p>Across nine messages, frustration had the highest first-reading score. Even that set averaged just 2 out of 4. We took the familiar gestures, faces and signs people drew into the next study.</p>
      <div className="duo"><Figure src="Final Presentation.png" caption="Eight of the nine original sketch sets. The exercise also included confusion."/>
      <div><h4>First reading · mean score out of 4</h4><Bars values={data.symbols.map((g,i):[string,number]=>[g.name,cold[i]]).sort((a,b)=>b[1]-a[1])} max={4}/><small>July 21 presentation, slide 11 · 7 readers. A zero includes a refusal or no reading.</small></div></div>
      <a className="under" href="#materials/interviews">Open the interview and drawing logs ↗</a>
      <Sources items={['guide','sketch','july']}/></section>
      <section id="style"><div className="kicker">04　 /　July 17–28　 ·　Style survey</div>
      <h2>How much attention should a signal take?</h2>
      <StyleStudy/>
      <a className="under" href="#materials/styles">Read the style preferences ↗</a><Sources items={['style','mid']}/></section>
      <section id="test"><div className="kicker">07　 /　August 16–22　 ·　Video test</div>
      <h2>Video test comparing existing signals with ALIAS</h2>
      <p>We filmed seven road encounters twice. Group A saw the methods drivers use today. Group B saw the same situations with ALIAS. Each person rated clarity, empathy and aggression after each clip.</p>
      <Comparison version={version} setVersion={setVersion}/>
      <Improvements/>
      <Sources items={['formA','formB','final']}/></section>
      <section id="map"><div className="kicker">10　 /　Synthesis　 ·　System map</div>
      <SystemMap version={version}/>
      <Sources items={['outline','final']}/><a className="under" href="#methods">Explore the methodology →</a></section>
    </div></div></>
}
const method = [
 ['scope','Research scope and objectives','We wanted to know what road users struggle to say with headlights, gestures and a horn. We studied communication between people in different positions on the road, particularly where a person on foot or on a bike needs to know that a driver has seen them.'],
 ['design','Research design','The first week paired open interviews with an independent drawing exercise. We used those findings to choose messages for a style survey. We then filmed a prototype on a car and compared seven situations across two groups. The July plan calls the drawing exercise “Test 2”. The final deck groups it with interviews as Test 1 and assigns Test 2 to the style survey.'],
 ['sampling','Recruitment and sampling','We recruited through personal and school contacts and sought different travel modes and levels of driving experience. The interviews included a runner, motorcyclists, pedestrians, a new driver and a professional driver. Participants could join more than one activity. Counts describe each activity separately.'],
 ['protection','Participant privacy','The video surveys said names were for internal use only. This report omits names and contact fields, uses study codes and gives dates by day. Interview entries are summaries. Free-text survey responses preserve the original wording. The team’s private files and contact lists are excluded.'],
 ['questions','Questionnaire development','Interviewers asked about daily travel, emotional moments and communication breakdowns before presenting 16 scenarios. Participants could suggest missing situations and rank up to nine priorities. Some gave shorter lists or ties. During the symbol exercise the interviewer revealed the intended message only after the first reading.'],
 ['measures','Instruments and measures','The team scored initial readings from 0 (no reading) to 4 (close, unprompted reading). The style survey asked about effectiveness, stimulation and a preferred design. In the final survey each person watched seven clips in one condition and rated three statements from 1 (strongly disagree) to 5 (strongly agree), followed by a written explanation.'],
 ['analysis','Data analysis','We summarized interviews by road context and first priority. Five of eight highlighted attention first. For the style study we averaged each option across returns and messages, giving every recorded rating the same weight. For the video study we averaged each group separately, then subtracted A from B before rounding. Each scenario has equal weight.'],
 ['limits','Limitations','These are descriptive results from small convenience samples. A participant saw only one version of each clip. Group composition, display angle, familiarity with traffic signs and novelty could all influence the ratings. A participant’s score for visual stimulation cannot establish actual distraction. The videos cannot establish a change in road safety.'],
 ['reporting','Results and source records','The Results page follows the presentation sequence. The Materials page keeps the individual observations in study order and preserves missing entries. The interactive figures distinguish the presentation from the current response sheets. Source notes identify the original decks, protocols and questionnaires.']
]
const chronology=[
 ['Jun 18–29','Scope','Meeting notes frame the car as a mask and ask how another road user might read intent.'],
 ['Jul 7–9','Fieldwork','8 background interviews and 7 graphic exercises. Six graphic sessions have a date in the schedule.'],
 ['Jul 17–28','Style survey','9 returns for 8 messages. The July 21 presentation also records the first-round results.'],
 ['Aug 16–22','Video study','8 ink-display returns and 7 existing-method returns. One existing-method response arrived on August 22.']
]
function MethodContent({index}:{index:number}){
  switch(index){
    case 1:return <><div className="timeline">{chronology.map(([when,what,how])=><div key={when}><b>{when}</b><div><h4>{what}</h4>{how}</div></div>)}</div><Sources items={['initial','july','comparison']}/></>
    case 2:return <a className="under" href="#materials/interviews">See all eight interviews →</a>
    case 4:return <><a className="under" href="#results/cold-reading">Try the original cold reading exercise →</a><Sources items={['guide','sketch','style']}/></>
    case 5:return <><ol>{[
      'This communication method clearly communicated my intended message.',
      'This communication method built empathy and understanding between myself and the other driver.',
      'This communication method led to a feeling of aggression between myself and the other driver.',
      'Overall, what do you think about this communication method and why?'
    ].map(q=><li key={q}>{q}</li>)}</ol><Sources items={['formA','formB']}/></>
    case 6:return <><h4>Style study · two scales</h4><p>The deck gives means for six people on a 1–5 scale. All nine stored forms label 4 as the highest response, although the question text says 5. The original transformation and inclusion rule are undocumented. We keep both series on their own scales.</p>
    <h4>Clarity and visual stimulation</h4><p>Clarity is the survey’s effectiveness rating. Each point pairs the two means for one design in one scenario. We calculated Pearson’s r across 32 pairs, using the displayed one-decimal means for the presentation and unrounded means for the nine returns. The four category averages are shown separately. Each person rated multiple designs, so this describes a pattern across designs rather than 32 independent participants.</p>
    <h4>Video study · two sample sizes</h4><p>The plan proposed five per group. The final deck reports six in A and eight in B. Using the earliest six A responses reproduces all 21 displayed differences to one decimal. The archive also contains A07. The reason for the difference is unknown.</p>
    <p>Slide 23 singles out yielding as the only aggression increase. The numbers show two increases in the reconstructed sample, yielding (+0.7) and apology (+0.1). We retain both.</p><Sources items={['mid','final']}/></>
    case 8:return <a className="under" href="#materials">Browse source records →</a>
    default:return null
  }
}

function InterviewLog(){
  return <><p>Open a row for a field-note summary and the priorities recorded in order. Dates follow the schedule. P02’s note title says July 7, while the schedule says July 8.</p>
  {people.map(([id,date,mode,priority,note,rank])=><details key={id}><summary><b>{id} · {date}</b><span>{mode}</span><span>{priority}</span></summary><p>{note}</p><small>Recorded priorities</small><p>{rank}</p></details>)}
  <Sources items={['guide','july']}/></>
}
function SymbolLog(){
  const [n,set]=useState(0)
  const g=data.symbols[n]
  return <><p>Choose a message to see each participant’s drawing. Open a row for the full sheet, first impressions and notes. A dot marks a symbol the participant selected.</p>
    <label>Message <select value={n} onChange={e=>set(+e.target.value)}>{data.symbols.map((s,i)=><option key={s.name} value={i}>{num(i+1)} · {s.name}</option>)}</select></label>
    <figure><img src={media+'prompt'+(n+1)+'.png'} width="1920" height="1080" loading="lazy" alt={g.name+' test card'}/><figcaption>Original stimulus · {num(n+1)} · {g.name}</figcaption></figure>
    {graphicIDs.map((id,i)=>{
      const selected=g.rows.filter(r=>r.votes[i]).map(r=>r.option)
      return <details key={id} className="drawing-entry"><summary><b>{id} · {graphicDates[i]}</b><span>User drawing</span><Sketch person={i} card={n}/></summary>
      <figure><Sketch person={i} card={n}/><figcaption>{id} · {num(n+1)} · {g.name}<a href={media+sketches[i]} target="_blank" rel="noreferrer">Open full sheet ↗</a></figcaption></figure>
      <div className="note"><strong>Selected symbols</strong><span>{selected.length?'Option '+selected.join(', '):'None recorded'}</span></div>
      {g.rows.map(r=><div className="note" key={r.option}><strong>{Number(r.option)?'Option ':''}{r.option}{r.votes[i]?' ●':''}</strong><span>{r.notes[i]||'—'}</span></div>)}</details>
    })}
    <small>P03 took part in both July activities. A dash indicates a blank cell. The schedule gives no date for G02.</small><Sources items={['sketch','july']}/></>
}
function Responses({style=false,initial=0}:{style?:boolean,initial?:number}){
  const names=style?styleLabels:messages
  const [n,set]=useState(initial)
  const [filter,filterBy]=useState(0)
  const rows=style?data.C:[...data.A,...data.B].filter(r=>!filter||r.id.startsWith(filter===1?'A':'B')).sort((a,b)=>a.date.localeCompare(b.date))
  return <><p>{style?'Each row holds one person’s ratings of the four options and their preference in their own words.':'Each row holds one participant’s three ratings and written explanation. Select a different scenario to follow the same person across all seven clips.'}</p>
    <label>Message <select value={n} onChange={e=>set(+e.target.value)}>{names.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label>
    {!style&&<><Switch labels={['All 15','A · Existing','B · ALIAS']} value={filter} onChange={filterBy}/><p>{conditions[n]}</p><div className="sources">{data.clips.map((urls,i)=><a key={i} href={urls[n]} target="_blank" rel="noreferrer">Watch {i?"B · ALIAS":"A · Existing method"} ↗</a>)}</div></>}
    <small>{style?'Scores run from 1 to 4, in option order. The first row gives clarity (effectiveness) and the second gives visual stimulation.':'Scores run from 1 to 5. Higher aggression means a more aggressive exchange.'}</small>
    <div className="matrix" style={{gridTemplateColumns:style?'1.2fr repeat(4,1fr)':'1.2fr repeat(3,1fr)'}}>
      <b>Return</b>{(style?['Abstract','Sign','Face','Text']:metrics).map(m=><b key={m}>{m}</b>)}
    </div>
    {rows.map(r=>{
      const a=r.answers[n]
      return <div className="entry" key={r.id}>
        <div className="matrix" style={{gridTemplateColumns:style?'1.2fr repeat(4,1fr)':'1.2fr repeat(3,1fr)'}}>
        <b>{r.id}<br/>{r.date}</b>{a.ratings.slice(0,style?4:3).map((v,j)=><span key={j}>{v}{style&&<><br/>{a.ratings[j+4]}</>}</span>)}</div>
        <p>{a.comment}</p></div>
    })}
    <Sources items={style?['style','mid']:['formA','formB','final']}/></>
}
function MaterialsIndex(){
  return <><p>Explore the original test graphics, drawing sheets and videos alongside the anonymized responses. The research team’s working documents are listed below for context.</p>
    <div className="sources">
      <a href="#results/cold-reading">Test cards and drawings ↗</a>
      <a href={base+'test-2-graphics.png'} target="_blank" rel="noreferrer">Style survey graphics ↗</a>
      <a href="#results/clips">All seven video pairs ↗</a>
      <a href={base+'system-map-slide.pdf'} target="_blank" rel="noreferrer">Original system map PDF ↗</a>
      <a download="alias-research.json" href={recordsUrl}>Anonymized survey and symbol records ↓</a>
    </div>
    <ol>{Object.entries(sources).map(([id,name])=><li key={id}>{name}</li>)}</ol>
  </>
}
const materials=[['interviews','Background interviews'],['symbols','Symbol readings and drawings'],['styles','Style survey'],['comparison','Video responses'],['sources','Source documents']]
function Reading({methods,scenario}:{methods:boolean,scenario:number}){
  const list=methods?method:materials
  const slug=methods?'methods':'materials'
  const content=[<InterviewLog/>,<SymbolLog/>,<Responses style/>,<Responses key={scenario} initial={scenario}/>,<MaterialsIndex/>]
  return <>
    <div className="intro"><div className="ink-study"><LiquidMark/></div><div className="kicker">ALIAS　/　Field research　 ·　2026</div>
    <h1>{methods?'Methodology':'Materials'}</h1>
    <p>{methods?'How we moved from everyday encounters on the road to a comparison of seven signals, and what the ratings can tell us.':'Explore eight interviews, seven symbol exercises and 24 survey returns. Codes identify records within each study.'}</p>
    <a className="under" href="#results">See 2026 results</a>　<a className="under" href={methods?'#materials':'#methods'}>{methods?'Browse materials':'Read methodology'}</a></div>
    <div className="reader"><Contents list={list} slug={slug}/>
    <div>{list.map(([id,label,copy],i)=><section id={id} key={id}><div className="kicker">{num(i+1)}</div><h2>{label}</h2>
    {methods?<><p>{copy}</p><MethodContent index={i}/></>:content[i]}</section>)}</div></div>
  </>
}
function jumpTo(section?:string){
  const el=section&&document.getElementById(section)
  if(el) el.scrollIntoView({behavior:'instant'})
  else window.scrollTo({top:0,behavior:'instant'})
}
function App(){
  const [hash,go]=useState(location.hash)
  const [page,section,arg]=hash.slice(1).split('/')
  const tab=page==='evidence'?'materials':['methods','materials'].includes(page)?page:'results'
  useEffect(()=>{
    const change=()=>go(location.hash)
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[])
  useEffect(()=>{
    document.title='ALIAS · '+({methods:'Methodology',materials:'Materials',results:'2026 results'}[tab])
    jumpTo(section)
  },[tab,section,arg])
  return <div className="alias-page report" onClick={event=>{
    const target=(event.target as Element).closest('a')
    if(target?.hash && target.href===location.href) jumpTo(section)
  }}>
    <svg width="0" height="0" aria-hidden="true" style={{position:'absolute'}}><defs>
      <filter id="liquid" x="-80%" y="-40%" width="260%" height="180%">
        <feGaussianBlur stdDeviation="2.7"/>
        <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"/>
      </filter>
    </defs></svg>
    <header><nav><div className="report-identity">
      <a className="back-to-alias" href="/projects/alias#research"><ArrowLeft size={14} aria-hidden="true"/> Back to ALIAS</a>
      <a className="brand" href="#results"><LiquidMark/>ALIAS <span>Research</span></a></div>
    <div className="research-tabs">{[['results','2026 Results'],['methods','Methodology'],['materials','Materials']].map(([id,title])=><a href={'#'+id} key={id} aria-current={tab===id?'page':undefined}>{title}</a>)}</div>
    <a className="maplink" href="#results/map">System map <ArrowDown size={16}/></a></nav></header>
    <main>{tab==='results'?<Results/>:<Reading key={tab} methods={tab==='methods'} scenario={messages[+arg]?+arg:0}/>}</main>
    <footer><a href="/projects/alias"><ArrowLeft size={16}/> ALIAS project</a><span>Wendy Tang &amp; Ryan Lee · 2026</span><a href={'#'+tab} onClick={()=>window.scrollTo(0,0)}>Back to top ↑</a></footer>
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
