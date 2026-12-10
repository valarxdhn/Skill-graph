"use client";

import Link from "next/link";
import Form from "next/form";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, RotateCcw, Compass, BookOpen, Network, Pencil, TrendingUp } from "lucide-react";
import styles from "./welcome.module.css";

const concepts = [
  ["Binary search","Halve a sorted search interval after each comparison.",50,50],
  ["Arrays","Indexed positions give binary search direct access to the midpoint.",22,19],
  ["Recursion","A smaller search interval can become the next recursive call.",77,19],
  ["Stacks","A stack keeps the most recent unfinished call on top.",78,80],
  ["Sorting","An ordering relation lets binary search rule out half the list.",22,80]
];
const edges=[[0,1],[0,2],[0,4],[2,3],[1,4]];
const subjects=[["Algorithms",0],["Data structures",3],["Programming",2]];
const topics=[...concepts.map(([name])=>name),"JavaScript closures","Python functions","Graph traversal","SQL joins","Operating systems"];
const lesson=topic=>"/learn?start=1&topic="+encodeURIComponent(topic);

function TopicSearch(){
  const [query,setQuery]=useState("");
  const field=useRef(null);
  const matches=topics.filter(t=>t.toLowerCase().includes(query.trim().toLowerCase())).slice(0,3);
  return <Form action="/learn" className={styles.search}>
    <input type="hidden" name="start" value="1"/>
    <label htmlFor="atlas-topic">What do you want to learn today?</label>
    <div className={styles.entry}><input id="atlas-topic" ref={field} name="topic" type="search" placeholder="Enter any learning topic" value={query} required pattern=".*\S.*" onChange={e=>setQuery(e.target.value)}/>
      <button className={styles.cta}>Start learning <ArrowRight size={16}/></button></div>
    <div className={styles.suggestions} aria-label="Suggested topics">{matches.map(topic=><button key={topic} type="button" onClick={()=>{setQuery(topic);field.current.focus()}}>{topic}</button>)}</div>
  </Form>;
}

export function ConceptAtlas(){
  const [selected,select]=useState(0);
  const [name,description]=concepts[selected];
  const neighbors=edges.filter(e=>e.includes(selected)).map(([a,b])=>a===selected?b:a);
  return <><section className={styles.hero}>
    <div className={styles.intro}><p className={styles.kicker}>SkillGraph / Concept atlas</p><h1>Knowledge<br/>takes <em>shape.</em></h1>
      <TopicSearch/><a href="#explore">Explore concepts ↓</a></div>
    <figure className={styles.figure}><div className={styles.map} role="group" aria-label="Explore connected concepts">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{edges.map(([a,b])=><line key={a+"-"+b} x1={concepts[a][2]} y1={concepts[a][3]} x2={concepts[b][2]} y2={concepts[b][3]} data-lit={a===selected||b===selected}/>)}</svg>
      {concepts.map(([title,,x,y],i)=><button key={title} style={{left:x+"%",top:y+"%"}} aria-pressed={i===selected} data-linked={neighbors.includes(i)} onClick={()=>select(i)}>{title}</button>)}
    </div><figcaption aria-live="polite"><strong>{name}</strong><span>{description}</span><small>Connected to {neighbors.map(i=>concepts[i][0]).join(", ")}</small></figcaption></figure>
    </section><section id="explore" className={styles.explore}><div><p className={styles.kicker}>Explore concepts</p><h2>Pick a <em>thread.</em></h2>
      <div className={styles.choices}>{subjects.map(([title,i])=><button key={title} aria-pressed={selected===i} onClick={()=>select(i)}>{title}</button>)}</div></div>
      <div className={styles.feature} aria-live="polite"><h3>{name}</h3><p>{description}</p><Link href={lesson(name)}>Study {name.toLowerCase()} ↗</Link></div></section></>;
}

const steps=[
  ["Discover","Find a question worth exploring.","Browse related concepts and their prerequisites in the catalogue.","/explore",Compass],
  ["Learn","Build an explanation from sources.","Choose a topic, level, and learning objective in your tutor session.","/learn",BookOpen],
  ["Visualize","Study a concept in motion.","Open a lesson’s visual workspace to inspect individual steps.","/learn?start=1",Network],
  ["Practise","Check what you can apply.","Choose an assessment to test a skill and review your answers.","/explore?assess=1",Pencil],
  ["Improve","Review your progress.","Use your assessment history to choose your next review topic.","/analytics",TrendingUp]
];
export function Journey(){
  const list=useRef(null), [stage,setStage]=useState(0);
  useEffect(() => {
    const cards = Array.from(list.current.children);
    let observer;
    function observeStages() {
      observer?.disconnect();
      const inset = Math.floor(window.innerHeight * .47);
      observer = new IntersectionObserver(entries => {
        const active = entries.find(entry => entry.isIntersecting);
        if (active) setStage(cards.indexOf(active.target));
      }, { rootMargin: `-${inset}px 0px -${inset}px 0px` });
      cards.forEach(card => observer.observe(card));
    }
    observeStages();
    window.addEventListener("resize", observeStages);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", observeStages);
    };
  }, []);
  const Icon=steps[stage][4];
  return <section className={styles.journey}><div className={styles.journeyHead}><h2>Your learning <em>sequence.</em></h2>
    <div className={styles.stage} aria-hidden="true"><div key={stage}><Icon/> {steps[stage][0]}</div><span><i style={{transform:"scaleX("+((stage+1)/5)+")"}}/></span></div></div>
    <ol ref={list}>{steps.map(([title,desc,detail,href,Icon],i)=><li key={title} aria-current={stage===i?"step":undefined}>
      <details><summary><Icon aria-hidden="true"/><span>{title}<small>{desc}</small></span></summary><p>{detail}</p><Link href={href}>Open {title.toLowerCase()} ↗</Link></details></li>)}</ol></section>;
}
const values=[2,5,8,12,16,23,38];
function BinarySearch(){
  const [target,setTarget]=useState(23), [step,setStep]=useState(0);
  let low=0,high=values.length-1,mid;
  for(let i=0;i<=step;i++){
    mid=Math.floor((low+high)/2);
    if(i===step || values[mid]===target) break;
    if(values[mid]<target)low=mid+1;else high=mid-1;
  }
  const hit=values[mid]===target;
  return <div className={styles.instrument}><label>Find a number <select value={target} onChange={e=>{setTarget(Number(e.target.value));setStep(0)}}>{values.map(n=><option key={n}>{n}</option>)}</select></label>
      <div className={styles.cells} aria-hidden="true">{values.map((n,i)=><span key={n} data-state={i===mid?"middle":i<low||i>high?"discarded":"available"}>{n}</span>)}</div>
      <p aria-live="polite">Step {step+1} · {hit?`Found ${target} at position ${mid+1}.`:`${values[mid]} is ${values[mid]<target?"less":"greater"} than ${target}. Keep the ${values[mid]<target?"right":"left"} half.`}</p>
      <button className={styles.cta} onClick={()=>setStep(hit?0:step+1)}>{hit?"Replay search":"Next comparison"} {hit?<RotateCcw size={16}/>:<ArrowRight size={16}/>}</button>
    </div>;
}

const samples={
  "Binary search":[
    ["Compare the middle of a sorted list with your target.","Why start in the middle?","One comparison can eliminate roughly half the list."],
    ["Keep a lower and an upper bound around every possible match.","Why move past the midpoint?","When it differs from the target, that position is ruled out too."],
    ["Maintain the invariant that any matching item remains inside the current interval.","What happens with duplicates?","An exact-match search can return any match. To find the first, keep searching left after a match."]
  ],
  "Recursion":[
    ["A recursive function calls itself on a smaller problem until a base case answers directly.","What stops the calls?","A reachable base case returns without making another call."],
    ["Each unfinished call retains the information it needs after its child returns.","Which call finishes first?","In a single chain, the deepest base-case call returns first."],
    ["A decreasing nonnegative integer measure can prove that a chain of calls terminates.","Does termination imply low memory use?","No. The maximum number of unfinished calls also matters for stack usage."]
  ],
  "Stacks":[
    ["Push adds to the top. Pop removes the item most recently added.","Push A, then B. What pops first?","B is the last item added."],
    ["A delimiter checker pushes opening brackets and matches closing brackets against the top.","Why does ([)] fail?","The closing parenthesis meets an opening square bracket on the top."],
    ["A monotonic stack discards candidates that can no longer answer future queries.","How can a nested pop loop be linear overall?","When each element is pushed once and popped at most once, total stack operations grow linearly."]
  ]
};
export function TutorPreview(){
  const [topic,setTopic]=useState("Binary search"),[level,setLevel]=useState(0);
  const [explanation,question,answer]=samples[topic][level];
  return <section id="preview" className={styles.preview}><div><p className={styles.kicker}>AI Tutor / Guided sample</p><h2>Try a <em>lesson.</em></h2><p>Explore an authored example here. Open the AI Tutor to generate a source-grounded lesson on your topic.</p><Link href={lesson(topic)}>Explore {topic.toLowerCase()} in AI Tutor ↗</Link></div>
    <div className={styles.demo}><div className={styles.instrument}><label>Preview topic<select value={topic} onChange={e=>setTopic(e.target.value)}>{Object.keys(samples).map(t=><option key={t}>{t}</option>)}</select></label>
      <label>Preview level<select value={level} onChange={e=>setLevel(Number(e.target.value))}>{["Beginner","Intermediate","Advanced"].map((l,i)=><option value={i} key={l}>{l}</option>)}</select></label>
      <p aria-live="polite">{explanation}</p><details key={topic+level}><summary>{question}</summary><p>{answer}</p></details></div>
      {topic==="Binary search"&&<BinarySearch/>}</div></section>;
}
