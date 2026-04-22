import { useState, useEffect, useRef } from "react";

const FontLink = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;1,400&family=Courier+Prime&family=DM+Sans:wght@400;500&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #F5F2ED; --surface: #EDEAE4; --border: #C8C4BC;
      --ink: #1A1816; --muted: #6B6560; --error: #8B2020;
      --font-display: 'Playfair Display', Georgia, serif;
      --font-mono: 'Courier Prime', 'Courier New', monospace;
      --font-ui: 'DM Sans', sans-serif;
    }
    html, body { background: var(--bg); }
    @keyframes slideUp { from { transform:translateY(16px); opacity:0; } to { transform:translateY(0); opacity:1; } }
    @keyframes fadeIn  { from { opacity:0; } to { opacity:1; } }
    @keyframes sheetUp { from { transform:translateY(100%); } to { transform:translateY(0); } }
    @keyframes shake   { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-6px)} 75%{transform:translateX(6px)} }
    select { -webkit-appearance: none; appearance: none; }
  `}</style>
);

const US_TZ = [
  { label:"Eastern",  abbr:"ET",  tz:"America/New_York" },
  { label:"Central",  abbr:"CT",  tz:"America/Chicago" },
  { label:"Mountain", abbr:"MT",  tz:"America/Denver" },
  { label:"Pacific",  abbr:"PT",  tz:"America/Los_Angeles" },
  { label:"Alaska",   abbr:"AKT", tz:"America/Anchorage" },
  { label:"Hawaii",   abbr:"HST", tz:"Pacific/Honolulu" },
];
const IST_TZ = "Asia/Kolkata";
const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

function convertFull(h, m, dayName, srcTZ, dstTZ) {
  const nowUtc = Date.now();
  let candidateMs = null;
  for (let offset = 0; offset < 7; offset++) {
    const tryMs = nowUtc + offset * 86400000;
    const wd = new Intl.DateTimeFormat("en-US", { timeZone:srcTZ, weekday:"short" }).format(tryMs);
    if (wd === dayName) {
      const dateParts = new Intl.DateTimeFormat("en-US", {
        timeZone:srcTZ, year:"numeric", month:"numeric", day:"numeric",
      }).formatToParts(tryMs);
      const yr = dateParts.find(p=>p.type==="year")?.value;
      const mo = dateParts.find(p=>p.type==="month")?.value;
      const dy = dateParts.find(p=>p.type==="day")?.value;
      const probe = new Date(`${yr}-${String(mo).padStart(2,"0")}-${String(dy).padStart(2,"0")}T${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:00Z`);
      const fmtd = new Intl.DateTimeFormat("en-US", {
        timeZone:srcTZ, year:"numeric", month:"2-digit", day:"2-digit",
        hour:"2-digit", minute:"2-digit", second:"2-digit", hour12:false,
      }).format(probe);
      const [,timePart] = fmtd.split(", ");
      const [fh, fm] = timePart.split(":");
      const diffMs = ((h*60+m) - (parseInt(fh)*60+parseInt(fm))) * 60000;
      candidateMs = probe.getTime() + diffMs;
      break;
    }
  }
  if (candidateMs === null) candidateMs = nowUtc;
  const time12 = new Intl.DateTimeFormat("en-US", { timeZone:dstTZ, hour:"2-digit", minute:"2-digit", hour12:true }).format(candidateMs);
  const dayOut  = new Intl.DateTimeFormat("en-US", { timeZone:dstTZ, weekday:"short" }).format(candidateMs);
  return { time12, day: dayOut };
}

function to12(h, m) {
  const p = h >= 12 ? "PM" : "AM";
  return `${String(h%12||12).padStart(2,"0")}:${String(m).padStart(2,"0")} ${p}`;
}
function parse12(str) {
  if (!str) return null;
  const match = str.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!match) return null;
  let h = parseInt(match[1]);
  const mn = parseInt(match[2]);
  if (match[3].toUpperCase()==="PM" && h!==12) h+=12;
  if (match[3].toUpperCase()==="AM" && h===12) h=0;
  return { h, mn };
}
function fmt24to12(str) {
  if (!str) return "";
  const [h,m] = str.split(":").map(Number);
  return to12(h,m);
}
function nowIn(tz) { return new Date(new Date().toLocaleString("en-US",{timeZone:tz})); }
function uid() { return Math.random().toString(36).slice(2,9); }
function istToUS(t,d,tz){ const p=parse12(t); if(!p) return {time12:"--:-- --",day:"---"}; return convertFull(p.h,p.mn,d,IST_TZ,tz); }
function usToIST(t,d,tz){ const p=parse12(t); if(!p) return {time12:"--:-- --",day:"---"}; return convertFull(p.h,p.mn,d,tz,IST_TZ); }

function DayPicker({ value, onChange }) {
  return (
    <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
      {DAYS.map(d=>(
        <button key={d} onClick={()=>onChange(d)} style={{
          fontFamily:"var(--font-ui)", fontSize:11, padding:"8px 0",
          border:"1px solid", width:40, textAlign:"center",
          borderColor: value===d?"var(--ink)":"var(--border)",
          background:  value===d?"var(--ink)":"var(--bg)",
          color:       value===d?"var(--bg)":"var(--muted)",
          cursor:"pointer", transition:"all 0.1s", touchAction:"manipulation",
        }}>{d}</button>
      ))}
    </div>
  );
}

function TimeInput({ value, onChange }) {
  const parsed = parse12(value||"07:00 AM")||{h:7,mn:0};
  const period = parsed.h>=12?"PM":"AM";
  const h12 = parsed.h%12||12;
  function emit(h24,m){ onChange(to12(h24,m)); }
  function stepH(dir){ let h=parsed.h+dir; if(h>23)h=0; if(h<0)h=23; emit(h,parsed.mn); }
  function stepM(dir){ let m=parsed.mn+dir*15; if(m>=60)m=0; if(m<0)m=45; emit(parsed.h,m); }
  const Btn=({label,fn})=>(
    <button onClick={fn} style={{ display:"block", width:"100%", background:"none", border:"none", cursor:"pointer", color:"var(--muted)", fontSize:18, padding:"6px 0", touchAction:"manipulation", lineHeight:1 }}>{label}</button>
  );
  return (
    <div style={{ display:"inline-flex", alignItems:"center", border:"1px solid var(--border)", background:"var(--surface)", padding:"4px 12px", gap:2 }}>
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", minWidth:36 }}>
        <Btn label="▲" fn={()=>stepH(1)}/><span style={{ fontFamily:"var(--font-mono)", fontSize:28, color:"var(--ink)", lineHeight:1, padding:"2px 0" }}>{String(h12).padStart(2,"0")}</span><Btn label="▼" fn={()=>stepH(-1)}/>
      </div>
      <span style={{ fontFamily:"var(--font-mono)", fontSize:24, color:"var(--muted)", padding:"0 2px" }}>:</span>
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", minWidth:36 }}>
        <Btn label="▲" fn={()=>stepM(1)}/><span style={{ fontFamily:"var(--font-mono)", fontSize:28, color:"var(--ink)", lineHeight:1, padding:"2px 0" }}>{String(parsed.mn).padStart(2,"0")}</span><Btn label="▼" fn={()=>stepM(-1)}/>
      </div>
      <button onClick={()=>emit(parsed.h>=12?parsed.h-12:parsed.h+12,parsed.mn)}
        style={{ marginLeft:8, fontFamily:"var(--font-ui)", fontSize:13, fontWeight:500, color:"var(--ink)", border:"1px solid var(--border)", background:"var(--bg)", cursor:"pointer", padding:"7px 10px", touchAction:"manipulation" }}>
        {period}
      </button>
    </div>
  );
}

function SessionRow({ session, tzObj }) {
  const ist12 = fmt24to12(session.istTime);
  const day   = session.istDay||"Mon";
  const us    = ist12?istToUS(ist12,day,tzObj.tz):null;
  return (
    <div style={{ display:"flex", alignItems:"baseline", gap:5, marginTop:6, flexWrap:"wrap" }}>
      <span style={{ fontFamily:"var(--font-mono)", fontSize:13, color:"var(--ink)" }}>{ist12}</span>
      <span style={{ fontFamily:"var(--font-ui)", fontSize:10, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.07em" }}>IST {day}</span>
      <span style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"var(--muted)" }}>↔</span>
      <span style={{ fontFamily:"var(--font-mono)", fontSize:13, color:"var(--ink)" }}>{us?.time12}</span>
      <span style={{ fontFamily:"var(--font-ui)", fontSize:10, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.07em" }}>{tzObj.abbr} {us?.day}</span>
    </div>
  );
}

function StudentCard({ student, onTap, onEdit }) {
  const tzObj = US_TZ.find(t=>t.tz===student.timezone)||US_TZ[0];
  return (
    <div onClick={()=>onTap(student)}
      style={{ padding:"16px 20px", borderBottom:"1px solid var(--border)", cursor:"pointer", background:"var(--bg)", transition:"background 0.12s", animation:"slideUp 0.2s ease both" }}
      onMouseEnter={e=>e.currentTarget.style.background="var(--surface)"}
      onMouseLeave={e=>e.currentTarget.style.background="var(--bg)"}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span style={{ fontFamily:"var(--font-display)", fontWeight:600, fontSize:17, color:"var(--ink)" }}>{student.name}</span>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ fontFamily:"var(--font-ui)", fontSize:10, color:"var(--muted)", letterSpacing:"0.1em", textTransform:"uppercase" }}>{tzObj.abbr}</span>
          <button onClick={e=>{e.stopPropagation();onEdit(student);}}
            style={{ background:"none", border:"none", cursor:"pointer", color:"var(--muted)", fontSize:16, padding:"4px 6px", touchAction:"manipulation" }}>···</button>
        </div>
      </div>
      <div style={{ marginTop:2 }}>
        {student.sessions?.length>0
          ? student.sessions.map((s,i)=><SessionRow key={i} session={s} tzObj={tzObj}/>)
          : <span style={{ fontFamily:"var(--font-ui)", fontSize:12, color:"var(--muted)" }}>No sessions yet</span>}
      </div>
    </div>
  );
}

function ConverterScreen({ student, students, onBack }) {
  const tzObj = US_TZ.find(t=>t.tz===student.timezone)||US_TZ[0];
  const [istTime,setIstTime] = useState("08:00 AM");
  const [istDay, setIstDay]  = useState("Mon");
  const [usTime, setUsTime]  = useState("");
  const [usDay,  setUsDay]   = useState("");
  function fromIST(time,day){ setIstTime(time);setIstDay(day); const r=istToUS(time,day,student.timezone); setUsTime(r.time12);setUsDay(r.day); }
  function fromUS(time,day){  setUsTime(time); setUsDay(day);  const r=usToIST(time,day,student.timezone); setIstTime(r.time12);setIstDay(r.day); }
  useEffect(()=>{ fromIST("08:00 AM","Mon"); },[]);
  return (
    <div style={{ fontFamily:"var(--font-ui)", background:"var(--bg)", minHeight:"100vh", maxWidth:480, margin:"0 auto" }}>
      <div style={{ padding:"20px 20px 14px", borderBottom:"1px solid var(--border)", display:"flex", alignItems:"center", gap:14 }}>
        <button onClick={onBack} style={{ background:"none", border:"none", cursor:"pointer", fontFamily:"var(--font-ui)", fontSize:14, color:"var(--muted)", padding:0, touchAction:"manipulation" }}>← back</button>
        <div>
          <div style={{ fontFamily:"var(--font-display)", fontWeight:600, fontSize:18, color:"var(--ink)" }}>{student.name}</div>
          <div style={{ fontFamily:"var(--font-ui)", fontSize:10, color:"var(--muted)", letterSpacing:"0.1em", textTransform:"uppercase", marginTop:2 }}>{tzObj.label} · {tzObj.abbr}</div>
        </div>
      </div>
      <div style={{ padding:"24px 20px 0" }}>
        <div style={{ fontFamily:"var(--font-ui)", fontSize:10, color:"var(--muted)", letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:10 }}>IST</div>
        <div style={{ marginBottom:12 }}><DayPicker value={istDay} onChange={d=>fromIST(istTime,d)}/></div>
        <TimeInput value={istTime} onChange={t=>fromIST(t,istDay)}/>
        <div style={{ marginTop:16, paddingTop:14, borderTop:"1px solid var(--border)", display:"flex", alignItems:"baseline", gap:8 }}>
          <span style={{ fontFamily:"var(--font-mono)", fontSize:26, color:"var(--ink)" }}>{usTime||"--:-- --"}</span>
          <span style={{ fontFamily:"var(--font-ui)", fontSize:12, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.08em" }}>{tzObj.abbr} {usDay}</span>
        </div>
      </div>
      <div style={{ margin:"20px 20px", borderTop:"1px solid var(--border)", position:"relative", textAlign:"center" }}>
        <span style={{ position:"absolute", top:-9, left:"50%", transform:"translateX(-50%)", background:"var(--bg)", padding:"0 10px", fontFamily:"var(--font-mono)", fontSize:13, color:"var(--muted)" }}>↕</span>
      </div>
      <div style={{ padding:"0 20px 0" }}>
        <div style={{ fontFamily:"var(--font-ui)", fontSize:10, color:"var(--muted)", letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:10 }}>{tzObj.abbr}</div>
        <div style={{ marginBottom:12 }}><DayPicker value={usDay||"Mon"} onChange={d=>fromUS(usTime||"07:00 AM",d)}/></div>
        <TimeInput value={usTime||"07:00 AM"} onChange={t=>fromUS(t,usDay||"Mon")}/>
        <div style={{ marginTop:16, paddingTop:14, borderTop:"1px solid var(--border)", display:"flex", alignItems:"baseline", gap:8 }}>
          <span style={{ fontFamily:"var(--font-mono)", fontSize:26, color:"var(--ink)" }}>{istTime}</span>
          <span style={{ fontFamily:"var(--font-ui)", fontSize:12, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.08em" }}>IST {istDay}</span>
        </div>
      </div>
      <div style={{ padding:"24px 20px 80px" }}>
        <div style={{ fontFamily:"var(--font-ui)", fontSize:10, color:"var(--muted)", letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:10 }}>Other students at this IST time</div>
        {students.filter(s=>s.id!==student.id).map(s=>{
          const tz2=US_TZ.find(t=>t.tz===s.timezone)||US_TZ[0];
          const t=parse12(istTime); let eq="--:-- --",eqDay="";
          if(t&&istDay){const r=convertFull(t.h,t.mn,istDay,IST_TZ,s.timezone);eq=r.time12;eqDay=r.day;}
          const clash=s.sessions?.some(sess=>{ if(!t||!istDay) return false; const [sh,sm]=(sess.istTime||"00:00").split(":").map(Number); return sess.istDay===istDay&&Math.abs(sh*60+sm-(t.h*60+t.mn))<60; });
          return (
            <div key={s.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 0", borderBottom:"1px solid var(--border)" }}>
              <div style={{ display:"flex", alignItems:"center", gap:7 }}>
                {clash&&<span style={{ fontSize:7, color:"var(--ink)" }}>●</span>}
                <span style={{ fontFamily:"var(--font-display)", fontWeight:600, fontSize:14, color:clash?"var(--ink)":"var(--muted)" }}>{s.name}</span>
              </div>
              <div style={{ display:"flex", alignItems:"baseline", gap:4 }}>
                <span style={{ fontFamily:"var(--font-mono)", fontSize:13, color:clash?"var(--ink)":"var(--muted)" }}>{eq}</span>
                <span style={{ fontFamily:"var(--font-ui)", fontSize:9, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.07em" }}>{tz2.abbr} {eqDay}</span>
                {clash&&<span style={{ fontFamily:"var(--font-ui)", fontSize:9, color:"var(--ink)", marginLeft:3 }}>overlap</span>}
              </div>
            </div>
          );
        })}
        {students.filter(s=>s.id!==student.id).length===0&&<div style={{ fontFamily:"var(--font-ui)", fontSize:12, color:"var(--muted)" }}>No other students</div>}
      </div>
    </div>
  );
}

function FloatingConverter({ visible, onClose }) {
  const [selTZ,  setSelTZ]   = useState(US_TZ[0].tz);
  const [istTime,setIstTime] = useState("08:00 AM");
  const [istDay, setIstDay]  = useState("Mon");
  const [usTime, setUsTime]  = useState("");
  const [usDay,  setUsDay]   = useState("");
  const tzObj = US_TZ.find(t=>t.tz===selTZ)||US_TZ[0];
  function fromIST(time,day,tz){ setIstTime(time);setIstDay(day); const r=istToUS(time,day,tz||selTZ); setUsTime(r.time12);setUsDay(r.day); }
  function fromUS(time,day,tz){  setUsTime(time); setUsDay(day);  const r=usToIST(time,day,tz||selTZ); setIstTime(r.time12);setIstDay(r.day); }
  useEffect(()=>{ if(visible) fromIST(istTime,istDay,selTZ); },[selTZ,visible]);
  if (!visible) return null;
  return (
    <>
      <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(26,24,22,0.2)", zIndex:40, animation:"fadeIn 0.15s ease" }}/>
      <div style={{ position:"fixed", bottom:64, left:"50%", transform:"translateX(-50%)", width:"calc(100% - 24px)", maxWidth:460, background:"var(--bg)", border:"1px solid var(--ink)", boxShadow:"0 -2px 0 var(--ink)", zIndex:50, padding:"20px", animation:"sheetUp 0.22s ease", maxHeight:"85vh", overflowY:"auto" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
          <span style={{ fontFamily:"var(--font-display)", fontStyle:"italic", fontSize:16, color:"var(--ink)" }}>Quick Convert</span>
          <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", color:"var(--muted)", fontSize:22, touchAction:"manipulation" }}>×</button>
        </div>
        <div style={{ marginBottom:18 }}>
          <div style={{ fontFamily:"var(--font-ui)", fontSize:10, color:"var(--muted)", letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:6 }}>Timezone</div>
          <select value={selTZ} onChange={e=>{setSelTZ(e.target.value);fromIST(istTime,istDay,e.target.value);}}
            style={{ width:"100%", fontFamily:"var(--font-ui)", fontSize:13, color:"var(--ink)", background:"var(--surface)", border:"1px solid var(--border)", padding:"10px 12px", cursor:"pointer" }}>
            {US_TZ.map(t=><option key={t.tz} value={t.tz}>{t.label} ({t.abbr})</option>)}
          </select>
        </div>
        <div style={{ fontFamily:"var(--font-ui)", fontSize:10, color:"var(--muted)", letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:8 }}>IST</div>
        <div style={{ marginBottom:10 }}><DayPicker value={istDay} onChange={d=>fromIST(istTime,d,selTZ)}/></div>
        <TimeInput value={istTime} onChange={t=>fromIST(t,istDay,selTZ)}/>
        <div style={{ marginTop:12, paddingTop:12, borderTop:"1px solid var(--border)", display:"flex", alignItems:"baseline", gap:8 }}>
          <span style={{ fontFamily:"var(--font-mono)", fontSize:24, color:"var(--ink)" }}>{usTime||"--:-- --"}</span>
          <span style={{ fontFamily:"var(--font-ui)", fontSize:11, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.08em" }}>{tzObj.abbr} {usDay}</span>
        </div>
        <div style={{ margin:"16px 0", borderTop:"1px solid var(--border)", position:"relative", textAlign:"center" }}>
          <span style={{ position:"absolute", top:-9, left:"50%", transform:"translateX(-50%)", background:"var(--bg)", padding:"0 10px", fontFamily:"var(--font-mono)", fontSize:13, color:"var(--muted)" }}>↕</span>
        </div>
        <div style={{ fontFamily:"var(--font-ui)", fontSize:10, color:"var(--muted)", letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:8 }}>{tzObj.abbr}</div>
        <div style={{ marginBottom:10 }}><DayPicker value={usDay||"Mon"} onChange={d=>fromUS(usTime||"07:00 AM",d,selTZ)}/></div>
        <TimeInput value={usTime||"07:00 AM"} onChange={t=>fromUS(t,usDay||"Mon",selTZ)}/>
        <div style={{ marginTop:12, paddingTop:12, borderTop:"1px solid var(--border)", display:"flex", alignItems:"baseline", gap:8 }}>
          <span style={{ fontFamily:"var(--font-mono)", fontSize:24, color:"var(--ink)" }}>{istTime}</span>
          <span style={{ fontFamily:"var(--font-ui)", fontSize:11, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.08em" }}>IST {istDay}</span>
        </div>
      </div>
    </>
  );
}

/* ── Student Sheet — name input focus fix ── */
function StudentSheet({ student, onSave, onDelete, onClose }) {
  const nameRef = useRef(null);

  // All state at top level — no inline components that re-create on each render
  const [name,     setName]     = useState(student?.name||"");
  const [tz,       setTz]       = useState(student?.timezone||US_TZ[0].tz);
  const [sessions, setSessions] = useState(student?.sessions||[]);
  const [newTime,  setNewTime]  = useState("08:00 AM");
  const [newDay,   setNewDay]   = useState("Mon");
  const [errors,   setErrors]   = useState({});
  const [shake,    setShake]    = useState(false);

  const tzObj = US_TZ.find(t=>t.tz===tz)||US_TZ[0];

  // Auto-focus name on open
  useEffect(()=>{ setTimeout(()=>nameRef.current?.focus(), 300); },[]);

  function addSession() {
    const t = parse12(newTime);
    if (!t) return;
    const istTime = `${String(t.h).padStart(2,"0")}:${String(t.mn).padStart(2,"0")}`;
    const isDupe = sessions.some(s=>s.istTime===istTime&&s.istDay===newDay);
    if (isDupe) { setErrors(e=>({...e,session:"This session already exists"})); return; }
    setErrors(e=>({...e,session:null}));
    setSessions(s=>[...s,{istTime,istDay:newDay}]);
  }

  function handleSave() {
    const errs = {};
    if (!name.trim())        errs.name    = "Name is required";
    if (!tz)                 errs.tz      = "Please select a timezone";
    if (sessions.length===0) errs.session = "Add at least one session";
    if (Object.keys(errs).length>0) {
      setErrors(errs);
      setShake(true);
      setTimeout(()=>setShake(false),500);
      return;
    }
    onSave({ name:name.trim(), timezone:tz, sessions });
  }

  const labelStyle = (hasError) => ({
    fontFamily:"var(--font-ui)", fontSize:10,
    color: hasError?"var(--error)":"var(--muted)",
    letterSpacing:"0.12em", textTransform:"uppercase",
    display:"block", marginBottom:6,
  });
  const errorMsg = (msg) => msg
    ? <div style={{ fontFamily:"var(--font-ui)", fontSize:11, color:"var(--error)", marginTop:5 }}>⚠ {msg}</div>
    : null;

  const previewRes = istToUS(newTime, newDay, tz);

  return (
    <>
      <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(26,24,22,0.2)", zIndex:40 }}/>
      <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:480, background:"var(--bg)", border:"1px solid var(--ink)", borderBottom:"none", boxShadow:"0 -3px 0 var(--ink)", zIndex:50, padding:"24px 20px 36px", animation:"sheetUp 0.25s ease", maxHeight:"90vh", overflowY:"auto" }}>

        {/* Title */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
          <span style={{ fontFamily:"var(--font-display)", fontStyle:"italic", fontSize:18, color:"var(--ink)" }}>{student?"Edit student":"New student"}</span>
          <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", color:"var(--muted)", fontSize:22, touchAction:"manipulation" }}>×</button>
        </div>

        {/* Name — ref-based, stable */}
        <div style={{ marginBottom:18 }}>
          <label style={labelStyle(!!errors.name)}>Name</label>
          <input
            ref={nameRef}
            value={name}
            onChange={e=>{ setName(e.target.value); if(errors.name) setErrors(v=>({...v,name:null})); }}
            placeholder="Student name"
            style={{
              width:"100%", fontFamily:"var(--font-display)", fontWeight:600, fontSize:16,
              color:"var(--ink)", background:"var(--surface)",
              border:`1px solid ${errors.name?"var(--error)":"var(--border)"}`,
              padding:"11px 12px", outline:"none",
            }}
          />
          {errorMsg(errors.name)}
        </div>

        {/* Timezone */}
        <div style={{ marginBottom:24 }}>
          <label style={labelStyle(!!errors.tz)}>Timezone</label>
          <select value={tz} onChange={e=>{ setTz(e.target.value); if(errors.tz) setErrors(v=>({...v,tz:null})); }}
            style={{ width:"100%", fontFamily:"var(--font-ui)", fontSize:13, color:"var(--ink)", background:"var(--surface)", border:`1px solid ${errors.tz?"var(--error)":"var(--border)"}`, padding:"11px 12px", cursor:"pointer" }}>
            {US_TZ.map(t=><option key={t.tz} value={t.tz}>{t.label} ({t.abbr})</option>)}
          </select>
          {errorMsg(errors.tz)}
        </div>

        {/* Sessions */}
        <div style={{ marginBottom:20 }}>
          <div style={labelStyle(!!errors.session&&sessions.length===0)}>Regular Sessions</div>

          {sessions.length===0&&(
            <div style={{ fontFamily:"var(--font-ui)", fontSize:12, color:errors.session?"var(--error)":"var(--muted)", padding:"10px 0", borderBottom:"1px solid var(--border)", marginBottom:4 }}>
              {errors.session?`⚠ ${errors.session}`:"No sessions added yet"}
            </div>
          )}

          {sessions.map((s,i)=>{
            const ist12=fmt24to12(s.istTime);
            const usRes=ist12?istToUS(ist12,s.istDay||"Mon",tz):null;
            return (
              <div key={i} style={{ padding:"10px 0", borderBottom:"1px solid var(--border)", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div style={{ display:"flex", alignItems:"baseline", gap:5, flexWrap:"wrap" }}>
                  <span style={{ fontFamily:"var(--font-mono)", fontSize:13, color:"var(--ink)" }}>{ist12}</span>
                  <span style={{ fontFamily:"var(--font-ui)", fontSize:9, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.07em" }}>IST {s.istDay}</span>
                  <span style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"var(--muted)" }}>↔</span>
                  <span style={{ fontFamily:"var(--font-mono)", fontSize:13, color:"var(--ink)" }}>{usRes?.time12}</span>
                  <span style={{ fontFamily:"var(--font-ui)", fontSize:9, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.07em" }}>{tzObj.abbr} {usRes?.day}</span>
                </div>
                <button onClick={()=>{ setSessions(s=>s.filter((_,j)=>j!==i)); setErrors(v=>({...v,session:null})); }}
                  style={{ background:"none", border:"none", cursor:"pointer", color:"var(--muted)", fontSize:18, padding:"4px 8px", touchAction:"manipulation" }}>×</button>
              </div>
            );
          })}

          {/* Add session */}
          <div style={{ marginTop:18 }}>
            <div style={{ fontFamily:"var(--font-ui)", fontSize:10, color:"var(--muted)", letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:10 }}>Add session — IST day &amp; time</div>
            <div style={{ marginBottom:12 }}><DayPicker value={newDay} onChange={d=>{ setNewDay(d); setErrors(v=>({...v,session:null})); }}/></div>
            <div style={{ display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" }}>
              <TimeInput value={newTime} onChange={setNewTime}/>
              <span style={{ fontFamily:"var(--font-ui)", fontSize:10, color:"var(--muted)", textTransform:"uppercase", letterSpacing:"0.08em" }}>IST</span>
              <button onClick={addSession}
                style={{ fontFamily:"var(--font-ui)", fontSize:13, color:"var(--ink)", border:"1px solid var(--ink)", background:"none", padding:"10px 18px", cursor:"pointer", touchAction:"manipulation" }}>+ Add</button>
            </div>
            {errors.session&&sessions.length>0&&<div style={{ fontFamily:"var(--font-ui)", fontSize:11, color:"var(--error)", marginTop:6 }}>⚠ {errors.session}</div>}
            <div style={{ marginTop:10, fontFamily:"var(--font-mono)", fontSize:12, color:"var(--muted)" }}>
              → {previewRes.time12} <span style={{ fontFamily:"var(--font-ui)", fontSize:10, textTransform:"uppercase", letterSpacing:"0.07em" }}>{tzObj.abbr} {previewRes.day}</span>
            </div>
          </div>
        </div>

        {/* Save / Delete */}
        <div style={{ display:"flex", gap:10, marginTop:8, animation:shake?"shake 0.4s ease":undefined }}>
          <button onClick={handleSave}
            style={{ flex:1, fontFamily:"var(--font-ui)", fontSize:13, fontWeight:500, color:"var(--bg)", background:"var(--ink)", border:"1px solid var(--ink)", padding:"13px", cursor:"pointer", touchAction:"manipulation" }}>
            Save
          </button>
          {student&&(
            <button onClick={()=>onDelete(student.id)}
              style={{ fontFamily:"var(--font-ui)", fontSize:13, color:"var(--muted)", background:"none", border:"1px solid var(--border)", padding:"13px 18px", cursor:"pointer", touchAction:"manipulation" }}>
              Delete
            </button>
          )}
        </div>

      </div>
    </>
  );
}

/* ── Root ── */
export default function App() {
  const [students,       setStudents]       = useState([]);
  const [screen,         setScreen]         = useState("list");
  const [activeStudent,  setActiveStudent]  = useState(null);
  const [showFloat,      setShowFloat]      = useState(false);
  const [showSheet,      setShowSheet]      = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  function handleSave(data) {
    if (editingStudent) setStudents(s=>s.map(x=>x.id===editingStudent.id?{...x,...data}:x));
    else setStudents(s=>[...s,{id:uid(),...data}]);
    setShowSheet(false);
  }
  function handleDelete(id) { setStudents(s=>s.filter(x=>x.id!==id)); setShowSheet(false); }

  const istNow  = nowIn(IST_TZ);
  const timeStr = istNow.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",hour12:true});
  const dateStr = istNow.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"});

  if (screen==="converter"&&activeStudent) return (
    <><FontLink/><ConverterScreen student={activeStudent} students={students} onBack={()=>setScreen("list")}/></>
  );

  return (
    <>
      <FontLink/>
      <div style={{ fontFamily:"var(--font-ui)", background:"var(--bg)", minHeight:"100vh", maxWidth:480, margin:"0 auto", display:"flex", flexDirection:"column" }}>
        <div style={{ padding:"24px 20px 16px", borderBottom:"1px solid var(--border)", display:"flex", justifyContent:"space-between", alignItems:"flex-end" }}>
          <div>
            <div style={{ fontFamily:"var(--font-display)", fontStyle:"italic", fontSize:22, color:"var(--ink)", letterSpacing:"-0.3px" }}>TutorClock</div>
            <div style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"var(--muted)", marginTop:2, letterSpacing:"0.05em" }}>{dateStr} · {timeStr} IST</div>
          </div>
          <button onClick={()=>{setEditingStudent(null);setShowSheet(true);}}
            style={{ fontFamily:"var(--font-ui)", fontSize:11, color:"var(--ink)", border:"1px solid var(--ink)", background:"none", padding:"7px 14px", cursor:"pointer", letterSpacing:"0.08em", textTransform:"uppercase", touchAction:"manipulation" }}>
            + Student
          </button>
        </div>

        <div style={{ flex:1, overflowY:"auto", paddingBottom:80 }}>
          {students.length===0&&(
            <div style={{ padding:"52px 20px", textAlign:"center" }}>
              <div style={{ fontFamily:"var(--font-display)", fontStyle:"italic", fontSize:19, color:"var(--muted)", marginBottom:8 }}>No students yet</div>
              <div style={{ fontFamily:"var(--font-ui)", fontSize:12, color:"var(--muted)" }}>Tap + Student to get started</div>
            </div>
          )}
          {students.map(s=>(
            <StudentCard key={s.id} student={s}
              onTap={st=>{setActiveStudent(st);setScreen("converter");}}
              onEdit={st=>{setEditingStudent(st);setShowSheet(true);}}/>
          ))}
        </div>

        <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:480, borderTop:"1px solid var(--border)", background:"var(--bg)", padding:"10px 16px", zIndex:30 }}>
          <button onClick={()=>setShowFloat(true)}
            style={{ width:"100%", fontFamily:"var(--font-ui)", fontSize:12, fontWeight:500, color:"var(--ink)", border:"1px solid var(--ink)", background:"var(--bg)", padding:"11px", cursor:"pointer", letterSpacing:"0.08em", textTransform:"uppercase", touchAction:"manipulation" }}>
            Quick Convert
          </button>
        </div>

        <FloatingConverter visible={showFloat} onClose={()=>setShowFloat(false)}/>
        {showSheet&&<StudentSheet student={editingStudent} onSave={handleSave} onDelete={handleDelete} onClose={()=>setShowSheet(false)}/>}
      </div>
    </>
  );
}