const input=document.querySelector("#guide-query");
const cards=[...document.querySelectorAll(".blog-grid article")];
const status=document.querySelector("#guide-status");
const empty=document.querySelector("#guide-empty");
function filterGuides(){
  const terms=input.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  let count=0;
  for(const card of cards){
    const copy=card.querySelector("h2").textContent+" "+card.querySelector("p").textContent;
    card.hidden=!terms.every(term=>copy.toLocaleLowerCase().includes(term));
    if(!card.hidden) count++;
  }
  status.textContent=terms.length && count ? count+" matching "+(count===1?"post":"posts") : "";
  empty.hidden=count!==0 || terms.length===0;
}
input.addEventListener("input",filterGuides);
filterGuides();