const STORAGE_KEY = "nexo.posts.v1";
const demoPosts = [
  {id:"demo-1",type:"Ajuda",title:"Doação de roupas infantis",description:"Tenho roupas infantis em bom estado para doar. Quero encontrar uma família que esteja precisando.",city:"Guariba - SP",contact:"Entre em contato pelo mural",createdAt:Date.now()-3600000},
  {id:"demo-2",type:"Oportunidade",title:"Procuro trabalho como ajudante",description:"Tenho disponibilidade durante a semana e experiência com organização, limpeza e serviços gerais.",city:"Ribeirão Preto - SP",contact:"Contato a combinar",createdAt:Date.now()-7200000},
  {id:"demo-3",type:"Aprendizado",title:"Posso ensinar informática básica",description:"Quero compartilhar noções de celular, e-mail e internet com quem deseja aprender sem pressa.",city:"Online",contact:"Mensagem pelo mural",createdAt:Date.now()-86400000}
];
let activeFilter = "Todos";
let posts = loadPosts();
const grid = document.querySelector("#post-grid");
const dialog = document.querySelector("#post-dialog");
const form = document.querySelector("#post-form");
const toast = document.querySelector("#toast");
document.querySelector("#year").textContent = new Date().getFullYear();

function loadPosts(){
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : demoPosts;
  } catch { return demoPosts; }
}
function savePosts(){ try { localStorage.setItem(STORAGE_KEY, JSON.stringify(posts)); } catch { showToast("Não foi possível salvar neste navegador."); } }
function escapeHTML(value){ return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function dateLabel(timestamp){
  const date = new Date(timestamp);
  return date.toLocaleDateString("pt-BR",{day:"2-digit",month:"short"});
}
function typeClass(type){ return ({Oportunidade:"opportunity",Aprendizado:"learning",Serviço:"service"})[type] || ""; }
function render(){
  const query = document.querySelector("#search").value.trim().toLocaleLowerCase("pt-BR");
  const visible = posts.filter(post => (activeFilter === "Todos" || post.type === activeFilter) && [post.title,post.description,post.city,post.type].join(" ").toLocaleLowerCase("pt-BR").includes(query));
  grid.innerHTML = visible.map(post => `<article class="post-card"><div class="post-top"><span class="tag ${typeClass(post.type)}">${escapeHTML(post.type.toUpperCase())}</span><time class="post-date">${dateLabel(post.createdAt)}</time></div><h3>${escapeHTML(post.title)}</h3><p>${escapeHTML(post.description)}</p><div class="post-bottom"><span>⌖ ${escapeHTML(post.city || "Local não informado")}</span><button class="post-contact" data-contact="${escapeHTML(post.contact || "")}">Ver contato ↗</button></div></article>`).join("");
  document.querySelector("#post-count").textContent = `${visible.length} ${visible.length === 1 ? "publicação encontrada" : "publicações encontradas"}`;
  document.querySelector("#empty-state").hidden = visible.length !== 0;
  grid.hidden = visible.length === 0;
}
function showToast(message){
  toast.textContent = message; toast.classList.add("show");
  clearTimeout(showToast.timer); showToast.timer = setTimeout(()=>toast.classList.remove("show"),2800);
}
function openDialog(){ dialog.showModal(); }
function closeDialog(){ dialog.close(); }
["#open-post-top","#open-post-hero","#open-post-board","#empty-create"].forEach(id=>document.querySelector(id).addEventListener("click",openDialog));
document.querySelector("#close-dialog").addEventListener("click",closeDialog);
document.querySelector("#cancel-dialog").addEventListener("click",closeDialog);
dialog.addEventListener("click",event=>{if(event.target===dialog) closeDialog();});
document.querySelectorAll(".filter").forEach(button=>button.addEventListener("click",()=>{
  activeFilter=button.dataset.filter;
  document.querySelectorAll(".filter").forEach(item=>item.classList.toggle("active",item===button));
  render();
}));
document.querySelector("#search").addEventListener("input",render);
grid.addEventListener("click",event=>{
  const button=event.target.closest("[data-contact]");
  if(!button) return;
  const contact=button.dataset.contact;
  if(!contact || contact==="Entre em contato pelo mural" || contact==="Mensagem pelo mural" || contact==="Contato a combinar"){
    showToast("Este mural é uma demonstração. O contato direto será ativado na próxima etapa."); return;
  }
  if(confirm("O contato foi informado publicamente por quem publicou. Deseja copiá-lo?")){
    navigator.clipboard?.writeText(contact).then(()=>showToast("Contato copiado.")).catch(()=>showToast(contact));
  }
});
form.addEventListener("submit",event=>{
  event.preventDefault();
  const title=document.querySelector("#post-title").value.trim();
  const description=document.querySelector("#post-description").value.trim();
  if(!title || !description){showToast("Preencha o título e a descrição.");return;}
  posts.unshift({
    id:crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    type:document.querySelector("#post-type").value,
    title,description,
    city:document.querySelector("#post-city").value.trim() || "Local não informado",
    contact:document.querySelector("#post-contact").value.trim(),
    createdAt:Date.now()
  });
  savePosts(); render(); form.reset(); closeDialog(); showToast("Publicação adicionada neste dispositivo!");
});
if("serviceWorker" in navigator && location.protocol.startsWith("http")){
  window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
}
render();