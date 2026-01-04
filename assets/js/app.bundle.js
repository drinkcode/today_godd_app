(()=>{var sn=Object.create;var pt=Object.defineProperty;var an=Object.getOwnPropertyDescriptor;var rn=Object.getOwnPropertyNames;var ln=Object.getPrototypeOf,cn=Object.prototype.hasOwnProperty;var dn=(e=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(e,{get:(t,n)=>(typeof require<"u"?require:t)[n]}):e)(function(e){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+e+'" is not supported')});var un=(e,t,n,o)=>{if(t&&typeof t=="object"||typeof t=="function")for(let a of rn(t))!cn.call(e,a)&&a!==n&&pt(e,a,{get:()=>t[a],enumerable:!(o=an(t,a))||o.enumerable});return e};var pn=(e,t,n)=>(n=e!=null?sn(ln(e)):{},un(t||!e||!e.__esModule?pt(n,"default",{value:e,enumerable:!0}):n,e));var mn=0,_e=!1,fn=()=>{let t=new Date().getFullYear();return{start:new Date(`${t}-01-01`),end:new Date(`${t+1}-12-31`)}},At=fn(),O=At.start,W=At.end,G=new Set,Z=null;Object.defineProperty(window,"selectedTaskId",{get:()=>G.size>0?Array.from(G)[0]:null,configurable:!0});var ne=[],Ce=!0,Ke=!0,be=!1,q=null,U=null,ee=!0;function oe(e,t){let n=new Date(e),o=new Date(t);n.setHours(0,0,0,0),o.setHours(0,0,0,0);let a=o.getTime()-n.getTime();return Math.round(a/(1e3*60*60*24))}function Y(e,t){let n=new Date(e);return n.setDate(n.getDate()+t),n}function z(e){let t=e.getFullYear(),n=String(e.getMonth()+1).padStart(2,"0"),o=String(e.getDate()).padStart(2,"0");return`${t}-${n}-${o}`}function Gt(){return new Date}function Rt(e,t,n){return e>=t&&e<=n}function _t(e,t,n){return e<t?new Date(t):e>n?new Date(n):new Date(e)}function gn(e,t){let n=0,o=e;for(;o;){let a=t.get(o);if(!a||!a.parentId||(n++,o=a.parentId,n>20))break}return n}function tt(e,t){let n=e;for(;n;){let o=t.get(n);if(!o||o.isGroup&&o.isCollapsed&&o.id!==e)return!1;n=o.parentId}return!0}function Me(e){if(!e||e.length<=1)return e;let t=new Map(e.map(l=>[l.id,{...l,children:[]}])),n=[];for(let l of t.values())if(l.parentId&&t.has(l.parentId)){let g=t.get(l.parentId);g&&g.isGroup?g.children.push(l):n.push(l)}else n.push(l);let o=new Map(e.map((l,g)=>[l.id,g])),a=[];function r(l){if(!(!l||l.length===0)){l.sort((g,y)=>{let f=o.get(g.id)??1/0,h=o.get(y.id)??1/0;return f-h});for(let g of l){let y=e.find(f=>f.id===g.id);y&&a.push(y),g.isGroup&&g.children.length>0&&r(g.children)}}}r(n);let s=new Set(a.map(l=>l.id));for(let l of e)s.has(l.id)||a.push(l);let i=new Set,c=a.filter(l=>i.has(l.id)?!1:(i.add(l.id),!0)),d=[],u=[];for(let l of c)l.pinToTop?d.push(l):u.push(l);return[...d,...u]}function nt(e,t){let n=t.filter(s=>s.parentId===e&&!s.isGroup&&s.start&&s.end);if(n.length===0){let s=t.find(u=>u.id===e);if(s&&s.start&&s.end)return{start:s.start,end:s.end};let i=de(),c;i.useCurrentDateAsDefault?c=new Date:i.defaultStartDate?c=new Date(i.defaultStartDate):c=new Date;let d=Y(c,(i.taskDuration||1)-1);return{start:z(c),end:z(d)}}let o=new Date(n[0].start),a=new Date(n[0].end);return n.forEach(s=>{let i=new Date(s.start),c=new Date(s.end);i<o&&(o=i),c>a&&(a=c)}),t.filter(s=>s.parentId===e&&s.isGroup).forEach(s=>{let i=nt(s.id,t),c=new Date(i.start),d=new Date(i.end);c<o&&(o=c),d>a&&(a=d)}),{start:z(o),end:z(a)}}function Ot(e){e.filter(n=>n.isGroup).forEach(n=>{let o=nt(n.id,e);n.start=o.start,n.end=o.end})}function yn(e,t,n){let o=[],a=[e],r=new Set;for(;a.length>0;){let s=a.shift();if(r.has(s))continue;r.add(s);let i=n.find(c=>c.id===s);i&&(o.push(i),n.forEach(c=>{c.parentId===s&&a.push(c.id)}))}o.forEach(s=>{if(s.start&&s.end){let i=Y(s.start,t),c=Y(s.end,t);s.start=z(i),s.end=z(c)}})}function vn(){if(q!==null||U!==null){let e={position:q,taskId:U};localStorage.setItem("ganttBaselineData",JSON.stringify(e))}else localStorage.removeItem("ganttBaselineData")}function hn(){let e=localStorage.getItem("ganttBaselineData");if(e)try{let t=JSON.parse(e);q=t.position,U=t.taskId||null}catch{let n=localStorage.getItem("ganttBaselinePosition");n!==null&&(q=parseInt(n,10),U=null)}}function Nt(e){q=e,vn(),_()}function zt(){be=!be;let e=document.getElementById("baselineToggleButton"),t=document.getElementById("timelineGrid");e&&(be?(e.classList.add("baseline-mode-active"),e.textContent="\uAE30\uC900\uC120 \uC124\uC815 \uC911..."):(e.classList.remove("baseline-mode-active"),e.textContent="\uAE30\uC900\uC120 \uC124\uC815")),t&&(be?t.classList.add("baseline-mode"):t.classList.remove("baseline-mode"))}function Tn(){q!==null||U!==null?confirm("\uAE30\uC900\uC120\uC744 \uC81C\uAC70\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?")&&(U=null,Nt(null)):alert("\uC124\uC815\uB41C \uAE30\uC900\uC120\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.")}function Ut(e){if(!U&&(q===null||q<0))return null;let t=Me(e),n=new Map(t.map(a=>[a.id,a])),o=t.filter(a=>tt(a.id,n));if(U){let a=o.findIndex(s=>s.id===U);if(a!==-1)return a;let r=t.find(s=>s.id===U);if(r){let s=r.parentId;for(;s;){let i=n.get(s);if(i&&i.isGroup&&i.isCollapsed){let c=o.findIndex(d=>d.id===s);if(c!==-1)return c+1}s=i?.parentId||null}}return null}else return Math.min(q||0,o.length)}function Le(e){if(U||q!==null&&q>=0){let t=Ut(e);t!==null?q=t:(U=null,q=null)}}function kn(e){let t=[/(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,/(?:https?:\/\/)?youtu\.be\/([a-zA-Z0-9_-]{11})/,/(?:https?:\/\/)?(?:www\.)?youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,/(?:https?:\/\/)?(?:www\.)?youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,/(?:https?:\/\/)?(?:www\.)?youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,/(?:https?:\/\/)?youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/];for(let n of t){let o=e.match(n);if(o&&o[1])return o[1]}return null}function qt(e){return e.split(`
`).map(o=>{let a=o.trim(),r=kn(a);return r&&a.match(/^https?:\/\/(www\.)?(youtube\.com|youtu\.be|youtube\.com\/shorts)/)?`<div class="youtube-embed-container">
                <iframe 
                    src="https://www.youtube.com/embed/${r}" 
                    frameborder="0" 
                    allowfullscreen
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture">
                </iframe>
            </div>`:o}).join(`
`)}function ot(e){let t=document.getElementById("timelineScrollable");if(t)if(Rt(e,O,W)){let o=oe(O,e)*40,a=document.getElementById("timelinePanel").clientWidth,r=Math.max(0,o-a/2);t.scrollLeft=r}else{let n=_t(e,O,W),a=oe(O,n)*40,r=document.getElementById("timelinePanel").clientWidth,s=Math.max(0,a-r/2);t.scrollLeft=s}}var bn="https://json.godd.app/api/files/{projectId}",v=[];function st(){let e=window.postgresApi?.getCurrentProject();return e?bn.replace("{projectId}",e):""}async function F(){try{let e=st();if(!e)return;let t=await fetch(`${e}/items`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(v)});if(!t.ok){let o=await t.text();throw new Error(`Failed to save tasks: ${t.status} ${t.statusText}. Server: ${o}`)}let n=window.postgresApi?.getCurrentProject();if(!n)return;localStorage.setItem(`ganttTimelineStart_${n}`,O.toISOString().split("T")[0]),localStorage.setItem(`ganttTimelineEnd_${n}`,W.toISOString().split("T")[0]),typeof Ie=="function"&&Ie("reordered",v)}catch{}}async function wn(e,t){try{let n=await fetch(`/api/projects/${e}/thumbnail`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({thumbnail_url:t})}),o=await n.json();n.ok}catch{}}window.updateProjectThumbnail=wn;function En(e){return e.map(t=>t.id===t.parentId?{...t,parentId:null}:t)}function In(e){let t=En(e),n=new Map(t.map(r=>[r.id,r])),o=[],a=[];for(let r of t)if(!(!r.id||!r.name)){if(r.parentId){let s=n.get(r.parentId);s?s.isGroup||(r.parentId=null):(a.push(r),r.parentId=null)}r.isGroup&&typeof r.isCollapsed>"u"&&(r.isCollapsed=!1),typeof r.isGroup>"u"&&(r.isGroup=!1),typeof r.pinToTop>"u"&&(r.pinToTop=!1),typeof r.pinToToday>"u"&&(r.pinToToday=!1),o.push(r)}return a.length>0&&a.forEach(r=>{}),o}async function se(){try{let o=st();if(!o){v=[];return}let a=await fetch(`${o}/items`);if(!a.ok){let s=await a.text();throw new Error(`Failed to load tasks: ${a.status} ${a.statusText}. Server: ${s}`)}let r=await a.json();if(Array.isArray(r)){let s=r.length;v=In(r),(v.length!==s||v.some((i,c)=>r[c]&&i.parentId!==r[c].parentId))&&setTimeout(()=>F(),1e3)}else v=[]}catch(o){if(o.message.includes("401")||o.message.includes("Unauthorized"))throw o;o.message.includes("404")||alert(`\uC791\uC5C5 \uB85C\uB4DC \uC624\uB958: ${o.message}
\uBE48 \uBAA9\uB85D \uB610\uB294 \uC774\uC804\uC5D0 \uB85C\uB4DC\uB41C \uB370\uC774\uD130(\uC788\uB294 \uACBD\uC6B0)\uB85C \uB300\uCCB4\uD569\uB2C8\uB2E4.`),v=[]}let e=window.postgresApi?.getCurrentProject()||"gantt",t=localStorage.getItem(`ganttTimelineStart_${e}`),n=localStorage.getItem(`ganttTimelineEnd_${e}`);if(t){O=new Date(t);let o=document.getElementById("startDateInput");o&&(o.value=t)}if(n){W=new Date(n);let o=document.getElementById("endDateInput");o&&(o.value=n)}}function mt(){v.forEach(e=>{e.isGroup&&typeof e.isCollapsed>"u"&&(e.isCollapsed=!1),typeof e.isGroup>"u"&&(e.isGroup=!(e.start&&e.end))})}function Re(){return"task_"+Date.now()+"_"+Math.random().toString(36).substr(2,9)}var at="ganttDefaultValues",Wt={taskDuration:1,taskColor:"#4CAF50",groupColor:"#2196F3",useCurrentDateAsDefault:!0};function de(){let e=localStorage.getItem(at);if(e){let t=JSON.parse(e);return{taskDuration:t.taskDuration||1,taskColor:t.taskColor||"#4CAF50",groupColor:t.groupColor||"#2196F3",useCurrentDateAsDefault:t.useCurrentDateAsDefault!==void 0?t.useCurrentDateAsDefault:!0,defaultStartDate:t.defaultStartDate}}return Wt}function rt(e){localStorage.setItem(at,JSON.stringify(e))}localStorage.getItem(at)||rt(Wt);function Ft(){let e=new Date,t=new Date(e.getTime()+540*60*1e3),n=t.getFullYear().toString().slice(-2),o=String(t.getMonth()+1).padStart(2,"0"),a=String(t.getDate()).padStart(2,"0"),r=String(t.getHours()).padStart(2,"0"),s=String(t.getMinutes()).padStart(2,"0"),i=String(t.getSeconds()).padStart(2,"0");return`${window.postgresApi?.getCurrentProject()||"gantt"}_${n}${o}${a}_${r}${s}${i}_backup`}async function Oe(){try{let t=`https://json.godd.app/api/files/${Ft()}/items`,n=await fetch(t,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(v)});if(!n.ok)throw new Error(`Backup failed: ${n.status} ${n.statusText}`);let o=window.postgresApi?.getCurrentProject()||"gantt";localStorage.setItem(`lastBackupTime_${o}`,new Date().toISOString())}catch{}}function He(){let e=window.postgresApi?.getCurrentProject()||"gantt",t=localStorage.getItem(`lastBackupTime_${e}`);if(!t)return!0;let n=new Date(t),o=new Date,a=480*60*1e3;return o.getTime()-n.getTime()>=a}function ft(){He()&&Oe();let e=F;window.saveTasksOrder=async function(){await e(),He()&&Oe()},setInterval(()=>{He()&&Oe()},1800*1e3)}window.addEventListener("beforeunload",()=>{He()&&navigator.sendBeacon&&navigator.sendBeacon(`https://json.godd.app/api/files/${Ft()}/items`,JSON.stringify(v))});async function Vt(e){try{let t=de();if(!e.name||!e.name.trim())return{success:!1,message:"\uC791\uC5C5 \uC774\uB984\uC740 \uD544\uC218\uC785\uB2C8\uB2E4"};let n={id:e.id||Re(),name:e.name.trim(),isGroup:e.isGroup||!1,parentId:e.parentId||null,color:e.color||(e.isGroup?t.groupColor:t.taskColor),description:e.description||""};if(n.isGroup)n.isCollapsed=e.isCollapsed!==void 0?e.isCollapsed:!1;else{if(e.start&&e.end)n.start=e.start,n.end=e.end;else{let r=t.useCurrentDateAsDefault?new Date:new Date(t.defaultStartDate||new Date),s=new Date(r);s.setDate(s.getDate()+(t.taskDuration-1)),n.start=z(r),n.end=z(s)}let o=new Date(n.start),a=new Date(n.end);if(o>a)return{success:!1,message:"\uC885\uB8CC\uC77C\uC740 \uC2DC\uC791\uC77C \uC774\uD6C4\uC5EC\uC57C \uD569\uB2C8\uB2E4"}}if(n.parentId){let o=v.find(a=>a.id===n.parentId);if(!o)return{success:!1,message:`ID '${n.parentId}'\uC778 \uBD80\uBAA8 \uC791\uC5C5\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC74C`};if(!o.isGroup)return{success:!1,message:"\uBD80\uBAA8\uB294 \uADF8\uB8F9\uC774\uC5B4\uC57C \uD569\uB2C8\uB2E4"}}return v.find(o=>o.id===n.id)?{success:!1,message:`ID '${n.id}'\uC778 \uC791\uC5C5\uC774 \uC774\uBBF8 \uC874\uC7AC\uD569\uB2C8\uB2E4`}:(v.push(n),await F(),_(),{success:!0,message:`${n.isGroup?"\uADF8\uB8F9":"\uC791\uC5C5"} '${n.name}' \uCD94\uAC00 \uC131\uACF5`,taskId:n.id})}catch(t){return{success:!1,message:`\uC791\uC5C5 \uCD94\uAC00 \uC624\uB958: ${t.message}`}}}async function Mn(e){let t=[],n=0;for(let o of e){let a=await Vt(o);t.push(a),a.success&&n++}return{success:n===e.length,message:`${n}/${e.length}\uAC1C \uC791\uC5C5 \uCD94\uAC00 \uC131\uACF5`,results:t}}typeof window<"u"&&(window.ganttAPI={addTask:Vt,addMultipleTasks:Mn,getTasks:()=>v,getTask:e=>v.find(t=>t.id===e),refresh:()=>_()});typeof window<"u"&&(document.readyState==="loading"?document.addEventListener("DOMContentLoaded",ft):ft(),window.tasks=v,window.loadTasksOrder=se,window.saveTasksOrder=F);function we(e,t){if(!e){Yt();return}let n=t?.ctrlKey||t?.metaKey||!1;(t?.shiftKey||!1)&&Z?Ln(Z,e):n?G.has(e)?(G.delete(e),Z===e&&(Z=G.size>0?Array.from(G)[0]:null)):(G.add(e),Z=e):(G.clear(),G.add(e),Z=e),ye()}function Ln(e,t){let n=Dn(),o=n.findIndex(i=>i.id===e),a=n.findIndex(i=>i.id===t);if(o===-1||a===-1)return;let r=Math.min(o,a),s=Math.max(o,a);for(let i=r;i<=s;i++)G.add(n[i].id);Z=t}function Dn(){let e=[];function t(n){v.forEach(o=>{o.parentId===n&&(e.push(o),o.isGroup&&!o.isCollapsed&&t(o.id))})}return t(null),e}function Yt(){G.clear(),Z=null,ye()}function ye(){document.querySelectorAll(".task-item.selected, .task-bar.selected").forEach(e=>{e.classList.remove("selected")}),G.forEach(e=>{let t=document.querySelector(`.task-item[data-task-id="${e}"]`),n=document.querySelector(`.task-bar[data-task-id="${e}"]`);t&&t.classList.add("selected"),n&&n.classList.add("selected")})}function xn(){let e=!1;v.forEach(t=>{t.isGroup&&!t.isCollapsed&&(t.isCollapsed=!0,e=!0)}),e&&(Le(v),_())}function Sn(){let e=!1;v.forEach(t=>{t.isGroup&&t.isCollapsed&&(t.isCollapsed=!1,e=!0)}),e&&(Le(v),_())}async function Kt(){if(ee){alert("\u{1F512} \uD3B8\uC9D1\uD558\uB824\uBA74 \uC7A0\uAE08\uC744 \uD574\uC81C\uD558\uC138\uC694");return}if(G.size===0)return;let e=Array.from(G),t=v.filter(r=>e.includes(r.id));if(t.length===0)return;let n=0,o=new Map;t.forEach(r=>{if(n++,r.isGroup){let s=Jt(r.id);n+=s,s>0&&o.set(r.id,s)}});let a="";if(e.length===1){let r=t[0],s=o.get(r.id)||0;s>0?a=`"${r.name}" \uADF8\uB8F9\uACFC \uD558\uC704 \uD56D\uBAA9 ${s}\uAC1C\uAC00 \uBAA8\uB450 \uC0AD\uC81C\uB429\uB2C8\uB2E4. \uACC4\uC18D\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`:a=`"${r.name}" ${r.isGroup?"\uADF8\uB8F9":"\uC791\uC5C5"}\uC744(\uB97C) \uC0AD\uC81C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`}else a=`${e.length}\uAC1C\uC758 \uD56D\uBAA9\uC744 \uC0AD\uC81C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`,n>e.length&&(a+=`
(\uD558\uC704 \uD56D\uBAA9 \uD3EC\uD568 \uCD1D ${n}\uAC1C \uC0AD\uC81C)`);if(confirm(a))try{let r=Cn(e);for(let s of r){let i=st(),c=await fetch(`${i}/items/${s}`,{method:"DELETE"});if(!c.ok){let d=await c.text()}}alert(`${n}\uAC1C\uC758 \uD56D\uBAA9\uC774 \uC0AD\uC81C\uB418\uC5C8\uC2B5\uB2C8\uB2E4.`),await se(),Yt(),_()}catch(r){alert(`\uC0AD\uC81C \uC2E4\uD328: ${r.message}`),await se(),_()}}function Jt(e){let t=0;return v.forEach(n=>{n.parentId===e&&(t++,n.isGroup&&(t+=Jt(n.id)))}),t}function Xt(e,t){let n=v.find(o=>o.id===e);return!n||!n.parentId?!1:n.parentId===t?!0:Xt(n.parentId,t)}function Cn(e){return e.filter(t=>!e.some(n=>n!==t&&Xt(t,n)))}var Ne=0,ze=null,Hn=300;function Ue(e,t){e.addEventListener("touchend",function(n){let o=n,a=new Date().getTime(),r=a-Ne;r<Hn&&r>0&&ze===e?(o.preventDefault(),t(o),Ne=0,ze=null):(Ne=a,ze=e)})}function Pn(){Q.querySelectorAll(".task-item:not(.task-group)").forEach(e=>{e.addEventListener("click",function(t){let n=t;if(!n.target||!n.target.classList.contains("task-item-action-btn")&&!n.target.closest(".task-item-action-btn")){let o=this.dataset.taskId||"";if(we(o,n),!n.ctrlKey&&!n.metaKey&&!n.shiftKey){let a=v.find(r=>r.id===o);if(a&&a.start){let r=new Date(a.start);ot(r)}}}}),e.addEventListener("dblclick",function(t){let n=t;if(!n.target||!n.target.classList.contains("task-item-action-btn")&&!n.target.closest(".task-item-action-btn")){let o=this.dataset.taskId||"";G.clear(),G.add(o),Z=o,ye(),me(o),n.stopPropagation()}}),Ue(e,function(t){let n=t.target;if(!n.classList.contains("task-item-action-btn")&&!n.closest(".task-item-action-btn")){let o=e.dataset.taskId||"";me(o),t.stopPropagation()}})}),le.querySelectorAll(".task-bar").forEach(e=>{e.addEventListener("click",function(t){let n=t;if(!n.target||!n.target.classList.contains("task-bar-resizer")){let o=this.dataset.taskId||"";we(o,n),n.stopPropagation()}}),e.addEventListener("dblclick",function(t){let n=t;if(!n.target||!n.target.classList.contains("task-bar-resizer")){let o=this.dataset.taskId||"";G.clear(),G.add(o),Z=o,ye(),me(o),n.stopPropagation()}}),Ue(e,function(t){if(!t.target.classList.contains("task-bar-resizer")){let o=e.dataset.taskId||"";me(o),t.stopPropagation()}})}),Q.querySelectorAll(".task-item.task-group").forEach(e=>{e.addEventListener("dblclick",function(t){let n=t;if(!n.target||!n.target.classList.contains("group-toggle")&&!n.target.closest(".group-toggle")&&!n.target.classList.contains("task-item-action-btn")&&!n.target.closest(".task-item-action-btn")){let o=this.dataset.taskId||"";G.clear(),G.add(o),Z=o,ye(),me(o),n.stopPropagation()}}),Ue(e,function(t){let n=t.target;if(!n.classList.contains("group-toggle")&&!n.closest(".group-toggle")&&!n.classList.contains("task-item-action-btn")&&!n.closest(".task-item-action-btn")){let o=e.dataset.taskId||"";me(o),t.stopPropagation()}})}),le.addEventListener("click",function(e){if(!be)return;e.stopPropagation();let n=e.clientY-180,o=Math.floor(n/40),a=Me(v).filter(d=>{let u=new Map(v.map(l=>[l.id,l]));return tt(d.id,u)}),r=ae.scrollTop,i=Math.floor(r/40)+o,c=Math.min(Math.max(0,i),a.length);c<a.length?U=a[c].id:U=null,Nt(c),zt()})}async function Bn(){Q.querySelectorAll(".task-item.task-group").forEach(e=>{let t=e.querySelector(".group-toggle");t&&(t.removeEventListener("click",gt),t.addEventListener("click",gt)),e.removeEventListener("click",yt),e.addEventListener("click",yt)})}async function gt(e){e.stopPropagation();let n=this.closest(".task-item.task-group")?.dataset.taskId||"",o=v.find(a=>a.id===n);o&&o.isGroup&&(o.isCollapsed=!o.isCollapsed,Le(v),await F(),_())}async function yt(e){let t=e,n=this.dataset.taskId||"";if(we(n,t),!t.ctrlKey&&!t.metaKey&&!t.shiftKey){let r=v.find(s=>s.id===n);if(r&&r.start){let s=new Date(r.start);ot(s)}}let o=t.target;if(o.classList.contains("group-toggle")||o.closest(".group-toggle")||o.classList.contains("task-item-action-btn")||o.closest(".task-item-action-btn"))return;let a=v.find(r=>r.id===n);a&&a.isGroup&&(a.isCollapsed=!a.isCollapsed,Le(v),await F(),_())}async function jn(){Q.querySelectorAll(".add-sub-task-btn").forEach(e=>{e.removeEventListener("click",vt),e.addEventListener("click",vt)}),Q.querySelectorAll(".add-sub-group-btn").forEach(e=>{e.removeEventListener("click",ht),e.addEventListener("click",ht)})}async function vt(e){e.stopPropagation();let n=this.dataset.parentId||"",o=v.find(r=>r.id===n);if(!o)return;let a=prompt("\uC0C8 \uD558\uC704 \uC791\uC5C5\uC758 \uC774\uB984\uC744 \uC785\uB825\uD558\uC138\uC694:","\uC0C8 \uD558\uC704 \uC791\uC5C5");if(a){let r,s,i=de();if(o.isGroup){let l=Gt();Rt(l,O,W)?r=l:r=_t(l,O,W),s=Y(r,i.taskDuration-1)}else r=new Date(o.start||""),s=new Date(o.end||"");let c={id:Re(),name:a,isGroup:!1,parentId:n,start:z(r),end:z(s),color:i.taskColor,description:""},u=v.findIndex(l=>l.id===n)+1;v.splice(u,0,c),await F(),_()}}async function ht(e){e.stopPropagation();let n=this.dataset.parentId||"",o=prompt("\uC0C8 \uD558\uC704 \uADF8\uB8F9\uC758 \uC774\uB984\uC744 \uC785\uB825\uD558\uC138\uC694:","\uC0C8 \uD558\uC704 \uADF8\uB8F9");if(o){let a={id:Re(),name:o,isGroup:!0,parentId:n,color:de().groupColor||"#e0e0e0",isCollapsed:!1,description:""},s=v.findIndex(i=>i.id===n)+1;v.splice(s,0,a),await F(),_()}}async function it(e=null,t="task",n=null){if(ee){alert("\u{1F512} \uD3B8\uC9D1\uD558\uB824\uBA74 \uC7A0\uAE08\uC744 \uD574\uC81C\uD558\uC138\uC694");return}let o=de(),a;o.useCurrentDateAsDefault?a=new Date:o.defaultStartDate?a=new Date(o.defaultStartDate):a=new Date;let r=new Date(a);r.setDate(a.getDate()+(o.taskDuration||1)-1);let s=n||(t==="task"?"\uC0C8 \uC791\uC5C5":"\uC0C8 \uADF8\uB8F9"),i={id:Re(),name:s,isGroup:t==="group",parentId:e,description:"",color:t==="task"?o.taskColor:o.groupColor};if(i.start=z(a),i.end=z(r),t==="group"&&(i.isCollapsed=!1),e){let c=v.findIndex(d=>d.id===e);if(c!==-1){let d=c+1;v.splice(d,0,i)}else v.unshift(i)}else if(U!==null||q!==null&&q>=0)if(U){let c=v.findIndex(d=>d.id===U);c!==-1?v.splice(c,0,i):v.push(i)}else v.push(i);else v.unshift(i);await F(),_(),typeof Ie=="function"&&Ie("created",i)}function $n(){Ke=!Ke,pe()}var An=()=>{let e=[],t=new Map,n=10,o=10,a="ganttRecentColors",r="ganttColorUsage",s=()=>{let d=localStorage.getItem(a);if(d)try{e=JSON.parse(d)}catch{e=[]}let u=localStorage.getItem(r);if(u)try{let l=JSON.parse(u);t=new Map(l.map(g=>[g.color,g]))}catch{t=new Map}},i=()=>{localStorage.setItem(a,JSON.stringify(e));let d=Array.from(t.values());localStorage.setItem(r,JSON.stringify(d))},c=(d,u)=>{let l=document.createElement("div");if(l.className="color-chip",l.style.backgroundColor=d,l.title=d,u&&u>1){let g=document.createElement("span");g.className="color-chip-count",g.textContent=u.toString(),l.appendChild(g)}return l.addEventListener("click",()=>{let g=document.getElementById("editTaskColor"),y=document.getElementById("colorPreview");if(g&&y){g.value=d,y.style.backgroundColor=d;let f=new Event("input",{bubbles:!0});g.dispatchEvent(f)}document.querySelectorAll(".color-chip").forEach(f=>f.classList.remove("selected")),l.classList.add("selected")}),l};return s(),{addColor:d=>{d=d.toUpperCase();let u=e.indexOf(d);u!==-1&&e.splice(u,1),e.unshift(d),e.length>n&&(e=e.slice(0,n));let l=t.get(d)||{color:d,count:0,lastUsed:0};l.count++,l.lastUsed=Date.now(),t.set(d,l),i()},getRecentColors:()=>[...e],getFrequentColors:()=>Array.from(t.values()).sort((u,l)=>l.count!==u.count?l.count-u.count:l.lastUsed-u.lastUsed).slice(0,o),renderColorPalette:()=>{let d=document.getElementById("recentColors"),u=document.getElementById("frequentColors");if(!d||!u)return;d.innerHTML="";let l=[...e];l.length===0?d.innerHTML='<span style="color: #999; font-size: 12px;">\uC0C9\uC0C1\uC744 \uC120\uD0DD\uD558\uBA74 \uC5EC\uAE30\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4</span>':l.forEach(y=>{let f=c(y);d.appendChild(f)}),u.innerHTML="";let g=Array.from(t.values()).sort((y,f)=>f.count!==y.count?f.count-y.count:f.lastUsed-y.lastUsed).slice(0,o);g.length===0?u.innerHTML='<span style="color: #999; font-size: 12px;">\uC790\uC8FC \uC0AC\uC6A9\uD558\uB294 \uC0C9\uC0C1\uC774 \uC5EC\uAE30\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4</span>':g.forEach(y=>{let f=c(y.color,y.count);u.appendChild(f)})}}},Zt=An(),Gn=()=>{let e="https://fileupload.godd.app/api/upload",t="https://fileupload.godd.app/api/files";return{uploadImage:async n=>{let o=new FormData;o.append("file",n);let a=await fetch(e,{method:"POST",body:o});if(!a.ok)throw new Error(`\uC5C5\uB85C\uB4DC \uC2E4\uD328: ${a.statusText}`);return await a.json()},getImageUrl:n=>`${t}/${n}/download`,createMarkdownImage:(n,o)=>`![${n}](${o})`}},qe=Gn();function Rn(e,t){let n=e.selectionStart,o=e.selectionEnd,a=e.value.substring(0,n),r=e.value.substring(o);e.value=a+t+r,e.setSelectionRange(n+t.length,n+t.length),e.focus()}function ke(e,t,n="loading"){let o=e.querySelector(".upload-progress");o&&o.remove();let a=document.createElement("div");return a.className=`upload-progress ${n}`,n==="loading"?a.innerHTML=`<div class="upload-spinner"></div><span>${t}</span>`:a.innerHTML=`<span>${t}</span>`,e.appendChild(a),n!=="loading"&&setTimeout(()=>a.remove(),3e3),a}async function We(e,t,n){if(!e.type.startsWith("image/")){ke(n,"\uC774\uBBF8\uC9C0 \uD30C\uC77C\uB9CC \uC5C5\uB85C\uB4DC \uAC00\uB2A5\uD569\uB2C8\uB2E4.","error");return}let o=10*1024*1024;if(e.size>o){ke(n,"\uD30C\uC77C \uD06C\uAE30\uB294 10MB \uC774\uD558\uC5EC\uC57C \uD569\uB2C8\uB2E4.","error");return}let a=ke(n,"\uC774\uBBF8\uC9C0 \uC5C5\uB85C\uB4DC \uC911...","loading");try{let r=await qe.uploadImage(e);if(r.success){let s=qe.getImageUrl(r.file_id),i=qe.createMarkdownImage(r.filename,s);Rn(t,i),a.remove(),ke(n,"\uC774\uBBF8\uC9C0 \uC5C5\uB85C\uB4DC \uC644\uB8CC!","success");let c=n.querySelector('.markdown-preview:not([style*="display: none"])');c&&(c.innerHTML=window.marked.parse(t.value||""))}else throw new Error("\uC5C5\uB85C\uB4DC \uC2E4\uD328")}catch(r){a.remove(),ke(n,"\uC774\uBBF8\uC9C0 \uC5C5\uB85C\uB4DC \uC2E4\uD328: "+r.message,"error")}}function Qt(e,t,n,o){t.addEventListener("click",()=>{n.click()}),n.addEventListener("change",async r=>{let s=r.target.files;s&&s.length>0&&(await We(s[0],e,o),n.value="")}),e.addEventListener("paste",async r=>{let s=r.clipboardData?.items;if(s)for(let i=0;i<s.length;i++){let c=s[i];if(c.type.startsWith("image/")){r.preventDefault();let d=c.getAsFile();if(d){let u=new File([d],`clipboard-image-${Date.now()}.png`,{type:d.type,lastModified:Date.now()});await We(u,e,o)}break}}});let a=0;o.addEventListener("dragenter",r=>{r.preventDefault(),a++,o.classList.add("drag-over")}),o.addEventListener("dragleave",r=>{r.preventDefault(),a--,a===0&&o.classList.remove("drag-over")}),o.addEventListener("dragover",r=>{r.preventDefault()}),o.addEventListener("drop",async r=>{r.preventDefault(),a=0,o.classList.remove("drag-over");let s=r.dataTransfer?.files;if(s&&s.length>0)for(let i=0;i<s.length;i++)s[i].type.startsWith("image/")&&await We(s[i],e,o)})}typeof window.marked<"u"&&window.marked.setOptions({breaks:!0,gfm:!0,sanitize:!1,highlight:function(e,t){let n=window.hljs;if(n&&t&&n.getLanguage(t))try{return n.highlight(e,{language:t}).value}catch{}return e}});function me(e,t=!1){ee&&!t&&(t=!0);let n=v.find(b=>b.id===e);if(!n)return;let o=document.getElementById("taskEditModal");if(!o)return;let a=document.getElementById("modalTitle"),r=document.getElementById("editTaskId"),s=document.getElementById("editTaskName"),i=document.getElementById("editTaskStart"),c=document.getElementById("editTaskEnd"),d=document.getElementById("editTaskDescription"),u=document.getElementById("editTaskColor"),l=document.getElementById("colorPreview"),g=document.getElementById("editTaskDatesGroup"),y=document.getElementById("editTaskEndGroup"),f=document.getElementById("editPinToToday"),h=document.getElementById("editPinToTop"),$=document.getElementById("modalSaveBtn"),C=document.getElementById("modalCancelBtn");t?(a.textContent=n.isGroup?"\uADF8\uB8F9 \uBCF4\uAE30":"\uC791\uC5C5 \uBCF4\uAE30",s.disabled=!0,i.disabled=!0,c.disabled=!0,d.disabled=!0,u.disabled=!0,f.disabled=!0,h.disabled=!0,$&&($.style.display="none"),C&&(C.textContent="\uB2EB\uAE30"),o.setAttribute("data-readonly","true")):(a.textContent=n.isGroup?"\uADF8\uB8F9 \uD3B8\uC9D1":"\uC791\uC5C5 \uD3B8\uC9D1",s.disabled=!1,i.disabled=!1,c.disabled=!1,d.disabled=!1,u.disabled=!1,f.disabled=!1,h.disabled=!1,$&&($.style.display=""),C&&(C.textContent="\uCDE8\uC18C"),o.removeAttribute("data-readonly")),r.value=n.id,s.value=n.name,n.isGroup?(g.style.display="none",y.style.display="none"):(g.style.display="block",y.style.display="block",i.value=n.start||"",c.value=n.end||""),d.value=n.description||"";let D=de();u.value=n.color||(n.isGroup?D.groupColor:D.taskColor),l.style.backgroundColor=u.value,f&&(f.checked=n.pinToToday||!1),h&&(h.checked=n.pinToTop||!1),u.oninput=function(){l.style.backgroundColor=this.value},o.style.display="flex",Zt.renderColorPalette();let A=document.getElementById("markdownToggleBtn"),p=document.getElementById("fullscreenToggleBtn"),T=document.getElementById("imageUploadBtn"),m=document.getElementById("editTaskDescriptionPreview");if(t?(T&&(T.style.display="none"),p&&(p.style.display="none"),A&&(A.style.display="")):(T&&(T.style.display=""),p&&(p.style.display=""),A&&(A.style.display="")),A&&m&&d&&(Xe(d,m,A),A.title="\uB9C8\uD06C\uB2E4\uC6B4 \uBBF8\uB9AC\uBCF4\uAE30 (Ctrl+E)",localStorage.getItem("noteEditMode")==="preview"&&Te&&Te()),p&&d&&!t&&_n(d,p),!Tt&&!t){let b=document.getElementById("imageFileInput"),k=document.querySelector(".textarea-wrapper");T&&b&&k&&d&&(Qt(d,T,b,k),Tt=!0)}}async function Je(){let e=document.getElementById("taskEditModal");e?.getAttribute("data-readonly")==="true"||await lt(),e&&(e.style.display="none"),ge=!1,Te=null;let n=document.getElementById("editTaskDescription"),o=document.getElementById("editTaskDescriptionPreview");n&&o&&(n.style.display="block",o.style.display="none")}async function lt(){let e=document.getElementById("editTaskId").value,t=document.getElementById("editTaskName").value,n=document.getElementById("editTaskStart").value,o=document.getElementById("editTaskEnd").value,a=document.getElementById("editTaskDescription").value,r=document.getElementById("editTaskColor").value,s=document.getElementById("editPinToToday"),i=s?s.checked:!1,c=document.getElementById("editPinToTop"),d=c?c.checked:!1;if(je){let g=document.getElementById("fullscreenDescription");g&&(document.getElementById("editTaskDescription").value=g.value)}let u=v.findIndex(g=>g.id===e);if(u===-1){fe("\uC218\uC815\uD560 \uC791\uC5C5\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.","error");return}let l=v[u];if(!t.trim()){fe("\uC774\uB984\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694.","error");return}if(!l.isGroup){if(!n){fe("\uC2DC\uC791\uC77C\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694.","error");return}if(!o){fe("\uC885\uB8CC\uC77C\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694.","error");return}let g=new Date(n),y=new Date(o);if(g>y){fe("\uC885\uB8CC\uC77C\uC740 \uC2DC\uC791\uC77C\uBCF4\uB2E4 \uC774\uD6C4\uC5EC\uC57C \uD569\uB2C8\uB2E4.","error");return}}l.name=t,l.description=a,l.color=r,l.pinToToday=i,l.pinToTop=d,l.isGroup||(l.start=n,l.end=o),await F(),_(),Zt.addColor(r),fe("\uC800\uC7A5\uB418\uC5C8\uC2B5\uB2C8\uB2E4!","success")}var ge=!1,je=!1,Tt=!1,kt=!1,Te=null;function fe(e,t="success"){let n=document.getElementById("taskEditModal"),o=document.getElementById("fullscreenModal"),r=(o&&o.style.display==="flex"?o:n)?.querySelector(".modal-content, .fullscreen-modal-content");if(!r)return;let s=r.querySelector(".save-notification");s&&s.remove();let i=document.createElement("div");i.className=`save-notification ${t}`,i.innerHTML=`<span>${e}</span>`,i.style.cssText=`
        position: absolute;
        bottom: 20px;
        right: 20px;
        background: white;
        border: 1px solid ${t==="success"?"#28a745":"#dc3545"};
        color: ${t==="success"?"#28a745":"#dc3545"};
        border-radius: 4px;
        padding: 10px 15px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        z-index: 200;
    `,r.appendChild(i),setTimeout(()=>i.remove(),3e3)}function Xe(e,t,n){window.marked&&window.marked.setOptions({breaks:!0,gfm:!0,sanitize:!1,highlight:function(s,i){let c=window.hljs;if(c&&i&&c.getLanguage(i))try{return c.highlight(s,{language:i}).value}catch{}return s}}),ge=!1,e.style.display="block",t.style.display="none";let o=()=>{if(ge=!ge,ge){let s=qt(e.value||"");s=s.replace(/\n\n(\n+)/g,function(u){let l=u.length-2,g=`

`;for(let y=0;y<l;y++)g+=`&nbsp;

`;return g});let i=window.marked.parse(s);t.innerHTML=i;let c=window.hljs;c&&t.querySelectorAll("pre code").forEach(u=>{c.highlightElement(u)}),e.style.display="none",t.style.display="block",n.title="\uD3B8\uC9D1 \uBAA8\uB4DC (Ctrl+E)";let d=window.getComputedStyle(e);t.style.height=d.height,t.style.minHeight=d.minHeight,t.style.maxHeight=d.maxHeight,localStorage.setItem("noteEditMode","preview")}else e.style.display="block",t.style.display="none",n.title="\uB9C8\uD06C\uB2E4\uC6B4 \uBBF8\uB9AC\uBCF4\uAE30 (Ctrl+E)",localStorage.setItem("noteEditMode","edit")};n.onclick=o,Te=o;let a=s=>{s.ctrlKey&&s.key.toLowerCase()==="e"&&(s.preventDefault(),s.stopPropagation(),s.stopImmediatePropagation(),o())};e.addEventListener("keydown",a,!0),t.addEventListener("keydown",a,!0);let r=e.closest(".modal-content")||e.closest(".fullscreen-modal-content");r&&r.addEventListener("keydown",a,!0),t.setAttribute("tabindex","0")}function _n(e,t){t.onclick=function(){let n=document.getElementById("fullscreenModal"),o=document.getElementById("fullscreenDescription"),a=document.getElementById("fullscreenDescriptionPreview"),r=document.getElementById("fullscreenMarkdownToggleBtn"),s=document.getElementById("fullscreenCloseBtn");if(!(!n||!o||!a||!r||!s)){if(o.value=e.value,n.style.display="flex",je=!0,Xe(o,a,r),r.title="\uB9C8\uD06C\uB2E4\uC6B4 \uBBF8\uB9AC\uBCF4\uAE30 (Ctrl+E)",!kt){let i=document.getElementById("fullscreenImageUploadBtn"),c=document.getElementById("fullscreenImageFileInput"),d=document.querySelector(".fullscreen-modal-body");i&&c&&d&&(Qt(o,i,c,d),kt=!0)}s.onclick=function(){e.value=o.value,n.style.display="none",je=!1;let i=document.getElementById("editTaskDescriptionPreview");if(ge&&i){let l=qt(e.value||"");l=l.replace(/\n\n(\n+)/g,function(h){let $=h.length-2,C=`

`;for(let D=0;D<$;D++)C+=`&nbsp;

`;return C});let g=window.marked.parse(l);i.innerHTML=g;let y=window.hljs;y&&i.querySelectorAll("pre code").forEach(h=>{y.highlightElement(h)});let f=window.getComputedStyle(e);i.style.height=f.height,i.style.minHeight=f.minHeight,i.style.maxHeight=f.maxHeight}let c=document.getElementById("markdownToggleBtn"),d=document.getElementById("editTaskDescription"),u=document.getElementById("editTaskDescriptionPreview");c&&u&&d&&Xe(d,u,c)}}}}function On(){let e=document.getElementById("modalSaveBtn"),t=document.getElementById("modalCancelBtn"),n=document.getElementById("modalCloseBtn");e&&(e.onclick=lt),t&&(t.onclick=Je),n&&(n.onclick=Je)}var en=document.getElementById("defaultValueModal"),bt=document.getElementById("defaultValueModalCloseBtn"),wt=document.getElementById("defaultValueModalSaveBtn"),Et=document.getElementById("defaultValueModalCancelBtn"),ct=document.getElementById("defaultTaskDuration"),ve=document.getElementById("defaultTaskColor"),tn=document.getElementById("defaultTaskColorPreview"),he=document.getElementById("defaultGroupColor"),nn=document.getElementById("defaultGroupColorPreview"),ie=document.getElementById("useTodayDate"),Pe=document.getElementById("useCustomDate"),Ze=document.getElementById("customStartDateGroup"),$e=document.getElementById("defaultStartDate");function Nn(){let e=de();ct.value=e.taskDuration.toString(),ve.value=e.taskColor,tn.style.backgroundColor=e.taskColor,he.value=e.groupColor,nn.style.backgroundColor=e.groupColor,ie.checked=e.useCurrentDateAsDefault,Pe.checked=!e.useCurrentDateAsDefault,e.defaultStartDate?$e.value=e.defaultStartDate:$e.value=z(new Date),Ze.style.display=e.useCurrentDateAsDefault?"none":"block",en.style.display="flex"}function Ae(){let e={taskDuration:parseInt(ct.value,10)||1,taskColor:ve.value||"#4CAF50",groupColor:he.value||"#2196F3",useCurrentDateAsDefault:ie.checked,defaultStartDate:ie.checked?void 0:$e.value};rt(e),en.style.display="none",alert("\uCD08\uAE30\uAC12\uC774 \uC800\uC7A5\uB418\uC5C8\uC2B5\uB2C8\uB2E4.")}function zn(){let e={taskDuration:parseInt(ct.value,10)||1,taskColor:ve.value||"#4CAF50",groupColor:he.value||"#2196F3",useCurrentDateAsDefault:ie.checked,defaultStartDate:ie.checked?void 0:$e.value};rt(e),Ae()}function Un(){bt&&bt.addEventListener("click",Ae),wt&&wt.addEventListener("click",zn),Et&&Et.addEventListener("click",Ae),ve&&(ve.oninput=()=>{tn.style.backgroundColor=ve.value}),he&&(he.oninput=()=>{nn.style.backgroundColor=he.value}),ie&&ie.addEventListener("change",()=>{ie.checked&&(Ze.style.display="none")}),Pe&&Pe.addEventListener("change",()=>{Pe.checked&&(Ze.style.display="block")})}document.addEventListener("DOMContentLoaded",()=>{On(),Un(),document.addEventListener("keydown",async e=>{let t=e,n=document.getElementById("taskEditModal"),o=document.getElementById("defaultValueModal"),a=document.getElementById("fullscreenModal"),r=n&&n.style.display==="flex",s=o&&o.style.display==="flex",i=a&&a.style.display==="flex";if(r||s||i){if(t.key==="Escape"){if(t.preventDefault(),t.stopPropagation(),r&&!je)await Je();else if(s)Ae();else if(i){let d=document.getElementById("fullscreenCloseBtn");d&&d.click()}return}t.ctrlKey&&t.key.toLowerCase()==="e"&&(t.preventDefault(),t.stopPropagation(),Te&&Te()),t.ctrlKey&&t.key.toLowerCase()==="s"&&(t.preventDefault(),t.stopPropagation(),(r||i)&&await lt())}},!0)});var Q=document.getElementById("taskListPanel"),It=document.getElementById("timelineHeaderTop"),Mt=document.getElementById("timelineHeaderBottom"),le=document.getElementById("timelineGrid"),R=document.getElementById("taskListScrollable"),ae=document.getElementById("timelineScrollable"),Ge=document.querySelector(".timeline-content-wrapper"),J=null,X=null,Fe=0,Ve=0,Lt=20,Be=[],ce=[];function _(){if(!_e){_e=!0,mn++;try{let e=z(new Date);v.forEach(l=>{if(l.pinToToday){let y=de().taskDuration||1,f=Y(new Date,y-1);l.start=e,l.end=z(f)}}),Ot(v),Be=Me(v);let t=new Map(Be.map(l=>[l.id,l]));ne=[];let n=new Date(O),o=new Date(W);n.setHours(0,0,0,0),o.setHours(0,0,0,0);let a=new Date(n);for(;a<=o;)ne.push(new Date(a)),a.setDate(a.getDate()+1);let r={};ne.forEach(l=>{let g=`${l.getFullYear()}-${String(l.getMonth()+1).padStart(2,"0")}`;r[g]||(r[g]=0),r[g]++});let s="";for(let l in r){let g=r[l]*40;s+=`<div class="timeline-month" style="min-width: ${g}px; width: ${g}px; border-right: 1px solid #ccc;">${l}</div>`}It.innerHTML=s;let i="";ne.forEach(l=>{let g=l.getDay();i+=`<div class="timeline-day${g===0||g===6?" weekend":""}" style="min-width: 40px; width: 40px;">${l.getDate()}</div>`}),Mt.innerHTML=i;let c=ne.length*40;Mt.style.width=c+"px",It.style.width=c+"px",Ge.style.width=c+"px",ce=Be.filter(l=>tt(l.id,t));let d=ce.length*40;Ge.style.height=`${d}px`,le.innerHTML="",J=document.createElement("div"),J.className="timeline-grid-background",J.style.position="absolute",J.style.top="0",J.style.left="0",J.style.width="100%",J.style.height="100%",J.style.zIndex="-1",X=document.createElement("div"),X.className="timeline-grid-lines",X.style.position="absolute",X.style.top="0",X.style.left="0",X.style.width="100%",X.style.height="100%",X.style.zIndex="0",le.appendChild(J),le.appendChild(X),qn(d),pe(),Wn();let u=document.createElement("div");u.className="task-list-resizer",Q.appendChild(u),Kn()}finally{_e=!1}}}function qn(e){!J||!X||(J.innerHTML="",X.innerHTML="",ne.forEach((t,n)=>{let o=t.getDay();if(o===0||o===6){let a=document.createElement("div");a.className="timeline-grid-line weekend",a.style.left=n*40+"px",a.style.width="40px",a.style.height=e?e+"px":"100%",J.appendChild(a)}}),ne.forEach((t,n)=>{let o=document.createElement("div");o.className="timeline-grid-line",o.style.left=n*40+"px",o.style.height=e?e+"px":"100%",X.appendChild(o)}))}function Wn(){ae.removeEventListener("scroll",Dt),R.removeEventListener("scroll",xt),ae.addEventListener("scroll",Dt),R.addEventListener("scroll",xt)}function Dt(){R.scrollTop=ae.scrollTop,requestAnimationFrame(pe)}function xt(){ae.scrollTop=R.scrollTop,requestAnimationFrame(pe)}function pe(){let e=new Map(Be.map(d=>[d.id,d])),t=R.scrollTop,n=ae.scrollTop,o=R.clientHeight,a=ae.clientHeight,r=Math.max(t,n),s=Math.max(o,a),i=Math.floor(r/40)-Lt,c=Math.ceil((r+s)/40)+Lt;Fe=Math.max(0,i),Ve=Math.min(ce.length-1,c),Fn(ce,Fe,Ve,e),Vn(ce,Fe,Ve,e),Bn(),jn(),Xn(),Qn(),eo(),Jn(),Pn(),ye()}function Fn(e,t,n,o){R.innerHTML="";for(let a=t;a<=n&&a<e.length;a++){let r=e[a],s=gn(r.id,o),i=r.isGroup?"task-item task-group":"task-item",c=r.isGroup?r.color:"#fff",d="";r.isGroup&&(d=`<span class="group-toggle">${r.isCollapsed?"[+]":"[-]"}</span>`);let u=`padding-left: ${10+s*20}px;`,l=`background-color: ${c}; height: 40px; line-height: 40px; ${u}`,g=r.id===selectedTaskId?" selected":"",y='<div class="task-item-actions">';r.isGroup&&(y+=`<button class="task-item-action-btn add-sub-group-btn" data-parent-id="${r.id}" title="Add Sub-Group">+G</button>`),y+=`<button class="task-item-action-btn add-sub-task-btn" data-parent-id="${r.id}" title="Add Sub-Task">+T</button>`,y+="</div>";let f=a*40,h=document.createElement("div");h.className=`${i}${g}`,h.dataset.taskId=r.id,h.dataset.taskIndex=a.toString(),h.style.cssText=`${l}; position: absolute; top: ${f}px; width: 100%;`,h.innerHTML=`${d}${r.name}${y}`,R.appendChild(h)}}function Vn(e,t,n,o){le.querySelectorAll(".task-bar-container").forEach(r=>r.remove());for(let r=t;r<=n&&r<e.length;r++){let s=e[r],i=r*40,c=document.createElement("div");if(c.className="task-bar-container",c.style.top=`${i}px`,c.style.height="40px",c.dataset.taskId=s.id,c.dataset.taskIndex=r.toString(),s.isGroup){let d=nt(s.id,v);s.start=d.start,s.end=d.end}if(s.start&&s.end){let d=new Date(s.start),u=new Date(s.end),l=d<O?O:d,g=u>W?W:u;if(l<=g){let y=oe(O,l),f=oe(l,g)+1,h=document.createElement("div"),$=s.id===selectedTaskId?" selected":"";if(h.className="task-bar"+$,h.dataset.taskId=s.id,h.dataset.taskIndex=r.toString(),h.style.left=y*40+"px",h.style.width=f*40-2+"px",s.isGroup){h.classList.add("task-bar-group");let C=s.color||"#2196F3",D=parseInt(C.slice(1,3),16),A=parseInt(C.slice(3,5),16),p=parseInt(C.slice(5,7),16);h.style.backgroundColor=`rgba(${D}, ${A}, ${p}, 0.3)`,h.style.borderColor=C;let T=y*40-25,m=document.createElement("div");m.className="group-toggle-button",m.textContent=s.isCollapsed?"+":"-",m.style.position="absolute",m.style.left=T+"px",m.style.top="50%",m.style.transform="translateY(-50%)",m.style.width="20px",m.style.height="20px",m.style.backgroundColor=C,m.style.color="white",m.style.border="none",m.style.borderRadius="4px",m.style.fontSize="12px",m.style.fontWeight="bold",m.style.cursor="pointer",m.style.display="flex",m.style.alignItems="center",m.style.justifyContent="center",m.style.lineHeight="1",m.style.zIndex="10",m.dataset.taskId=s.id,c.appendChild(m)}else if(s.parentId){let C=o.get(s.parentId);if(C&&C.isGroup){h.classList.add("task-bar-child");let D=C.color||"#2196F3",A=parseInt(D.slice(1,3),16),p=parseInt(D.slice(3,5),16),T=parseInt(D.slice(5,7),16);Ke?h.style.backgroundColor=`rgba(${A}, ${p}, ${T}, 0.1)`:h.style.backgroundColor=s.color||"#5cb85c",h.style.borderLeft=`4px solid ${D}`,h.style.borderRight="1px solid #ddd",h.style.borderTop="1px solid #ddd",h.style.borderBottom="1px solid #ddd"}else h.style.backgroundColor=s.color||"#5cb85c"}else h.style.backgroundColor=s.color||"#5cb85c";if(Ce){h.classList.add("name-outside"),h.innerHTML="";let C=f*40-2,D=y*40+C+5,A=document.createElement("div");A.className="task-bar-label",A.textContent=s.name,A.style.position="absolute",A.style.left=D+"px",A.style.top="50%",c.appendChild(A)}else h.classList.remove("name-outside"),h.textContent=s.name;if(!s.isGroup){let C=document.createElement("div");C.className="task-bar-resizer left",C.dataset.taskId=s.id,C.dataset.type="left",h.appendChild(C);let D=document.createElement("div");D.className="task-bar-resizer right",D.dataset.taskId=s.id,D.dataset.type="right",h.appendChild(D)}c.appendChild(h)}}else if(s.isGroup){let d=document.createElement("button");d.className="group-toggle-button",d.textContent=s.isCollapsed?"+":"-";let u=s.color||"#2196F3";d.setAttribute("style",`
                position: absolute !important;
                left: 10px !important;
                top: 50% !important;
                transform: translateY(-50%) !important;
                width: 20px !important;
                height: 20px !important;
                background: ${u} !important;
                color: white !important;
                border: none !important;
                border-radius: 4px !important;
                font-size: 12px !important;
                font-weight: bold !important;
                cursor: pointer !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                line-height: 1 !important;
                z-index: 1000 !important;
                margin: 0 !important;
                padding: 0 !important;
                box-sizing: border-box !important;
            `),d.dataset.taskId=s.id,c.appendChild(d)}le.appendChild(c)}Yn()}function Yn(){if(U!==null||q!==null&&q>=0){let e=Ut(v);if(e!==null&&e>=0){let t=document.createElement("div");t.className="baseline",t.style.top=`${e*40}px`,le.appendChild(t)}}}function Kn(){let e=document.querySelector(".task-list-resizer");if(!e)return;let t,n;e.addEventListener("mousedown",function(r){let s=r;s.preventDefault(),t=s.clientX,n=parseInt(getComputedStyle(Q).width,10),document.addEventListener("mousemove",o),document.addEventListener("mouseup",a)});function o(r){let s=n+r.clientX-t,i=document.querySelector(".gantt-container").offsetWidth,c=Math.floor(i*5/6);s>=150&&s<=c?Q.style.width=s+"px":s>c&&(Q.style.width=c+"px")}function a(){document.removeEventListener("mousemove",o),document.removeEventListener("mouseup",a),localStorage.setItem("ganttTaskListWidth",Q.style.width)}}function Jn(){let e=document.querySelectorAll(".task-bar-resizer"),t=null,n=null,o=null,a=0,r=null,s=null,i=null;e.forEach(u=>{u.addEventListener("mousedown",l=>{let g=l;g.stopPropagation(),g.preventDefault();let y=u.dataset.taskId||"";n=v.find(f=>f.id===y)||null,!(!n||n.isGroup)&&(t=y,o=u.dataset.type||null,a=g.clientX,r=new Date(n.start||""),s=new Date(n.end||""),i=u.closest(".task-bar"),document.addEventListener("mousemove",c),document.addEventListener("mouseup",d))})});function c(u){if(!t||!i||!r||!s)return;let l=u.clientX-a,g=Math.round(l/40),y=new Date(r),f=new Date(s);o==="left"?(y=Y(r,g),y>f&&(y=new Date(f),g=oe(r,y))):(f=Y(s,g),f<y&&(f=new Date(y),g=oe(s,f))),y<O&&(y=new Date(O)),f>W&&(f=new Date(W)),y>f&&(o==="left"?y=new Date(f):f=new Date(y));let h=y<O?O:y,$=f>W?W:f;if(h<=$){let C=oe(O,h),D=oe(h,$)+1;i.style.left=C*40+"px",i.style.width=D*40-2+"px"}}function d(u){if(!t||!n||!r||!s)return;let l=u.clientX-a,g=Math.round(l/40),y=new Date(r),f=new Date(s);o==="left"?(y=Y(r,g),y>f&&(y=new Date(f))):(f=Y(s,g),f<y&&(f=new Date(y))),y<O&&(y=new Date(O)),f>W&&(f=new Date(W)),y>f&&(o==="left"?y=new Date(f):f=new Date(y));let h=v.findIndex($=>$.id===t);h!==-1&&(v[h].start=z(y),v[h].end=z(f),F(),pe()),t=null,n=null,r=null,s=null,i=null,document.removeEventListener("mousemove",c),document.removeEventListener("mouseup",d)}}function Xn(){document.querySelectorAll(".group-toggle-button").forEach(t=>{t.removeEventListener("click",St),t.addEventListener("click",St)})}async function St(e){let t=e;t.stopPropagation(),t.preventDefault();let n=this.dataset.taskId||"",o=v.find(a=>a.id===n);o&&o.isGroup&&(o.isCollapsed=!o.isCollapsed,Le(v),await F(),_())}typeof window<"u"&&(window.renderGantt=_);function Zn(e,t){let n;return function(...o){let a=this;n||(e.apply(a,o),n=!0,setTimeout(()=>n=!1,t))}}function Qn(){let e=document.querySelectorAll(".task-bar"),t=null,n=null,o=null,a=null,r=0,s=0,i=0,c=0,d=0,u=5,l=null;e.forEach($=>{$.addEventListener("mousedown",C=>{let D=C,A=D.target,p=A.dataset.taskId||"";if(A.classList.contains("task-bar-resizer")||(a=p,o=v.find(m=>m.id===p)||null,!o)||(D.preventDefault(),!G.has(p)&&!D.ctrlKey&&!D.metaKey&&!D.shiftKey&&we(p,D),ee)||!G.has(p))return;c=D.clientX,d=D.clientY,n=A,r=oe(new Date(o.start||""),new Date(o.end||""))+1,r<1&&(r=1),l=Ge.getBoundingClientRect(),t=n.cloneNode(!0),t.classList.remove("task-bar"),t.classList.add("task-bar-clone");let T=n.getBoundingClientRect();t.style.width=T.width+"px",s=D.clientX-T.left,i=D.clientY-T.top,t.style.left=D.clientX-s+"px",t.style.top=D.clientY-i+"px",document.body.appendChild(t),document.addEventListener("mousemove",g),document.addEventListener("mouseup",f)})});let g=Zn(y,16);function y($){t&&(t.style.left=$.clientX-s+"px",t.style.top=$.clientY-i+"px")}function f($){if(!t||!o){h();return}let C=$.clientX,D=$.clientY,A=Math.sqrt(Math.pow(C-c,2)+Math.pow(D-d,2));if(document.body.removeChild(t),t=null,document.removeEventListener("mousemove",g),document.removeEventListener("mouseup",f),A<u){h();return}l||(l=Ge.getBoundingClientRect());let p=C-s-l.left,T=Math.round(p/40),m=ne.length>0?ne.length-Math.max(1,r):0;T=Math.max(0,Math.min(T,m)),ne.length===0&&T>0&&(T=0);let b=Y(new Date(O),T),k=Y(new Date(b),Math.max(1,r)-1),E=v.findIndex(x=>x.id===a);if(E!==-1){let x=v[E],S=new Date(x.start||""),I=oe(S,b),M=Array.from(G),w=new Set;M.forEach(P=>{if(w.has(P))return;let j=v.find(V=>V.id===P);if(!(!j||!j.start))if(j.isGroup){yn(j.id,I,v);let V=N=>{w.add(N),v.forEach(te=>{te.parentId===N&&V(te.id)})};V(j.id)}else{let V=new Date(j.start),N=Y(V,I),te=new Date(j.end||j.start),re=Y(te,I);j.start=z(N),j.end=z(re),w.add(P)}}),Ot(v);let L=D-R.getBoundingClientRect().top+R.scrollTop,H=Math.floor(L/40),B=!1;if(H>=0&&H<ce.length&&Math.abs(H-parseInt(n.dataset.taskIndex||"0"))>0){let P=ce[H],j=v.splice(E,1)[0];if(P.parentId===j.id){v.splice(E,0,j),h();return}if(j.isGroup){let N=P.parentId;for(;N;){if(N===j.id){v.splice(E,0,j),h();return}N=v.find(re=>re.id===N)?.parentId||null}}j.parentId=P.parentId;let V=v.findIndex(N=>N.id===P.id);v.splice(V,0,j),v=Me(v),B=!0}F(),B?_():pe()}h()}function h(){t&&document.body.removeChild(t),t=null,o=null,a=null,l=null,document.removeEventListener("mousemove",g),document.removeEventListener("mouseup",f)}}function eo(){let e=R.querySelectorAll(".task-item"),t=null,n=null,o=null,a=null,r=-1,s=0,i=null,c=0,d=!0,u=50,l=10,g=1e3/60,y=null,f=null,h=null,$=[],C={},D=new Map,A=new Map;e.forEach(I=>{I.addEventListener("mousedown",p)});function p(I){let M=I,w=M.target;if(w.classList.contains("group-toggle")||w.closest(".group-toggle")||w.classList.contains("task-item-action-btn")||w.closest(".task-item-action-btn"))return;let L=this.dataset.taskId||"";a=L,r=parseInt(this.dataset.taskIndex||"-1"),D.size===0&&v.forEach((B,P)=>{D.set(B.id,P)});let H=D.get(L);H!==void 0&&(o=v[H],o&&(M.preventDefault(),n=this,!G.has(L)&&!M.ctrlKey&&!M.metaKey&&!M.shiftKey&&we(L,M),!ee&&G.has(L)&&(d=!0,T(),m(M),document.addEventListener("mousemove",b),document.addEventListener("mouseup",x))))}function T(){h=R.getBoundingClientRect(),$=[...ce],C={},A.clear(),R.querySelectorAll(".task-item").forEach(M=>{let w=M.dataset.taskId||"";if(w){C[w]=M;let L=M.getBoundingClientRect();A.set(w,{top:L.top,height:L.height,index:parseInt(M.dataset.taskIndex||"0")})}})}function m(I){if(!n)return;t=n.cloneNode(!0),t.classList.add("task-item-clone"),t.style.display="";let M=n.getBoundingClientRect();s=I.clientY-M.top,t.style.left=M.left+"px",t.style.top=I.clientY-s+"px",t.style.width=M.width+"px",t.style.transform="translateZ(0)",t.style.willChange="transform",document.body.appendChild(t)}function b(I){let M=I;d&&(d=!1);let w=performance.now();if(w-c>=g){if(c=w,t){let L=M.clientY-s;t.style.transform=`translate3d(0, ${L-t.offsetTop}px, 0)`,t.style.top=L+"px"}k(M),E(M)}M.preventDefault()}function k(I){h||(h=R.getBoundingClientRect());let M=I.clientY-h.top;if(i&&(clearInterval(i),i=null),M<u){let w=Math.max(1,Math.round(l*(1-M/u)));i=window.setInterval(()=>{let L=Math.max(0,R.scrollTop-w);L!==R.scrollTop?(R.scrollTop=L,ae.scrollTop=L,Math.abs(R.scrollTop-L)>200&&T(),E(I)):(clearInterval(i),i=null)},16)}else if(M>h.height-u){let w=h.height-M,L=Math.max(1,Math.round(l*(1-w/u)));i=window.setInterval(()=>{let H=R.scrollHeight-R.clientHeight,B=Math.min(H,R.scrollTop+L);B!==R.scrollTop?(R.scrollTop=B,ae.scrollTop=B,Math.abs(R.scrollTop-B)>200&&T(),E(I)):(clearInterval(i),i=null)},16)}}function E(I){y&&f&&(y.classList.remove(`drop-target-${f}`),y=null,f=null),h||(h=R.getBoundingClientRect());let M=I.clientY-h.top+R.scrollTop,w=null,L=null,H=0;for(let B=0;B<$.length;B++){let P=$[B];if(A.get(P.id)){let V=h.top+B*40-R.scrollTop,N=V+40;if(I.clientY>=V&&I.clientY<=N){w=P,L=C[P.id],H=(I.clientY-V)/40;break}}}L&&w&&L!==n&&(L.classList.contains("task-group")?H<.3?f="top":H>.7?f="bottom":f="middle":H<.5?f="top":f="bottom",y=L,y.classList.add(`drop-target-${f}`))}async function x(I){let M=I;if(i&&(clearInterval(i),i=null),!t||!o){S();return}document.body.removeChild(t),t=null,document.removeEventListener("mousemove",b),document.removeEventListener("mouseup",x);let w=null,L=null;if(y&&f&&(w=y.dataset.taskId||null,L=f,y.classList.remove(`drop-target-${f}`)),w&&L){let H=Array.from(G);if(H.includes(w)){S();return}let B=D.get(w);if(B===void 0){S();return}let P=v[B];if(!P){S();return}let j=[];if(H.map(K=>D.get(K)).filter(K=>K!==void 0).sort((K,De)=>De-K).forEach(K=>{let De=v[K];De&&(j.unshift(De),v.splice(K,1))}),j.length===0){S();return}let N=v.findIndex(K=>K.id===w);if(N===-1){v.push(...j),S();return}let te=N,re=null;L==="middle"&&P.isGroup?(re=w,te=N+1):L==="top"?(re=P.parentId,te=N):(re=P.parentId,te=N+1),j.forEach(K=>{K.parentId=re}),v.splice(te,0,...j),v=Me(v),D.clear(),await F(),_()}S()}function S(){t&&document.body.removeChild(t),t=null,o=null,a=null,y=null,f=null,h=null,$.length>1e3&&($=[]),i&&(clearInterval(i),i=null),document.removeEventListener("mousemove",b),document.removeEventListener("mouseup",x)}}document.addEventListener("DOMContentLoaded",function(){to();let e=document.getElementById("addRootGroupButton");e&&(e.onclick=async()=>{let o=prompt("\uC0C8 \uADF8\uB8F9\uC758 \uC774\uB984\uC744 \uC785\uB825\uD558\uC138\uC694:","\uC0C8 \uADF8\uB8F9");o&&await it(null,"group",o)});let t=document.getElementById("deleteSelectedButton");t&&(t.onclick=async()=>{if(G.size===0){alert("\uC0AD\uC81C\uD560 \uC791\uC5C5 \uB610\uB294 \uADF8\uB8F9\uC744 \uBA3C\uC800 \uC120\uD0DD\uD574\uC8FC\uC138\uC694.");return}await Kt()});let n=document.getElementById("setDefaultValuesButton");n&&n.addEventListener("click",()=>{Nn()})});function to(){let e=document.getElementById("timelineScrollable"),t=document.getElementById("timelineHeaderBottom"),n=document.getElementById("timelineHeaderTop");e&&t&&n&&e.addEventListener("scroll",function(){let o=this.scrollLeft;t.style.transform=`translateX(-${o}px)`,n.style.transform=`translateX(-${o}px)`})}function no(){let e=document.getElementById("taskEditModal"),t=document.getElementById("defaultValueModal"),n=document.getElementById("fullscreenModal");return e&&e.style.display==="flex"||t&&t.style.display==="flex"||n&&n.style.display==="flex"}document.addEventListener("keydown",async function(e){if(!no()){if(e.key==="Delete"&&G.size>0){if(ee){alert("\u{1F512} \uD3B8\uC9D1\uD558\uB824\uBA74 \uC7A0\uAE08\uC744 \uD574\uC81C\uD558\uC138\uC694");return}await Kt()}e.ctrlKey&&e.key==="["&&(e.preventDefault(),xn()),e.ctrlKey&&e.key==="]"&&(e.preventDefault(),Sn()),e.shiftKey&&e.key==="C"&&(e.preventDefault(),$n())}});var Ct=document.getElementById("applyDatesButton");Ct&&(Ct.onclick=async()=>{let e=document.getElementById("startDateInput").value,t=document.getElementById("endDateInput").value;if(e&&t){let n=new Date(e),o=new Date(t);!isNaN(n.getTime())&&!isNaN(o.getTime())&&n<=o?(O=n,W=o,oo(),await F(),_()):alert("\uC720\uD6A8\uD55C \uC2DC\uC791\uC77C\uACFC \uC885\uB8CC\uC77C\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694 (\uC2DC\uC791\uC77C <= \uC885\uB8CC\uC77C).")}else alert("\uC2DC\uC791\uC77C\uACFC \uC885\uB8CC\uC77C\uC744 \uBAA8\uB450 \uC785\uB825\uD574\uC8FC\uC138\uC694.")});function oo(){let e=document.getElementById("taskListScrollable"),t=document.getElementById("timelineScrollable"),n=document.getElementById("timelineHeaderBottom"),o=document.getElementById("timelineHeaderTop");e&&(e.scrollTop=0),t&&(t.scrollTop=0,t.scrollLeft=0),n&&(n.style.transform=""),o&&(o.style.transform="")}var xe=null,Ht=document.getElementById("todayButton");Ht&&Ht.addEventListener("click",()=>{let e=Gt();ot(e),xe&&clearTimeout(xe),xe=setTimeout(async()=>{await so(),xe=null},2e3)});async function so(){let e=document.getElementById("ganttContainer");if(e)try{let t=(await import("html2canvas")).default,n=await t(e,{width:900,height:480,scale:1,logging:!1,backgroundColor:"#ffffff"}),o=await new Promise(u=>{n.toBlob(l=>{l&&u(l)},"image/png")}),a=new FormData;a.append("file",o,"thumbnail.png");let r=await fetch("https://fileupload.godd.app/api/upload",{method:"POST",body:a});if(!r.ok)throw new Error(`Upload failed: ${r.statusText}`);let s=await r.json(),i=s.id||s.fileId||s.file_id;if(!i)throw new Error("No file ID in upload response");let c=`https://fileupload.godd.app/api/files/${i}/download`,d=window.postgresApi?.getCurrentProject();d&&typeof window.updateProjectThumbnail=="function"&&await window.updateProjectThumbnail(d,c)}catch{}}var Pt=document.getElementById("addRootTaskButton");Pt&&(Pt.onclick=async()=>{let e=prompt("\uC0C8 \uC791\uC5C5\uC758 \uC774\uB984\uC744 \uC785\uB825\uD558\uC138\uC694:","\uC0C8 \uC791\uC5C5");e&&await it(null,"task",e)});var Ye=document.getElementById("addRootGroupButton");Ye&&!Ye.onclick&&(Ye.onclick=async()=>{let e=prompt("\uC0C8 \uADF8\uB8F9\uC758 \uC774\uB984\uC744 \uC785\uB825\uD558\uC138\uC694:","\uC0C8 \uADF8\uB8F9");e&&await it(null,"group",e)});var Bt=document.getElementById("toggleTaskNameBtn");Bt&&Bt.addEventListener("click",()=>{Ce=!Ce;let e=document.getElementById("toggleTaskNameBtn");e.textContent=Ce?"\uC791\uC5C5\uBA85 \uB0B4\uBD80\uB85C":"\uC791\uC5C5\uBA85 \uC704\uCE58 \uBCC0\uACBD",pe()});var jt=document.getElementById("baselineToggleButton");jt&&jt.addEventListener("click",()=>{zt()});var $t=document.getElementById("baselineRemoveButton");$t&&$t.addEventListener("click",()=>{Tn()});hn();var ao=()=>{let e=null,t={host:"192.168.0.4",port:30432,database:"gantt",user:"drinkcode",password:"Q!t7mXp^Lw29#Ks@@@"},n=window.location.origin+"/api/postgres",o=localStorage.getItem("currentProjectId");return o&&(e=o),{setCurrentProject:a=>{e=a,localStorage.setItem("currentProjectId",a)},getCurrentProject:()=>e,getProjects:async()=>{try{let a=await fetch(`${window.location.origin}/api/projects`,{method:"GET",credentials:"include",headers:{"Content-Type":"application/json"}});if(!a.ok)throw new Error(`HTTP error! status: ${a.status}`);return await a.json()}catch(a){throw a}},createProject:async(a,r,s,i=!0,c=!1,d=!1)=>{try{let u=await fetch(`${window.location.origin}/api/projects`,{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:a,description:r,password:s,is_public:i,is_premium:c,require_password_for_access:d})});if(!u.ok)throw new Error(`HTTP error! status: ${u.status}`);let l=await u.json();return l.success&&l.project&&(e=l.project.id,localStorage.setItem("currentProjectId",l.project.id)),l}catch(u){throw u}},authenticateProject:async(a,r)=>{try{let s=await fetch(`${window.location.origin}/api/projects/${a}/auth`,{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:r})});if(!s.ok){let c=await s.json();throw new Error(c.error||`HTTP error! status: ${s.status}`)}let i=await s.json();return i.success&&(e=a,localStorage.setItem("currentProjectId",a)),i}catch(s){throw s}},initializeDatabase:async()=>{try{let a=await fetch(`${n}/initialize`,{method:"POST",headers:{"Content-Type":"application/json"}});if(!a.ok)throw new Error(`HTTP error! status: ${a.status}`)}catch(a){throw a}},updateProject:async(a,r,s,i,c,d)=>{try{let u=await fetch(`${window.location.origin}/api/projects/${a}`,{method:"PUT",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:r,description:s,is_public:i,require_password_for_access:c,password:d})});if(!u.ok){let l=await u.json();throw new Error(l.error||`HTTP error! status: ${u.status}`)}return await u.json()}catch(u){throw u}},updateProjectPassword:async(a,r,s)=>{try{let i=await fetch(`${window.location.origin}/api/projects/${a}/password`,{method:"PUT",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({current_password:r,new_password:s})});if(!i.ok){let c=await i.json();throw new Error(c.error||`HTTP error! status: ${i.status}`)}return await i.json()}catch(i){throw i}},deleteProject:async(a,r)=>{try{let s=await fetch(`${window.location.origin}/api/projects/${a}`,{method:"DELETE",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:r})});if(!s.ok){let i=await s.json();throw new Error(i.error||`HTTP error! status: ${s.status}`)}return await s.json()}catch(s){throw s}}}},ro=ao();typeof window<"u"&&(window.postgresApi=ro);var io=()=>{let e=null,t=null,n=[],o=async p=>{try{await h(p,!0)}catch{await s()}},a=()=>{let p=document.querySelector("#ganttControlsPanel .controls-panel-left");if(!p)return;let T=document.createElement("button");T.id="project-switch-btn",T.className="btn btn-secondary",T.innerHTML="\u{1F5C2}\uFE0F \uD504\uB85C\uC81D\uD2B8",T.style.cssText="margin-left: auto;",T.onclick=()=>s(),p.appendChild(T);let m=document.createElement("span");m.id="current-project-display",m.style.cssText="margin-left: 10px; font-weight: bold;",p.appendChild(m);let b=document.getElementById("project-switch-btn-mobile");b&&(b.onclick=()=>s()),r()},r=()=>{let p=document.getElementById("current-project-display"),T=document.getElementById("current-project-display-mobile"),m=window.postgresApi.getCurrentProject(),b=m&&n.find(k=>k.id===m)?.name||"\uD504\uB85C\uC81D\uD2B8 \uBBF8\uC120\uD0DD";p&&(p.textContent=b),T&&(T.textContent=b)},s=async()=>{e&&e.remove(),e=document.createElement("div"),e.className="modal project-modal",e.style.cssText=`
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.7);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10000;
        `;let p=document.createElement("div");p.style.cssText=`
            background: white;
            border-radius: 8px;
            padding: 20px;
            width: 500px;
            max-height: 80vh;
            overflow-y: auto;
        `;let m=!!window.postgresApi.getCurrentProject();p.innerHTML=`
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2 style="margin: 0;">\uD504\uB85C\uC81D\uD2B8 \uC120\uD0DD</h2>
                <a href="/projects" style="
                    color: #FF4081;
                    text-decoration: none;
                    font-size: 14px;
                    font-weight: 500;
                    display: flex;
                    align-items: center;
                    gap: 4px;
                ">
                    \uC804\uCCB4 \uBCF4\uAE30
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"/>
                    </svg>
                </a>
            </div>
            <div class="tabs">
                <button class="tab-btn active" data-tab="select">\uAE30\uC874 \uD504\uB85C\uC81D\uD2B8</button>
                <button class="tab-btn" data-tab="create">\uC0C8 \uD504\uB85C\uC81D\uD2B8</button>
                ${m?'<button class="tab-btn" data-tab="settings">\uD504\uB85C\uC81D\uD2B8 \uC124\uC815</button>':""}
            </div>

            <div class="tab-content" id="select-tab">
                <div id="project-list">
                    <p>\uD504\uB85C\uC81D\uD2B8 \uBAA9\uB85D\uC744 \uBD88\uB7EC\uC624\uB294 \uC911...</p>
                </div>
            </div>

            <div class="tab-content" id="create-tab" style="display: none;">
                <form id="create-project-form">
                    <div class="form-group">
                        <label for="project-name">\uD504\uB85C\uC81D\uD2B8 \uC774\uB984 *</label>
                        <input type="text" id="project-name" required>
                    </div>
                    <div class="form-group">
                        <label for="project-description">\uC124\uBA85</label>
                        <textarea id="project-description" rows="3"></textarea>
                    </div>

                    <!-- \uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638 (\uD56D\uC0C1 \uD544\uC218) -->
                    <div class="form-group">
                        <label for="project-password">\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638 *</label>
                        <small style="display: block; color: #666; margin-bottom: 5px;">\uAD00\uB9AC/\uC0AD\uC81C \uBC0F \uC811\uC18D\uC5D0 \uC0AC\uC6A9\uB429\uB2C8\uB2E4</small>
                        <div style="position: relative;">
                            <input type="password" id="project-password" placeholder="\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638 \uC785\uB825" required style="padding-right: 40px;">
                            <button type="button" id="toggle-password" style="
                                position: absolute;
                                right: 5px;
                                top: 50%;
                                transform: translateY(-50%);
                                background: none;
                                border: none;
                                cursor: pointer;
                                padding: 5px;
                                color: #666;
                            " title="\uBE44\uBC00\uBC88\uD638 \uD45C\uC2DC/\uC228\uAE30\uAE30">
                                <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" id="password-eye-icon">
                                    <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                                    <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                                    <path d="M2 2l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                                </svg>
                            </button>
                        </div>
                    </div>

                    <!-- 1\uB2E8\uACC4: \uACF5\uAC1C \uC5EC\uBD80 -->
                    <div class="form-group">
                        <label style="display: block; margin-bottom: 16px; font-weight: bold; font-size: 15px;">\uACF5\uAC1C \uC124\uC815</label>
                        <div class="option-cards-grid">
                            <div class="option-card selected" data-value="public" data-radio="project-visibility">
                                <input type="radio" name="project-visibility" value="public" checked style="display: none;">
                                <div class="card-icon">\u{1F310}</div>
                                <div class="card-title">\uACF5\uAC1C</div>
                                <div class="card-description">\uD504\uB85C\uC81D\uD2B8 \uBAA9\uB85D\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4</div>
                            </div>
                            <div class="option-card" data-value="private" data-radio="project-visibility">
                                <input type="radio" name="project-visibility" value="private" style="display: none;">
                                <div class="card-icon">\u{1F512}</div>
                                <div class="card-title">
                                    \uBE44\uACF5\uAC1C
                                    <span class="premium-badge-inline">Premium</span>
                                </div>
                                <div class="card-description">\uB9C1\uD06C\uB97C \uC544\uB294 \uC0AC\uB78C\uB9CC \uC811\uADFC\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                            </div>
                        </div>
                    </div>

                    <!-- 2\uB2E8\uACC4: \uC678\uBD80\uC778 \uC811\uC18D \uBCF4\uC548 \uC124\uC815 -->
                    <div class="form-group">
                        <label style="display: block; margin-bottom: 16px; font-weight: bold; font-size: 15px;">\uC678\uBD80\uC778 \uC811\uC18D \uBCF4\uC548</label>
                        <div id="security-options">
                            <!-- \uACF5\uAC1C \uC120\uD0DD \uC2DC \uC635\uC158 -->
                            <div id="public-security-options" class="option-cards-grid">
                                <div class="option-card selected" data-value="no-password" data-radio="security-level">
                                    <input type="radio" name="security-level" value="no-password" checked style="display: none;">
                                    <div class="card-icon">\u2713</div>
                                    <div class="card-title">\uBE44\uBC00\uBC88\uD638 \uC5C6\uC774 \uC811\uC18D</div>
                                    <div class="card-description">\uB204\uAD6C\uB098 \uC790\uC720\uB86D\uAC8C \uD504\uB85C\uC81D\uD2B8\uB97C \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                                </div>
                                <div class="option-card" data-value="password" data-radio="security-level">
                                    <input type="radio" name="security-level" value="password" style="display: none;">
                                    <div class="card-icon">\u{1F511}</div>
                                    <div class="card-title">
                                        \uBE44\uBC00\uBC88\uD638 \uD544\uC694
                                        <span class="premium-badge-inline">Premium</span>
                                    </div>
                                    <div class="card-description">\uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD574\uC57C \uD504\uB85C\uC81D\uD2B8\uB97C \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                                </div>
                            </div>

                            <!-- \uBE44\uACF5\uAC1C \uC120\uD0DD \uC2DC \uC635\uC158 -->
                            <div id="private-security-options" class="option-cards-grid" style="display: none;">
                                <div class="option-card" data-value="link-only" data-radio="security-level">
                                    <input type="radio" name="security-level" value="link-only" style="display: none;">
                                    <div class="card-icon">\u{1F517}</div>
                                    <div class="card-title">\uB9C1\uD06C\uB9CC\uC73C\uB85C \uC811\uC18D</div>
                                    <div class="card-description">\uB9C1\uD06C\uAC00 \uC788\uC73C\uBA74 \uBE44\uBC00\uBC88\uD638 \uC5C6\uC774 \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                                </div>
                                <div class="option-card" data-value="link-password" data-radio="security-level">
                                    <input type="radio" name="security-level" value="link-password" style="display: none;">
                                    <div class="card-icon">\u{1F510}</div>
                                    <div class="card-title">\uB9C1\uD06C + \uBE44\uBC00\uBC88\uD638</div>
                                    <div class="card-description">\uB9C1\uD06C\uC640 \uBE44\uBC00\uBC88\uD638 \uBAA8\uB450 \uD544\uC694\uD569\uB2C8\uB2E4</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <button type="submit" class="btn btn-primary">\uD504\uB85C\uC81D\uD2B8 \uC0DD\uC131</button>
                </form>
            </div>

            ${m?`
            <div class="tab-content" id="settings-tab" style="display: none;">
                <h3>\uD504\uB85C\uC81D\uD2B8 \uC124\uC815</h3>

                <!-- \uD504\uB85C\uC81D\uD2B8 \uC815\uBCF4 \uD3B8\uC9D1 -->
                <div class="settings-section">
                    <h4>\uD504\uB85C\uC81D\uD2B8 \uC815\uBCF4</h4>
                    <form id="update-project-info-form">
                        <div class="form-group">
                            <label for="settings-project-name">\uD504\uB85C\uC81D\uD2B8 \uC774\uB984 *</label>
                            <input type="text" id="settings-project-name" required>
                        </div>
                        <div class="form-group">
                            <label for="settings-project-description">\uC124\uBA85</label>
                            <textarea id="settings-project-description" rows="3"></textarea>
                        </div>

                        <!-- \uACF5\uAC1C \uC124\uC815 -->
                        <div class="form-group">
                            <label style="display: block; margin-bottom: 16px; font-weight: bold; font-size: 15px;">\uACF5\uAC1C \uC124\uC815</label>
                            <div class="option-cards-grid">
                                <div class="option-card" data-value="public" data-radio="settings-visibility">
                                    <input type="radio" name="settings-visibility" value="public" style="display: none;">
                                    <div class="card-icon">\u{1F310}</div>
                                    <div class="card-title">\uACF5\uAC1C</div>
                                    <div class="card-description">\uD504\uB85C\uC81D\uD2B8 \uBAA9\uB85D\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4</div>
                                </div>
                                <div class="option-card" data-value="private" data-radio="settings-visibility">
                                    <input type="radio" name="settings-visibility" value="private" style="display: none;">
                                    <div class="card-icon">\u{1F512}</div>
                                    <div class="card-title">
                                        \uBE44\uACF5\uAC1C
                                        <span class="premium-badge-inline">Premium</span>
                                    </div>
                                    <div class="card-description">\uB9C1\uD06C\uB97C \uC544\uB294 \uC0AC\uB78C\uB9CC \uC811\uADFC\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                                </div>
                            </div>
                        </div>

                        <!-- \uC678\uBD80\uC778 \uC811\uC18D \uBCF4\uC548 -->
                        <div class="form-group">
                            <label style="display: block; margin-bottom: 16px; font-weight: bold; font-size: 15px;">\uC678\uBD80\uC778 \uC811\uC18D \uBCF4\uC548</label>
                            <div id="settings-security-options">
                                <!-- \uACF5\uAC1C \uC120\uD0DD \uC2DC \uC635\uC158 -->
                                <div id="settings-public-security" class="option-cards-grid">
                                    <div class="option-card" data-value="no-password" data-radio="settings-security">
                                        <input type="radio" name="settings-security" value="no-password" style="display: none;">
                                        <div class="card-icon">\u2713</div>
                                        <div class="card-title">\uBE44\uBC00\uBC88\uD638 \uC5C6\uC774 \uC811\uC18D</div>
                                        <div class="card-description">\uB204\uAD6C\uB098 \uC790\uC720\uB86D\uAC8C \uD504\uB85C\uC81D\uD2B8\uB97C \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                                    </div>
                                    <div class="option-card" data-value="password" data-radio="settings-security">
                                        <input type="radio" name="settings-security" value="password" style="display: none;">
                                        <div class="card-icon">\u{1F511}</div>
                                        <div class="card-title">
                                            \uBE44\uBC00\uBC88\uD638 \uD544\uC694
                                            <span class="premium-badge-inline">Premium</span>
                                        </div>
                                        <div class="card-description">\uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD574\uC57C \uD504\uB85C\uC81D\uD2B8\uB97C \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                                    </div>
                                </div>

                                <!-- \uBE44\uACF5\uAC1C \uC120\uD0DD \uC2DC \uC635\uC158 -->
                                <div id="settings-private-security" class="option-cards-grid" style="display: none;">
                                    <div class="option-card" data-value="link-only" data-radio="settings-security">
                                        <input type="radio" name="settings-security" value="link-only" style="display: none;">
                                        <div class="card-icon">\u{1F517}</div>
                                        <div class="card-title">\uB9C1\uD06C\uB9CC\uC73C\uB85C \uC811\uC18D</div>
                                        <div class="card-description">\uB9C1\uD06C\uAC00 \uC788\uC73C\uBA74 \uBE44\uBC00\uBC88\uD638 \uC5C6\uC774 \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                                    </div>
                                    <div class="option-card" data-value="link-password" data-radio="settings-security">
                                        <input type="radio" name="settings-security" value="link-password" style="display: none;">
                                        <div class="card-icon">\u{1F510}</div>
                                        <div class="card-title">\uB9C1\uD06C + \uBE44\uBC00\uBC88\uD638</div>
                                        <div class="card-description">\uB9C1\uD06C\uC640 \uBE44\uBC00\uBC88\uD638 \uBAA8\uB450 \uD544\uC694\uD569\uB2C8\uB2E4</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- \uBE44\uBC00\uBC88\uD638 \uD655\uC778 -->
                        <div class="form-group">
                            <label for="settings-password">\uBE44\uBC00\uBC88\uD638 \uD655\uC778 *</label>
                            <input type="password" id="settings-password" placeholder="\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD558\uC138\uC694" required>
                            <p style="color: #666; font-size: 12px; margin-top: 5px;">
                                \uC124\uC815\uC744 \uBCC0\uACBD\uD558\uB824\uBA74 \uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.
                            </p>
                        </div>

                        <button type="submit" class="btn btn-primary">\uC815\uBCF4 \uC5C5\uB370\uC774\uD2B8</button>
                    </form>
                </div>

                <!-- \uBCF4\uC548 \uC124\uC815 -->
                <div class="settings-section">
                    <h4>\uBCF4\uC548 \uC124\uC815</h4>
                    <div id="password-management">
                        <!-- \uBE44\uBC00\uBC88\uD638 \uAD00\uB9AC UI\uAC00 \uB3D9\uC801\uC73C\uB85C \uB85C\uB4DC\uB428 -->
                    </div>
                </div>

                <!-- \uC704\uD5D8 \uAD6C\uC5ED -->
                <div class="settings-section danger-zone">
                    <h4>\uC704\uD5D8 \uAD6C\uC5ED</h4>
                    <p style="color: #666; margin-bottom: 10px;">\uC774 \uC791\uC5C5\uC740 \uB418\uB3CC\uB9B4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.</p>
                    <button type="button" id="delete-project-btn" class="btn btn-danger">\uD504\uB85C\uC81D\uD2B8 \uC0AD\uC81C</button>
                </div>
            </div>
            `:""}
        `,e.appendChild(p),document.body.appendChild(e),D(),i(),await f(),m&&await c()},i=()=>{if(!e)return;let p=e.querySelectorAll(".tab-btn");p.forEach(x=>{x.addEventListener("click",S=>{let I=S.target,M=I.dataset.tab;p.forEach(L=>L.classList.remove("active")),e.querySelectorAll(".tab-content").forEach(L=>{L.style.display="none"}),I.classList.add("active");let w=e.querySelector(`#${M}-tab`);w&&(w.style.display="block")})});let T=e.querySelector("#create-project-form");T&&T.addEventListener("submit",async x=>{x.preventDefault(),await $()}),e.querySelectorAll(".option-card").forEach(x=>{x.addEventListener("click",()=>{let S=x.getAttribute("data-radio"),I=x.getAttribute("data-value");e.querySelectorAll(`.option-card[data-radio="${S}"]`).forEach(L=>L.classList.remove("selected")),x.classList.add("selected");let w=x.querySelector(`input[name="${S}"][value="${I}"]`);if(w&&(w.checked=!0),S==="project-visibility"){let L=e.querySelector("#public-security-options"),H=e.querySelector("#private-security-options"),B=I==="public";if(L&&H&&(L.style.display=B?"grid":"none",H.style.display=B?"none":"grid"),B){let P=e.querySelector('.option-card[data-value="no-password"]'),j=e.querySelector('input[name="security-level"][value="no-password"]');P&&j&&(P.classList.add("selected"),j.checked=!0)}else{let P=e.querySelector('.option-card[data-value="link-only"]'),j=e.querySelector('input[name="security-level"][value="link-only"]');P&&j&&(P.classList.add("selected"),j.checked=!0)}}})});let b=e.querySelector("#toggle-password"),k=e.querySelector("#project-password"),E=e.querySelector("#password-eye-icon");b&&k&&E&&b.addEventListener("click",()=>{let x=k.type==="password";k.type=x?"text":"password",x?E.innerHTML=`
                        <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                        <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                    `:E.innerHTML=`
                        <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                        <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                        <path d="M2 2l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    `})},c=async()=>{let p=window.postgresApi.getCurrentProject();if(p)try{let m=n.find(b=>b.id===p)||await window.postgresApi.getProjects().then(b=>b.find(k=>k.id===p));if(m){let b=document.getElementById("settings-project-name"),k=document.getElementById("settings-project-description");b&&(b.value=m.name),k&&(k.value=m.description||"");let E=m.is_public,x=m.require_password_for_access||!1;e?.querySelectorAll('.option-card[data-radio="settings-visibility"]')?.forEach(H=>{let B=H.getAttribute("data-value"),P=H.querySelector('input[type="radio"]');B===(E?"public":"private")?(H.classList.add("selected"),P&&(P.checked=!0)):H.classList.remove("selected")});let I=e?.querySelector("#settings-public-security"),M=e?.querySelector("#settings-private-security");I&&M&&(I.style.display=E?"grid":"none",M.style.display=E?"none":"grid");let w="";E?w=x?"password":"no-password":w=x?"link-password":"link-only",e?.querySelectorAll('.option-card[data-radio="settings-security"]')?.forEach(H=>{let B=H.getAttribute("data-value"),P=H.querySelector('input[type="radio"]');B===w?(H.classList.add("selected"),P&&(P.checked=!0)):H.classList.remove("selected")})}d(),u()}catch{}},d=()=>{let p=document.getElementById("password-management");p&&(p.innerHTML=`
            <div class="password-section">
                <h5>\uBE44\uBC00\uBC88\uD638 \uBCC0\uACBD</h5>
                <p style="color: #666; font-size: 13px; margin-bottom: 10px;">
                    \uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638\uB97C \uC548\uC804\uD558\uAC8C \uBCC0\uACBD\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.
                </p>
                <form id="change-password-form">
                    <div class="form-group">
                        <label for="current-password">\uD604\uC7AC \uBE44\uBC00\uBC88\uD638</label>
                        <input type="password" id="current-password" required>
                    </div>
                    <div class="form-group">
                        <label for="new-password">\uC0C8 \uBE44\uBC00\uBC88\uD638</label>
                        <input type="password" id="new-password" required>
                    </div>
                    <button type="submit" class="btn btn-primary">\uBE44\uBC00\uBC88\uD638 \uBCC0\uACBD</button>
                </form>
            </div>
        `)},u=()=>{document.querySelectorAll("#settings-tab .option-card").forEach(k=>{k.addEventListener("click",()=>{let E=k.getAttribute("data-radio"),x=k.getAttribute("data-value");document.querySelectorAll(`#settings-tab .option-card[data-radio="${E}"]`).forEach(M=>M.classList.remove("selected")),k.classList.add("selected");let I=k.querySelector(`input[name="${E}"][value="${x}"]`);if(I&&(I.checked=!0),E==="settings-visibility"){let M=document.querySelector("#settings-public-security"),w=document.querySelector("#settings-private-security"),L=x==="public";if(M&&w&&(M.style.display=L?"grid":"none",w.style.display=L?"none":"grid"),L){let H=document.querySelector('#settings-tab .option-card[data-value="no-password"]'),B=document.querySelector('input[name="settings-security"][value="no-password"]');H&&B&&(document.querySelectorAll('#settings-tab .option-card[data-radio="settings-security"]').forEach(P=>P.classList.remove("selected")),H.classList.add("selected"),B.checked=!0)}else{let H=document.querySelector('#settings-tab .option-card[data-value="link-only"]'),B=document.querySelector('input[name="settings-security"][value="link-only"]');H&&B&&(document.querySelectorAll('#settings-tab .option-card[data-radio="settings-security"]').forEach(P=>P.classList.remove("selected")),H.classList.add("selected"),B.checked=!0)}}})});let T=document.getElementById("update-project-info-form");T&&T.addEventListener("submit",async k=>{k.preventDefault(),await l()});let m=document.getElementById("change-password-form");m&&m.addEventListener("submit",async k=>{k.preventDefault(),await g()});let b=document.getElementById("delete-project-btn");b&&b.addEventListener("click",async()=>{await y()})},l=async()=>{let p=window.postgresApi.getCurrentProject();if(!p)return;let T=document.getElementById("settings-project-name"),m=document.getElementById("settings-project-description"),b=document.getElementById("settings-password"),k=document.querySelector('input[name="settings-visibility"]:checked'),E=document.querySelector('input[name="settings-security"]:checked');if(!T.value.trim()){alert("\uD504\uB85C\uC81D\uD2B8 \uC774\uB984\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694.");return}if(!b.value){alert("\uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD574\uC8FC\uC138\uC694.");return}let x=k?.value==="public",S=E?.value||"no-password",I=S==="password"||S==="link-password";try{await window.postgresApi.updateProject(p,T.value.trim(),m.value.trim()||void 0,x,I,b.value),alert("\uD504\uB85C\uC81D\uD2B8 \uC815\uBCF4\uAC00 \uC5C5\uB370\uC774\uD2B8\uB418\uC5C8\uC2B5\uB2C8\uB2E4."),b.value="",n=await window.postgresApi.getProjects(),r()}catch(M){alert(`\uC815\uBCF4 \uC5C5\uB370\uC774\uD2B8 \uC2E4\uD328: ${M.message}`)}},g=async()=>{let p=window.postgresApi.getCurrentProject();if(!p)return;let T=document.getElementById("current-password"),m=document.getElementById("new-password");if(!T.value||!m.value){alert("\uBAA8\uB4E0 \uD544\uB4DC\uB97C \uC785\uB825\uD574\uC8FC\uC138\uC694.");return}try{await window.postgresApi.updateProjectPassword(p,T.value,m.value),alert("\uBE44\uBC00\uBC88\uD638\uAC00 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4."),T.value="",m.value=""}catch(b){alert(`\uBE44\uBC00\uBC88\uD638 \uBCC0\uACBD \uC2E4\uD328: ${b.message}`)}},y=async()=>{let p=window.postgresApi.getCurrentProject();if(!p)return;let m=n.find(E=>E.id===p)?.name||"\uD604\uC7AC \uD504\uB85C\uC81D\uD2B8",b=prompt(`\uC815\uB9D0\uB85C \uC774 \uD504\uB85C\uC81D\uD2B8\uB97C \uC0AD\uC81C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?

\uC774 \uC791\uC5C5\uC740 \uB418\uB3CC\uB9B4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.
\uACC4\uC18D\uD558\uB824\uBA74 \uD504\uB85C\uC81D\uD2B8 \uC774\uB984 "${m}"\uC744 \uC785\uB825\uD558\uC138\uC694.`);if(b!==m){b!==null&&alert("\uD504\uB85C\uC81D\uD2B8 \uC774\uB984\uC774 \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");return}let k=await window.showPasswordModal("\uD504\uB85C\uC81D\uD2B8 \uC0AD\uC81C","\uD504\uB85C\uC81D\uD2B8\uB97C \uC0AD\uC81C\uD558\uB824\uBA74 \uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD558\uC138\uC694:");if(k)try{await window.postgresApi.deleteProject(p,k),alert("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC0AD\uC81C\uB418\uC5C8\uC2B5\uB2C8\uB2E4."),window.postgresApi.setCurrentProject(null),e&&(e.remove(),e=null),window.location.href=window.location.origin}catch(E){alert(`\uD504\uB85C\uC81D\uD2B8 \uC0AD\uC81C \uC2E4\uD328: ${E.message}`)}},f=async()=>{let p=document.getElementById("project-list");if(p)try{n=(await window.postgresApi.getProjects()).slice(0,10);let m=JSON.parse(localStorage.getItem("recentProjectsWithNames")||"[]");if(m.length===0){let k=JSON.parse(localStorage.getItem("recentProjects")||"[]");k.length>0&&(m=k.map(E=>({id:E,name:null,lastAccessed:null})))}if(n.length===0&&m.length===0){p.innerHTML="<p>\uC0AC\uC6A9 \uAC00\uB2A5\uD55C \uD504\uB85C\uC81D\uD2B8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4. \uC0C8 \uD504\uB85C\uC81D\uD2B8\uB97C \uC0DD\uC131\uD574\uC8FC\uC138\uC694.</p>";return}let b='<div class="project-list">';m.length>0&&(b+="<h4>\uCD5C\uADFC \uC0AC\uC6A9\uD55C \uD504\uB85C\uC81D\uD2B8</h4>",m.forEach(k=>{let E=n.find(I=>I.id===k.id),x=k.name||E?.name||"\uC774\uB984 \uC5C6\uC74C",S=!E;b+=`
                        <div class="project-item" data-project-id="${k.id}">
                            <div class="project-info">
                                <strong>${x}</strong>
                                ${S?'<small style="color: #666;">\uBE44\uACF5\uAC1C \uD504\uB85C\uC81D\uD2B8</small>':""}
                            </div>
                            <button class="btn btn-sm btn-primary select-project-btn">\uC120\uD0DD</button>
                        </div>
                    `})),n.length>0&&(b+="<h4>\uACF5\uAC1C \uD504\uB85C\uC81D\uD2B8 (\uCD5C\uC2E0 10\uAC1C)</h4>",n.forEach(k=>{b+=`
                        <div class="project-item" data-project-id="${k.id}">
                            <div class="project-info">
                                <strong>${k.name}</strong>
                                ${k.description?`<small>${k.description}</small>`:""}
                                <small>\uC0DD\uC131\uC77C: ${new Date(k.created_at).toLocaleDateString()}</small>
                            </div>
                            <button class="btn btn-sm btn-primary select-project-btn">\uC120\uD0DD</button>
                        </div>
                    `})),b+="</div>",p.innerHTML=b,p.querySelectorAll(".select-project-btn").forEach(k=>{k.addEventListener("click",async E=>{let x=E.target.closest(".project-item");if(x){let S=x.getAttribute("data-project-id");S&&await h(S)}})})}catch{p.innerHTML="<p>\uD504\uB85C\uC81D\uD2B8 \uBAA9\uB85D\uC744 \uBD88\uB7EC\uC624\uB294\uB370 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4.</p>"}},h=async(p,T=!1)=>{try{let m=await window.postgresApi.authenticateProject(p);if(m.success){let b=m.project?.name||n.find(S=>S.id===p)?.name||"\uC774\uB984 \uC5C6\uC74C";!n.find(S=>S.id===p)&&m.project&&n.push({id:p,name:b,description:m.project?.description||"",is_public:m.project?.is_public||!1,created_at:m.project?.created_at||new Date().toISOString()});let k=JSON.parse(localStorage.getItem("recentProjectsWithNames")||"[]");k=[{id:p,name:b,lastAccessed:new Date().toISOString()},...k.filter(S=>S.id!==p)].slice(0,5),localStorage.setItem("recentProjectsWithNames",JSON.stringify(k));let x=JSON.parse(localStorage.getItem("recentProjects")||"[]");if(x=[p,...x.filter(S=>S!==p)].slice(0,5),localStorage.setItem("recentProjects",JSON.stringify(x)),e&&(e.remove(),e=null),r(),!T){let S=`${window.location.origin}/project/${p}`;window.history.pushState({projectId:p},"",S)}await se(),_()}}catch(m){if(m.message.includes("\uBE44\uBC00\uBC88\uD638")){let b=await C(p);if(b)try{let k=await window.postgresApi.authenticateProject(p,b);if(k.success){let E=k.project?.name||n.find(I=>I.id===p)?.name||"\uC774\uB984 \uC5C6\uC74C";n.find(I=>I.id===p)||n.push({id:p,name:E,description:k.project?.description||"",is_public:k.project?.is_public||!1,created_at:k.project?.created_at||new Date().toISOString()});let x=JSON.parse(localStorage.getItem("recentProjectsWithNames")||"[]");if(x=[{id:p,name:E,lastAccessed:new Date().toISOString()},...x.filter(I=>I.id!==p)].slice(0,5),localStorage.setItem("recentProjectsWithNames",JSON.stringify(x)),e&&(e.remove(),e=null),r(),!T){let I=`${window.location.origin}/project/${p}`;window.history.pushState({projectId:p},"",I)}await se(),_()}}catch(k){let E=k.attemptsRemaining;E!==void 0?alert(`\uBE44\uBC00\uBC88\uD638\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. (\uB0A8\uC740 \uC2DC\uB3C4: ${E}\uD68C)`):k.message&&k.message.includes("\uB108\uBB34 \uB9CE\uC740 \uC2DC\uB3C4")?alert(k.message):alert("\uBE44\uBC00\uBC88\uD638\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.")}}else alert(`\uD504\uB85C\uC81D\uD2B8 \uC120\uD0DD \uC2E4\uD328: ${m.message}`)}},$=async()=>{let p=document.getElementById("project-name"),T=document.getElementById("project-description"),m=document.getElementById("project-password"),b=document.querySelector('input[name="project-visibility"]:checked'),k=document.querySelector('input[name="security-level"]:checked');if(!p.value.trim()){alert("\uD504\uB85C\uC81D\uD2B8 \uC774\uB984\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694.");return}if(!m.value||!m.value.trim()){alert("\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD574\uC8FC\uC138\uC694.");return}let E=b?.value==="public",x=k?.value||"no-password",S=x==="password"||x==="link-password",I=!E||S;try{let M=await window.postgresApi.createProject(p.value.trim(),T.value.trim()||void 0,m.value.trim(),E,I,S);if(M.success){let w=M.accessUrl||`${window.location.origin}/project/${M.project.id}`;if(confirm(`\uD504\uB85C\uC81D\uD2B8\uAC00 \uC0DD\uC131\uB418\uC5C8\uC2B5\uB2C8\uB2E4!

\uC811\uC18D URL: ${w}

URL\uC744 \uD074\uB9BD\uBCF4\uB4DC\uC5D0 \uBCF5\uC0AC\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`))try{await navigator.clipboard.writeText(w),alert("URL\uC774 \uD074\uB9BD\uBCF4\uB4DC\uC5D0 \uBCF5\uC0AC\uB418\uC5C8\uC2B5\uB2C8\uB2E4.")}catch{prompt("\uC544\uB798 URL\uC744 \uBCF5\uC0AC\uD558\uC138\uC694:",w)}e&&(e.remove(),e=null),r(),window.location.href=w}}catch(M){alert(`\uD504\uB85C\uC81D\uD2B8 \uC0DD\uC131 \uC2E4\uD328: ${M.message}`)}},C=async p=>new Promise(T=>{t&&t.remove(),t=document.createElement("div"),t.className="modal password-prompt-modal",t.style.cssText=`
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.7);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 10001;
            `;let m=document.createElement("div");m.style.cssText=`
                background: white;
                border-radius: 8px;
                padding: 20px;
                width: 400px;
                max-width: 90%;
            `;let k=n.find(w=>w.id===p)?.name||p;m.innerHTML=`
                <h3 style="margin-top: 0;">\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638 \uC785\uB825</h3>
                <p style="color: #666; margin-bottom: 20px;">
                    \uD504\uB85C\uC81D\uD2B8 "<strong>${k}</strong>"\uC5D0 \uC811\uADFC\uD558\uB824\uBA74 \uBE44\uBC00\uBC88\uD638\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.
                </p>
                <div style="position: relative; margin-bottom: 20px;">
                    <input type="password" id="password-input" placeholder="\uBE44\uBC00\uBC88\uD638 \uC785\uB825" 
                        style="width: 100%; padding: 10px 40px 10px 10px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px; box-sizing: border-box;"
                        autofocus>
                    <button type="button" id="toggle-password-visibility" style="
                        position: absolute;
                        right: 10px;
                        top: 50%;
                        transform: translateY(-50%);
                        background: none;
                        border: none;
                        cursor: pointer;
                        padding: 5px;
                        color: #666;
                    " title="\uBE44\uBC00\uBC88\uD638 \uD45C\uC2DC/\uC228\uAE30\uAE30">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" id="pwd-eye-icon">
                            <!-- \uB208 \uAC10\uAE34 \uC544\uC774\uCF58 (\uAE30\uBCF8) -->
                            <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                            <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                            <path d="M2 2l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                        </svg>
                    </button>
                </div>
                <div style="display: flex; gap: 10px; justify-content: flex-end;">
                    <button id="password-cancel-btn" style="
                        padding: 8px 16px;
                        border: 1px solid #ddd;
                        background: white;
                        border-radius: 4px;
                        cursor: pointer;
                    ">\uCDE8\uC18C</button>
                    <button id="password-confirm-btn" style="
                        padding: 8px 16px;
                        border: none;
                        background: #4285f4;
                        color: white;
                        border-radius: 4px;
                        cursor: pointer;
                    ">\uD655\uC778</button>
                </div>
            `,t.appendChild(m),document.body.appendChild(t);let E=document.getElementById("password-input"),x=document.getElementById("toggle-password-visibility"),S=document.getElementById("pwd-eye-icon"),I=document.getElementById("password-cancel-btn"),M=document.getElementById("password-confirm-btn");x?.addEventListener("click",()=>{let w=E.type==="password";E.type=w?"text":"password",S&&(w?S.innerHTML=`
                            <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                            <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                        `:S.innerHTML=`
                            <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                            <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                            <path d="M2 2l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                        `)}),I?.addEventListener("click",()=>{t&&(t.remove(),t=null),T(null)}),M?.addEventListener("click",()=>{let w=E.value;t&&(t.remove(),t=null),T(w)}),E.addEventListener("keypress",w=>{if(w.key==="Enter"){let L=E.value;t&&(t.remove(),t=null),T(L)}}),E.focus()}),D=()=>{if(document.getElementById("project-manager-styles"))return;let p=document.createElement("style");p.id="project-manager-styles",p.textContent=`
            .project-modal .tabs {
                display: flex;
                gap: 10px;
                margin: 20px 0;
                border-bottom: 2px solid #e0e0e0;
            }
            
            .project-modal .tab-btn {
                padding: 10px 20px;
                background: none;
                border: none;
                cursor: pointer;
                font-size: 16px;
                color: #666;
                transition: color 0.3s;
            }
            
            .project-modal .tab-btn.active {
                color: #4285f4;
                border-bottom: 3px solid #4285f4;
                margin-bottom: -2px;
            }
            
            .project-modal .tab-content {
                padding: 20px 0;
            }
            
            .project-modal .form-group {
                margin-bottom: 15px;
            }
            
            .project-modal .form-group label {
                display: block;
                margin-bottom: 5px;
                font-weight: bold;
            }
            
            .project-modal .form-group input[type="text"],
            .project-modal .form-group input[type="password"],
            .project-modal .form-group textarea {
                width: 100%;
                padding: 8px;
                border: 1px solid #ddd;
                border-radius: 4px;
                font-size: 14px;
            }
            
            .project-modal .form-group input[type="checkbox"] {
                margin-right: 8px;
            }
            
            .project-list .project-item {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 12px;
                margin-bottom: 10px;
                border: 1px solid #e0e0e0;
                border-radius: 4px;
                transition: background 0.2s;
            }
            
            .project-list .project-item:hover {
                background: #f5f5f5;
            }
            
            .project-list .project-info {
                flex: 1;
            }
            
            .project-list .project-info strong {
                display: block;
                margin-bottom: 4px;
            }
            
            .project-list .project-info small {
                display: block;
                color: #666;
            }
            
            .project-list h4 {
                margin: 20px 0 10px 0;
                color: #333;
            }
            
            .btn {
                padding: 8px 16px;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-size: 14px;
                transition: background 0.2s;
            }
            
            .btn-primary {
                background: #4285f4;
                color: white;
            }
            
            .btn-primary:hover {
                background: #357ae8;
            }
            
            .btn-secondary {
                background: #f0f0f0;
                color: #333;
            }
            
            .btn-secondary:hover {
                background: #e0e0e0;
            }
            
            .btn-sm {
                padding: 6px 12px;
                font-size: 12px;
            }

            .settings-section {
                margin-bottom: 30px;
                padding: 20px;
                border: 1px solid #e0e0e0;
                border-radius: 4px;
            }

            .settings-section h4 {
                margin-top: 0;
                margin-bottom: 15px;
                color: #333;
            }

            .settings-section.danger-zone {
                border-color: #ff4444;
                background: #fff5f5;
            }

            .btn-danger {
                background: #ff4444;
                color: white;
            }

            .btn-danger:hover {
                background: #cc0000;
            }

            .password-section {
                margin-bottom: 15px;
                padding: 15px;
                background: #f9f9f9;
                border-radius: 4px;
            }

            .password-section h5 {
                margin-top: 0;
                margin-bottom: 10px;
                font-size: 14px;
            }

            /* \uCE74\uB4DC \uADF8\uB9AC\uB4DC \uB808\uC774\uC544\uC6C3 */
            .option-cards-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 16px;
                margin-bottom: 10px;
            }

            /* \uC635\uC158 \uCE74\uB4DC \uC2A4\uD0C0\uC77C */
            .option-card {
                position: relative;
                padding: 24px 20px;
                border: 2px solid #e0e0e0;
                border-radius: 12px;
                cursor: pointer;
                transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
                background: #ffffff;
                box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
                text-align: center;
            }

            /* \uCE74\uB4DC \uD638\uBC84 \uD6A8\uACFC */
            .option-card:hover {
                transform: translateY(-2px) scale(1.02);
                box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
                border-color: #b0b0b0;
            }

            /* \uC120\uD0DD\uB41C \uCE74\uB4DC */
            .option-card.selected {
                border: 2px solid transparent;
                background: linear-gradient(white, white) padding-box,
                            linear-gradient(135deg, #667eea 0%, #764ba2 100%) border-box;
                box-shadow: 0 4px 12px rgba(102, 126, 234, 0.25);
            }

            /* \uC120\uD0DD\uB41C \uCE74\uB4DC \uD638\uBC84 */
            .option-card.selected:hover {
                transform: translateY(-2px) scale(1.02);
                box-shadow: 0 8px 20px rgba(102, 126, 234, 0.35);
            }

            /* \uCE74\uB4DC \uC544\uC774\uCF58 */
            .card-icon {
                font-size: 36px;
                margin-bottom: 12px;
                line-height: 1;
            }

            /* \uCE74\uB4DC \uC81C\uBAA9 */
            .card-title {
                font-size: 15px;
                font-weight: 600;
                color: #333;
                margin-bottom: 8px;
                line-height: 1.4;
            }

            /* \uCE74\uB4DC \uC124\uBA85 */
            .card-description {
                font-size: 13px;
                color: #666;
                line-height: 1.5;
            }

            /* Premium \uBC43\uC9C0 (\uC778\uB77C\uC778) */
            .premium-badge-inline {
                display: inline-block;
                margin-left: 6px;
                padding: 2px 8px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                font-size: 10px;
                font-weight: 600;
                border-radius: 10px;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                vertical-align: middle;
            }

            /* \uBC18\uC751\uD615: \uBAA8\uBC14\uC77C\uC5D0\uC11C\uB294 1\uC5F4\uB85C */
            @media (max-width: 600px) {
                .option-cards-grid {
                    grid-template-columns: 1fr;
                }
            }
        `,document.head.appendChild(p)};return(()=>{if(window.location.pathname==="/introduce")return;let p=window.location.pathname.match(/^\/project\/([^\/]+)$/),T=p?p[1]:null;T?o(T):s(),a(),window.addEventListener("popstate",()=>{let m=window.location.pathname.match(/^\/project\/([^\/]+)$/),b=m?m[1]:null;b?o(b):s()})})(),{showProjectModal:s}},lo=io();window.projectManager=lo;var co=()=>{let e=null,t=null,n=null,o={},a=!1,r=()=>{t&&(t.on("task:created",s=>{o.onTaskCreated&&o.onTaskCreated(s)}),t.on("task:updated",s=>{o.onTaskUpdated&&o.onTaskUpdated(s)}),t.on("task:deleted",s=>{o.onTaskDeleted&&o.onTaskDeleted(s)}),t.on("tasks:reordered",s=>{o.onTasksReordered&&o.onTasksReordered(s)}))};return{connect:()=>{if(e&&e.isConnected()||a)return;a=!0;let s=window.location.protocol==="https:"?"wss:":"ws:",i=window.location.host||"localhost:4000",c=`${s}//${i}/socket`;e=new window.Phoenix.Socket(c,{params:{token:window.localStorage.getItem("userToken")||null},reconnectAfterMs:d=>Math.min(1e3*Math.pow(2,d-1),1e4),heartbeatIntervalMs:3e4,logger:(d,u,l)=>{}}),e.connect(),e.onOpen(()=>{a=!1}),e.onClose(()=>{a=!1}),e.onError(d=>{a=!1})},joinProject:(s,i,c)=>new Promise((d,u)=>{if(!e){u(new Error("Socket not connected"));return}t&&ue.leaveChannel(),n=s,o=i||{};let l=c?{password:c}:{};t=e.channel(`project:${s}`,l),r(),t.join().receive("ok",g=>{d()}).receive("error",g=>{g&&(g.reason==="unauthorized"||g.reason==="not_found")&&(t.leave(),t=null),u(new Error(g.reason||"Join failed"))}).receive("timeout",()=>{u(new Error("Timeout joining channel"))})}),push:(s,i)=>new Promise((c,d)=>{if(!t){d(new Error("Not connected to any channel"));return}t.push(s,i).receive("ok",u=>{c(u)}).receive("error",u=>{d(new Error(u.reason||"Failed to send event"))}).receive("timeout",()=>{d(new Error("Event timeout"))})}),broadcastTaskCreated:s=>ue.push("task:create",{task:s}),broadcastTaskUpdated:s=>ue.push("task:update",{task:s}),broadcastTaskDeleted:s=>ue.push("task:delete",{taskId:s}),broadcastTasksReordered:s=>ue.push("tasks:reorder",{tasks:s}),leaveChannel:()=>{t&&(t.leave(),t=null,n=null)},disconnect:()=>{ue.leaveChannel(),e&&(e.disconnect(),e=null),a=!1},isConnected:()=>e!==null&&e.isConnected(),isInChannel:()=>t!==null&&t.state==="joined",getCurrentProjectId:()=>n,updateCallbacks:s=>{o={...o,...s}}}},ue=co(),uo=ue;typeof window<"u"&&(window.phoenixSocket=uo);var Qe=!1;async function Ee(e,t){try{let n=window.phoenixSocket;if(!n)throw new Error("PhoenixSocket not initialized");n.connect(),await n.joinProject(e,{onTaskCreated:async o=>{await Se()},onTaskUpdated:async o=>{await Se()},onTaskDeleted:async o=>{await Se()},onTasksReordered:async o=>{await Se()}},t),Qe=!0}catch(n){throw n.message.includes("unauthorized"),Qe=!1,n}}async function Se(){try{typeof se=="function"&&(await se(),typeof _=="function"&&_())}catch{}}function Ie(e,t){let n=window.phoenixSocket;if(!(!Qe||!n||!n.isInChannel()))try{switch(e){case"created":n.broadcastTaskCreated(t);break;case"updated":n.broadcastTaskUpdated(t);break;case"deleted":n.broadcastTaskDeleted(t);break;case"reordered":n.broadcastTasksReordered(t);break}}catch{}}async function po(e){}function mo(){window.addEventListener("storage",e=>{if(e.key==="ganttTasks"&&e.newValue){try{let t=localStorage.getItem("ganttTasks");if(t){let n=window.tasks;n&&(n.length=0,n.push(...JSON.parse(t)))}}catch{}typeof _=="function"&&_()}})}typeof document<"u"&&document.addEventListener("DOMContentLoaded",()=>{mo()});typeof window<"u"&&(window.initRealtimeSync=Ee,window.broadcastTaskChange=Ie,window.handleTaskDeletion=po);function on(){let e=document.getElementById("taskListTab"),t=document.getElementById("timelineTab"),n=document.getElementById("taskListPanel"),o=document.getElementById("timelinePanel");!e||!t||!n||!o||(e.addEventListener("click",()=>{e.classList.add("active"),t.classList.remove("active"),n.classList.add("active"),o.classList.remove("active")}),t.addEventListener("click",()=>{t.classList.add("active"),e.classList.remove("active"),o.classList.add("active"),n.classList.remove("active")}))}document.addEventListener("DOMContentLoaded",()=>{on()});window.initMobileViewToggle=on;async function fo(){typeof mt=="function"&&mt();let e="";try{await se()}catch(o){if((o.message.includes("401")||o.message.includes("Unauthorized"))&&(e=await et("\uD504\uB85C\uC81D\uD2B8 \uC7A0\uAE08 \uD574\uC81C","\uC774 \uD504\uB85C\uC81D\uD2B8\uB294 \uBE44\uBC00\uBC88\uD638\uB85C \uBCF4\uD638\uB418\uC5B4 \uC788\uC2B5\uB2C8\uB2E4."),e))try{let a=window.postgresApi?.getCurrentProject();a&&(await window.postgresApi.authenticateProject(a,e),await se())}catch(a){alert(`\uC778\uC99D \uC2E4\uD328: ${a.message}`)}}let t=localStorage.getItem("ganttTaskListWidth");t&&(Q.style.width=t);let n=window.postgresApi?.getCurrentProject();if(n&&typeof Ee=="function")try{await Ee(n,e)}catch{}To(),go(),ho(),window.showPasswordModal=et,_()}function dt(){[document.getElementById("addRootTaskButton"),document.getElementById("addRootGroupButton"),document.getElementById("deleteSelectedButton")].forEach(t=>{t&&(ee?(t.setAttribute("disabled","disabled"),t.style.opacity="0.5",t.style.cursor="not-allowed"):(t.removeAttribute("disabled"),t.style.opacity="1",t.style.cursor="pointer"))})}function go(){let e=document.getElementById("editLockToggleButton");e&&(e.addEventListener("click",async()=>{ee?await yo():vo()}),ut(),dt())}async function yo(){let e=window.postgresApi?.getCurrentProject();if(!e){alert("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");return}let t=await et("\uD3B8\uC9D1 \uC7A0\uAE08 \uD574\uC81C","\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD558\uC138\uC694:");if(t)try{await window.postgresApi.authenticateProject(e,t),ee=!1,ut(),dt(),typeof Ee=="function"&&Ee(e,t).catch(n=>{}),alert("\uD3B8\uC9D1 \uBAA8\uB4DC\uAC00 \uD65C\uC131\uD654\uB418\uC5C8\uC2B5\uB2C8\uB2E4.")}catch(n){alert(`\uC7A0\uAE08 \uD574\uC81C \uC2E4\uD328: ${n.message}`)}}function vo(){ee=!0,ut(),dt()}function ut(){let e=document.getElementById("editLockToggleButton");if(!e)return;let t=e.querySelector(".lock-icon"),n=e.querySelector(".lock-text");ee?(e.classList.add("locked"),e.classList.remove("unlocked"),t&&(t.textContent="\u{1F512}"),n&&(n.textContent="\uC7A0\uAE08"),e.title="\uD074\uB9AD\uD558\uC5EC \uD3B8\uC9D1 \uBAA8\uB4DC \uD65C\uC131\uD654"):(e.classList.remove("locked"),e.classList.add("unlocked"),t&&(t.textContent="\u{1F513}"),n&&(n.textContent="\uD574\uC81C\uB428"),e.title="\uD074\uB9AD\uD558\uC5EC \uD3B8\uC9D1 \uBAA8\uB4DC \uBE44\uD65C\uC131\uD654")}function et(e,t){return new Promise(n=>{let o=document.getElementById("passwordInputModal"),a=document.getElementById("passwordModalTitle"),r=document.getElementById("passwordModalLabel"),s=document.getElementById("passwordModalInput"),i=document.getElementById("passwordModalConfirmBtn"),c=document.getElementById("passwordModalCancelBtn"),d=document.getElementById("passwordModalCloseBtn");e&&(a.textContent=e),t&&(r.textContent=t),s.value="",o.style.display="flex",setTimeout(()=>s.focus(),100);let u=()=>{let f=s.value.trim();f?(y(),n(f)):(alert("\uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD574\uC8FC\uC138\uC694."),s.focus())},l=()=>{y(),n(null)},g=f=>{f.key==="Enter"?(f.preventDefault(),u()):f.key==="Escape"&&(f.preventDefault(),l())};i.addEventListener("click",u),c.addEventListener("click",l),d.addEventListener("click",l),s.addEventListener("keypress",g);function y(){o.style.display="none",s.value="",i.removeEventListener("click",u),c.removeEventListener("click",l),d.removeEventListener("click",l),s.removeEventListener("keypress",g)}})}function ho(){let e=document.getElementById("keyboardShortcutsBtn"),t=document.getElementById("keyboardShortcutsPanel"),n=document.getElementById("shortcutsCloseBtn");!e||!t||!n||(e.addEventListener("click",()=>{t.classList.add("active")}),n.addEventListener("click",()=>{t.classList.remove("active")}),document.addEventListener("click",o=>{let a=o.target;t.classList.contains("active")&&!t.contains(a)&&!e.contains(a)&&t.classList.remove("active")}),document.addEventListener("keydown",o=>{o.key==="Escape"&&t.classList.contains("active")&&t.classList.remove("active")}))}function To(){!("serviceWorker"in navigator)||!(window.location.hostname!=="localhost"&&window.location.hostname!=="127.0.0.1")||window.addEventListener("load",()=>{navigator.serviceWorker.register("/sw.js").then(t=>{t.addEventListener("updatefound",()=>{let n=t.installing;n&&n.addEventListener("statechange",()=>{n.state==="installed"&&navigator.serviceWorker.controller&&confirm("\uC0C8\uB85C\uC6B4 \uBC84\uC804\uC774 \uC788\uC2B5\uB2C8\uB2E4. \uD398\uC774\uC9C0\uB97C \uC0C8\uB85C\uACE0\uCE68\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?")&&window.location.reload()})}),setInterval(()=>{t.update()},3600*1e3)}).catch(t=>{}),navigator.serviceWorker.addEventListener("message",t=>{}),navigator.serviceWorker.addEventListener("controllerchange",()=>{})})}document.addEventListener("DOMContentLoaded",fo);})();
