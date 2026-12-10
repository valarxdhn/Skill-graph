import { resolveAvatar } from "../../lib/avatars.js";

const ink = "#392e29", cream = "#fbf5ec", rust = "#c77b5a", cocoa = "#79503d", peach = "#e5ad83";
const people = {
  robin: ["#af7451", "#385f59", "M16 31q-4-20 14-21 22-3 20 18-10 1-14-9-6 10-20 12"],
  nia: ["#82503b", "#bc714d", "M12 43V28Q11 9 30 9q23-3 22 22v12l-8-5-1-15q-12 2-17-5-3 9-8 12v13z"],
  theo: ["#efb894", "#555e7c", "M15 28q-4-8 3-11-1-7 8-7 7-7 12-2 10-3 11 6 7 6 0 15l-5-8q-11 5-25 1z"],
  ari: ["#cb9774", "#94617a", "M14 28q1-18 18-18 16 0 18 18z"],
};
function Portrait({ id }) {
  const [skin, shirt, hair] = people[id];
  return <>
    <path d="M5 68q2-20 22-23h10q20 3 22 23" fill={shirt}/>
    <path d="M27 39h10v9q-5 6-10 0z" fill={skin}/>
    <ellipse cx="32" cy="29" rx="15" ry="17" fill={skin}/>
    <path d={hair} fill={id==="ari" ? cocoa : ink}/>
    {id==="ari" && <path d="M15 25h35v5H15z" fill={rust}/>}
    <g fill={ink}><circle cx="26" cy="31" r="1.45"/><circle cx="38" cy="31" r="1.45"/></g>
    <path d="M28 37q4 4 8 0" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round"/>
    {id==="theo" && <g fill="none" stroke={ink} strokeWidth="1.4"><circle cx="26" cy="31" r="4.6"/><circle cx="38" cy="31" r="4.6"/><path d="M31 31h2"/></g>}
    <path d="m22 47 10 8 10-8" fill="none" stroke={cream} strokeWidth="2"/>
  </>;
}
const art = {
  fox: <><path fill={rust} d="m9 11 16 11h14l16-11-4 28-19 16-19-16z"/><path fill={cream} d="m13 34 19 9 19-9-19 19z"/><path fill={ink} d="m28 42 8 0-4 5z"/><circle cx="23" cy="31" r="2"/><circle cx="41" cy="31" r="2"/></>,
  plant: <><path fill={cocoa} d="M20 39h24l-4 17H24z"/><path stroke={cocoa} strokeWidth="3" d="M32 40V22"/><path fill="#547968" d="M32 31Q12 33 12 15q18 0 20 16m0-7Q33 7 51 8q-2 17-19 16"/></>,
  dunes: <><circle cx="43" cy="18" r="9" fill={rust}/><path fill={peach} d="M0 36Q22 17 43 34l21-8v38H0z"/><path fill={cocoa} d="M0 51q18-18 36-7 14 8 28-4v24H0z"/></>,
  orbit: <><circle cx="32" cy="32" r="14" fill={rust}/><ellipse cx="32" cy="32" rx="28" ry="9" transform="rotate(-32 32 32)" fill="none" stroke={cocoa} strokeWidth="3"/><circle cx="51" cy="16" r="5" fill={peach}/></>,
  sun: <><path d="M15 38a17 17 0 0 1 34 0" fill={rust}/><path d="M9 40h46m-38 6h30" stroke={cocoa} strokeWidth="3" strokeLinecap="round"/></>,
  peak: <><path fill={cocoa} d="m7 47 23-33 27 33z"/><path fill={peach} d="m30 14 10 13-8-3-6 4-3-4z"/></>,
};
export default function StudentAvatar({ id, size=32 }) {
  const selected=resolveAvatar(id);
  return <svg data-avatar={selected} aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 64 64" style={{borderRadius:"50%",flexShrink:0,maxWidth:"100%",maxHeight:"100%"}}>
    <rect width="64" height="64" fill={Object.hasOwn(people,selected) ? "#f3d6bc" : cream}/>
    {Object.hasOwn(people,selected) ? <Portrait id={selected}/> : art[selected]}
  </svg>;
}
