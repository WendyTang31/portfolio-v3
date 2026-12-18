import { useState } from 'react'
import { C } from './records.json'
import './study.css'

export const styleLabels = ['Frustration','Apology','Happiness','Pay attention','Going now','Thank you','Yielding','Emergency']
const categories = ['Abstract Geometry','Iconography','Representative Imagery','Text']
const shortNames = ['Abstract','Iconography','Imagery','Text']
const measures = ['Clarity','Visual stimulation']
const original = '/projects/ALIAS/test-2-graphics.png'
// The response sheet and the presentation use different scenario orders.
const order = [1,7,0,4,2,3,5,6]
const labels = order.map(i=>styleLabels[i])
const average = (values:number[])=>values.reduce((a,b)=>a+b,0)/values.length
// Mid-fellowship figures, n=6. Each row contains four clarity means
// followed by four visual stimulation means in the same option order.
const deck = [
  [2.8,2.5,3.8,2.5, 2.5,3.2,3.5,2.0],
  [3.0,4.2,2.5,3.5, 3.0,4.0,2.8,2.7],
  [3.3,3.0,4.0,2.3, 3.8,3.5,3.3,2.0],
  [2.2,3.5,3.0,2.3, 2.0,3.0,3.7,2.0],
  [2.8,3.7,4.2,2.0, 3.3,4.2,3.5,2.0],
  [2.7,4.5,3.8,3.2, 2.5,4.2,3.5,2.5],
  [2.0,3.0,3.8,3.3, 2.5,3.2,3.3,2.3],
  [1.8,3.3,2.8,3.3, 2.0,2.8,3.3,2.5]
]
const archive = order.map(i=>Array.from({length:8},(_,j)=>average(C.map(r=>r.answers[i].ratings[j]))))
const deckMeans = [[2.6,2.7],[3.5,3.5],[3.5,3.4],[2.8,2.3]]
const archiveMeans = categories.map((_,i)=>[0,4].map(d=>average(archive.map(row=>row[i+d]))))

function pointsFor(rows:number[][]){
  return rows.flatMap((row,m)=>categories.map((_,c)=>({
    m,c,id:m*4+c,values:[row[c],row[c+4]]
  })))
}
type Point = ReturnType<typeof pointsFor>[number]
function pearson(points:Point[]){
  const x=average(points.map(p=>p.values[0]))
  const y=average(points.map(p=>p.values[1]))
  let xx=0, yy=0, xy=0
  for(const {values:[a,b]} of points){
    xx+=(a-x)**2
    yy+=(b-y)**2
    xy+=(a-x)*(b-y)
  }
  return xy/Math.sqrt(xx*yy)
}

// Each viewport isolates one original symbol, without its printed option label.
const windows = [
  [[985,559,178,175],[1238,559,108,175],[1414,559,201,175]],
  [[982,849,185,178],[1185,830,207,181],[1416,820,196,198]],
  [[69,857,185,161],[284,851,168,169],[520,844,187,185]],
  [[973,301,166,162],[1215,279,124,207],[1375,342,216,104]],
  [[980,48,181,156],[1210,67,151,152],[1414,49,201,174]],
  [[82,602,176,76],[274,560,221,156],[595,560,45,150]],
  [[85,322,180,128],[308,306,177,168],[524,306,206,158]],
  [[88,75,160,112],[292,55,185,167],[552,49,177,161]]
]
function Signal({m,c}:{m:number,c:number}){
  if(c===3) return <span className="wordmark" aria-hidden="true">{m===0?'Apologize':labels[m]}</span>
  // The top of the sign is cropped in the original composite.
  if(m===5 && c===1) return <svg aria-hidden="true" viewBox="0 0 48 44">
    <path d="M22.3 4 Q24 1 25.7 4 L45.3 38 Q47 41 43.5 41 H4.5 Q1 41 2.7 38 Z" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round"/>
    <path d="M24 15V27" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round"/><circle cx="24" cy="34" r="2.4"/>
  </svg>
  const [x,y,w,h]=windows[m][c]
  return <svg aria-hidden="true" viewBox={`0 0 ${w} ${h}`}>
    <svg width={w} height={h} overflow="hidden">
      <image href={original} width="1876" height="1160" x={-x} y={-y}/>
    </svg>
  </svg>
}
function Stimuli(){
  return <>
    <p>We asked people to rate each design twice. We kept the message the same and changed how the car expressed it.</p>
    <div className="measure-pair">
      <div><h4>Clarity</h4><p>How effectively does this design communicate the intended message?</p></div>
      <div><h4>Visual stimulation</h4><p>How visually stimulating does this design feel?</p></div>
    </div>
    <figure className="stimuli">
      <table aria-label="Eight messages in four visual styles">
        <thead><tr><th scope="col">Message</th>{categories.map((s,c)=>
          <th key={s} scope="col"><b>0{c+1}</b>{s}{c===1&&<span>(Traffic Sign)</span>}{c===2&&<span>(Emoji)</span>}</th>)}</tr></thead>
        <tbody>{labels.map((name,m)=><tr key={name}>
          <th scope="row">{name}</th>
          {categories.map((style,c)=><td key={style}><Signal m={m} c={c}/></td>)}
        </tr>)}</tbody>
      </table>
      <figcaption>8 messages × 4 visual styles · 32 designs <a href={original} target="_blank" rel="noreferrer">Open original survey graphics ↗</a></figcaption>
    </figure>
  </>
}

type ChartProps={points:Point[],max:number,active:number,select:(id:number)=>void}
function dataLabel(p:Point){
  return labels[p.m]+' · '+categories[p.c]+', clarity '+p.values[0].toFixed(1)+', visual stimulation '+p.values[1].toFixed(1)
}
function RatingPlot({points,max,active,select,metric}:ChartProps & {metric:number}){
  return <div className="ratings">
    <div className="plot-heading"><h4>{measures[metric]}</h4><span>Highest in each scenario</span></div>
    <div className="rating-field">
      {labels.map((label,m)=>{
        const series=points.slice(m*4,m*4+4)
        const best=Math.max(...series.map(p=>p.values[metric]))
        return <div className="rating-column" key={label}>
          {Array.from({length:max},(_,i)=><div className="rating-rule" style={{bottom:100*i/(max-1)+'%'}} key={i}><span>{i+1}</span></div>)}
          {series.map(p=>{
            const v=p.values[metric]
            return <button key={p.id} className="score" data-cat={p.c} data-best={v===best} aria-pressed={active===p.id}
              style={{bottom:100*(v-1)/(max-1)+'%'}} onClick={()=>select(p.id)}
              aria-label={dataLabel(p)} title={dataLabel(p)}>
              <span><Signal m={m} c={p.c}/></span><b>{v.toFixed(1)}</b>
            </button>
          })}
          <div className="scenario-name">{label}</div>
        </div>
      })}
    </div>
  </div>
}

function CategoryPlot({means,max}:{means:number[][],max:number}){
  const y=(v:number)=>265-220*(v-1)/(max-1)
  // Keep labels apart when two means tie, without changing either endpoint.
  function labelYs(side:number){
    const ys=means.map(row=>y(row[side]))
    const sorted=ys.map((_,i)=>i).sort((a,b)=>ys[a]-ys[b])
    sorted.forEach((id,i)=>{if(i) ys[id]=Math.max(ys[id],ys[sorted[i-1]]+28)})
    const offset=average(ys)-average(means.map(row=>y(row[side])))
    return ys.map(v=>v-offset)
  }
  const left=labelYs(0),right=labelYs(1)
  return <div>
    <h4>Style averages</h4>
    <svg className="slope" viewBox="0 0 380 300" role="img" aria-label={means.map(([a,b],i)=>categories[i]+' '+a.toFixed(1)+' clarity, '+b.toFixed(1)+' stimulation').join('. ')}>
      <text x="94" y="19">Clarity</text><text x="286" y="19">Stimulation</text>
      {[94,286].map(x=><path key={x} d={`M${x} 45v220`} stroke="#969baa"/>)}
      {Array.from({length:max},(_,i)=><g key={i} transform={`translate(0 ${y(i+1)})`}>
        <path d="M90 0h8 M282 0h8" stroke="#969baa"/>
        <text x="190" y="4" className="tick">{i+1}</text>
      </g>)}
      {means.map(([a,b],i)=><g key={i} data-cat={i}>
        <path d={`M94 ${y(a)} L286 ${y(b)}`} stroke="var(--dot)" strokeWidth="2.5"/>
        <path d={`M76 ${left[i]}L94 ${y(a)} M286 ${y(b)}L304 ${right[i]}`} stroke="var(--dot)" fill="none"/>
        {[[60,left[i],a],[320,right[i],b]].map(([x,v,score])=>
          <g key={x} transform={`translate(${x} ${v})`}>
            <circle r="12" fill="var(--tint)" stroke="var(--dot)"/>
            <text y="4" fontSize="11">0{i+1}</text>
            <text y="5" x={x<190?-33:33}>{score.toFixed(1)}</text>
          </g>)}
      </g>)}
    </svg>
  </div>
}

function Scatter({points,max,active,select}:ChartProps){
  const pos=(v:number)=>(v-1)*100/(max-1)+'%'
  return <div><h4>Individual designs</h4>
    <div className="scatter">
      <span className="y-name">Visual stimulation ↑</span>
      <span className="x-name">Clarity →</span>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 100L100 0" vectorEffect="non-scaling-stroke" stroke="#858a99" strokeDasharray="5 4"/>
      </svg>
      {Array.from({length:max},(_,i)=><div key={i}>
        <span className="scatter-x" style={{left:pos(i+1)}}><b>{i+1}</b></span>
        <span className="scatter-y" style={{bottom:pos(i+1)}}><b>{i+1}</b></span>
      </div>)}
      {points.map(p=><button key={p.id} data-cat={p.c} aria-pressed={active===p.id}
        aria-label={dataLabel(p)} title={dataLabel(p)} onClick={()=>select(p.id)}
        style={{left:pos(p.values[0]),bottom:pos(p.values[1])}}/>)}
    </div>
  </div>
}

export function StyleStudy(){
  const [version,setVersion]=useState(0)
  const [active,select]=useState(-1)
  const points=pointsFor(version?archive:deck)
  const max=version?4:5
  const props={points,max,active,select}
  const selected=points[active]??points[21]
  const r=pearson(points)
  return <div className="style-study">
    <Stimuli/>
    <div className="study-heading" id="style-results">
      <h3>Results</h3>
      <div className="switch" role="group" aria-label="Style survey data">
        {['Presentation · 6','All returns · 9'].map((name,i)=><button key={i} aria-pressed={version===i} onClick={()=>setVersion(i)}>{name}</button>)}
      </div>
    </div>
    <small>{version?'Nine responses · mean recorded ratings on a 1–4 scale.':'Six participants · mean ratings on the presentation’s 1–5 scale.'} <a href="#methods/analysis">Calculation notes ↗</a></small>
    <div className="style-key">{shortNames.map((s,i)=><span key={s} data-cat={i}><b>0{i+1}</b>{s}</span>)}</div>
    <RatingPlot {...props} metric={0}/>
    <p>{version?'The paired hands were clearest for “Thank you” and the smile for happiness. Text scored highest for yielding, emergency and apology.':'The warning sign was the clearest signal in the study (4.5). For emotions, faces led the way. The sad face scored 3.8 for an apology, compared with 2.8 for a teardrop.'}</p>
    <RatingPlot {...props} metric={1}/>
    <p>{version?'The warning sign drew the highest stimulation rating. For yielding, the gesture felt more stimulating than the word, yet the word was clearer.':'The jumping figure and the warning sign tied for the highest stimulation rating (4.2). For happiness, the smile was clearer than the jumping figure and felt less stimulating.'}</p>
    <h3 id="style-comparison">Clarity × visual stimulation</h3>
    <p>Does a more striking signal also feel easier to understand?</p>
    <div className="style-analysis">
      <div className="style-key">{shortNames.map((s,i)=><span key={s} data-cat={i}><b>0{i+1}</b>{s}</span>)}</div>
      <div className="style-charts">
        <CategoryPlot means={version?archiveMeans:deckMeans} max={max}/>
        <Scatter {...props} active={selected.id}/>
      </div>
      <small>Each dot represents one design. The dashed line marks equal ratings. Select a dot or a symbol in the plots above to compare its scores.</small>
      <div className="point-info" aria-live="polite">
        <div className="selected-art"><Signal m={selected.m} c={selected.c}/></div>
        <div><span>{categories[selected.c]}</span><strong>{labels[selected.m]}</strong></div>
        {measures.map((name,i)=><div key={name}><span>{name}</span><strong>{selected.values[i].toFixed(1)}</strong></div>)}
      </div>
    </div>
    <div className="correlation">
      <div><span>Pearson correlation</span><strong>r ≈ {r>0?'+':''}{r.toFixed(2)}</strong><span>32 paired design means · {version?9:6} people</span></div>
      <div><h4>Clearer signals tended to feel more stimulating.</h4>
        <p>For “Pay attention,” the warning sign scored high on both measures. For “Yielding,” the word was clearer than the gesture and felt less stimulating. That gave us a design direction for ALIAS. Keep the shape recognizable and use movement sparingly.</p>
      </div>
    </div>
    <small>{version?'Calculated from unrounded response means.':'Calculated from the rounded means shown in the two presentation charts.'} The same people rated multiple designs. These ratings describe perceived stimulation and cannot establish driver distraction or causation.</small>
  </div>
}
